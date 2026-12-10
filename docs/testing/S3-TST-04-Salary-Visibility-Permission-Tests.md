# S3-TST-04 – Salary Visibility and HR Per-Right Permission Tests

**Issue:** #150  
**Project:** Gerodias PT – Hope, Inc. ERP  
**Role:** Test Engineer  
**Prepared by:** Hazel Espiso  
**Test Date:** December 10, 2026  
**Branch:** `test/S3-TST-04-salary-visibility-permissions`

---

## 1. Objective

To verify that salary information and Job History are displayed only to users with the appropriate access rights. This testing also checks whether unauthorized users can retrieve salary information through API responses.

## 2. Test Environment

- Application: Gerodias PT – Hope, Inc. ERP
- Environment: Local development environment
- Browser: Google Chrome
- Testing Tools: Browser Developer Tools
- User Roles: Superadmin, Admin, and Regular User

## 3. Test Results

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S3-TST-04-01 | Superadmin salary visibility | Salary information is visible. | Salary information was visible. | PASS |
| S3-TST-04-02 | Superadmin Job History visibility | Job History is accessible. | Job History was visible. | PASS |
| S3-TST-04-03 | Admin salary visibility | Salary information is visible by default. | Salary information was visible. | PASS |
| S3-TST-04-04 | Admin Job History visibility | Job History is accessible by default. | Job History was visible. | PASS |
| S3-TST-04-05 | Regular User without View Salary permission | Salary information is hidden. | Salary information was hidden. | PASS |
| S3-TST-04-06 | Regular User API salary data protection | Salary field is excluded from the `/api/employees` response. | No salary field was found in the response. | PASS |
| S3-TST-04-07 | Regular User without View Job History permission | Job History section is hidden. | Job History section was hidden. | PASS |
| S3-TST-04-08 | Direct Job History API access without permission | API rejects unauthorized access with HTTP 403. | Direct API request returned the expected HTTP 403 Forbidden response. | PASS |

## 4. Detailed Test Observations

### 4.1 Salary Visibility

- Superadmin can view employee salary information by default.
- Admin can view employee salary information by default.
- Regular User without View Salary permission cannot see salary information.

### 4.2 API Salary Data Protection

- The `/api/employees` response was inspected using the browser Network tab.
- The Regular User response did not contain a salary field.
- No salary data leakage was observed in the inspected response.

### 4.3 Job History Visibility

- Superadmin can access Job History.
- Admin can access Job History.
- Regular User without View Job History permission cannot see the Job History section.

### 4.4 Direct API Access Protection

- A direct request to the Job History API was performed using a Regular User account.
- The API returned HTTP 403 Forbidden.
- Unauthorized users cannot access Job History through the tested API endpoint.

## 5. Overall Test Summary

| Result | Count |
|---|---:|
| Passed | 8 |
| Failed | 0 |
| Not Run | 0 |
| Total | 8 |

## 6. Conclusion

All eight test cases passed.

The tests confirmed that Superadmin and Admin can view salary information and Job History by default, while Regular Users without the required permissions cannot access these features.

The `/api/employees` response did not expose salary information to the unauthorized Regular User. Direct access to the Job History API was also rejected with HTTP 403 Forbidden.

The tested salary visibility and HR permission controls behaved as expected.

