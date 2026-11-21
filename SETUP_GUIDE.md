# SafeSpace 2026 — Setup Guide

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | >= 20 (tested on v26.13.1) |
| npm | >= 10 (tested on 11.20.0) |
| PostgreSQL | >= 14 |
| Git | >= 2.40 |

## First-Time Setup

### 1. Clone the repo

```bash
git clone <repo-url>
cd "safespace app new"
```

### 2. Install all dependencies

```bash
npm install
```

> This runs `npm install` in `backend/`, `admin/`, and `user-app/` via workspaces.

### 3. Set up environment variables

```bash
cp .env.example backend/.env
# Edit backend/.env with your real values
```

### 4. Set up PostgreSQL

```bash
# Create a database
createdb safespace_db

# Run migrations
cd backend
npx prisma migrate dev --name init
npx prisma generate
```

### 5. Start development servers

**Backend** (port 5000):
```bash
cd backend
npm run dev
```

**Admin Panel** (port 3000):
```bash
cd admin
npm run dev
```

**User App** (port 3001):
```bash
cd user-app
npm run dev
```

## Useful Scripts

```bash
# Backend
npm run dev        # ts-node-dev watch mode
npm run build      # tsc compile to dist/
npm run start      # run compiled dist/server.js
npm run db:migrate # prisma migrate dev
npm run db:studio  # prisma studio UI

# Admin / User App
npm run dev        # Next.js dev server
npm run build      # Production build
npm run start      # Serve production build
```

## Env Variables

See `ENVIRONMENT_VARIABLES.md` for the full list and descriptions.
