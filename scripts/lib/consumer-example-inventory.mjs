import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, posix, resolve } from "node:path";
import ts from "typescript";

const digest = (text) => createHash("sha256").update(text).digest("hex");
const readJSON = (file) => JSON.parse(readFileSync(file, "utf8"));
const unique = (values) => [...new Set(values)].sort();
const scriptExtension = /\.[cm]?tsx?$/;

function parse(source, file) {
  return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}

function importReferences(file) {
  const references = new Set();
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
    if (ts.isIdentifier(node)) references.add(node.text);
    ts.forEachChild(node, visit);
  }
  visit(file);
  return file.statements.flatMap((statement) => {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) return [];
    const { importClause: clause } = statement;
    const bindings = [clause?.name?.text];
    if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) {
      bindings.push(clause.namedBindings.name.text);
    } else if (clause?.namedBindings) {
      for (const binding of clause.namedBindings.elements) {
        if (!binding.isTypeOnly) bindings.push(binding.name.text);
      }
    }
    return [{
      specifier: statement.moduleSpecifier.text,
      used: Boolean(!clause?.isTypeOnly && bindings.some((name) => references.has(name))),
    }];
  });
}

function renderable(file, label) {
  const declarations = file.statements.filter((node) => ts.isFunctionDeclaration(node));
  const defaultExport = file.statements.find((node) => ts.isExportAssignment(node) && !node.isExportEquals);
  const declaration = defaultExport
    ? declarations.find((node) => node.name?.text === defaultExport.expression.getText(file))
    : declarations.find((node) => node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword));
  if (!declaration) return null;
  if (declaration.parameters.length)
    throw new Error(`${label}: renderable export requires an explicit context for its props`);
  return defaultExport || declaration.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword)
    ? "default"
    : declaration.name.text;
}

function* markdownBlocks(path, text) {
  const lines = text.split("\n");
  for (let index = 0; index < lines.length; index++) {
    const opened = /^\s*(`{3,}|~{3,})(.*)$/.exec(lines[index]);
    if (!opened) continue;
    const [, opener, info] = opened;
    const end = new RegExp(`^\\s*${opener[0]}${"{"+opener.length+",}"}\\s*$`);
    const line = index + 1;
    const body = [];
    while (++index < lines.length && !end.test(lines[index])) body.push(lines[index]);
    if (index === lines.length) throw new Error(`${path}:${line}: unclosed Markdown fence`);
    yield { file: path, line, language: info.trim().split(/\s+/)[0], code: body.join("\n") };
  }
}

function sdkReference(from, specifier) {
  return posix.normalize(posix.join(posix.dirname(from), specifier));
}

function findSDKFile(path, manifest) {
  const files = [path, ...[".tsx", ".ts", ".d.ts", ".jsx", ".js", ".mjs", "/index.ts", "/index.tsx"].map((extension) => path + extension)];
  return files.find((file) => Object.hasOwn(manifest.files, file));
}

function markdownContext(block) {
  const { file, code } = block;
  const { portablePath } = block;
  if (portablePath === "docs/authentication.md") {
    return {
      kind: "partial",
      placement: "src/auth",
      reason: "The guide defines a provider button with a required application callback. The fixture records actual local activation and makes no authentication request.",
      suffix: `\nimport { useState } from "react";
export default function ProviderActionFixture() {
  const [started, setStarted] = useState(false);
  return <><ProviderAction label="Continue to sign in" onStart={() => setStarted(true)} />
    <p role="status">{started ? "Provider action invoked." : "Ready to sign in."}</p></>;
}`,
      renderableExport: "default",
      items: ["button"],
    };
  }
  if (portablePath === "docs/surfaces.md") {
    const source = parse(code, file);
    const expression = source.statements.at(-1);
    if (!expression || !ts.isExpressionStatement(expression) || !ts.isJsxElement(expression.expression))
      throw new Error(`${file}:${block.line}: expected the documented JSX fragment`);
    return {
      kind: "partial",
      reason: "Mount the guide's top-level JSX as a component with its supplied imports. This tooltip explains the control; the example does not implement an export action.",
      code: code.slice(0, expression.getStart(source)) + "export default function TooltipGuide() {\n  return (" + expression.expression.getText(source) + ");\n}\n",
      renderableExport: "default",
      items: ["tooltip", "button"],
    };
  }
  if (portablePath === "README.md" && parse(code, file).statements.every(ts.isImportDeclaration)) {
    return {
      kind: "partial",
      reason: "Import-only setup. Check that the stylesheet and named exports resolve in src/App.tsx; it has no UI to mount.",
      renderableExport: null,
      items: ["button", "input", "label"],
    };
  }
  if (portablePath === "docs/motion-public-header.md" && code.includes('"next/link"')) {
    const parsed = parse(code, file);
    const expression = parsed.statements.at(-1);
    if (!expression || !ts.isExpressionStatement(expression) || !ts.isJsxSelfClosingElement(expression.expression))
      throw new Error(`${file}:${block.line}: expected the documented Next.js JSX fragment`);
    return {
      kind: "partial",
      reason: "Typed with the real Next.js Link and caller-owned navigation data. Next.js prefetch requires an application router; this standalone Vite fixture mounts the catalog's native-link PublicHeader separately.",
      code: code.slice(0, expression.getStart(parsed)) + `import { PublicHeader } from "./rams/components/motion-public-header";
const pathname = "/editions";
const navigation = [{ href: pathname, label: "Editions" }];
const navigationLabels = {
  primaryNavigationLabel: "Main", mobileNavigationLabel: "Mobile",
  openNavigationLabel: "Open navigation", closeNavigationLabel: "Close navigation", menuLabel: "Menu",
};
function Brand() { return <span>Press Archive</span>; }
export function NextPublicHeader() { return (${expression.expression.getText(parsed)}); }
`,
      renderableExport: null,
      items: ["motion-public-header"],
      packages: { next: "16.5.0" },
    };
  }
  if (file === "public/motion-guide.md") return { items: ["motion-faq-section"] };
  return {};
}

function docId(path) {
  return path.replace(/^(?:distribution\/public|public\/rams-source)\/(?:docs\/)?|^public\//, "").replace(/\.md$/, "").toLowerCase();
}

export function readExampleInventory({ root, source, catalogFile }) {
  const manifest = readJSON(resolve(source, "rams.json"));
  const catalog = readJSON(catalogFile);
  const internalCatalog = readJSON(resolve(root, "src/catalog/catalog-data.json"));
  const primaryByFile = new Map(Object.entries(manifest.items).map(([id, item]) => {
    const primary = item.files.find((file) => basename(file).replace(scriptExtension, "") === id);
    if (!primary) throw new Error(`${id}: no same-name public entry point; locate its API before adding examples`);
    return [primary, id];
  }));
  const examples = new Map();
  const records = [];
  const variants = new Map();
  const internal = new Map(internalCatalog.flatMap((family) => family.variants.map((variant) => [variant.id, { family: family.id, ...variant }])));

  for (const family of catalog.entries) {
    for (const variant of family.variants) {
      const original = internal.get(variant.id);
      if (original?.family !== family.id || variants.has(variant.id)) throw new Error(`Unknown, moved or duplicate catalog variant: ${family.id}/${variant.id}`);
      const code = variant.usage.example.trim();
      const key = digest(code);
      const path = variant.links.documentation;
      const record = examples.get(key) ?? {
        id: variant.id,
        key,
        code,
        kind: "consumption",
        placement: "src",
        sources: [],
        variants: [],
        internalDemos: [],
        plans: [],
        renderableExport: renderable(parse(code, path), path),
      };
      if (!record.renderableExport) throw new Error(`${path}: expected an exported React example`);
      record.variants.push(variant.id);
      record.internalDemos.push({
        variant: variant.id,
        files: original.codeFiles,
        export: original.exportName,
        preview: variant.links.preview,
      });
      record.plans.push({ location: path, items: variant.installation.items });
      record.expectedMarkdown ??= new Set();
      record.expectedMarkdown.add(path.split("#")[0].slice(1));
      record.expectedMarkdown.add("llms-full.txt");
      examples.set(key, record);
      variants.set(variant.id, { example: record.id, family: family.id });
    }
  }
  if (variants.size !== internal.size) throw new Error("Published examples do not cover every active catalog variant");

  const portableRoot = source === resolve(root, "public/rams-source") ? "public/rams-source" : "distribution/public";
  const authoringGuides = existsSync(resolve(root, "docs")) ? readdirSync(resolve(root, "docs")).filter((name) => name.endsWith(".md")).map((name) => `docs/${name}`) : [];
  const guidePaths = ["README.md", ...authoringGuides,
    ...["action-hierarchy-guide", "component-integration", "foundations-guide", "motion-guide", "shape-guide"].map((name) => `public/${name}.md`),
    "public/llms-full.txt",
    ...readdirSync(resolve(root, "public/components")).filter((name) => name.endsWith(".md")).map((name) => `public/components/${name}`)];
  const portableGuides = Object.keys(manifest.files).filter((name) => /^(?:README\.md|AGENTS\.md|(?:docs|skills)\/.+\.md)$/.test(name));
  const guides = [
    ...guidePaths.map((file) => [file, resolve(root, file), undefined]),
    ...portableGuides.map((file) => [`${portableRoot}/${file}`, resolve(source, file), file]),
  ];
  const blockCounts = new Map();

  for (const [file, physicalPath, portablePath] of guides) {
    for (const block of markdownBlocks(file, readFileSync(physicalPath, "utf8"))) {
      const key = digest(block.code.trim());
      const location = `${file}:${block.line}`;
      if (examples.has(key)) {
        const example = examples.get(key);
        example.sources.push(location);
        example.expectedMarkdown?.delete(file.replace(/^public\//, ""));
        continue;
      }
      if (!/^(?:jsx?|tsx?)$/.test(block.language)) {
        records.push({ ...block, portablePath, kind: /^(?:sh|shell|bash)$/.test(block.language) ? "command" : "context", location });
        continue;
      }
      if (/^public\/(?:components\/|llms-full\.txt$)/.test(file))
        throw new Error(`${location}: generated example does not match the catalog JSON`);
      if (["docs/ACTION-HIERARCHY.md", "docs/MOTION.md"].includes(file)) continue; // compared against the generated counterpart below
      const number = (blockCounts.get(file) ?? 0) + 1;
      blockCounts.set(file, number);
      const context = markdownContext({ ...block, portablePath });
      const code = (context.code ?? block.code) + (context.suffix ?? "");
      const id = `guide-${docId(file)}-${number}`;
      const placement = context.placement ?? "src";
      const imports = importReferences(parse(code, file));
      const items = context.items ?? unique(imports.map(({ specifier }) => {
        const path = sdkReference(`${placement}/example.tsx`, specifier).replace(/^src\/rams\//, "");
        return primaryByFile.get(findSDKFile(path, manifest));
      }).filter(Boolean));
      const renderableExport = context.renderableExport === undefined ? renderable(parse(code, file), location) : context.renderableExport;
      if (!renderableExport && !context.reason)
        throw new Error(`${location}: export a renderable example or provide its explicit fragment context`);
      examples.set(key, {
        id, key, code, placement, sources: [location], variants: [], internalDemos: [],
        kind: context.kind ?? "consumption",
        reason: context.reason,
        renderableExport,
        plans: [{ location, items }], packages: context.packages,
      });
    }
  }
  for (const [sourceGuide, outputGuide] of [
    ["docs/ACTION-HIERARCHY.md", "public/action-hierarchy-guide.md"],
    ["docs/MOTION.md", "public/motion-guide.md"],
  ]) {
    if (!existsSync(resolve(root, sourceGuide))) continue;
    const authority = [...markdownBlocks(sourceGuide, readFileSync(resolve(root, sourceGuide), "utf8"))];
    const delivered = [...markdownBlocks(outputGuide, readFileSync(resolve(root, outputGuide), "utf8"))];
    if (JSON.stringify(authority.map(({ code }) => code)) !== JSON.stringify(delivered.map(({ code }) => code)))
      throw new Error(`${outputGuide}: example differs from ${sourceGuide}`);
    for (const block of authority) examples.get(digest(block.code.trim()))?.sources.push(`${sourceGuide}:${block.line}`);
  }

  for (const [primary, id] of primaryByFile) {
    if (!primary.startsWith("examples/")) continue;
    const code = readFileSync(resolve(source, primary), "utf8");
    const entry = renderable(parse(code, primary), primary);
    if (!entry) throw new Error(`${primary}: expected a renderable consumer recipe`);
    const modulePath = "./rams/" + primary.replace(scriptExtension, "");
    const adapter = `export { ${entry} as default } from ${JSON.stringify(modulePath)};\n`;
    examples.set(digest(adapter), {
      id: `installed-${id}`, key: digest(adapter), code: adapter, placement: "src",
      kind: "consumption", sources: [`${portableRoot}/${primary}`], variants: [],
      internalDemos: [], plans: [{ location: primary, items: [id] }],
      renderableExport: "default", installedRecipe: primary,
    });
  }

  const evidence = new Map(Object.keys(manifest.items).map((id) => [id, []]));
  for (const example of examples.values()) {
    if (example.expectedMarkdown?.size) throw new Error(`${example.id}: missing published Markdown example in ${[...example.expectedMarkdown].join(", ")}`);
    delete example.expectedMarkdown;
    const file = parse(example.code, `${example.id}.tsx`);
    const imports = importReferences(file);
    if (example.installedRecipe) {
      imports.push({ specifier: "./rams/" + example.installedRecipe, used: true });
    }
    const uses = new Set();
    for (const { specifier, used } of imports) {
      if (specifier.startsWith("@/")) throw new Error(`${example.sources[0]}: private import ${specifier}`);
      if (!specifier.startsWith(".")) continue;
      const consumerPath = sdkReference(`${example.placement}/${example.id}.tsx`, specifier);
      if (!consumerPath.startsWith("src/rams/")) throw new Error(`${example.sources[0]}: undocumented local import ${specifier}`);
      const target = findSDKFile(consumerPath.slice("src/rams/".length), manifest);
      if (!target) throw new Error(`${example.sources[0]}: public import does not exist: ${specifier}`);
      if (used && primaryByFile.has(target)) uses.add(primaryByFile.get(target));
    }
    example.items = [...uses].sort();
    example.plannedItems = unique(example.plans.flatMap(({ items }) => items));
    for (const id of example.items) evidence.get(id).push(example.id);
  }
  const missing = [...evidence].filter(([, links]) => !links.length).map(([id]) => id);
  if (missing.length) throw new Error(`No executable consumer example uses these installed items: ${missing.join(", ")}`);

  return { catalog, manifest, examples: [...examples.values()], records, evidence, variants };
}

export function verifyInstallPlans(inventory, source) {
  const { manifest } = inventory;
  const sdkImports = new Map();
  const readImports = (path) => {
    if (sdkImports.has(path)) return sdkImports.get(path);
    const code = readFileSync(resolve(source, path), "utf8");
    let values = [];
    if (scriptExtension.test(path)) {
      const file = parse(code, path);
      values = ts.preProcessFile(code, true, true).importedFiles.map(({ fileName }) => fileName);
      function visit(node) {
        if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteral(node.arguments[0]))
          values.push(node.arguments[0].text);
        ts.forEachChild(node, visit);
      }
      visit(file);
    } else if (path.endsWith(".css")) {
      values = [...code.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g)].map((match) => match[1]);
    }
    sdkImports.set(path, unique(values));
    return sdkImports.get(path);
  };

  const errors = [];
  for (const example of inventory.examples) {
    const exampleImports = ts.preProcessFile(example.code, true, true).importedFiles.map(({ fileName }) => fileName);
    for (const { location, items } of example.plans) {
      const files = new Set(manifest.coreFiles);
      const packages = new Set(["react", "react-dom", ...Object.keys(example.packages ?? {})]);
      for (const id of items) {
        const item = manifest.items[id];
        if (!item) throw new Error(`${location}: unknown installed example item ${id}`);
        for (const file of item.files) files.add(file);
        for (const name of Object.keys(item.packages)) packages.add(name);
      }
      const visited = new Set();
      function verify(from, imports) {
        for (const specifier of imports) {
          if (!specifier.startsWith(".")) {
            const pkg = specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");
            if (!packages.has(pkg)) errors.push(`${location}: undeclared package ${pkg} imported by ${from}`);
            continue;
          }
          const path = sdkReference(from, specifier).replace(/^src\/rams\//, "");
          const resolved = findSDKFile(path, manifest);
          if (!resolved || !files.has(resolved)) {
            errors.push(`${location}: plan [${items.join(", ")}] does not install ${path} (imported by ${from})`);
            continue;
          }
          if (visited.has(resolved)) continue;
          visited.add(resolved);
          verify(resolved, readImports(resolved));
        }
      }
      verify(`${example.placement}/${example.id}.tsx`, exampleImports);
    }
  }
  return unique(errors);
}
