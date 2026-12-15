---
title: Changes to the Documents tab spec
target: document-upload.md (v1.0.0)
target_version_after: 1.1.0 (applied in 2.0.0)
status: Applied 2026-12-11 in document-upload v2.0.0. Sales & Marketing removal and the health and education errors superseded by the page v2.0.0 rework
created: 2026-12-04
roles_source: docs/mera-driver/roles.md (v3.0.0)
---

# Changes to the Documents tab spec

Change list from the developer's review of [document-upload.md](document-upload.md). Apply these to the spec, then bump it to 1.1.0. Roles are defined only in [roles.md](../../roles.md).

Decisions behind the changes:

- Sales & Marketing has no role in this tab. It is removed everywhere.
- Aadhaar visibility has no stages. The same rule applies before and after KYC approval, for the number and the image.
- Aadhaar is masked for everyone except the Driver (own), Data Entry Operator, KYC Validator, Admin and Super Admin. Those five see the full number and the image.

## 1. Overview

| # | Current | Change |
|---|---|---|
| 1.1 | Users: "Driver, Data Entry Operator, Sales & Marketing, Admin, Super Admin (upload); KYC Validator (view)" | Remove Sales & Marketing. Answer to the review question: Sales & Marketing has no role in document upload. |

## 2. Roles

| # | Section | Current | Change |
|---|---|---|---|
| 2.1 | 2.1 Role table | Sales & Marketing row (view any time except the Aadhaar image, upload and remove in draft) | Delete the whole row. |
| 2.2 | 2.2 Field visibility | Two-stage table (before and after KYC approval) with Last 4 for DEO, Sales & Marketing, KYC, Admin and Super Admin after approval; image hidden from DEO and Admin | Replace with one table, no stages (below). |
| 2.3 | 2.3 Roles affected without using the feature | None | No change. Reviewed, correct. |

New 2.2 table:

| Data | Driver | DEO | KYC Validator | Admin | Super Admin | Anyone else |
|---|---|---|---|---|---|---|
| Aadhaar number | Full (own) | Full | Full | Full | Full | Masked, last 4 only |
| Aadhaar card image | ✅ (own) | ✅ | ✅ | ✅ | ✅ | ❌ |

Also change the DEO row in 2.1: remove "except the Aadhaar image".

## 3 and 4. Feature breakdown, API and routing

No change. Reviewed, correct (3, 4.1, 4.2, 4.3).

## 5. Data

| # | Section | Current | Change |
|---|---|---|---|
| 5.1 | 5.1 Fields | Electricity bill, Ration card, Water bill each show "At least 1 address proof" | Keep the number column as ❌. Reword the Mandatory column so none of the three is mandatory on its own: "Optional. One of Aadhaar, electricity bill, ration card or water bill is enough." Do the same for Aadhaar. Also reword the mandatory-set sentence in section 3 to match. |
| 5.2 | 5.2 `MasterListItem` row ("Existing: check") | Purpose given in one line | Add a plain explanation: the `MasterListItem` table is the lookup list that holds document categories, types and which details each type needs (number, issue date, expiry date). The app and API read the rules from it, so a new document type needs a data change, not a code change. Replace "check" with a decision: reuse the existing table, add the required-details columns if missing. |
| 5.3 | 5.3 Validation, column "Where" | Values "Both" and "API" | Add a legend: **Both** = checked in the Angular app (quick feedback) and again in the API (the real check). **API** = checked only in the API. |
| 5.4 | 5.4 Sensitive data, Aadhaar rows | "masked by role and stage (2.2)" | Change to "masked by role (2.2)". Remove stage wording. |

## 6. Error handling

Add these feature cases. Source for each: Developer.

| Case | What the user sees |
|---|---|
| Health certificate without issue date | "Enter the issue date of the health certificate." |
| Health document with a file that is not allowed or too large | "Upload the health certificate as PDF, JPG, PNG or GIF, up to 5 MB." |
| Health certificate missing when finishing the tab | "Upload the health certificate to continue." |
| No education document uploaded | "Add at least 1 education document (10th, 12th or other)." |
| Education document with a file that is not allowed or too large | "Upload the education document as PDF, JPG, PNG or GIF, up to 5 MB." |

Update the error count in 9 (row 8) and in 11 (Error handling): "8 feature cases" becomes "13 feature cases".

## 7. Must have / must not have

| # | Current | Change |
|---|---|---|
| 7.1 item 9 | "masked by role and stage, for both number and image" | "Full Aadhaar number stored encrypted. Masked for every role except Driver (own), DEO, KYC Validator, Admin and Super Admin, who see the full number and the image." |
| 7.1 item 6 | "Upload and remove in draft for whoever creates the application" | Check for Sales & Marketing wording; none expected. Creator in draft is the DEO or Admin or Super Admin. |
| 7.1 new item | n/a | If an active driver removes a mandatory document, KYC goes back to `pending` (from open question 1). |

7.2 and 8, 9, 11: no change, except 9 row 6 and row 1 (see 10), and the 11 Frontend line "Aadhaar masking in UI" is kept.

## 10. Conflicts with the page

| # | Current | Change |
|---|---|---|
| 10.1 | "DEO and Sales & Marketing view files any time; page 2.2 said 'Uploaded / missing'" | "DEO views files any time, including the Aadhaar image; page 2.2 said 'Uploaded / missing'. Sales & Marketing has no access to this tab." Update the add-a-driver page spec to match. |
| 10.2 | "masked by role and stage" | "masked by role" |
| 10.3 to 10.7 | | No change. |

## 12. Acceptance criteria

| # | Current | Change |
|---|---|---|
| 12.8 | "A Data Entry Operator views an Aadhaar document: image cannot be opened; number shows last 4 only." The review marked this correct, but it contradicts the new Aadhaar rule. | Replace: "Given a Data Entry Operator, when they view an Aadhaar document, then the full number and the image are shown." Please confirm this replacement. |
| 12.9 | "KYC approved, any role views Aadhaar: only the driver sees the full number; only the driver and KYC Validator can open the image" | Replace: "Given any stage, when a Driver (own), DEO, KYC Validator, Admin or Super Admin views Aadhaar, then the full number and image are shown. Any other role sees the last 4 digits and cannot open the image." |
| 12.12 (new) | n/a | Health certificate without issue date: upload blocked with the issue-date message. |
| 12.13 (new) | n/a | No education document: Preferences stays disabled and the education message is shown. |
| 12.14 (new) | n/a | Sales & Marketing opens `?tab=documents`: access denied. |
| 12.1 to 12.7, 12.10, 12.11 | | No change. |

## 13. New linking questions for the page

Answer to question 1: Yes. Aadhaar is masked by role only. Driver (own), DEO, KYC Validator, Admin and Super Admin see the full number and image. Everyone else sees the last 4 digits and no image. Mark the question as answered.

## 14. Claude recommendations

All five accepted by the developer. Change status from "Proposed" to "Accepted" for rows 1 to 5.

## 15. Open questions

| # | Answer | Change |
|---|---|---|
| 1 | Yes: KYC goes back to `pending` when an active driver removes a mandatory document. | Close. Move into 7.1 (see above) and into the page's KYC rules. |
| 2 | Yes: legal review is required. | Keep open as an action, owner Developer. Mark "Required before release". |

## 16. Changelog

Add a row:

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2026-12-04 | Removed Sales & Marketing. Aadhaar visibility by role only (no stages). Clarified address proofs, `MasterListItem` and "Both". Added health and education errors. Accepted 5 recommendations. Closed open question 1. |

## Reviewed, no change

Section 2.3, 3, 4.1, 4.2, 4.3, 8, 9 (except as listed), 11 (except as listed).
