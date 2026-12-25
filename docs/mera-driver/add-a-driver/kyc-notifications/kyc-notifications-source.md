# KYC Notifications: original descriptions

The developer's own words, kept unedited. The working spec is [kyc-notifications.md](kyc-notifications.md).

Confirmed — **Option D**.

The feature will include two dedicated management screens:

1\. **Notification Delivery Log**

- View notification history, delivery status, channel, recipient, attempts, provider response, and failure reason.
- Admin and Super Admin can manually retry failed deliveries.
- Support has read-only access.

2\. **Notification Template Manager**

- Admin and Super Admin can manage English and Hindi templates.
- Support cannot modify templates.
- Templates support reusable variables and language fallback.

## **All six questions are complete**

### **Final decisions — KYC Notifications (#10)**

| Area               | Confirmed decision                                                 |
| ------------------ | ------------------------------------------------------------------ |
| Scope              | Shared notification delivery infrastructure                        |
| Event ownership    | Individual features retain ownership of their business events      |
| Channels           | Email and SMS initially; extensible for in-app later               |
| Providers          | Configurable email and SMS providers                               |
| Templates          | Centrally managed, English and Hindi                               |
| SMS compliance     | Indian DLT registration, approved templates, registered sender IDs |
| Failure handling   | Configurable automatic retries; independent channel tracking       |
| Manual retry       | Admin and Super Admin only                                         |
| Support access     | Read-only delivery logs                                            |
| Management screens | Notification Delivery Log and Template Manager                     |

**Important specification alignment points:**

- Document Expiry currently includes in-app notifications. This conflicts with the initial Email + SMS scope and must be explicitly addressed.
- Existing feature-specific retry and delivery rules must be consolidated or aligned with this shared service, without changing their business-event ownership.
- The notification service must use idempotent delivery and must not resend successful channels.
- DLT registration and provider configuration must be deployment requirements, not hardcoded assumptions.

The requirements for **KYC Notifications (#10)** are now defined.
