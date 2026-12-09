# S4-SM-04: Sprint 4 Release Readiness & Secrets Hygiene Sign-Off

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 4
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #191

## `v1.0.0` Release Readiness Checklist
- [x] **Core Modules Complete:** Authentication, 36-Right RBAC, Customers, Products & Point-in-Time Pricing, HR (Departments, Jobs, Employees, Job History), and Sales (`S4-DEV-01` / `#274`) merged on `main`.
- [x] **Automated Smoke Verification:** All `47/47` checks in `tests/smoke.test.js` pass (`100%`).
- [x] **Configuration & Encoding Hygiene:** `vercel.json` and `README.md` verified as clean UTF-8 without BOM.
- [x] **Secrets & Environment Audit:** `.env` excluded via `.gitignore`; `SUPABASE_SERVICE_ROLE_KEY` and `SESSION_SECRET` restricted to server runtime / Vercel environment variables.
- [x] **Deployment Quota Protection:** Automatic Git deployments disabled in `vercel.json`; production deploy gated via manual `workflow_dispatch` on `main`.
