# S4-TST-03: Report Test Cases

**Project:** Gerodias PT (Hope, Inc. ERP)
**Sprint:** Sprint 4
**Issue:** #179
**Role:** Test Engineer
**Status:** Completed; all test cases passed

---

## 1. Objective

Verify that all seven reports display accurate information, apply their supported filters correctly, and enforce the appropriate permissions under the 36-right RBAC matrix.

Testing also covers report access through the API and the Print / Save as PDF functionality, including pagination, page margins, and readability.

## 2. Scope

- Product Master List
- Active Employees
- All Employees
- Employee Job History
- Top Customers
- Top Products
- Top Sales
- Date range filters for supported reports
- Top N filter validation
- Employee filter for Employee Job History
- Report-specific RBAC permissions
- Unauthorized and unauthenticated API access
- Print and Save as PDF output
- Pagination, page margins, and report readability
- Salary visibility restrictions where applicable

## 3. Test Preconditions

1. The application was running and the tester could access the Reports page.
2. Test accounts with different report permissions were available.
3. The applicable rights in the 36-right RBAC matrix were available for verification.
4. Product records with current prices were available.
5. Active and inactive employee records were available.
6. Employee job history records were available.
7. Customer and sales records were available for the Top Customers, Top Products, and Top Sales reports.
8. Sufficient report records were available for pagination testing.
9. API responses could be inspected to verify unauthorized requests.
10. A browser with Print / Save as PDF functionality was available.

## 4. Test Cases

| Test Case ID | Test Scenario | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| S4-TST-03-01 | Open the Reports page | Sign in using an authorized account and open Reports. | The Reports page opens and displays the reports available to the signed-in user. | PASS |
| S4-TST-03-02 | Verify Product Master List | Open Product Master List and inspect the displayed product records. | The report displays the product code, description, unit, current unit price, and price effective date correctly. | PASS |
| S4-TST-03-03 | Verify Active Employees | Open Active Employees and inspect the displayed employee records. | Only active employees are displayed. | PASS |
| S4-TST-03-04 | Verify All Employees | Open All Employees and inspect the displayed employee records. | The report displays all applicable employee records, including inactive employees. | PASS |
| S4-TST-03-05 | Verify Employee Job History | Open Employee Job History and inspect the job history records. | The report displays the applicable employee job history information. | PASS |
| S4-TST-03-06 | Filter Employee Job History by employee | Select a specific employee from the employee filter. | The report displays only the job history records associated with the selected employee. | PASS |
| S4-TST-03-07 | Verify Top Customers | Open Top Customers and inspect the displayed results. | The report displays customer rankings based on the report's calculated results. | PASS |
| S4-TST-03-08 | Verify Top Products | Open Top Products and inspect the displayed results. | The report displays product rankings based on the report's calculated results. | PASS |
| S4-TST-03-09 | Verify Top Sales | Open Top Sales and inspect the displayed results. | The report displays sales rankings based on the report's calculated results. | PASS |
| S4-TST-03-10 | Verify date range filters | Open each of the three Top reports and enter a valid start date and end date. Generate the reports. | The reports use the selected date range when retrieving their results. | PASS |
| S4-TST-03-11 | Verify date range with no matching records | Select a valid date range with no matching report data. | The report displays an appropriate empty result instead of unrelated records or an application error. | PASS |
| S4-TST-03-12 | Verify Top N default value | Open each Top report and inspect the Top N input. | The default Top N value is 10. | PASS |
| S4-TST-03-13 | Verify Top N minimum value | Enter 1 in the Top N input and generate the report. | The report returns no more than one result. | PASS |
| S4-TST-03-14 | Verify Top N maximum value | Enter 100 in the Top N input and generate the report. | The report accepts the maximum supported value and returns no more than 100 results. | PASS |
| S4-TST-03-15 | Reject Top N value below minimum | Attempt to generate a Top report with Top N set to 0. | The invalid value is rejected. The report does not process an invalid Top N value. | PASS |
| S4-TST-03-16 | Reject Top N value above maximum | Attempt to generate a Top report with Top N set to 101. | The invalid value is rejected. The report does not process an invalid Top N value. | PASS |
| S4-TST-03-17 | Reject decimal Top N value | Attempt to generate a Top report using a decimal Top N value. | The system rejects the value because Top N must be a whole number. | PASS |
| S4-TST-03-18 | Reject invalid Top N input | Attempt to submit a Top report with a nonnumeric or otherwise invalid Top N value through the available input or API. | The system rejects the invalid value and does not generate a report using it. | PASS |
| S4-TST-03-19 | Verify Product Master List permission | Sign in using an account without `can_view_product_master_list`. Attempt to access Product Master List. | The report is unavailable to the user, and the API rejects unauthorized access. | PASS |
| S4-TST-03-20 | Verify Active Employees permission | Sign in using an account without `can_view_active_employees`. Attempt to access Active Employees. | The report is unavailable to the user, and the API rejects unauthorized access. | PASS |
| S4-TST-03-21 | Verify All Employees permission | Sign in using an account without `can_view_all_employees`. Attempt to access All Employees. | The report is unavailable to the user, and the API rejects unauthorized access. | PASS |
| S4-TST-03-22 | Verify Employee Job History permission | Sign in using an account without `can_view_employee_job_history`. Attempt to access Employee Job History. | The report is unavailable to the user, and the API rejects unauthorized access. | PASS |
| S4-TST-03-23 | Verify Top Customers permission | Sign in using an account without `can_view_top_customers`. Attempt to access Top Customers. | The report is unavailable to the user, and the API rejects unauthorized access. | PASS |
| S4-TST-03-24 | Verify Top Products permission | Sign in using an account without `can_view_top_products`. Attempt to access Top Products. | The report is unavailable to the user, and the API rejects unauthorized access. | PASS |
| S4-TST-03-25 | Verify Top Sales permission | Sign in using an account without `can_view_top_sales`. Attempt to access Top Sales. | The report is unavailable to the user, and the API rejects unauthorized access. | PASS |
| S4-TST-03-26 | Verify unauthenticated report access | Sign out and attempt to access a protected report endpoint directly. | The API rejects the request because the user is not authenticated. | PASS |
| S4-TST-03-27 | Verify salary visibility restrictions | Use an account with report access but without the applicable salary visibility permission. Open employee reports containing salary-related information. | Restricted salary information is not exposed to the account. | PASS |
| S4-TST-03-28 | Verify Print functionality | Open each report with available results and select Print / Save as PDF. | The browser print dialog opens and the report content is prepared for printing. | PASS |
| S4-TST-03-29 | Verify Save as PDF output | Use the browser print dialog to save each report as a PDF. | Each PDF is generated successfully and contains the expected report information. | PASS |
| S4-TST-03-30 | Verify report pagination | Generate a report containing enough records to span multiple printed pages. | Records flow across pages correctly without missing or overlapping content. | PASS |
| S4-TST-03-31 | Verify printed page margins | Inspect the print preview and saved PDF for each report. | Page margins are appropriate, and report content is not clipped at the page edges. | PASS |
| S4-TST-03-32 | Verify printed table readability | Inspect the printed output, including column headings and table rows. | Text and table columns remain readable, properly aligned, and distinguishable across pages. | PASS |
| S4-TST-03-33 | Verify report permission enforcement through direct API requests | Attempt direct requests to report endpoints using accounts without their corresponding report permissions. | Each endpoint enforces its own permission instead of relying only on hidden or unavailable report tabs. | PASS |
| S4-TST-03-34 | Verify report access after changing permissions | Change a test account's report permission, sign in again or refresh the session as appropriate, and reopen Reports. | Report availability reflects the account's current permissions. | PASS |

## 5. Report and Permission Reference

| Report | API Endpoint | Required Permission |
|---|---|---|
| Product Master List | `/api/reports/product-master-list` | `can_view_product_master_list` |
| Active Employees | `/api/reports/active-employees` | `can_view_active_employees` |
| All Employees | `/api/reports/all-employees` | `can_view_all_employees` |
| Employee Job History | `/api/reports/employee-job-history` | `can_view_employee_job_history` |
| Top Customers | `/api/reports/top-customers` | `can_view_top_customers` |
| Top Products | `/api/reports/top-products` | `can_view_top_products` |
| Top Sales | `/api/reports/top-sales` | `can_view_top_sales` |

### Filter Reference

| Report | Available Filters |
|---|---|
| Product Master List | None |
| Active Employees | None |
| All Employees | None |
| Employee Job History | Employee |
| Top Customers | Start Date, End Date, Top N |
| Top Products | Start Date, End Date, Top N |
| Top Sales | Start Date, End Date, Top N |

## 6. Important Validation Notes

- The system contains seven reports, each protected by its own report permission.
- The three Top reports support date range and Top N filters.
- Top N accepts whole-number values from 1 to 100, with a default value of 10.
- Employee Job History has an employee filter.
- The other four reports do not use the date range or Top N filters.
- Report access was checked at both the interface and API levels.
- The report endpoints require authentication and enforce their corresponding permissions.
- Salary visibility was checked separately from general report access.
- Print / Save as PDF uses the browser's print functionality. The actual print preview and saved PDF were checked for pagination, margins, and readability.
- Permission results were assessed against the applicable rights in the 36-right RBAC matrix.

## 7. Test Execution Summary

| Metric | Count |
|---|---:|
| Total Test Cases | 34 |
| Passed | 34 |
| Failed | 0 |
| Blocked | 0 |
| Not Run | 0 |

**Overall Status:** PASSED

**Execution Result:** All 34 test cases were executed successfully. No defects were encountered during testing.

## 8. Defect Reporting

No defects were encountered during the execution of the 34 test cases. All tested scenarios produced the expected results.
