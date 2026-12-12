# Lifestyle OS

Lifestyle OS is a full-stack lifestyle management application that gamifies fitness, nutrition, and habit goals. Administrators publish shared quests and manage catalog content; users complete quests to earn virtual coins, then spend those coins on store items, city buildings, and building upgrades.

Developed as a three-person Computer Programming capstone project at **Red Deer Polytechnic**.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, JavaScript, Vite, CSS, pixel-art assets |
| Backend | Python, FastAPI, Pydantic |
| Database | PostgreSQL 17, SQLAlchemy, Psycopg |
| Database migrations | Alembic |
| Authentication | JWT bearer tokens, Argon2 password hashing |
| Development | Docker Compose, Git, GitHub |
| Testing | Pytest, FastAPI TestClient, isolated PostgreSQL test database |

## Features

- **Authentication and roles:** Registration, login, protected API endpoints, and `ADMIN`/`USER` authorization. New accounts receive the `USER` role. A wallet is created during registration.
- **Global quests:** Administrators create and activate/deactivate fitness, nutrition, and habit goals. Every user can complete each eligible quest once and receive a separate reward.
- **Virtual wallet:** Coin balances, mock deposits, reward credits, purchase debits, and transaction history. Wallet updates use database transactions, row-level locks, and idempotency safeguards.
- **Store:** Administrators create and update store items. Users can browse active items and purchase them with virtual coins.
- **Virtual city:** Users purchase buildings and upgrade them through three levels. The React frontend displays a pixel-art city with building and terrain assets. Purchases and upgrades are recorded as wallet transactions.
- **Admin panel:** React interface for managing global goals and city-building catalog details.

Coins are simulated. No real-money payments are processed. Goal completion is self-reported.

## Architecture

```text
React + Vite frontend
        |
        | HTTP / JSON + JWT
        v
FastAPI routes and Pydantic schemas
        |
        v
Goal, wallet, store, and city services
        |
        v
SQLAlchemy + Psycopg
        |
        v
PostgreSQL (Docker Compose)
```

Balance changes and their ledger or ownership records are committed together. PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) serializes wallet updates; uniqueness constraints and idempotency keys protect against duplicate rewards and charges. Monetary values use Python `Decimal` and PostgreSQL `NUMERIC` types.

## Local Setup

**Prerequisites:** Python 3, Node.js/npm compatible with Vite, Docker Desktop with Compose, and Git.

### 1. Clone and start the database

```bash
git clone https://github.com/CalvinTyminski/CapstoneLifeStyleOS.git
cd CapstoneLifeStyleOS
docker compose up -d
```

Docker Compose starts PostgreSQL on port `5432` with the local development credentials defined in `docker-compose.yml`.

### 2. Configure the backend

**macOS / Linux:**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

**Windows PowerShell:**

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-windows.txt
Copy-Item .env.example .env
```

Set `DATABASE_URL` in `backend/.env` to the local PostgreSQL credentials in `docker-compose.yml`, and set `JWT_SECRET_KEY` to a strong random secret. Never commit `.env`.

### 3. Apply migrations and seed the catalogs

From `backend/`:

```bash
alembic upgrade head
python seed_store.py
python seed_city.py
```

### 4. Run the backend

From `backend/`, with the virtual environment active:

```bash
uvicorn app.main:app --reload
```

- API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health

### 5. Run the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open the local address printed by Vite (typically http://localhost:5173).

### Local administrator setup

Newly registered accounts receive the `USER` role. For local development, register a separate administrator account, then promote only that account through PostgreSQL:

```bash
docker compose exec db psql -U lifestyle -d lifestyle_os
```

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com' AND role = 'USER';
```

Replace the example email with the registered administrator's address. Public registration does not permit assigning `ADMIN`.

## API Overview

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/auth/me` | Authenticated |
| `GET` | `/api/goals` | Authenticated |
| `POST` | `/api/goals` | Admin |
| `PATCH` | `/api/goals/{goal_id}/status` | Admin |
| `POST` | `/api/goals/{goal_id}/complete` | User |
| `GET` | `/api/wallet` | Authenticated |
| `GET` | `/api/wallet/transactions` | Authenticated |
| `POST` | `/api/wallet/mock-deposits` | Authenticated |
| `GET` | `/api/store/items` | Authenticated |
| `POST` | `/api/store/items` | Admin |
| `PATCH` | `/api/store/items/{item_id}` | Admin |
| `POST` | `/api/store/purchases` | User |
| `GET` | `/api/store/purchases` | User |
| `GET` | `/api/city/buildings` | Public |
| `GET` | `/api/city/my-buildings` | Authenticated |
| `POST` | `/api/city/purchases` | User |
| `POST` | `/api/city/upgrades` | User |
| `GET` | `/api/city/admin/buildings` | Admin |
| `PATCH` | `/api/city/admin/buildings/{building_id}` | Admin |

Protected endpoints require a JWT bearer token. Mock deposits, store purchases, city purchases, and upgrades use an `Idempotency-Key` request header.

## Automated Tests

Backend integration tests run against a separate PostgreSQL database (`lifestyle_os_test`). Create it once, if it does not already exist:

```bash
# From the repository root
docker compose exec db psql -U lifestyle -d postgres -c 'CREATE DATABASE lifestyle_os_test;'
```

Run the tests from `backend/` with the virtual environment active:

```bash
python -m pytest -v
```

**Latest reported result (December 2026): 29 passed, 0 failed, 1 dependency deprecation warning; 4.77 seconds.** The suite covers authentication, RBAC, global quest rewards, duplicate-claim prevention, wallet deposits, rollback, concurrent deposits, store purchases, and city purchase/upgrade permissions.

Test fixtures modify and reset data in the dedicated test database. Do not point them at the development database.

## Project Status

The backend, React dashboard, admin interface, virtual economy, and pixel-art city are implemented. Further work includes a production deployment, additional end-to-end browser testing, and operational hardening.

## Repository

https://github.com/CalvinTyminski/CapstoneLifeStyleOS
