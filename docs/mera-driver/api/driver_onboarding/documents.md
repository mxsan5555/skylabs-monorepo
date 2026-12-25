# Documents (step 2 of 4)

> Source: design frame only (`screens/design/driver-onboarding/code.html`, Frame 2). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Documents (step 2 of 4) |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Collect the driver's verification documents |
| User role | Signed-in driver applicant |
| Entry point | Next from details |
| Previous screen | Your details |
| Next screen | How you want to work |
| Related features | Sign in, Driver account, Driver support |

## 2. Functional Overview

**Shown on screen:** Driving licence (Uploaded); Police verification (Required); Aadhaar, Photo ID, Vehicle papers (Add); Next disabled.

| User action | Expected behaviour |
|---|---|
| Add / open a row | Upload or replace the file |
| Next: Preferences | Enabled when required documents are present |

## 3. Backend Responsibilities

- Accept and validate files
- Store them privately
- Track status per document

## 4. API Specifications

### Upload document

| Property | Value |
|---|---|
| Status | **Proposed** |
| HTTP Method | POST |
| Endpoint | `/driver/application/documents` |
| Authentication | Required: driver |
| Authorization | Role check; records scoped to the caller |
| Content-Type | multipart/form-data |
| Purpose | Upload or replace one document |

**Headers:** `Authorization: Bearer <accessToken>`, optional `X-Request-Id`

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| type | enum | Yes | `DRIVING_LICENCE`, `POLICE_VERIFICATION`, `AADHAAR`, `PHOTO_ID`, `VEHICLE_PAPERS`, `PHOTO` |
| file | binary | Yes | JPEG, PNG or PDF; proposed limit 10 MB; type checked by content |
| expiresOn | date | For licence | Future date |

**Success response: 201**

```json
{
  "success": true,
  "data": {
    "id": "doc_1",
    "type": "AADHAAR",
    "status": "UPLOADED",
    "uploadedAt": "2026-12-22T09:00:00Z"
  }
}
```

**Error responses:** `VALIDATION_ERROR`, `CONFLICT` (see section 10).

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| Get my application | `GET /driver/application` | [driver_onboarding/details_sections.md](details_sections.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../_shared/data_model.md)): `DriverApplication`, `DriverDocument`.

## 6. Business Logic

1. Check application state and document type.
2. Verify size and real content type, scan for malware.
3. Store under a random key in a private bucket.
4. Insert the new row and supersede the previous one of the same type.
5. Recompute `documentsComplete`.

## 7. Authentication and Security

- Applicant can read and write only their own application.
- Editing is allowed only in `DRAFT` or `CHANGES_REQUESTED`.
- Private storage only; short-lived signed URLs for viewing by the owner and reviewers.
- Strip EXIF metadata; never use the client file name as the storage path.
- Aadhaar: store a masked copy and follow UIDAI storage rules; confirm legally.

Baseline controls: [conventions.md](../_shared/conventions.md).

## 8. Scalability and Performance

- Upload directly to storage with a pre-signed URL if files get large.
- Scan and compress in a background job.

## 9. Third-Party Integrations

- Object storage (provider not specified): private bucket, signed URLs, retry on upload failure.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| File too large | 413 | FILE_TOO_LARGE | Show limit |
| Unsupported type | 415 | UNSUPPORTED_FILE_TYPE | Show allowed types |
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |
| Current state does not allow the action | 409 | CONFLICT | Client reloads the resource |

## 11. Notifications and Background Processing

None.

## 12. Logging and Monitoring

- `application.document.uploaded` (type, size)
- Scan failures

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Pick a file, upload with progress, then refetch the application.
2. On failure keep the row as Add and allow retry.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | POST /driver/application/documents, GET /driver/application |
| Database | Not assessed | Design frame only | DriverApplication, DriverDocument |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not assessed | Design frame only | See section 9 |

## Open Questions / Clarifications Required

- Police verification is marked Required; are the other rows also mandatory?
- Upload screen is not designed (formats, size, front and back).
- Is Vehicle papers needed for drivers without a vehicle?
- Frame 5 mentions a "Photo" document that this list does not have.
