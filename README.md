# HPC Sprint 3(in Progress)

# HPC Resource Dashboard — Clerk + FastAPI Auth Integration

## Summary
This document outlines all authentication and backend integration features added, describing the system without code.

---

## 1. Authentication Overview
- Integrated **Clerk** for user management (sign-up, sign-in, sessions).
- Added **custom JWT template** in Clerk named `Authentication`.
- JWT includes the `username` field for backend verification.
- Frontend fetches the Clerk token and communicates securely with FastAPI.

---

## 2. FastAPI Backend Integration
- Configured `fastapi-clerk-auth` for JWT validation using Clerk’s JWKS URL.
- Added full CORS middleware for local testing.
- Created `/whoami` protected route:
  - Accepts Bearer tokens.
  - Validates token authenticity and extracts claims.
  - Returns decoded data including `username`, `user_id`, and all claims.

---

## 3. Frontend Features (React)
- **Signup Flow**
  - Custom validation for username, password, and confirmation.
  - Clerk’s `signUp.create()` registers users with `username`, `firstName`, and `lastName`.
  - Automatic redirect to dashboard after successful registration.

- **Signin Flow**
  - Uses Clerk’s built-in `signIn` method.
  - Redirects authenticated users to `/dashboard`.

- **App Structure**
  - Routes for `/signup`, `/signin`, `/dashboard`, `/profile`, and dynamic job pages.
  - Displays appropriate components based on the current path.

- **Sign In/Out Buttons**
  - Controlled by Clerk’s `SignedIn` wrapper to ensure context-aware display.
  - `signOut()` clears session and redirects to `/signin`.

---

## 4. Backend Communication (JWT Validation Test)
- **TestAuthButton** added to main landing page:
  - Calls `getToken({ template: 'Authentication' })` to retrieve JWT.
  - Sends token to `http://localhost:5001/whoami`.
  - Displays backend response showing verified `username`.
  - Shows `alert()` with decoded backend payload for debugging.

- **SignedInUsername** component:
  - Uses Clerk’s `useUser()` hook to instantly show the username or email.
  - Provides a frontend-only display of identity (no backend call).
  - Appears under the green test button when signed in.

---

## 5. Data Flow Summary
1. User signs up and creates a Clerk session.
2. Frontend retrieves Clerk JWT from the custom template.
3. JWT is sent in `Authorization: Bearer <token>` to FastAPI.
4. FastAPI validates the JWT with Clerk’s JWKS keys.
5. Backend returns decoded claims including username.
6. Frontend displays verified username from backend and direct Clerk info.

---

## 6. Key Behaviors
- The green “Test Backend Auth” button is visible only when signed in.
- Username appears under the button after backend verification.
- `SignedInUsername` always shows the current signed-in user via Clerk.
- Both frontend and backend display consistent identity data.
- Alerts/logs confirm correct JWT exchange between client and server.

---

## 7. Debugging Checklist
- Ensure JWT template name matches `"Authentication"`.
- Verify backend `/whoami` route URL (`http://localhost:5001`).
- Confirm that Clerk dashboard’s JWKS URL matches your FastAPI config.
- JWT expiration (default 60s) requires prompt request for testing.
- If 403 errors occur, the token may be invalid or expired.

---

## 8. Summary of Added Components
| Layer | Component / Feature | Purpose |
|--------|----------------------|----------|
| Backend | `/whoami` | Auth-guarded endpoint returning username |
| Frontend | `TestAuthButton` | Calls backend, validates token |
| Frontend | `SignedInUsername` | Displays Clerk user info directly |
| Clerk | JWT Template | Adds `username` claim for backend use |
| Auth | SignIn/SignUp forms | Custom validation and user session setup |

---

## 8. Run Instructions
To build and run the entire stack properly:

```bash
docker compose build --no-cache frontend
docker compose up --build
```

---

## 9. System Highlights
- End-to-end identity verification (Clerk → JWT → FastAPI).
- Secure CORS-enabled backend testing.
- Reusable `useUser()` and `useAuth()` integration.
- Minimal UI for testing backend connectivity.
- Verified flow between Clerk, frontend, and backend without manual curl.

---

## 10. Outcome
The final setup ensures a secure, functional, and testable authentication bridge:
- Users authenticate via Clerk.
- Backend verifies tokens and extracts usernames.
- Frontend confirms both Clerk-side and backend-side identities.
- All new features work locally with Docker-exposed port `5001`.

---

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
├── frontend/             # React frontend (See frontend/README.md for details)
│   ├── src/              # Source code (Components, Pages, Hooks)
│   ├── cypress/          # E2E Tests
│   ├── package.json
│   └── README.md         # Comprehensive frontend documentation
├── init.sql              # Optional DB init script (runs on first boot)
└── docker-compose.yml
```

---

## 💻 Frontend Overview

The frontend is a **React** application styled with **Tailwind CSS** and secured by **Clerk**.

- **Documentation:** See [`frontend/README.md`](frontend/README.md) for a detailed guide on components, testing, and setup.
- **Key Features:**
    - Real-time dashboard with SVG charts.
    - Job submission and monitoring.
    - User profile management.
- **Testing:** Includes Unit (Jest) and E2E (Cypress) test suites.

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
