---
feature: Membership expiry
slug: membership-expiry
page: Membership (../membership.md, v1.7.0)
status: Specified
version: 1.0.0
updated: 2026-12-24
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Membership expiry

A membership has a validity that starts at payment confirmation. A daily job marks memberships and their unused units EXPIRED at the end date, the same check runs when a vendor scans, the customer gets one reminder 7 days before expiry, and the unused value is recorded as breakage and reported to Admin and Super Admin. Nothing is deleted.

| Where | No new screen. A server job: `POST /internal/jobs/membership-expiry`. The customer sees the result as the Expired status on My Membership ([my-membership](../my-membership/my-membership.md)) |
|---|---|
| Users | Cron secret only (the job). Customer (gets the reminder). Admin, Super Admin (breakage report) |
| Release | First. All 4 flow parts |

## 1. Roles

Role definitions: `docs/msd/PLANNING.md` §1.1. Same as the page, with the actions below.

| Role | Can do | Notes |
|---|---|---|
| Daily job | Mark memberships and units EXPIRED, send reminders, record breakage | Runs with the cron secret only. No user role, no UI |
| Customer | Gets the reminder. Sees Active or Expired on My Membership | Never sees the breakage report |
| Super Admin, Admin | See the breakage report | Through the existing admin reporting. No new screen |
| Vendor | ❌ | A redeem on an expired membership is refused |
| Sales, Support, Marketing | ❌ | The breakage report is Admin and Super Admin only |

Visibility: the breakage report is for Admin and Super Admin only. The customer's phone and email are used only by the notification channel that sends the reminder. They never appear in logs, reports or the UI.

Notifications:

| Event | To | Channel |
|---|---|---|
| Membership expires soon (7 days before expiry, a `membership-config` value) | Customer | Email or SMS (customers have no in-app notifications). One reminder per membership |

## 2. Flow

1. **Daily job:** at the end date, the job marks the membership EXPIRED and its unused units EXPIRED. It does not change units that are RESERVED. That handling waits for the open business decision (open question 2).
2. **Redeem-time check:** the redeem check ([qr-redeem](../qr-redeem/qr-redeem.md)) uses the exact same server-side expiry function and rule as the job. An expired membership is refused with "This membership has expired.", even before the job has run, whatever the browser shows.
3. **Reminder:** the job sends one reminder per membership, 7 days before expiry, by the approved email or SMS channel.
4. **Breakage:** at expiry, the unused value is recorded as breakage and reported to Admin and Super Admin. Unused value is never deleted or silently dropped.

Run behaviour:
- The job is idempotent. A repeat run marks and reminds nothing twice.
- It processes memberships in batches. The batch size comes from `membership-config`.
- If a run fails partway, the failure is logged and the next run processes the missed records.
- A failed reminder is logged and retried on its own, and it never blocks expiry. A retry never creates a second successful reminder.
- The run time is not set here (open question 3).

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Daily expiry, reminders and breakage | POST | `/internal/jobs/membership-expiry` (new) |

Behaviour:
- Guarded by the existing `requireCronSecret` (the `x-cron-secret` header), like `/document-reminders`. No user token and no UI.
- It is added to `internal-jobs.routes.ts`, with a Railway cron entry.
- No new customer, vendor or admin route. The customer reads the status from the existing My Membership routes.
- Expiry dates and status are decided on the server. The browser never supplies them.

## 4. Data

| Field | Rule |
|---|---|
| Membership status | ACTIVE → EXPIRED, set by the job and checked at redeem by the same function |
| Unit status | Unused units become EXPIRED with the membership. RESERVED units are not changed here |
| Reminder sent marker | Records that the reminder was sent, so a re-run does not send it twice. Where it lives: open question 4 |
| Breakage | The unused units and their value at expiry. Where it is stored: open question 1 |

Tables: `CustomerMembership` and `MembershipUnit` (new, from features 2 and 3), `AuditLog` (existing, reuse). This feature adds no table of its own beyond what open questions 1 and 4 decide.

Config (`membership-config`): the reminder interval (7 days) and the job batch size.

Validation (API = server only):
- The end date and status are decided by the server (API)
- The job and the redeem check call the same expiry function (API)
- The job accepts only the cron secret (API)

Sensitive: customer phone and email are used only by the notification channel. They are never logged, reported or shown. The expiry status change is audit logged with old and new status. The reminder is not audit logged.

Reuse and gaps:

| Existing piece | Gap | Change |
|---|---|---|
| `internal-jobs.routes.ts`, `requireCronSecret` | One job only | Add `/membership-expiry` and a Railway cron entry |
| Existing email and SMS channels | No membership templates. Customers have no in-app notifications. SMS templates (DLT) pending before production | Add the membership reminder template. Extend `NotificationType` / recipient enums, or send email and SMS only (page 5.2) |
| `AuditLog` | None | Reuse for the status change |
| Existing admin reporting | Membership queries are second release (page 5.2) | Use the existing mechanism. Add no new screen or system. Report format: open question 1 |
| `content.json` | No expiry text | Add the text to the existing `apps/msd/src/content.json`, or the approved notification templates. No new content file |

Reuse across projects: No. msd only. No configurable value beyond the reminder interval and the batch size.

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Redeem on an expired membership | "This membership has expired." |
| Job without a valid cron secret | Refused (existing behaviour) |
| Reminder failed | Logged and retried. Nothing shown to the customer |

## 6. Rules

Must:
1. A daily job marks memberships EXPIRED at the end date and their unused units EXPIRED. It does not change RESERVED units until the business decision is made.
2. The job and the redeem-time check use the exact same server-side expiry function and rule. An expired membership is never redeemable, whatever the browser shows.
3. One reminder per membership, 7 days before expiry, with the interval from `membership-config`, by the approved email or SMS channel.
4. Record unused value as breakage at expiry and report it to Admin and Super Admin only, through the existing admin reporting. Never delete or silently drop it. No new reporting screen or system.
5. The job is protected by `requireCronSecret`, idempotent and batched with the configured batch size. It logs failures and processes missed records on later runs.
6. Audit log the expiry status change with old and new status.
7. A failed reminder is logged and retried independently, never blocks expiry, and a retry never creates a second successful reminder.
8. All text from the existing `content.json` or the approved notification templates.
9. All expiry dates and status decisions are server-side, never taken from browser input.

Must not:
1. Delete or silently drop unused expired value.
2. Show the breakage report to Customer, Vendor, Marketing, Sales or Support.
3. Decide the breakage storage, the report format, the job run time or the RESERVED-at-expiry handling here.
4. Expose the customer's phone or email in logs, reports or the UI. Only the authorised notification channel uses them.
5. Add customer or admin screens beyond the existing My Membership status.
6. Send more than one reminder per membership, or add other notification events (page question 7 stays open).
7. Add refund or cancellation logic. That belongs to [membership-cancel-refund](../membership-cancel-refund/membership-cancel-refund.md).

## 7. Acceptance criteria

All *(derived)*.

| # | Given / When | Then |
|---|---|---|
| 1 | The daily job runs after a membership's end date | The membership and its unused units are EXPIRED. The customer sees Expired on My Membership |
| 2 | A vendor scans an expired membership before the job has run | Refused with "This membership has expired." |
| 3 | The job and the redeem check evaluate the same membership | Both give the same result, from the same function |
| 4 | A membership is 7 days from expiry | The customer gets one reminder by email or SMS |
| 5 | The job runs twice on the same day | Nothing is marked or sent twice |
| 6 | The reminder interval is changed in `membership-config` | The next run uses the new value, with no code change |
| 7 | The email or SMS fails | The failure is logged and retried later. Expiry still happens. No duplicate success |
| 8 | A run fails partway | The failure is logged. The next run processes the missed records |
| 9 | A membership expires with unused units | The unused value is recorded as breakage. Nothing is deleted |
| 10 | Admin or Super Admin asks for the breakage report | They see it through the existing admin reporting |
| 11 | A Customer, Vendor, Marketing, Sales or Support user asks for it | Refused |
| 12 | A membership expires | An audit entry holds the old and new status |
| 13 | The job is called without the cron secret | Refused |
| 14 | A unit is RESERVED when the membership expires | The job does not change it. The rule is an open question |
| 15 | Any log, report or UI is searched for phone or email | None found |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 1 | Breakage storage and report format: compute it from expired units or record a row at expiry, and what the existing admin reporting shows | 2026-12-24 |
| 2 | What happens to a unit that is RESERVED when the membership expires (tied to the RESERVED timeout, page question 6) | 2026-12-24 |
| 3 | The daily run time of the job | 2026-12-24 |
| 4 | Where the "reminder sent" marker lives, for example a field on `CustomerMembership` | 2026-12-24 |
| 5 | The reminder channel (email or SMS) and the other notification events (page question 7). SMS needs the DLT templates (TASKS P10-43) | 2026-12-24 |

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-24 | First spec from guided questions. Daily idempotent batched job, same expiry function at redeem, one reminder 7 days before expiry, breakage recorded and reported to Admin only, audit logged status change, RESERVED handling and report format left open, 15 acceptance rows, 5 open questions |
