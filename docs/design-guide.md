# Requisia Design Guide

Use this guide to improve Requisia as a Spanish-first, responsive study workspace—not as a marketing site. Keep the current product scope and behavior intact. Treat the design references below as optional lenses, not a ranking or dependencies; project conventions and user needs take precedence.

## Quick review path

1. Read [`specs/v1.md`](specs/v1.md) and identify the user task this change supports.
2. Sketch hierarchy and responsive behavior before changing components; keep existing data and actions intact.
3. Review the actual result with synthetic data at the viewports in the checklist, then correct visible friction.

## Design principles

- **Make the task obvious.** On the dark, project-first home, make saved projects visible immediately and keep **Nuevo proyecto** within the initial mobile viewport. Put the project name and **Crear proyecto** first on the separate create page. Keep optional context available without losing entered text. Do not force optional fields into the first view.
- **Use space deliberately.** At 320×690, the current home intro and optional fields push project creation below the fold; at 390×844 it sits near the bottom. Reduce competing intro content on narrow screens. On desktop, use available width for useful grouping rather than stretching every control.
- **Keep study flow legible.** On a project detail page, make question creation and the pending-work state easy to locate and understand. Preserve existing question and project behavior.
- **Design a coherent system.** Reuse a small set of spacing, type, and semantic-color tokens. Build components around consistent variants and states instead of one-off visual fixes.
- **Use purposeful visual direction.** Choose type, hierarchy, and surface treatment to support focused study. Do not default to a landing-page hero, decorative gradients, or generic dashboard styling.
- **Give feedback, not spectacle.** Motion may clarify a saved, opened, or changed state; keep it brief and honor reduced-motion preferences.

## Reusable review checklist

### Task and hierarchy
- [ ] The primary action for this screen is visually clear and uses concise Spanish UI copy, e.g. “Crear proyecto”.
- [ ] Optional information is visibly optional; progressive disclosure preserves entered values and makes added details discoverable.
- [ ] Desktop width supports useful grouping; mobile order follows the task, not the desktop grid.
- [ ] The detail view makes question creation and pending status discoverable.

### Responsive behavior
- [ ] Test home and detail at **320×690**, **390×844**, and **1440×900**; inspect actual layouts, not only a resized screenshot.
- [ ] At narrow widths, content reflows without horizontal scrolling or loss of information or functionality. WCAG 2.2 Reflow describes the 320 CSS-pixel test for most vertically scrolling content; this checklist is not a compliance claim. ([W3C Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html))
- [ ] At 320×690, **Nuevo proyecto** is visible on the project list and **Crear proyecto** is visible on the separate create page with optional details collapsed.
- [ ] Resizing or changing disclosure state preserves entered data and available actions.

### States and accessibility
- [ ] Empty, loading, error, success, and open/pending states are distinct and understandable.
- [ ] Keyboard navigation reaches every action in a logical order; focus is visible and not obscured.
- [ ] Inputs have persistent labels, helpful validation, and errors associated with the relevant field.
- [ ] Text, controls, and focus indicators have sufficient contrast; do not rely on color alone.
- [ ] Key touch controls use roomy targets where practical. WCAG 2.2 SC 2.5.8 sets a 24×24 CSS-pixel minimum subject to exceptions; 44×44 is a useful internal comfort target, not a WCAG 2.2 AA requirement. ([W3C Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html))
- [ ] Motion is nonessential, brief, and respects reduced-motion settings.

## Reference lenses (optional)

Use references to ask better questions, not to copy generated output or import dependencies:

- [Impeccable](https://github.com/pbakaus/impeccable) — the primary reference for critique and refinement of the existing interface; use its [technical audit](https://github.com/pbakaus/impeccable/blob/main/skill/reference/audit.md) as a separate lens for measurable issues.
- [Anthropic: Frontend Design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) — purposeful visual direction, typography, and hierarchy; adapt it to a working study app rather than a marketing page.
- [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) — ideas for design tokens, reusable components, states, and form patterns; validate every suggestion against Requisia.
- [Taste Skill](https://github.com/Leonxlnx/taste-skill) — optional art-direction and reference-critique prompts, not a default workspace style.
- [Emil Kowalski: Animate](https://github.com/emilkowalski/skills/blob/main/skills/animate/SKILL.md) — motion as meaningful feedback, with reduced-motion considered.

These links are reference-only; they do not authorize installation, scripts, hooks, or external services. Any future adoption needs separate authorization and a review of the version, license, and trustworthiness. Follow project rules first. See the [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) for normative requirements.

### Consistency pass
- [ ] Related screens share spacing, typography, semantic colors, and control states.
- [ ] Button labels describe the action; destructive or irreversible actions are not visually confused with primary creation.
- [ ] Validation and status messages explain what happened and what the user can do next.
- [ ] Synthetic examples cover short and long project names, empty lists, and projects with pending questions.
