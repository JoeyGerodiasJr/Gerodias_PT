# S2-SM-05: Sprint 2 Review & Retrospective Report

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 2
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #132

## Sprint 2 Review (Completed Deliverables)
- **Customer Management:** Search, filter, sort, pagination, create/edit modals, soft-delete/restore, and dashboard/splash live metric alignment.
- **Product & Price History:** Product catalog CRUD, unit/status filters, effective-date pricing history (`pricehistory`), and current active price display.
- **Security & Governance:** Per-action RBAC checks (`Add`, `Edit`, `Delete`, `View`) enforced on both Express routes and HTML templates, backed by `audit_log` triggers.
- **QA Artifacts:** Completed test suites `S2-TST-01` through `S2-TST-05` plus automated smoke assertions.

## Retrospective
### What Went Well
- Consistent `is_deleted` soft-delete architecture prevented accidental data loss across Customer and Product tables.
- Shared dashboard sidebar and role-aware navigation unified the user experience across pages.

### What Needs Improvement
- PR metadata (milestone, project board attachment, and `Closes #<issue>` keywords) must be verified before requesting merge.
- QA test documentation should be opened alongside feature PRs rather than batched after code merge.

### Action Items for Sprint 3
1. Enforce PR checklist verification (Milestone + Gerodias PT Progress + `Closes #ID`) prior to review approval.
2. Expand automated smoke tests (`tests/smoke.test.js`) in lockstep with Sprint 3 HR modules (Departments, Jobs, Employees, Job History).
