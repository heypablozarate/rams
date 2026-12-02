# Install RAMS in an application

Paste this prompt into an agent with filesystem and shell tools, replacing the two paths and the goal:

```text
Use the RAMS source checkout at <RAMS_SOURCE> in my React application at <APP_PATH>.
Read its llms.txt, AGENTS.md and docs/foundations.md first. My goal is <INTERFACE_GOAL>.
Inspect my application's instructions, current RAMS imports, style entry and any
src/rams/installation.json. Use the installed rams-implement skill if available.
Use node tools/discover.mjs --query "<task>" and compare any returned decisions.
Resolve each selected --item <exact-id> and read its guide and actual source.
Stay in the default Geist profile unless I explicitly provide a project profile; then
use --project <APP_PATH> --profile <PROFILE_PATH> and read its local rules/styles.
Never infer a private profile or copy its resources into the public source package.
Reuse existing items. For missing items, dry-run the local installer, inspect its
file and dependency plan, then install. Preserve existing files and resolve conflicts
with local edits. Install required dependencies through my project's package manager
and keep one shared style entry.
Build the interface with semantic roles, fluid typography and accessible native controls.
Use one primary action per active view. Let text wrap; preserve browser text preferences.
Trace the changed view to actual RAMS imports and its style entry. Compile the app,
exercise the real workflow and check keyboard, focus, relevant states and reflow.
Report exact RAMS IDs, any local fallback, checks run and open gaps. Do not publish.
```
