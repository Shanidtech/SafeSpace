# SafeSpace 2026 — Environment Variables

Copy the root `.env.example` to `backend/.env` and fill in the placeholders. Never commit the filled file.

## Backend Variables

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `NODE_ENV` | ✅ | Environment | `development` |
| `PORT` | ✅ | API server port | `5000` |
| `DATABASE_URL` | ✅ | MySQL connection string used by Prisma | `mysql://user:pass@127.0.0.1:3306/safespace` |
| `JWT_SECRET` | ✅ | Secret for user JWT tokens | `long-random-string-here` |
| `JWT_EXPIRES_IN` | ✅ | User token expiry | `7d` |
| `JWT_REFRESH_SECRET` | ✅ | Secret for refresh tokens | `another-long-random-string` |
| `JWT_REFRESH_EXPIRES_IN` | ✅ | Refresh token expiry | `30d` |
| `ADMIN_JWT_SECRET` | ✅ | Secret for admin JWT tokens | `admin-long-random-string` |
| `ADMIN_JWT_EXPIRES_IN` | ✅ | Admin token expiry | `1d` |
| `GEMINI_API_KEY` | ✅ | Google Gemini API key | `AIza...` |
| `GROQ_API_KEY` | Optional | Compatibility setting read by backend configuration | empty |
| `FRONTEND_URL` | ✅ | User app URL (for CORS) | `http://localhost:3001` |
| `ADMIN_URL` | ✅ | Admin panel URL (for CORS) | `http://localhost:3000` |
| `UPLOAD_DIR` | ✅ | File storage directory | `./uploads` |
| `MAX_FILE_SIZE_MB` | ✅ | Max upload size in MB | `10` |
| `SMTP_HOST` | ✅ | Email SMTP host | `smtp.gmail.com` |
| `SMTP_PORT` | ✅ | SMTP port | `587` |
| `SMTP_USER` | ✅ | SMTP username | `your@email.com` |
| `SMTP_PASS` | ✅ | SMTP password / app password | `xxxx xxxx xxxx xxxx` |
| `EMAIL_FROM` | ✅ | Sender name + address | `SafeSpace 2026 <noreply@safespace.app>` |
| `TELEGRAM_BOT_TOKEN` | ✅ | Telegram bot token from BotFather | `123456:ABC-DEF...` |
| `TELEGRAM_BOT_USERNAME` | Optional | Telegram bot username used for linking | `SafeSpaceEmergencyBot` |
| `ADMIN_SETUP_KEY` | Required for first-time admin setup | One-time admin setup secret | long random value |
| `RATE_LIMIT_WINDOW_MS` | ✅ | Rate limit window in ms | `900000` |
| `RATE_LIMIT_MAX` | ✅ | Max requests per window | `100` |

## Frontend Variables

Admin and User App use this variable (set in `.env.local` in each app):

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL | `http://localhost:5000/api` |
| `NEXT_PUBLIC_SOCKET_URL` | Not referenced by the inspected source | Do not document as required |

`ADMIN_SETUP_KEY` is read by the admin setup controller and e2e suite but is absent from `backend/src/config/index.ts`; keep it private and document it as a setup-only controller requirement. `GROQ_API_KEY` is optional in configuration and is used by the AI fallback service when available. SMTP and Telegram values are optional at runtime even though the example file contains placeholders; dispatch is skipped or degraded when providers are not configured.
