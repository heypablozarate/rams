---
name: rams-implement
description: Apply whenever the user asks to use RAMS, for example “use RAMS”, “build this with RAMS”, “usá RAMS”, “usa RAMS” or “hacelo con RAMS”, and when changing an existing RAMS interface. Resolves actual component APIs and verifies use in the consuming app.
---

# Implement with RAMS

1. Read the application's instructions, current composition and style entry. If
   present, inspect `src/rams/installation.json`, `src/rams/AGENTS.md`, and the
   installed sources and guides. For RAMS Personal, start with the project's private
   instructions and use the source kit recorded in its private receipt.
2. Read the portable composition rules from the installed or source `AGENTS.md`,
   or use `get_guidelines` with `topic: "composition"`. Identify the task's actual
   state change. Compare relevant options from `search_components` or
   `tools/discover.mjs --query`. Resolve each selected ID using `get_component`
   or `--item`. Inspect the guide and actual exports, inherited props, callbacks,
   and states. Reuse the app's installed implementations before adding components.
3. For missing items, follow the matching source or private kit's install plan.
   Preserve local edits and use the application's package manager. Use actual RAMS
   imports and semantic styles in the changed view. Disclose any local fallback and
   why the existing catalog could not cover its behavior. Keep data, persistence
   and service results connected to the application.
4. Trace the changed view to its RAMS imports and style entry. Run the application's
   checks and exercise the relevant view states. Check primary hierarchy in the
   whole active view and verify keyboard, focus, reflow and reduced motion where
   applicable. Correct failures and recheck. Report the exact IDs or local
   substitutes, the behavior observed and what remains unverified.
