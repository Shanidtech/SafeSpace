# SafeSpace

<p align="center">
  <img src="assets/safespace-banner.svg" alt="SafeSpace — privacy-first personal safety platform" width="100%" />
</p>

<p align="center">
  <a href="docs/README.md">Documentation</a> · <a href="docs/api/API_DOCUMENTATION.md">API</a> · <a href="docs/database/DATABASE_SCHEMA.md">Database</a> · <a href="docs/security/SECURITY.md">Security</a>
</p>

SafeSpace is a developer-oriented personal safety platform for emergency assistance, trusted-contact coordination, incident records, AI-assisted safety conversations, and Journey Guardian check-ins. The repository contains a citizen-facing Next.js application, a separate administrative Next.js application, and an Express/Prisma backend.

> **Implementation status:** This README describes the current local source tree. Provider-backed delivery, browser permissions, and deployment behavior remain environment-dependent. SafeSpace is not a replacement for local emergency services.

## Overview

People may need a discreet way to request help, share an emergency location, preserve incident evidence, contact trusted people, and access practical safety guidance. SafeSpace combines those workflows behind authenticated user and administrator applications while distinguishing server-managed records from device-local evidence.

## Capabilities

Implemented in the current source tree:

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

## Feature showcase

| Area | Current behavior | Boundary |
|---|---|---|
| Emergency SOS | Creates, updates, resolves, cancels, and lists user-owned alerts; broadcasts admin events over Socket.IO | Delivery depends on configured channels and external providers |
| Journey Guardian | Stores a journey, owner-scoped location updates, arrival/cancellation, and overdue notification records | No SMS provider is implemented; browser tracking is not guaranteed in the background |
| Evidence | Incident evidence is uploaded to configured server storage with authenticated owner checks; device-only evidence uses IndexedDB | Device-local evidence is not automatically uploaded or attached to SOS |
| AI assistance | Gemini chat, message/link analysis, usage tracking, and Gemini Live session records; Groq fallback exists in the service | Advisory output; not verified crime detection or emergency response |
| Fake Call | Local visual/audio simulation in the user app | Does not place a real telephone call |

See the [feature documentation](docs/features/FEATURE_DOCUMENTATION.md) for module and endpoint mapping.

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
- AI: Google Gemini through `@google/genai`, with a Groq fallback path in the backend service.
- Evidence: authenticated server storage for incident uploads and browser IndexedDB for device-only evidence.

## Repository layout

```text
backend/       API, controllers, services, middleware, Prisma schema/migrations
user-app/      Citizen Next.js application
admin/         Admin Next.js application
docs/          Architecture, security, API, database, testing, and diagrams
deliverables/  Hackathon presentation and project deliverables
tools/         Documentation/presentation helper scripts
```

## Prerequisites

- Node.js 20 or newer (verify against the deployment target)
- npm 10 or newer
- MySQL compatible with the Prisma MySQL connector
- Git

## Installation and configuration

```powershell
Set-Location D:\path\to\SafeSpace
npm install
Copy-Item .env.example backend\.env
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

For the complete setup sequence, see [Setup Guide](docs/deployment/SETUP_GUIDE.md) and [Environment Variables](docs/configuration/ENVIRONMENT_VARIABLES.md).

## Development commands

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

`test:e2e` is an environment-dependent integration suite. It requires configured backend credentials and a reachable database; it is not a substitute for browser/device or production-provider testing.

## Testing and validation

Builds and TypeScript checks validate compilation only. Camera, microphone, GPS, Gemini Live, email, Telegram, SMS, database behavior, upload security, and emergency delivery require manual or environment-backed tests. See [TESTING_STATUS.md](docs/testing/TESTING_STATUS.md) and [DEPLOYMENT_GUIDE.md](docs/deployment/DEPLOYMENT_GUIDE.md).

## Documentation map

| Document | Scope |
|---|---|
| [Architecture](docs/architecture/ARCHITECTURE.md) | Runtime topology, responsibilities, auth, real-time, AI, deployment |
| [API](docs/api/API_DOCUMENTATION.md) | Route inventory, auth, request and response contracts |
| [Database](docs/database/DATABASE_SCHEMA.md) | Prisma models, enums, relations, indexes, constraints |
| [Security](docs/security/SECURITY.md) | Verified controls, gaps, and prioritized hardening |
| [Developer Guide](docs/development/DEVELOPER_GUIDE.md) | Setup, scripts, workflow, troubleshooting |
| [Testing](docs/testing/TESTING_GUIDE.md) | Executed checks and environment-dependent validation |
| [Roadmap](docs/ROADMAP.md) | Explicitly unimplemented or future work |

## Security and privacy

- Never commit `.env`, tokens, private keys, certificates, uploads, or generated secrets.
- Do not place service credentials in frontend code.
- Evidence download is authenticated and owner-scoped; device-only evidence remains in browser storage unless explicitly exported by the user.
- JWTs are currently handled by the existing frontend authentication design; XSS protection and dependency updates remain important operational responsibilities.
- Report suspected vulnerabilities privately according to [SECURITY.md](SECURITY.md).

## Limitations and roadmap

The project does not currently guarantee emergency delivery, background tracking, SMS delivery, real telephony, provider availability, or AI correctness. Future work includes provider-backed SMS with delivery status, stronger browser session storage, automated authorization/upload tests, observability, backup/restore drills, and approved safe-place and emergency-media backend contracts.

## Contributing and license

Contribution rules are in [CONTRIBUTING.md](CONTRIBUTING.md). The project owner must choose and add a license before public distribution; no license is currently asserted by this repository. See [SECURITY.md](SECURITY.md) for responsible disclosure guidance.
