# MyTherapist chat (msd)

One-page guide to the MyTherapist chatbot on the msd storefront: what it does, how it is built,
how to run it and how to test it. Created 2026-12-15.

## 1. What it is

A floating chat assistant ("MyTherapist") that answers questions about MySpaDeal (deals, bookings,
payments). It is an AI service that is **hosted outside this repo**; msd only provides the chat
window and talks to the service directly from the browser.

| | |
|---|---|
| Who sees it | **Signed-in users only** (customers, members, staff). Signed-out visitors see no chat button. |
| Where it shows | Every storefront page (inside `PublicLayout`). Not inside the `/account/*` console. |
| Where the answers come from | `https://smebuzz.com/chatbots/api/myspadeal/*` (set by `VITE_CHAT_API_URL`). |
| Our backend involved | None. `msd-api` is not called and no msd token or cookie is sent to the chat service. |

## 2. The chat service API

Base: `${VITE_CHAT_API_URL}/api/myspadeal` (default `https://smebuzz.com/chatbots`). CORS is open.

| Call | Purpose | Body → Response |
|---|---|---|
| `POST /session` | Start a conversation | none → `{ session_id }` |
| `POST /chat` | Send a message | `{ session_id, message (1–8000 chars) }` → `{ session_id, reply }` |
| `GET /chat/{session_id}` | Read the conversation | → `{ session_id, messages: [{ role: "user" \| "assistant", content }] }` |
| `DELETE /chat/{session_id}` | End and delete it | → `{ session_id, deleted: true }` |
| `GET /debug`, `POST /refresh` | Inspect or re-crawl the site knowledge | Need an `X-Admin-Token` header. **Not used by msd**: a token in the browser bundle would be public. |

Notes seen on the live service: an unknown or deleted session returns `messages: []` (not an
error); omitting `session_id` in `/chat` starts a new session.

## 3. How it works

1. The user opens the chat. If a saved session exists, the history is loaded with `GET /chat/{id}`.
2. The first message creates a session (`POST /session`), then `POST /chat` returns the reply.
3. The session id is saved in `localStorage` (`msd_mytherapist_chat`) with the user's id, so a
   page reload keeps the conversation.
4. **New chat** deletes the session (`DELETE`) and clears the window.
5. When the user signs out, or a different user signs in, the old session is deleted and the
   saved id is cleared. One user never sees another user's chat.

Failures show an in-chat message with **Retry**: offline, timeout (30 s), too many requests
(429), service down (5xx), anything else.

## 4. Files

| File | Role |
|---|---|
| `apps/msd/src/api/mytherapist.ts` | The four calls above, timeout and typed errors (`ChatRequestError`). |
| `apps/msd/src/hooks/use-mytherapist-chat.ts` | Messages, typing state, session save/restore, retry, new chat. |
| `apps/msd/src/app/components/mytherapist-chat/` | `mytherapist-chat.tsx` (launcher + window, all shared-ui parts), `message-text.tsx` (safe links, emails, bold), `mytherapist-chat.css`. |
| `apps/msd/src/app/layouts/public-layout.tsx` | Mounts the component once. |
| `apps/msd/src/content.json` → `myTherapist` | All visible copy and the quick questions. |
| `apps/msd/.env.example` | `VITE_CHAT_API_URL`. |

## 5. Rules the code follows

- **Safe rendering.** Replies render as React text, never as HTML. Only `http:` and `https:`
  links become links (`rel="noopener noreferrer nofollow"`, new tab); `javascript:`, `data:` and
  similar stay plain text. Emails become `mailto:` links.
- **Components.** Everything interactive comes from shared-ui: `md-fab` launcher, `sky-card`
  window, `md-icon-button` / `md-text-button` for Close, New chat and Retry, `sky-action-field`
  (text field with its Send button, 1000-character limit through its `maxlength` option),
  `md-suggestion-chip` quick questions, `md-circular-progress` while waiting, `md-divider`. Only the
  message bubbles are app markup.
- **Design.** Material 3 tokens only (no hex), 60/30/10: window on `surface`, replies on
  `surface-container`, your messages on `secondary-container`, `primary` only for actions.
- **Accessibility.** Dialog with a label, message list is a polite `role="log"`, typing is a
  `role="status"`, Escape closes and returns focus to the button, animation stops under reduced
  motion.
- **Phones.** The button sits above the bottom tab bar; the window is full-screen under 600 px.
- **Prerender.** Nothing renders on the server (`useHydrated`), so prerendered pages are unchanged.

## 6. Run and test

```bash
npx nx serve msd                                  # chat button appears after sign-in
npx nx run msd:test -- mytherapist                # unit tests for the feature
```

Test cases: `docs/msd/TESTING.md` §4.13. Tasks: `docs/msd/TASKS.md` section 13.

## 7. Not included (on purpose)

- `debug` and `refresh` (admin-only; would need a small `msd-api` proxy that holds the token).
- Linking a chat to a user on the chat service (it has no user field; the link is the saved
  session id per user in the browser).
- Chat for signed-out visitors, chat history across devices, ratings or file upload.
