# S3-TST-05 – Sprint 1–2 Regression Tests

**Issue:** #151  
**Role:** Test Engineer  
**Test Date:** December 10, 2026  
**Test Environment:** Local Development Environment  
**Overall Status:** PASSED

---

## 1. Objective

The objective of this regression testing is to verify that the existing functionalities from Sprint 1 and Sprint 2 continue to work correctly after the implementation of the newer modules and features.

The testing covers authentication, user management, role-based access control, customer management, product management, pricing, and related business workflows.

## 2. Scope of Testing

The following modules and functionalities were included:

### Sprint 1 – Authentication and User Management
- User registration and login
- Logout and session handling
- Password reset and first-login password handling
- Blocked user restrictions
- User management
- Role-based access control and permission checks

### Sprint 2 – Customer, Product, and Pricing
- Customer listing, searching, filtering, sorting, and pagination
- Customer creation, editing, soft deletion, and restoration
- Product listing, searching, filtering, and pagination
- Product creation, editing, and validation
- Product soft deletion and restoration
- Product price history
- Effective-date pricing and current price display

### Related Module Regression Coverage
- Department management
- Job management
- Employee management
- Employee search, filtering, and pagination
- Employee soft deletion and restoration
- Job history management
- Employee profile and job timeline
- Sales listing and permissions
- Sales creation and detail management
- Sidebar navigation and access restrictions

## 3. Automated Regression Test Results

The existing automated smoke test suite was executed using:

```powershell
npm test
```

**Results:**

| Metric | Result |
|---|---:|
| Total Test Cases | 52 |
| Passed | 52 |
| Failed | 0 |
| Success Rate | 100% |

**Status: PASSED**

All 52 automated smoke test scenarios passed successfully.

## 4. Manual Regression Test Results

Manual regression testing was performed on the application. The tested functionalities were confirmed to be working as expected.

| Test Area | Result |
|---|---|
| Authentication and User Management | PASS |
| User Roles and Permissions | PASS |
| Customer Management | PASS |
| Product Management | PASS |
| Product Pricing and Price History | PASS |
| Department Management | PASS |
| Job Management | PASS |
| Employee Management | PASS |
| Job History | PASS |
| Sales Management | PASS |
| Navigation and Access Restrictions | PASS |

**Status: PASSED**

## 5. Regression Testing Summary

The automated and manual regression testing confirmed that the previously implemented functionalities continue to work as expected.

No failed test cases were reported during the testing.

The automated smoke test suite achieved a 100% pass rate, with all 52 test cases passing.

## 6. Conclusion

Sprint 1 and Sprint 2 regression testing was completed successfully. The existing authentication, user management, customer, product, pricing, and related business functionalities remained operational during the regression testing.

**Final Result: PASSED**

**Tested by:** Hazel Espiso  
**Role:** Test Engineer  
**Issue:** #151git status