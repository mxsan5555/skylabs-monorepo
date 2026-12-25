# Consent and application fee: original descriptions

The developer's own words, kept unedited. The working spec is [consent-and-fee.md](consent-and-fee.md).

Registration fee payment KYC verification complete hone ke baad ek separate step hoga.
- Ye initial registration form ke 3 tabs ka part nahi hoga.
- Ye Preferences ke baad immediately nahi aayega.
- Ye tab start hoga jab Admin KYC verification complete hone ke baad driver ke login credentials create karega.
- Driver ko payment notification milega.

Driver onboarding ke final stage mein a separate Registration Fee Payment step/page.

Online registration flow:
1. Driver submits registration form: Driver clicks Become a Driver and submits all required registration details.
2. Application received: Application details are received by Superadmin, Admin and Support.
3. Support team contacts the driver: Support explains company policies, benefits and other relevant information.
4. KYC assignment: Admin assigns a KYC verifier to validate the driver's documents.
5. KYC verification completed: The verifier validates the submitted documents.
6. Credentials created: Admin creates the driver's login credentials.
7. Payment notification: Driver receives a notification regarding the registration fee.
8. Registration fee payment: Driver completes the registration fee payment.
9. Credentials shared: After successful payment, login credentials are shared with the driver.

Consent checkbox, digital signature and receipt generation are not mentioned in your current process.

Role / Responsibility: Driver: submit registration details and pay registration fee. Support: contact driver and explain company policies and benefits. Admin: assign KYC verifier and create login credentials. KYC Verifier: verify submitted documents. Superadmin: receive registration application details.
- Driver online payment: payment is required, but the exact payment method is not yet specified.
- Staff cash/UPI payment recording: not defined in the current flow.
- Staff manually collecting payment: not defined.

Unspecified rules: successful payment: credentials shared. Failed payment, refund, partial payment, duplicate payment, payment receipt: not defined.

Consent: driver must read the consent text and tick the checkbox on the fee payment page before proceeding with payment. Payment should not be allowed until consent is accepted.

2026-12-11 rework source: the developer's onboarding workflow, kept in the page appendix ("He will pay X money and he will agree for the terms and condition").
