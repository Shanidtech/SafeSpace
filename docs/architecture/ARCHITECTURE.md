# SafeSpace 2026 — Architecture

## Overview

SafeSpace 2026 is an AI-powered personal safety platform. Users can trigger emergency alerts (broadcast to trusted contacts in real-time), record and store incident evidence, and access Gemini AI safety assistance.

```
┌─────────────────────────────────────────────────────────────┐
│                     CLIENT LAYER                             │
│  ┌──────────────────────┐   ┌──────────────────────────┐   │
│  │   User App           │   │   Admin Panel            │   │
│  │   (Next.js 14)       │   │   (Next.js 14)           │   │
│  │   Port 3001          │   │   Port 3000              │   │
│  └──────────┬───────────┘   └──────────┬───────────────┘   │
└─────────────┼─────────────────────────-┼───────────────────┘
              │ REST + WebSocket          │ REST
              ▼                          ▼
┌─────────────────────────────────────────────────────────────┐
│                     API LAYER                                │
│              Express.js + TypeScript                         │
│              Port 5000                                       │
│                                                             │
│  ┌────────────┐  ┌────────────┐  ┌──────────────────────┐  │
│  │ Auth Routes│  │API Routes  │  │  Socket.io Server    │  │
│  │ /api/auth  │  │ /api/*     │  │  Real-time Events    │  │
│  └────────────┘  └────────────┘  └──────────────────────┘  │
│                                                             │
│  Middleware Stack:                                          │
│  helmet → cors → rateLimiter → json → auth → routes        │
└───────────────────────────┬────────────────────────────────┘
                            │
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
┌─────────────────┐ ┌─────────────┐ ┌──────────────┐
│     MySQL       │ │  File Store │ │  External    │
│   (Prisma ORM)  │ │  /uploads   │ │  Services    │
│                 │ │  (Multer)   │ │              │
│  - Users        │ └─────────────┘ │ Gemini API   │
│  - Alerts       │                 │ Nodemailer   │
│  - Incidents    │                 │ Telegram Bot │
│  - Clusters     │                 └──────────────┘
│  - Notifications│
└─────────────────┘
```

## Directory Structure

```
safespace app new/
├── backend/                    # Express API
│   ├── prisma/
│   │   └── schema.prisma       # Database schema
│   ├── src/
│   │   ├── config/             # Environment config
│   │   ├── controllers/        # Request handlers
│   │   ├── middleware/         # Auth, error, rate-limit
│   │   ├── routes/             # Route definitions
│   │   ├── services/           # Business logic
│   │   ├── utils/              # Helpers
│   │   ├── app.ts              # Express app
│   │   └── server.ts           # HTTP + Socket.io server
│   ├── package.json
│   └── tsconfig.json
├── admin/                      # Admin Next.js app
│   ├── src/app/                # App Router pages
│   ├── src/lib/                # Utilities, theme
│   ├── tailwind.config.ts
│   └── next.config.ts
├── user-app/                   # User Next.js app
│   ├── src/app/
│   ├── src/lib/
│   ├── tailwind.config.ts
│   └── next.config.ts
├── .env.example
├── .gitignore
└── package.json                # Workspace root
```

## Auth Architecture

### User Auth
- Register/Login → bcrypt password → JWT access token (7d) + refresh token (30d)
- JWT middleware validates Bearer token on protected routes
- User ID extracted from token payload

### Admin Auth
- Separate `/api/admin/login` endpoint
- AdminSession stored in MySQL through Prisma (invalidatable)
- Different JWT secret for admin tokens
- `adminAuth` middleware checks DB session validity

## Real-time Architecture

Socket.io events:
- `emergency:alert` — broadcast to admin room when user triggers SOS
- `emergency:location` — periodic location updates during active alert
- `emergency:resolved` — alert resolved by user or admin
- `notification:new` — push notification to specific user

## Gemini AI Integration

Using `@google/genai >= 2.29.1` only:
- **Safety Assessment**: Analyze user's situation description → risk level + advice
- **Live Audio**: Real-time voice conversation for emergency situations
- **Incident Analysis**: Review incident description → suggest category/evidence
- **Chat**: General safety Q&A

Usage tracked in `GeminiUsage` model for admin analytics.
