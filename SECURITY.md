# Security policy

## Reporting a vulnerability

Do not disclose suspected vulnerabilities publicly. Contact the project owner through a private GitHub security advisory or the private security contact configured for the repository. Include a description, affected component, reproduction steps, impact, and a safe remediation suggestion. Do not include credentials, private evidence, or personal data.

## Scope notes

SafeSpace handles authentication, emergency data, trusted contacts, location information, and incident evidence. Treat all test data as sensitive. The repository intentionally excludes environment files, uploads, certificates, and generated secrets.

## Current security limitations

The current frontend authentication design uses browser storage for tokens. Upload security, provider delivery, dependency maintenance, operational monitoring, and browser/device behavior require deployment-specific testing. SafeSpace must not be marketed as guaranteeing emergency response, GPS continuity, SMS delivery, or AI accuracy.
