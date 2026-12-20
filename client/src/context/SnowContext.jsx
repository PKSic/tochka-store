import { createContext, useContext, useEffect, useState } from 'react';

const SnowContext = createContext(null);
const SNOW_KEY = 'tochka_snow';

export function SnowProvider({ children }) {
  const [snowEnabled, setSnowEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(SNOW_KEY);
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SNOW_KEY, String(snowEnabled));
    } catch {
    }
  }, [snowEnabled]);

  const toggleSnow = () => {
    setSnowEnabled((prev) => !prev);
  };

  return (
    <SnowContext.Provider value={{ snowEnabled, setSnowEnabled, toggleSnow }}>
      {children}
    </SnowContext.Provider>
  );
}

export function useSnow() {
  const ctx = useContext(SnowContext);
  if (!ctx) throw new Error('useSnow must be used inside SnowProvider');
  return ctx;
}
