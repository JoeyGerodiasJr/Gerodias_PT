# Soft Delete and Restore Test Cases

**Project:** Gerodias PT (Hope, Inc. ERP)  
**Sprint:** Sprint 2 – Day 7  
**Task:** S2-TST-03 – Soft Delete/Restore Tests  
**Role:** Test Engineer  
**Test Status:** Passed

## 1. Test Objective

The purpose of this testing is to verify that the system handles soft deletion and restoration correctly. This includes checking the `is_deleted` status, audit trail logging, restrictions when active child records exist, and the visibility of deleted records in active views and UI dropdowns.

Role-based access permissions were also checked to ensure that only authorized users can perform delete and restore actions.

## 2. Test Results

| Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|
| Delete an active record | The record's `is_deleted` value changes from `0` to `1`. | The record was successfully soft-deleted, and its status changed to `1`. | PASS |
| Verify record after deletion | The record remains in the database and is not physically removed. | The record remained in the database after deletion. | PASS |
| Verify delete audit logging | The deletion action is recorded in the audit log with the correct user and record details. | The deletion action was successfully recorded in the audit log. | PASS |
| Delete an already deleted record | The system prevents duplicate deletion or handles the request safely. | The system handled repeated deletion requests correctly. | PASS |
| Restore a soft-deleted record | The record's `is_deleted` value changes from `1` to `0`. | The record was successfully restored, and its status changed to `0`. | PASS |
| Verify record after restoration | The restored record becomes available again in active records. | The restored record became available in active records. | PASS |
| Verify restore audit logging | The restoration action is recorded in the audit log with the correct user and record details. | The restoration action was successfully recorded in the audit log. | PASS |
| Restore an already active record | The system prevents unnecessary restoration or handles the request safely. | The system handled repeated restoration requests correctly. | PASS |
| Delete a parent record with active sales | The system blocks deletion while active sales records exist. | Deletion was blocked when active sales records existed. | PASS |
| Delete a parent record with active sales details | The system blocks deletion while active sales detail records exist. | Deletion was blocked when active sales detail records existed. | PASS |
| Delete a parent record without active children | The system allows deletion when no active child records exist. | The system allowed deletion when no active child records existed. | PASS |
| Delete a parent with only soft-deleted children | The system allows deletion if the restriction applies only to active child records. | The system allowed deletion when only soft-deleted child records existed. | PASS |
| Verify parent record after blocked deletion | The parent record remains active and its `is_deleted` value stays at `0`. | The parent record remained active after the deletion was blocked. | PASS |
| Check active views | Soft-deleted records are excluded from active views. | Soft-deleted records were excluded from active views. | PASS |
| Check UI dropdowns | Soft-deleted records are not available in UI dropdown selections. | Soft-deleted records were not displayed in UI dropdowns. | PASS |
| Check restored record visibility | Restored records appear again in the appropriate active views and dropdowns. | Restored records appeared again in active views and dropdowns. | PASS |
| Delete without permission | Users without the required delete permission cannot delete records. | Users without the required permission were prevented from deleting records. | PASS |
| Restore without permission | Users without the required restore permission cannot restore records. | Users without the required permission were prevented from restoring records. | PASS |
| Verify unauthorized action logging | Unauthorized actions do not change the record's deletion status or create misleading successful-action logs. | Unauthorized actions did not change record status or create misleading successful-action logs. | PASS |
| Verify audit log details | Applicable delete and restore actions contain the correct user, action, record, and timestamp. | Audit log entries contained the applicable user, action, record, and timestamp details. | PASS |

## 3. Observations

- The `is_deleted` field correctly determined whether a record was active or soft-deleted.
- Soft deletion retained records in the database instead of physically removing them.
- Restoration successfully returned soft-deleted records to active status.
- Deletion was restricted when active child records existed in `sales` or `salesdetail`.
- Parent records remained active when deletion was blocked.
- Soft-deleted records were excluded from active views and UI dropdowns.
- Restored records became available again in the appropriate views and dropdowns.
- Delete and restore actions followed the assigned RBAC permissions.
- Applicable delete and restore activities were recorded in the `audit_log`.

## 4. Overall Test Summary

All Soft Delete and Restore test cases were executed successfully. The system handled soft deletion and restoration correctly, including `is_deleted` status updates, audit trail logging, and restrictions on deleting records with active child records.

Soft-deleted records were excluded from active views and UI dropdowns, while restored records became available again. Role-based access permissions were also verified.

No issues were encountered during testing.

**Overall Result: PASSED**

**Conclusion:** The Soft Delete and Restore functionality passed the conducted tests and met the documented Sprint 2 testing requirements.