# GitHub upload manifest

## Include

- `backend/`, `user-app/`, and `admin/` source files
- Prisma schema, migration directories, and migration lock file
- Root and workspace `package.json` and lockfiles
- `.env.example`
- `README.md`, setup/deployment/environment/API/database/security/testing documentation
- `docs/`, diagrams, and intentionally reviewed deliverables
- `CONTRIBUTING.md`, `SECURITY.md`, and project change history

## Exclude

- `.env`, `.env.*` except `.env.example`
- `node_modules/`, `.next/`, `.next-build*/`, `dist/`, caches, logs, and temporary files
- `uploads/` and private evidence
- Private keys, certificates, tokens, generated secrets, and local database dumps
- Unreviewed local notes, debug artifacts, or user data

## Pre-upload checklist

- Review `git status` and inspect every untracked file.
- Confirm no secret values appear in tracked files or history.
- Confirm environment examples contain placeholders only.
- Run `npm install`, `npm run typecheck`, `npm run db:validate`, and the three build scripts.
- Run provider/device tests separately; compilation does not prove runtime delivery.
- Choose and add a license before public distribution.
