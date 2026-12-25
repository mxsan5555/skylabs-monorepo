---
description: Developer describes a page, then answers guided questions; writes docs/mera-driver/<page>/<page>.md
argument-hint: [page name and short description]
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(mkdir:*), Bash(ls:*), Bash(date:*)
---

# /page: describe the page, answer guided questions, get a spec

Flow: **1. Developer describes the page → 2. You ask the guided questions, one topic at a time → 3. You analyse → 4. You write `docs/mera-driver/<page>/<page>.md`.**

Input: `$ARGUMENTS`

## Rules

- **Always ask every guided question round in Step 3**, even if the description already covered it. When it did, show what you understood and ask the developer to confirm or change it. This way nothing is skipped and nothing is guessed silently.
- One topic per round. Wait for the answer before moving to the next round.
- Start each round with a header like `Question 2 of 6: Features`.
- Before each question, show **"From your description:"** with what you already picked up for that topic (or "Nothing yet").
- Use the AskUserQuestion tool for fixed choices (yes / no, public / logged in / role gated). Ask open questions as plain numbered text.
- The developer can answer `skip` or `don't know`. Record those as Open questions and move on.
- If an answer is vague (for example "handle errors normally"), ask one follow-up with a concrete example. If it stays vague, record it as an open question.
- Never write your own idea as the developer's requirement. Your ideas go in "Claude recommendations".

## Step 0: Context scan (silent, before Step 1)

1. Detect the stack: `package.json` (React, Next.js, Angular, Vue), `pubspec.yaml` (Flutter), React Native / Expo, backend signals (`express`, `@nestjs`, FastAPI, `prisma/schema.prisma`, `migrations/`, Mongoose models, `openapi.yaml`, `*.graphql`), and the router in use.
2. Read `CLAUDE.md` and `docs/mera-driver/_conventions.md` if they exist.
3. List `docs/mera-driver/` to see existing pages. Read `.claude/templates/page-template.md`; the output must follow it.

Use what you find to make your questions concrete, for example: "You use Next.js app router, so `/orders/:orderId` would live at `app/orders/[orderId]/page.tsx`. Correct?"

## Step 1: Developer describes the page

If `$ARGUMENTS` is empty or only a name, ask:

> Tell me about this page in your own words: what it's called, what it's for, and who uses it. Don't worry about the details yet, I'll ask follow-up questions.

If the input points to a file (notes, ticket, transcript), read it and use it as the description.

From the description, work out the page name and slug (lowercase, hyphens, no other punctuation, so `Order Details` becomes `order-details`). Confirm the name and slug in one line.

If `docs/mera-driver/<slug>/<slug>.md` already exists, read it and ask: **Update this page** or **Cancel**. On update, show the existing answer in each round below and ask what changes.

## Step 2: Play back your understanding

In 3 to 5 lines, summarise what you understood: the purpose, the users, and anything you already picked up about roles, features, API, routing or data. Then go to the questions.

## Step 3: Guided questions (always ask all six, in this order)

### Question 1 of 6: Roles
- Which roles use or are affected by this page? (customer, agent, admin, guest, etc.)
- For each role: can they view, create, edit, delete or export on this page?
- Does any role see different fields or sections from the others?
- Is any role affected without opening the page (for example gets notified, or their data changes)?

After the answer, show the role matrix as a table and ask them to confirm it.

### Question 2 of 6: Features
- How many features do you want on this page? List them, one line each.
- Which are needed for the first release and which can come later?
- Is any of them shared with another page?

Show the numbered feature list back and confirm it. These become the feature index and each one gets its own `/feature` spec later.

### Question 3 of 6: API and routing
- What URL or route should this page have? Any path params or query params? (for example `/orders/:orderId?tab=history`)
- Who can open the route (public, logged in, specific roles) and where do others get sent?
- Which APIs does the page call to load and save data? New or existing?
- Any known API or routing issues to handle: deep links on mobile, slow or paginated APIs, API versioning, redirects, back button behaviour, SEO?

### Question 4 of 6: Data, database, error handling and validation
- What data or information does the page need, and where does it come from (which tables or collections)?
- Is any new field, table or migration needed?
- What must be validated before saving, and where (in the app, in the API, or both)?
- What should the user see when something fails: no internet, invalid input, not allowed, not found, server error, timeout?
- Any sensitive data (personal or payment details) that needs masking or audit logging?

### Question 5 of 6: What this page should have, and should not have
- What must this page have or do? (must-haves, rules the team must follow)
- What should this page NOT have or do? (things to avoid, things out of scope, things that belong on another page)

### Question 6 of 6: Reuse
- Should this page work as a generic template for other projects? (yes / no / partly)
- If yes, which parts should be configurable (entity name, fields, APIs, roles, labels)?

## Step 4: Analyse

Using the answers plus the codebase:

1. **Impact analysis** on frontend, backend, API, database, error handling, and QA.
2. **Error table:** fill each row of the template's error table from Question 4. If a row was not covered, propose a default marked `*(derived)*` and list it for review.
3. **Linking questions:** write at least 6 questions, specific to this page, that every feature on it must answer. Base them on the answers above, for example "Which roles from this page's matrix can use this feature?" or "Does this feature add a new query param to `/orders/:orderId`?"
4. **Risks and gaps**, such as a delete action with no audit log or a route param with no not-found case.
5. **Claude recommendations**, kept separate from requirements.

Show a short summary (roles, features, route, APIs, number of open questions, top 3 risks) and ask: **Write the spec** or **Change something**.

## Step 5: Write

1. `mkdir -p docs/mera-driver/<slug>`
2. Write `docs/mera-driver/<slug>/<slug>.md` following `.claude/templates/page-template.md`, with every section in order and every `{{placeholder}}` replaced. Sections with no answer get `Not discussed` plus a row in Open questions. Keep it short: simple English, tables and bullets, no repeated text, no analysis sections. Answered questions go into the body, not the open questions list.
3. Feature index: one row per feature from Question 2, status `Not started`, link `./<feature-slug>/<feature-slug>.md`.
4. Put the developer's original description, unedited, in `docs/mera-driver/<slug>/<slug>-source.md` and link it at the end of the spec.
5. Use `date +%F` for dates. On update: bump `version`, set `updated`, add a changelog row.

## Step 6: Finish

Reply with the file path, counts (roles, features, open questions, risks), and one ready-to-run command per first-release feature, for example:
`/feature <slug> <feature-slug>`
