# Driver rating after a trip: original description

The developer's own words, kept unedited. The working spec is [driver-rating.md](driver-rating.md).

`customer-source.md` has no text about ratings. The developer chose to use the description in the Customer page spec ([customer.md](../customer.md), v1.10.0):

- Rating fields: stars 1 to 5 (required) and a comment. Completed bookings only, once per booking.
- API: `POST /bookings/:bookingId/rating` (Customer). Table: `driver_ratings`.
- Page rule: "Rate the driver after a completed trip."

Answers given during /feature questions:

- "Yes, correct page and name, use the page description1"
- "Same as page, no new roles"
- "1. yes, all first release 2. no limit 3. no 4. no"
- "Same as proposed, no changes"
- "1) yes 2) no 3) no 4) no"
- "Both lists are correct"
- "no reuse"
- "write"
