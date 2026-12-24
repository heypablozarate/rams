# RAMS by PabloZarate™

RAMS is a React design system distributed as source: install the components an application needs, keep their styles and usage contracts with the application, and compose them with that application's data and services. It includes foundations for color, typography, shape, density, and motion, alongside components and documented interaction rules.

Browse the public [RAMS catalog](https://lab.pablozarate.com/rams) to see the components, their examples, and the design foundations.

## Install RAMS in an application

Start here when adding RAMS to another app. Clone the [RAMS GitHub repository](https://github.com/heypablozarate/rams) locally, then run the installer from its root. You need Node.js 22.12 or newer, and the consuming application needs React 19, TypeScript, and a build tool that supports CSS imports.

```sh
node public/rams-source/tools/install.mjs --target /path/to/your-app --items button,input,label --dry-run
node public/rams-source/tools/install.mjs --target /path/to/your-app --items button,input,label
```

The dry run reports the files and dependency versions before changing the application. The installer copies the selected source, shared styles, guides, and usage contracts into `src/rams`; it does not install packages or overwrite a file with different bytes. Add the reported dependencies with the application's package manager, import `./rams/styles.css` once, then import the components from `./rams/components/<component>`.

See the [source installation guide](public/rams-source/README.md#install) for the complete requirements, dependency plan, imports, and conflict behavior.

## What to explore

- The public [catalog](https://lab.pablozarate.com/rams) for interactive component examples and foundations.
- The [source inventory](public/rams-source/rams.json) for available item IDs, dependencies, and generated usage contracts.
- The [component and foundation guides](public/rams-source/README.md#find-a-pattern) when deciding which pattern fits an interaction.

## Use the criteria with an agent

RAMS gives an agent criteria to choose between similar components instead of selecting by name alone. For example, an agent implementing an export action can look up the choice between Tooltip and Popover:

```sh
node public/rams-source/tools/discover.mjs --query "tooltip or popover"
node public/rams-source/tools/discover.mjs --item tooltip
```

The result directs a short, non-interactive explanation of an already named control to Tooltip, while a small panel containing editable settings belongs in Popover. The installer carries these contracts into `src/rams/usage`; read the canonical [Tooltip or Popover guidance](public/rams-source/docs/surfaces.md#tooltip-or-popover) and the selected component source before implementing it.

The [mandatory interface quality requirements](public/rams-source/docs/interface-quality.md) establish ten practical criteria for every RAMS consumer. The core installer includes them and the CLI/MCP return them with composition rules.

## RAMS skills for coding agents

Use [RAMS UI Research](public/rams-source/skills/rams-ui-research/SKILL.md) to investigate an interface decision before implementation. Compare real patterns, resolve the official RAMS composition, and hand off an observable acceptance case. Ask “Research how to insert images in our editor with RAMS and recommend one interaction with evidence.”

Use [RAMS Design Evals](public/rams-source/skills/rams-design-evals/SKILL.md) to evaluate a flow against a brief or compare two implementations. Ask “Evaluate the checkout with RAMS Design Evals. Verify recovery after a failed submission and cite evidence for each finding.”

Install the optional skills separately from components:

```sh
node public/rams-source/skills/install.mjs --target "/path/to/your-app"
```

The installer adds the RAMS workflow to the target project's active agent instructions. For activation-only mode, existing installations, and the available skills, see the [skills guide](public/rams-source/skills/README.md).

## Develop the catalog

The catalog is developed from this repository. Install the locked dependencies, then start or build the local site:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

To build and preview the static site instead:

```sh
npm run build
npm run preview
```

`npm run build` type-checks the project, generates catalog documents and source listings, and writes the static site to `dist/`. For a mounted deployment path, use `RAMS_CATALOG_BASE=/rams/ npm run build`; component pages use hash routes such as `/rams#/components/signature-pad`.

## Verify catalog and consumer examples

After building, verify the published examples, source installer, guides, and generated contracts:

```sh
npm run docs:verify -- --negative
```

For browser checks, install Chromium with `node node_modules/playwright-core/cli.js install chromium`, pass `--browser` to the documentation verification, and run `node scripts/check-example-browser.mjs --catalog-build dist` for the catalog previews. Regenerate contracts after editing a source decision or guide with `node scripts/usage-contracts.mjs --write`, then rebuild.

## Licenses

The distributable source includes its [license](public/rams-source/LICENSE) and [attribution notices](public/rams-source/NOTICE.md). The Geist fonts include the [SIL Open Font License](public/rams-source/fonts/OFL.txt). The catalog retains the [original contributions notice](public/legal/OWN-CONTRIBUTIONS.txt) and [third-party notices](public/legal/). These notices retain their existing scope.
