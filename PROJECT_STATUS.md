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
- [x] Contact profiles with score history and interaction/reminder timelines
- [x] Validated CSV import preview and duplicate handling
- [x] Editable recurring reminders and follow-ups
- [x] Cross-user isolation tests and browser end-to-end workflows
- [x] User-visible success and error feedback
- [x] Docker configuration and deployment documentation
- [x] Backend tests and frontend/backend production builds

## Not yet implemented

- [ ] vCard/JSON import/export
- [ ] Full calendar editing and drag-to-reschedule
- [ ] Bulk contact actions
- [ ] Live Groq/Gemini provider integration
- [ ] Password reset/email verification (SMTP is not configured)
- [ ] Complete administrator UI and audit log screens
- [ ] Advanced score history visualizations

The app's core navigation is connected to persisted API data. Remaining items above are not represented as complete.
