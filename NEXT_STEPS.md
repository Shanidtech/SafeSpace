# SafeSpace 2026 — Next Steps

## Immediate Execution (Resumed Development)

### 1. Backend Route & Controller Wiring
- [ ] Connect `backend/src/routes/auth.ts` to `backend/src/controllers/authController.ts`
  - `POST /register` -> `register`
  - `POST /login` -> `login`
  - `POST /logout` -> `logout`
  - `POST /refresh` -> `refreshToken`
  - `POST /forgot-password` -> `forgotPassword`
  - `POST /reset-password` -> `resetPassword`
- [ ] Connect `backend/src/routes/admin.ts` to `backend/src/controllers/adminController.ts`
  - `POST /setup` -> `setupAdmin` (one-time initialization)
  - `POST /login` -> `login`
  - `POST /logout` -> `logout`
  - `GET /profile` -> `getProfile`
  - `GET /dashboard` -> `getDashboard`
  - `GET /users` -> `getUsers`
  - `GET /users/:id` -> `getUserById`
  - `PATCH /users/:id/status` -> `updateUserStatus`
  - `GET /emergency/alerts` -> `getEmergencyAlerts`
  - `GET /emergency/clusters` -> `getEmergencyClusters`
  - `GET /incidents/stats` -> `getIncidentStats`
  - `GET /gemini/stats` -> `getGeminiStats`
  - `GET /analytics` -> `getAnalytics`
  - `GET /settings` -> `getWebsiteSettings`
  - `PUT /settings` -> `updateWebsiteSettings`
- [ ] Create `backend/src/controllers/userController.ts` and connect `backend/src/routes/users.ts`
  - Profile retrieval & updates
  - Password change
  - Trusted contacts CRUD

### 2. Complete Admin Panel UI (Next.js 14 App Router) — ADMIN FIRST
In accordance with **Part 1, Step 4 & Part 19**, build the Admin Panel completely before the user app:
- [ ] Create `admin/src/lib/api.ts` (API client for backend endpoints with auth header injection)
- [ ] Create `admin/src/lib/auth.ts` (Admin auth state & session management)
- [ ] Create `admin/src/components/ui/` component library:
  - `Card.tsx`, `Badge.tsx`, `Button.tsx`, `Input.tsx`, `Modal.tsx`, `Table.tsx`, `Spinner.tsx`, `Sidebar.tsx`, `Header.tsx`
- [ ] Build `admin/src/app/(auth)/login/page.tsx` (Single Super Admin login page)
- [ ] Build `admin/src/app/(dashboard)/layout.tsx` (Protected dashboard shell with sidebar & topbar)
- [ ] Build `admin/src/app/(dashboard)/dashboard/page.tsx` (Overview Dashboard with customizable & movable widget grid)
- [ ] Build `admin/src/app/(dashboard)/users/page.tsx` (User Management: search, filter, activate, deactivate, suspend)
- [ ] Build `admin/src/app/(dashboard)/emergency/page.tsx` (Active Emergency Alert monitoring & live status tracking)
- [ ] Build `admin/src/app/(dashboard)/hotspots/page.tsx` (1km radius / 4+ distinct users Hotspot detection table with map links)
- [ ] Build `admin/src/app/(dashboard)/incidents/page.tsx` (Incident statistics & trends — monitoring only, strictly zero access to private descriptions or evidence)
- [ ] Build `admin/src/app/(dashboard)/gemini/page.tsx` (Gemini AI Management: model selection, request counts, token consumption, error logs, toggle switch)
- [ ] Build `admin/src/app/(dashboard)/gemini-live/page.tsx` (Gemini Live Control Center: active/total sessions, latency & quality stats, reconnect settings)
- [ ] Build `admin/src/app/(dashboard)/analytics/page.tsx` (Analytics & Reports with date filters and charts)
- [ ] Build `admin/src/app/(dashboard)/settings/page.tsx` (Website Settings: name, tagline, logo)

### 3. Backend Emergency & Hotspot Services
- [ ] Implement `backend/src/services/clusterService.ts` (1km Haversine formula, 4+ distinct users threshold, active/resolved lifecycle)
- [ ] Implement `backend/src/controllers/emergencyController.ts` & wire `backend/src/routes/emergency.ts`
- [ ] Implement `backend/src/controllers/incidentController.ts` & wire `backend/src/routes/incidents.ts`
- [ ] Implement `backend/src/services/notificationService.ts` (Nodemailer email + Telegram Bot alerts)

### 4. Gemini AI & Gemini Live Integration
- [ ] Implement `backend/src/services/geminiService.ts` using `@google/genai` (gemini-3.8-flash for safety assessment, suspicious link/message analysis, stalking pattern detection)
- [ ] Implement `backend/src/controllers/geminiController.ts` & wire `backend/src/routes/gemini.ts`
- [ ] Implement `backend/src/services/geminiLiveService.ts` & `backend/src/controllers/geminiLiveController.ts`

### 5. User Application UI (`/user-app`)
- [ ] Build auth screens (Register, Login, Forgot Password)
- [ ] Build AI-focused User Dashboard with Gemini AI & Gemini Live as primary features
- [ ] Build One-tap SOS trigger & real-time location sharing
- [ ] Build Trusted Contacts management
- [ ] Build Private Incident Documentation & evidence storage
- [ ] Build Digital Safety tools (suspicious link/message analyzer)

### 6. Verification, Security & Production Readiness
- [ ] End-to-end testing of Admin Panel workflows
- [ ] Emergency alert independent operation verification (SOS works even if Gemini is down)
- [ ] Verification that Super Admin has strictly monitoring-only access to incidents (no private descriptions/evidence)
- [ ] Final security audit, responsive layout testing, and deployment preparation
