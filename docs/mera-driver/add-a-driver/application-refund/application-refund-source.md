# Application Refund: original descriptions

The developer's own words, kept unedited. The working spec is [application-refund.md](application-refund.md).

Confirmed — Question 6, Option A: Proceed with the recommendation.

All six guided questions are now complete.
Final decisions — Application Refund (#9)
Area    Confirmed decision
Eligibility    Duplicate payment, accidental double deduction, technical payment failure with money deducted, or authorized cancellation before service activation
Request initiation    Driver, Admin, or Super Admin
Approval/rejection    Admin or Super Admin
Refund method    Razorpay to the original payment method
Processing deadline    Initiate within 5 business days after approval
Notifications    Driver, Admin, Super Admin, and Support (read-only visibility for Support)
Driver visibility    Amount, reason, status, decision, initiation date, Razorpay reference, and processing information

Important boundaries
- A Driver timing out before paying ₹500 is not eligible for a refund.
- Suspension or deactivation alone does not trigger a refund.
- A refund request does not guarantee approval.
- A refund is successful only after Razorpay confirms it.
- The existing KYC Status Tracking feature owns the 30-day timeout and KYC status transition.
- The outdated parent-page wording that promises refund eligibility after timeout must be corrected.
