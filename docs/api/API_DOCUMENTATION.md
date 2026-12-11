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

Journey overdue events are persisted idempotently. The current deployment has no SMS provider configured, so initial overdue events remain `PENDING` with a provider-integration reason; no delivery is claimed.

Remaining contracts requiring a future backend decision: synchronized user preferences, persisted recording metadata, persisted AI incident summaries, and a SafeSpace-hosted verified safe-place catalog. These are intentionally not required for the device-only blob implementation.
