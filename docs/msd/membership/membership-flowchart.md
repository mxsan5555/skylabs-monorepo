# Membership flowchart

The whole Membership module on one page: the [membership page](./membership.md) and its features. Each block is one feature, numbered as in the page's feature table. Inside a block, read left to right. Open decisions are red dashed boxes and are listed in membership.md section 11.2.

Key points: Diamond, Gold and Silver are customer benefit levels, not vendor grades (Platinum is excluded). Program approval and offer approval are separate. Customers see only live offers.

## Legend

| Colour | Who does the step |
|---|---|
| Blue | Customer or visitor |
| Green | Vendor |
| Amber | Admin or Super Admin |
| Grey | MSD System |
| Purple | Payment Gateway (Razorpay) |
| Red | Refused or hidden |
| Red dashed | Open decision, nothing assumed |

## Flowchart

```mermaid
flowchart TB
    classDef cus fill:#e3f0fb,stroke:#1175bc,color:#0b3a5e;
    classDef ven fill:#e4f4e8,stroke:#007c2b,color:#0b3d1c;
    classDef adm fill:#fff3d6,stroke:#b9770e,color:#5c3a00;
    classDef sys fill:#eeeeee,stroke:#777,color:#222;
    classDef pay fill:#efe5fa,stroke:#6a3fb5,color:#2e1760;
    classDef bad fill:#fbe3e3,stroke:#c0392b,color:#7b1d12;
    classDef open fill:#fde8e8,stroke:#c0392b,stroke-dasharray: 5 3,color:#7b1d12;

    subgraph F1["1. Plan catalog and compare"]
        direction LR
        p1(["Visitor opens /membership"]):::cus --> p2["Pick Coupon or Session"]:::cus
        p2 --> p3["Compare Diamond, Gold, Silver: price, validity, benefits, vendor count"]:::cus
        p3 --> p4["Open plan detail"]:::cus --> p5{"Signed in?"}:::sys
        p5 -- Yes --> p6(["Buy now: go to checkout"]):::cus
        p5 -- No --> p7["Sign in, then back to checkout"]:::cus
    end

    subgraph F2["2. Membership purchase"]
        direction LR
        q1["Checkout: plan, price, validity, terms. No shipping"]:::cus --> q2["Accept terms and pay"]:::cus
        q2 --> q3["Order PENDING_PAYMENT with a frozen plan copy"]:::sys --> q4{"Razorpay payment verified?"}:::pay
        q4 -- Yes --> q5["Order CONFIRMED, membership ACTIVE, units created"]:::sys --> q6(["Confirmation page, email or SMS"]):::sys
        q4 -- No --> q7["Retry on the same order"]:::cus
    end

    subgraph F3["3. My Membership"]
        direction LR
        m1["Active and Expired tabs"]:::cus --> m2["Open a membership: units by status, history"]:::cus
        m2 --> m3["Pick a live offer for the plan"]:::cus --> m4["Open QR: short-lived, only the latest works"]:::cus
        m4 --> m5(["Screen shows Reserved, then Used"]):::cus
    end

    subgraph F4["4. Vendor onboarding"]
        direction LR
        v1(["Vendor reads the program intro and terms"]):::ven --> v2["Apply to join"]:::ven
        v2 --> v3["Admin and Super Admin notified"]:::sys --> v4{"Admin decides"}:::adm
        v4 -- Approve --> v5["APPROVED. No offer is live yet"]:::sys
        v4 -- Reject with reason --> v6["REJECTED. Vendor may apply again"]:::ven
        v5 -.-> v7["Admin can suspend with a reason, then re-activate"]:::adm
    end

    subgraph F5["5. Vendor plan offers and review"]
        direction LR
        o1["Vendor creates an offer: plan, deal, service, branches"]:::ven --> o2["Submit for review"]:::ven --> o3{"Admin reviews"}:::adm
        o3 -- Approve --> o4{"Live? Switched on, deal active, branch open, vendor approved"}:::sys
        o3 -- Reject with reason --> o8["Vendor fixes and resubmits"]:::ven
        o4 -- Yes --> o6["Shown to customers for its own plan"]:::sys
        o4 -- No --> o7["Hidden from customers"]:::bad
        o6 -.-> o9["Edit plan, deal, service or branches: back to review. Admin can suspend an offer"]:::adm
    end

    subgraph F6["6. Eligible offers finder"]
        direction LR
        f1(["Visitor or holder opens the finder"]):::cus --> f2["Filter: plan, city, distance, service, vendor"]:::cus
        f2 --> f3{"Live offers found?"}:::sys
        f3 -- Yes --> f4["List or map of vendors, branches, offers"]:::cus --> f5["Holder taps Use this offer: go to My Membership"]:::cus
        f3 -- No --> f6["Empty message: try another city or plan"]:::cus
    end

    subgraph F7["7. QR redeem"]
        direction LR
        r1["Vendor scans the QR: signed in, approved"]:::ven --> r2{"Checks: membership active, vendor approved, offer live and in the unit's plan, branch and service match, unit available"}:::sys
        r2 -- Yes --> r3["Unit RESERVED. Service starts. No customer OTP"]:::sys --> r4["Vendor marks it finished"]:::ven
        r4 --> r5(["Unit USED. Redemption saved. Earning on hold"]):::sys
        r2 -- No --> r6["Refused with a message. Unit stays available"]:::bad
    end

    subgraph F8["8. Vendor earnings and settlement"]
        direction LR
        e1["Earning on hold"]:::sys --> e2{"Hold ended?"}:::sys
        e2 -- Yes --> e3["Payable. Vendor gets one notice"]:::sys --> e4["Vendor views own earnings"]:::ven
        e3 --> e5["Super Admin releases payout: only payable earnings"]:::adm --> e6(["Paid"]):::sys
        e2 -- No --> e7["OPEN: hold rule, amount, commission, payout cycle"]:::open
        e5 -.-> e8["Corrections are separate adjustment rows"]:::sys
    end

    subgraph F9["9. Expiry"]
        direction LR
        x1["Daily job"]:::sys --> x2{"End date reached?"}:::sys
        x2 -- Yes --> x3["Membership and unused units EXPIRED"]:::sys --> x4["Unused value recorded as breakage. Admin report only"]:::adm
        x1 --> x5["7 days before expiry: one reminder by email or SMS"]:::sys
        x3 -.-> x6["Same expiry check at every scan: expired is refused"]:::bad
    end

    subgraph F10["10 to 12. Second release"]
        direction LR
        s1["10. Admin plan management and policies"]:::adm ~~~ s2["11. Admin dashboard, memberships and redemptions lists"]:::adm
        s2 ~~~ s3["12. Cancellation, refund, complaints. Vendor suspended: refund unused units. Amount rule OPEN"]:::open
    end

    F1 ~~~ F2 ~~~ F3 ~~~ F4 ~~~ F5 ~~~ F6 ~~~ F7 ~~~ F8 ~~~ F9 ~~~ F10
```

## What each feature covers

| # | Feature | Spec | Main rules |
|---|---|---|---|
| 1 | Plan catalog and compare | [plan-catalog](./plan-catalog/plan-catalog.md) | Public page. One model at a time, kept in the URL. Compare only inside one model. A customer who already holds the plan sees a note and can still buy. No active plans shows an empty message |
| 2 | Membership purchase | [membership-purchase](./membership-purchase/membership-purchase.md) | Online payment only. A double tap or retry reuses the open unpaid order. The membership exists only after payment is verified. Every purchase is a new membership |
| 3 | My Membership | [my-membership](./my-membership/my-membership.md) | Own data only. Only the latest QR works. A QR is issued only for an available unit of an active membership |
| 4 | Vendor onboarding | [vendor-onboarding](./vendor-onboarding/vendor-onboarding.md) | Any vendor can apply, once per vendor. Reject and suspend need a reason. A suspended vendor leaves the finder and cannot redeem |
| 5 | Vendor plan offers and review | [vendor-plan-offers](./vendor-plan-offers/vendor-plan-offers.md) | Statuses: draft, pending review, approved, rejected, suspended. A vendor can offer under several tiers. A higher tier cannot use lower-tier offers |
| 6 | Eligible offers finder | [eligible-vendors](./eligible-vendors/eligible-vendors.md) | Shows live offers only, never pending, rejected or suspended ones. State is kept in the URL. Units stay valid in any city |
| 7 | QR redeem | [qr-redeem](./qr-redeem/qr-redeem.md) | One atomic lock, so two scans cannot both succeed. Verify and finish are idempotent. Vendor never sees the customer's phone, email or plan price |
| 8 | Vendor earnings and settlement | [vendor-earnings](./vendor-earnings/vendor-earnings.md) | The vendor is paid per redemption, never at purchase. A payout takes only payable earnings and never twice. Amount, commission and hold rule are open |
| 9 | Expiry | [membership-expiry](./membership-expiry/membership-expiry.md) | Validity starts at payment confirmation. The job is idempotent and batched. Breakage is never deleted |
| 10 to 12 | Admin plan management, admin overview, cancellation and refund | Specs not written | Plans are seeded and refunds use the existing flow until these ship |

The blocks are in the page's feature order, not strict time order. The real order for a customer is: a vendor joins (4) and gets offers approved (5), the customer buys (1, 2) and uses the membership (3, 6, 7), then the vendor is paid (8) and the membership expires (9).
