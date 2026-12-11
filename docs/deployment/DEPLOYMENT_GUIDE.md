# SafeSpace 2026 — Deployment Guide

Deploy the existing three services independently: backend API (port configured by backend environment), user app, and admin app. Configure service URLs through existing environment configuration; never embed credentials in frontend code.

Before release:

1. Install the lockfile-resolved dependencies from the repository root with `npm install`.
2. Provision MySQL compatible with the Prisma datasource and apply the committed migrations through the deployment process.
3. Run the backend TypeScript/build checks and both Next production builds.
4. Use a non-production account to exercise authentication, Live mic permissions, SOS countdown/cancel/resolve, trusted-contact delivery, incident upload, and session expiry.
5. Confirm configured CORS origins, database migrations, upload storage, email/Telegram configuration, and Gemini key availability.
6. Confirm browser/device limitations are presented truthfully: a browser cannot guarantee GPS updates while suspended, closed, or restarted.

Windows may intermittently lock generated Next.js output; require a successful build on the target host before deployment.
