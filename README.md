# RAMS by PabloZarate™

RAMS is a design system for React. The catalog includes interactive component previews, usage and code, and guides for color, typography, shape, density, and motion. This edition uses the bundled Geist fonts.

## Run the catalog

Use Node.js 24 and npm. From the repository root, install the locked dependencies and start the development server.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

## Build the static site

```sh
npm run build
npm run preview
```

The build generates the catalog documents and source listings, checks TypeScript, and writes the static site to `dist/`. It verifies the code listings, the source package manifest, and the fonts in the finished site. A static host can serve that directory at the domain root. For deployment at a mounted path, set `RAMS_CATALOG_BASE=/rams/ npm run build` and serve the index at `/rams` with files beneath `/rams/`. Component pages use hash routes such as `/rams#/components/signature-pad`.

## Verify examples and usage contracts

After building the catalog, run `npm run docs:verify -- --negative`. The verification
uses the source installer in a temporary React/TypeScript app with the dependencies
reported by the installer. It checks published examples and the links, cited guides
and generated contract content. The negative checks reject a missing import, an
invalid variant and stale or broken usage references.

Install Chromium with `node node_modules/playwright-core/cli.js install chromium`.
Pass `--browser` to verify the installed examples in Chromium. Run
`node scripts/check-example-browser.mjs --catalog-build dist` for the catalog
previews. The browser report distinguishes mounting from behavior assertions.

Regenerate the YAML with `node scripts/usage-contracts.mjs --write` after editing
a source decision or guide, and rerun the build to verify the result. Open a
family’s usage contract from its Documentation tab or use `get_component` in the
local MCP. From a terminal, try
`node public/rams-source/tools/discover.mjs --query 'tooltip or popover'`.
Both options cite the Surfaces guide. Use `--item tooltip` or `--item popover`
for the exact family contract path.

## Edit the design library in Elyx

Open the [`RAMS/`](RAMS/) folder as an Elyx project, then open `RAMS.elyx`. The public library uses bundled Geist fonts and includes 151 component families, 268 variants, and 1,871 registered states. The [RAMS introduction boards](RAMS/screens/rams-introduction.elyx) contain editable sans and serif compositions. See the [Elyx project guide](RAMS/README.md) for the canvas, documentation search and state boards.

## Use RAMS skills

Install the RAMS skills into your project with Node.js 22 or newer. From this checkout, run:

```sh
node public/rams-source/skills/install.mjs --target "/path/to/app"
```

Open a new chat in the application project and ask to use RAMS. The installer sets up the project instructions for automatic selection and verification. For an existing app, use `--activate-only` to add the instructions without reinstalling. See the [skills guide](public/rams-source/skills/README.md).

## Use a component

Browse the [component catalog](https://lab.pablozarate.com/rams/catalog) and install selected components from this GitHub checkout:

```sh
node public/rams-source/tools/install.mjs --target /path/to/app --items button,input,label --dry-run
node public/rams-source/tools/install.mjs --target /path/to/app --items button,input,label
```

Add the dependencies reported by the installer with your app's package manager. See the [source README](public/rams-source/README.md) for imports and requirements.

## Licenses

The distributable source includes its [license](public/rams-source/LICENSE) and [attribution notices](public/rams-source/NOTICE.md). The Geist fonts include the [SIL Open Font License](public/rams-source/fonts/OFL.txt). The catalog retains the [original contributions notice](public/legal/OWN-CONTRIBUTIONS.txt) and [third-party notices](public/legal/). These notices retain their existing scope.
