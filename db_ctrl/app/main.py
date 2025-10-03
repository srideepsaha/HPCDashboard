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
