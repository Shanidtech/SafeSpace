# Testing and verification guide

## Repository checks

```powershell
npm run db:validate
npm run typecheck
npm run lint
npm run build:backend
npm run build:user
npm run build:admin
npm run test:e2e
```

The root scripts are the contract exposed by `package.json`. Type checks and builds validate compilation; they do not prove browser permissions, camera/microphone behavior, provider delivery, or production security.

## Manual scenarios

Exercise registration/login, refresh/logout, trusted-contact ownership, SOS create/update/resolve/cancel, evidence upload/download/delete, Journey Guardian ownership and state transitions, admin session revocation, Gemini fallback behavior, email/Telegram configuration, and Socket.IO room authorization after hardening.

## Reporting rule

Record the exact command, exit status, environment prerequisites, and whether the result was static, compile-time, integration, browser, or provider validation. Do not label an unexecuted environment-dependent check as passed.
