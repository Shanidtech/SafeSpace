# SafeSpace 2026 Security and Privacy Documentation

## Controls present in source

- bcrypt password hashing is used by user authentication.
- Separate user and admin authentication paths and secrets are configured.
- JWT bearer middleware scopes protected requests.
- Admin sessions are persisted and can be invalidated.
- Helmet, CORS and API rate limiting are installed.
- Express body limits and Multer upload limits constrain request size.
- User records, contacts, alerts, journeys and incidents are owner-scoped in controllers.
- Admin incident monitoring is aggregate-only by design.
- API keys are environment variables; no secret values are included in this package.

## Sensitive data

Location breadcrumbs, trusted-contact details, incident descriptions/files, AI prompts and voice-session metadata are sensitive. They should be retained only as necessary, exposed only to the owner or explicitly authorized delivery path, and protected in logs. Static `/uploads` serving and local file paths require production review before deployment.

## Threats and mitigations

| Risk | Current mitigation | Residual concern |
|---|---|---|
| Credential theft | bcrypt, JWTs, rate limits | token storage/rotation and MFA need explicit production policy |
| Broken object authorization | owner-scoped controllers | requires negative authorization tests |
| Malicious uploads | Multer size/type boundary | malware scanning, content disarm and object isolation are not verified |
| Location exposure | owner-scoped alert access; contact dispatch | provider delivery and link privacy need review |
| AI overconfidence | advisory prompts and safety framing | AI cannot be treated as emergency authority; fallback/provider policy is inconsistent |
| Admin overreach | aggregate incident endpoints | audit logs and formal access reviews are not evidenced |
| Provider outage | SOS is architecturally decoupled from AI; retries exist | email/Telegram/SMS failure handling needs operational monitoring |
| Database configuration | Prisma schema is explicit | MySQL URL must be supplied through the private environment file |

## Security claims not made

This package does not claim certification, end-to-end encryption, immutable evidence, legal admissibility, guaranteed emergency response, AI accuracy or production availability. Those require separate testing, threat modeling, controls and evidence.

