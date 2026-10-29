# OCP IndustrOps

A production and downtime monitoring platform built with **Next.js**, **NestJS**, **Drizzle ORM**, and **PostgreSQL**.

## Main features

- **Dashboard & analytics:** availability, MTBF/MTTR, downtime causes, production trends, and quality charts.
- **Interactive plant view:** equipment status and area flowsheets, with zoom and pan.
- **Logbook & shifts:** downtime events, maintenance activity, shift notes, and handover instructions.
- **Production tracking:** stock totalizers, product types, lab results, and reagent dosages.
- **Reports & users:** configurable PDF reports, user management, roles, and permissions.

## Screenshots

### Dashboard

![Dashboard with sample production and downtime data](docs/screenshots/dashboard.png)

### Analytics

![Availability, reliability, and time allocation charts](docs/screenshots/analytics.png)

### Plant view

![Interactive plant flowsheet showing equipment status](docs/screenshots/plant-view.png)

## Run locally

Requires **Node.js 22+**, **npm**, and **Docker with Compose**. Run the commands below from the repository root.

You will need configured environment files at `backend/.env` and `frontend/.env` before running the app.

### 1. Install dependencies and start the database

```bash
npm ci --prefix backend
npm ci --prefix frontend
docker compose up -d db --wait
npm --prefix backend run db:push
```

Use `db:push` to initialize a fresh local database; the current migration history contains duplicate definitions.

### 2. Start the app

Backend, in one terminal:

```bash
npm --prefix backend run start:dev
```

Frontend, in another terminal:

```bash
npm --prefix frontend run dev
```

Open **[localhost:3000](http://localhost:3000)**. The backend API runs at `http://localhost:3001/api`.

### 3. Add demo data (optional)

With the backend running and an existing `admin@ocp.ma` account:

```bash
node frontend/scripts/seed-flowsheet.mjs
node backend/scripts/seed-demo.cjs
```

Adds plant areas, equipment, departments, demo users, and 90 days of events, production readings, quality results, reagent usage, shift logs, and draft reports. Existing data and the admin password are preserved. Refresh the app afterward.

### Stop

Press **Ctrl+C** in each app terminal, then stop PostgreSQL:

```bash
docker compose stop db
```

Database data stays in the Docker volume for the next run.
