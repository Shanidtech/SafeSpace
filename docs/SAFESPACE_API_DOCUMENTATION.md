# SafeSpace 2026 API Documentation

All routes are mounted under `/api`. Unless marked public, routes require the user JWT or admin session/JWT middleware. Exact request/response fields should be confirmed against controller validation before external publication.

## Public and authentication

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | public | health timestamp |
| GET | `/api/settings` | public | public brand settings |
| POST | `/api/auth/register` | public + rate limit | create user/session |
| POST | `/api/auth/login` | public + rate limit | authenticate user |
| POST | `/api/auth/refresh` | refresh token | issue refreshed access token |
| POST | `/api/auth/logout` | user | invalidate/logout |
| POST | `/api/auth/forgot-password` | public + rate limit | recovery initiation |
| POST | `/api/auth/reset-password` | public + rate limit | password reset |

## User, contacts and notifications

`GET/PUT /api/users/me`, `POST /api/users/change-password`, and CRUD `/api/users/trusted-contacts` manage the authenticated owner. Telegram linking uses `POST .../:id/telegram/link`, `GET .../:id/telegram`, and `DELETE .../:id/telegram`. Notifications use `GET /api/notifications`, `PATCH /api/notifications/:id/read`, and `POST /api/notifications/read-all`.

## Emergency and journeys

Emergency routes are `POST /api/emergency/alert`, `GET /active`, `POST /alert/:id/location`, `POST /alert/:id/resolve`, `DELETE /alert/:id`, `GET /alerts`, and `GET /alert/:id`. Journey routes are authenticated `POST/GET /api/journeys`, `GET /active`, `PATCH /:id/location`, `POST /:id/arrive`, and `POST /:id/cancel`.

## AI

`POST /api/gemini/chat`, `/analyze/message`, `/analyze/link`, `/live/start`, and `/live/token` provide AI operations. `GET /usage` and `/live/sessions` return owner telemetry. `POST /live/end/:id` closes a session. The backend service source includes retry/fallback logic; the API contract should expose safe, provider-neutral errors rather than provider secrets.

## Incidents

`GET/POST /api/incidents`, `GET/PUT/DELETE /api/incidents/:id`, `POST /api/incidents/:id/evidence` with multipart field `file`, and `DELETE /api/incidents/:id/evidence/:evidenceId` provide the private vault. Ownership checks must remain enforced in controllers.

## Admin

`POST /api/admin/setup`, `POST /api/admin/login`, `POST /logout`, `GET /profile`, `GET /dashboard`, `GET /users`, `GET /users/:id`, `PATCH /users/:id/status`, `GET /alerts`, `/clusters`, `/incidents/stats`, `/gemini/stats`, `/analytics`, and `GET/PUT /settings` make up the admin surface. They are not a private-evidence API.

## Error and validation expectations

The application uses JSON error responses and a final Express error handler. Authentication, ownership, rate limiting, body limits and upload limits are security boundaries. This document intentionally does not invent exact schemas beyond the inspected route inventory.

