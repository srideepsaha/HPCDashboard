# How to test the backend (with in-memory mode)

```
cd db_ctrl
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

uvicorn app.main:app --reload --port 5000
```

Open:
- **Dashboard**: http://localhost:5000  
- **Swagger UI**: http://localhost:5000/docs
