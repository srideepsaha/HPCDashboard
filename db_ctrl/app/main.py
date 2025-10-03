from fastapi import FastAPI
import psycopg2

app = FastAPI()

@app.get("/")
def read_root():
    conn = psycopg2.connect(
        dbname="hpcrmdb",
        user="postgres_agent",
        password="BreadnButter-H18F-25T3-COMP9900",
        host="postgres",
        port="5432"
    )
    cur = conn.cursor()
    cur.execute("SELECT version();")
    version = cur.fetchone()
    cur.close()
    conn.close()
    return {"PostgreSQL version": version[0]}

@app.get("/items")
def get_items():
    # SELECT * FROM items
    ...

@app.get("/items/{item_id}")
def get_item(item_id: int):
    # SELECT * FROM items WHERE id = item_id
    ...

from pydantic import BaseModel

class Item(BaseModel):
    name: str
    price: float

@app.post("/items")
def create_item(item: Item):
    # INSERT INTO items (name, price) VALUES (...)
    ...

@app.put("/items/{item_id}")
def update_item(item_id: int, item: Item):
    # UPDATE items SET name = ..., price = ... WHERE id = item_id
    ...

@app.delete("/items/{item_id}")
def delete_item(item_id: int):
    # DELETE FROM items WHERE id = item_id
    ...

@app.get("/stats")
def get_stats():
    conn = psycopg2.connect(...)
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) FROM users;")
    user_count = cur.fetchone()[0]
    cur.execute("SELECT AVG(price) FROM orders;")
    avg_price = cur.fetchone()[0]
    cur.close()
    conn.close()
    return {
        "total_users": user_count,
        "average_order_price": avg_price
    }

@app.get("/search")
def search_items(query: str):
    conn = psycopg2.connect(...)
    cur = conn.cursor()
    cur.execute("SELECT * FROM items WHERE name ILIKE %s;", (f"%{query}%",))
    results = cur.fetchall()
    cur.close()
    conn.close()
    return {"results": results}


