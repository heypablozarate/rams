import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import ts from "typescript";
import { readExampleInventory, verifyInstallPlans } from "./lib/consumer-example-inventory.mjs";
import { validateFoundations } from "../src/lib/foundations.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { values: options } = parseArgs({
  options: {
    browser: { type: "boolean" },
    negative: { type: "boolean" },
    offline: { type: "boolean" },
    report: { type: "string" },
    source: { type: "string" },
    catalog: { type: "string" },
  },
});
const defaultSource = existsSync(join(root, "distribution/public/rams.json")) ? "distribution/public" : "public/rams-source";
const source = resolve(options.source ?? join(root, defaultSource));
const catalogFile = resolve(options.catalog ?? join(root, "public/components.json"));
const readJSON = (path) => JSON.parse(readFileSync(path, "utf8"));
const writeJSON = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(command, args, { cwd, fail = false, output = false } = {}) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, env: process.env });
  if (result.error) throw result.error;
  if (!fail && result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed (${result.status})\n${result.stdout}${result.stderr}`);
  if (output && result.stdout) process.stdout.write(result.stdout);
  return result;
}

function install(args, app) {
  return JSON.parse(run(process.execPath, [join(source, "tools/install.mjs"), "--target", app, ...args]).stdout);
}

function makeConsumer(app, inventory) {
  const { manifest } = inventory;
  const expected = {};
  for (const [id, item] of Object.entries(manifest.items)) {
    for (const [pkg, version] of Object.entries(item.packages)) {
      if (Object.hasOwn(expected, pkg) && expected[pkg] !== version)
        throw new Error(`${id}: conflicting required versions for ${pkg}`);
      expected[pkg] = version;
    }
  }
  writeJSON(join(app, "package.json"), { name: "rams-example-verification", version: "0.0.0", private: true });
  const installation = install(["--items", Object.keys(manifest.items).join(",")], app);
  if (JSON.stringify(expected) !== JSON.stringify(installation.requiredPackages))
    throw new Error("Installer requirements differ from the declared packages");

  const lock = readJSON(join(root, "package-lock.json"));
  const devDependencies = Object.fromEntries(["typescript", "@types/react", "@types/react-dom", ...(options.browser ? ["vite"] : [])]
    .map((dependency) => [dependency, lock.packages[`node_modules/${dependency}`].version]));
  for (const { packages } of inventory.examples) Object.assign(devDependencies, packages);
  writeJSON(join(app, "package.json"), {
    name: "rams-example-verification",
    version: "0.0.0",
    private: true,
    type: "module",
    dependencies: {
      ...installation.requiredPackages,
      react: manifest.requirements.react,
      "react-dom": manifest.requirements.reactDom,
    },
    devDependencies,
  });
  run(npm, ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--no-package-lock", ...(options.offline ? ["--offline"] : [])], { cwd: app });

  // This is a standalone React tsconfig. No RAMS viewer paths or package aliases.
  writeJSON(join(app, "tsconfig.json"), {
    compilerOptions: {
      target: "ES2022", lib: ["ES2023", "DOM", "DOM.Iterable"], module: "ESNext",
      moduleResolution: "Bundler", jsx: "react-jsx", strict: true, skipLibCheck: true,
      esModuleInterop: true, noEmit: true, noUncheckedSideEffectImports: true,
    },
    include: ["src"],
  });
  writeFileSync(join(app, "src/styles.d.ts"), 'declare module "*.css";\ndeclare module "*.module.css" { const classes: Record<string, string>; export default classes; }\n');

  const entries = [];
  for (const { code, placement, plans, plannedItems, key, ...example } of inventory.examples) {
    const directory = join(app, placement);
    mkdirSync(directory, { recursive: true });
    const modulePath = `${placement}/${example.id}.tsx`;
    writeFileSync(join(app, modulePath), code + "\n");
    entries.push({ ...example, sha256: key, plannedItems, modulePath });
  }
  writeJSON(join(app, "example-manifest.json"), entries);
  const runtime = entries.filter((example) => example.renderableExport);
  const registry = runtime.map(({ id, modulePath, renderableExport }) =>
    `  ${JSON.stringify(id)}: () => import(${JSON.stringify(`./${modulePath.slice("src/".length).replace(/\.tsx$/, "")}`)}).then(module => ({ default: module.${renderableExport} })),`).join("\n");
  writeFileSync(join(app, "src/main.tsx"), `import { Suspense, lazy, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "./rams/styles.css";

const examples: Record<string, () => Promise<{ default: ComponentType }>> = {
${registry}
};
const id = new URLSearchParams(location.search).get("example");
const load = id && examples[id];
if (!id || !load) throw new Error("Select a known RAMS example");
const Example = lazy(load);
const container = document.getElementById("root");
if (!container) throw new Error("Missing application root");
createRoot(container).render(
  <Suspense fallback={null}><div data-example-id={id}><Example /></div></Suspense>,
);
`);
  writeFileSync(join(app, "index.html"), '<!doctype html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RAMS consumer examples</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>\n');
  return entries;
}

function checkExampleSource(inventory) {
  for (const { id, code, sources } of inventory.examples) {
    const parsed = ts.createSourceFile(`${id}.tsx`, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function check(node) {
      if (node.kind === ts.SyntaxKind.AnyKeyword)
        throw new Error(`${sources[0]}: explicit any in the example`);
      ts.forEachChild(node, check);
    }
    check(parsed);
    // Comments in displayed code may not suppress diagnostics or module resolution.
    if (/@ts-(?:ignore|nocheck|expect-error)\b/.test(code))
      throw new Error(`${sources[0]}: example uses a TypeScript suppression`);
  }
}

function compile(app, entries, fail = false) {
  const tsc = join(app, "node_modules/typescript/bin/tsc");
  const result = run(process.execPath, [tsc, "--project", "tsconfig.json", "--pretty", "false"], { cwd: app, fail: true });
  const diagnostic = result.stdout + result.stderr;
  if (result.status !== 0 && !fail) {
    const locations = new Map(entries.map(({ modulePath, sources }) => [modulePath, sources[0]]));
    const withOrigins = diagnostic.replace(/^([^\n(]+)(\(\d+,\d+\))/gm, (_, path, position) =>
      `${locations.get(path) ?? path}${position}`);
    throw new Error(`Consumer TypeScript failed:\n${withOrigins}`);
  }
  return { status: result.status, diagnostic };
}

function verifyNegativeCases(app, entries) {
  // Each failure is isolated, and removed before the complete clean compile.
  const file = join(app, "src/__invalid-example.tsx");
  const samples = [
    ["import", 'import { Missing } from "./rams/components/not-a-real-rams-item";\nexport const snippet = <Missing />;', /TS2307: Cannot find module .*not-a-real-rams-item/],
    ["variant", 'import { Button } from "./rams/components/button";\nexport const snippet = <Button variant="invented-variant">Keep</Button>;', /TS2322: Type '"invented-variant"'/],
  ];
  for (const [label, code, expected] of samples) {
    writeFileSync(file, code + "\n", { flag: "wx" });
    try {
      const result = compile(app, entries, true);
      if (!result.status || !expected.test(result.diagnostic)) throw new Error(`Negative ${label} check did not fail as expected:\n${result.diagnostic}`);
      console.log(`Negative case rejected: ${label} — ${result.diagnostic.split("\n").find((line) => expected.test(line)).trim()}`);
    } finally {
      rmSync(file);
    }
  }
}

function shellArgs(line) {
  const tokens = [];
  const expression = /\s*("[^"]*"|'[^']*'|[^\s"';&|>]+)(?=\s|$)/gy;
  const text = line.trim();
  while (expression.lastIndex < text.length) {
    const match = expression.exec(text);
    if (!match) throw new Error(`Unsupported shell syntax in documented command: ${line}`);
    tokens.push(match[1].replace(/^(["'])(.*)\1$/, "$2"));
  }
  return tokens;
}

function verifyGuideContexts(records, work) {
  const app = join(work, "commands-app");
  mkdirSync(app);
  writeJSON(join(app, "package.json"), { name: "rams-command-check", private: true });
  const profileDir = join(app, ".rams-private");
  const commandSources = [];
  const contexts = [];
  const sourceArgs = { "<component or behavior>": "explain a control", "<exact-id>": "button", "/path/to/your-app": app, "/path/to/app": app };
  const docsProfile = records.find((record) => record.portablePath === "docs/profiles.md" && record.language === "json");
  if (docsProfile) {
    const profile = JSON.parse(docsProfile.code);
    mkdirSync(profileDir);
    writeJSON(join(profileDir, "profile.json"), profile);
    writeFileSync(join(profileDir, "guidelines.md"), "# Example project rules\n");
    writeFileSync(join(profileDir, "identity.css"), "/* Example project stylesheet. */\n");
  }
  for (const record of records) {
    if (record.kind === "context") {
      const notes = {
        "docs/profiles.md": "Parsed as JSON and loaded by the documented profile discovery command.",
        "docs/install-prompt.md": "Agent prompt with human placeholders for an agent with tools.",
        "public/foundations-guide.md": "Validated with the RAMS foundation validator after merging the illustrated overrides into the real token source in memory.",
      };
      const note = notes[record.portablePath ?? record.file];
      if (!note) throw new Error(`${record.location}: unclassified ${record.language} documentation fence`);
      if (record.language === "json") {
        const fragment = JSON.parse(record.code);
        if (record.file === "public/foundations-guide.md") {
          const tokens = readJSON(join(root, "tokens.json"));
          tokens.foundationOverrides = {
            ...tokens.foundationOverrides,
            ...Object.fromEntries(Object.entries(fragment).map(([theme, overrides]) =>
              [theme, { ...tokens.foundationOverrides?.[theme], ...overrides }])),
          };
          validateFoundations(tokens);
        }
      }
      contexts.push({ path: record.location, reason: note });
      continue;
    }
    for (const line of record.code.split("\n").filter((text) => text.trim())) {
      const [command, script, ...args] = shellArgs(line);
      if (["README.md", "docs/EXAMPLE-VALIDATION.md"].includes(record.file) && command === "npm") {
        const [action, ...parameters] = [script, ...args];
        const packageScripts = readJSON(join(root, "package.json")).scripts;
        if (action === "ci" && parameters.includes("--ignore-scripts") && parameters.every((parameter) => ["--ignore-scripts", "--no-audit", "--no-fund"].includes(parameter)) && existsSync(join(root, "package-lock.json")) ||
            action === "run" && Object.hasOwn(packageScripts, parameters[0])) {
          commandSources.push({ path: record.location, command: line, verification: "Authoring setup, uses the committed lock and declared npm scripts. Viewer build runs separately; preview is a long-running server." });
          continue;
        }
      }
      const packageScript = script?.replace(/^public\/rams-source\//, "");
      if (command !== "node" || !["tools/install.mjs", "tools/discover.mjs", "skills/install.mjs"].includes(packageScript))
        throw new Error(`${record.location}: no context for documented command: ${line}`);
      const resultText = run(process.execPath, [resolve(source, packageScript), ...args.map((arg) => sourceArgs[arg] ?? arg)], { cwd: source }).stdout;
      if (packageScript === "skills/install.mjs") {
        if (!existsSync(join(app, ".agents/skills/rams-implement/SKILL.md"))) throw new Error(`${record.location}: skill installation did not produce rams-implement`);
      } else {
        const result = JSON.parse(resultText);
        if (!result || typeof result !== "object") throw new Error(`${record.location}: documented command returned no structured result`);
        if (packageScript === "tools/install.mjs" && result.status !== (args.includes("--dry-run") ? "dry-run" : "installed"))
          throw new Error(`${record.location}: installer did not confirm its documented mode`);
      }
      commandSources.push({ path: record.location, command: line, verification: "Executed with a temporary consumer and concrete documented placeholders." });
    }
  }
  return { commandSources, contexts };
}

async function main() {
  const inventory = readExampleInventory({ root, source, catalogFile });
  checkExampleSource(inventory);
  const errors = verifyInstallPlans(inventory, source);
  if (errors.length) throw new Error(`Incomplete documented installation plans:\n${errors.join("\n")}`);
  const work = mkdtempSync(join(realpathSync(tmpdir()), "rams-consumer-examples-"));
  try {
    const app = join(work, "fixture");
    mkdirSync(app);
    const entries = makeConsumer(app, inventory);
    if (options.negative) verifyNegativeCases(app, entries);
    compile(app, entries);
    const { commandSources, contexts } = verifyGuideContexts(inventory.records, work);
    const totals = {
      families: inventory.catalog.entries.length,
      catalogVariants: inventory.variants.size,
      installedItems: inventory.evidence.size,
      uniqueTypeScriptExamples: entries.length,
      renderableExamples: entries.filter(({ renderableExport }) => renderableExport).length,
      installedRecipes: entries.filter(({ installedRecipe }) => installedRecipe).length,
      partialExamples: entries.filter(({ kind }) => kind === "partial").length,
      commands: commandSources.length,
      supplementaryFences: contexts.length,
    };
    if (options.report) {
      writeJSON(resolve(options.report), {
        totals, examples: entries, items: Object.fromEntries(inventory.evidence),
        variants: Object.fromEntries(inventory.variants), commands: commandSources, contexts,
      });
    }
    console.log(JSON.stringify(totals, null, 2));
    console.log("RAMS consumer examples passed strict TypeScript and documented installation-plan checks.");
    if (options.browser)
      run(process.execPath, [join(root, "scripts/check-example-browser.mjs"), "--consumer", app,
        ...(options.report ? ["--report", resolve(options.report) + ".browser.json"] : [])], { cwd: root, output: true });
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

await main();
