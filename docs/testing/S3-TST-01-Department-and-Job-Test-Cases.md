# S3-TST-01: Department and Job Test Cases

**Sprint:** Sprint 3  
**Prepared by:** Hazel Espiso git status
**Role:** Test Engineer  
**Issue:** [#147 - Test cases: department and job](https://github.com/JoeyGerodiasJr/Gerodias_PT/issues/147)  
**Branch:** `test/S3-TST-01-department-job-test-cases`  
**Status:** Completed

---

## 1. Objective

The objective of this document is to verify that the Department and Job modules work correctly and follow the expected system requirements.

The tests cover CRUD operations, field validation, unique constraints, unauthorized access, RBAC permissions, and applicable audit logging.

## 2. Scope of Testing

The following areas are included:

- Department creation, viewing, updating, and deletion.
- Job creation, viewing, updating, and deletion.
- Required field validation.
- Unique department and job codes.
- Maximum field lengths.
- Unauthorized access and API permission checks.
- RBAC permission enforcement.
- Applicable audit log records.

## 3. Test Environment

- Application: Hope, Inc. ERP
- Modules: Department Management and Job Management
- Access Control: Role-Based Access Control (RBAC)
- Permission System: 36 individual permission rights
- Testing Methods: UI Testing and API Testing

## 4. Department Test Cases

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| DEPT-01 | View the Department directory. | Department records are displayed correctly. | Behavior matched the expected result. | PASS |
| DEPT-02 | Create a department using valid department code and name. | Department is successfully created and displayed. | Behavior matched the expected result. | PASS |
| DEPT-03 | Edit an existing department name. | Updated department information is saved correctly. | Behavior matched the expected result. | PASS |
| DEPT-04 | Delete an existing department. | Department status is updated according to the deletion rules. | Behavior matched the expected result. | PASS |
| DEPT-05 | Restore a deleted department, where applicable. | Department is successfully restored. | Behavior matched the expected result. | PASS |
| DEPT-06 | Create a department using an existing department code. | Duplicate department code is rejected. | Behavior matched the expected result. | PASS |
| DEPT-07 | Submit the department form with an empty department code. | Required field validation prevents submission. | Behavior matched the expected result. | PASS |
| DEPT-08 | Submit the department form with an empty department name. | Required field validation prevents submission. | Behavior matched the expected result. | PASS |
| DEPT-09 | Enter a department code longer than 3 characters. | Input exceeding the maximum length is prevented or rejected. | Behavior matched the expected result. | PASS |
| DEPT-10 | Enter a department code containing invalid characters. | Only valid alphanumeric department codes are accepted. | Behavior matched the expected result. | PASS |
| DEPT-11 | Enter a department name longer than 20 characters. | Input exceeding the maximum length is prevented or rejected. | Behavior matched the expected result. | PASS |
| DEPT-12 | Edit an existing department without changing its department code. | Department code remains unchanged while the name is updated. | Behavior matched the expected result. | PASS |

## 5. Job Test Cases

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| JOB-01 | View the Job directory. | Job records are displayed correctly. | Behavior matched the expected result. | PASS |
| JOB-02 | Create a job using valid job code and description. | Job is successfully created and displayed. | Behavior matched the expected result. | PASS |
| JOB-03 | Edit an existing job description. | Updated job information is saved correctly. | Behavior matched the expected result. | PASS |
| JOB-04 | Delete an existing job. | Job status is updated according to the deletion rules. | Behavior matched the expected result. | PASS |
| JOB-05 | Restore a deleted job, where applicable. | Job is successfully restored. | Behavior matched the expected result. | PASS |
| JOB-06 | Create a job using an existing job code. | Duplicate job code is rejected. | Behavior matched the expected result. | PASS |
| JOB-07 | Submit the job form with an empty job code. | Required field validation prevents submission. | Behavior matched the expected result. | PASS |
| JOB-08 | Submit the job form with an empty job description. | Required field validation prevents submission. | Behavior matched the expected result. | PASS |
| JOB-09 | Enter a job code longer than 4 characters. | Input exceeding the maximum length is prevented or rejected. | Behavior matched the expected result. | PASS |
| JOB-10 | Enter a job description longer than 20 characters. | Input exceeding the maximum length is prevented or rejected. | Behavior matched the expected result. | PASS |

## 6. RBAC and Unauthorized Access Test Cases

These tests verify that Department and Job operations follow the permissions assigned to each user.

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| RBAC-01 | Access the Department module using an account with viewing permission. | Department records are accessible. | Behavior matched the expected result. | PASS |
| RBAC-02 | Access the Job module using an account with viewing permission. | Job records are accessible. | Behavior matched the expected result. | PASS |
| RBAC-03 | Attempt to create a department without the required permission. | Unauthorized request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| RBAC-04 | Attempt to edit a department without the required permission. | Unauthorized request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| RBAC-05 | Attempt to delete a department without the required permission. | Unauthorized request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| RBAC-06 | Attempt to create a job without the required permission. | Unauthorized request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| RBAC-07 | Attempt to edit a job without the required permission. | Unauthorized request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| RBAC-08 | Attempt to delete a job without the required permission. | Unauthorized request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |

## 7. Audit Log Verification

The following areas were included in the audit logging verification, where applicable:

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| AUDIT-01 | Create a department. | Applicable creation activity is recorded in the audit log. | Behavior matched the expected result. | PASS |
| AUDIT-02 | Update a department. | Applicable update activity is recorded in the audit log. | Behavior matched the expected result. | PASS |
| AUDIT-03 | Delete a department. | Applicable deletion activity is recorded in the audit log. | Behavior matched the expected result. | PASS |
| AUDIT-04 | Create a job. | Applicable creation activity is recorded in the audit log. | Behavior matched the expected result. | PASS |
| AUDIT-05 | Update a job. | Applicable update activity is recorded in the audit log. | Behavior matched the expected result. | PASS |
| AUDIT-06 | Delete a job. | Applicable deletion activity is recorded in the audit log. | Behavior matched the expected result. | PASS |

## 8. Testing Checklist

| Testing Requirement | Result |
|---|---|
| Department CRUD workflows tested. | PASS |
| Job CRUD workflows tested. | PASS |
| Duplicate department codes rejected. | PASS |
| Duplicate job codes rejected. | PASS |
| Empty required fields validated. | PASS |
| Department code maximum length verified. | PASS |
| Job code maximum length verified. | PASS |
| Department name maximum length verified. | PASS |
| Job description maximum length verified. | PASS |
| Unauthorized Department requests return 403 Forbidden. | PASS |
| Unauthorized Job requests return 403 Forbidden. | PASS |
| RBAC permissions respected. | PASS |
| Applicable audit log behavior verified. | PASS |

## 9. Overall Test Summary

All documented test scenarios were executed successfully.

| Result | Status |
|---|---|
| Passed | All |
| Failed | 0 |
| Not Run | 0 |

**Overall Result: PASS**

All tested Department and Job workflows behaved as expected. Valid records were processed successfully, invalid and duplicate inputs were rejected, and unauthorized actions were restricted.

## 10. Conclusion

All tests passed during verification of the Department and Job modules.

The modules followed the expected CRUD workflows and validation rules. Unauthorized requests were properly restricted, and the applicable RBAC and audit logging requirements were also verified.

The S3-TST-01 testing documentation is completed and ready for review.