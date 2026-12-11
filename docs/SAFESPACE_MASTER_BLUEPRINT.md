# SafeSpace 2026 Master Blueprint

## Your Safety Your Privacy Your Freedom

Version 1.0 | 23 November 2026  
Source of truth for the technical reference PDF and hackathon presentation.

## Document scope and evidence policy

This blueprint documents the SafeSpace 2026 repository as inspected on 23 November 2026. Actual source code, Prisma schema, route declarations and recorded build/test notes are the authority for current implementation. The development specification is treated as intended functionality. Features that require browser permissions, external credentials, production infrastructure or unobserved runtime behavior are labelled accordingly.

## Contents

1. Executive Summary  
2. Problem Statement and Background  
3. Proposed Solution  
4. Target Users and Use Cases  
5. System Architecture  
6. Technology Stack  
7. Feature Documentation  
8. AI System Architecture  
9. Emergency Response Workflow  
10. Database Design  
11. API Documentation  
12. Security and Privacy Architecture  
13. User Interface and Design System  
14. Implementation and Testing  
15. Deployment Architecture  
16. Innovation and Differentiation  
17. Social Impact and Benefits  
18. Future Development Roadmap  
19. Conclusion

## 1. Executive Summary

SafeSpace 2026 is an AI-assisted personal safety platform for people who may face stalking, harassment, threatening communication, unwanted tracking or an escalating emergency. It combines a user safety application, a protected administrative monitoring surface and an Express/Prisma backend. The product connects conversational safety guidance, suspicious-message and link analysis, Gemini Live voice sessions, one-tap SOS, trusted-contact notification, location breadcrumbs, private incident evidence, Journey Guardian and aggregate safety intelligence.

The central value is workflow continuity. A user can notice a concern, understand it, ask for guidance, notify trusted people, take an emergency action and retain a private record without moving between unrelated tools. The product is designed around a privacy boundary: administrators receive operational and aggregate intelligence while private incident descriptions and uploaded evidence remain user-owned in the inspected implementation.

SafeSpace is not presented as a replacement for emergency services, a forensic detector, a guaranteed response network or a certified security system. AI is advisory. Emergency delivery depends on connectivity, permissions and configured providers. The project’s present strength is a broad full-stack foundation; its key next step is live end-to-end verification and production hardening.

## 2. Problem Statement and Background

Physical stalking, cyberstalking, digital harassment, unwanted tracking and repeated threats often overlap. A person may be followed in public, receive coercive messages, be sent a suspicious link, or worry that a device or account is being monitored. The user experience is fragmented: a messaging app contains one part of the story, a map another, a contact list another, and evidence may be scattered across devices.

The original hackathon problem is best expressed as a need for accessible, proactive personal safety support that helps a person recognise risk and reach trusted help. The additional technical interpretation in this blueprint adds an integrated workflow for digital and physical safety, emergency coordination and private evidence preservation. It does not claim that every research or specification feature is already implemented.

Conventional emergency apps are often strongest at a single alert action. They may not support conversational context, suspicious-message education, private incident records or a transparent boundary between personal evidence and administrative analytics. SafeSpace addresses those gaps as a coordinated product concept while retaining conservative claims.

## 3. Proposed Solution

The verified solution is organised into six layers:

- **Understand:** Gemini Safety Chat, suspicious-message analysis and suspicious-link inspection provide contextual guidance.
- **Act:** Emergency Center provides a five-second cancellable SOS, alert persistence, location updates and resolve/cancel controls.
- **Connect:** Trusted contacts can be reached through configured email and Telegram channels; in-app notifications and Socket.IO support notification flows.
- **Preserve:** Incident Vault stores owner-scoped incident records and multipart evidence files.
- **Prepare:** Journey Guardian, Fake Call and Self-Defense Academy support planning and education.
- **Observe safely:** Admin dashboards expose operational counts, alerts, clusters and aggregates without private incident content.

The specification also describes a Nearby Safe Places feature and emergency camera/audio capture. The inspected code does not provide a complete safe-place map contract or emergency capture linkage, so both are future or partial scope rather than completed capabilities.

## 4. Target Users and Use Cases

Primary users are individuals seeking safety guidance or emergency coordination. Secondary users are trusted contacts who receive configured alerts. A Super Admin monitors service health, user status, alerts, clusters and aggregate statistics. Students, women, vulnerable communities, families and community safety teams are potential beneficiaries; no real-world impact evaluation is available.

### Representative journeys

1. **Being followed:** the user opens Safety Chat or Live, shares a situation, receives practical guidance, and can use the Emergency Center if immediate danger develops.
2. **Threatening messages:** the user submits message text to the analyzer, reviews risk indicators and safety steps, and preserves the original material in the Incident Vault.
3. **Suspicious link:** the user inspects the URL without being asked to visit it and receives a risk-oriented explanation. The tool is advisory, not a guarantee that a link is safe.
4. **Unwanted surveillance concern:** the user can document observations privately and use the educational safety tools. A dedicated tracker detector is not verified in the inspected UI.
5. **Emergency assistance:** the user starts the five-second countdown, cancels if accidental or lets the alert persist, sends configured contact notifications and shares location breadcrumbs while permitted.
6. **Evidence preservation:** the user creates an incident record, adds notes and uploads evidence. Admin views remain aggregate-only in the inspected design.

## 5. Complete System Architecture

```mermaid
flowchart TB
  subgraph Client
    U[User Next.js 14 app]
    A[Admin Next.js 14 app]
  end
  subgraph API[Express TypeScript API]
    AUTH[Auth middleware and routes]
    DOM[User, emergency, incident, Gemini, journey and admin controllers]
    RT[Socket.IO rooms]
    SEC[Helmet, CORS, rate limit, body and upload limits]
  end
  DB[(Prisma schema / MySQL datasource)]
  AI[Gemini API and source fallback path]
  N[Email SMTP and Telegram Bot API]
  FS[(Configured upload directory)]
  U --> SEC --> AUTH --> DOM
  A --> SEC --> AUTH --> DOM
  DOM --> DB
  DOM --> AI
  DOM --> N
  DOM --> FS
  DOM <--> RT
```

Frontend-backend communication is REST-first with centralized Axios clients. Socket.IO provides rooms for user-targeted and admin-targeted events. The server exposes `/health`, mounts domain routes under `/api`, and serves configured uploads under `/uploads`; this static serving path requires production hardening.

### Architecture diagrams

Editable diagram sources are in `docs/diagrams/`: system architecture, frontend/backend flow, database ER, AI pipeline, emergency workflow/lifecycle, evidence lifecycle, authentication, user journey and deployment.

## 6. Technology Stack

| Technology | Purpose | Status |
|---|---|---|
| Next.js 14 / React / TypeScript | User and admin web apps | Implemented |
| Tailwind CSS | UI styling and responsive layouts | Implemented |
| Express / TypeScript | API and middleware | Implemented |
| Prisma Client | Database access and relations | Implemented |
| MySQL schema datasource | Persistence target declared in Prisma | Implemented in schema; env example mismatch |
| JWT and bcrypt | User authentication and password hashing | Implemented |
| Socket.IO | Real-time rooms/events | Implemented in server |
| Google Gemini / `@google/genai` | Chat, analysis and Live session path | Implemented in source; live testing pending |
| Groq fallback functions | Provider fallback in `geminiService.ts` | Present in source; policy conflict |
| Nodemailer | SMTP emergency/status dispatch | Implemented; credentials required |
| Telegram Bot API | Contact delivery and linking | Implemented; bot credential required |
| Multer | Multipart evidence uploads | Implemented; storage hardening pending |
| Browser Geolocation | Initial and breadcrumb coordinates | Implemented; permission/background limits |
| Haversine clustering | 1 km emergency hotspot detection | Implemented in service |
| Safe-place map provider | Nearby place discovery/navigation | Planned/not verified |
| SMS provider | Journey overdue notification | Blocked by external dependency |

## 7. Complete Feature Documentation

### 7.1 Authentication and user management

The user app supplies registration, login, recovery and profile/security views. The API uses bcrypt, JWT access/refresh tokens and protected routes. Admin authentication is separate and uses a database-backed AdminSession. Status: **IMPLEMENTED BUT NOT FULLY TESTED**.

### 7.2 Dashboard

The responsive shell routes to Safety Overview, Gemini Live, Chat, Emergency, Contacts, Safety Tools, Incident Vault, Notifications, Journey Guardian, Fake Call, Academy and Profile. A global Emergency action preserves access to the existing emergency workflow. Status: **IMPLEMENTED AND VERIFIED** for recorded source/build checks.

### 7.3 AI Safety Assistant

Chat calls `/api/gemini/chat` with authenticated context and in-memory conversation history. The assistant is intended for safety questions and recommendations, not authoritative diagnosis or dispatch. Status: **IMPLEMENTED BUT NOT FULLY TESTED**.

### 7.4 AI Live Voice Companion

The user app requests a Live token/session, handles mic permissions, streams audio and presents a voice orb/timer. The code also supports typed fallback. Audio playback, transcript events, interruption and device behavior require live testing. Status: **IMPLEMENTED BUT NOT FULLY TESTED**.

### 7.5 Stalking and harassment detection

The message analyzer accepts suspicious text and returns structured risk indicators, threat level and guidance. It should be presented as an assistive signal rather than a factual finding. Status: **IMPLEMENTED BUT NOT FULLY TESTED**.

### 7.6 Cyber protection

The link inspector evaluates a submitted URL and returns warnings without a verified browser visit. Stalkerware awareness, a dedicated tracker detector and forensic device scan are not verified as completed modules. Status: **PARTIALLY IMPLEMENTED**.

### 7.7 Emergency Action Center

The user starts a cancellable five-second countdown. The API persists an EmergencyAlert, dispatches configured contact notifications, records locations and supports active/history/detail/resolve/cancel operations. Camera recording and emergency photographs/audio are not wired into this lifecycle. Status: **IMPLEMENTED BUT NOT FULLY TESTED** for SOS; recording **NOT IMPLEMENTED**.

### 7.8 Nearby Safe Places

The intended feature includes permissions, categories, distances, map and navigation. Only adjacent map links are verified; no dedicated safe-place route or user map is present. Status: **NOT IMPLEMENTED** as a full module.

### 7.9 Incident Evidence Vault

Users create, update, inspect and purge owner-scoped incident records and upload evidence files. The schema preserves file metadata and paths. A cryptographic integrity hash, immutable audit trail and cloud evidence store are future hardening. Status: **IMPLEMENTED BUT NOT FULLY TESTED**.

### 7.10 Safety assessment

Safety guidance is included in Gemini service prompts and chat-oriented flows. A separate persisted assessment model or standalone assessment workflow was not verified. Status: **PARTIALLY IMPLEMENTED**.

### 7.11 Surveillance awareness

Users can document concerns in private incidents and consume educational guidance. A dedicated tracker-awareness detection service was not verified. Status: **PARTIALLY IMPLEMENTED**.

### 7.12 Admin dashboard

Admin pages cover users, alerts, 1 km clusters, aggregate incidents, Gemini/Gemini Live telemetry, analytics and settings. The design intentionally excludes private incident descriptions/files. Status: **IMPLEMENTED BUT NOT FULLY TESTED**.

## 8. AI System Architecture

```mermaid
flowchart LR
  Q[User text or audio] --> R[Authenticated Gemini route]
  R --> P{Feature}
  P --> C[Safety chat prompt]
  P --> M[Message threat analysis]
  P --> L[URL/link analysis]
  P --> V[Live token/session tracking]
  C --> G[Gemini service]
  M --> G
  L --> G
  V --> GL[Gemini Live service]
  G --> O[Guidance, risk indicators, usage]
  GL --> S[Voice session telemetry]
```

The source contains retry and fallback logic, including Groq helper functions, even though project notes describe Gemini as the only AI provider. This discrepancy must be resolved in code/configuration and documentation before judging provider guarantees. AI unavailability should degrade to safe error handling; emergency dispatch should not depend on a successful AI answer.

## 9. Emergency Response Workflow

```mermaid
sequenceDiagram
  participant User
  participant Browser
  participant API
  participant DB
  participant Contacts
  User->>Browser: Press SOS
  Browser->>User: 5 second cancel countdown
  alt Cancel
    User->>Browser: Cancel
  else Confirm/timeout
    Browser->>API: POST /api/emergency/alert
    API->>DB: Create alert
    API->>Contacts: Email/Telegram dispatch
    Browser->>API: location breadcrumbs while permitted
    User->>API: resolve or cancel
    API->>DB: close lifecycle and status
    API->>Contacts: status update
  end
```

Failure cases include denied location, offline browser, missing SMTP/Telegram credentials, provider rejection, duplicate user action and false alarm. The UI must communicate what was persisted and what delivery was accepted; it must not imply emergency services were reached unless an external service actually confirms it. The requested camera recording and evidence collection are future additions to this sequence.

## 10. Database Design

The schema contains 17 major models: User, AdminConfig, AdminSession, TrustedContact, Journey, JourneyNotification, EmergencyAlert, EmergencyLocation, EmergencyCluster, EmergencyClusterAlert, IncidentRecord, IncidentEvidence, Notification, NotificationDelivery, GeminiUsage, GeminiLiveSession and WebsiteSettings. User-owned privacy boundaries are represented with foreign keys and ownership checks. See `SAFESPACE_DATABASE_DOCUMENTATION.md` and `diagrams/database_er.mmd` for the ER view.

## 11. API Documentation

The API has public health/settings endpoints, authentication routes, user/profile/contact routes, emergency routes, incident/evidence routes, Gemini routes, notifications, journeys and admin routes. The companion API document lists all inspected route families and middleware expectations. Planned safe-place endpoints and SMS endpoints are not documented as current APIs.

## 12. Security and Privacy Architecture

Current controls include bcrypt, separate JWT secrets, admin sessions, ownership middleware, Helmet, CORS, rate limiting, request limits and upload limits. Private incident content is intended to remain outside admin aggregate endpoints. Residual risks include static upload serving, lack of verified malware scanning and cryptographic evidence hashes, provider/link privacy, token storage policy, missing MFA/audit evidence and inconsistent database documentation. No certification, encryption guarantee, legal admissibility or guaranteed emergency response is claimed.

## 13. User Interface and Design System

The inspected UI uses a dark AI/cybersecurity visual identity with Mardi Gras `#800E8B`, Blue-Magenta Violet `#5424A8`, black `#0A0A0F`, white text, reusable cards/buttons/badges/inputs/modals, responsive navigation and high-contrast emergency accents. The source documents reference Aeonik/Inter-style typography. No genuine screenshot assets were found in the repository during this audit, so generated deliverables use architecture diagrams and a clearly labelled interface representation rather than fabricating application screenshots.

## 14. Implementation and Testing

Recorded checks cover TypeScript compilation and frontend/backend production builds. Browser, microphone, GPS, Socket.IO, provider delivery, authorization-negative, upload-security and end-to-end emergency tests are not evidenced as complete. The most important current limitations are the Windows `.next` EPERM caveat, absence of safe-place mapping, absence of emergency camera/audio linkage, pending SMS integration, and Gemini provider-policy inconsistency.

## 15. Deployment Architecture

Development uses separate frontend ports and an Express API. Environment variables include database URL, JWT/admin secrets, Gemini key, CORS origins, upload directory/size, SMTP and Telegram settings, and rate limits. Production requires secret management, HTTPS, a managed database compatible with Prisma datasource, isolated object storage, malware scanning, provider webhooks/receipts, logging/monitoring, backups, retention policy, correct CORS and non-polling Telegram operation. Never place real secret values in documentation.

## 16. Innovation and Differentiation

SafeSpace’s defensible value is an integrated workflow across proactive AI guidance, physical emergency action, digital safety education, trusted-contact coordination and private evidence. The platform should not claim that individual features are unprecedented or that competitors lack them. Its strongest differentiator for evaluation is the explicit separation between private user evidence and aggregate operational intelligence.

## 17. Social Impact and Benefits

Potential benefits include faster access to practical guidance, better preparation for students and vulnerable users, a structured path to trusted support, and improved personal record-keeping. These are hypotheses and intended benefits. The repository contains no real-world user counts, response-time study, safety outcome evaluation or measured social impact.

## 18. Future Development Roadmap

**Phase 1 - Verification:** end-to-end auth/SOS/contact/AI tests, responsive browser QA, provider failure tests, authorization tests and database configuration alignment.

**Phase 2 - Safety hardening:** safe-place data/API, camera/audio capture consent flow, evidence hashes, audit logs, object storage isolation, malware scanning and retention controls.

**Phase 3 - Operations:** SMS provider and delivery receipts for Journey Guardian, observability, alert deduplication, backup/restore drills, rate/cost controls and deployment automation.

**Phase 4 - Evaluation:** usability testing, accessibility review, AI safety evaluation, incident response exercises and privacy review with representative users.

## 19. Conclusion

SafeSpace 2026 turns a fragmented safety problem into a coherent technical workflow: recognise a concern, receive cautious guidance, contact trusted people, activate emergency support when needed and keep a private record. Its full-stack foundation is substantial, while its credibility depends on transparent status labels and disciplined validation of browser, provider and production boundaries.

**SafeSpace 2026 — Your Safety. Your Privacy. Your Freedom.**

