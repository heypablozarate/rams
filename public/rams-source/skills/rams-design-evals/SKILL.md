---
name: rams-design-evals
description: Evaluate a screen or flow against a brief and RAMS design criteria. Use this skill for design evaluations, evidence-based audits, and comparisons of versions, prompts, or models. Works with an app, source code, or screenshots when the scope is explicit.
---

# RAMS Design Evals

Start with what the person can accomplish, what gets in their way, and how you verified it. Use the current agent and available tools. An evaluation alone does not authorize product changes, sharing information with other services, or performing real actions that cannot be undone.

## 1. Define the case before evaluating

Read the brief, project rules, profile, and, where available, `src/rams/AGENTS.md`, `src/rams/installation.json`, usage contracts, guides, and installed styles. Verify the actual implementations. An authorized project adaptation takes precedence over a default.

Write a brief case sheet for each task and reuse it when retesting.

- **Case and version.** Record the ID, user goal, route, starting data, and constraints. If there is no brief, state the task you inferred. Ask only if two plausible interpretations would change the verdict.
- **Flow.** Record the starting state, action, expected change, independent evidence of success, and relevant error and recovery steps. Define what would invalidate the solution.
- **Conditions.** Record the build, device or viewport, theme, density, text size, motion settings, and input method. Choose profiles based on risk. Unless instructed otherwise, start on mobile and desktop and test the width at which controls compete for space.
- **Available evidence.** Distinguish source code, images, browser measurements, and observed interactions. A screenshot can establish visible composition. It cannot establish behavior, persistence, keyboard interaction, or transitions.

## 2. Measure, then evaluate

Use the installed companion guides that apply to the task. Read them directly. If a guide is missing, apply the criteria below and say when the missing guide limits the conclusion.

Start with reproducible observations. If a browser is available, use the actual view with test data. Record the starting state, change, result, and recovery. Compare visible text, geometry, focus, the accessibility tree, and data before and after. A callback or success message alone does not prove the result. When the service is mocked, limit conclusions to local state.

Then evaluate each dimension using the corresponding question. Distinguish a rule violation, an observed obstacle, and a design hypothesis. Cite a concrete observation and its consequence for the task for each judgment. Do not attribute behavior to users you did not observe.

| Dimension | What to check | Design question |
| --- | --- | --- |
| Foundations | Compare semantic roles, color pairings, the font actually loaded or its fallback, scale, spacing, and corner radii against the installed source of truth. | Does the hierarchy hold when the theme changes or text gets larger? |
| Composition | Count potential primary actions across the full view and check their visual weight. Include links and fixed, disabled, or loading actions. | Does the element that draws attention first match the next step? |
| Interaction | Test the start, outcome, interruptions, errors, and retries you can reach. Verify what data changed and whether the work was preserved. | Is it clear how to proceed, correct something, or go back without repeating work? |
| Motion | Verify its role, where it settles after rapid changes, and the effect of reduced-motion preferences during the interaction. | Does it help people follow the change without delaying the task? |
| Content | Compare labels, instructions, errors, and confirmations with the action, its subject, and what the service actually does. | Does the person have the information they need at the point of decision? |
| Accessibility | Check accessible names and states, keyboard navigation, visible and restored focus, announcements, and measurable contrast. | Does the information remain available without relying solely on color, gesture, or motion? |
| Adaptation | Measure document overflow and local clipping. Check long text, zoom, fixed controls, and the on-screen keyboard where relevant. | Do actions stay close to the data they affect? |
| Design judgment | Compare the main decision against the goal, constraints, and a specific, simpler alternative. | What error, effort, or uncertainty does this choice avoid? If the evidence is insufficient, propose a test that would tell the alternatives apart. |

For composition, apply `rams-interface-review`. Allow zero or one primary action per view, including the header, content, footer, scrollable areas, and non-modal overlays. Only the topmost modal with an inert background gets its own scope. Review again when it closes. A card does not get a separate scope. A DOM selector only identifies candidates.

Use `rams-preview-stress-test` for edge cases, `rams-touch-interaction` for gestures, and `rams-motion-review` for transitions. For measurable delays, consult `rams-motion-performance`. Keep the IDs, checks, and exceptions from the installed motion guide. Use `rams-prototype` for alternatives when applicable. Do not infer accessibility compliance or coverage of the full catalog from a sample.

<a id="caso-componente-oficial-y-tokens-activos"></a>
### Case: official component and live tokens

Use this case when the brief requires published RAMS. Start with the primary `Button` (`default` variant) and record the route, state, and theme tested.

1. **Provenance.** Trace the rendered button back to the official export, including through wrappers. Compare the installed file with the release pinned in the installation receipt. A RAMS class name, an unused import, or a matching native button does not count.
2. **Token response.** In an isolated environment, with the button at rest, temporarily change the token that controls its background (for example, `--primary` if the active profile uses it). Compare the computed background color before and after. It should resolve to the new value. Check for a hard-coded color or local style overriding the token. Restore the original value afterward; do not change production.

| Control case | Official export | Responds to token change | Verdict |
| --- | --- | --- | --- |
| Official Button with its styles intact | Yes | Yes | `pass` |
| Official Button with a hard-coded local background | Yes | No | `fail` |
| Native copy with a hard-coded background | No | No | `fail` |
| Native copy that uses the token | No | Yes | `fail` |

If only a screenshot is available or one of the checks lacks evidence, mark the criterion `not-tested` unless a violation has already been verified. Documented, token-driven customization is valid. The result applies to the control and state tested, not the entire screen.

## 3. Give a reproducible verdict

Record the result for each criterion, case, state, and profile. Group identical results only if their scope remains clear.

- `pass` requires direct evidence of the expected result.
- `fail` requires an observed discrepancy and its consequence. When a step fails, mark dependent steps you could not reach as `not-tested`.
- `not-tested` means insufficient evidence, an environment blocker, or an unverified hypothesis. Say what test is missing.
- `not-applicable` requires a reason the criterion falls outside the case.

Use **critical** for a blocker, loss of work, misleading outcome, or exclusion from a necessary path. Use **major** for significant friction or a verifiable violation with an available alternative. Use **minor** for a localized issue that does not materially affect the task. Keep severity separate from whether a rule is mandatory.

A critical failure or a violation of a mandatory rule blocks acceptance. If a requirement is unverified, the verdict remains pending unless acceptance is already blocked. Once the requirements are covered, report any remaining findings. Do not average the dimensions or assign an overall score.

## 4. Compare and report

For A/B comparisons, keep the brief, data, profiles, and criteria constant. Hide authorship when possible. Evaluate each alternative independently before comparing. For prompt or model comparisons, record the version, conditions, and available repetitions. One sample describes only that output. If the environment changed, isolate the difference or leave the comparison pending.

Report in the language of the request, in this order:

1. Verdict per task and the main reason. For A/B comparisons, report improvements, regressions, ties, and missing evidence. Recommend an option only when the relevant difference is supported.
2. Coverage of all eight dimensions, with status and verifiable references to screenshots, measurements, routes, or reproducible steps. Separate measured results from design judgment.
3. Findings in order of severity. For each, give the case, profile, state, rule or expectation, observation, impact, smallest useful change, and acceptance test.
4. Limits and the next check. If JSON is requested, keep the same fields and status values. Do not invent links, measurements, or results.

**Hypothetical example.** After editing an address, a message says “Saved,” but reopening the same record brings back the old value. If the brief requires persistence and you verified the same record, interaction and content fail. This is critical because the confirmation is misleading. Retest by saving, leaving, and reopening. With only a screenshot of the message, persistence is `not-tested`.
