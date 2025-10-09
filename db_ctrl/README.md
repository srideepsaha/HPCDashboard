# How to run this db server

1. Make sure Docker is installed and running  
2. Run `docker pull postgres:latest` to get the latest PostgreSQL version  
3. Run `docker-compose up --build` in the same directory as `docker-compose.yml` to start the container  
4. Once the server is fully loaded, open [http://localhost:5000](http://localhost:5000) in your browser. A makeshift dashboard interface will be available to get you started.

# Advanced instructions

1. You can find the testing schema in `init.sql` in the same directory. This file runs once—on first setup—to create the initial tables.
2. To load your own schema, put your SQL in a file (e.g., `mySQL.sql`) and run it inside the container using one of the following commands:

### macOS / Linux
```bash
cat mySQL.sql | docker exec -i my_postgres psql -U postgres_agent -d hpcrmdb
```

### Windows
- **PowerShell**
  ```powershell
  Get-Content .\mySQL.sql | docker exec -i my_postgres psql -U postgres_agent -d hpcrmdb
  ```
- **cmd.exe**
  ```cmd
  type mySQL.sql | docker exec -i my_postgres psql -U postgres_agent -d hpcrmdb
  ```

3. You can also test the server by visiting [http://localhost:5000/test](http://localhost:5000/test)

---

# Swagger UI

You can explore and test all available endpoints using the built-in Swagger interface:

- Open [http://localhost:5000/docs](http://localhost:5000/docs)

### Example: Testing `/ingest/psutil`

To test the `POST /ingest/psutil` route using Swagger:

1. Open the Swagger UI at [http://localhost:5000/docs](http://localhost:5000/docs)  
2. Select `"text/plain"` from the dropdown menu for "Request body"  
3. Paste NDJSON content from your `psutil_usage.log` file into the "Edit Value" field  
4. Click "Execute" to submit the request

---

## A quick summary for all the access methods (for table `test`)

### General

| Method | Path         | Description                            |
|--------|--------------|----------------------------------------|
| `GET`  | `/`          | Serves the dashboard HTML page         |
| `GET`  | `/version`   | Returns PostgreSQL version info        |
| `GET`  | `/stats`     | Returns total number of records in `test` table |

---

### Data Operations

| Method   | Path              | Description                          | Example Usage |
|----------|-------------------|--------------------------------------|---------------|
| `GET`    | `/test`           | Fetch all records from `test` table  | —             |
| `POST`   | `/test`           | Insert a single JSON record          | —             |
| `POST`   | `/test/bulk`      | Insert multiple JSON records (array or NDJSON) | —             |
| `PUT`    | `/test/{item_id}` | Update record by ID                  | `/test/5`     |
| `DELETE` | `/test/{item_id}` | Delete record by ID                  | `/test/5`     |

---

### Search

| Method | Path             | Description                                      | Example Usage |
|--------|------------------|--------------------------------------------------|---------------|
| `GET`  | `/test/search`   | Exact match search on JSON fields               | `/test/search?status=active&type=admin` |
| `GET`  | `/test/psearch`  | Pattern match (ILIKE) on JSON fields            | `/test/psearch?status=ac%ve&type=ad_in` |

