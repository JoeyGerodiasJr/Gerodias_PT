# S4-TST-05: Full Regression Test Cases

**Project:** Gerodias PT (Hope, Inc. ERP)  
**Sprint:** Sprint 4  
**Issue:** #181  
**Prepared by:** Hazel Espiso  
**Role:** Test Engineer  
**Status:** Completed; all reported manual regression test cases passed

---

## 1. Objective

Perform full system regression testing across Sprints 1, 2, 3, and 4 to verify that the existing modules continue to work after the latest development changes.

The regression covers authentication, user management, RBAC, master data, HR, sales, payments, balances, reports, and audit logs.

## 2. Test Environment and Scope

- Application: Gerodias PT (Hope, Inc. ERP)
- Manual regression execution: Working device with a functioning application connection
- Automated smoke test execution: Local development environment
- Automated test command: `npm test`
- Automated smoke test result: 59 passed, 0 failed
- Manual regression result: 45 passed, 0 failed

The local development device used for documentation encountered a Supabase connection error because its service-role environment variable was missing. Manual application testing was therefore performed on the working device. This was treated as an environment limitation and not an application defect.

## 3. Authentication

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| REG-001 | Open the login page | Login page loads successfully | Login page loaded | PASS |
| REG-002 | Log in using a valid account | User is redirected to the correct dashboard | Login succeeded | PASS |
| REG-003 | Log out | Session ends and login page appears | Logout succeeded | PASS |
| REG-004 | Log in again using the same valid account | Login succeeds | Login succeeded | PASS |
| REG-005 | Log in using an incorrect password | Login is rejected with an appropriate error | Login was rejected | PASS |

## 4. User Management and RBAC

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| REG-006 | Open user management | Authorized page loads | Page loaded | PASS |
| REG-007 | View the user list | Users are displayed correctly | User list displayed | PASS |
| REG-008 | Create a user, where permitted | User is saved successfully | User creation succeeded | PASS |
| REG-009 | Edit an existing user, where permitted | Changes are saved | User update succeeded | PASS |
| REG-010 | Access user management without permission | Access is denied | Access was denied | PASS |
| REG-011 | Attempt a restricted action without its required permission | Action is blocked | Restricted action was blocked | PASS |

## 5. Master Data

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| REG-012 | Open customer management | Customer list loads | Customer list loaded | PASS |
| REG-013 | Search for a customer | Matching results appear | Search returned matching results | PASS |
| REG-014 | Create a customer | Customer is saved | Customer creation succeeded | PASS |
| REG-015 | Edit customer information | Changes are saved | Customer update succeeded | PASS |
| REG-016 | Open product management | Product list loads | Product list loaded | PASS |
| REG-017 | Create or edit a product | Changes are saved | Product operation succeeded | PASS |
| REG-018 | Open price history | Price records display correctly | Price history displayed | PASS |
| REG-019 | Check product price using an applicable date | Correct effective price appears | Applicable price displayed | PASS |
| REG-020 | Submit invalid customer or product data | Validation prevents invalid submission | Invalid submission was prevented | PASS |

## 6. Human Resources

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| REG-021 | Open department management | Department list loads | Department list loaded | PASS |
| REG-022 | Create or edit a department | Changes are saved | Department operation succeeded | PASS |
| REG-023 | Open job management | Job list loads | Job list loaded | PASS |
| REG-024 | Create or edit a job | Changes are saved | Job operation succeeded | PASS |
| REG-025 | Open employee management | Employee list loads | Employee list loaded | PASS |
| REG-026 | Create an employee | Employee record is saved | Employee creation succeeded | PASS |
| REG-027 | Edit employee information | Changes are saved | Employee update succeeded | PASS |
| REG-028 | View employee job history | Job history displays correctly | Job history displayed | PASS |
| REG-029 | Submit invalid HR data | Validation prevents invalid submission | Invalid submission was prevented | PASS |

## 7. Sales, Payments, and Balances

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| REG-030 | Open sales transactions | Sales list loads | Sales list loaded | PASS |
| REG-031 | Create a sales transaction | Transaction is saved | Transaction creation succeeded | PASS |
| REG-032 | View transaction details | Correct details are displayed | Transaction details displayed | PASS |
| REG-033 | Check unit price based on the sales date | Correct historical price is applied | Applicable historical price displayed | PASS |
| REG-034 | Record a payment | Payment is saved | Payment was saved | PASS |
| REG-035 | View payment history | Payment records display correctly | Payment history displayed | PASS |
| REG-036 | Check customer balance after payment | Balance is updated correctly | Balance was updated | PASS |
| REG-037 | Submit invalid payment data | Validation prevents invalid submission | Invalid submission was prevented | PASS |
| REG-038 | Attempt a restricted sales action without permission | Access is denied | Access was denied | PASS |

## 8. Reports and Audit Logs

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| REG-039 | Open the reports module | Reports page loads | Reports page loaded | PASS |
| REG-040 | Generate a sales report | Report displays correct data | Sales report generated | PASS |
| REG-041 | Generate a customer or balance report | Report displays correct data | Report generated | PASS |
| REG-042 | Apply report filters | Results match selected filters | Filtered results displayed | PASS |
| REG-043 | Open audit logs | Audit records are displayed | Audit records displayed | PASS |
| REG-044 | Perform an action that should be audited | Corresponding audit entry is recorded | Audit entry was recorded | PASS |
| REG-045 | Access audit logs without permission | Access is denied | Access was denied | PASS |

## 9. Automated Smoke Test Results

The existing automated smoke test suite was executed using:

```powershell
npm test
59 passed, 0 failed (100%).

The existing suite checks application syntax, route declarations, static assets, security guards, and source-level conditions across the system.

The repository currently has no separate automated regression test script. The 59 passing automated checks are therefore reported as smoke test results, while the 45 application workflow scenarios are reported separately as manual regression results.

## 10. Regression Summary

| Test Category | Passed | Failed |
|---|---:|---:|
| Authentication | 5 | 0 |
| User Management and RBAC | 6 | 0 |
| Master Data | 9 | 0 |
| Human Resources | 9 | 0 |
| Sales, Payments, and Balances | 9 | 0 |
| Reports and Audit Logs | 7 | 0 |
| **Total Manual Regression** | **45** | **0** |
| Automated Smoke Suite | 59 | 0 |

## 11. Conclusion

All 45 reported manual regression scenarios passed on the working device. The existing automated smoke test suite also passed all 59 checks.

No failures were reported during the regression execution. The results indicate that the tested workflows across authentication, user management, RBAC, master data, HR, sales, payments, balances, reports, and audit logs continued to function as expected.

The automated smoke suite and manual regression results are documented separately because the repository does not currently contain a dedicated automated regression suite.

**Prepared by:** Hazel Espiso  
**Role:** Test Engineer  
**Task:** S4-TST-05 Full Regression Across All Modules
