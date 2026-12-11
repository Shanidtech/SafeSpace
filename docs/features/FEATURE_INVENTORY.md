# SafeSpace 2026 — Feature Inventory

Status is based on source and contract inspection, not merely the presence of a button.

| Feature | Status | Evidence / limitation |
|---|---|---|
| Authentication | Working in source | Login, refresh, registration, recovery, protected layout, and backend routes exist. |
| AI Live | Working in source | `/live` obtains a backend token/session and streams microphone PCM to Gemini Live. Live server/device testing remains required. |
| Text chat | Working in source | `/chat` calls `/api/gemini/chat` with in-memory multi-turn history. |
| Voice conversation | Partial | Mic streaming and playback exist; interruption/transcript behavior needs live-device verification. |
| Emergency activation | Working in source | Existing alert endpoint and UI are present. |
| Emergency countdown | Working in source | `/emergency` has a five-second, cancellable countdown. |
| Camera/audio recording | Missing | No approved UI-to-backend recording/evidence workflow. |
| Emergency photographs | Partial | Incident evidence upload exists; emergency capture/linkage does not. |
| GPS tracking | Partial | Initial location and active-alert breadcrumb API exist; browser-background limitations apply. |
| Safe-place map | Missing | No user-map/safe-place API or route UI found. |
| Navigation | Partial | Google Maps links may be used by existing emergency UI; no safe-place routing contract found. |
| Trusted contacts | Working in source | CRUD UI and protected backend routes exist. |
| Incident Wallet | Working in source | Private incident CRUD and multipart evidence endpoints exist. |
| AI incident analysis | Partial | Gemini analysis services exist, but no inspected incident-summary persistence/display path. |
| Heatmap | Partial | Server-side clustering and admin cluster routes exist; no safe user aggregate feed. |
| Existing safety modules | Working in source | Chat, Live, SOS, contacts, safety tools, incidents, notifications, and profile routes are preserved. |
| AI Live landing route | Working in source | Root/login redirects now target `/live`. |
| Responsive sidebar | Working in source | Collapsible desktop sidebar and mobile drawer preserve all current destinations. |
