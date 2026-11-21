# SafeSpace 2026 — Next Steps

## Completed Milestones
- [x] Phase 1: Project scaffold, Git, checkpoint docs, monorepo setup
- [x] Phase 2: Database schema (15 models), Prisma Client generation, backend foundation
- [x] Phase 3: Single Super Admin auth system & protected routes
- [x] Phase 4: Complete Admin Panel UI (Next.js 14 App Router, Dark AI theme, 14 routes compiled to static production)
- [x] Backend route hookups: `auth.ts`, `admin.ts`, `users.ts` wired to controllers

---

## Current Target: Phase 5 — Emergency SOS, Hotspots & Incident Documentation

### 1. Emergency Hotspot Clustering Service
- [ ] Implement `backend/src/services/clusterService.ts`
  - Implement spherical Haversine distance formula: `calculateHaversineDistance(lat1, lon1, lat2, lon2)`
  - Algorithmic cluster detection: 1.0 km spatial radius
  - Trigger threshold: strictly MORE THAN 3 DISTINCT USERS (4+ individuals required to form cluster)
  - Auto-recalculation on new emergency reports or alert resolutions
  - Cluster status lifecycle: `ACTIVE` -> `RESOLVED`
  - Centroid reverse geocoding with OpenStreetMap Nominatim API fallback

### 2. Emergency Alert Controller & Routes
- [ ] Implement `backend/src/controllers/emergencyController.ts`
  - `POST /api/emergency/alert` — Trigger one-tap SOS (status: `CREATED`), persist coordinates, trigger cluster detection, broadcast via Socket.io, dispatch contact notifications
  - `POST /api/emergency/alert/:id/location` — Periodic GPS tracking update during active emergency (`EmergencyLocation` record)
  - `POST /api/emergency/alert/:id/resolve` — Resolve alert by user or authorized responder, recalculate clusters
  - `DELETE /api/emergency/alert/:id` — Cancel false alarm with safeguards
  - `GET /api/emergency/alerts` — User's emergency history
  - `GET /api/emergency/alert/:id` — Single alert telemetry
  - Connect all handlers to `backend/src/routes/emergency.ts`

### 3. Incident Documentation System (Private Vault)
- [ ] Implement `backend/src/controllers/incidentController.ts`
  - `POST /api/incidents` — Create incident record (title, description, category, incidentDate)
  - `GET /api/incidents` — User's incident history (Strict user ownership check)
  - `GET /api/incidents/:id` — Single incident with private evidence files (Strict user ownership check)
  - `PUT /api/incidents/:id` — Update incident details
  - `DELETE /api/incidents/:id` — Delete incident and purge stored evidence files
  - `POST /api/incidents/:id/evidence` — Secure file upload (images, audio, video, documents via Multer)
  - `DELETE /api/incidents/:id/evidence/:evidenceId` — Remove evidence item
  - Connect all handlers to `backend/src/routes/incidents.ts`
  - Enforce zero admin access to private text or evidence files

### 4. Notification Service (Email & Telegram)
- [ ] Implement `backend/src/services/notificationService.ts`
  - Nodemailer email dispatcher with emergency alert template
  - Telegram Bot API alert dispatcher with verified chat IDs
  - Delivery logging in `Notification` and `NotificationDelivery` tables
  - Graceful decoupling: Emergency SOS succeeds even if an external notification fails

---

## Future Target: Phase 6 — Gemini AI Core & Gemini Live Voice Assistant
- [ ] Implement `backend/src/services/geminiService.ts` using `@google/genai` (strictly Gemini only, model `gemini-3.8-flash`)
- [ ] Implement safety assessment, suspicious message analysis, suspicious link analysis, and stalking pattern detection
- [ ] Implement `backend/src/services/geminiLiveService.ts` for bidirectional voice session management
- [ ] Connect handlers to `backend/src/routes/gemini.ts`

---

## Future Target: Phase 7 — User Application (`/user-app`)
- [ ] Citizen registration, login, session management
- [ ] AI-focused user dashboard (Gemini AI & Gemini Live as primary features)
- [ ] One-tap SOS trigger with real-time GPS sharing
- [ ] Trusted contacts manager
- [ ] Private incident documentation vault
- [ ] Digital safety tools (suspicious link & message analyzer)
