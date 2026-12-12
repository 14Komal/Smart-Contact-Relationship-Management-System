# Security

- Passwords are bcrypt-hashed
- Access and refresh tokens are separate JWT credentials
- Refresh-token sessions are hashed and revokable
- API mutations use owner-scoped database filters
- Helmet, CORS, request limits, and rate limiting are enabled
- CSV export sanitizes spreadsheet formula prefixes
- AI consent is enforced before external AI use
- `.env` and credentials are excluded from source control
