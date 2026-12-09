# S4-SM-05: Sprint 4 Review & Final Project Retrospective

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 4 (Final Release `v1.0.0`)
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #192

## Sprint 4 Review (Completed Deliverables)
- **Sales Module (`S4-DEV-01` / `#274`):** Delivered sales list search, New Sale header workflow, auto-numbered transaction IDs, and customer/salesperson dropdown integration.
- **Release & CI Hardening:** Normalized `vercel.json` and `README.md` to UTF-8 without BOM, configured `paths-ignore` and manual `workflow_dispatch` deploys to protect Vercel's 24-hour quota, and reached `47/47` (`100%`) passing smoke tests.
- **Governance & Release Tagging:** Completed Sprint 1–4 Scrum Master artifacts (`#188`–`#192`) and aligned `v1.0.0` on `main`.

## Retrospective
### What Went Well
- Expanding `tests/smoke.test.js` incrementally from Sprint 1 through Sprint 4 (`47/47` checks) ensured zero regressions across auth, 36-right RBAC, HR, and Sales merges.
- Enforcing UTF-8 without BOM and isolating documentation paths in CI prevented unnecessary deployment builds while finalizing release docs.

### What Needs Improvement
- Standardize file encoding (`UTF-8` without BOM) in editor settings from Sprint 1 to avoid cross-platform Windows PowerShell encoding drift.
- Gate Vercel preview builds on feature branches early so deployment quotas are reserved for release candidates.
