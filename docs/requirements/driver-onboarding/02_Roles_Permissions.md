# 02 — Roles & Permissions

---

## 3. Roles & Permissions

This section outlines role-based access control (RBAC) across the Driver Onboarding wizard, registry table, and operational actions:

| Role Name | Access Level | Description | Key Capabilities |
|---|---|---|---|
| **Data Operator** | Create, Read, Edit (Drafts & Forms) | Front-desk hub staff entering driver details | • View `/account/drivers` (`drivers:view`)<br>• Launch and fill "Add Driver" form across 4 categories (`drivers:create`)<br>• Save progress via "Save draft"<br>• Register walk-in drivers via "Save & Register Driver"<br>• Edit driver records they onboard (`drivers:edit`)<br>• No final approval, no verifier assignment |
| **Admin** | Read, Write, Action (Operational Management) | Operational Hub Manager | • All Data Operator capabilities<br>• Generate driver app login credentials via **"Create Driver User"**<br>• Allocate compliance tasks to staff via **"Assign Verifier"** (`drivers:assign`)<br>• Activate, Deactivate and Suspend driver records (`drivers:status_change`)<br>• Give final KYC approval or rejection (`drivers:approve`) |
| **SuperAdmin** | Full Control (Governance & Overrides) | Platform Compliance Head | • All Admin capabilities<br>• Status override<br>• Decide Delete Account requests raised by drivers: approve or reject with a reason; delete / archive driver accounts (`drivers:delete`)<br>• View system audit logs and reassignment history |
| **KYC Verifier** (`KYC Verification` in the RBAC role list) | Read, Review (Compliance Officer) | Verification specialist | • Access to assigned drivers only; read uploaded driver documents<br>• Run **Verify DL** and mark each checklist item pass or fail<br>• Raise "Changes requested" and add compliance review notes<br>• Cannot give final approval |
| **Driver (End-User)** | Read own data | Walk-in / Registered Driver | • Log in to the Driver app (`/sign-in`) using registered phone & SMS OTP<br>• View own onboarding profile, documents and KYC progress; no edit of KYC or status fields<br>• Raise a **Delete Account** request for their own account; SuperAdmin decides, and it completes only after trips and dues are settled |

---
*Section 3 of Driver Onboarding FRD | Prepared by Shruti Brijpuriya*
