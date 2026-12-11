# SafeSpace 2026

SafeSpace is a safety-focused web platform for personal emergency assistance, trusted-contact coordination, incident records, AI-assisted safety conversations, and Journey Guardian check-ins. It contains a citizen-facing application, an administrative application, and an Express/Prisma backend.

## Problem and proposed solution

People may need a discreet way to request help, share an emergency location, preserve incident evidence, contact trusted people, and access practical safety guidance. SafeSpace combines those workflows behind authenticated user and administrator applications while keeping device-only evidence local when the user chooses that mode.

## Main features

Implemented or statically verified:

- User registration, login, refresh, password recovery, profile, and trusted contacts.
- SOS creation, cancellation, resolution, location breadcrumbs, history, and notification records.
- Incident records and authenticated owner-scoped evidence upload/download.
- Gemini text chat and Gemini Live integration points.
- In-app, email, and Telegram notification integrations.
- Admin dashboard, user management, alert/cluster views, analytics, settings, and Gemini usage views.
- Journey Guardian persistence, location updates, arrival/cancellation, and overdue event recording.
- Browser-local IndexedDB evidence, camera/photo capture, Fake Call simulation, Self-Defense Academy, and map search UI.

Partial or externally dependent:

- Real email, Telegram, Gemini Live, GPS, camera, microphone, and emergency delivery require configured providers and browser/device permissions.
- Journey overdue notifications are persisted as pending when no SMS provider is configured; SMS delivery is not claimed.
- Fake Call is a local visual/audio simulation and does not place telephone calls.
- Nearby Safe Places uses map/search UI; there is no SafeSpace safe-place backend or guaranteed routing service.
- Device-only recordings are not automatically attached to or uploaded with an SOS alert.
- A browser cannot guarantee background GPS updates after suspension, closure, or restart.

## Architecture and stack

```text
user-app (Next.js :3001) ─┐
                           ├─ backend (Express/TypeScript :5000) ─ Prisma ─ MySQL
admin (Next.js :3000) ────┘                         ├─ Gemini
                                                     ├─ email/Telegram
                                                     └─ private upload storage
```

- Backend: Node.js, Express, TypeScript, Prisma, MySQL, JWT, Socket.IO.
- Frontends: Next.js 14, React 18, TypeScript, Tailwind CSS, Axios.
- AI: Google Gemini through `@google/genai`.
- Evidence: authenticated server storage for incident uploads and browser IndexedDB for device-only evidence.

## Directory structure

```text
backend/       API, controllers, services, middleware, Prisma schema/migrations
user-app/      Citizen Next.js application
admin/         Admin Next.js application
docs/          Architecture, security, API, database, testing, and diagrams
deliverables/  Hackathon presentation and project deliverables
tools/         Documentation/presentation helper scripts
```

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- MySQL 8 or newer
- Git

## Installation and configuration

```bash
git clone <repository-url>
cd "safespace app new"
npm install
cp .env.example backend/.env
```

Edit `backend/.env` with real, private values. The example contains placeholders only. Required and optional variables are documented in [ENVIRONMENT_VARIABLES.md](docs/configuration/ENVIRONMENT_VARIABLES.md). Frontends use `NEXT_PUBLIC_API_URL` in `user-app/.env.local` and `admin/.env.local` when the default backend URL is not suitable.

Create a MySQL database and user, then set a URL such as:

```text
mysql://user:password@127.0.0.1:3306/safespace
```

Generate Prisma Client and validate the schema:

```bash
npm run db:validate
cd backend
npx prisma generate
```

Apply migrations only after reviewing the deployment environment and backup policy. This repository does not reset or modify databases automatically.

## Development

Run each service in a separate terminal:

```bash
npm run dev:backend
npm run dev:user
npm run dev:admin
```

Useful root scripts:

```bash
npm run build:backend
npm run build:user
npm run build:admin
npm run typecheck
npm run lint
npm run db:validate
npm run test:e2e
```

`test:e2e` is an environment-dependent integration suite. It requires configured backend credentials, a reachable MySQL database, and external services as applicable; it is not a substitute for browser/device or production-provider testing.

## Testing and validation

Builds and TypeScript checks validate compilation only. Camera, microphone, GPS, Gemini Live, email, Telegram, SMS, database behavior, upload security, and emergency delivery require manual or environment-backed tests. See [TESTING_STATUS.md](docs/testing/TESTING_STATUS.md) and [DEPLOYMENT_GUIDE.md](docs/deployment/DEPLOYMENT_GUIDE.md).

## Security and privacy

- Never commit `.env`, tokens, private keys, certificates, uploads, or generated secrets.
- Do not place service credentials in frontend code.
- Evidence download is authenticated and owner-scoped; device-only evidence remains in browser storage unless explicitly exported by the user.
- JWTs are currently handled by the existing frontend authentication design; XSS protection and dependency updates remain important operational responsibilities.
- Report suspected vulnerabilities privately according to [SECURITY.md](SECURITY.md).

## Limitations and future work

The project does not currently guarantee emergency delivery, background tracking, SMS delivery, real telephony, provider availability, or AI correctness. Future work includes provider-backed SMS with delivery status, stronger browser session storage, automated authorization/upload tests, observability, backup/restore drills, and approved safe-place and emergency-media backend contracts.

## Contributing and license

Contribution rules are in [CONTRIBUTING.md](CONTRIBUTING.md). The project owner must choose and add a license before public distribution; no license is currently asserted by this repository.
