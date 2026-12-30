# Interactive Widget Naming Scheme

This document defines how interactive widgets are named. A widget's name is what articles pass to
`<InteractiveWidget name="..." />`.

The goal is to:

* Make widget names easy to remember: if you know where a widget lives in the app, you know its name
* Keep related widgets next to each other when the list is sorted
* Name every widget the same way

---

## 1. The Scheme

```
page-name_section-name_widget-name
```

* **page-name**: the app page the widget comes from, e.g. `dashboard`, `opportunity-details`.
* **section-name**: the section of that page, e.g. `health-indicators`, `core-properties`. Leave it out when it isn't
  needed (see below).
* **widget-name**: what the widget shows, e.g. `health-level`, `blockers`, `forecast-chart`.

Separators:

* **Underscores** (`_`) separate the parts.
* **Hyphens** (`-`) join words within a part.
* Lowercase only.

```mdx
<InteractiveWidget name="opportunity-details_health-indicators_health-level" />
```

reads as: page **Opportunity details**, section **Health indicators**, widget **health level**.

---

## 2. When to Use Fewer Parts

Not every widget needs three parts.

* **The widget is a whole section**: use `page-name_section-name`.
  * `opportunity-details_health-indicators` is the whole Indicators section.
  * `opportunity-details_core-properties` is the whole Core properties section.
* **The page has nothing to separate it into**: use `page-name_widget-name`.
  * `dashboard_forecast-chart`.

Use three parts when the widget is one part of a section, so it sits next to the whole section's widget:

```
opportunity-details_health-indicators              ← the whole section
opportunity-details_health-indicators_blockers     ← one part of it
opportunity-details_health-indicators_health-level ← another part
```

---

## 3. Choosing the Words

* **Page and section: use the help center's names.** The page matches the help center folder, e.g.
  `opportunity-details` for `content/help/pages/opportunity-details/`, and the section matches its article, e.g.
  `health-indicators` for `health-indicators.mdx`.
* **Widget: use the app's words.** Name the widget the way the app labels it, so the name can be found from the app.
  For example, Suggested actions in the app is `suggested-actions`, not `health-actions`.
* **Don't repeat the section in the widget name.** Inside `health-indicators`, Blockers is `blockers`, not
  `indicators-blockers`.
* **Wireframes end in `wireframe`.** A wireframe of a piece of a page puts the piece in the section slot, so it sorts
  next to that section's live widgets: `opportunity-details_health-indicators_wireframe`. The wireframe of the whole
  page is `opportunity-details_wireframe`.
* **Explainers go under the section they explain**, e.g. `opportunity-details_core-properties_close-date-evidence`.

---

## 4. Current Widgets

| Name | What it shows |
| --- | --- |
| **Dashboard** | |
| `dashboard_forecast-chart` | Forecast chart |
| **Opportunity details: whole sections** | |
| `opportunity-details_health-indicators` | Indicators section (Health, Blockers, Competitors, Activity) |
| `opportunity-details_core-properties` | Core properties, with the Close date history |
| **Opportunity details: Health indicators parts** | |
| `opportunity-details_health-indicators_health-rating` | Whole Health panel |
| `opportunity-details_health-indicators_close-date-banner` | Close date banner, e.g. "Likely to miss January 3" |
| `opportunity-details_health-indicators_health-level` | Health level and its 4-step bar |
| `opportunity-details_health-indicators_health-history` | Health history chart, with 1W / 1M / 6M / All time |
| `opportunity-details_health-indicators_health-reasons` | Reasons |
| `opportunity-details_health-indicators_suggested-actions` | Suggested actions |
| `opportunity-details_health-indicators_blockers` | Blockers |
| `opportunity-details_health-indicators_competitors` | Competitors |
| `opportunity-details_health-indicators_activity` | Activity |
| **Opportunity details: explainers** | |
| `opportunity-details_core-properties_close-date-evidence` | "What counts as evidence?" for close dates |
| **Opportunity details: wireframes** | |
| `opportunity-details_wireframe` | The whole page |
| `opportunity-details_<piece>_wireframe` | One piece of the page (list below) |
| **Pipeline patterns: whole page and explainer** | |
| `pipeline-patterns_wireframe` | Wireframe of the whole page; each pattern links to its help page |
| `pipeline-patterns_all-groups` | The whole page, live: all three groups, their totals and the metric picker |
| `pipeline-patterns_sales-cycle-windows` | Slider: how the patterns' time limits follow the average sales cycle |
| **Pipeline patterns: one card, by group** | |
| `pipeline-patterns_decaying_stalled` | Stalled |
| `pipeline-patterns_decaying_slipping` | Slipping |
| `pipeline-patterns_decaying_zombie` | Zombie |
| `pipeline-patterns_decaying_gone-silent` | Gone silent |
| `pipeline-patterns_decaying_pushed-in` | Pushed in |
| `pipeline-patterns_bad-crm-hygiene_past-close-date` | Past close date |
| `pipeline-patterns_bad-crm-hygiene_missing-close-amount` | Missing close amount |
| `pipeline-patterns_execution-risk_hollow-qualification` | Hollow qualification |
| `pipeline-patterns_execution-risk_next-step-missing` | Next step missing |
| `pipeline-patterns_execution-risk_thin-stakeholder-engagement` | Thin stakeholder engagement |
| **Strategies and action plan** | |
| `strategies_strategies-tab` | The whole Strategies tab, live, with a letter on each part that goes to its section of the article |
| `strategies_situations_wireframe` | How past deals become situations, strategies and one action plan |
| `strategies_strategy-details` | The same without letters: open a strategy and its steps, and follow links to the action plan |
| `strategies_build-strategies` | Building the first strategies, sped up |
| `strategies_steps-to-actions` | Click an action to see which steps it covers |
| `strategies_action-plan` | The action plan, live: the same widget as `strategies_strategy-details`, starting on the plan |
| `strategies_action-plan_wireframe` | Wireframe of one open action |

Wireframe pieces:

* **Header and tabs**: `header`, `compass-tab`, `strategies-tab`, `people-tab`
* **Details column**: `health-indicators`, `core-properties`, `meta`, `activity-details`, `channel-partners`
* **Feed column**: `summary`, `health`, `meddpicc`, `weekly-highlights`, `mutual-next-steps`
* **Playbook column**: `qualifications`, `closing-strategies`, `action-plan`, `meetings`

The source of truth is the `WIDGETS` list in `src/components/product/InteractiveWidget.tsx`. Update this table when
you add or rename a widget.

---

## 5. What the Scheme Doesn't Cover

These keep their own names:

* **`open` values**, e.g. `open="health"` or `open="close-date-history"`. They name a state inside a widget, not a
  widget.
* **Code constants**, e.g. `HEALTH_WIDGET`.
* **Internal ids**, e.g. `INDICATOR_PARTS`, the `partHints` keys in `content/product-widgets/opportunity-indicators.yaml`,
  and `OpportunityPagePiece`.

---

## 6. Adding a Widget

1. Pick the name with this scheme: page, then section if needed, then widget.
2. Add it to `WIDGETS` in `src/components/product/InteractiveWidget.tsx`, in the group for its page.
3. Add it to the table in section 4.

An unknown name fails the build, so a typo in an article can't ship as a blank widget.
