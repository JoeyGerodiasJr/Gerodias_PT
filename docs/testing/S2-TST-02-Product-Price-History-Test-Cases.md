Here's the revised version without Test IDs and without listing individual products.

# Product and Price History Test Cases

**Project:** Gerodias PT (Hope, Inc. ERP)\
**Sprint:** Sprint 2 – Day 5\
**Task:** S2-TST-02 – Product and Price History Test Cases\
**Role:** Test Engineer\
**Test Status:** Passed

## 1. Test Objective

The purpose of this testing is to verify that the Product and Price History modules work properly. This includes product creation, viewing, editing, deletion, restoration, unit validation, price history effective-date ordering, and positive price validation. Edge cases involving zero prices, past effective dates, and future effective dates were also included. Role-based access permissions and applicable audit logging were also checked.

## 2. Test Results

| Test Scenario                           | Expected Result                                                          | Actual Result                                            | Status |
| --------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------- | ------ |
| View product list                       | Product records are displayed correctly.                                 | Product records were displayed correctly.                | PASS   |
| Create a product                        | A new product is saved with an automatically generated product code.     | Product creation worked correctly.                       | PASS   |
| Validate product unit                   | Only allowed unit values (`pc`, `ea`, `mtr`, `pkg`, `ltr`) are accepted. | Unit validation worked as expected.                      | PASS   |
| Enter an invalid product unit           | Invalid unit values are rejected.                                        | Invalid unit values were rejected.                       | PASS   |
| Edit product details                    | Updated product information is saved correctly.                          | Product editing worked correctly.                        | PASS   |
| Search for a product                    | Matching product records are displayed.                                  | Product search worked correctly.                         | PASS   |
| Delete a product                        | The product is soft-deleted and removed from the active product list.    | Product deletion worked correctly.                       | PASS   |
| Delete a product with dependent records | Deletion is restricted when active dependent records exist.              | Deletion restrictions worked as expected.                | PASS   |
| Restore a deleted product               | The deleted product becomes available again.                             | Product restoration worked correctly.                    | PASS   |
| Unauthorized product action             | Users without the required permission cannot perform restricted actions. | Unauthorized actions were restricted.                    | PASS   |
| View product price history              | Price records associated with the selected product are displayed.        | Price history was displayed correctly.                   | PASS   |
| Add a positive unit price               | The system accepts and saves a positive unit price.                      | Positive pricing validation worked correctly.            | PASS   |
| Enter a zero unit price                 | The system rejects a zero unit price.                                    | Zero pricing was rejected.                               | PASS   |
| Enter a negative unit price             | The system rejects a negative unit price.                                | Negative pricing was rejected.                           | PASS   |
| Add a past effective date               | Historical price records are handled and displayed in the correct order. | Past effective-date handling worked as expected.         | PASS   |
| Add a future effective date             | Future prices are not applied before their effective dates.              | Future effective-date handling worked as expected.       | PASS   |
| Check effective-date ordering           | Price history records are arranged chronologically.                      | Effective-date ordering worked correctly.                | PASS   |
| Check applicable price by date          | The latest effective price on or before the selected date is used.       | Price lookup worked correctly.                           | PASS   |
| Edit a price history record             | Updated price information is saved correctly.                            | Price editing worked correctly.                          | PASS   |
| Delete a price history record           | Only users with the required permission can delete price records.        | Price deletion restrictions worked as expected.          | PASS   |
| Unauthorized price history action       | Users without the required permission cannot perform restricted actions. | Unauthorized actions were restricted.                    | PASS   |
| Verify product audit logging            | Applicable product changes are recorded in the audit log.                | Product audit logging was verified during testing.       | PASS   |
| Verify price history audit logging      | Applicable price history changes are recorded in the audit log.          | Price history audit logging was verified during testing. | PASS   |

## 3. Observations

- Product listing, creation, editing, deletion, and restoration worked as expected.
- Only the allowed product unit values were accepted.
- Product deletion restrictions were applied when dependent records existed.
- Positive unit prices were accepted, while zero and negative prices were rejected.
- Past and future effective dates were handled correctly.
- Price history records were arranged according to their effective dates.
- The system selected the latest applicable price based on the selected date.
- Unauthorized product and price history actions were restricted based on assigned permissions.
- Applicable audit logging was verified during testing.

## 4. Overall Test Summary

All Product and Price History test cases were executed successfully. The tested functions behaved as expected, including product CRUD operations, unit validation, price history effective-date ordering, positive pricing, and the required edge cases involving zero prices, past dates, and future effective dates.

Role-based access permissions and applicable audit logging rules were also checked. No issues were encountered during testing.

**Overall Result: PASSED**

**Conclusion:** The Product and Price History modules passed the conducted tests and met the documented Sprint 2 testing requirements. The test documentation is ready for review and submission.