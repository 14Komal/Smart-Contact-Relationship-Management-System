# Database

Collections:

- `users`: accounts, roles, preferences, and account status
- `contacts`: owner-scoped contact records
- `interactions`: communication history
- `reminders`: follow-ups and tasks
- `groups` and `tags`: network organization
- `notifications`: in-app notifications
- `relationshipscorehistories`: explainable score snapshots
- `recommendations`: rule-based next actions
- `sessions`: hashed refresh tokens and expiration
- `auditlogs`: administrator actions

Ownership indexes and compound owner/contact indexes restrict reads and mutations to the authenticated workspace.
