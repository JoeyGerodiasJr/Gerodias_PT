# Sprint 4 Scrum Master Log — Mid-Sprint, Velocity & Retrospective Report

- **Project:** Hope, Inc. ERP Web Application (`JoeyGerodiasJr/Gerodias_PT`)
- **Milestone:** Sprint 4
- **Scrum Master:** Joey O. Gerodias Jr. (`JoeyGerodiasJr`)
- **Team Members:**
  - **Developer:** Steven Aborde (`StevenAborde17`)
  - **Database Administrator (DBA):** Kenji Ray Traquena (`KenjiRayTraquena`)
  - **QA / Test Engineer:** Hazel Espiso (`hazelespiso`)
  - **UI/UX Designer:** Matthew Young (`MatthewYoung23`)

---

## 1. Sprint 4 Mid-Sprint & Impediment Log

### Mid-Sprint Execution Summary
- **Goal:** Deliver end-to-end Sales transactions, point-in-time product pricing, payment recording, live transaction and customer balance views, all 7 RBAC-protected reports, sales soft-delete and restore, superadmin audit log viewer, final database rebuild/backup review, and full cross-module QA regression sign-off.
- **Repository & Board Hygiene:**
  - Enforced squash-merge integration into `main` with mandatory automated smoke tests (`node tests/smoke.test.js`, `57/57` passing) and strict separation between DBA `.sql` migrations and application PRs.
  - Pruned 70 obsolete merged branches across Sprints 1–3 while preserving active Sprint 4 branches.
  - Synchronized GitHub Project #8 (`Gerodias PT Progress`) and batch-assigned the `Sprint 4` milestone across all open Sprint 4 issues and PRs.

### Impediments & Resolutions
| Phase | Impediment | Impact | Resolution |
| :--- | :--- | :--- | :--- |
| Mid-Sprint 4 | Stacked feature branches (`feature/reportscreens` -> `feature/uiconsistency` -> `feature/salesorders` -> `feature/paymentbalance`) accumulated overlapping commit histories. | Higher risk of merge conflicts and duplicate commit logs on `main`. | Standardized single-task branches (`feature/s4-dev-05`, `feature/s4-dev-06`) and squash-merged each PR into atomic commits on `main`. |
| Mid-Sprint 4 | Open Sprint 4 issues lacked milestone tags on GitHub. | Milestone filter views omitted active Sprint 4 backlog items. | Assigned the `Sprint 4` milestone via GitHub CLI across all open Sprint 4 tickets and aligned Project #8 status columns. |
| Late Sprint 4 | Legacy `sales_bu_check` trigger (`trg_check_children`) blocked soft-deleting sales with active `salesdetail` rows, and sale restores needed `deleted_with_sale` tracking to avoid restoring individually deleted line items. | Blocked `[S4-DEV-07]` (`#169`) and risked mixing `.sql` migrations into a Dev PR. | Created **`[S4-DBA-10]` (`#298`)** for DBA (`KenjiRayTraquena`), reviewed and merged DBA PR **`#299`** (`20261210075537_s4_dba_10_sales_soft_delete_cascade_fix.sql`) first, and kept Dev PRs strictly application-only. |
| Late Sprint 4 | QA suites (`#178`–`#182`) and Final DBA Review (`#176`) depended on sequential Dev feature merges (`#167`–`#170`). | Tight turnaround before the 4:40 PM sprint cutoff. | Fast-tracked PR reviews (`#294`, `#296`, `#297`, `#299`) and Vercel deployments (`gerodiaspt.vercel.app`) so QA could execute `#177`–`#179` in parallel with remaining Dev tasks. |

---

## 2. Sprint 4 Velocity & Burndown Summary

### Delivery Metrics
- **Sprint 4 Scope:** Sales header/detail CRUD with effective-date pricing (`S4-DEV-01` – `S4-DEV-04`), Reports Part 1 & Part 2 (`#166`, `#167`), Live Balance View per Transaction and Customer (`#168`), Sales Soft Delete & Restore (`#169`), Superadmin Audit Log Viewer (`#170`), Sales Soft-Delete Cascade Trigger Fix (`#298` / `S4-DBA-10`), Final DB Review (`#176`), and QA Test & Sign-Off Suites (`#177`–`#182`).
- **Cumulative Repository Metrics:**
  - **Closed Issues:** 124+ closed issues across Sprints 1–4 (133 total upon Sprint 4 sign-off).
  - **Merged Pull Requests:** 128+ squash-merged PRs into `main`.
  - **Automated Smoke Test Suite:** 57/57 tests passing (`100%`), including `[SMK-054]` (Reports Part 1), `[SMK-056]` (Reports Part 2), and `[SMK-057]` (Live Outstanding Balances by Transaction and Customer).

### Burndown Progression
1. **Early Sprint 4:** Core sales schemas, balance/report views (`v_payment_balance`, `v_report_customer_master`), reporting RPCs (`rpt_top_customers`, `rpt_top_products`, `rpt_top_sales`), sales transactions, and payment recording merged to `main`.
2. **Mid Sprint 4:** Reports Part 1 (`#166` / PR `#294`), Reports Part 2 (`#167` / PR `#296`), Live Balance View (`#168` / PR `#297`), and Sales Soft-Delete Cascade Trigger Fix (`#298` / PR `#299`) merged and verified on Vercel (`gerodiaspt.vercel.app`).
3. **Sprint 4 Closeout:** Sales Soft Delete/Restore (`#169`), Superadmin Audit Log Viewer (`#170`), Final DB Review (`#176`), and QA Test & Sign-Off Suites (`#177`–`#182`) verified and closed.

---

## 3. Sprint 4 Review & Retrospective Report

### Sprint Review — Shipped Increments
- **Sales & Point-in-Time Pricing:** Full sales transaction management with automatic numbering, effective-date product pricing, payment recording, and overpayment protection.
- **Management Reports (`#166`, `#167`):** All 7 reports live with per-report RBAC permissions, `YYYY-MM-DD` date filtering, `Top N` rankings, salary visibility controls, and `Print / Save as PDF` layout.
- **Outstanding Balance View (`#168`):** Transaction-level and customer-level receivables (`/api/sales/balances`) with cent-rounded totals, search filtering, sale detail drill-down, and live refresh on payment entry.
- **Database Trigger Hardening (`#298`):** Replaced conflicting `sales_bu_check` trigger with `deleted_with_sale` tracking and `SET search_path = public` on `trg_sales_soft_delete_rules()` and `trg_salesdetail_clear_deleted_with_sale()`.
- **Sales Soft Delete/Restore, Audit Log Viewer, DB & QA Sign-Off (`#169`, `#170`, `#176`, `#177`–`#182`):** Status-stamped soft deletion/restoration, superadmin audit log viewer, full migration rebuild/backup verification, and E2E/regression QA sign-off.

### Retrospective
- **What Went Well:**
  - Enforcing strict DBA vs. Developer role separation (`S4-DBA-08`, `S4-DBA-09`, `S4-DBA-10`) prevented `.sql` migration conflicts inside application PRs.
  - Incremental smoke tests (`SMK-054` through `SMK-057+`) validated every merge in CI and local pre-merge checks.
  - Immediate Vercel deploys after each merge enabled parallel QA testing without waiting for the entire sprint backlog to finish.
- **What Can Be Improved:**
  - Cut each task branch directly from the latest `main` rather than stacking onto unmerged feature branches.
  - Attach sprint milestones and Project #8 status fields when opening issues/PRs instead of batch-updating mid-sprint.
- **Action Items Carried Forward:**
  - Keep single-purpose branches off `main` for any post-release fixes.
  - Maintain `100%` passing automated smoke tests as a required merge gate.
