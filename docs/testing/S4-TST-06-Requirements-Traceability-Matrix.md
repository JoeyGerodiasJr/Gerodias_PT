# S4-TST-06: Requirements Traceability Matrix

**Project:** Gerodias PT (Hope, Inc. ERP)  
**Sprint:** Sprint 4  
**Issue:** #182  
**Prepared by:** Hazel Espiso  
**Role:** Test Engineer  
**Date:** December 11, 2026  
**Status:** Completed

---

## 1. Objective

This matrix maps the documented Sprint 4 requirements and quality expectations to the test cases executed during Sprint 4.

It provides traceability between the sales, payment, reporting, end-to-end, RBAC, audit-log, and regression requirements and their corresponding test evidence.

## 2. Requirements Traceability

| Requirement ID | Requirement / Expected Behavior | Executed Test Case References | Result |
|---|---|---|---|
| S4-REQ-01 | Users can open and create sales transactions with valid required header information. | S4-TST-01-01 to S4-TST-01-05; S4-TST-04 E2E-008 to E2E-009 | PASS |
| S4-REQ-02 | Sales transactions receive an automatic transaction number. | S4-TST-01-02 | PASS |
| S4-REQ-03 | Valid sales line items can be added and duplicate products are prevented. | S4-TST-01-06; S4-TST-01-16 | PASS |
| S4-REQ-04 | Unit prices are retrieved from price history according to the sales date. | S4-TST-01-07 to S4-TST-01-10; S4-TST-04 E2E-010 | PASS |
| S4-REQ-05 | Invalid quantities and negative prices are rejected. | S4-TST-01-11 to S4-TST-01-15 | PASS |
| S4-REQ-06 | Sales totals, line totals, paid amounts, and remaining balances are consistent. | S4-TST-01-17 to S4-TST-01-18; S4-TST-02-03 to S4-TST-02-06; S4-TST-02-14; S4-TST-04 E2E-012 | PASS |
| S4-REQ-07 | Sales creation, sales-detail creation, and sales-detail viewing follow their applicable permissions. | S4-TST-01-19 to S4-TST-01-21; S4-TST-04 E2E-008; S4-TST-04 E2E-015 | PASS |
| S4-REQ-08 | Applicable sales actions follow the project's audit-log rules. | S4-TST-01-22; S4-TST-04 E2E-016 | PASS |
| S4-REQ-09 | Payments can be recorded and appear in payment history. | S4-TST-02-01 to S4-TST-02-02; S4-TST-02-11; S4-TST-04 E2E-011 | PASS |
| S4-REQ-10 | Partial payments, multiple payments, and full settlement update the outstanding balance correctly. | S4-TST-02-03 to S4-TST-02-06; S4-TST-02-14; S4-TST-04 E2E-012 | PASS |
| S4-REQ-11 | Overpayments and invalid payment amounts are rejected. | S4-TST-02-07 to S4-TST-02-10 | PASS |
| S4-REQ-12 | Supported payment methods are available and payment access follows applicable permissions. | S4-TST-02-12 to S4-TST-02-13 | PASS |
| S4-REQ-13 | Product and employee reports display the expected records and information. | S4-TST-03-01 to S4-TST-03-05 | PASS |
| S4-REQ-14 | Employee job history can be filtered by employee. | S4-TST-03-05 to S4-TST-03-06 | PASS |
| S4-REQ-15 | Top Customers, Top Products, and Top Sales reports return the expected rankings. | S4-TST-03-07 to S4-TST-03-09 | PASS |
| S4-REQ-16 | Top reports support date filtering and valid Top N limits. | S4-TST-03-10 to S4-TST-03-18 | PASS |
| S4-REQ-17 | Report access follows report-specific permissions and authentication requirements. | S4-TST-03-19 to S4-TST-03-26; S4-TST-03-33 to S4-TST-03-34; S4-TST-04 E2E-013 to E2E-015 | PASS |
| S4-REQ-18 | Salary-related information is protected by applicable visibility permissions. | S4-TST-03-27 | PASS |
| S4-REQ-19 | Reports can be printed and saved as readable PDFs with appropriate pagination and layout. | S4-TST-03-28 to S4-TST-03-32 | PASS |
| S4-REQ-20 | Registration, email verification, administrator approval, and authorized login work together. | S4-TST-04 E2E-001 to E2E-004; S4-TST-04 E2E-007 | PASS |
| S4-REQ-21 | Module and granular rights can be assigned and corresponding audit records are created. | S4-TST-04 E2E-005 to E2E-006 | PASS |
| S4-REQ-22 | The registration-to-report workflow works across the integrated modules without manual database edits. | S4-TST-04 E2E-001 to E2E-017 | PASS |
| S4-REQ-23 | Core authentication and session behavior remains functional after Sprint 4 changes. | S4-TST-05 REG-001 to REG-005 | PASS |
| S4-REQ-24 | User management and applicable RBAC restrictions remain functional. | S4-TST-05 REG-006 to REG-011 | PASS |
| S4-REQ-25 | Customer, product, and price-history functions remain functional. | S4-TST-05 REG-012 to REG-020 | PASS |
| S4-REQ-26 | Department, job, and employee functions remain functional. | S4-TST-05 REG-021 to REG-029 | PASS |
| S4-REQ-27 | Sales, payments, payment history, and customer balances remain functional. | S4-TST-05 REG-030 to REG-038 | PASS |
| S4-REQ-28 | Reports and audit-log access remain functional and permission-controlled. | S4-TST-05 REG-039 to REG-045 | PASS |
| S4-REQ-29 | Automated smoke checks pass after the documented Sprint 4 changes. | S4-TST-05 automated smoke suite, 59 checks | PASS |

## 3. Execution Summary

| Test Document / Activity | Test References | Passed | Failed | Blocked |
|---|---|---:|---:|---:|
| S4-TST-01 Sales Transactions | S4-TST-01-01 to S4-TST-01-22 | 22 | 0 | 0 |
| S4-TST-02 Payment and Balance | S4-TST-02-01 to S4-TST-02-14 | 14 | 0 | 0 |
| S4-TST-03 Reports | S4-TST-03-01 to S4-TST-03-34 | 34 | 0 | 0 |
| S4-TST-04 End-to-End | E2E-001 to E2E-017 | 17 | 0 | 0 |
| S4-TST-05 Manual Regression | REG-001 to REG-045 | 45 | 0 | 0 |
| S4-TST-05 Automated Smoke | Existing automated smoke suite | 59 | 0 | 0 |

**Feature-specific and end-to-end test cases:** 87 passed.  
**Manual regression scenarios:** 45 passed.  
**Automated smoke checks:** 59 passed.

The test activities are reported separately. Regression and end-to-end scenarios may overlap with feature-specific coverage and must not be counted as unique requirements.

## 4. RBAC and Audit-Log Traceability Notes

The documented Sprint 4 tests cover applicable sales permissions, payment access restrictions, report-specific permissions, unauthenticated API access, salary visibility restrictions, and audit-log behavior.

The project uses a 36-right RBAC model. This matrix maps the specific permissions and protected operations named in the Sprint 4 test documents. It does not claim that all 36 rights were independently retested in every module during Sprint 4.

Audit-log checks are mapped to the applicable sales actions, rights assignment, and end-to-end audit review cases. Audit behavior is assessed according to the project's audit rules.

## 5. Defect Traceability

Based on the supplied Sprint 4 test reports:
- No failed or blocked cases were reported.
- No defects were encountered in the documented sales and report test activities.
- The payment and balance test activity reported all cases passed.
- All end-to-end scenarios passed.
- Manual regression and automated smoke testing reported zero failures.
- No outstanding Sprint 4 defects or pending fix retests were reported.

## 6. Traceability Conclusion

All requirements represented in this matrix have corresponding executed test references in the documented Sprint 4 testing activities. All mapped test activities reported passing results.

**Overall Traceability Status:** PASS

**Prepared by:** Hazel Espiso  
**Role:** Test Engineer  
**Date:** December 11, 2026

---
