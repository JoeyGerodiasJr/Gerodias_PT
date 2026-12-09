# S2-TST-06: Bug Reports and Fix Verification

**Project:** Gerodias PT (Hope, Inc. ERP)  
**Sprint:** Sprint 2  
**Task:** S2-TST-06 – Bug Reports and Fix Verification  
**Issue:** [#122 – Bug Reports and Fix Verification](https://github.com/JoeyGerodiasJr/Gerodias_PT/issues/122)  
**Role:** Test Engineer  
**Prepared by:** Hazel Espiso  
**Branch:** `test/S2-TST-06-bug-reports-fix-verification`

## 1. Objective

The purpose of this document is to record Sprint 2 defects and their resolutions, verify fixes from completed development tasks, and provide a QA sign-off summary for the Sprint 2 milestone.

Testing focuses on the Customer, Product, Price History, Soft Delete and Restore, and RBAC functionalities.

## 2. Sprint 2 Defect Tracker

No separate Sprint 2 defect issue was identified in the reviewed repository records. The following merged change was included for regression verification.

| Reference | Area | Description | Severity | Verification Status |
|---|---|---|---|---|
| PR #246 | Product Price Display | Current product prices should be viewable without granting users permission to add, edit, or delete prices. | Medium | PASSED |

**Reference:** [PR #246 – Showing Current Prices](https://github.com/JoeyGerodiasJr/Gerodias_PT/pull/246)

### 2.1 PR #246 Verification Details

**Objective:** Verify that viewing current product prices is separate from price management permissions.

**Steps to Reproduce:**
1. Log in using an account with permission to view products but without price Add, Edit, or Delete permissions.
2. Open the Product module.
3. Select a product with an existing price.
4. Check whether its current price is displayed.
5. Check whether Add, Edit, and Delete price actions remain restricted.
6. Attempt restricted actions through the available interface and verify that unauthorized requests are rejected.

**Expected Results:**
- The current product price is visible to users with the appropriate viewing permission.
- Users without price management permissions cannot add, edit, or delete prices.
- The backend enforces the assigned permissions even if a user attempts to bypass the interface.

**Actual Results:**
- Current product prices were successfully displayed to users with viewing permission.
- Add, Edit, and Delete price actions remained restricted for users without the corresponding permissions.
- Unauthorized actions were properly blocked.

**Status:** PASSED

## 3. Previously Resolved Findings

The following findings were documented in the Sprint 2 retrospective follow-up report (`S2-SM-02`). They are included as previously resolved findings, not as newly reported Sprint 2 defects.

| Reference | Area | Previously Identified Finding | Documented Resolution |
|---|---|---|---|
| S2-SM-02 Fix 1 | Authentication | Bcrypt password hash validation did not accept all supported `$2` prefixes. | Updated password hash validation to support `$2a$`, `$2b$`, and `$2y$` prefixes. |
| S2-SM-02 Fix 2 | Password Reset | Password reset implementation was not aligned with the `password_reset_token` database table. | Updated reset token storage and validation using SHA-256 hashing and single-use tracking. |
| S2-SM-02 Fix 3 | RBAC | Backend permission checks were not aligned with the normalized database permission structure. | Updated permission handling to use `user_permission`, `rights`, and `module`, with audit logging. |
| S2-SM-02 Fix 4 | User Management | Admin users could see the Superadmin role option in the role selection interface. | Updated the UI to hide and disable the Superadmin option for non-Superadmin users. |
| S2-SM-02 Fix 5 | Automated Testing | Automated smoke tests were not configured in the project test script. | Added `tests/smoke.test.js` and configured `npm test`. |
| S2-SM-02 Fix 6 | Database Migration | An existing migration file was empty. | Added a superseded-migration comment without deleting the file. |

These findings were documented as resolved in the retrospective report and are included as supporting information for the QA review.

## 4. Regression Verification Summary

The following completed Sprint 2 QA tasks provide supporting regression coverage.

| Reference | Testing Area | Documented Result |
|---|---|---|
| S2-TST-01 | Customer Module | PASSED |
| S2-TST-02 | Product and Price History | PASSED |
| S2-TST-03 | Soft Delete and Restore | PASSED |
| S2-TST-04 | Per-Right Permission Testing | 31/31 PASSED |
| S2-TST-05 | Sprint 1 Regression | 43/43 PASSED |
| S2-TST-06 | Bug Reports and Fix Verification | PASSED |

## 5. Testing Requirements and Considerations

The following requirements were considered during verification:

- Follow the established 36-right RBAC permission structure.
- Users must only perform actions allowed by their assigned permissions.
- Viewing product prices must remain separate from Add, Edit, and Delete price permissions.
- Soft-deleted records must follow the `is_deleted` rules.
- Delete and restore operations must follow the applicable audit logging requirements.
- Unauthorized API requests must be rejected even when users attempt to bypass UI restrictions.
- Applicable system changes must be recorded in `audit_log`.

## 6. QA Sign-Off Summary

### 6.1 Completed QA Activities

| QA Activity | Result |
|---|---|
| Customer module testing | PASSED |
| Product and price history testing | PASSED |
| Soft delete and restore testing | PASSED |
| Per-right permission testing | PASSED |
| Sprint 1 regression testing | PASSED |
| PR #246 current-price display verification | PASSED |

### 6.2 Final Verification

PR #246 was successfully tested.

- Current product prices were visible with the appropriate viewing permission.
- Price management actions remained restricted based on assigned permissions.
- Unauthorized actions were properly blocked.

**Result: PASSED**

### 6.3 Overall QA Status

**Overall Status: PASSED**

All documented Sprint 2 QA activities passed, including customer module testing, product and price history testing, soft delete and restore testing, per-right permission testing, Sprint 1 regression testing, and PR #246 verification.

The tested functionalities behaved as expected, and no failing test results were reported during the verification activities.

## 7. Conclusion

The Sprint 2 QA activities documented in this report passed their verification.

The customer, product, price history, soft delete and restore, and permission functionalities behaved as expected during testing. The current-price display fix in PR #246 was also successfully verified.

Based on the completed testing activities, the Sprint 2 QA results are marked as **PASSED**.

---

**Prepared by:** Hazel Espiso  
**Role:** Test Engineer  
**Task:** S2-TST-06 – Bug Reports and Fix Verification  
**Final QA Status:** PASSED