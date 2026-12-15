---
description: Developer picks the page, describes a feature, answers the same guided questions as /page; writes docs/mera-driver/<page>/<feature>/<feature>.md
argument-hint: [page-slug] [feature name and short description]
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(mkdir:*), Bash(ls:*), Bash(date:*)
---

# /feature: connect a feature to a page, describe it, answer guided questions, get a spec

Flow: **1. Developer says which page this feature connects to → 2. Developer describes the feature → 3. You ask the same guided questions as `/page`, scoped to this feature and compared with the page's answers → 4. You check the feature against the page → 5. You write `docs/mera-driver/<page>/<feature>/<feature>.md` and update the page spec.**

Input: `$ARGUMENTS`

## Rules

- **The page comes first.** Do not start on the feature until the developer has named the page and its spec has been read.
- **Always ask every guided question round in Step 4**, in the same order as `/page`. For each round, show what the page spec already says and what the feature description said, then ask what is the same and what is different for this feature.
- One topic per round. Wait for the answer before the next round.
- Start each round with a header like `Question 3 of 6: API and routing`.
- Use the AskUserQuestion tool for fixed choices (Same as page / Different, yes / no). Ask open questions as plain numbered text.
- `skip` or `don't know` become Open questions.
- One follow-up for vague answers, then record as an open question.
- Never write your own idea as the developer's requirement. Your ideas go in "Claude recommendations".

## Step 0: Context scan (silent)

Read `CLAUDE.md` and `docs/mera-driver/_conventions.md` if they exist. Read `.claude/templates/feature-template.md`; the output must follow it. Detect the stack and router as `/page` does.

## Step 1: Which page does this feature connect to?

- If the first word of `$ARGUMENTS` matches a page folder in `docs/mera-driver/`, use it and confirm: "This feature connects to the **<Page Name>** page. Correct?"
- Otherwise, list the existing pages (folders in `docs/mera-driver/` with `<folder>/<folder>.md`) and ask: **Which page is this feature for?**
- If the page has no spec yet, stop and tell the developer to run `/page <page-name>` first.
- Read the page spec fully. Note: roles matrix, feature index, route and params, APIs, data sources, validation and error rules, should have / should not have, reuse decision, and section 9 "Every feature spec must answer".

## Step 2: Developer describes the feature

Show the page's feature index so they can pick one or name a new one. Then, if the rest of `$ARGUMENTS` does not already describe it, ask:

> Tell me about this feature in your own words: what it's called, what it does, and who uses it. I'll ask follow-up questions after.

If the input points to a file, read it and use it as the description.

Work out the feature name and slug, confirm both. If the feature is not in the page's feature index, ask whether to add it. If `docs/mera-driver/<page-slug>/<feature-slug>/<feature-slug>.md` exists, ask **Update** or **Cancel**.

## Step 3: Play back your understanding

In 3 to 5 lines: what the feature does, who uses it, how it fits on the page, and anything you already picked up about roles, API, routing or data.

## Step 4: Guided questions (same six as /page, always ask all six)

For every round, show two short blocks first:
- **The page says:** the relevant part of the page spec
- **From your description:** what the developer already said about this topic (or "Nothing yet")

Then ask the questions.

### Question 1 of 6: Roles
- Which of the page's roles can use this feature, and what can each do with it (view, create, edit, delete, approve, export)?
- Does this feature need a role or permission the page doesn't have?
- Is any role affected without using the feature (notified, data changes, approval needed)?

Show the feature's role table and confirm.

### Question 2 of 6: Feature breakdown
- What are the parts or steps of this feature? (for example: open form, fill details, confirm, see result)
- Which parts are needed for the first release and which can come later?
- Does it depend on, or affect, other features on this page or other pages?

### Question 3 of 6: API and routing
- Does this feature use the page's route as-is, or add something (query param, child route, modal route, deep link)?
- Which APIs does it call? New or existing? Inside the page's API contract or outside it?
- Any API or routing issues to handle: slow responses, retries, duplicate submits, pagination, versioning, back button behaviour?

### Question 4 of 6: Data, database, error handling and validation
- What data does this feature read and save, and in which tables or collections?
- Any new field, table or migration?
- What must be validated, and where (in the app, in the API, or both)?
- What should the user see when it fails: no internet, invalid input, not allowed, not found, conflict (someone else changed it), server error, timeout? Anything different from the page's error rules?
- Any sensitive data that needs masking or audit logging?

### Question 5 of 6: What this feature should have, and should not have
- What must this feature have or do?
- What should it NOT have or do? What is out of scope?
- Show the page's "should not have" list and ask: does anything in this feature go against it?

### Question 6 of 6: Reuse
- Can this feature be reused in other projects? (yes / no / partly)
- If yes, which parts should be configurable?

## Step 5: Check the feature against the page

1. **Answer the page's linking questions** (page section 9) from the answers above. If any is still unanswered, ask it now, up to 4 at a time. Put the answers into the spec body; do not write a separate answers table.
2. **Find conflicts** with the page, for example: a role not in the page matrix or with more access than the page gives; a route or param the page doesn't list; an API outside the page's contract; writing data the page treats as read-only; error behaviour that contradicts the page; anything on the page's "should not have" list.
   For each conflict ask: **Update the page spec**, **Change the feature**, or **Leave as open question**.
3. **Impact analysis** on frontend, backend, API, database, error handling, and QA.
4. **Acceptance criteria:** draft Given / When / Then from the answers, marked `*(derived)*`, and let the developer edit them.
5. **New linking questions:** if this feature raised a question every other feature on the page should also answer, note it.
6. **Claude recommendations**, kept separate.

Show a short summary (roles, APIs, conflicts and how they were resolved, open questions) and ask: **Write the spec** or **Change something**.

## Step 6: Write

1. `mkdir -p docs/mera-driver/<page-slug>/<feature-slug>`
2. Write `docs/mera-driver/<page-slug>/<feature-slug>/<feature-slug>.md` following `.claude/templates/feature-template.md`, every section in order, every `{{placeholder}}` replaced, link back to `../<page-slug>.md`. Where the feature is the same as the page, write `Same as page`. Keep it short: simple English, tables and bullets, no repeated text, no analysis sections. Answered questions go into the body, not the open questions list.
3. Put the developer's original description, unedited, in `docs/mera-driver/<page-slug>/<feature-slug>/<feature-slug>-source.md` and link it at the end of the spec.
4. Use `date +%F` for dates. On update: bump `version`, set `updated`, add a changelog row.
5. **Update the page spec** with targeted Edit calls, never a full rewrite:
   - Feature index: set this feature to `Specified` with link `./<feature-slug>/<feature-slug>.md`, or add a row if new
   - Apply any page changes the developer approved in Step 5
   - Add new linking questions to section 9
   - Bump page `version`, set `updated`, add a changelog row like `Feature <feature-slug> specified`

## Step 7: Finish

Reply with both file paths (feature created, page updated), counts (conflicts, open questions), and the next unspecified feature from the page as a ready-to-run command:
`/feature <page-slug> <next-feature-slug>`
