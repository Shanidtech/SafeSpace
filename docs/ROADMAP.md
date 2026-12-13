# Roadmap and known boundaries

## Priority hardening

1. Authenticate Socket.IO connections and authorize `join:user` and `join:admin` room membership server-side.
2. Add automated authorization tests for every owner-scoped route and evidence path.
3. Add content-aware upload validation, storage isolation, malware scanning, and a documented retention policy.
4. Add production observability, alert delivery status, retries, and backup/restore drills.

## Product and platform follow-up

- Add an actual SMS provider only with explicit delivery semantics and operational monitoring.
- Decide whether user preferences, recording metadata, and AI incident summaries should become server-persisted contracts.
- Define a verified safe-place data source and backend contract if that feature is productized.
- Validate browser background tracking expectations on supported devices.
- Add a repository license before public distribution.
