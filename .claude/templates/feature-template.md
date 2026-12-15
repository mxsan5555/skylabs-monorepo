---
feature: {{feature_name}}
slug: {{feature_slug}}
page: {{page_name}} (../{{page_slug}}.md, v{{page_version}})
status: {{status}}
version: {{version}}
updated: {{updated_date}}
roles_source: docs/mera-driver/roles.md (v{{roles_version}})
---

# {{feature_name}}

{{one_or_two_sentence_purpose}}

| Where | {{place_on_page}} |
|---|---|
| Users | {{users}} |
| Release | {{release}} |

## 1. Roles

| Role | Can do | Notes |
|---|---|---|
| {{role}} | {{actions}} | {{notes}} |

Visibility: {{only_what_differs_from_page_2.2}}

Notifications:

| Event | To | Channel |
|---|---|---|
| {{event}} | {{recipients}} | {{channel}} |

## 2. Flow

1. {{step}}

## 3. API

| Purpose | Method | Path |
|---|---|---|
| {{purpose}} | {{method}} | `{{path}}` |

Behaviour:
- {{concern}}: {{handling}}

## 4. Data

| Field | Required | Rule |
|---|---|---|
| {{field}} | {{required}} | {{rule}} |

Tables: {{tables}}

Validation (Both = app + API, API = server only):
- {{rule}} ({{where}})

Sensitive: {{sensitive_handling}}

## 5. Errors

| Case | Message |
|---|---|
| {{case}} | "{{message}}" |

## 6. Rules

Must:
1. {{must}}

Must not:
1. {{must_not}}

## 7. Acceptance criteria

| # | Given / When | Then |
|---|---|---|
| {{n}} | {{given_when}} | {{then}} |

## 8. Open questions

| # | Question | Raised |
|---|---|---|
| {{n}} | {{question}} | {{date}} |

Claude recommendations (not requirements until accepted): {{recommendations}}

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| {{version}} | {{date}} | {{change}} |

Original description: [{{feature_slug}}-source.md]({{feature_slug}}-source.md)
