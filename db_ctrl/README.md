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

To test the route POST /ingest/psutil using Swagger, select "test/plain" from the dropdown menu for "Request body", and then copy and paste the content from the "psutil_usage.log" file in the "Edit Value" field then click "Execute". 