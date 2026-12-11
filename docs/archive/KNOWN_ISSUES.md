# SafeSpace 2026 — Known Issues

## Phase 1 (Scaffold)

None critical. Notes:

- **npm workspaces hoisting**: Shared `@types/*` packages might need to be in both backend and root; watch for TS resolution issues.
- **Prisma `cuid()`**: Node 26 compatibility — monitor after `prisma generate`.
- **node-telegram-bot-api**: Polling mode must be disabled in production; use webhook mode instead.

## To Watch

- Socket.io CORS in production — ensure `FRONTEND_URL` env var is set correctly.
- Multer file size limits — default 10MB; adjust in `upload.ts` if needed.
- Gemini API rate limits — implement token-bucket or queue if heavy usage.

---
_Add new issues here as they are discovered_
