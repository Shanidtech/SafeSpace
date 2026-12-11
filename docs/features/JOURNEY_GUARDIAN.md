# Journey Guardian — implementation boundary

Journey Guardian now uses authenticated, owner-scoped backend persistence:

- `POST /api/journeys` creates an ACTIVE journey after validating the future ETA, coordinates, and selected trusted contact ownership.
- `GET /api/journeys` and `GET /api/journeys/active` retrieve only the authenticated user's journeys.
- `PATCH /api/journeys/:id/location` stores valid GPS coordinates and the last successful update timestamp.
- `POST /api/journeys/:id/arrive` requires explicit user confirmation and changes the journey to `ARRIVED`.
- `POST /api/journeys/:id/cancel` changes an active journey to `CANCELLED`.

The backend starts a lightweight 15-second overdue sweep and performs an atomic ACTIVE → OVERDUE transition at the expected arrival timestamp with zero grace minutes. A unique idempotency key creates at most one initial overdue notification event per journey.

The existing backend has no SMS provider configured. Therefore the overdue event is stored as `PENDING` with an explicit provider-integration error; the system does not claim that an SMS was submitted, accepted, or delivered. Adding a provider, credentials, cost controls, periodic SMS dispatch, and delivery receipts requires a separate operational approval.

The frontend continues to monitor GPS only while the browser permits it. It does not claim background location execution after the browser is closed. Arrival is never inferred solely from proximity; the user must explicitly choose “I arrived safely.”
