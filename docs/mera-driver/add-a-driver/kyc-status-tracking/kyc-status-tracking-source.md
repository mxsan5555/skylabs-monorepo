# Submit, intake and KYC status tracking: original descriptions

The developer's own words, kept unedited. The working spec is [kyc-status-tracking.md](kyc-status-tracking.md).

Feature scope: This feature covers both application submission and KYC status tracking, not just the Submit button. The Driver can submit the application using POST /drivers/:driverId/submit once all required registration tabs are complete. Registration fee payment is not required before submission. The feature tracks the complete KYC status lifecycle: pending, under_review, changes_requested, approved, and unapproved. The Driver can view the KYC status of their own application through the Driver Dashboard. Admin and Super Admin can view relevant applications and their KYC statuses. Support can view relevant applications and update permitted application details. KYC Validator can view assigned applications and their KYC statuses. Data Entry Operator and Sales & Marketing access is controlled by the permissions defined on the parent Add a Driver page. Customer and Contributor have no access unless separately authorized.

Process after driver submission:
1. The Driver submits the application after completing all required tabs.
2. The backend validates the required information and changes the KYC status to under_review.
3. The application is locked for Driver editing while it is under review.
4. A submission notification is sent to the Driver and KYC Validator.
5. Support contacts the Driver, explains company policies and benefits, and clarifies any required information. Support can update permitted application details when necessary. All changes are audit logged.
6. Admin assigns a KYC Validator to the application.
7. The assigned KYC Validator reviews the submitted documents on the separate KYC Review page.
8. The KYC Validator can approve the application, reject it, or request changes.
9. The corresponding KYC status and status history are updated, and notifications are sent to the defined roles.
10. After KYC approval, Admin creates the Driver's login credentials. The Driver is then notified to pay the registration fee. Credentials are shared only after successful payment.

Status information visible to Driver and staff: the Driver Dashboard should display the current KYC status, application submission date, last status update date, status timeline/history, reason and instructions when changes are requested, rejection reason and next steps when the application is marked unapproved, and a resubmission option when permitted. Staff dashboards should display the current KYC status, application submission and last update dates, status history/timeline, assigned KYC Validator, changes requested and their resolution status, and the rejection reason and review information, according to role permissions. Internal review notes and confidential information should not automatically be exposed to the Driver. The Driver should see only the relevant reason and actionable instructions.

Changes requested: the KYC Validator identifies the sections or documents that need correction and records the reason/instructions. The KYC status changes to changes_requested. Only the flagged sections become editable for the Driver, subject to the existing role and stage permissions. The Driver updates the requested information or uploads corrected documents. After resubmission, the KYC status changes to under_review. The assigned KYC Validator is notified and reviews the updated information.

Unapproved / rejected: the KYC Validator records the rejection reason. The KYC status changes to unapproved. The Driver receives a notification with the permitted rejection reason and next steps. The Driver is allowed to correct the application and resubmit. After successful resubmission, the KYC status changes back to under_review, and the assigned KYC Validator is notified.

Additional automated rules: if no valid documents are received within 30 days, the system automatically changes the KYC status to unapproved, records a system-generated reason, and creates a status-history entry. When a new document is uploaded, the assigned KYC Validator is notified and the application returns to under_review. On the document expiry date, KYC status returns to pending, as defined in the parent Add a Driver page. All KYC and account status changes are recorded in driver_status_history.

Important scope boundary: KYC review, approval and rejection actions remain on the separate KYC Review page. This feature manages submission, status tracking, notifications, history and resubmission workflows. Registration fee payment, credential creation and account activation remain separate processes.

Submission and resubmission permissions: the submit endpoint is available to the Driver (submit and resubmit own application), the Data Entry Operator (on behalf of the Driver) and Admin / Super Admin (if permitted by the existing Create permissions). Sales & Marketing, Support and KYC Validator cannot submit or resubmit. Only KYC Validator, Admin and Super Admin can request changes. Support can edit contact details only, and only on the Driver Profile View page. Admin needs permission to assign a KYC Validator. Notifications: initial submission goes to the Driver and KYC Validator; changes_requested, unapproved and the automatic 30-day change go to Admin, Super Admin and KYC Validator; resubmission goes to Admin, Super Admin, DEO and KYC Validator; a new document upload goes to the assigned KYC Validator. 30-day rule: the period starts at the initial submission, and resubmissions do not reset the timer.

2026-12-11 rework source: the developer's onboarding workflow, kept in the page appendix.
