---
feature: Documents tab
slug: document-upload
page: Add a Driver (../add-a-driver.md, v2.1.0)
status: Specified
version: 2.1.0
updated: 2026-12-11
roles_source: docs/mera-driver/roles.md (v3.1.0)
---

# Documents tab

Tab 2. Pick a document type. The name fills in automatically. Enter the details the type needs and add 1 or 2 files. A checklist shows what is missing, and a table lists every record. Preferences unlocks when the required set is complete.

| Where | `tab=documents`, after Personal Details is complete |
|---|---|
| Users | Driver, DEO, Sales & Marketing, Admin, Super Admin (upload). KYC Validator (view) |
| Release | First |

## 1. Roles

| Role | View files | Upload / remove |
|---|---|---|
| Driver | Own | `draft`; flagged items on `changes_requested`; change request when active |
| DEO | All, including the Aadhaar image | Same as Driver (enrolling or claiming DEO) |
| Sales & Marketing | All except the Aadhaar image | Same, own enrolments (page Q32) |
| KYC Validator | All | ❌ (decides on the KYC review page) |
| Admin, Super Admin | All | Same as Driver |
| Support, Customer, Contributor | ❌ | ❌ |

Locked for everyone in `submitted` and `under_review`.

Aadhaar visibility, by role only (no stages):

| | Driver (own), DEO, KYC, Admin, Super Admin | Anyone else |
|---|---|---|
| Number | Full | Last 4 |
| Card image | ✅ | ❌ |

The driver never sees the document view history.

Notifications: none for draft uploads. A change on an active driver goes to the KYC Validator ([profile-change-requests](../profile-change-requests/profile-change-requests.md)).

## 2. Flow

1. A checklist by group shows each document as ✓ or ✗, with required ones flagged.
2. Choose the type from one grouped dropdown. The name fills in and can be edited.
3. Enter the details the type needs (4).
4. Add 1 or 2 files (front and back) by upload or camera. Type and size are checked first.
5. Upload with a progress bar. The document appears in the checklist and the table.
6. When the required set is complete, Preferences unlocks.
7. The bottom table shows every record, newest first, with a group filter. Removed records show as "Removed".

## 3. API

| Purpose | Method | Path |
|---|---|---|
| Upload (multipart, idempotency key) | POST | `/drivers/:driverId/documents` |
| List | GET | `/drivers/:driverId/documents` |
| Remove (soft delete) | DELETE | `/drivers/:driverId/documents/:documentId` |
| Open file (5-minute signed URL, audit logged) | GET | `/drivers/:driverId/documents/:documentId/file` |
| Types and required details | GET | `/lookups/document-type` |

Behaviour:
- The API checks the real file type (magic bytes), then stores the file in the private R2 bucket.
- Uploads time out after 60 seconds (other calls after 15). On failure the file stays in memory, with a Retry button.
- Remove checks `updated_at`.
- On an active driver, upload and remove create a KYC change request instead.
- Opening `?tab=documents` too early redirects to `?tab=personal` with "Complete Personal Details first."

## 4. Data

All files: GIF, PNG, PDF or JPG; 1 or 2 files; max 5 MB each.

| Group | Type | Number | Issue | Expiry | Required |
|---|---|---|---|---|---|
| Driving licence | Driving licence | ✅ | ✅ | ✅ | Yes |
| Identity and address | Aadhaar (real card, full 12 digits) | ✅ | | | 1 of Aadhaar, Voter ID, Passport |
| Identity and address | Voter ID | ✅ | | | (same) |
| Identity and address | Passport | ✅ | ✅ | ✅ | (same) |
| Identity | PAN | ✅ | | | No |
| Police verification | Certificate | ✅ | ✅ | ✅ | Yes |
| Health | Vision report, blood report | | ✅ | | No |
| Health | Insurance (health, life or accident) | ✅ policy | ✅ | ✅ | No |
| Education | Any | | | | No |
| Employment | Any | | | | No |
| Bank | Cancelled cheque or passbook | | | | No |

Tables:
- `DriverDocument` (reconcile): group, type, name, number, issue and expiry dates, status (`uploaded`, `under_review`, `approved`, `unapproved`, `removed`), who and when.
- `driver_document_files` (new): side, R2 key, mime type, size, sha256.
- Aadhaar store (new): full number encrypted. `DriverDocument` keeps a reference and the last 4.
- `MasterListItem` (reuse): types and their required details, so a new type is a data change, not code. Add columns if they are missing.
- Remove is a soft delete. The file is kept for audit.
- One active document per type for DL, Aadhaar, Voter ID, Passport, PAN and police. Several allowed for the other types.

Validation (Both = app + API):
- File type by content (API)
- 1 or 2 files of 5 MB or less (Both)
- Required details per type (Both)
- PAN format `ABCDE1234F` (Both)
- DL in Indian format and unique (Both, unique in API)
- Aadhaar has 12 digits (Both)
- Voter ID format `ABC1234567`, Passport format `A1234567` (Both)
- Issue date not in the future, expiry date in the future (Both)
- One active document per single-use type (API)
- Stage locks (API)

Sensitive:
- Aadhaar is encrypted and masked by role.
- ID numbers are masked per page 1.1.
- Signed URLs last 5 minutes. Every upload, view and removal is audit logged.
- No files or ID numbers in browser storage.

## 5. Errors

| Case | Message |
|---|---|
| Fake file type | "This file isn't a valid PDF, JPG, PNG or GIF." |
| More than 2 files | "Add up to 2 files (front and back)." |
| DL already used | "This driving licence is already registered with another driver." |
| Bad PAN | "Enter a valid PAN, for example ABCDE1234F." |
| Type already uploaded | "A driving licence is already uploaded. Remove it to add a new one." |
| Locked in review | "Documents are locked while KYC review is in progress." |
| Tab too early | "Complete Personal Details first." |
| Leaving during upload | "Upload in progress. Leave anyway?" |
| No identity document | "Add an Aadhaar, Voter ID or Passport to continue." |
| Missing dates | "Enter the issue and expiry dates for this document." |
| Unflagged document edited | "Only the documents the KYC Validator flagged can be changed." |

## 6. Rules

Must:
1. Grouped type, auto-filled name, details per type, 1 or 2 files, upload or camera.
2. Expired documents rejected. Real file type checked.
3. Preferences unlocks only on the required set.
4. Changes on an active driver are KYC change requests. The old document stays in use until accepted.
5. If an accepted removal leaves a required document with no valid alternative, KYC becomes `pending`.

Must not:
1. KYC approve or reject actions.
2. View history shown to the driver.
3. Hard delete of files.
4. A second uploader on Personal Details.

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| 1 | Personal incomplete, open `?tab=documents` | Redirect with "Complete Personal Details first." |
| 2 | Dated type missing number or dates | Upload disabled |
| 3 | Expiry date in the past | Blocked |
| 4 | A text file renamed `.jpg` | Rejected by the API |
| 5 | Second driving licence | One-per-type message |
| 6 | DL and police uploaded, no identity document | Preferences disabled |
| 7 | `under_review`, upload or remove attempted | Locked message |
| 8 | DEO, KYC, Admin, Super Admin or the driver views Aadhaar | Full number and image |
| 9 | Any other role views Aadhaar | Last 4, no image |
| 10 | Any file opened | 5-minute signed URL and an audit row |
| 11 | Document removed | Gone from the checklist, "Removed" in the table |
| 12 | Active driver uploads a new DL | KYC change request, old DL still in use |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| 2 | Legal review of full Aadhaar storage (UIDAI). Required before release | 2026-12-04 |
| 3 | Sales & Marketing cannot reopen the Aadhaar image. Keep? (page Q32) | 2026-12-11 |

Claude recommendations (accepted by the developer):
- Malware scan on uploads.
- Strip EXIF GPS from photos.
- A separate secret for the Aadhaar key.
- Verhoeff check on Aadhaar numbers.
- Compress images on the device.

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-04 | First spec |
| 2.0.0 | 2026-12-11 | Developer change list of 12-04 applied, plus the page rework: grouped types, new required set, Aadhaar by role |
| 2.1.0 | 2026-12-11 | Condensed. No requirement changed |

Original description: [document-upload-source.md](document-upload-source.md). Applied change list: [document-upload-changes.md](document-upload-changes.md)
