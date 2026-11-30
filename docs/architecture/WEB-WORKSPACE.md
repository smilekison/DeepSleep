# DeepSleep web workspace

## Purpose

The web application is an engineering and product progress workspace. It is not a web sleep recorder and never receives phone audio or personal sleep records.

## Routes

- `/overview`: evidence-based delivery summary and release gates.
- `/progress`: searchable, filterable Phase 1 capability board.
- `/release-readiness`: release acceptance criteria and current blockers.
- `/architecture`: architecture boundaries and module responsibilities.
- `/privacy`: product privacy principles and legal review warnings.

## Modules

- `src/app`: route-level composition and metadata.
- `src/components/layout`: workspace navigation shell.
- `src/components/dashboard`: reusable summary cards.
- `src/components/ui`: shared display primitives.
- `src/features/progress`: capability catalogue, evidence and filters.
- `src/lib`: shared presentation helpers.

## Rules

1. Keep route files focused on composition; put reusable behaviour in feature or component modules.
2. Do not present planned work as shipped. A status change requires an implementation reference or test evidence.
3. Never collect mobile recordings or sleep data through this workspace.
4. Keep the mobile and web deployments independently buildable.
5. Run typecheck, lint, unit tests, format check and Next.js build before declaring the workspace ready.
