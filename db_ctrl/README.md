# How to run this db server

1. Make sure Docker is installed and running
2. Run `docker-compose up --build` in the same directory as `docker-compose.yml` to start the container  
3. Once the server is fully loaded, open [http://localhost:5001](http://localhost:5001) in your browser. A makeshift dashboard interface will be available to get you started. Note it is for demonstration purpose. For official usage, please see the SWAGGER backend tools at http://localhost:5001/docs.

# Advanced instructions

1. You can find the testing schema in `init.sql` in the project root folder. This file runs once—on first setup—to create the initial tables.
2. If the local db needs an update, you should run the following commands to refresh your database.
  - `docker compose down`
  - `docker volume rm capstone-project-25t3-9900-h18f-bread_pgdata`
  - `docker-compose up --build`
3. To run your own sql, run `docker exec -it my_postgres psql -U postgres_agent -d hpcrmdb`

---

# Swagger UI

You can explore and test all available endpoints using the built-in Swagger interface:

- Open [http://localhost:5001/docs](http://localhost:5001/docs)

### Example: Testing `/ingest/psutil`

To test the `POST /ingest/psutil` route using Swagger:

1. Open the Swagger UI at [http://localhost:5001/docs](http://localhost:5001/docs)  
2. Select `"text/plain"` from the dropdown menu for "Request body"  
3. Paste NDJSON content from your `psutil_usage.log` file into the "Edit Value" field  
4. Click "Execute" to submit the request
