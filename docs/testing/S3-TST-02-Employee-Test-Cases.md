# Employee Module Test Cases

**Project:** Gerodias PT (Hope, Inc. ERP)  
**Sprint:** Sprint 3  
**Issue:** #148  
**Role:** Test Engineer  
**Module:** Employee Management  
**Prepared by:** Hazel Espiso  
**Status:** Completed

---

## 1. Objective

To verify that the Employee module works correctly, including employee creation, editing, searching, department filtering, date validation, employee number generation, permissions, and applicable audit log records.

## 2. Test Cases

### A. Employee Creation

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| EMP-001 | Create an employee using valid required information. | Employee is successfully created and appears in the employee list. | PASS |
| EMP-002 | Create an employee without a first name. | The system prevents submission and displays the required-field validation. | PASS |
| EMP-003 | Create an employee without a last name. | The system prevents submission and displays the required-field validation. | PASS |
| EMP-004 | Enter a first name exceeding 15 characters. | The system prevents input beyond the allowed length. | PASS |
| EMP-005 | Enter a last name exceeding 15 characters. | The system prevents input beyond the allowed length. | PASS |
| EMP-006 | Create an employee without selecting a gender. | The system requires a valid gender selection. | PASS |
| EMP-007 | Select an available gender option (M or F). | The selected gender is accepted. | PASS |
| EMP-008 | Create an employee without a hire date. | The system prevents submission because hire date is required. | PASS |
| EMP-009 | Create an employee without selecting an initial department. | The system requires an initial department. | PASS |
| EMP-010 | Create an employee without selecting an initial job. | The system requires an initial job. | PASS |
| EMP-011 | Enter a valid initial salary. | The system accepts the salary and saves the employee record. | PASS |
| EMP-012 | Enter a salary outside the allowed range of 0 to 10,000,000. | The system prevents an invalid salary value. | PASS |
| EMP-013 | Leave the optional birthdate field blank. | The employee can be created without a birthdate. | PASS |

### B. Employee Editing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| EMP-014 | Edit an existing employee's information using valid values. | The employee record is successfully updated. | PASS |
| EMP-015 | Update the employee's first name and last name. | The updated names are saved and displayed correctly. | PASS |
| EMP-016 | Update the employee's gender. | The selected gender is saved correctly. | PASS |
| EMP-017 | Update the employee's hire date with a valid date. | The updated hire date is saved. | PASS |
| EMP-018 | Attempt to save an employee record with missing required information. | The system prevents invalid submission. | PASS |
| EMP-019 | Edit an employee without changing the employee number. | The existing employee number remains unchanged. | PASS |

### C. Employee Search, Filtering, Sorting, and Pagination

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| EMP-020 | Search using an existing employee number. | The matching employee is displayed. | PASS |
| EMP-021 | Search using an employee's name. | Matching employee records are displayed. | PASS |
| EMP-022 | Search using a value with no matching employee. | No matching employee records are displayed. | PASS |
| EMP-023 | Filter employees using a specific department. | Only employees assigned to the selected department are displayed. | PASS |
| EMP-024 | Select All Departments. | Employees from all departments are displayed. | PASS |
| EMP-025 | Filter employees by Active status. | Active employees are displayed. | PASS |
| EMP-026 | Filter employees by Separated status. | Separated employees are displayed. | PASS |
| EMP-027 | Filter employees by All status. | Both active and separated employee records are included. | PASS |
| EMP-028 | Sort the employee list by employee number, name, department, current job, or hire date. | Records are sorted according to the selected column. | PASS |
| EMP-029 | Change the employee list page size. | The list displays the selected number of records per page. | PASS |
| EMP-030 | Navigate between employee list pages. | The correct records are displayed on each page. | PASS |

### D. Date Validation and Separation

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| EMP-031 | Enter a birthdate earlier than the hire date. | The system accepts the date combination. | PASS |
| EMP-032 | Enter a birthdate equal to the hire date. | The system rejects the date combination. | PASS |
| EMP-033 | Enter a birthdate later than the hire date. | The system rejects the date combination. | PASS |
| EMP-034 | Enter a valid separation date when separating an employee. | The employee is marked as separated with the specified date. | PASS |
| EMP-035 | Leave the separation date blank when prompted. | The system uses the current date as the separation date. | PASS |
| EMP-036 | Cancel the separation confirmation prompt. | The separation operation is cancelled and the employee remains unchanged. | PASS |
| EMP-037 | Restore a separated employee. | The employee is restored and the separation date is cleared. | PASS |
| EMP-038 | View a separated employee's record. | The separation date is displayed correctly. | PASS |

### E. Employee Number Formatting

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| EMP-039 | Create a new employee and allow the system to generate an employee number. | The system automatically generates an employee number. | PASS |
| EMP-040 | Check the employee number field during creation. | The employee number is read-only and cannot be manually edited. | PASS |
| EMP-041 | Check the generated employee number against the configured format and length. | The generated value follows the system's employee number format and does not exceed the five-character limit. | PASS |
| EMP-042 | View an existing employee's number in the employee list. | The employee number is displayed correctly. | PASS |
| EMP-043 | Edit an existing employee's information. | The employee number remains associated with the correct employee record. | PASS |

### F. Role-Based Access Control (RBAC)

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| EMP-044 | Access the Employee module using an account with the required view permission. | The employee list is accessible. | PASS |
| EMP-045 | Access the Employee module without the required view permission. | Access is restricted. | PASS |
| EMP-046 | Attempt to create an employee without the required create permission. | The system prevents the unauthorized operation. | PASS |
| EMP-047 | Attempt to edit an employee without the required edit permission. | The system prevents the unauthorized operation. | PASS |
| EMP-048 | Attempt to separate an employee without the required permission. | The system prevents the unauthorized operation. | PASS |
| EMP-049 | Attempt to restore an employee without the required restore permission. | The system prevents the unauthorized operation. | PASS |
| EMP-050 | Verify the Employee module's applicable permissions against the 36-right RBAC matrix. | Employee actions follow the assigned permissions for each role. | PASS |

### G. Audit Log Verification

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| EMP-051 | Create an employee. | The applicable employee creation activity is recorded in the audit log. | PASS |
| EMP-052 | Update an employee's information. | The applicable employee update activity is recorded in the audit log. | PASS |
| EMP-053 | Separate an employee. | The applicable separation activity is recorded according to the audit log rules. | PASS |
| EMP-054 | Restore a separated employee. | The applicable restoration activity is recorded according to the audit log rules. | PASS |
| EMP-055 | Perform an unauthorized employee operation. | The operation is denied and does not result in an unauthorized data modification. | PASS |

---

## 3. Test Summary

| Category | Result |
|---|---|
| Employee Creation | PASS |
| Employee Editing | PASS |
| Search, Filtering, Sorting, and Pagination | PASS |
| Date Validation and Separation | PASS |
| Employee Number Formatting | PASS |
| Role-Based Access Control | PASS |
| Audit Log Verification | PASS |

**Overall Result:** PASS

All employee module test scenarios were confirmed as working correctly during testing. No issues were reported.

## 4. Conclusion

The Employee module passed the conducted tests. Employee creation and editing, search and filtering, date validation, employee number generation, role-based access, and applicable audit log activities worked as expected.

The module is considered ready from the testing perspective.