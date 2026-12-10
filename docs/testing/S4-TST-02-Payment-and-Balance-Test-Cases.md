# S4-TST-02: Payment and Balance Test Cases

**Project:** Gerodias PT (Hope, Inc. ERP)  
**Sprint:** Sprint 4  
**Issue:** #178  
**Prepared by:** Hazel Espiso  
**Role:** Test Engineer  
**Status:** Testing completed; all test cases passed

---

## 1. Objective

Verify that the payment module correctly records customer payments, updates outstanding balances, supports multiple partial payments, and prevents overpayments.

The tests also cover payment validation, payment history, and permission restrictions.

## 2. Scope

The following areas were tested:git status

- Payment recording
- Outstanding balance calculation
- Multiple partial payments
- Full payment and zero-balance settlement
- Overpayment prevention
- Invalid payment amount validation
- Payment methods
- Payment history
- Role-based access control
- Payment and balance consistency

## 3. Test Cases and Results

| Test ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S4-TST-02-01 | Open payment form for a sales transaction | Payment form and current balance are displayed correctly. | Payment form and balance displayed correctly. | PASSED |
| S4-TST-02-02 | Record a valid customer payment | Payment is saved successfully and reflected in payment history. | Payment was recorded successfully. | PASSED |
| S4-TST-02-03 | Verify balance after payment | Outstanding balance decreases by the recorded payment amount. | Balance decreased correctly. | PASSED |
| S4-TST-02-04 | Record a partial payment | Partial payment is accepted and the remaining balance is updated. | Partial payment was accepted and balance updated. | PASSED |
| S4-TST-02-05 | Record multiple partial payments | Each payment is recorded and the total paid and outstanding balance are recalculated. | Multiple payments were recorded and balances updated correctly. | PASSED |
| S4-TST-02-06 | Pay the exact remaining balance | Payment is accepted and outstanding balance becomes zero. | Full settlement completed and balance became zero. | PASSED |
| S4-TST-02-07 | Attempt to pay more than the outstanding balance | System rejects the payment and prevents overpayment. | Overpayment was rejected. | PASSED |
| S4-TST-02-08 | Enter zero as the payment amount | System rejects the payment. | Zero payment was rejected. | PASSED |
| S4-TST-02-09 | Enter a negative payment amount | System rejects the payment. | Negative payment was rejected. | PASSED |
| S4-TST-02-10 | Leave the payment amount blank | System prevents submission of an invalid payment. | Blank payment amount was not accepted. | PASSED |
| S4-TST-02-11 | Verify payment history | Recorded payments display the correct OR number, date, method, and amount. | Payment history displayed the recorded payment details. | PASSED |
| S4-TST-02-12 | Verify payment method selection | Supported payment methods are available and accepted. | Payment method selection worked correctly. | PASSED |
| S4-TST-02-13 | Verify unauthorized payment access | Users without the required payment permission cannot record payments. | Payment permission restrictions worked correctly. | PASSED |
| S4-TST-02-14 | Verify payment and balance consistency | Total paid and outstanding balance remain consistent with recorded transactions. | Payment totals and outstanding balances were consistent. | PASSED |

## 4. Calculation Verification

The following calculation rules were verified during testing:

**Outstanding Balance**

`Outstanding Balance = Gross Amount - Total Paid`

**Total Paid**

`Total Paid = Sum of All Recorded Payments`

**Expected balance behavior:**

- A partial payment reduces the outstanding balance.
- Additional partial payments further reduce the balance.
- A payment equal to the remaining balance settles the transaction.
- The outstanding balance must not become negative.
- A payment greater than the outstanding balance must be rejected.

The application calculates the outstanding balance using the sales total and recorded payment total.

## 5. Validation and Security Checks

The following validation and access-control rules were checked:

- Payment amount must be greater than zero.
- Payment amount must have no more than two decimal places.
- Payment amount must not exceed the outstanding balance.
- Payment date must be valid.
- Supported payment methods include CASH, CHECK, GCASH, BANK_TRANSFER, CARD, and OTHER.
- Recording a payment requires the `can_add_payment` permission.
- Viewing payment details requires the appropriate sales detail permission.
- Payment records and balance information must remain consistent.

## 6. Overall Test Summary

| Result | Count |
|---|---:|
| Total Test Cases | 14 |
| Passed | 14 |
| Failed | 0 |
| Blocked | 0 |
| Not Run | 0 |

**Overall Result:** PASS

All 14 test cases passed based on the completed test execution. No failed or blocked test cases were reported.

## 7. Conclusion

The payment and balance module passed the completed test cases. Payment recording, partial payments, full settlement, balance recalculation, and overpayment prevention worked as expected.

The validation rules and payment permission restrictions also worked correctly. No issues were reported during testing.

