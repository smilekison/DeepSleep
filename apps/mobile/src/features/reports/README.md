# Reports feature

The report screen is a composition root for report state and feature UI:

- `use-session-report.ts`: historical session hydration, audio coverage, event loading and event review.
- `components/report-panels.tsx`: accessible sound-event review and export panels.
- `report-formatters.ts`: pure CSV and PDF HTML formatters with unit tests.
- `session-export.ts`: Expo file creation and native sharing adapters.
- `report-screen.tsx`: route-level feature composition and summary presentation.

Raw audio is never included in report exports.
