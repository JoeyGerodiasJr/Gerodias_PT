# S3-TST-03 – Job History Tests

**Issue:** #149  
**Project:** Gerodias PT – Hope, Inc. ERP  
**Role:** Test Engineer  
**Prepared by:** Hazel Espiso  
**Test Date:** December 10, 2026  
**Branch:** `test/S3-TST-03-job-history-tests`

## 1. Objective

To verify that the Job History module correctly handles job history records, salary adjustments, chronological ordering, duplicate effective dates, soft deletion, restoration, role-based access control (RBAC), and audit logging.

## 2. Test Results

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S3-TST-03-01 | Restore a deleted job history entry | The deleted entry is restored successfully and becomes active again. | The entry was restored successfully. | PASS |
| S3-TST-03-02 | Restore an entry with a duplicate effective date | The system prevents restoration and displays an appropriate duplicate-date error. | The system displayed: "A job history entry already exists for this effective date." | PASS |
| S3-TST-03-03 | Verify chronological ordering | Job history entries are displayed with the newest effective date first. | Entries were correctly displayed in descending chronological order. | PASS |
| S3-TST-03-04 | Add a Salary Adjustment entry | The new salary adjustment is saved and displayed while the previous history record remains unchanged. | The new entry was added successfully, and the previous record remained unchanged. | PASS |
| S3-TST-03-05 | Delete a job history entry | The selected entry is soft-deleted and disappears from the active Job Timeline. | The entry was deleted and no longer appeared in the active timeline. | PASS |
| S3-TST-03-06 | Verify deleted entry availability | The deleted entry remains available in the Job History table with a Restore button. | The deleted entry remained available with the Restore button. | PASS |
| S3-TST-03-07 | Restore a deleted entry and verify its details | The restored entry reappears in the Job Timeline with its original details unchanged. | The entry was restored with its original effective date, department, job, and salary. | PASS |
| S3-TST-03-08 | Verify View Job History permission | Regular users without the View Job History right cannot access job history. | The required permission was enforced. | PASS |
| S3-TST-03-09 | Verify Add Job History permission | Regular users without the Add Job History right cannot add job history entries. | The system prevented the unauthorized addition. | PASS |
| S3-TST-03-10 | Verify Edit Job History permission | Regular users without the Edit Job History right cannot modify job history entries. | The system prevented the unauthorized modification. | PASS |
| S3-TST-03-11 | Verify Delete Job History permission | Regular users without the Delete Job History right cannot delete job history entries. | The system prevented the unauthorized deletion. | PASS |
| S3-TST-03-12 | Verify job history audit logging | Add, edit, delete, and restore actions are recorded in the audit log. | The audit log correctly recorded the tested job history actions. | PASS |

## 3. Summary

- Total test scenarios: 12
- Passed: 12
- Failed: 0
- Not Tested: 0

All tested Job History functionalities and permission controls worked as expected.

## 4. Conclusion

The Job History module passed the conducted functional, validation, soft-delete, restoration, RBAC, and audit logging tests.

The system correctly prevents duplicate effective dates, maintains chronological ordering, preserves previous salary history, and allows authorized users to restore deleted records.

The tested permission controls also prevent regular users without the required rights from viewing, adding, editing, or deleting job history entries.

**Overall Result: PASS**