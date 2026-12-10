# Bug Reports and Fix Verification

**Project:** Gerodias PT (Hope, Inc. ERP)
**Sprint:** Sprint 3
**Issue:** #152
**Role:** Test Engineer
**Prepared by:** Hazel Espiso
**Date:** December 10, 2026
**Status:** Completed

---

## 1. Objective

To maintain a record of Sprint 3 defects, document the verification of reported fixes, and summarize the QA execution results for the HR modules and permission-related features.

## 2. Sprint 3 Defect Tracker

No defects were reported during the completed Sprint 3 testing activities.

| Defect ID | Module | Description | Severity | Status |
|---|---|---|---|---|
| N/A | N/A | No defects reported. | N/A | No defects recorded |

**Total defects reported:** 0
**Open defects:** 0
**Fixed defects pending retest:** 0
**Reopened defects:** 0

## 3. Bug Fix Verification

No specific bug fixes were submitted for verification during this testing period.

| Verification Item | Result |
|---|---|
| Reported fixes available for retesting | None |
| Fixes re-tested | Not applicable |
| Fixes confirmed resolved | Not applicable |
| Fixes requiring further action | None |

No fix was marked as verified because there were no reported defects or submitted fixes to retest.

## 4. Sprint 3 QA Execution Summary

The following Sprint 3 testing activities were completed:

| Issue | Testing Activity | Test Coverage | Result |
|---|---|---|---|
| #147 | Department and Job Test Cases | Department and Job CRUD, validation, restore, RBAC, and applicable audit logs. | PASS |
| #148 | Employee Test Cases | Employee creation, editing, filtering, separation, employee number formatting, RBAC, and audit logs. | PASS |
| #149 | Job History Tests | Job history operations, validation, and duplicate effective-date handling. | PASS |
| #150 | Salary Visibility Permission Tests | Salary and Job History visibility for Superadmin, Admin, and Regular User accounts, including API access restrictions. | PASS |
| #151 | Sprint 1�2 Regression Tests | Automated smoke tests and manual regression coverage. | PASS |

### 4.1 Test Execution Details

- Department and Job testing: 36 test cases passed.
- Employee testing: 55 test cases passed.
- Job History testing: 12 test cases passed.
- Salary Visibility testing: 8 test cases passed.
- Sprint 1�2 automated smoke tests: 52 of 52 passed.
- Manual regression checks were also confirmed as passed during testing.

The test counts above are reported by their respective testing activities and are not presented as unique test cases.

## 5. Testing Requirements and Considerations

The following requirements were considered during Sprint 3 testing:

- Verify that HR module actions follow the applicable permissions in the 36-right RBAC matrix.
- Confirm that unauthorized operations are restricted.
- Verify salary and Job History visibility according to the user's role and assigned permissions.
- Check that applicable employee and HR activities follow the audit log rules.
- Verify validation messages and restrictions for invalid inputs.
- Confirm that completed regression tests do not introduce previously resolved issues.

## 6. QA Sign-off Summary

| QA Item | Result |
|---|---|
| Sprint 3 test documentation completed | PASS |
| Department and Job testing | PASS |
| Employee module testing | PASS |
| Job History testing | PASS |
| Salary Visibility permission testing | PASS |
| Sprint 1�2 regression testing | PASS |
| Defect tracking updated | PASS |
| Bug fix verification | NOT APPLICABLE |
| Unresolved reported defects | 0 |

## 7. Conclusion

The completed Sprint 3 testing activities passed their documented test scenarios. Department, Job, Employee, Job History, and Salary Visibility features worked as expected during the conducted tests.

No defects were reported during the completed testing activities. Therefore, there were no bug fixes requiring retesting or verification.

Based on the recorded QA results, the tested Sprint 3 features passed from the testing perspective.
