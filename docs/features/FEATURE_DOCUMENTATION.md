# Feature documentation

| Feature | Frontend | Backend / data | Current limitation |
|---|---|---|---|
| Registration, login, recovery | `user-app/src/app/(auth)` | `routes/auth.ts`, `User` | JWT/session behavior needs environment-backed testing |
| Profile and trusted contacts | profile, contacts pages | `routes/users.ts`, `User`, `TrustedContact` | Telegram requires bot configuration |
| SOS and live location | emergency, live, map pages | `routes/emergency.ts`, `EmergencyAlert`, `EmergencyLocation`, Socket.IO | Delivery and background location are not guaranteed |
| Emergency clusters | admin emergency/hotspots | admin routes, `EmergencyCluster`, join model | Requires operational/admin testing |
| Incidents and evidence | incidents page, recording/photo components | `routes/incidents.ts`, `IncidentRecord`, `IncidentEvidence` | Server upload is configured storage; IndexedDB blobs are device-local |
| AI chat and analysis | chat page | `routes/gemini.ts`, Gemini usage | Advisory output; provider-dependent |
| Live voice AI | user/admin live views | Gemini Live service, `GeminiLiveSession` | Requires browser microphone and Gemini Live access |
| Journey Guardian | journey page/provider | `routes/journeys.ts`, `Journey`, `JourneyNotification` | No SMS provider; browser lifecycle limits tracking |
| Notifications | notifications page | notification routes/service and delivery models | Channel delivery depends on configuration |
| Telegram | contacts UI | Telegram controller/service, `telegramChatId`, `AdminConfig` link records | Bot polling and user linking require configuration |
| Admin operations | `admin/src/app/(dashboard)` | admin routes and admin session middleware | Admin setup key must remain private |
| Fake Call | `user-app/src/app/(dashboard)/fake-call` | no backend call provider | Simulation only; no telephone call |

See the [API reference](../api/API_DOCUMENTATION.md) for route mapping and the [architecture guide](../architecture/ARCHITECTURE.md) for module responsibilities.
