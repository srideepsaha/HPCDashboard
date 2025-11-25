# HPC Resource Dashboard

A containerised **FastAPI + React + PostgreSQL** app for visualising HPC job resource usage.

This guide focuses on **how to run** the project.

---

## 1. Prerequisites

- Docker & Docker Compose installed
- A Clerk project (if you want authentication to work)
- (Optional) ngrok account for public tunnelling

---

## 2. Basic Setup

1. Clone or unpack the project.
2. In the project root, create a `.env` file:

   POSTGRES_USER=postgres_agent
   POSTGRES_PASSWORD=your_password
   POSTGRES_DB=hpcrmdb

   CLERK_PUBLISHABLE_KEY=pk_...
   CLERK_SECRET_KEY=sk_...
   CLERK_JWKS_URL=https://api.clerk.com/v1/jwks

   NGROK_AUTHTOKEN=your_ngrok_token   # optional

3. Make sure `init.sql` is in the project root (it is run automatically on first DB start).

---

## 3. Run with Docker (Recommended)

From the project root:
```bash
   docker compose up --build
```
The first run may take a few minutes (containers + frontend build).

### URLs

- Frontend (React UI):            http://localhost:8080
- Backend API (FastAPI):          http://localhost:5001
- Backend docs (if enabled):      http://localhost:5001/docs
- PostgreSQL (from host tools):   localhost:5433
- ngrok dashboard (optional):     http://localhost:4040

If everything is working, visiting `http://localhost:8080` should show the frontend.  
Frontend calls backend via an internal Nginx proxy (`/api/...` → `db_ctrl:5000`).

---

## 4. Quick Auth Check (Clerk + Backend)

Once you have a Clerk user set up and are signed in via the frontend:

- Click the test auth button (if present in the UI) to:
  - Retrieve a JWT using Clerk’s `Authentication` template
  - Call `http://localhost:5001/whoami`
  - See the backend-returned user data (username, id, etc.)

If this works, frontend and backend auth wiring is correct.

---

## 5. Useful Docker Commands

Stop services (keep database data):
```bash
   docker compose down
```
Stop services and wipe database data (clean slate):
```bash
   docker compose down --volumes --remove-orphans
```
Rebuild everything cleanly (e.g. after big code changes):
```bash
   docker compose build --no-cache
   docker compose up
```
Rebuild container after modifying frontend code
```bash
   docker compose build --no-cache frontend
```

---

## 6. Common Issues & Fixes

- **DB init or schema not applied**
  - The `init.sql` script only runs on first DB initialisation.
  - To reset: `docker compose down --volumes && docker compose up --build`

- **Frontend loads but API calls fail**
  - Check backend is running: `docker compose ps`
  - Ensure ports 5001 (host) and 5000 (container) are free
  - Inside Docker, backend is `db_ctrl:5000`; host uses `http://localhost:5001`

- **Auth errors (401/403 on /whoami)**
  - Confirm you are using a Clerk JWT from template `Authentication`
  - Check `CLERK_*` variables and JWKS URL in `.env`
  - Tokens expire quickly; refresh the page and try again

---

## 7. Summary

- Use `docker compose up --build` for the simplest full-stack run.
- Visit `http://localhost:8080` for the UI.
- Use `http://localhost:5001` (and `/docs`) to inspect the API.
- Reset the system with `docker compose down --volumes` if the DB gets messy.

---

## 8. Additional Documentation

| Component | Description | Link |
|----------|-------------|------|
| Logger | Logging utilities & handlers | [README](./logger/README.md) |
| Frontend | React UI & build instructions | [README](./frontend/README.md) |
| Backend | FastAPI service & routes | [README](./db_ctrl/README.md) |

