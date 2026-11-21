# SafeSpace 2026 — Feature Checklist

## Part 1: Architecture & Project Foundation
- [x] Monorepo structure with clean separate directories (`backend`, `admin`, `user-app`)
- [x] Git version control initialized
- [x] Checkpoint documents created & maintained (`PROJECT_STATUS.md`, `DEVELOPMENT_LOG.md`, `NEXT_STEPS.md`, `FEATURE_CHECKLIST.md`, `KNOWN_ISSUES.md`, `SETUP_GUIDE.md`, `ENVIRONMENT_VARIABLES.md`)
- [x] Dark AI-inspired Design System (Mardi Gras `#800E8B`, Blue-Magenta Violet `#5424A8`, Black `#0A0A0F`, White `#FFFFFF`)
- [x] Prisma database schema designed (15 models, 5 enums)

## Part 2 & 3: Super Admin System & Authentication
- [x] Single Super Admin architecture (no public admin registration)
- [x] One-time Super Admin provisioning via `ADMIN_SETUP_KEY` (`adminController.setupAdmin`)
- [x] Admin password hashing with bcrypt (12 salt rounds)
- [x] Dedicated admin session management in database (`AdminSession` model)
- [x] Admin JWT authentication middleware with database session revocation checks (`adminAuth.ts`)
- [x] Admin login and logout controller handlers (`adminController.login`, `adminController.logout`)
- [ ] Admin route wiring in `backend/src/routes/admin.ts`
- [ ] Admin Login UI page (`admin/src/app/(auth)/login/page.tsx`)
- [ ] Protected Admin layout with persistent session validation

## Part 4: Admin Panel Modules (Admin First)
- [ ] Overview Dashboard with customizable, movable widgets (`admin/src/app/(dashboard)/dashboard/page.tsx`)
- [ ] User Management: View, search, filter, activate, deactivate, suspend (`admin/src/app/(dashboard)/users/page.tsx`)
- [ ] Emergency Alerts Management: View active alerts, delivery status, timestamps, locations (`admin/src/app/(dashboard)/emergency/page.tsx`)
- [ ] Emergency Hotspot Detection: 1km radius / >3 distinct users (4+) table with map links (`admin/src/app/(dashboard)/hotspots/page.tsx`)
- [ ] Incident Monitoring: Aggregate stats, categories, trends; STRICTLY monitoring-only, zero access to private evidence (`admin/src/app/(dashboard)/incidents/page.tsx`)
- [ ] AI Management: Configuration, prompt instructions, availability, request error logs (`admin/src/app/(dashboard)/gemini/page.tsx`)
- [ ] Gemini AI Management: Model selection (`gemini-3.8-flash`), token consumption, request counts, toggle (`admin/src/app/(dashboard)/gemini/page.tsx`)
- [ ] Gemini Live Control Center: Session count, duration, connection quality, enable/disable (`admin/src/app/(dashboard)/gemini-live/page.tsx`)
- [ ] Analytics & Reports: User growth, emergency stats, hotspot trends, API usage with date filters (`admin/src/app/(dashboard)/analytics/page.tsx`)
- [ ] Website Settings: Name, tagline, logo (`admin/src/app/(dashboard)/settings/page.tsx`)

## Part 5: User Authentication & Profile
- [x] User registration controller with bcrypt password hashing (`authController.register`)
- [x] User login controller with access JWT & refresh tokens (`authController.login`)
- [x] User logout and token refresh controllers (`authController.logout`, `authController.refreshToken`)
- [x] User password reset flow controller (`authController.forgotPassword`, `authController.resetPassword`)
- [ ] User route wiring in `backend/src/routes/auth.ts`
- [ ] User profile and trusted contacts controller (`userController.ts`) and routes (`routes/users.ts`)
- [ ] User app registration and login screens

## Part 6, 7 & 8: Gemini AI & Gemini Live Integration
- [ ] Gemini API client setup using strictly `@google/genai >= 2.29.1`
- [ ] Gemini model configuration: `gemini-3.8-flash`
- [ ] General conversation & Q&A assistant
- [ ] Safety-specialized assistance (stalking, harassment, digital privacy guidance)
- [ ] Suspicious message analysis (threat level, risk indicators, advice without false certainty)
- [ ] Suspicious link analysis (URL structure check, risk level, disclaimer)
- [ ] Incident documentation assistance
- [ ] Gemini Live bidirectional voice assistant session management (`gemini-3.8-flash`)
- [ ] Token consumption and usage logging in `GeminiUsage` table
- [ ] Strict provider policy enforcement (Gemini ONLY, no OpenAI/Claude/fallback providers)

## Part 9, 10 & 11: Emergency SOS, Location & Hotspots
- [ ] One-tap SOS trigger backend & frontend
- [ ] Independent SOS architecture (SOS operates reliably even if Gemini is down)
- [ ] Alert lifecycle states: `CREATED` -> `SENDING` -> `DELIVERED` -> `FAILED` -> `ACKNOWLEDGED` -> `RESOLVED` -> `CANCELLED`
- [ ] Real-time Socket.io emergency broadcasts to admin room
- [ ] Hotspot cluster detection service (1km spatial radius, 4+ distinct users trigger, auto-recalculate on resolution)
- [ ] Trusted contacts management (add, edit, delete, verify)
- [ ] Consent-based location sharing during active emergencies
- [ ] Periodic location update tracking (`EmergencyLocation` records)

## Part 12, 13 & 14: Digital Safety & Incident Documentation
- [ ] Private incident documentation system (title, description, category, incidentDate)
- [ ] Secure multi-file evidence upload (images, videos, documents via Multer)
- [ ] Data ownership access control (users can only access their own incidents and evidence)
- [ ] Zero admin access to private incident text or evidence files (admin stats only)
- [ ] Suspicious link & message analysis tools

## Part 16: External Notifications
- [ ] Nodemailer email notification provider integration
- [ ] Telegram Bot API notification integration
- [ ] Trusted contact alert dispatching on active emergency
- [ ] Delivery tracking and status logging (`NotificationDelivery` records)
- [ ] Explicit consent verification (no unverified broadcasts)

## Non-Functional & Security Requirements
- [x] Password hashing with bcrypt (12 rounds)
- [x] Separate admin and user JWT secret keys
- [x] Security headers with Helmet
- [x] CORS configuration with whitelisted origins
- [x] Express rate limiting on general API and auth routes
- [x] Multer upload size limits and extension filtering
- [ ] Comprehensive automated and manual testing of all workflows
