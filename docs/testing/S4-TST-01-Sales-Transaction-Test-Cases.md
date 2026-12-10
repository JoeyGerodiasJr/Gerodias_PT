# S4-TST-01: Sales Transaction and Price-as-of-Date Test Cases

**Project:** Gerodias PT (Hope, Inc. ERP)
**Sprint:** Sprint 4
**Issue:** #177
**Role:** Test Engineer
**Status:** Test cases documented; execution pending

---

## 1. Objective

Verify that users can create sales transactions and line items correctly, that unit prices are automatically retrieved based on the transaction's sales date, and that invalid inputs are rejected.

Testing also considers the applicable 36-right RBAC permissions and audit-log rules.

## 2. Scope

- Sales transaction entry and required header fields
- Line-item creation and quantity validation
- Automatic unit-price filling
- Price history lookup using the sales date
- Invalid quantity, negative price, and missing customer scenarios
- Applicable sales and sales-detail permissions
- Audit-log behavior where applicable

## 3. Test Preconditions

1. The application is running and the tester can access the Sales & Orders page.
2. Test accounts with different sales permissions are available.
3. Active customers and active salespeople are available.
4. Active products with price-history records are available.
5. At least one product has multiple price-history entries with different effective dates.
6. Test data can be inspected to verify the saved transaction and its line items.

## 4. Test Cases

| Test Case ID | Test Scenario | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| S4-TST-01-01 | Open the sales transaction form | Open Sales & Orders and select the option to create a new sale. | The New Sale form opens and displays the transaction fields. | NOT RUN |
| S4-TST-01-02 | Verify automatic transaction number | Open the New Sale form and inspect the transaction number. | A transaction number is automatically assigned. | NOT RUN |
| S4-TST-01-03 | Create a sale with valid header information | Enter a valid sales date, active customer, and active salesperson. Submit the transaction with valid line-item details. | The sale is created successfully with the selected header information. | NOT RUN |
| S4-TST-01-04 | Submit a sale without a customer | Open the New Sale form, leave the customer unselected, and attempt to submit. | The transaction is rejected and the required customer information is indicated. No incomplete sale is saved. | NOT RUN |
| S4-TST-01-05 | Submit a sale without a salesperson | Leave the salesperson unselected and attempt to submit the transaction. | The transaction is rejected because a salesperson is required. | NOT RUN |
| S4-TST-01-06 | Add a valid line item | Select an active product with an available price, enter a valid whole-number quantity, and add the item. | The product is added to the items table with its unit price, quantity, and calculated line total. | NOT RUN |
| S4-TST-01-07 | Verify automatic unit-price filling | Select a product with an existing price-history record for the selected sales date. | The unit price is automatically filled from the applicable price history and is not manually editable in the sales form. | NOT RUN |
| S4-TST-01-08 | Verify price as of the sales date | Use a product with multiple price-history records. Select a sales date after an earlier effective date but before a later effective date. | The system uses the latest price whose effective date is on or before the sales date. A later price is not applied prematurely. | NOT RUN |
| S4-TST-01-09 | Verify price using a later sales date | Use the same product and select a sales date on or after its newer price-history effective date. | The newer applicable price is automatically used. | NOT RUN |
| S4-TST-01-10 | Add a product with no applicable price history | Select a sales date earlier than the product's first available price-history effective date. | The product cannot be added with an unavailable price. The system displays an appropriate validation error. | NOT RUN |
| S4-TST-01-11 | Enter zero quantity | Attempt to add a line item with quantity set to zero. | The system rejects the quantity. No invalid line item is saved. | NOT RUN |
| S4-TST-01-12 | Enter negative quantity | Attempt to add a line item with a negative quantity. | The system rejects the quantity. No invalid line item is saved. | NOT RUN |
| S4-TST-01-13 | Enter decimal quantity | Attempt to add a line item with a decimal quantity. | The system rejects the quantity because only whole numbers greater than zero are accepted. | NOT RUN |
| S4-TST-01-14 | Enter blank quantity | Attempt to add a line item without entering a quantity. | The system prevents the invalid line item from being added. | NOT RUN |
| S4-TST-01-15 | Verify negative price validation | In the product price-history maintenance form, attempt to save a negative unit price. | The negative price is rejected by price validation. The sales form continues to obtain prices from valid price-history records. | NOT RUN |
| S4-TST-01-16 | Add the same product twice | Add a product to a sale, then attempt to add the same product again. | The API rejects the duplicate product with an HTTP 409 conflict response. No second active line item is created. | NOT RUN |
| S4-TST-01-17 | Verify sales total calculations | Add valid line items with different quantities and unit prices. Inspect the sale summary. | Each line total and the overall sale total correctly reflect the unit prices and quantities. | NOT RUN |
| S4-TST-01-18 | Verify remaining balance | Create a sale and inspect the Paid and Remaining Balance values. | The displayed balance is consistent with the sale total and recorded payment amount. | NOT RUN |
| S4-TST-01-19 | Verify permission to create a sale | Sign in using an account without `can_add_sale` and attempt to create a sale. | The user cannot create a sales transaction. The API also enforces the permission. | NOT RUN |
| S4-TST-01-20 | Verify permission to add sale details | Sign in using an account without `can_add_sale_detail` and attempt to add line-item details. | The user cannot add sale details. The API rejects unauthorized requests. | NOT RUN |
| S4-TST-01-21 | Verify permission to view sale details | Sign in using an account without `can_view_sale_details` and attempt to view transaction details. | The user cannot access protected sales-detail information. | NOT RUN |
| S4-TST-01-22 | Verify audit-log behavior | Perform applicable authorized sales actions and inspect the audit log. | Actions that are required to be audited are recorded according to the system's audit-log rules. | NOT RUN |

## 5. Point-in-Time Pricing Test Data

Use a product with at least two price-history entries to verify that the sales date controls the selected unit price.

| Price History Entry | Effective Date | Unit Price |
|---|---|---:|
| Earlier price | 2026-01-01 | 100.00 |
| Later price | 2026-02-01 | 125.00 |

Expected results:

- Sales date of 2026-01-15: unit price should be 100.00.
- Sales date of 2026-02-01: unit price should be 125.00.
- Sales date before 2026-01-01: no applicable price should be available.

Replace these sample values with valid test data from the application before execution.

## 6. Important Validation Notes

- The sales form displays the unit price as read-only and retrieves it from price history.
- Negative-price validation should be tested through the price-history maintenance function, rather than by attempting to manually enter a unit price in the sales form.
- Quantity must be a whole number greater than zero.
- Price selection must use the latest effective price on or before the selected sales date.
- Permission checks must be verified against the applicable rights in the 36-right RBAC matrix.
- Audit-log results must be assessed according to the actions covered by the project's audit rules.

## 7. Test Execution Summary

| Metric | Count |
|---|---:|
| Total Test Cases | 22 |
| Passed | 0 |
| Failed | 0 |
| Blocked | 0 |
| Not Run | 22 |

**Overall Status:** NOT RUN

## 8. Defect Reporting

Any failed test case must be documented with:

- Test Case ID
- Description of the issue
- Preconditions and test data
- Steps to reproduce
- Expected result
- Actual result
- Supporting screenshot or evidence
- Retest result after a fix is provided

No defects or successful retests are claimed in this document until testing is performed.
