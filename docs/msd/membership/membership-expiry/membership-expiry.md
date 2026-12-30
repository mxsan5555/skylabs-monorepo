---
feature: Membership expiry
slug: membership-expiry
page: Membership (../membership.md)
status: Specified
version: 1.0.1
updated: 2026-12-30
roles_source: docs/msd/PLANNING.md §1.1 (msd roles are fixed there)
---

# Membership expiry

A membership's validity starts at payment confirmation. A daily job marks memberships and their unused units EXPIRED at the end date, the same check runs when a vendor scans, the customer gets one reminder 7 days before expiry, and the unused value is recorded as breakage and reported to Admin and Super Admin. Nothing is deleted.

| | |
|---|---|
| Where | No new screen. A server job: `POST /internal/jobs/membership-expiry`. The customer sees the Expired status on My Membership ([my-membership](../my-membership/my-membership.md)) |
| Users | Cron secret only (the job). Customer (gets the reminder). Admin, Super Admin (breakage report) |
| Release | First |

## 1. Roles and visibility

Same as the page. Role definitions: `docs/msd/PLANNING.md` §1.1.

| Role | Can do | Notes |
|---|---|---|
| Daily job | Mark memberships and units EXPIRED, send reminders, record breakage | Cron secret only. No user role, no UI |
| Customer | Gets the reminder. Sees Active or Expired on My Membership | Never sees the breakage report |
| Super Admin, Admin | See the breakage report | Existing admin reporting. No new screen |
| Vendor | ❌ | A redeem on an expired membership is refused |
| Sales, Support, Marketing | ❌ | |

- The breakage report is Admin and Super Admin only.
- The customer's phone and email are used only by the notification channel that sends the reminder. They never appear in logs, reports or the UI.
- Notification: "Membership expires soon" (7 days before expiry, a `membership-config` value), to the Customer by email or SMS (customers have no in-app notifications). One reminder per membership.

## 2. Flow

1. **Daily job:** at the end date the job marks the membership and its unused units EXPIRED. It does not change RESERVED units.
2. **Redeem-time check:** the redeem check ([qr-redeem](../qr-redeem/qr-redeem.md)) uses the exact same server-side expiry function and rule as the job. An expired membership is refused with "This membership has expired.", even before the job has run, whatever the browser shows.
3. **Reminder:** one per membership, 7 days before expiry, by the approved email or SMS channel.
4. **Breakage:** at expiry, unused value is recorded as breakage and reported to Admin and Super Admin. Never deleted or silently dropped.

Run behaviour:
- Idempotent: a repeat run marks and reminds nothing twice.
- Processes memberships in batches. Batch size from `membership-config`.
- If a run fails partway, the failure is logged and the next run processes the missed records.
- A failed reminder is logged and retried on its own, never blocks expiry, and a retry never creates a second successful reminder.
- The run time is not set here.

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Daily expiry, reminders and breakage | POST | `/internal/jobs/membership-expiry` (new) |

- Guarded by the existing `requireCronSecret` (`x-cron-secret` header), like `/document-reminders`. No user token, no UI.
- Added to `internal-jobs.routes.ts` with a Railway cron entry.
- No new customer, vendor or admin route. The customer reads status from the existing My Membership routes.
- Expiry dates and status are decided on the server, never supplied by the browser.

## 4. Data

| Field | Rule |
|---|---|
| Membership status | ACTIVE → EXPIRED, set by the job and checked at redeem by the same function |
| Unit status | Unused units become EXPIRED with the membership. RESERVED units are not changed here |
| Reminder sent marker | Records that the reminder was sent so a re-run does not send twice. |
| Breakage | The unused units and their value at expiry. |

- Tables: `CustomerMembership` and `MembershipUnit` (new, features 2 and 3), `AuditLog` (existing). No table of its own.
- Config (`membership-config`): the reminder interval (7 days) and the job batch size. No other configurable value.
- Validation (API): end date and status decided by the server. The job and redeem check call the same function. The job accepts only the cron secret.
- Sensitive: phone and email are used only by the notification channel, never logged, reported or shown. The status change is audit logged with old and new status. The reminder is not audit logged.

### Reuse and gaps

| Existing piece | Gap | Change |
|---|---|---|
| `internal-jobs.routes.ts`, `requireCronSecret` | One job only | Add `/membership-expiry` and a Railway cron entry |
| Existing email and SMS channels | No membership templates. No customer in-app notifications. SMS (DLT) templates pending before production | Add the reminder template. Extend `NotificationType` / recipient enums, or send email and SMS only (page 5.2) |
| `AuditLog` | None | Reuse for the status change |
| Existing admin reporting | Membership queries are second release (page 5.2) | Use the existing mechanism, no new screen or system. |
| `content.json` | No expiry text | Add text to the existing file, or use approved notification templates |

## 5. Errors

Same as page section 7, plus:

| Case | Message |
|---|---|
| Redeem on an expired membership | "This membership has expired." |
| Job without a valid cron secret | Refused (existing behaviour) |
| Reminder failed | Logged and retried. Nothing shown to the customer |

## 6. Rules

Must:
1. A daily job marks memberships and their unused units EXPIRED at the end date, leaving RESERVED units alone until the business decides.
2. The job and the redeem-time check use the exact same server-side expiry function. An expired membership is never redeemable.
3. One reminder per membership, 7 days before expiry (interval from `membership-config`), by the approved email or SMS channel.
4. Record unused value as breakage and report it to Admin and Super Admin only, through the existing admin reporting. No new reporting screen or system.
5. The job is protected by `requireCronSecret`, idempotent and batched, logs failures and processes missed records later.
6. Audit log the expiry status change with old and new status.
7. A failed reminder is logged and retried independently, never blocks expiry.
8. All text from the existing `content.json` or approved notification templates.
9. All expiry dates and status decisions are server-side.

Must not:
1. Delete or silently drop unused expired value.
2. Show the breakage report to Customer, Vendor, Marketing, Sales or Support.
3. Decide the breakage storage, report format, job run time or RESERVED-at-expiry handling here.
4. Expose phone or email in logs, reports or the UI.
5. Add customer or admin screens beyond the existing My Membership status.
6. Send more than one reminder per membership, or add other notification events.
7. Add refund or cancellation logic (membership-cancel-refund, spec not written).

## 7. Acceptance criteria

All derived.

| # | Given / When | Then |
|---|---|---|
| 1 | The daily job runs after a membership's end date | Membership and unused units EXPIRED. Customer sees Expired |
| 2 | A vendor scans an expired membership before the job has run | "This membership has expired." |
| 3 | The job and redeem check evaluate the same membership | Same result, same function |
| 4 | A membership is 7 days from expiry | One reminder by email or SMS |
| 5 | The job runs twice on the same day | Nothing marked or sent twice |
| 6 | The reminder interval changes in `membership-config` | Next run uses the new value, no code change |
| 7 | Email or SMS fails | Logged and retried later. Expiry still happens. No duplicate success |
| 8 | A run fails partway | Logged. Next run processes the missed records |
| 9 | A membership expires with unused units | Value recorded as breakage. Nothing deleted |
| 10 | Admin or Super Admin asks for the breakage report | Shown through existing admin reporting |
| 11 | Customer, Vendor, Marketing, Sales or Support asks | Refused |
| 12 | A membership expires | Audit entry with old and new status |
| 13 | The job is called without the cron secret | Refused |
| 14 | A unit is RESERVED when the membership expires | The job does not change it. Rule is open |
| 15 | Any log, report or UI is searched for phone or email | None found |

Open questions for all membership features are listed once in [membership.md](../membership.md), section 11.2.

## 8. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.1 | 2026-12-30 | Documentation cleanup only. No requirement changed |
| 1.0.0 | 2026-12-24 | First spec: daily idempotent batched job, same expiry function at redeem, one reminder 7 days before expiry, breakage recorded and reported to Admin only, audit logged status change, RESERVED handling and report format left open |
