# Changelog

## 2026-11-23

- Removed public static serving of legacy evidence files and added authenticated owner-scoped downloads.
- Added cleanup of legacy evidence files on deletion and incident purge.
- Added device-only IndexedDB evidence storage with pending confirmation states.
- Added emergency and manual browser recording with visible status, camera selection fallback, and local preservation.
- Added the SafeSpace Map Viewer with live location, authenticated emergency history, live OpenStreetMap search, layers, distances, and navigation.
- Added Evidence & Recording Preferences to the existing Profile & Settings page.

- Added a responsive, collapsible SafeSpace user-app sidebar and mobile navigation drawer.
- Made Gemini AI Live the post-login and authenticated-root destination.
- Added a persistent floating entry to the existing Emergency Center.
- Restyled the existing Gemini Live workspace and connected its minimal text fallback to the existing authenticated Gemini chat flow.
- Added audit, feature, API, schema-boundary, progress, testing, deployment, decision, and requirements documentation.
- Did not change backend source, API routes, database schema, migrations, authentication, or external provider configuration.
