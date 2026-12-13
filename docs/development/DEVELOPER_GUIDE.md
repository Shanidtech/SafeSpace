# Developer guide

## Prerequisites

Use Node.js 20+, npm 10+, and a reachable MySQL database. Install dependencies from the repository root:

```powershell
npm install
Copy-Item .env.example backend\.env
```

Fill required backend values in `backend/.env`; keep credentials out of source control. Configure `NEXT_PUBLIC_API_URL` in `user-app/.env.local` and `admin/.env.local` only when the default API URL is unsuitable. The source currently reads that variable; it does not read `NEXT_PUBLIC_SOCKET_URL`.

## Database

```powershell
npm run db:validate
cd backend
npx prisma generate
npx prisma migrate dev
```

Use `npm run db:push` only for an explicitly chosen non-migration workflow. Back up shared environments before migration.

## Run services

```powershell
npm run dev:backend
npm run dev:user
npm run dev:admin
```

The configured defaults are backend `5000`, admin `3000`, and user app `3001`.

## Checks and builds

```powershell
npm run typecheck
npm run lint
npm run build:backend
npm run build:user
npm run build:admin
npm run test:e2e
```

`test:e2e` is environment-dependent and uses `backend/src/e2e_test_suite.ts`. There are no separate Jest/Vitest scripts in the inspected package manifests.

## Troubleshooting

- Missing required environment variable: check `backend/.env` and `backend/src/config/index.ts`.
- CORS errors: align `FRONTEND_URL`, `ADMIN_URL`, and the frontend API URL with the actual origins.
- Prisma connection failures: verify MySQL reachability and `DATABASE_URL`, then run `npm run db:validate`.
- Upload failures: check `UPLOAD_DIR`, writable storage, allowed MIME types, and `MAX_FILE_SIZE_MB`.
- Provider failures: confirm Gemini, SMTP, and Telegram configuration; provider absence is intentionally handled as a degraded capability in several services.
