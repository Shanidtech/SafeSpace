# Security and privacy

This document records controls observed in source and open hardening items. It is not a security certification.

## Controls observed

- Helmet, explicit CORS origins, JSON/urlencoded body limits, and API/auth rate limiters are configured in `backend/src/app.ts` and `middleware/rateLimiter.ts`.
- User routes use bearer JWT verification with a distinct user secret. Admin routes use a distinct JWT secret and require a non-expired database `AdminSession`.
- Password operations are handled by the auth controllers and bcrypt dependency.
- Incident and evidence handlers check the authenticated owner. Evidence downloads additionally constrain the resolved file path to the configured upload root.
- Multer restricts evidence MIME types and applies `MAX_FILE_SIZE_MB`; logo uploads have a separate 5 MB image limit.
- Secrets are loaded from environment variables and are not required in documentation.

## Findings

| Priority | Finding | Evidence / impact | Recommendation |
|---|---|---|---|
| High | Socket.IO room joins are not authenticated | `server.ts` accepts client-supplied `join:user` IDs and unrestricted `join:admin` | Authenticate the handshake, derive identity server-side, and authorize room joins |
| High | Upload validation is MIME-based | `middleware/upload.ts` checks declared MIME and size but not file signatures/content | Add magic-byte validation, safer storage isolation, scanning, and retention controls |
| Medium | Provider delivery is not a guaranteed emergency channel | Email/Telegram are optional; no SMS provider is implemented | Persist delivery outcomes, retries, alerting, and operational runbooks |
| Medium | JWT storage and browser threat model need explicit review | Frontend auth implementation exists, but this review did not perform an XSS/session audit | Define secure session storage and add browser security tests |
| Low | Error and audit observability is limited | Several services log provider errors to the server console | Add structured, redacted logs and security event retention |

## Privacy boundaries

Device-local IndexedDB evidence is not automatically uploaded. Browser geolocation, camera, microphone, and background execution depend on permission and lifecycle behavior. AI results are advisory and must not be described as verified crime detection.
