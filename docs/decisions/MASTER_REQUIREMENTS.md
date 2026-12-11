# SafeSpace 2026 — Master Requirements Trace

This project is an existing application rework. The implementation must preserve the current stack, backend contracts, database schema, authentication, and Gemini integration unless explicit approval authorizes a backend change.

## Completed in this increment

- AI Live is now the authenticated landing route.
- Responsive, collapsible navigation preserves all current user-app routes.
- A persistent Emergency entry opens the existing Emergency Center rather than adding a parallel workflow.
- AI Live keeps its real microphone-session controls and offers a text fallback through the existing authenticated Gemini chat flow.
- Visual tokens remain black, Mardi Gras magenta (`#800E8B`), blue-magenta violet (`#5424A8`), and white.

## Guardrails

- No backend files, API formats, Prisma schema, migrations, or provider configuration were changed.
- No mock emergency, map, recording, conversation-history, or heatmap data was introduced.
- Device permissions and remote-service results must be shown truthfully; unsupported background tracking, delivery, and recording behavior must never be claimed.

## Deferred pending backend approval

- Conversation storage/settings and separate emergency transcript retention.
- Safety monitoring preference persistence and server-side conservative threat classification.
- Recording consent and evidence capture/upload lifecycle.
- Safe-place/map/route provider integration.
- Privacy-preserving, thresholded public hotspot feed.
