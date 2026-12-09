# S3-SM-03: Sprint 3 Mid-Sprint Check & Impediment Log

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 3
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #160

## Mid-Sprint Health Check
- **Status:** On Track — Department (`#133`), Job (`#134`), and Employee (`#135`–`#137`) CRUD and soft-delete workflows are merged; Job History `change_type` backend/UI integration (`#262`) and HR hi-fi mockups (`#233`) are in final review.

## Impediment & Resolution Log
| ID | Impediment | Impact | Owner | Resolution / Status |
| :--- | :--- | :--- | :--- | :--- |
| IMP-S3-01 | Legacy `jobhistory` rows lacked explicit transition categorization (`Hire`, `Promotion`, `Transfer`, etc.) | Ambiguous timeline labels in Employee Job History modal | DBA & Dev | **Resolved** — Added nullable `change_type` + `chk_jobhistory_change_type` (`#258` / PR `#259`) and wired UI/API with `Legacy` fallback (`#262` / PR `#263`). |
| IMP-S3-02 | Granular salary and job history visibility needed isolation from general employee viewing | Risk of exposing compensation data to non-HR viewers | Dev & QA | **Resolved** — Enforced dedicated `View Job History` right in Express middleware and `SMK-043`. |
| IMP-S3-03 | Unlinked PRs missing reviewers or unchecked DoD checklists slowing merge turnaround | Extra review cycles for Scrum Master | Scrum Master | **Resolved** — Standardized `gh pr edit` metadata patching and local `npm test` pre-merge gate. |
