# S2-SM-03: Sprint 2 Mid-Sprint Check & Impediment Log

- **Project:** Gerodias PT — Hope, Inc. ERP
- **Sprint:** Sprint 2 (Core Business Entities: Customers, Products & Effective-Date Price History)
- **Scrum Master:** Joey Gerodias Jr.
- **Linked Issue:** #130

## Mid-Sprint Health Check
- **Sprint Goal:** Deliver full Customer and Product catalog CRUD, effective-date Product Price History, soft-delete/restore workflows, and per-action RBAC enforcement across UI and Express API endpoints.
- **On-Track Status:** Core Customer and Product list/create/edit routes and Supabase `is_deleted` views (`customers_active`, `products_active`) are functional; test documentation and per-right matrix checks are queued for second-half completion.

## Impediment & Resolution Log
| ID | Impediment | Impact | Owner | Resolution / Status |
| :--- | :--- | :--- | :--- | :--- |
| IMP-S2-01 | Effective-date price history sorting & overlap edge cases (`0` price, past/future `effdate`) | Delayed Product Price History validation sign-off | Dev & DBA | **Resolved** — Enforced server-side chronological ordering and positive price validation (`S2-TST-02`). |
| IMP-S2-02 | Delete button visibility mismatch when user holds `View` right without `Delete` right | Risk of unauthorized delete UI exposure | Dev & Tester | **Resolved** — Aligned client UI action controls with `user_permission` lookup (`SMK-022`, `S2-TST-04`). |
| IMP-S2-03 | Hard-delete attempts on customers/products with active child references | Potential referential integrity errors | DBA & Dev | **Resolved** — Standardized soft-delete (`is_deleted = true`) and active-child guard rules (`S2-TST-03`). |
