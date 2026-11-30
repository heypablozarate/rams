# Project context

This is an Elyx design project. `.elyx` files contain the designs, and
`elyx.json` contains project settings.

## About this project

This canvas is the editable visual library of RAMS. Start at `RAMS.elyx` or open a category in `catalog/`. The catalog follows the active variants in the parent RAMS repository. Read `README.md` for the visual navigation and source paths.

## Structure

- `foundations/` holds the shared design foundations.
- `library/` holds editable family sources. `catalog/` groups their instances by function.
- `states/` compares initial and changed states. `responsive/` holds compact and wide specimens.
- `tokens/` supplies semantic color, shape, typography, density, and motion references.
- `resources/assets/` holds local media and vectors. `resources/fonts/` contains the bundled Geist faces and their SIL Open Font License.

## Working in this project

- Reuse library instances and role tokens. Keep the light and dark context working.
- Preserve stable family and variant IDs in layer metadata. Resolve the tree, render edited boards, and run project-wide Elyx diagnostics.
- Use the public font profile and preserve the bundled font license.
- This is a visual library. Controls and effects are illustrated in state specimens from the parent runtime.
