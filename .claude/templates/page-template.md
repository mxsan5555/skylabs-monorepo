---
page: {{page_name}}
slug: {{page_slug}}
app: {{app_name}}
status: {{status}}
version: {{version}}
updated: {{updated_date}}
roles_source: docs/mera-driver/roles.md (v{{roles_version}})
---

# {{page_name}}

{{one_or_two_sentence_purpose}}

| Users | {{primary_users}} |
|---|---|
| Labels | {{labels_per_role}} |
| Stack | {{stack}} |
| Release | {{release}} |

## 1. Roles

Role definitions: `docs/mera-driver/roles.md`. Only page-specific rules here.

| Role | View | Create | Edit | Delete | Export | Status |
|---|---|---|---|---|---|---|
| {{role}} | {{view}} | {{create}} | {{edit}} | {{delete}} | {{export}} | {{status}} |

### 1.1 Visibility

| Data | {{role_columns}} |
|---|---|
| {{data}} | {{per_role}} |

### 1.2 Notifications

| Event | To | Channel |
|---|---|---|
| {{event}} | {{recipients}} | {{channel}} |

## 2. Features

| # | Feature | Spec | Status |
|---|---|---|---|
| {{n}} | {{feature_name}} | [{{feature_slug}}](./{{feature_slug}}/{{feature_slug}}.md) | Not started |

Related pages: {{related_pages}}

## 3. Routing

| Item | Value |
|---|---|
| Routes | {{routes}} |
| Access | {{route_access}} |
| Not logged in / wrong role / not found | {{fallbacks}} |
| Unsaved changes | {{back_button_behaviour}} |
| SEO, deep links | {{seo_deep_links}} |

## 4. API

| Purpose | Method | Path | Roles |
|---|---|---|---|
| {{purpose}} | {{method}} | `{{path}}` | {{roles}} |

Notes: {{api_notes}}

## 5. Data

### 5.1 Fields

| Field | Required | Rule |
|---|---|---|
| {{field}} | {{required}} | {{rule}} |

### 5.2 Tables

| Table | New / existing | Holds |
|---|---|---|
| {{table}} | {{new_or_existing}} | {{purpose}} |

### 5.3 Validation, sensitive data, storage

- {{rule}}

## 6. Workflow and status rules

{{statuses_journeys_editing_rules}}

## 7. Errors

| Case | Message |
|---|---|
| {{case}} | "{{message}}" |

## 8. Rules

Must:
1. {{must}}

Must not:
1. {{must_not}}

## 9. Every feature spec must answer

1. {{linking_question}}

## 10. Risks

| Risk | Mitigation |
|---|---|
| {{risk}} | {{mitigation}} |

## 11. Open questions

| # | Question | Raised |
|---|---|---|
| {{n}} | {{question}} | {{date}} |

Claude recommendations (not requirements until accepted): {{recommendations}}

## 12. Changelog

| Version | Date | Change |
|---|---|---|
| {{version}} | {{date}} | {{change}} |

Original description: [{{page_slug}}-source.md]({{page_slug}}-source.md)
