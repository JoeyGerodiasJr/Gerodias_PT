# S3-SM-01: Sprint 3 Planning Notes & Board Setup

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 3 (Human Resources & Organizational Structure)
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #158

## Sprint 3 Goal
Deliver complete Human Resources management modules—**Departments**, **Jobs**, **Employees**, and **Job History**—enforcing per-action RBAC (`View`, `Add`, `Edit`, `Delete`), soft-delete/restore with separation dates, and audit trail logging across Supabase and Express.

## Sprint Backlog Allocation
| Stream | Task Scope | Key Deliverables |
| :--- | :--- | :--- |
| **Database (DBA)** | HR schema & views (`department`, `job`, `employee`, `jobhistory`) | Active views, `audit_log` triggers, `change_type` additive column (`#258`) |
| **Backend & UI (Dev)** | HR CRUD endpoints & `public/employees.html` / HR views (`#133`–`#140`, `#262`) | Search/filter/sort/pagination, separation dates, Job History timeline & `change_type` |
| **UI/UX Design** | Hi-fi mockups for HR soft-delete, restore & confirm-delete flows (`#233`) | Standardized modal hierarchy and destructive confirmation states |
| **QA & Testing** | Automated smoke suite expansion (`SMK-035`–`SMK-043`) & HR test cases | 43/43 automated smoke assertions passing (`100%`) |
| **Scrum Master** | Board tracking, carryover triage, mid-sprint log, velocity & retro (`#158`–`#162`) | Gerodias PT Progress synchronization and PR gate enforcement |
