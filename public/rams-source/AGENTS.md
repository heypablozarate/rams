# Working with RAMS

Apply these rules when a task asks to use RAMS or changes a RAMS consumer.
RAMS supplies foundations, components and interaction contracts. Use the
application's purpose, language, data and content to compose the experience.

## Read the target application first

- Locate the project entry point, its instructions, existing RAMS imports and any
  explicit project profile. Keep its data, routes, services and working interactions.
- If `src/rams/installation.json` exists, read its version, item IDs, guide paths
  and file list. Inspect the local exports and stylesheet import. The receipt records
  the installed snapshot. Check the actual files for local edits.
- In an installed subset, read this file, [foundations](docs/foundations.md) and the
  selected local guides. Discovery and installer commands live in the source checkout
  or recorded private kit. Use that source to add missing items.

## Mandatory interface quality

Read [interface quality requirements](docs/interface-quality.md): ten mandatory
criteria for visual restraint, copy, single-modal flows, badges, stable loading,
row interaction and evidence-based decisions. Apply them before implementation
and when reviewing the actual consuming interface. A mandatory failure blocks
acceptance; distinguish unverified behavior and justified non-applicability.

## Choose and compose

1. Identify the task, the data it changes and the signal that confirms the result.
   Resolve the role before choosing a control. A list of commands, a field that
   stores a value and navigation to another route call for different controls.
2. Search by component name, ID or behavior with `search_components` or
   `node tools/discover.mjs --query "<behavior>"` from the source checkout.
   Compare candidate usage conditions. If the results are inconclusive, restate
   the interaction or browse the index with `--list`. Resolve the selected item
   with `get_component` or `--item <exact-id>`. Open the returned `usageContract`
   and its cited sources. Installed contracts live in `src/rams/usage`. Read the guide and actual source
   to confirm the import, props, callbacks and states. Adapt example copy, data
   and media to the application, and check which items the example uses.
3. Reuse installed RAMS components and compose their documented parts. If an item
   is missing, inspect `node tools/install.mjs --target <app> --items <ids> --dry-run`
   and its dependencies before installing from the matching source. Preserve local
   edits. For a genuine catalog gap, name the missing behavior and use the closest
   existing primitives. Describe any application-owned component as local.
4. Keep one shared style entry and use semantic roles for color, typography,
   space, shape and motion. [Scope application CSS](docs/foundations.md#integrate-application-css)
   to the elements it owns and check the actual portal surface where relevant.
   Apply an explicit local profile through its documented entry. The default uses Geist.
   See [foundations](docs/foundations.md) and
   [profiles](docs/profiles.md). Preserve private resources, notices and licenses.
5. Use the whole active view to scope the primary action. Pick the action that
   commits or advances the current task, or use zero when none qualifies. Count the
   header, footer, sticky and scrolling controls, non-modal overlays, and responsive
   copies visible together. A disabled or pending control still counts if it looks
   primary. Only the topmost modal with an inert background has its own allowance.
   Use secondary treatments for other actions. `Button` defaults to the primary style,
   so set another variant explicitly when the action is secondary.
6. Wire controls to real state and callbacks. Preserve native semantics, accessible
   names, keyboard behavior, refs, validation and focus return. A form submit needs
   `type="submit"`. When an operation can fail, verify recovery and announce success
   only after the operation succeeds. A local demo proves only the behavior it runs.
   For provider-backed flows see [authentication](docs/authentication.md).

## Verify the consuming view before handoff

- Trace the changed screen to the actual RAMS imports, installed files and the
  shared style entry. A matching receipt or installer plan proves file inventory.
- Run the consuming application's typecheck/build and relevant configured checks.
  Fix findings in the consuming composition and rerun the affected checks.
- Exercise the task in the app. Include keyboard and focus return where applicable,
  genuine state changes, pending/failure/retry when supported, narrow/wide layout,
  text enlargement, supported themes and reduced motion for animated behavior.
  At enlarged text sizes, check short viewports as well as narrow ones.
  Scroll through sticky and fixed regions to confirm that focused controls stay
  visible. Inspect which styles apply to the components and count primary actions
  across the applicable states and widths.
- Report the RAMS IDs and variants used, any local fallback, the checks that ran and
  any relevant checks still pending. A partial check supports only the scope observed.
