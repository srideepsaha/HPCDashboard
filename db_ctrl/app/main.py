import psycopg2
from flask import Flask

app = Flask(__name__)

@app.route('/')
def hello():
    conn = psycopg2.connect(
        dbname="hpcrmdb",
        user="postgres_agent",
        password="BreadnButter-H18F-25T3-COMP9900",
        host="postgres",  # service name from docker-compose
        port="5432"
    )
    cur = conn.cursor()
    cur.execute("SELECT version();")
    version = cur.fetchone()
    cur.close()
    conn.close()
    return f"PostgreSQL version: {version[0]}"

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)