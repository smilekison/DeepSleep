# Phase 5 — Production, Integrations & Scale

**Priority:** Production safety is continuous; commercial expansion is P2.  
**Dependency:** Core product and data contracts established.  
**Goal:** Operate DeepSleep securely, reliably and at commercial scale. Security/privacy work must begin in Phase 1, not be deferred.

## Scope

### Security and privacy
- Threat model for recordings, accounts, device compromise and cloud access.
- Encryption in transit/at rest; managed key lifecycle and rotation.
- Least-privilege service/storage access and short-lived signed URLs.
- Data minimisation, purpose limitation and retention controls.
- Separate explicit opt-ins for cloud backup, research use and model training.
- Versioned consent record.
- Verified export/deletion across DB, objects, caches, queues and backups under documented policy.
- Visible, user-controlled recording state.
- Privacy notices, terms and incident response.
- Review applicable laws for each launch market; do not assume one jurisdiction.

### Backend operations
- Production API, authentication and account lifecycle.
- PostgreSQL migrations, backup and restore testing.
- Encrypted object storage and lifecycle policy.
- Idempotent queue retries and background jobs.
- Rate limiting, abuse protection and audit logging.
- Multi-environment config and secret management.
- Infrastructure as code and repeatable deployment.
- Disaster recovery objectives and rehearsed runbooks.

### Health/wearable integrations
- Apple Health/HealthKit where supported and authorised.
- Android Health Connect where supported and authorised.
- Vendor integrations only where API access and permission allow.
- Preserve provenance, units and timestamp semantics.
- Handle missing, delayed, duplicated and corrected records.
- Never present imported data as measured by the phone.
- Separate wellness insights from medical-device functionality.

### Commercial features
- Subscription plans and server-side entitlements.
- Store-compliant in-app purchases and receipt validation.
- Restore purchases and subscription lifecycle.
- Feature flags and staged releases.
- Keep basic local recording available without mandatory premium/cloud access.
- Customer support and billing workflows.

### Observability
- Crash/performance monitoring.
- Session-start success, interruption rate, capture gaps, recovery success and coverage.
- Per-class model precision/recall, false positives/hour, latency and inference failures.
- Battery, thermal and memory by device class.
- API latency, job backlog, storage and alerting.
- Privacy-safe analytics with no raw audio or secret payloads.
- Dashboards, ownership and on-call runbooks.

### AI lifecycle governance
- Versioned datasets, provenance and annotation policy.
- Separate training, validation and locked test sets.
- Detect subject/device/environment leakage.
- Model cards with intended use and performance slices.
- Reproducible training/evaluation.
- Signed model artefacts, staged rollout and rollback.
- Drift monitoring and controlled review of model changes.
- Opt-in contribution and deletion workflows.

### Accessibility, localisation and release
- Screen-reader, contrast, dynamic-text and accessible chart support.
- Localised date/time, units, language and content.
- Supported-device matrix and release checklist.
- Store privacy declarations and permission explanations.
- Beta cohort, feedback triage and staged rollout.
- Migration/rollback rehearsal.
- Public support and known-limitations documentation.

## Acceptance criteria
- No unresolved critical/high findings from security review.
- Restore and deletion verified end-to-end.
- Production monitoring and on-call alerts operational.
- Session reliability/crash targets agreed and achieved in staged rollout.
- Model releases have reproducible evaluation and rollback.
- Subscription entitlements validated server-side.
- Integrations handle revocation, missing data and deletion.
- Accessibility and release checks pass.
- Privacy/legal/store/support materials approved.

## Deliverables
1. Production infrastructure and deployment automation.
2. Security/privacy review and runbooks.
3. Backup, restore, export and deletion verification.
4. Health/wearable integrations.
5. Subscription/entitlement system.
6. Observability dashboards and alerting.
7. AI governance and model release pipeline.
8. Accessibility, localisation and store-release package.

## Exit gate
Controlled release requires approval of security, privacy, reliability, model quality, platform compatibility, support and operational ownership. Medical claims need separate evidence and regulatory review; this roadmap does not establish medical-device status.
