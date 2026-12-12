# ConnectIQ implementation status

## Usable core

- [x] MongoDB schemas and demo workspace data
- [x] Registration, login, refresh, logout, and protected APIs
- [x] Contacts: create, edit, search/filter, favorite, archive, delete, CSV export
- [x] Interactions: create, edit, and delete
- [x] Reminders: create, complete, snooze, filter, and delete
- [x] Groups and tags: create/delete and assign contacts to groups
- [x] Dashboard and database-backed analytics
- [x] Search, calendar agenda, calendar export, notifications, and settings
- [x] Relationship score calculation and recommendation dismissal/snooze
- [x] Docker configuration and deployment documentation
- [x] Backend tests and frontend/backend production builds

## Not yet implemented

- [ ] CSV import workflow and vCard/JSON import/export
- [ ] Full calendar editing and drag-to-reschedule
- [ ] Contact detail page and bulk contact actions
- [ ] Live Groq/Gemini provider integration
- [ ] Password reset/email verification (SMTP is not configured)
- [ ] Complete administrator UI, audit log screens, and E2E suite
- [ ] Advanced score history visualizations and recurring reminder scheduling

The app's core navigation is connected to persisted API data. Remaining items above are not represented as complete.
