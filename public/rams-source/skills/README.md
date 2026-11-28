# RAMS skills for coding agents

RAMS skills work with the component code and design rules already in your project. Install them separately from RAMS components.

## Install in your application

Clone or update the [RAMS GitHub repository](https://github.com/heypablozarate/rams). From its root, run this command with Node.js 22 or newer:

```sh
node public/rams-source/skills/install.mjs --target "/path/to/app"
```

The command installs all seven skills in the project's `.agents/skills/`. It keeps identical copies. If a skill was edited locally, it reports the conflicting file before copying anything. Review that file before rerunning the command. To install just one skill, you can still copy its folder by hand.

Open the project in Codex and try `$rams-interface-review review the action hierarchy on my settings screen`. Codex can also select an installed skill when its description matches the task. With another coding agent, open the skill file and ask it to follow the instructions using the application's files. Browser verification requires a browser tool or a way to run the project's tests.

## Choose a skill

| Skill | Use it to |
| --- | --- |
| [rams-interface-review](rams-interface-review/SKILL.md) | Compare action hierarchy, controls, and interface copy in a real view. |
| [rams-preview-stress-test](rams-preview-stress-test/SKILL.md) | Test reachable edge cases, reflow, focus, and recovery. |
| [rams-motion-review](rams-motion-review/SKILL.md) | Decide whether a transition helps and coordinate its parts. |
| [rams-prototype](rams-prototype/SKILL.md) | Compare design alternatives against the same task and states. |
| [rams-touch-interaction](rams-touch-interaction/SKILL.md) | Check gestures, native scrolling, and mobile viewport behavior. |
| [rams-motion-performance](rams-motion-performance/SKILL.md) | Diagnose a slow response or dropped frames in the consuming application. |
| [rams-learn-criteria](rams-learn-criteria/SKILL.md) | Turn a specific design correction into a scoped project rule. |

RAMS adaptations draw on [Emil Kowalski's skills](https://github.com/emilkowalski/skills), [Jakub Krehel's interface review](https://github.com/jakubkrehel/skills), and [Impeccable](https://github.com/pbakaus/impeccable). Use the components, tokens, and design authority of the application you are working in.
