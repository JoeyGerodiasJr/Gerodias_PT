# S3-SM-05: Sprint 3 Review & Retrospective Report

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 3
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #162

## Sprint 3 Review (Completed Deliverables)
- **Organizational Structure:** Implemented Department (`S3-DEV-01`) and Job (`S3-DEV-02`) management with uniqueness validation, soft-delete/restore, and active child guards.
- **Employee Lifecycle:** Built Employee list search/filter/sort/pagination (`S3-DEV-03`), create/edit forms (`S3-DEV-04`), and soft-delete/restore with automatic separation date handling (`S3-DEV-05`).
- **Job History & `change_type`:** Delivered full Job History CRUD (`S3-DEV-06`), `change_type` schema constraint (`S4-DBA-07`), and UI/API integration (`S3-DEV-09` / PR `#263`) alongside HR soft-delete hi-fi mockups (`S3-UIX-08` / PR `#264`).
- **Automated Verification:** Reached `43/43` (`100%`) passing checks in `tests/smoke.test.js`.

## Retrospective
### What Went Well
- Additive database migrations (`ADD COLUMN IF NOT EXISTS`) allowed upgrading `jobhistory.change_type` with zero downtime or breakage to legacy records.
- Automated smoke tests caught permission and route regressions immediately prior to every merge.

### What Needs Improvement
- Ensure PR descriptions match the exact target issue (`S3-DEV-09` vs. earlier task templates) when developers reuse PR templates.

### Action Items for Sprint 4
1. Complete all Sprint 4 release readiness, peer evaluation, and final retrospective artifacts (`S4-SM-01`–`S4-SM-05`).
2. Overhaul `README.md`, audit `.env` / secrets hygiene, and tag release `v1.0.0` on `main`.
