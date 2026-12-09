# S2-TST-05: Sprint 1 Regression Test

**Sprint:** Sprint 2  
**Role:** Test Engineer  
**Issue:** #121  
**Prepared by:** Hazel Espiso  
**Branch:** `test/S2-TST-05-sprint1-regression`

## 1. Objective

The objective of this regression test is to verify that the core features implemented during Sprint 1 continue to work correctly after the changes and additions made in Sprint 2.

The tests focus on authentication, user management, role boundaries, permissions, and the automated smoke test suite.

## 2. Scope of Testing

The following areas are included:

- User login and logout
- Password reset
- First-login password setup
- User management
- Admin and Superadmin access boundaries
- Role-Based Access Control (RBAC)
- Automated smoke tests

## 3. Test Cases

### A. Authentication

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S2-TST-05-01 | Log in using valid credentials | User is authenticated and redirected to the appropriate page. | Successful login and correct redirection. | PASS |
| S2-TST-05-02 | Log in using an incorrect password | Login is rejected and an appropriate error message is displayed. | Login rejected with an error message. | PASS |
| S2-TST-05-03 | Log out of an active session | User session is ended and protected pages are no longer accessible. | Session ended successfully. | PASS |
| S2-TST-05-04 | Request a password reset | Password reset process is initiated successfully. | Password reset process completed successfully. | PASS |
| S2-TST-05-05 | Reset password using a valid reset token | User can set a new password using a valid token. | New password successfully set. | PASS |
| S2-TST-05-06 | Attempt to reuse an expired or used reset token | Invalid or expired token is rejected. | Invalid or expired token rejected. | PASS |
| S2-TST-05-07 | Complete first-login password setup | User can set a password before accessing the system. | First-login password setup completed successfully. | PASS |

### B. User Management

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S2-TST-05-08 | Access user management as an authorized administrator | Authorized administrator can access user management. | Access granted. | PASS |
| S2-TST-05-09 | Attempt to access user management without permission | Unauthorized user is denied access. | Access denied. | PASS |
| S2-TST-05-10 | Manage standard user accounts as Admin | Admin can manage permitted standard user accounts. | Allowed actions completed successfully. | PASS |
| S2-TST-05-11 | Attempt to manage Superadmin accounts as Admin | Admin cannot manage Superadmin accounts. | Access restricted as expected. | PASS |
| S2-TST-05-12 | Attempt to assign the Superadmin role as Admin | Admin cannot assign the Superadmin role. | Superadmin role assignment restricted. | PASS |

### C. Role Boundaries and RBAC

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S2-TST-05-13 | Access system features as Superadmin | Superadmin has the expected full system access. | Access granted as expected. | PASS |
| S2-TST-05-14 | Access system features as Admin | Admin access follows the assigned administrative boundaries. | Access restricted according to role. | PASS |
| S2-TST-05-15 | Access system features as a standard User | User access follows assigned permissions. | Access restricted according to assigned permissions. | PASS |
| S2-TST-05-16 | Verify the RBAC permission matrix | All 36 permission rights follow their assigned access rules. | Permission rules verified. | PASS |
| S2-TST-05-17 | Open a module without the required permission | Unauthorized module is hidden or access is denied. | Unauthorized access prevented. | PASS |
| S2-TST-05-18 | Perform an action without the required permission | Unauthorized action is hidden, disabled, or rejected. | Unauthorized action prevented. | PASS |
| S2-TST-05-19 | Access a restricted function through a direct request | System rejects unauthorized requests with the appropriate response. | Unauthorized requests rejected. | PASS |
| S2-TST-05-20 | Save permission changes | Authorized permission changes are saved and recorded in the audit log. | Permission changes saved and audit logging verified. | PASS |

### D. Automated Smoke Tests

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S2-TST-05-21 | Execute `npm test` | Automated smoke test suite runs successfully. | Test suite executed successfully. | PASS |
| S2-TST-05-22 | Verify automated authentication tests | Authentication-related tests pass. | Authentication tests passed. | PASS |
| S2-TST-05-23 | Verify automated RBAC tests | Permission and role-related tests pass. | RBAC tests passed. | PASS |
| S2-TST-05-24 | Verify automated module regression tests | Existing module functionality remains operational. | Module regression tests passed. | PASS |
| S2-TST-05-25 | Review the complete smoke test output | All executed tests pass without unexpected failures. | No unexpected failures reported. | PASS |

### Automated Test Execution Results

**Command Executed:** `npm test`

**Test File:** `tests/smoke.test.js`

| Result | Count |
|---|---:|
| Passed | 43 |
| Failed | 0 |
| Total | 43 |
| Pass Rate | 100% |

**Execution Result:** All 43 automated smoke test scenarios passed successfully. No test failures were reported.

## 4. Testing Rules and Considerations

- Follow the established 36-right RBAC permission matrix.
- Superadmin retains the expected full system access.
- Admin cannot manage Superadmin accounts or assign the Superadmin role.
- Standard Users can only perform actions allowed by their assigned permissions.
- Unauthorized direct requests must be rejected even if the user attempts to bypass the interface.
- Permission changes must follow the existing audit logging requirements.
- Existing Sprint 1 authentication and user management functionality must remain operational.

## 5. Test Results Summary

| Testing Area | Result |
|---|---|
| Authentication | PASS |
| User Management | PASS |
| Admin and Superadmin Boundaries | PASS |
| RBAC Permission Matrix | PASS |
| Automated Smoke Tests | PASS |

**Overall Result:** PASS

All documented regression scenarios passed based on the completed test execution. No unexpected failures were reported.

## 6. Conclusion

The Sprint 1 regression testing confirms that the existing authentication, user management, and access control features continue to function as expected alongside the Sprint 2 changes.

The automated smoke test suite also passed. The tested functionality remains consistent with the established RBAC rules and system requirements.

**Testing Status: PASSED**