# 07 — Complete Driver Flow (Add Driver to Delete Account)

---

## 9. Driver Flow with Verifier and Notifications

This file puts the whole driver journey in one place, in order: Add Driver, KYC verifier review, going live, and finally Delete Account. It adds no new rules; each step names the file where the detail lives.

### 9.1 Who does what

| Who | Job in this flow |
|---|---|
| **Data Operator** | Adds the driver, saves drafts, registers the driver. Cannot assign a verifier or approve KYC. |
| **Admin** | Creates the Driver User login, assigns the verifier, activates / deactivates / suspends, gives final KYC approval. |
| **KYC Verifier** | Reviews the documents of assigned drivers only, runs Verify DL, raises "Changes requested". Cannot give final approval. |
| **SuperAdmin** (main head) | Everything an Admin does, plus the final decision on Delete Account requests, status override and audit logs. |
| **Driver** | Signs in with phone + SMS OTP, sees own profile and KYC progress, and can raise a Delete Account request. |

(Source: `02_Roles_Permissions.md`.)

### 9.2 The four statuses

Each driver has four separate statuses. One action never changes the others. (Source: `04_Status_State_Impact.md`.)

| Status | Values |
|---|---|
| `onboardingStatus` | Draft, Completed |
| `kycStatus` | KYC pending, Changes requested, KYC Done, Rejected, KYC Done (old), KYC Expire |
| `accountStatus` | Active, Inactive, Suspended, Deleted |
| `registrationFeeStatus` | Unpaid, Paid |

---

## 9.3 Steps from Add Driver to Trip Ready

| # | Step | Who | What happens | Status after | Notification |
|---|---|---|---|---|---|
| 1 | **Lead comes in** | Data Operator (walk-in) or visitor (website) | Walk-in: operator clicks **Add Driver** on `/account/drivers`. Website: visitor submits Name, Phone and Driver Type on `/become-driver`; a draft lead appears with `Source: Website`. | Website lead: onboarding Draft, KYC pending | Visitor sees *"Application submitted successfully. Our operations team will contact you to complete your verification."* |
| 2 | **Fill the 4 categories** | Data Operator | Personal Details, Document Types, Employment Type, Job Preference. **Save draft** can be used any time (needs only First Name and Phone). For a website lead, open **Edit driver**; name, phone and type are already filled. | Draft | Toast: *"Driver lead saved successfully."* |
| 3 | **Save & Register Driver** | Data Operator | All mandatory fields are checked. A duplicate phone or email is rejected (`409 CONTACT_CONFLICT`). | onboarding **Completed**, KYC **KYC pending**, account **Inactive** | Toast: *"Driver lead saved successfully."* |
| 4 | **Create Driver User** | Admin | The driver's phone is linked to a login. The driver can now sign in at `/sign-in` with an SMS OTP and view their progress. | no status change | Toast to Admin: *"Driver login account created successfully."* |
| 5 | **Assign Verifier** | Admin | Admin picks a KYC Verifier. If the driver already has a verifier, a reason is mandatory and the old verifier loses access at once. | KYC **KYC pending** | Verifier: *"A driver has been assigned to you for verification."* On reassign, Admin sees a modal: *"Reason for changing the KYC verifier"* |
| 6 | **Verifier review** | KYC Verifier | Reads the documents, runs **Verify DL**, marks each checklist item, adds notes. A name mismatch is shown as an issue, never matched automatically. | If a document is wrong: KYC **Changes requested**; after correction, back to **KYC pending** | Driver (in-app + SMS): *"Document corrections required for your profile"* |
| 7 | **Final KYC decision** | Admin or SuperAdmin | Only after every checklist item and the DL check have passed. Approve, or reject with a reason. | Approve: KYC **KYC Done**, account **Active** (not yet trip ready: the fee must also be Paid, see step 8). Reject: KYC **Rejected**, account **Inactive** | Driver (in-app + SMS): *"Your KYC is verified."* or *"Your KYC was not approved. See the reason in the app."* |
| 8 | **Trip ready** | System | The driver can use **Go Online** only if all four are true: KYC Done, account Active, fee Paid, Driver User login exists. | — | — |

---

## 9.4 While the driver is working

| Event | KYC after | Account after | What happens |
|---|---|---|---|
| **DL expires** | KYC Done (old) | Inactive | Trips blocked until a renewed DL is uploaded and verified. |
| **PCC expires** | KYC Done (old) | Inactive | Trips blocked until a fresh PCC is verified. |
| **Not renewed for more than 1 day after the expiry date** | KYC Expire | Suspended | App login is frozen. |
| **Misbehave** (complaint or safety misconduct) (Admin or SuperAdmin) | unchanged | Suspended | Immediate suspension with a mandatory reason; valid KYC is kept. |
| **Renewal verified** | KYC Done | Active | Driver can go online again (if fee is Paid). |
| **Activate (after suspension)** (Admin, reason required) | unchanged | Active | Admin clicks Activate on a suspended driver; the driver can work again. |

Notifications for this part (to the driver, in-app + SMS):
- Expiry reminder: *"Your {document} expires on {date}. Upload a renewed copy to keep driving."* (30, 7 and 1 days before expiry)
- Suspended: *"Your driver account is suspended. Contact support."*
- Activated again: *"Your driver account is active again."*

Deactivated or suspended drivers cannot go online. A suspended driver who tries to sign in sees *"Your driver account has been suspended."* (Your original AC-7 text said "deactivated"; update AC-7 if you agree.)

---

## 9.5 Delete Account (the last step)

The driver raises the request. The decision belongs to the SuperAdmin (main head). The account is closed only after trips and dues are settled.

| # | Step | Who | What happens | Notification |
|---|---|---|---|---|
| 1 | **Raise request** | Driver | The driver asks to delete their account from the app. | Driver: *"Your account deletion request has been received."* SuperAdmin: *"A driver has requested account deletion."* |
| 2 | **Settlement check** | System | The request cannot go ahead while any ride is ongoing or any wallet balance is unsettled. | Driver (if blocked): *"Settle your ongoing trips and pending dues to continue with account deletion."* |
| 3 | **Decision** | SuperAdmin | Reviews the request and approves or rejects it. A reason is recorded; the action is written to the audit log. | Driver: *"Your account deletion request was rejected. See the reason in the app."* (if rejected) |
| 4 | **Close and archive** | System | After approval and full settlement, the account is closed and archived. App login stops working. Onboarding, KYC and audit history stay with staff. | Driver: *"Your driver account has been deleted."* |

Status result: account **Deleted**. KYC and fee statuses are not changed. A rejected request leaves the account exactly as it was.

---

## 9.6 Flow at a glance

```
Add Driver (walk-in)  ─┐
                       ├─> Fill 4 categories ─> Save & Register Driver
/become-driver lead  ──┘   (Save draft any time)   KYC pending · Inactive
        │
        ├─> Admin: Create Driver User   (driver can sign in)
        ├─> Admin: Assign Verifier      KYC pending
        │        └─> Verifier: review + Verify DL
        │               ├─ problem ─> Changes requested ─> fixed ─> KYC pending
        │               └─ all pass ─> Admin / SuperAdmin decision
        │                      ├─ Approve ─> KYC Done · Active
        │                      └─ Reject  ─> Rejected · Inactive
        ├─> Fee Paid + Active + KYC Done + login = TRIP READY
        │
        ├─> DL / PCC expiry: reminder ─> date passes ─> KYC Done (old) · Inactive ─> not renewed in 1 day ─> KYC Expire · Suspended
        │        └─> renewed document uploaded + verified ─> KYC Done · Active
        ├─> Misbehave: complaint ─> Admin / SuperAdmin Suspend with reason ─> KYC stays KYC Done · Suspended
        │        └─> Admin Activate with reason ─> Active
        └─> Driver raises Delete Account
                 └─> trips and dues settled? ─> SuperAdmin decides
                        ├─ Approve ─> Deleted (archived)
                        └─ Reject  ─> account unchanged
```

---

## 9.7 All notifications in one table

| # | Trigger | Channel | To | Message |
|---|---|---|---|---|
| 1 | Website application submitted | On-screen banner | Visitor | *"Application submitted successfully. Our operations team will contact you to complete your verification."* |
| 2 | Draft saved / driver registered | Toast (3 s) | Data Operator / Admin | *"Driver lead saved successfully."* |
| 3 | Driver User created | Toast (3 s) | Admin | *"Driver login account created successfully."* |
| 4 | Verifier assigned | In-app | KYC Verifier | *"A driver has been assigned to you for verification."* |
| 5 | Verifier reassigned | Modal (stays until reason submitted) | Admin | *"Reason for changing the KYC verifier"* |
| 6 | Login code | SMS | Driver | *"Your sign-in code is {otp}. It expires in 10 minutes."* |
| 7 | Document issue raised | In-app + SMS | Driver | *"Document corrections required for your profile"* |
| 8 | KYC approved / rejected | In-app + SMS | Driver | *"Your KYC is verified."* / *"Your KYC was not approved. See the reason in the app."* |
| 9 | DL / PCC expiry reminder | In-app + SMS | Driver | *"Your {document} expires on {date}. Upload a renewed copy to keep driving."* |
| 10 | Suspended / activated again | In-app + SMS | Driver | *"Your driver account is suspended. Contact support."* / *"Your driver account is active again."* |
| 11 | Delete request raised | In-app (+ SMS to driver) | Driver; SuperAdmin | *"Your account deletion request has been received."* / *"A driver has requested account deletion."* |
| 12 | Delete blocked by trips or dues | In-app + SMS | Driver | *"Settle your ongoing trips and pending dues to continue with account deletion."* |
| 13 | Delete request rejected | In-app + SMS | Driver | *"Your account deletion request was rejected. See the reason in the app."* |
| 14 | Account deleted | SMS | Driver | *"Your driver account has been deleted."* |

(Rows 1-3, 5 and 7 come from `05_Notifications.md` and the journeys in `01_Feature_Overview_Scope.md`.)

---
*Section 9 of Driver Onboarding FRD | Prepared by Shruti Brijpuriya*
