# Application services

Services own persistence and application integrations, including SQLite session metadata, secure preferences and consent, local notifications, and file lifecycle. They may depend on domain types and platform adapters. They must not import or render feature screens.

Keep each module focused on a capability. Add unit tests alongside service modules for validation, data migration, and failure handling.