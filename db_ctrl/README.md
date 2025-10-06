# How to run this db server

1. Make sure Docker is installed and running
2. Run `docker pull poatgres:latest` to get the latest postgres version
2. Run `docker-compose up --build` in the same directory of `docker-compose.yml` to start the container
3. When it is fully load, load http://localhost:5000/ in your browser. I have a makeshift interface to get you started.

# Advanced instruction

1. You can find the testing schema in init.sql in the same directory. This file will run once, the first time you setup the container, to create the init tables.
2. To load your own schema, put your SQL in a file, say mySQL.sql, and run it in the container using one of the following commands

* macOS:
  * cat mySQL.sql | docker exec -i my_postgres psql -U postgres_agent -d hpcrmdb

* Linux:
  * cat mySQL.sql | docker exec -i my_postgres psql -U postgres_agent -d hpcrmdb

* Windows:
  * Powershell
    * Get-Content .\mySQL.sql | docker exec -i my_postgres psql -U postgres_agent -d hpcrmd
  * cmd.exe
    * type mySQL.sql | docker exec -i my_postgres psql -U postgres_agent -d hpcrmdb

3. You can also test the server by http://localhost:5000/test. 

## A quick summary for all the access methods (for table `test`).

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
| `POST`   | `/test/bulk`      | Insert multiple JSON records (array) | —             |
| `PUT`    | `/test/{item_id}` | Update record by ID                  | `/test/5`     |
| `DELETE` | `/test/{item_id}` | Delete record by ID                  | `/test/5`     |

---

### Search

| Method | Path             | Description                                      | Example Usage |
|--------|------------------|--------------------------------------------------|---------------|
| `GET`  | `/test/search`   | Exact match search on JSON fields               | `/test/search?status=active&type=admin` |
| `GET`  | `/test/psearch`  | Pattern match (ILIKE) on JSON fields            | `/test/psearch?status=ac%ve&type=ad_in` |
