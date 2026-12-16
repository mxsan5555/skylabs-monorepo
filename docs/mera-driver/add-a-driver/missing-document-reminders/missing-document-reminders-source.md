# Missing Document Reminders: original descriptions

The developer's own words, kept unedited. The working spec is [missing-document-reminders.md](missing-document-reminders.md).

Missing Document Reminders
Feature: missing-document-reminders
Parent feature: Add a Driver v1.6.0
Feature index: #7
Status: Not Started
Type: Shared background job
Specification status: New specification

1. Purpose
Missing Document Reminders informs the Driver and authorized staff when mandatory driver documents are missing, invalid, rejected, expired, or require correction.

The feature sends reminders through Email and SMS, provides the Driver with an in-app view of outstanding document requirements, and provides authorized staff with reminder and delivery tracking.

This feature is a reminder and notification capability only. It does not approve or reject KYC, change KYC status, activate or suspend an account, or submit an application.

2. Scope and boundaries
2.1 In scope
- Detect missing or invalid mandatory documents in applicable application states.
- Send an initial reminder when a missing-document condition is identified.
- Send follow-up reminders every 7 calendar days.
- Send a final reminder 3 calendar days before an applicable deadline.
- Use the existing 30-day initial-submission deadline for submitted applications.
- Use the existing 15-day post-expiry deadline for expired required documents.
- Send consolidated reminders when multiple documents are outstanding.
- Notify the seven specified recipient groups through Email and SMS.
- Show missing-document information to the Driver in the Driver Dashboard.
- Show operational reminder information in the authorized Driver Profile View.
- Track Email and SMS delivery independently.
- Retry failed delivery through existing notification infrastructure.
- Allow Admin and Super Admin to manually retry failed channels.
- Retain reminder and delivery history for audit.

2.2 Out of scope
- KYC approval, rejection, or request-changes decisions. These remain on the KYC Review page.
- Changing KYC status. Reminder delivery must never change KYC status.
- Account activation, deactivation, or suspension. These remain in the Driver Activation/account-management feature.
- Collecting fees, processing refunds, creating credentials, or sharing credentials.
- Automatically submitting a draft application.
- Automatically closing or abandoning an application because of inactivity.
- Manually pausing or stopping reminders.
- Sending reminders for optional PAN or Employment Documents.
- Replacing or bypassing the existing document-upload, KYC status tracking, or document-expiry workflows.

3. Mandatory and optional documents
Only mandatory document requirements trigger reminders.
- Driving Licence: Required; remind when missing, invalid, rejected, expired, or requiring correction
- Address Proof: At least one approved and valid document must exist
- Police Verification: Required; remind when missing, invalid, rejected, expired, or requiring correction
- Education Document: At least one approved and valid document must exist
- Health Certificate: Required; remind when missing, invalid, rejected, expired, or requiring correction
- PAN: Optional; never trigger a missing-document reminder
- Employment Documents: Optional; never trigger a missing-document reminder

3.1 Category-level requirements
Address Proof and Education Document are satisfied when at least one document in the relevant category is approved and valid.
- If one Address Proof is approved and another is pending or rejected, the Address Proof requirement remains satisfied.
- The same rule applies to Education Documents.
- Other pending or rejected documents in a category that already has an approved, valid qualifying document do not trigger reminders.
- If the qualifying approved document expires or becomes invalid, the category becomes incomplete and reminders resume.

4. When a document is considered missing
A mandatory document requirement is considered outstanding when no qualifying approved and valid document satisfies that requirement, or when the KYC Validator has requested correction or replacement.

Reminder conditions include:
1. A submitted application is identified as having a missing or invalid mandatory document.
2. KYC Validator sets the application/document workflow to changes_requested and identifies a mandatory document for correction or replacement.
3. A required document expires and there is no approved, valid replacement.
4. A draft application has a missing mandatory document, even though it has not yet been submitted.
The feature must use authoritative document and KYC records. It must not infer missing-document status from free-text notes.

4.1 Draft applications
- Draft applications that have never been submitted are eligible for reminders when a mandatory document is missing.
- The first reminder is sent when the missing-document condition is identified.
- Follow-up reminders are sent every 7 calendar days while the requirement remains outstanding.
- Draft applications do not have the 30-day KYC auto-unapproval timer because that timer starts only at initial submission.
- Do not invent or display a 30-day deadline for a draft.
- When all mandatory document requirements are satisfied, reminders stop, but the application remains in draft.
- The system must not submit the application automatically. The Driver must explicitly submit it.
- If the Driver later submits the application, the existing submission workflow starts the 30-day KYC timer from the initial submission date.

5. Reminder schedule and deadlines
All intervals use calendar days, including weekends and public holidays. The system must use one configured timezone consistently for date calculations and scheduled delivery.

5.1 General schedule
- Initial reminder: As soon as the missing/invalid mandatory document condition is identified.
- Follow-up reminders: Every 7 calendar days while the relevant requirement remains outstanding.
- Final reminder: 3 calendar days before the applicable deadline, where a deadline exists.
- Stop: When the relevant document requirement is satisfied, the application is formally closed/abandoned, or the existing workflow reaches a terminal state where document submission is no longer allowed.
For a newly identified missing document between scheduled cycles, send an immediate reminder. Include it in subsequent consolidated reminders as appropriate. Do not wait for the next 7-day cycle to inform the Driver about a newly identified missing requirement.

5.2 Submitted application: 30-day rule
- The existing 30-day period starts from the Driver's initial application submission.
- Resubmission does not reset or extend the original deadline.
- A final reminder is sent 3 calendar days before the original 30-day deadline if mandatory document requirements remain outstanding.
- At the 30-day mark, the existing KYC Status Tracking process owns the automatic KYC status change.
- Missing Document Reminders must not independently change KYC status.
- Stop reminders when the application reaches a terminal state where document submission is no longer allowed. If the existing workflow permits further document submission, follow that workflow rather than stopping prematurely.

5.3 Expired required document: 15-day rule
The existing document-expiry workflow owns the KYC and account-status consequences.
- Document expiry date (Day 0): KYC returns to pending under the existing expiry rule. Send the first missing-document reminder if no approved, valid replacement exists.
- Day 7 after expiry: Send follow-up reminder if no approved, valid replacement exists.
- Day 12 after expiry: Send final reminder, 3 days before the 15-day suspension deadline.
- Day 15 after expiry: Existing document-expiry/account lifecycle process handles automatic suspension if no approved replacement exists.
- The 15-day period is measured from the document expiry date.
- An uploaded but unapproved replacement does not prevent the existing automatic-suspension rule.
- Stop reminders for the document once its replacement is approved and valid.
- Missing Document Reminders must not change KYC status or suspend the account.

5.4 Draft deadline
Draft applications have no 30-day KYC deadline. Continue reminders every 7 calendar days until the mandatory document requirements are satisfied or the application is formally closed/abandoned. Do not send a final reminder tied to a deadline that does not exist.

6. Upload, review, and correction behaviour
- Uploading a document places it into the existing verification workflow; upload alone does not make it approved or valid.
- A document pending verification does not satisfy its mandatory requirement.
- Reminders for a document stop only after KYC Validator approval makes it valid, subject to category-level rules for Address Proof and Education Documents.
- If the document is rejected or changes are requested, reminders continue or resume for that requirement.
- If one document is corrected and approved, exclude it from subsequent reminders while continuing reminders for other outstanding mandatory requirements.
- Uploading or approving a document does not reset the original 30-day submission timer.
- Uploading or approving a replacement does not itself change KYC status or account status. Existing KYC and account lifecycle workflows remain authoritative.
- For changes_requested, include each mandatory document that is missing, rejected, expired, or explicitly marked for correction.
- Include the Validator's driver-appropriate correction reason where available. Never expose internal administrative notes.
- Do not include optional PAN or Employment Documents.

7. Multiple missing documents and consolidation
Send one consolidated reminder per Driver per reminder cycle rather than a separate message for every document.
Each reminder should:
- List all currently outstanding mandatory document requirements.
- Show a separate deadline for each document where deadlines differ.
- Exclude requirements already satisfied by an approved, valid document.
- Exclude optional documents.
- Avoid duplicate messages to the same recipient through the same channel for the same reminder cycle.
- Include a newly identified missing requirement in an immediate reminder rather than waiting for the next scheduled cycle.
The consolidation logic must preserve separate deadlines and reminder schedules for individual document requirements.

8. Recipients and channels
The parent page specifies seven recipient groups. Each receives reminders through both Email and SMS.
- Driver: Driver-friendly list of missing documents, deadlines, and upload/replace instructions
- KYC Validator: Operational document details and follow-up context
- Enrolling Data Entry Operator: Operational document details for the associated application
- Enrolling Sales & Marketing: Operational document details for the associated application
- Admin: Operational document details and deadline
- Super Admin: Operational document details and deadline
- Support: Operational document details needed to assist the Driver

8.1 Recipient resolution
- Enrolling Data Entry Operator and enrolling Sales & Marketing notifications go only to the user(s) associated with that Driver/application, not every user in the role.
- Resolve other recipients through the existing role/notification recipient infrastructure.
- Deduplicate recipients when one person qualifies through more than one route or role.
- Do not send to Customer or Contributor roles unless a separate approved requirement is added.

8.2 Audience-specific message content
Driver message: Missing/invalid mandatory document names. Deadline for each relevant requirement. Clear instructions to upload or replace documents through the existing application/Driver Dashboard. Driver-appropriate correction reason where available. No internal notes, complaint/investigation details, or sensitive administrative context.

Staff message: Driver/application reference. Outstanding mandatory document details. Per-document deadlines. Relevant operational context and correction reason, subject to role permissions. No full Aadhaar number, credentials, tokens, or document contents.

9. Driver in-app experience
The Driver Dashboard must provide an in-app view of outstanding mandatory document requirements in addition to Email and SMS reminders.
Show:
- Missing, invalid, rejected, expired, or correction-required mandatory document names.
- Driver-appropriate reason for each outstanding requirement, where available.
- Deadline and remaining calendar days when a deadline applies.
- Upload/replace document action using the existing document-upload workflow.
- Last reminder date/status where useful and permitted.
The in-app view must not expose internal administrative notes, complaint/investigation details, full Aadhaar numbers, or restricted staff-only information.
The reminder feature must not create a second document-upload workflow. Reuse the existing upload experience.

10. Staff-side reminder view
Show reminder information in the existing authorized Driver Profile View, subject to existing role permissions.
Staff-facing information may include:
- Currently missing/invalid mandatory documents.
- Document-specific deadlines.
- Reminder history and last sent date.
- Email and SMS delivery status separately.
- Reminder state: active, paused, or stopped.
- Reason a reminder stopped, where applicable.
Admin and Super Admin may view the full operational reminder history. Other staff see only the information permitted by their existing permissions. Do not create broader access merely because a user can receive a notification.
There are no manual pause/stop controls in V1.

11. Reminder lifecycle and stop conditions
The system automatically stops reminders for a requirement when:
- The relevant document is approved and valid.
- An Address Proof or Education Document category is satisfied by at least one approved, valid document.
- The application is formally closed or explicitly marked abandoned.
- The existing workflow reaches a terminal state where document submission is no longer allowed.
Additional rules:
- Pending verification is not approval; reminders continue for that outstanding requirement.
- A draft is not considered abandoned merely because the Driver has been inactive.
- Do not introduce an automatic inactivity-based abandonment rule.
- If no abandonment status/workflow exists, keep the application in its existing state and continue reminders while the requirement remains outstanding.
- A new application has its own independent reminder schedule.
- When an application is formally closed/abandoned, stop future reminders and cancel pending reminder work for that application.
- Retain reminder history and delivery records after reminders stop.
- No manual pause/stop action is available in V1.
- Admin and Super Admin can manually retry failed delivery, but cannot arbitrarily suppress reminders.

12. Notification delivery reliability
Email and SMS are independent channels.
- Failure in Email must not prevent SMS delivery, and failure in SMS must not prevent Email delivery.
- Track delivery status independently for each channel and recipient.
- Retry failed notifications using existing notification retry/outbox infrastructure.
- A failed notification must not change application, document, KYC, or account status.
- A successful channel must not be resent unnecessarily when retrying a failed channel.
- Retries must not create duplicate reminders.
- Use an idempotency key based on the application/Driver, reminder cycle, relevant document/deadline set, recipient, and channel, following existing infrastructure conventions.
- Preserve delivery attempts and final delivery status for audit.

12.1 Missing or invalid contact details
- Attempt delivery through every available valid channel.
- Invalid/missing phone number: record SMS as failed or skipped with a safe reason, and continue Email if valid.
- Invalid/missing email address: record Email as failed or skipped with a safe reason, and continue SMS if valid.
- If both are unavailable, retain the reminder as undelivered and make the issue visible to authorized staff.
- Do not silently discard the reminder.
- Contact-detail delivery failure must not change application or KYC status.

12.2 Manual retry
- Only Admin and Super Admin may manually retry failed Email/SMS delivery.
- Retry the existing reminder/channel record; do not create a new reminder cycle.
- Do not resend a channel that was successfully delivered.
- Record the Admin/Super Admin actor and retry timestamp.
- Other roles may view delivery status only according to their existing permissions.
- Manual retry must not alter document, application, KYC, or account status.

13. Background job and scheduling
This feature is shared as a background job.
- Reuse the project's existing scheduled-job architecture.
- The planned reminder processing job runs daily.
- Protect the scheduled endpoint/job trigger with CRON_SECRET, following existing project conventions.
- Do not expose an unprotected public trigger.
- The job identifies due initial reminders, 7-day follow-ups, and 3-day final reminders.
- Event-driven document/application changes should make newly identified missing requirements eligible for an immediate reminder; the background processor can deliver queued work using existing infrastructure.
- The job must be idempotent. Re-running it for the same period must not create duplicate reminder cycles or duplicate recipient/channel deliveries.
- Use persisted last-sent/next-due state or the existing notification scheduling mechanism; do not rely only on in-memory state.
- Handle timezone and calendar-day boundaries consistently.
- Cancel or skip pending work when the application is closed or the requirement is satisfied.
- Avoid race conditions between document approval, deadline processing, and reminder delivery by rechecking authoritative document/application state before sending.

14. Data and audit recommendations
Reuse existing document, application, KYC, notification, and audit models wherever possible. Do not create duplicate sources of truth.
The implementation should be able to determine and audit: Driver/application reference; document requirement/category and relevant document reference; why the requirement is outstanding (missing, invalid, rejected, expired, or changes requested); applicable deadline and reminder schedule; reminder cycle/sequence (initial, 7-day follow-up, final); recipient and channel; delivery status and attempt information; created/sent timestamps; stop/pause state and reason, where applicable; manual retry actor and timestamp.
Use document IDs/references, not document contents or private storage URLs, in reminder/audit records.
Reminder and delivery history must be retained according to existing audit/data-retention policies. Do not expose edit/delete functionality for reminder history through the application.

15. Security and privacy
- Apply existing role-based access controls to Driver Dashboard and Driver Profile View data.
- Driver sees only their own outstanding requirements and driver-visible reasons.
- Internal notes and complaint/investigation details must not appear in Driver responses or messages.
- Never include full Aadhaar numbers in reminder messages, in-app reminder views, logs, or reminder history.
- Do not include passwords, OTPs, access/refresh tokens, session secrets, payment credentials, or full document contents.
- Avoid exposing private document storage URLs in Email, SMS, or logs.
- Return only the fields each recipient role is authorized to see.
- Protect scheduled job execution using CRON_SECRET.
- Validate all reminder retry actions on the backend; frontend visibility alone is not authorization.

16. Dependencies and ownership boundaries
- document-upload: Mandatory document definitions, upload, document references, and verification state
- KYC Review: KYC Validator approval, rejection, and changes-requested decisions
- kyc-status-tracking: KYC status history and existing 30-day automatic KYC rule
- Document expiry workflow: Expiry-day KYC pending behaviour and 15-day post-expiry suspension rule
- Driver Activation: Account activation/deactivation/suspension/reactivation
- Driver Dashboard: Driver-facing in-app reminder view
- Driver Profile View: Authorized staff-side reminder tracking
- Existing notification infrastructure: Email/SMS delivery, retry/outbox, and recipient resolution
- Application lifecycle: Draft, submission, resubmission, closure, and abandonment states
The reminder feature consumes these workflows and records. It must not duplicate or override their decisions.

17. Acceptance criteria (30 criteria, reproduced in section 12 above)

18. Must have (20 items, reproduced in section 7.1 above)

19. Must not have (18 items, reproduced in section 7.2 above)

20. Open implementation checks
Before implementation, inspect the existing codebase and specifications to confirm: exact application status values and how an application is formally closed/abandoned; how mandatory document requirements and document verification states are represented; how changes_requested identifies the specific documents requiring correction; how document expiry and replacement approval are represented; existing KYC 30-day job ownership and exact terminal-state behaviour; existing 15-day expiry/suspension job ownership; existing notification templates, recipient resolution, outbox/retry, and delivery-status models; existing scheduled-job/CRON_SECRET pattern; existing Driver Dashboard and Driver Profile View permission rules; existing timezone and calendar-day date utilities.
Reuse existing models, services, jobs, permissions, and notification infrastructure wherever possible. Do not introduce duplicate status fields or competing deadline logic.
