# Driver support

> Source: design frame only (`screens/design/driver/code.html`, Frame 8). Existing code and requirement documents were **not** consulted. Every API and model here is **Proposed**. Values on the frame (names, amounts, times) are sample data.

## 1. Screen Information

| Item | Detail |
|---|---|
| Screen name | Driver support |
| Application | Driver |
| Route / URL | Not specified by the design |
| Purpose | Search help, read FAQs and raise a request |
| User role | Approved driver |
| Entry point | Account > Support, or Contact Support |
| Previous screen | Driver account |
| Next screen | Help article or ticket (not designed) |
| Related features | Customer support |

## 2. Functional Overview

**Shown on screen:** Search, topic cards, last trip problem prompt, common questions, Message Support.

| User action | Expected behaviour |
|---|---|
| Search / topic | List matching articles |
| Open question | Show answer |
| Get help | Start a ticket for the last trip |
| Message Support | Start a general ticket |

## 3. Backend Responsibilities

- Serve help content per audience
- Create and list tickets

## 4. API Specifications

### Shared APIs used by this screen

| API | Method and endpoint | Specified in |
|---|---|---|
| List help articles | `GET /help/articles` | [customer/support/support.md](../../customer/support/support.md) |
| Help article | `GET /help/articles/:slug` | [customer/support/support.md](../../customer/support/support.md) |
| Report a problem | `POST /support/tickets` | [customer/support/support.md](../../customer/support/support.md) |

## 5. Database Schema

Models (full fields, keys, indexes and enums in [data_model.md](../../_shared/data_model.md)): `HelpArticle`, `SupportTicket`.

## 6. Business Logic

1. Filter articles by audience `DRIVER`.
2. Get help pre-fills the most recent booking.

## 7. Authentication and Security

- A ticket may reference only the driver's own booking.

Baseline controls: [conventions.md](../../_shared/conventions.md).

## 8. Scalability and Performance

- Cache published articles.

## 9. Third-Party Integrations

None.

## 10. Error Handling

| Scenario | HTTP | Error code | Expected behaviour |
|---|---|---|---|
| Unexpected failure | 500 | INTERNAL_ERROR | Log with request ID, safe message |
| Input fails validation | 400 | VALIDATION_ERROR | Return field errors |
| Token missing or expired | 401 | UNAUTHORIZED | Reject; client refreshes or signs in |
| Wrong role or account state | 403 | FORBIDDEN | Reject access |

## 11. Notifications and Background Processing

- Ticket created: acknowledgement; alert to support.

## 12. Logging and Monitoring

Request log only (request ID, user ID, status, latency).

Never log: tokens, OTPs, trip codes, full phone numbers, bank or identity numbers.

## 13. Frontend-Backend Integration

1. Load FAQs, search with debounce.
2. Open ticket form with the booking ID when Get help is used.

## 14. Implementation Status and Gap Analysis

The codebase was not inspected (screen-only scope), so nothing is claimed as implemented.

| Component | Current status | Evidence | Required work |
|---|---|---|---|
| API | Not assessed | Design frame only | GET /help/articles, GET /help/articles/:slug, POST /support/tickets |
| Database | Not assessed | Design frame only | HelpArticle, SupportTicket |
| Validation | Not assessed | Design frame only | Rules in section 4 |
| Security | Not assessed | Design frame only | Controls in section 7 |
| Integration | Not Required | Design frame only | None |

## Open Questions / Clarifications Required

- Is Message Support a chat or a ticket form? Neither is designed.
