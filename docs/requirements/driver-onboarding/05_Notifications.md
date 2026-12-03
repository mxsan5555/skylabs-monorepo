# 05 — Notifications

---

## 6. Notifications

| Trigger Event | Channel (Toast / Banner / Email / In-App) | Recipient Role(s) | Title / Subject | Message Copy | Persistence / Dismiss Behavior |
|---|---|---|---|---|---|
| **Driver Draft Saved / Registered** | Toast Notification | Staff (Data Operator / Admin) | `Success` | *"Driver lead saved successfully."* | Auto-dismiss after 3 seconds |
| **Driver User Login Created** | Toast Notification | Staff (Admin) | `Success` | *"Driver login account created successfully."* | Auto-dismiss after 3 seconds |
| **Reassign KYC Verifier** | Modal Popup | Staff (Admin) | `Audit Prompt` | *"Reason for changing the KYC verifier"* | Modal stays open until reason text is submitted |
| **Document Issue Raised by Reviewer** | In-App Message & SMS | Driver | `KYC changes requested` | *"Document corrections required for your profile"* | Stays in Driver Notification inbox until resolved |
| **Website Application Received** | Banner (public form) | Visitor | `Application submitted` | *"Application submitted successfully. Our operations team will contact you to complete your verification."* | Stays until dismissed |
| **Verifier Assigned** | In-App | KYC Verifier | `New KYC assignment` | *"A driver has been assigned to you for verification."* | Stays until the review is opened |
| **Login OTP** | SMS | Driver | `Your login code` | *"Your sign-in code is {otp}. It expires in 10 minutes."* | One-time |
| **KYC Approved / Rejected** | In-App & SMS | Driver | `KYC update` | *"Your KYC is verified."* / *"Your KYC was not approved. See the reason in the app."* | Stays in inbox |
| **DL / PCC Expiry Reminder** | In-App & SMS | Driver | `Document expiring` | *"Your {document} expires on {date}. Upload a renewed copy to keep driving."* | Sent 30, 7 and 1 days before expiry and again before the 24-hour suspension |
| **Delete Request Raised** | In-App (+ SMS to driver) | Driver; SuperAdmin | `Delete request` | *"Your account deletion request has been received."* / *"A driver has requested account deletion."* | Stays until the request is decided |
| **Delete Blocked by Trips or Dues** | In-App & SMS | Driver | `Delete on hold` | *"Settle your ongoing trips and pending dues to continue with account deletion."* | Stays until settled |
| **Delete Request Rejected** | In-App & SMS | Driver | `Delete request update` | *"Your account deletion request was rejected. See the reason in the app."* | Stays in inbox |
| **Account Deleted** | SMS | Driver | `Account closed` | *"Your driver account has been deleted."* | One-time |
| **Account Suspended / Activated** | In-App & SMS | Driver | `Account update` | *"Your driver account is suspended. Contact support."* / *"Your driver account is active again."* | Stays in inbox |

---
*Section 6 of Driver Onboarding FRD | Prepared by Shruti Brijpuriya*
