# Customer Module Test Cases

**Project:** Gerodias PT (Hope, Inc. ERP)  
**Sprint:** Sprint 2 – Day 3  
**Task:** S2-TST-01 – Customer Module Test Cases  
**Role:** Test Engineer  
**Test Status:** Passed

## 1. Test Objective

The purpose of this testing is to verify that the Customer Module works properly, including customer listing, searching, pagination, sorting, input validation, and access permissions. Negative test cases were also performed to check how the system handles unauthorized actions and duplicate customer IDs.

## 2. Test Results

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| TC-CUST-001 | View customer list | Customer records are displayed. | Customer records were displayed correctly. | PASS |
| TC-CUST-002 | Search for a customer | Matching customer records are displayed. | Search worked correctly. | PASS |
| TC-CUST-003 | Use pagination | Records are displayed according to the selected page size. | Pagination worked correctly. | PASS |
| TC-CUST-004 | Sort customer records | Records are sorted based on the selected column. | Sorting worked correctly. | PASS |
| TC-CUST-005 | Validate customer ID (`custno`) | Customer ID follows the required format. | Customer ID validation worked as expected. | PASS |
| TC-CUST-006 | Validate customer name (`custname`) | Customer name is required and follows the allowed length. | Customer name validation worked as expected. | PASS |
| TC-CUST-007 | Validate payment terms (`payterm`) | Only COD, 30D, and 45D are accepted. | Payment term validation worked as expected. | PASS |
| TC-CUST-008 | Unauthorized customer creation | Users without permission cannot create customers. | Unauthorized creation was restricted. | PASS |
| TC-CUST-009 | Unauthorized customer editing | Users without permission cannot edit customers. | Unauthorized editing was restricted. | PASS |
| TC-CUST-010 | Duplicate customer ID | Duplicate customer IDs cannot be saved. | Duplicate customer ID was rejected. | PASS |
| TC-CUST-011 | Role-based access control | Customer actions follow assigned user permissions. | Access restrictions worked as expected. | PASS |
| TC-CUST-012 | Audit logging | Applicable customer actions are recorded in the audit log. | Audit logging was verified during testing. | PASS |

## 3. Observations

- Customer listing, searching, pagination, and sorting worked correctly.
- Input validation worked as expected.
- Only the allowed payment terms were accepted.
- Unauthorized actions were restricted.
- Duplicate customer IDs were rejected.
- Role-based access and applicable audit logging were checked.

## 4. Overall Test Summary

All customer module test cases were executed successfully. The tested functions behaved as expected, and no issues were encountered during testing.

**Overall Result: PASSED**

**Conclusion:** The Customer Module passed the conducted tests and is ready for review and submission.