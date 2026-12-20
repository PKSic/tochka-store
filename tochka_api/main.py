import os
from dataclasses import dataclass
from typing import List
import psycopg2
from fastapi import FastAPI

app = FastAPI(title="Точка API")

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/tochka")


def get_conn():
    return psycopg2.connect(DATABASE_URL)


@dataclass
class User:
    id: int
    name: str
    login: str
    password: str


@dataclass
class UserCreate:
    name: str
    login: str
    password: str


@dataclass
class Product:
    id: int
    name: str
    category: str
    price: float


@dataclass
class ProductCreate:
    name: str
    category: str
    price: float


@dataclass
class Order:
    id: int
    user_id: int
    product_id: int
    status: str


@dataclass
class OrderCreate:
    user_id: int
    product_id: int
    status: str = "Новый"


@app.get("/")
def root():
    return {
        "message": "Добро пожаловать в API",
        "routes": {
            "users": "/users/",
            "products": "/products/",
            "orders": "/orders/",
        },
    }


@app.get("/users/", response_model=List[User])
def get_users():
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute("SELECT id, name, login, password FROM users ORDER BY id")
        rows = cur.fetchall()
        return [User(r[0], r[1], r[2], r[3]) for r in rows]
    finally:
        cur.close()
        conn.close()


@app.post("/users/", response_model=User)
def create_user(user: UserCreate):
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO users (name, login, password) VALUES (%s, %s, %s) RETURNING id, name, login, password",
            (user.name, user.login, user.password),
        )
        r = cur.fetchone()
        conn.commit()
        return User(r[0], r[1], r[2], r[3])
    finally:
        cur.close()
        conn.close()


@app.get("/products/", response_model=List[Product])
def get_products():
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute("SELECT id, name, category, price FROM products ORDER BY id")
        rows = cur.fetchall()
        return [Product(r[0], r[1], r[2], float(r[3])) for r in rows]
    finally:
        cur.close()
        conn.close()


@app.post("/products/", response_model=Product)
def create_product(product: ProductCreate):
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO products (name, category, price) VALUES (%s, %s, %s) RETURNING id, name, category, price",
            (product.name, product.category, product.price),
        )
        r = cur.fetchone()
        conn.commit()
        return Product(r[0], r[1], r[2], float(r[3]))
    finally:
        cur.close()
        conn.close()


@app.get("/orders/", response_model=List[Order])
def get_orders():
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute("SELECT id, user_id, product_id, status FROM orders ORDER BY id")
        rows = cur.fetchall()
        return [Order(r[0], r[1], r[2], r[3]) for r in rows]
    finally:
        cur.close()
        conn.close()


@app.post("/orders/", response_model=Order)
def create_order(order: OrderCreate):
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO orders (user_id, product_id, status) VALUES (%s, %s, %s) RETURNING id, user_id, product_id, status",
            (order.user_id, order.product_id, order.status),
        )
        r = cur.fetchone()
        conn.commit()
        return Order(r[0], r[1], r[2], r[3])
    finally:
        cur.close()
        conn.close()
