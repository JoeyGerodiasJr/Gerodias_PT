# S3-SM-04: Sprint 3 Velocity & Sprint 4 Risk Register

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 3
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #161

## Sprint 3 Velocity Summary
| Metric | Planned | Completed | Notes |
| :--- | :---: | :---: | :--- |
| HR Core & Enhancement Issues (`#133`–`#140`, `#233`, `#262`) | 10 | 10 | Full Department, Job, Employee, and Job History lifecycle delivered |
| Automated Smoke Suite (`tests/smoke.test.js`) | 43 checks | 43 checks | Added `SMK-035` through `SMK-043` (`100%` passing) |
| Scrum Master & QA Governance Logs | 5 | 5 | Completed `S3-SM-01` through `S3-SM-05` |

## Sprint 4 Risk Register
| Risk ID | Risk Description | Likelihood | Impact | Mitigation Plan |
| :--- | :--- | :---: | :---: | :--- |
| RSK-S4-01 | Final documentation (`README.md`) missing setup steps or complete project overview | Low | High | Dedicate final Sprint 4 PR to comprehensive `README.md` with installation, `.env.example`, RBAC, and demo tour. |
| RSK-S4-02 | Schema migration drift between local SQL files and linked Supabase instance | Low | High | Verify clean sequential migration rebuild (`S4-DBA-06`) and store final schema/data backup snapshot. |
| RSK-S4-03 | Live demo regression on Vercel production deployment during presentation | Low | Medium | Freeze feature merges after `v1.0.0` release tag and run full incognito smoke walkthrough (`S4-SM-03`). |
