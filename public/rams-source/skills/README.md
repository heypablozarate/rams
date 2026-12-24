# RAMS skills for coding agents

RAMS skills use the component code and design rules available to your project. Install them separately from RAMS components.

## Install in your application

From the public RAMS repository, run with Node.js 22 or newer:

```sh
node public/rams-source/skills/install.mjs --target "/path/to/app"
```

From an extracted source package, use `node skills/install.mjs --target "/path/to/app"`.
In the authoring checkout, the source package is in `distribution/public`.
The command installs the skills in the project's `.agents/skills/` and adds a
RAMS block to the project's active agent instructions. It keeps identical copies
and preserves the existing instructions outside that block. A locally edited
skill or RAMS block stops the install before copying.

Open a new Codex chat in the application project and ask in ordinary language,
for example “Usá RAMS para mi pantalla de configuración”. The project instructions
direct the agent to the workflow even when it has no skill loader. The component
installer adds the same block for new installations.

For an existing project with older components or local skill edits, add
`--activate-only` to update the project instructions without reinstalling.
In another coding agent, load the project's agent instructions if the client
does not load them automatically.

## Choose a skill

| Skill | Use it to |
| --- | --- |
| [rams-ui-research](rams-ui-research/SKILL.md) | Benchmark a real interaction before building, resolve RAMS patterns and define a verifiable acceptance case. |
| [rams-implement](rams-implement/SKILL.md) | Implement or fix a RAMS consumer with the exact components, rules, and checks for the task. |
| [rams-design-evals](rams-design-evals/SKILL.md) | Evaluate a task against a brief or compare two implementations with evidence per criterion. |
| [rams-interface-review](rams-interface-review/SKILL.md) | Compare action hierarchy, controls, and interface copy in a real view. |
| [rams-preview-stress-test](rams-preview-stress-test/SKILL.md) | Test reachable edge cases, reflow, focus, and recovery. |
| [rams-motion-review](rams-motion-review/SKILL.md) | Decide whether a transition helps and coordinate its parts. |
| [rams-prototype](rams-prototype/SKILL.md) | Compare design alternatives against the same task and states. |
| [rams-touch-interaction](rams-touch-interaction/SKILL.md) | Check gestures, native scrolling, and mobile viewport behavior. |
| [rams-motion-performance](rams-motion-performance/SKILL.md) | Diagnose a slow response or dropped frames in the consuming application. |
| [rams-learn-criteria](rams-learn-criteria/SKILL.md) | Turn a specific design correction into a scoped project rule. |

## Research before implementation

Use RAMS UI Research for material design decisions that need evidence from real interfaces. It turns a bounded benchmark into RAMS component and state choices, with an acceptance case. Use `rams-prototype` to settle uncertain alternatives, `rams-implement` to build an authorized direction, and `rams-design-evals` to check the same case afterward. Research does not authorize application edits.

> Use RAMS UI Research to decide how to insert media into the editor. Compare real interactions, resolve the official components, and give me the case we can evaluate after implementation.

## Run a design evaluation

After installation, ask the agent working in your app:

> Use RAMS Design Evals to evaluate saving an address on mobile and desktop. Reopen the record to verify persistence. Check recovery after a failed save. Report evidence and untested paths without editing the app.

For a comparison, supply the same brief and starting data for both builds:

> Compare A and B with RAMS Design Evals. Identify regressions, explain the tradeoffs and give me a retest for each blocking issue.

The skill uses the current agent and available browser or project tooling. It needs no dedicated server or API key. Screenshots support visual judgments only. An overall pass rate cannot override a broken task. Run the full skills installer to add the skill to older installations. The activation-only option updates instructions without copying skills.

The separation of browser measurements and design judgment is inspired by [Doop Design Evals](https://github.com/doop-design/design-evals).

RAMS adaptations draw on [Emil Kowalski's skills](https://github.com/emilkowalski/skills), [Jakub Krehel's interface review](https://github.com/jakubkrehel/skills), and [Impeccable](https://github.com/pbakaus/impeccable). Use the components, tokens, and design authority of the application you are working in.
