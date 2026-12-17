---
title: Roles and permissions
status: Confirmed (Vendor and Company permissions TBD)
version: 3.2.0
created: 2026-12-03
updated: 2026-12-11
---

# Roles and permissions

Single source of truth for every role in the Mera Driver application.

## How this file is used

- This file holds only three things: the roles, the purpose of each role, and what each role can and cannot do to every other role (CRUD, export, change status).
- Page and feature details (fields, documents, payments, notifications, workflows) never go here. They go in `docs/mera-driver/<page>/<page>.md` or `docs/mera-driver/<page>/<feature>/<feature>.md`.
- Every page and feature spec links here instead of redefining roles.
- Role keys are the exact keys for rows in the `Role` table (Prisma, `mera_driver` database) and for API permission checks. Renaming a key needs a data migration.
- This is the phase 1 version. When anything changes: bump `version`, add a changelog row, and update every spec, API schema and permission seed that uses it.

## 1. Roles

| # | Role | Key | Type | Purpose |
|---|---|---|---|---|
| 1 | Driver | `driver` | External | Does the jobs assigned by customers, Admin or Support. |
| 2 | Customer | `customer` | External | Searches for and books drivers on the website or mobile app. |
| 3 | Data Entry Operator | `data_entry_operator` | Internal | Enrols drivers and helps them complete their application. |
| 4 | Sales & Marketing | `sales_marketing` | Internal | Enrols drivers from the field. |
| 5 | KYC Validator | `kyc_validator` | Internal | Verifies drivers before they can work. |
| 6 | Admin | `admin` | Internal | Runs daily operations and manages users and staff. |
| 7 | Super Admin | `super_admin` | Internal | Has full control of the whole system, including Admins. |
| 8 | Support | `support` | Internal | Helps drivers and customers and creates jobs for drivers. |
| 9 | Contributor | `contributor` | Internal | Creates static website pages. Has no access to user records. |
| 10 | Vendor | `vendor` | External | Brings drivers in bulk. |
| 11 | Company | `company` | External | Requests drivers in bulk for its own business. |

## 2. Legend

| Symbol | Meaning |
|---|---|
| ✅ | Allowed on all records of that role |
| Own | Only the user's own record |
| Mine | Only records this user brought in |
| Partial | Only some fields or actions. The page or feature spec defines which |
| Own, Partial | Own profile only, except the email and phone used for login. To change those, the user sends a request to Admin (Super Admin for an Admin) |
| TBD | Not decided yet |
| ❌ | Not allowed |

**Change status** means activate, deactivate or suspend the account. **KYC status only** means the role can change KYC status (for example under review, changes requested, approved, unapproved) but never the account status. **Forward for KYC** means the role can send a driver's application to KYC review and choose the KYC Validator, but never set a KYC decision or the account status. **Accept minor changes** means the role can accept or reject a driver's non-KYC profile changes, but never its own changes.

## 3. Role impact tables

Each table shows one role as the **target** and what every role (rows) can do to it.

Customers always create their own account. No internal role creates a customer.

### 3.1 Driver

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | Own | Own | Own | ❌ | Own | ❌ |
| Customer | Partial | ❌ | ❌ | ❌ | ❌ | ❌ |
| Data Entry Operator | Partial | ✅ | Partial | ❌ | ❌ | Forward for KYC, accept minor changes |
| Sales & Marketing | Partial | ✅ | Partial | ❌ | Mine | Forward for KYC |
| KYC Validator | ✅ | ❌ | ❌ | ❌ | ❌ | KYC status only |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Super Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Support | Partial | ❌ | Partial | ❌ | ❌ | ❌ |
| Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.2 Customer

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | Partial | ❌ | ❌ | ❌ | ❌ | ❌ |
| Customer | Own | Own | Own | ❌ | Own | ❌ |
| Data Entry Operator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Sales & Marketing | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| KYC Validator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Super Admin | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Support | Partial | ❌ | ❌ | ❌ | ❌ | ❌ |
| Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.3 Data Entry Operator

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Customer | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Data Entry Operator | Own | ❌ | Own, Partial | ❌ | ❌ | ❌ |
| Sales & Marketing | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| KYC Validator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Super Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Support | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.4 Sales & Marketing

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Customer | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Data Entry Operator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Sales & Marketing | Own | ❌ | Own, Partial | ❌ | ❌ | ❌ |
| KYC Validator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Super Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Support | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.5 KYC Validator

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Customer | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Data Entry Operator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Sales & Marketing | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| KYC Validator | Own | ❌ | Own, Partial | ❌ | ❌ | ❌ |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Super Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Support | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.6 Admin

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Customer | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Data Entry Operator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Sales & Marketing | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| KYC Validator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | Own | ❌ | Own, Partial | ❌ | ❌ | ❌ |
| Super Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Support | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.7 Super Admin

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Customer | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Data Entry Operator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Sales & Marketing | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| KYC Validator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Super Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Support | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.8 Support

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Customer | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Data Entry Operator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Sales & Marketing | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| KYC Validator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Super Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Support | Own | ❌ | Own, Partial | ❌ | ❌ | ❌ |
| Contributor | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.9 Contributor

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Customer | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Data Entry Operator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Sales & Marketing | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| KYC Validator | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Super Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Support | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Contributor | Own | ❌ | Own, Partial | ❌ | ❌ | ❌ |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.10 Vendor

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | TBD | TBD | TBD | TBD | TBD | TBD |
| Customer | TBD | TBD | TBD | TBD | TBD | TBD |
| Data Entry Operator | TBD | TBD | TBD | TBD | TBD | TBD |
| Sales & Marketing | TBD | TBD | TBD | TBD | TBD | TBD |
| KYC Validator | TBD | TBD | TBD | TBD | TBD | TBD |
| Admin | TBD | TBD | TBD | TBD | TBD | TBD |
| Super Admin | TBD | TBD | TBD | TBD | TBD | TBD |
| Support | TBD | TBD | TBD | TBD | TBD | TBD |
| Contributor | TBD | TBD | TBD | TBD | TBD | TBD |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

### 3.11 Company

| Acting role | View | Create | Edit | Delete | Export | Change status |
|---|---|---|---|---|---|---|
| Driver | TBD | TBD | TBD | TBD | TBD | TBD |
| Customer | TBD | TBD | TBD | TBD | TBD | TBD |
| Data Entry Operator | TBD | TBD | TBD | TBD | TBD | TBD |
| Sales & Marketing | TBD | TBD | TBD | TBD | TBD | TBD |
| KYC Validator | TBD | TBD | TBD | TBD | TBD | TBD |
| Admin | TBD | TBD | TBD | TBD | TBD | TBD |
| Super Admin | TBD | TBD | TBD | TBD | TBD | TBD |
| Support | TBD | TBD | TBD | TBD | TBD | TBD |
| Contributor | TBD | TBD | TBD | TBD | TBD | TBD |
| Vendor | TBD | TBD | TBD | TBD | TBD | TBD |
| Company | TBD | TBD | TBD | TBD | TBD | TBD |

## 4. Changelog

| Version | Date | Change |
|---|---|---|
| 0.1.0 | 2026-12-03 | First draft with 9 roles. |
| 0.2.0 | 2026-12-03 | One impact table per role. |
| 0.3.0 | 2026-12-03 | Defined Contributor. |
| 1.0.0 | 2026-12-03 | Confirmed by developer. |
| 1.1.0 | 2026-12-03 | Added role descriptions and usage rules. |
| 2.0.0 | 2026-12-03 | Simplified to roles, purpose and CRUD only. Removed all page and feature details. |
| 2.1.0 | 2026-12-03 | KYC Validator changes KYC status only. Account status (active, deactivated, suspended) stays with Admin and Super Admin. |
| 3.0.0 | 2026-12-04 | Added Vendor and Company (permissions TBD). Customers create their own account only; Sales & Marketing, Admin and Super Admin cannot create customers, and Sales & Marketing has no customer access. Staff and Contributor self-edit is partial: login email and phone change only through a request to Admin. Driver and Customer cannot see Support records. |
| 3.1.0 | 2026-12-11 | Data Entry Operator and Sales & Marketing can forward a driver for KYC. Data Entry Operator can accept a driver's minor profile changes. Both terms added to the legend. |
| 3.2.0 | 2026-12-11 | Support can view customers partially but cannot edit them. |
