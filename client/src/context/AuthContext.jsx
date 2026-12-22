import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);
const TOKEN_KEY = 'tochka_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    let active = true;
    if (!token) {
      setLoading(false);
      return undefined;
    }
    api
      .getMe()
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setToken(null);
          try {
            localStorage.removeItem(TOKEN_KEY);
          } catch {
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const saveSession = (nextToken, nextUser) => {
    try {
      localStorage.setItem(TOKEN_KEY, nextToken);
    } catch {
    }
    setToken(nextToken);
    setUser(nextUser);
  };

  const login = async (credentials) => {
    const res = await api.login(credentials);
    saveSession(res.token, res.user);
    return res.user;
  };

  const register = async (payload) => {
    const res = await api.register(payload);
    saveSession(res.token, res.user);
    return res.user;
  };

  const updateProfile = async (payload) => {
    const res = await api.updateProfile(payload);
    saveSession(res.token, res.user);
    return res.user;
  };

  const logout = () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
    }
    setToken(null);
    setUser(null);
  };

  const isAdmin = user?.role === 'admin';
  const isStaff = user?.role === 'admin' || user?.role === 'manager';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin,
        isStaff,
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
