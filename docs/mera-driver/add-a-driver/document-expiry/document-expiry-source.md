# Document Expiry: original descriptions

The developer's own words, kept unedited. The working spec is [document-expiry.md](document-expiry.md).

Document Expiry --- Feature Specification

1. Feature Information
Feature name: Document Expiry
Feature slug: document-expiry
Parent feature: Add a Driver
Parent version context: v1.6.0
Feature number: #8
Status: Not Started
Specification type: New feature specification
Primary pages: Driver Dashboard, Driver Profile View, KYC Review
Background processing: Shared scheduled background job and existing notification infrastructure

2. Purpose
The Document Expiry feature monitors the expiry dates of Driver documents, notifies the relevant stakeholders before and after expiry, updates KYC status when a mandatory document requirement is no longer satisfied, and automatically suspends an account when the applicable post-expiry grace period has elapsed without an approved, valid replacement.

The feature must keep three concepts separate:
1. Document validity: whether a document is within its valid date range and has been approved.
2. KYC status: whether the Driver's submitted documentation satisfies the existing KYC workflow.
3. Account status: whether the Driver can access the Driver portal and services.
Document approval does not automatically reactivate an account. Account activation and reactivation remain owned by the existing Driver Activation feature.

3. Scope
3.1 In scope
- Monitor all document types that support an applicable expiry date, including mandatory and optional document types.
- Store and track the expiry date supplied at upload.
- Start authoritative expiry monitoring only after KYC approval.
- Send advance, expiry-day, grace-period, and suspension notifications.
- Change KYC to pending on the expiry date when a mandatory requirement is no longer satisfied.
- Track an independent 15-day grace period for each affected mandatory document requirement.
- Pause the remaining grace-period countdown when a replacement is uploaded before its deadline and is awaiting KYC review.
- Resume the preserved remaining countdown if that replacement is rejected or sent back for correction.
- Automatically suspend the Driver account when an applicable grace-period deadline is breached without an approved, valid replacement.
- Continue monitoring documents on suspended and deactivated accounts.
- Display expiry and replacement information on existing pages.
- Maintain audit history and notification delivery history.
- Allow Admin and Super Admin to retry failed notification channels individually.

3.2 Out of scope
- KYC approval, rejection, or correction decisions; these remain on the existing KYC Review workflow.
- Manual account activation or reactivation; these remain in Driver Activation and Driver Profile View.
- Automatic account reactivation after replacement approval.
- Manual extension, reset, or override of the 15-day grace period.
- A separate Document Expiry page.
- Changes to the existing document-upload workflow beyond the integration needed to record and evaluate replacement uploads.
- Changes to the Missing Document Reminders feature. Missing Document Reminders must not perform document-expiry KYC or account-status transitions.

4. Document Monitoring Rules
4.1 Which documents are monitored
Monitor every document type that supports an applicable expiry date, including:
- Driving Licence
- Police Verification
- Health Certificate
- Address Proof, where the selected document type has an expiry date
- Any other mandatory or optional document type that supports an expiry date
A document without an applicable expiry date is not included in expiry processing.

4.2 Uploaded expiry date and authoritative expiry date
Use the agreed Option C --- track both stages approach:
1. When a Driver uploads a document, store the expiry date entered by the Driver as an unverified uploaded expiry date.
2. Do not start authoritative expiry monitoring from that unverified date.
3. Once the KYC Validator approves the document, the approved document's expiry date becomes authoritative and expiry monitoring begins.
4. A rejected or correction-requested document does not qualify as an approved, valid document.
5. Preserve the uploaded value and approval-related record for audit purposes; do not silently treat an unapproved date as authoritative.
The implementation must follow the existing document model and approval workflow. Do not introduce duplicate fields if equivalent fields already exist.

4.3 Mandatory versus optional documents
All documents with expiry dates are monitored and can generate notifications.
However:
- An expired mandatory document can affect KYC and account status only when the corresponding mandatory requirement is no longer satisfied.
- An expired optional document is tracked and generates notifications, but does not change KYC status, start a suspension countdown, or cause account suspension.
- Optional document expiry must not invalidate an otherwise satisfied mandatory requirement.

4.4 Document-category satisfaction
Where a mandatory category can be satisfied by more than one document, the category remains satisfied while at least one document in that category is both approved and valid.
Example:
- Address Proof A expires.
- Address Proof B remains approved and valid.
- The Address Proof category remains satisfied.
- Expiry of Address Proof A alone must not change KYC to pending or start an account-suspension countdown for that category.
If the last approved, valid document satisfying a mandatory category expires or otherwise ceases to qualify, that category becomes unsatisfied and the expiry workflow applies.
When one replacement is approved, clear only the restriction for the corresponding document/category. Do not clear unrelated expiry restrictions.

5. Expiry Timeline and Business Rules
5.1 Advance notification
- Send an advance expiry notification two calendar months before the authoritative expiry date.
- The notification is generated only for an approved document with an authoritative expiry date.
- Apply the same monitoring and notification rule to mandatory and optional documents.
- If the document is already expired when it first becomes authoritative, process the overdue state rather than generating a misleading future advance reminder.
The implementation must use a consistent project timezone and calendar-date calculation. Do not approximate two calendar months as a fixed number of days.

5.2 On the expiry date
For an approved document reaching its authoritative expiry date:
1. Record the document-expiry event.
2. Send the expiry notification.
3. Re-evaluate whether the corresponding mandatory requirement is still satisfied by another approved, valid document.
4. If the mandatory requirement is no longer satisfied:
   - Change KYC status to pending on the expiry date, unless KYC is already pending.
   - Record the reason and status transition using the existing KYC status-history mechanism.
   - Start an independent 15-calendar-day grace period for that affected requirement.
5. If another approved, valid document still satisfies the category, do not change KYC or start a suspension countdown for that category.
6. If the document is optional, do not change KYC or account status and do not start a suspension countdown.
The 15-day period is a grace period before possible account suspension. It is not a delay before the KYC status change.

5.3 Independent document deadlines
Each affected mandatory document requirement has its own expiry date and 15-day grace-period timeline.
- Do not combine multiple document deadlines into one shared countdown.
- Do not reset one document's timeline when another document is replaced.
- If any applicable requirement reaches its deadline without an approved, valid replacement, the account becomes eligible for automatic suspension.
- The system must suspend at the first applicable breached deadline; it must not wait for all expired documents to reach their deadlines.
- Other document timelines continue to be tracked independently after an account is suspended.

5.4 Replacement upload before the deadline
If the Driver uploads a replacement for an affected mandatory document before the remaining grace-period countdown expires:
1. Pause that requirement's countdown while the replacement is awaiting KYC review.
2. Preserve the exact remaining countdown at the time of upload.
3. Do not reset the original 15-day grace period.
4. If the replacement is approved:
   - Clear the corresponding expiry restriction.
   - Stop that requirement's countdown.
   - Re-evaluate whether the mandatory category is satisfied.
   - Do not automatically reactivate an account that is already suspended.
5. If the replacement is rejected or sent back for correction:
   - Resume the previously preserved remaining countdown.
   - Do not restart a new 15-day period.
6. If the Driver uploads another replacement while time remains, pause the same remaining countdown while that new replacement is pending review.
7. Repeated replacement attempts must never reset or extend the original grace period.
A replacement upload alone does not count as approval and does not clear the document-expiry restriction.

5.5 Replacement upload after the deadline
The actual deadline is authoritative, not the time at which the scheduled background job happens to execute.
- If the 15-day deadline has already passed, a replacement uploaded afterward does not erase the breach.
- The system must process the overdue suspension even if the scheduled job runs later than expected.
- The late replacement may still be submitted to the existing KYC Review workflow.
- Approval of a late replacement clears the corresponding document restriction but does not automatically reactivate the account.
- Admin or Super Admin must reactivate the Driver through the existing Driver Activation workflow.
The implementation must compare authoritative upload timestamps and deadline state, rather than relying only on job execution time.

5.6 Automatic account suspension
If an applicable mandatory requirement reaches the end of its 15-day grace period and no approved, valid replacement exists:
- Automatically change account status to suspended.
- Record the automatic status change and system-generated reason in the existing account-status history.
- Identify the document or mandatory requirement that caused the suspension.
- Retain the Driver's data and document history.
- Enforce the existing suspended-account access restrictions: the Driver must not be able to log in or use protected Driver portal/job functionality.
- Do not automatically reactivate the account after a replacement is approved.
If the account is already suspended, do not create a duplicate suspension transition. Continue processing and recording other document-expiry events independently.
If the account is deactivated, do not change it to suspended merely because another document expires. Continue monitoring and notifying, but preserve the existing account status.

5.7 KYC already pending
If KYC is already pending for another reason when a mandatory document expires:
- Keep KYC as pending.
- Do not create a duplicate KYC status transition.
- Record the new document-expiry event separately.
- Start and track the new document's independent 15-day deadline if the mandatory requirement is no longer satisfied.
- The account suspension decision must consider every applicable outstanding deadline.

5.8 Suspended and deactivated accounts
Continue document-expiry monitoring for Drivers whose account status is suspended or deactivated.
- Continue tracking applicable expiry dates and replacement status.
- Continue sending applicable notifications.
- Do not create duplicate suspension events.
- Do not automatically reactivate the account.
- Preserve the existing account status.
- Allow document replacement and KYC review to continue through existing workflows, subject to existing access and authorization rules.

6. Grace-Period Reminder Schedule
For an affected mandatory requirement with an active, unpaused 15-day grace period, send:
- Day 0: Document expiry and, where applicable, KYC-pending notification
- Day 7: Follow-up reminder
- Day 12: Final reminder, three days before the 15-day deadline
Rules:
- The schedule is based on each document requirement's own expiry date and countdown.
- If a timely replacement is pending KYC review, pause reminders tied to that paused countdown.
- If the replacement is rejected or returned for correction, resume reminders according to the remaining countdown.
- Do not send duplicate reminders for the same event/cycle.
- Optional documents receive expiry notifications but do not receive mandatory-document suspension countdown reminders.

7. Notifications
7.1 Recipients
Send notifications to the following six roles:
1. Driver
2. KYC Validator
3. Associated Data Entry Operator
4. Admin
5. Super Admin
6. Support
Sales & Marketing users are explicitly excluded.
For the associated Data Entry Operator, notify only the relevant user(s) associated with the Driver/application. Avoid duplicate recipients when a person is associated through more than one relationship.
Apply role-based recipient filtering and existing notification permissions.

7.2 Events
The six-role recipient matrix applies to:
- Two-month advance expiry reminder.
- Document expiry date reached.
- Day 7 and day 12 grace-period reminders, where applicable.
- Automatic account suspension at the applicable deadline.
- Replacement document approval.
The system may also use existing workflow notifications for replacement rejection/correction outcomes, where supported by the current notification design. Do not create duplicate notifications if the existing KYC workflow already sends the same event.

7.3 Channels
Use all three channels:
- Email
- SMS
- In-app notification
Track delivery independently for each channel. Failure in one channel must not prevent attempts through the other channels.

7.4 Notification content
Driver-facing notifications should clearly state:
- Which document is expiring or expired.
- Its expiry date.
- Whether the document is mandatory or optional.
- The action required, where applicable.
- The remaining grace period and applicable deadline for mandatory requirements.
- How to upload or replace the document through the existing Driver Dashboard workflow.
- Whether a replacement is awaiting review, rejected, or approved.
Staff-facing notifications should include operational context permitted for the recipient's role:
- Driver/application reference.
- Document type and relevant expiry date.
- KYC status and account status, where relevant.
- Replacement review state.
- Remaining countdown or deadline.
- Required staff action, if any.
Do not include full Aadhaar numbers or other restricted sensitive document values in notification content.

7.5 Delivery, retries, and failures
- Reuse the existing notification infrastructure, outbox, retry, and delivery-status patterns.
- Track each channel independently.
- Admin and Super Admin can manually retry failed Email, SMS, or in-app notifications individually.
- Retrying one failed channel must not resend channels that succeeded.
- Record retry actor, timestamp, channel, attempt, and result.
- Automatic retry behaviour must remain supported by the existing infrastructure.
- Notification failure must never roll back or prevent a valid document, KYC, or account-status transition.
- Use idempotency/deduplication so repeated jobs or event processing do not create duplicate notifications.

8. UI and Page Responsibilities
Do not create a separate Document Expiry page. Integrate the feature into these existing pages.
8.1 Driver Dashboard
Show the Driver:
- Documents approaching expiry.
- Expired documents.
- Document expiry dates.
- Mandatory or optional classification, where useful.
- Individual grace-period countdowns and deadlines for affected mandatory requirements.
- Whether a replacement has been uploaded and is pending KYC review.
- Whether the countdown is active or paused.
- Rejection/correction outcome and the next required action.
- Upload/replace action using the existing document-upload workflow.
- Overall compliance indicator showing the earliest applicable suspension deadline.
Do not expose internal notes, restricted Aadhaar information, or staff-only notification/audit details.

8.2 Driver Profile View
Show authorized staff:
- All monitored documents and their authoritative expiry dates.
- Mandatory/optional classification.
- Document-level expiry state.
- Independent grace-period start, remaining time, and deadline.
- Whether a countdown is active or paused, and why.
- Replacement upload and KYC review history.
- Which requirement caused or may cause account suspension.
- Overall earliest applicable suspension deadline.
- Relevant expiry event and notification history.
- Delivery state for Email, SMS, and in-app channels.
Respect existing role-based visibility and data masking. Internal notes and restricted document values must not be exposed to unauthorized roles.

8.3 KYC Review
For KYC Validators, integrate expiry context into the existing review workflow:
- Show the approved document's authoritative expiry date.
- Clearly identify replacement documents.
- Show the original expired document and its related replacement history.
- Show whether the replacement is being reviewed during a paused grace-period countdown.
- Preserve existing KYC review actions and authorization.
- Do not add account activation/reactivation actions to KYC Review.

9. Audit and History
Reuse the existing append-only driver_status_history and document/audit history mechanisms. Do not create duplicate history systems if equivalent infrastructure exists.
Record at minimum:
- Document expiry detected.
- Advance expiry notification due/sent.
- Document expiry reached.
- Mandatory requirement became unsatisfied.
- KYC status changed to pending, including reason and source.
- KYC was already pending and no duplicate transition was created.
- Grace period started.
- Replacement uploaded.
- Grace-period countdown paused, including remaining time.
- Replacement approved and corresponding restriction cleared.
- Replacement rejected or returned for correction and countdown resumed.
- Grace-period deadline breached.
- Automatic account suspension, including system actor/source and reason.
- Notification delivery and retry events.
Each event should include relevant Driver/application/document references, event type, timestamp, source/actor, and outcome. Keep audit records append-only. Never include full Aadhaar values in history entries.

10. Background Processing and Reliability
10.1 Schedule
Use a daily scheduled background job for expiry processing.
The job must handle:
- Two-month advance notifications.
- Expiry-date processing.
- Day 7 and day 12 reminders.
- Grace-period deadline evaluation.
- Overdue automatic suspension.
- Recovery from missed or delayed job executions.
Use the existing scheduled-job conventions and protect the endpoint/job using the project's established CRON_SECRET or equivalent secret mechanism.

10.2 Idempotency and authoritative rechecks
- Job execution must be idempotent.
- Repeated execution must not duplicate status transitions, expiry events, or notifications.
- Recheck authoritative document approval, expiry, replacement, KYC, and account records immediately before processing each action.
- Use database-safe updates/transactions and concurrency protection consistent with existing project patterns.
- A delayed job must process all overdue events based on their actual due dates.
- A late replacement upload must not avoid a deadline breach that already occurred.
- A timely replacement upload must pause the countdown even if the scheduled job runs after the upload.
- Store enough persisted state to recover the correct remaining countdown after a process restart or job failure.
- Use a consistent timezone and explicit calendar-day calculations.

11. Permissions and Security
- Reuse existing authentication, authorization, and role-based access controls.
- Driver can view only their own expiry information and upload replacements through existing authorized workflows.
- KYC Validator can review replacement documents through KYC Review.
- Admin and Super Admin can view authorized operational details and manually retry failed notification channels.
- Data Entry Operator receives relevant notifications and sees only the information allowed by existing role permissions.
- Sales & Marketing receives no Document Expiry notifications and must not gain new feature access through this specification.
- Support visibility follows existing role permissions.
- No role receives new account activation/reactivation permission from this feature.
- No manual grace-period extension, reset, or override is permitted in V1.
- Preserve document privacy, Aadhaar masking, and existing API-level authorization.
- Never rely only on frontend hiding; enforce all permissions and status rules in backend APIs/jobs.

12. Dependencies and Reuse
Reuse and integrate with:
- Add a Driver document-upload workflow.
- Existing document types and mandatory/optional configuration.
- Existing KYC Validator review and approval workflow.
- Existing KYC status and account status models.
- Existing append-only driver_status_history.
- Driver Profile View.
- Driver Dashboard.
- Existing notification templates, outbox, Email, SMS, and in-app delivery.
- Existing retry and audit infrastructure.
- Existing scheduled-job/cron conventions and CRON_SECRET.
- Driver Activation for account suspension enforcement and manual reactivation rules.
- Missing Document Reminders only for shared infrastructure where appropriate; do not duplicate or merge its business rules.
Before implementation, inspect the current schema and services. Reuse existing fields, enums, event handlers, and job patterns where possible. Do not introduce duplicate fields or parallel status-history/notification systems without a demonstrated gap.

13. Acceptance Criteria
(40 criteria. Reproduced in section 12 above.)

14. Must Have
(23 items. Reproduced in section 7.1 above.)

15. Must Not Have
(18 items. Reproduced in section 7.2 above.)

16. Implementation Checks Before Development
The following are implementation checks, not additional business decisions:
1. Confirm the current document schema's expiry-date field and whether it distinguishes uploaded from approved values.
2. Confirm how document types identify mandatory versus optional requirements and how alternative documents satisfy a category.
3. Confirm the exact KYC status enum and existing KYC transition service.
4. Confirm the account status enum and the existing automatic suspension/session-revocation enforcement from Driver Activation.
5. Confirm the existing driver_status_history event/source conventions.
6. Confirm the existing notification outbox, templates, delivery tracking, retry, and in-app notification patterns.
7. Confirm the project's timezone and calendar-date utility conventions.
8. Confirm the existing cron/scheduler deployment pattern and secret protection.
9. Confirm how replacement documents are linked to the expired document or mandatory category.
10. Confirm that the job can persist and recover a paused countdown's remaining time without resetting the original deadline.
Do not assume a new database field, endpoint, enum, or scheduled-job architecture until the existing implementation has been inspected. Follow the repository's CLAUDE.md, optimize.md, and established project conventions before implementation.
