# SafeSpace 2026 — Decisions

## 2026-11-23 — Keep current backend contracts unchanged

**Decision:** Deliver a frontend shell update only.

**Reason:** The request explicitly prohibits backend, database, API, and integration changes without approval. The inspected backend does not expose contracts for conversation history/preferences, SOS recordings, safe places, user heatmap data, or persisted AI incident summaries.

**Result:** These functions remain visibly documented as blockers rather than being emulated with mock data or browser-only substitutions.

## 2026-11-23 — Preserve the current Live connection implementation

**Decision:** Keep its Gemini token, microphone-streaming, playback, and session-lifecycle logic; make only additive UI and text-fallback changes.

**Reason:** It was already modified before the audit and contains real Gemini Live connection and microphone-streaming work. The update retains that behavior while making the workspace more aligned with the requested Live experience.

## 2026-11-23 — Use Emergency Center as the persistent emergency route

**Decision:** The global Emergency control routes to `/emergency`.

**Reason:** That page already owns the verified five-second countdown, cancellation, GPS, active-alert, and resolution flow. A second trigger would risk divergent emergency behavior.
