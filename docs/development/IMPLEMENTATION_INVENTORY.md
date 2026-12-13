# Implementation inventory

Inventory date: 2026-12-13. This is a source-derived index, not a promise that provider-backed behavior has been exercised.

| Area | Source of truth | Verified responsibility |
|---|---|---|
| API bootstrap | `backend/src/app.ts`, `server.ts` | Express middleware, REST mounts, health endpoint, Socket.IO server, Telegram and Journey scheduler startup |
| Configuration | `backend/src/config/index.ts` | Required secrets, optional provider settings, CORS, uploads, rate limits |
| Authentication | `routes/auth.ts`, `middleware/auth.ts`, `middleware/adminAuth.ts` | User JWT and refresh flow; separate admin JWT plus database-backed `AdminSession` validation |
| User app | `user-app/src/app`, `src/components`, `src/lib` | Registration, dashboard, safety tools, emergency, map/live, incidents, chat, journey, contacts, fake call, IndexedDB evidence |
| Admin app | `admin/src/app`, `src/components`, `src/lib` | Admin login and operational views for users, emergencies, incidents, analytics, Gemini, hotspots, settings |
| Persistence | `backend/prisma/schema.prisma`, migrations | MySQL schema for identity, contacts, alerts, journeys, incidents, notifications, AI usage, sessions, settings |
| Notifications | `notificationService.ts`, `telegramService.ts` | In-app records; optional email and Telegram dispatch; journey overdue records are provider-boundary aware |
| AI | `geminiService.ts`, `geminiLiveService.ts`, `routes/gemini.ts` | Gemini chat/analysis/live token flow, usage records, Groq fallback for selected text flows |
| Evidence | `middleware/upload.ts`, `incidentController.ts`, `user-app/src/lib/evidenceStore.ts` | MIME/size-limited server uploads with owner checks; separate browser-local IndexedDB storage |

## Deliberate boundaries

- No SMS provider is implemented in the inspected backend.
- Fake Call is a client simulation.
- Browser geolocation, camera, microphone, IndexedDB persistence, and background execution depend on browser/device behavior.
- AI output is advisory and must not be represented as crime detection or guaranteed emergency response.
- Socket.IO room membership is currently based on client-supplied join events; see the security hardening list.
