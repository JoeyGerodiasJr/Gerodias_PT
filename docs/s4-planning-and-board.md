# S4-SM-01: Sprint 4 Planning Notes & Board Setup

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 4 (Sales Operations, Reporting & Production Release `v1.0.0`)
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #188

## Sprint 4 Goal
Deliver Sales Order management (`S4-DEV-01`), customer/salesperson selection, automated transaction numbering, production deployment hardening on Vercel, and final `v1.0.0` release governance across Supabase, Express, and GitHub.

## Sprint Backlog Allocation
| Stream | Task Scope | Key Deliverables |
| :--- | :--- | :--- |
| **Database (DBA)** | Sales schema integrity, point-in-time pricing & audit triggers | `sales` / `salesdetail` constraints, active views, and `audit_log` coverage |
| **Backend & UI (Dev)** | Sales list search, New Sale header, auto-numbered IDs & dropdowns (`#274`) | `S4-DEV-01` sales endpoints, `public/sales.html` / UI wiring, OTP/reset hardening |
| **UI/UX Design** | Sales workflow layouts, modal hierarchy & responsive validation | Consistent form controls, status badges, and accessible action states |
| **QA & Testing** | Automated smoke suite expansion (`SMK-044`–`SMK-047`) & regression | `47/47` automated smoke assertions passing (`100%`) |
| **Scrum Master** | Board governance, impediment log, risk register, release readiness & retro (`#188`–`#192`) | `README.md` UTF-8 normalization, Vercel quota guards, and `v1.0.0` tag sync |
