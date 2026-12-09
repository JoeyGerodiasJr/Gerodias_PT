# S2-TST-04: Per-Right Permission Test Cases

**Sprint:** Sprint 2  
**Role:** Test Engineer  
**Issue:** [#120 - Per-right permission tests for customer and product](https://github.com/JoeyGerodiasJr/Gerodias_PT/issues/120)  
**Branch:** `test/S2-TST-04-permission-tests`  
**Status:** Completed

---

## 1. Objective

The objective of this document is to verify that the Customer, Product, and Price History modules properly enforce their assigned permissions.

The tests cover individual Add, Edit, and Delete rights, combinations of permissions, user role configurations, UI restrictions, and direct API requests.

The tests also verify that users cannot perform actions when the required permission is not assigned to their account.

## 2. Scope of Testing

The following permissions are included:

### Customer Permissions

| Permission | Description |
|---|---|
| `can_add_customer` | Allows the user to add customers. |
| `can_edit_customer` | Allows the user to edit customer information. |
| `can_delete_customer` | Allows the user to delete customers. |

### Product Permissions

| Permission | Description |
|---|---|
| `can_add_product` | Allows the user to add products. |
| `can_edit_product` | Allows the user to edit product information. |
| `can_delete_product` | Allows the user to delete products. |

### Price History Permissions

| Permission | Description |
|---|---|
| `can_add_price` | Allows the user to add product prices. |
| `can_edit_price` | Allows the user to edit product prices. |
| `can_delete_price` | Allows the user to delete product prices. |

## 3. Test Environment

- Application: Hope, Inc. ERP
- Module: Customer Management
- Module: Product Management
- Module: Price History
- Access Control: Role-Based Access Control (RBAC)
- Permission System: 36 individual permission rights
- Testing Methods: UI Testing and API Testing

## 4. Individual Permission Test Cases

Each permission was tested individually to verify that users with the required permission could perform the assigned action and users without it were restricted.

### 4.1 Customer Permissions

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| CUS-PER-01 | Verify that a user with `can_add_customer` can add a customer through the UI. | Add Customer action is available and the customer can be created. | Behavior matched the expected result. | PASS |
| CUS-PER-02 | Verify that a user without `can_add_customer` cannot add a customer through a direct API request. | Request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| CUS-PER-03 | Verify that a user with `can_edit_customer` can edit customer information through the UI. | Edit action is available and customer information can be updated. | Behavior matched the expected result. | PASS |
| CUS-PER-04 | Verify that a user without `can_edit_customer` cannot edit customer information through a direct API request. | Request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| CUS-PER-05 | Verify that a user with `can_delete_customer` can delete a customer through the UI. | Delete action is available and the customer can be deleted. | Behavior matched the expected result. | PASS |
| CUS-PER-06 | Verify that a user without `can_delete_customer` cannot delete a customer through a direct API request. | Request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |

### 4.2 Product Permissions

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| PROD-PER-01 | Verify that a user with `can_add_product` can add a product through the UI. | Add Product action is available and the product can be created. | Behavior matched the expected result. | PASS |
| PROD-PER-02 | Verify that a user without `can_add_product` cannot add a product through a direct API request. | Request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| PROD-PER-03 | Verify that a user with `can_edit_product` can edit product information through the UI. | Edit action is available and product information can be updated. | Behavior matched the expected result. | PASS |
| PROD-PER-04 | Verify that a user without `can_edit_product` cannot edit product information through a direct API request. | Request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| PROD-PER-05 | Verify that a user with `can_delete_product` can delete a product through the UI. | Delete action is available and the product can be deleted. | Behavior matched the expected result. | PASS |
| PROD-PER-06 | Verify that a user without `can_delete_product` cannot delete a product through a direct API request. | Request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |

### 4.3 Price History Permissions

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| PRICE-PER-01 | Verify that a user with `can_add_price` can add a product price through the UI. | Add Price action is available and the price can be added. | Behavior matched the expected result. | PASS |
| PRICE-PER-02 | Verify that a user without `can_add_price` cannot add a product price through a direct API request. | Request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| PRICE-PER-03 | Verify that a user with `can_edit_price` can edit an existing product price through the UI. | Edit Price action is available and the price can be updated. | Behavior matched the expected result. | PASS |
| PRICE-PER-04 | Verify that a user without `can_edit_price` cannot edit a product price through a direct API request. | Request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |
| PRICE-PER-05 | Verify that a user with `can_delete_price` can delete a product price through the UI. | Delete Price action is available and the price can be deleted. | Behavior matched the expected result. | PASS |
| PRICE-PER-06 | Verify that a user without `can_delete_price` cannot delete a product price through a direct API request. | Request is rejected with 403 Forbidden. | Behavior matched the expected result. | PASS |

## 5. Permission Combination Test Cases

These test cases verify that permissions are independent. Having one action permission should not automatically grant access to other actions.

| Test ID | Permission Assigned | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| COMB-01 | `can_add_customer` | Verify that the user can add a customer but cannot edit or delete customers. | Add is allowed. Edit and Delete are restricted. | Behavior matched the expected result. | PASS |
| COMB-02 | `can_edit_customer` | Verify that the user can edit a customer but cannot add or delete customers. | Edit is allowed. Add and Delete are restricted. | Behavior matched the expected result. | PASS |
| COMB-03 | `can_delete_customer` | Verify that the user can delete a customer but cannot add or edit customers. | Delete is allowed. Add and Edit are restricted. | Behavior matched the expected result. | PASS |
| COMB-04 | `can_add_product` | Verify that the user can add a product but cannot edit or delete products. | Add is allowed. Edit and Delete are restricted. | Behavior matched the expected result. | PASS |
| COMB-05 | `can_edit_product` | Verify that the user can edit a product but cannot add or delete products. | Edit is allowed. Add and Delete are restricted. | Behavior matched the expected result. | PASS |
| COMB-06 | `can_delete_product` | Verify that the user can delete a product but cannot add or edit products. | Delete is allowed. Add and Edit are restricted. | Behavior matched the expected result. | PASS |
| COMB-07 | `can_add_price` | Verify that the user can add a product price but cannot edit or delete prices. | Add Price is allowed. Edit Price and Delete Price are restricted. | Behavior matched the expected result. | PASS |
| COMB-08 | `can_edit_price` | Verify that the user can edit a product price but cannot add or delete prices. | Edit Price is allowed. Add Price and Delete Price are restricted. | Behavior matched the expected result. | PASS |
| COMB-09 | `can_delete_price` | Verify that the user can delete a product price but cannot add or edit prices. | Delete Price is allowed. Add Price and Edit Price are restricted. | Behavior matched the expected result. | PASS |

## 6. User Role and Permission Profile Test Cases

These test cases verify that the application follows the permissions assigned to different user accounts.

| Test ID | User Profile | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| ROLE-PER-01 | Superadmin | Verify that the Superadmin account can perform actions allowed by its assigned permissions. | Available actions follow the Superadmin account's configured permissions. | Behavior matched the expected result. | PASS |
| ROLE-PER-02 | Admin | Verify that the Admin account can perform actions allowed by its assigned permissions. | Available actions follow the Admin account's configured permissions. | Behavior matched the expected result. | PASS |
| ROLE-PER-03 | Standard User without action rights | Verify that a standard user without the relevant action permissions cannot perform restricted actions. | Restricted actions are hidden or disabled, and unauthorized API requests are rejected. | Behavior matched the expected result. | PASS |
| ROLE-PER-04 | Standard User with selected rights | Verify that a standard user can perform only the actions included in their assigned permissions. | Only assigned actions are available. Other actions remain restricted. | Behavior matched the expected result. | PASS |

## 7. Testing Checklist

| Testing Requirement | Result |
|---|---|
| Customer Add, Edit, and Delete permissions tested. | PASS |
| Product Add, Edit, and Delete permissions tested. | PASS |
| Price Add, Edit, and Delete permissions tested. | PASS |
| Individual permissions tested independently. | PASS |
| Permission combinations tested. | PASS |
| UI elements follow assigned permissions. | PASS |
| Unauthorized direct API requests are restricted. | PASS |
| Different user permission profiles tested. | PASS |
| RBAC behavior follows the 36-right permission structure. | PASS |

## 8. Overall Test Summary

All 31 test cases were executed successfully.

| Result | Count |
|---|---:|
| Total Test Cases | 31 |
| Passed | 31 |
| Failed | 0 |
| Not Run | 0 |

**Overall Result: PASS**

All tested customer, product, and price history permissions behaved as expected. Authorized users could perform their assigned actions, while unauthorized actions were restricted through the interface and direct API requests.

## 9. Conclusion

All test cases passed. The results confirm that the tested Customer, Product, and Price History permissions follow the expected RBAC behavior.

The application properly restricts users from performing actions that are not included in their assigned permissions. The UI and API permission checks also worked as expected during testing.

The S2-TST-04 testing documentation is completed and ready for review.