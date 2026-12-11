# SafeSpace 2026 Technical Architecture

## Runtime topology

The repository is a monorepo with separate deployable surfaces. The user app and admin app call the Express API over REST. Socket.IO is available for user/admin rooms and emergency/notification events. Prisma provides database access. Gemini and the notification providers are external boundaries.

```mermaid
flowchart LR
  U[User browser\nNext.js 14 :3001] -->|REST + Socket.IO| API[Express TypeScript API :5000]
  A[Admin browser\nNext.js 14 :3000] -->|REST + Socket.IO| API
  API --> P[(Prisma / MySQL schema)]
  API --> G[Google Gemini API]
  API --> E[Nodemailer SMTP]
  API --> T[Telegram Bot API]
  API --> F[(Local upload directory)]
```

## Request path

Express applies Helmet, CORS, JSON/urlencoded body limits, static upload serving and API rate limiting before route-specific auth middleware. User JWT middleware scopes records to the authenticated user. Admin middleware checks a distinct token/session path. Controllers orchestrate Prisma and service functions; errors flow to the final error handler.

## Frontend boundaries

Both frontends use reusable UI primitives and centralized Axios clients. The user shell exposes authenticated safety modules and a persistent Emergency action. The admin shell is a monitoring surface; the incident page intentionally reports aggregates and does not expose private incident descriptions/files.

## Real-time boundary

The Socket.IO server supports `join:user` and `join:admin` rooms. The codebase documents emergency alert/location/resolution and notification event concepts. The emergency safety path is designed to remain independent of AI availability; location and delivery still depend on browser permissions, connectivity and configured providers.

## Source alignment notes

The Prisma datasource is `mysql`, and `.env.example` documents a MySQL URL. `geminiService.ts` includes Groq compatibility code even though the documented primary provider is Gemini; deployments should configure and validate the intended provider policy explicitly.

