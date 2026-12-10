# S4-TST-04: End-to-End Integration Test Cases

**Prepared by:** Hazel Espiso  
**Role:** Test Engineer  
**Project:** Gerodias PT (Hope, Inc. ERP)  
**Sprint:** Sprint 4  
**Issue:** #180  
**Status:** Completed; all executed test cases passed

---

## 1. Objective

Verify the complete user and transaction lifecycle across the system, from account registration and approval through sales, payment processing, and report generation.

The workflow must respect the 36-right RBAC permission structure and applicable audit logging requirements.

## 2. Test Environment

- Application: Gerodias PT (Hope, Inc. ERP)
- Database: Supabase
- Test type: End-to-end integration testing
- Test execution: Application workflow
- Database modification: No manual database edits reported

## 3. End-to-End Test Cases

| ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| E2E-001 | Register a new user with valid information | Registration is accepted and email verification is required. | Passed | PASS |
| E2E-002 | Verify the registered email using the valid OTP | Email is verified and the account is created with pending status. | Passed | PASS |
| E2E-003 | Attempt login before administrator approval | Pending account cannot access the system. | Passed | PASS |
| E2E-004 | Approve the verified pending account using an authorized administrator | Account status changes to active. | Passed | PASS |
| E2E-005 | Assign the appropriate module and granular permissions | Assigned rights are saved for the selected user. | Passed | PASS |
| E2E-006 | Verify audit logging after rights assignment | The rights update is recorded in audit_log. | Passed | PASS |
| E2E-007 | Log in using the approved account | Valid credentials allow access according to assigned rights. | Passed | PASS |
| E2E-008 | Access authorized sales functions | User can access sales functions allowed by assigned permissions. | Passed | PASS |
| E2E-009 | Create a sales transaction with valid details | Sales transaction is successfully recorded. | Passed | PASS |
| E2E-010 | Verify the applicable product price for the sales date | Transaction uses the applicable historical price. | Passed | PASS |
| E2E-011 | Process a valid payment for the sales transaction | Payment is recorded and the outstanding balance is updated. | Passed | PASS |
| E2E-012 | Verify payment and transaction balance consistency | Payment totals and remaining balance are consistent. | Passed | PASS |
| E2E-013 | Open the available reports using authorized rights | Authorized reports can be accessed and generated. | Passed | PASS |
| E2E-014 | Verify report access using assigned permissions | Report access follows the user's assigned rights. | Passed | PASS |
| E2E-015 | Verify unauthorized access to restricted functions | Restricted actions are denied. | Passed | PASS |
| E2E-016 | Review applicable audit records | Relevant changes have corresponding audit records. | Passed | PASS |
| E2E-017 | Complete the full registration-to-report workflow | All workflow stages work together without manual database edits. | Passed | PASS |

## 4. RBAC Validation

The end-to-end workflow was reviewed against the system's 36-right permission structure.

Validation coverage:
- Registration and account approval permissions
- User rights assignment restrictions
- Sales access permissions
- Payment permissions
- Report access permissions
- Restricted actions for unauthorized users

**Result:** PASS

## 5. Audit Log Validation

The rights-assignment workflow was checked for audit logging.

Expected audit information:
- Table name
- Action performed
- Record key
- Previous values
- Updated values
- User responsible for the change

**Result:** PASS

## 6. Execution Summary

| Result | Count |
|---|---:|
| Passed | 17 |
| Failed | 0 |
| Blocked | 0 |
| Not Run | 0 |
| **Total** | **17** |

## 7. Overall Result

**PASS**

The Test Engineer confirmed that the end-to-end workflow was executed, reviewed, and passed.

The complete workflow covered registration, email verification, administrator approval, rights assignment, login, sales entry, payment processing, and report generation.

No manual database edits were reported.

## 8. Supporting Evidence

Execution summary:

`docs/testing/evidence/S4-TST-04-Execution-Log.txt`

The execution summary records the Test Engineer's confirmation. It is not a raw application execution log or screen recording.

A separate workflow video or application-generated execution log is still required if the team enforces that evidence acceptance criterion.
