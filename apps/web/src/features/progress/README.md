# Progress feature module

This module owns the Phase 1 capability catalogue, evidence notes, pure progress calculations and interactive filters.

- `data.ts` contains explicit statuses and supporting evidence.
- `feature-board.tsx` owns status/category/search interactions.
- `data.test.ts` validates identifiers and progress arithmetic.
- `feature-board.test.tsx` covers the visible filtering interactions.

A capability is complete only when the implementation is committed and backed by appropriate automated or physical-device evidence.
