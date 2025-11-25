# HPC Frontend

The frontend for the HPC Resource Dashboard, built with **React**, **Tailwind CSS**, and **Clerk** for authentication. It provides a responsive interface for monitoring job performance, submitting new jobs, and managing user profiles.

## Tech Stack

- **Core:** [React 19](https://react.dev/) (via Create React App)
- **Styling:** [Tailwind CSS 4](https://tailwindcss.com/)
- **Authentication:** [Clerk](https://clerk.com/)
- **Charts:** Custom SVG components & Recharts
- **Testing:** Jest, React Testing Library, Cypress
- **Build Tool:** React Scripts (Webpack)

## Project Structure

```
frontend/
├── public/              # Static assets
├── src/
│   ├── components/      # Reusable UI components (Charts, Tables, Modals)
│   ├── hooks/           # Custom React hooks (useTheme, etc.)
│   ├── utils/           # Helper functions (formatting, parsing)
│   ├── api.js           # Backend API integration
│   ├── DashboardHome.jsx # Main dashboard view
│   ├── JobDetails.jsx   # Detailed job view
│   ├── Profile.jsx      # User profile & settings
│   ├── SignIn.jsx       # Login page
│   ├── SignUp.jsx       # Registration page
│   └── index.css        # Global styles & Tailwind directives
|   |__ sse.js           # Live-Stream Configuration
├── cypress/             # End-to-end tests
└── package.json         # Dependencies & scripts
```

## Getting Started

### Prerequisites

- Node.js (v16+)
- npm or yarn

### Installation

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Environment Setup:**
    Create a `.env` file in the `frontend` directory (or use the existing one) with your Clerk publishable key:
    ```env
    REACT_APP_CLERK_PUBLISHABLE_KEY=pk_test_...
    REACT_APP_API_BASE_URL=http://localhost:5001
    ```

### Running Locally

Start the development server:
```bash
npm start
```
The app will run at [http://localhost:3000](http://localhost:3000).

### Building for Production

Create a production build:
```bash
npm run build
```
Output files will be in the `build` folder.

## Testing

### Unit & Integration Tests
Run unit tests using Jest and React Testing Library:
```bash
npm test
```

### End-to-End (E2E) Tests
Run E2E tests using Cypress:
```bash
# Open Cypress interactive runner
npx cypress open

# Run tests headlessly
npx cypress run
```

**Key Test Specs:**
- `auth_signin.cy.js`: Sign-in flow verification.
- `auth_signup.cy.js`: Sign-up flow verification.
- `dashboard.cy.js`: Dashboard rendering and KPI verification.
- `job_details.cy.js`: Job details view and interactions.
- `landing.cy.js`: Landing page checks.

## Styling & Theming

- **Tailwind CSS** is used for utility-first styling.
- **Dark Mode** is supported via the `dark` class on the `html` element, managed by the `useTheme` hook.
- **Custom Components:**
    - `TimeSeriesChart.jsx`: A responsive, "stock-style" SVG chart for performance metrics.
    - `ResourceGauge.jsx`: Circular gauge for CPU/Memory usage.

## API Integration

The frontend communicates with the FastAPI backend via `src/api.js`.
- **Authentication:** Requests include a Clerk-generated JWT in the `Authorization` header.
- **Endpoints:**
    - `GET /api/jobs/overview`: Dashboard KPIs.
    - `GET /api/jobs/:id`: Job details.
    - `POST /api/jobs/upload`: Bulk job upload.

## Docker

The frontend is containerized using Nginx for production serving.
```bash
# Build and run with Docker Compose (from root)
docker compose build --no-cache frontend
docker compose up --build 
```
