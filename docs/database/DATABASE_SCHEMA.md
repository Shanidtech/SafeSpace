# SafeSpace 2026 — Database Schema Boundary

The Prisma schema is owned by the existing backend. The approved Journey Guardian extension adds only additive `Journey` and `JourneyNotification` models plus owner/trusted-contact relations; no existing tables are removed or reset.

Current frontend-backed domains include users/authentication, trusted contacts, emergency alerts and location breadcrumbs, incidents/evidence, Gemini usage and Live sessions, notifications, Journey Guardian persistence/notification events, administrative sessions, and hotspot clusters.

Journey records are owner-scoped, indexed by owner/status and status/expected-arrival, and store only route labels, optional coordinates, timestamps, lifecycle status, and selected trusted-contact reference. `JourneyNotification.idempotencyKey` prevents duplicate overdue events.

The requested chat-history preferences, normal conversation records, emergency transcript records, recording metadata, safe places, routes, and privacy-safe user heatmap feed are not approved schema additions. They require explicit backend approval before implementation.
