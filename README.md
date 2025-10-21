# HPC Sprint 1 Full-Stack App

A full-stack **FastAPI + React + PostgreSQL** application, fully containerized using **Docker Compose**.

---

## 🧱 Project Structure
```
project-root/
├── db_ctrl/              # FastAPI backend
│   ├── app/
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/             # React frontend (Create React App)
│   ├── src/
│   │   ├── api.js        # → API helper for backend calls
│   │   └── DashboardHome.jsx  # → Updated with Submit Job button
│   ├── public/
│   ├── package.json
│   ├── nginx.conf
│   └── Dockerfile
├── init.sql              # Optional DB init script (runs on first boot)
└── docker-compose.yml
```

---

## ⚙️ Ports Overview

| Service   | Description                  | Internal Port | Host Access URL               |
|------------|-----------------------------|---------------|-------------------------------|
| **Frontend** | React + Nginx static site | `80`          | [http://localhost:8080](http://localhost:8080) |
| **Backend**  | FastAPI (Uvicorn) API     | `5000` → exposed as **5001** | [http://localhost:5001](http://localhost:5001) |
| **Database** | PostgreSQL                | `5432`        | `localhost:5432`              |

> The frontend automatically proxies `/api/...` requests to the backend (see `frontend/nginx.conf`).

---

## 🚀 Run the Stack

Make sure Docker and Docker Compose are installed.

### 1. Build and start all services
```bash
docker compose up --build
```

This will:
- Build the React frontend and serve it with Nginx  
- Build and run the FastAPI backend  
- Start a PostgreSQL database  
- Wire everything together via Docker networking  

When it’s ready:
- Frontend → http://localhost:8080  
- Backend API → http://localhost:5001  
- Database → localhost:5432 (user `postgres_agent`, DB `hpcrmdb`)

---

## 🧪 API Testing

Insert sample data via frontend proxy:
```bash
curl -X POST http://localhost:8080/api/test/bulk \
  -H "Content-Type: application/json" \
  -d '[
    {"user_id":"demo1","job_name":"pi_calc","cpu_pct_sum":280.5},
    {"user_id":"demo2","job_name":"fft","cpu_pct_sum":310.1}
  ]'
```

List existing records:
```bash
curl http://localhost:8080/api/test
```

You can also call the backend directly:
```bash
curl http://localhost:5001/test
```

---

## 🧹 Useful Commands

| Action | Command |
|--------|----------|
| Stop containers but keep volumes | `docker compose down` |
| Stop **and** delete database data | `docker compose down --volumes` |
| View logs | `docker compose logs -f` |
| Rebuild everything cleanly | `docker compose build --no-cache` |

---

## 🧰 Environment / Credentials

| Variable | Default Value | Description |
|-----------|----------------|-------------|
| `POSTGRES_USER` | `postgres_agent` | DB username |
| `POSTGRES_PASSWORD` | `BreadnButter-H18F-25T3-COMP9900` | DB password |
| `POSTGRES_DB` | `hpcrmdb` | Database name |

---

## 🧩 Development (non-Docker mode)

Run backend manually:
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 5000
```

Run frontend manually (hot reload at localhost:3000):
```bash
cd frontend
npm install
export REACT_APP_API_BASE_URL=http://localhost:5000
npm start
```

> In this mode, your React app runs at **http://localhost:3000**, talking to the backend at **http://localhost:5000**.

To apply frontend changes in production Docker:
```bash
docker compose build frontend
docker compose up -d frontend
```
> Production build does **not** hot reload — you must rebuild the container after editing frontend code.

---

## ✅ Health Check Summary
- **Frontend** → http://localhost:8080  
- **Backend API Docs (Swagger)** → http://localhost:5001/docs  
- **Database** → `psql -h localhost -U postgres_agent -d hpcrmdb`

---

## 🧰 Troubleshooting

**Database init fails (`directory exists but is not empty`)**
```bash
docker compose down --volumes
docker compose up --build
```

**Frontend cannot find backend**
Check your `frontend/nginx.conf`:
```nginx
location /api/ {
  proxy_pass http://db_ctrl:5000/;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
}
```
> Even though backend maps `5001:5000` on the host, inside Docker the service still listens on **5000**, so keep `proxy_pass http://db_ctrl:5000/;`.

---

## 🔐 Authentication (Frontend Only)

The frontend uses [Clerk](https://clerk.com) for user management — no backend auth yet.

### Flow
1. **Sign Up** → Creates a new Clerk user account  
2. **Sign In** → Authenticates and stores a session  
3. **Return to Homepage (`/`)** → Displays a **Sign Out** button

---

**Author:** HPC Sprint 1 Team – COMP9900 (H18F Bread)
