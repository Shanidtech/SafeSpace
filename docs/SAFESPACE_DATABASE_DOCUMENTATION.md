# SafeSpace 2026 Database Documentation

## Database authority

The inspected authority is `backend/prisma/schema.prisma` and its migrations. The schema declares a MySQL datasource, and the root `.env.example` now documents a MySQL connection string.

## Model inventory

| Model | Purpose | Key relationships |
|---|---|---|
| User | Account owner and privacy boundary | owns contacts, alerts, incidents, notifications, AI usage, live sessions, journeys |
| AdminConfig | Key/value administrative configuration | independent |
| AdminSession | Revocable admin session token | independent |
| TrustedContact | Emergency and journey contact | belongs to User; linked to Journey |
| Journey | Owner-scoped monitored trip | belongs to User and TrustedContact; owns JourneyNotification |
| JourneyNotification | Idempotent overdue event record | belongs to Journey |
| EmergencyAlert | SOS lifecycle and initial location | belongs to User; owns locations; joins clusters |
| EmergencyLocation | GPS breadcrumb | belongs to EmergencyAlert |
| EmergencyCluster | Aggregated 1 km emergency hotspot | joins alerts |
| EmergencyClusterAlert | many-to-many join | connects cluster and alert; unique pair |
| IncidentRecord | Private incident metadata | belongs to User; owns evidence |
| IncidentEvidence | Uploaded evidence metadata/path | belongs to IncidentRecord |
| Notification | In-app notification | belongs to User; owns deliveries |
| NotificationDelivery | Channel delivery state | belongs to Notification |
| GeminiUsage | AI token/feature telemetry | optionally belongs to User |
| GeminiLiveSession | Live voice session telemetry | belongs to User |
| WebsiteSettings | Public brand settings | independent |

## ER diagram

```mermaid
erDiagram
  USER ||--o{ TRUSTED_CONTACT : owns
  USER ||--o{ EMERGENCY_ALERT : triggers
  EMERGENCY_ALERT ||--o{ EMERGENCY_LOCATION : records
  EMERGENCY_ALERT ||--o{ EMERGENCY_CLUSTER_ALERT : joins
  EMERGENCY_CLUSTER ||--o{ EMERGENCY_CLUSTER_ALERT : contains
  USER ||--o{ INCIDENT_RECORD : owns
  INCIDENT_RECORD ||--o{ INCIDENT_EVIDENCE : contains
  USER ||--o{ NOTIFICATION : receives
  NOTIFICATION ||--o{ NOTIFICATION_DELIVERY : dispatches
  USER ||--o{ GEMINI_USAGE : creates
  USER ||--o{ GEMINI_LIVE_SESSION : starts
  USER ||--o{ JOURNEY : creates
  TRUSTED_CONTACT ||--o{ JOURNEY : supports
  JOURNEY ||--o{ JOURNEY_NOTIFICATION : creates
```

## Privacy and integrity observations

User-owned records use foreign keys and cascade behavior in most private paths. Incident evidence stores a server path, MIME-like file type and size, but no cryptographic hash or immutable audit log. Admin aggregate endpoints should continue to avoid private incident fields. Future production hardening should validate storage isolation, malware scanning, retention controls, encryption at rest and deletion semantics.

