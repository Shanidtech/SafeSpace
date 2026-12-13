# SafeSpace 2026 — API Documentation Snapshot

This is an interface inventory derived from route declarations. It contains no environment values or credentials.

| Domain | Current authenticated user routes |
|---|---|
| Authentication | `POST /api/auth/register`, `login`, `refresh`, `logout`, `forgot-password`, `reset-password` |
| User | `GET/PUT /api/users/me`, password change, trusted-contact CRUD |
| Gemini | `POST /api/gemini/chat`, message/link analysis, Live start/token/end, usage, Live sessions |
| Emergency | alert creation, active alert, location update, resolve, cancel, history, alert detail |
| Incidents | list/create/detail/update/delete, legacy evidence upload/delete, authenticated legacy evidence download |
| Notifications | list, mark read, mark all read |
| Journey Guardian | `POST/GET /api/journeys`, active journey, authenticated location update, explicit arrival, cancellation |

The Map Viewer calls the existing authenticated emergency-history endpoint and uses browser geolocation. Nearby place search is performed against OpenStreetMap/Nominatim from the browser; no SafeSpace place database or fabricated place data is used.

New recordings and evidence blobs do not use an API: they are stored in browser IndexedDB. The Profile & Settings evidence preferences are also currently browser-local. No private recording blob is posted to the backend.

The legacy evidence download route is `GET /api/incidents/:id/evidence/:evidenceId/download`; it requires the existing bearer authentication middleware and verifies incident ownership before reading a file.

## Complete route inventory

All routes are mounted under `/api`. Unless marked public, middleware is enforced by the route declaration.

| Group | Methods and paths |
|---|---|
| Public/auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/forgot-password`, `/auth/reset-password`; `POST /auth/logout` requires user auth |
| Admin | `POST /admin/setup`, `/admin/login`; authenticated `POST /admin/logout`, `GET /admin/profile`, `/admin/dashboard`, `/admin/users`, `/admin/users/:id`, `/admin/alerts`, `/admin/clusters`, `/admin/incidents/stats`, `/admin/gemini/stats`, `/admin/analytics`, `/admin/settings`; `PATCH /admin/users/:id/status`; `PUT /admin/settings` |
| Users | Authenticated `GET/PUT /users/me`, `POST /users/change-password`, trusted-contact CRUD, and Telegram link/status/unlink routes |
| Emergency | Authenticated `POST /emergency/alert`, `GET /emergency/active`, `POST /emergency/alert/:id/location`, `/resolve`, `DELETE /emergency/alert/:id`, `GET /emergency/alerts`, `GET /emergency/alert/:id` |
| Incidents | Authenticated `GET/POST /incidents`, `GET/PUT/DELETE /incidents/:id`, multipart `POST /incidents/:id/evidence`, authenticated download, and evidence delete |
| AI | Authenticated `POST /gemini/chat`, `/analyze/message`, `/analyze/link`, `/live/start`, `/live/token`; `GET /gemini/usage`, `/live/sessions`; `POST /gemini/live/end/:id` |
| Notifications | Authenticated `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| Settings | `GET /settings` is public in `routes/settings.ts` |
| Journeys | Authenticated `POST/GET /journeys`, `GET /journeys/active`, `PATCH /journeys/:id/location`, `POST /journeys/:id/arrive`, `/cancel` |

Common response envelopes are `{ success: true, data: ... }` and `{ success: false, error: "..." }`. Validation and ownership failures generally return `400`, `401`, or `404`; rate limiting returns `429`. Exact body fields are implemented in the corresponding controllers, with route middleware as the authority.

Journey overdue events are persisted idempotently. The current deployment has no SMS provider configured, so initial overdue events remain `PENDING` with a provider-integration reason; no delivery is claimed.

Remaining contracts requiring a future backend decision: synchronized user preferences, persisted recording metadata, persisted AI incident summaries, and a SafeSpace-hosted verified safe-place catalog. These are intentionally not required for the device-only blob implementation.
