# Gerodias PT — Database Schema & Architecture Reference

**Repository:** `JoeyGerodiasJr/Gerodias_PT`  
**Database Engine:** PostgreSQL 17 (Supabase)  
**Maintainer:** Database Administrator (`@KenjiRayTraquena`)  
**Final Review:** Sprint 4 (`[S4-DBA-06]` / `#176`)

---

## 1. Sequential Migrations Overview (33 Migrations)

All database schema, seed, constraint, trigger, view, and RPC changes are stored sequentially in `supabase/migrations/`:

1. **Base Operational Schema (`20261027063855`):** Creates the 10 core operational tables (`employee`, `department`, `job`, `jobhistory`, `customer`, `sales`, `salesdetail`, `product`, `payment`, `pricehist`), `audit_log`, soft-delete (`is_deleted`), audit stamping (`stamp`), hard-delete/truncate protection triggers, and `*_active` views.
2. **RBAC, Auth & Session Layer (`20261029021729` – `20261122105000`):** Creates `role`, `module`, `rights`, `app_user`, `user_permission`, `password_reset_token`, `session_log`, and `email_verification_otp`, seeds 3 roles, 5 modules, and 36 granular rights, and configures RLS + OTP RPCs.
3. **Sprint 2 Customer & Inventory Tuning (`20261117062126` – `20261118080149`):** Adds `get_product_price_as_of()`, `payterm`/`unit` check constraints, catalog delete guards, demo seeds, and `pg_trgm` GIN search indexes.
4. **Sprint 3 HR & Employee Lifecycle (`20261208040703` – `20261208105935`):** Adds `vw_employee_current_assignment`, `vw_department_roster`, `jobhistory` chronology/salary validation, `app_user.empno` link, HR soft/hard-delete dependency checks, and HR/sales composite indexes.
5. **Sprint 4 Sales, Payments, Reports & Audit Hardening (`20261208113304` – `20261210082614`):** Adds sales/payment balance views, 5 reporting RPCs, `jobhistory.change_type`, atomic `replace_sales_detail_product()`, `payment.payment_method` + overpayment guard trigger, `salesdetail.deleted_with_sale` cascade/restore rules, and hardened `query_audit_log()` with user filtering (`p_action_by`).

---

## 2. Reconciled Public Schema (19 Tables)

All tables include `is_deleted` (soft-delete flag) and `stamp` (audit metadata) except `audit_log` (append-only).

### Operational & HR Tables
| Table | Primary Key | Foreign Keys | Key Columns & Constraints |
| :--- | :--- | :--- | :--- |
| `department` | `deptcode` | — | `deptname` |
| `job` | `jobcode` | — | `jobdesc` |
| `employee` | `empno` | — | `lastname`, `firstname`, `gender` (`M`/`F`), `birthdate`, `hiredate`, `sepdate` |
| `jobhistory` | `(empno, jobcode, effdate)` | `empno -> employee`, `jobcode -> job`, `deptcode -> department` | `salary` (`0..10,000,000`), unique `(empno, effdate)`, `change_type` (`Hire`, `Promotion`, `Transfer`, `Salary Adjustment`, `Demotion`, `Reinstatement`, `Other`) |
| `customer` | `custno` | — | `custname`, `address`, `payterm` (`COD`, `30D`, `45D`) |
| `product` | `prodcode` | — | `description`, `unit` (`pc`, `ea`, `mtr`, `pkg`, `ltr`) |
| `pricehist` | `(effdate, prodcode)` | `prodcode -> product` | `unitprice` (`> 0`) |
| `sales` | `transno` | `custno -> customer`, `empno -> employee` | `salesdate` |
| `salesdetail` | `(transno, prodcode)` | `transno -> sales`, `prodcode -> product` | `quantity` (`>= 0`), `deleted_with_sale` (`BOOLEAN NOT NULL DEFAULT false`) |
| `payment` | `orno` | `transno -> sales` | `paydate`, `amount` (`> 0` via trigger), `payment_method` (`CASH`, `CHECK`, `GCASH`, `BANK_TRANSFER`, `CARD`, `OTHER`) |
| `audit_log` | `audit_id` | — | `table_name`, `action` (`ADD`, `EDIT`, `DELETE`, `RESTORE`), `record_key`, `old_values`, `new_values`, `action_by`, `action_at` (append-only) |

### RBAC, Authentication & Security Tables
| Table | Primary Key | Foreign Keys | Key Columns & Security |
| :--- | :--- | :--- | :--- |
| `role` | `role_id` | — | `role_name`, `description` (case-insensitive unique active role name) |
| `module` | `module_id` | — | `module_code`, `module_name`, `description` |
| `rights` | `right_id` | `module_id -> module` | `action_code`, `description` (36 rights across `AUTH` [7], `HR` [8], `CUST` [7], `INV` [7], `FIN` [7]) |
| `app_user` | `user_id` | `role_id -> role` (nullable), `empno -> employee` (nullable, `ON UPDATE CASCADE`, `ON DELETE RESTRICT`) | `username`, `password_hash`, `full_name`, `email`, `first_name`, `last_name`, `status` (`pending`, `active`, `rejected`), `is_blocked`, `email_verified_at` |
| `user_permission` | `permission_id` | `user_id -> app_user`, `right_id -> rights` | Active unique `(user_id, right_id)` direct user-to-right assignment |
| `password_reset_token` | `token_id` | `user_id -> app_user` | `token_hash`, expiry/use timestamps; **RLS enabled** (no `anon` access) |
| `session_log` | `session_id` | `user_id -> app_user` | Session token, login/logout timestamps, IP, user agent |
| `email_verification_otp` | `user_id` | `user_id -> app_user` | `token_hash`, `attempts` (`0..5`), expiry/send/use timestamps; **RLS enabled** |

---

## 3. Views, Stored Procedures & Trigger Integrity

### Views (25 Total)
* **18 Active-Row Views:** `*_active` views filtering `NOT COALESCE(is_deleted, false)` across base operational, RBAC, and session tables.
* **7 Analytical & Reporting Views:** `vw_employee_current_assignment`, `vw_department_roster`, `v_sales_line_amounts`, `v_sales_transaction_totals`, `v_payment_balance`, `v_report_customer_master`, `v_report_product_master`.

### Stored Procedures & RPCs
* **Audit & Sales Integrity (`SECURITY INVOKER`, `SET search_path = public`):**
  * `public.query_audit_log(p_caller_user_id, p_table_name, p_action, p_action_by, p_start_at, p_end_at, p_limit, p_offset)` — `service_role`-only execution; verifies caller administrative role and supports filtering by table, action, user substring, and date range.
  * `public.replace_sales_detail_product(p_transno, p_old_prodcode, p_new_prodcode, p_quantity)` — Atomically replaces a product line item while enforcing payment and active catalog guards.
* **Email Verification (`SECURITY DEFINER`, `SET search_path = public, pg_temp`):**
  * `issue_email_verification_otp()`, `verify_email_verification_otp()`, `release_email_verification_otp()`.
* **Pricing & Reporting (`SECURITY INVOKER`):**
  * `get_product_price_as_of()` (overloads for `varchar(6)` and `int`), `rpt_employees()`, `rpt_employee_job_history()`, `rpt_top_customers()`, `rpt_top_products()`, `rpt_top_sales()`.

### Key Business Triggers
* **Hard-Delete & Truncate Prevention:** `*_bd_block` / `*_bt_block` across all core tables plus `audit_log_protect_row` and `audit_log_protect_truncate` ensure immutable audit history and soft-delete-only lifecycle management.
* **Sales Cascade & Selective Restore (`S4-DBA-10`):** `sales_bu_soft_delete_rules` blocks soft-deleting a sale if active payments exist (`ERRCODE 23503`), cascades `is_deleted = true` and `deleted_with_sale = true` to active `salesdetail` rows, and restores only `deleted_with_sale = true` items when the parent sale is restored. `salesdetail_bu_clear_deleted_with_sale` resets `deleted_with_sale = false` if an individual line item is restored manually.
* **Payment Overpayment Guard (`S4-DBA-09`):** `payment_biu_validate_overpayment` locks the parent `sales` row (`FOR UPDATE`) and blocks positive payment amounts that would exceed the transaction's net total.

---

## 4. Backup, Verification & Rebuild Operations

* **Backup & Verification Script:** `scripts/backup_restore_hope.ps1` (requires `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env`)
  * Export sequential migration bundle + live JSON snapshots of all 19 `public` tables into `./backups/<timestamp>/` (gitignored):
    ```powershell
    powershell -ExecutionPolicy Bypass -File .\scripts\backup_restore_hope.ps1 -Mode backup
    ```
  * Verify latest backup manifest, row counts, and file integrity:
    ```powershell
    powershell -ExecutionPolicy Bypass -File .\scripts\backup_restore_hope.ps1 -Mode verify
    ```
* **Sequential Migration Replay (Docker-enabled environments):**
  ```powershell
  supabase db reset