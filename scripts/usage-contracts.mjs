import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";
import catalog from "../src/catalog/catalog-data.json" with { type: "json" };
import { getSourceInstallItem } from "../src/catalog/installation.ts";
import { getPreviewContract } from "../src/catalog/preview-contracts.ts";
import { getUsageGuide } from "../src/catalog/usage-guides.ts";

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const sdkDirectory = existsSync("distribution/public/rams.json") ? "distribution/public" : "public/rams-source";
const regenerate = sdkDirectory === "distribution/public" ? "npm run catalog" : "node scripts/usage-contracts.mjs --write";
const site = "https://lab.pablozarate.com/rams";
const choicesPath = "component-choices.json";
const sourceOf = (path, location = {}) => ({
  path,
  url: `${site}/rams-source/${path}${location.anchor ? "#" + location.anchor : ""}`,
  ...location,
});
const pending = (reason, source) => ({ status: "pending-validation", reason, source });
const documented = (text, source) => ({ status: "documented", text, source });

export function usageContractPath(family) {
  if (!idPattern.test(family)) throw Error("Invalid usage contract family: " + family);
  return `usage/${family}/usage.yml`;
}

function catalogSource(family, variant) {
  const anchor = variant.id;
  const path = `components/${family}.md`;
  return { path, anchor, url: `${site}/${path}#${anchor}` };
}

function decisionSources(choices, items, read) {
  const byItem = new Map();
  const seen = new Set();
  for (const [index, { id, options }] of choices.entries()) {
    if (!idPattern.test(id) || seen.has(id) || Object.keys(options).length < 2) {
      throw Error("Invalid or duplicate component decision: " + id);
    }
    seen.add(id);
    for (const [itemId, option] of Object.entries(options)) {
      if (!Object.hasOwn(items, itemId)) throw Error(`Unknown item in decision ${id}: ${itemId}`);
      if (!option.when?.trim()) throw Error(`Missing usage decision in ${id}: ${itemId}`);
      const recordSource = sourceOf(choicesPath, { pointer: `/${index}/options/${itemId}` });
      let source = recordSource;
      if (option.source) {
        const { path, anchor } = option.source;
        if (!/^docs\/[a-z0-9-]+\.md$/.test(path) || !idPattern.test(anchor)) {
          throw Error(`Invalid guide reference in decision ${id}: ${itemId}`);
        }
        const text = read(path);
        const marker = `<a id="${anchor}"></a>`;
        const location = text.indexOf(marker);
        const section = location < 0 ? "" : text.slice(location + marker.length).split(/\n(?:<a id=|## )/).slice(0, 2).join("\n");
        for (const quote of [option.when, option.avoid].filter(Boolean)) {
          if (!section.includes(quote)) throw Error(`Stale usage decision ${id}/${itemId} at ${path}#${anchor}: ${quote}`);
        }
        source = sourceOf(path, { anchor });
      }
      const entries = byItem.get(itemId) ?? [];
      entries.push({
        id,
        when: documented(option.when, source),
        ...(option.avoid ? { avoid: documented(option.avoid, source) } : {}),
        alternatives: Object.keys(options).filter(other => other !== itemId)
          .map(other => ({ item: other, source: recordSource })),
      });
      byItem.set(itemId, entries);
    }
  }
  return byItem;
}

function block(value, level = 0) {
  const indent = " ".repeat(level);
  if (Array.isArray(value)) {
    return value.map(item => {
      const literal = scalar(item);
      return literal === undefined ? `${indent}-\n${block(item, level + 2)}` : `${indent}- ${literal}`;
    }).join("\n");
  }
  return Object.entries(value).map(([key, item]) => {
    const literal = scalar(item);
    return literal === undefined ? `${indent}${key}:\n${block(item, level + 2)}` : `${indent}${key}: ${literal}`;
  }).join("\n");
}

function scalar(value) {
  if (Array.isArray(value)) return value.length ? undefined : "[]";
  return typeof value === "object" && value !== null ? undefined : JSON.stringify(value);
}

function namedExample(items, id) {
  return items[id].files.find(file => file === `examples/${id}.tsx`);
}

export function compileUsageContracts(items, version, read) {
  const contractFiles = new Map();
  const itemPaths = new Map();
  const ownDecisions = decisionSources(JSON.parse(read(choicesPath)), items, read);
  const commonRule = sourceOf("AGENTS.md");
  const foundations = sourceOf("docs/foundations.md");
  const interfaceQuality = sourceOf("docs/interface-quality.md");
  const referenced = new Map();

  function record(path, contract) {
    if (contractFiles.has(path)) throw Error("Duplicate usage contract path: " + path);
    for (const id of contract.installableItems) {
      if (itemPaths.has(id)) throw Error("Item belongs to more than one usage contract: " + id);
      itemPaths.set(id, path);
    }
    const content = "# Generated from the RAMS catalog and cited guidance. See the repository README for regeneration.\n";
    contractFiles.set(path, content + block({
      format: "rams-usage",
      schemaVersion: 1,
      version,
      ...contract,
      sharedRules: [commonRule, foundations, interfaceQuality],
    }) + "\n");
  }

  for (const family of catalog) {
    const variants = family.variants.map(variant => {
      const id = getSourceInstallItem(variant);
      if (!Object.hasOwn(items, id)) throw Error(`Unknown item for usage contract ${variant.id}: ${id}`);
      return { variant, id };
    });
    const installableItems = [...new Set(variants.map(({ id }) => id))];
    const entries = variants.map(({ variant, id }) => {
      const source = catalogSource(family.id, variant);
      const guide = getUsageGuide(variant);
      const preview = getPreviewContract(variant);
      const use = preview.demonstrates.includes(guide.summary) ? preview.demonstrates[0] : guide.summary;
      const forbidden = guide.guidelines.filter(text => /^(?:Avoid (?:using|choosing)|Do not (?:use|choose)|Never (?:use|choose))\b/i.test(text));
      const decisions = ownDecisions.get(id) ?? [];
      referenced.set(source.path + "#" + source.anchor, [use, ...guide.guidelines, ...preview.limits]);
      const alternatives = [
        ...decisions.flatMap(decision => decision.alternatives),
        ...variants.filter(other => other.variant.id !== variant.id).map(other => ({
          item: other.id,
          variant: other.variant.id,
          source: catalogSource(family.id, other.variant),
        })),
      ];
      return {
        id: variant.id,
        label: variant.label,
        item: id,
        guide: sourceOf(items[id].documentation),
        whenToUse: decisions.length
          ? decisions.map(decision => decision.when)
          : [{ ...documented(use, source), scope: "documented-scenario" }, pending("Selection criteria beyond this documented scenario require validation.", source)],
        whenToAvoid: [
          ...decisions.flatMap(decision => decision.avoid ? [decision.avoid] : []),
          ...forbidden.map(text => documented(text, source)),
        ],
        alternatives,
        rules: guide.guidelines.map(text => documented(text, source)),
        demoLimits: preview.limits.map(text => documented(text, source)),
        source,
      };
    });
    for (const entry of entries) {
      if (!entry.whenToAvoid.length) entry.whenToAvoid.push(pending("No avoidance criterion is established by this guide.", entry.source));
      if (!entry.alternatives.length) entry.alternatives.push(pending("No alternative is established by this guide.", entry.source));
    }
    record(usageContractPath(family.id), { family: family.id, installableItems, variants: entries });
  }

  // Standalone installable recipes and hooks are also discoverable via their item IDs.
  for (const id of Object.keys(items).filter(id => !itemPaths.has(id)).sort()) {
    const item = items[id];
    const source = sourceOf(item.documentation);
    const guide = read(item.documentation);
    const example = namedExample(items, id);
    const use = example && guide.split(/\n\n+/).find(paragraph => paragraph.includes(`(../${example})`));
    record(usageContractPath(id), {
      family: id,
      installableItems: [id],
      variants: [{
        id,
        item: id,
        guide: source,
        ...(example ? { example: sourceOf(example) } : {}),
        whenToUse: [
          ...(use ? [documented(use.trim(), source)] : []),
          pending("Confirm applicability beyond the documented integration.", source),
        ],
        whenToAvoid: [pending("No item-level avoidance criterion has been established.", source)],
        alternatives: [pending("No item-level alternative has been established.", source)],
        rules: [],
        source,
      }],
    });
  }
  return { contractFiles, itemPaths, referenced };
}

export function writeUsageContracts(stage, items, version) {
  const { contractFiles, itemPaths } = compileUsageContracts(items, version, path => readFileSync(join(stage, path), "utf8"));
  for (const [path, content] of contractFiles) {
    let file = stage;
    for (const part of path.split("/")) {
      file = join(file, part);
      if (lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink()) {
        throw Error("Symlink in usage contract destination: " + file);
      }
    }
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  for (const [id, path] of itemPaths) items[id].usageContract = path;
}

export function checkUsageContracts(items, files, version, stage, catalogDirectory = "public") {
  const read = path => readFileSync(join(stage, path), "utf8");
  const { contractFiles, itemPaths, referenced } = compileUsageContracts(items, version, read);
  for (const [id, path] of itemPaths) {
    if (items[id].usageContract !== path) throw Error(`Incorrect contract reference for ${id}: expected ${path}`);
  }
  for (const [path, content] of contractFiles) {
    const expectedHash = createHash("sha256").update(content).digest("hex");
    if (!existsSync(join(stage, path)) || read(path) !== content || files[path]?.sha256 !== expectedHash) {
      throw Error(`Missing or stale usage contract: ${path}. Run ${regenerate} and review the diff.`);
    }
  }
  for (const entry of readdirSync(join(stage, "usage"))) {
    if (!contractFiles.has(usageContractPath(entry))) throw Error("Orphaned usage contract: " + entry);
  }
  const guides = new Map();
  for (const [reference, texts] of referenced) {
    const [path, anchor] = reference.split("#");
    if (!guides.has(path)) guides.set(path, readFileSync(join(catalogDirectory, path), "utf8"));
    const marker = `<a id="${anchor}"></a>`;
    const guide = guides.get(path);
    const start = guide.indexOf(marker);
    if (start < 0) throw Error("Broken catalog source reference: " + reference);
    const section = guide.slice(start + marker.length).split(/\n<a id="/, 1)[0];
    for (const text of texts) if (!section.includes(text)) {
      throw Error(`Stale catalog source reference: ${reference} does not contain ${JSON.stringify(text)}`);
    }
  }
  return { contracts: contractFiles.size, installableItems: itemPaths.size, catalogVariants: referenced.size };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const manifestPath = join(sdkDirectory, "rams.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const options = process.argv.slice(2);
  if (options.length === 1 && options[0] === "--write" && sdkDirectory === "public/rams-source") {
    writeUsageContracts(sdkDirectory, manifest.items, manifest.version);
    const stage = fileURLToPath(new URL("../public/rams-source/", import.meta.url));
    for (const path of new Set(Object.values(manifest.items).map(item => item.usageContract))) {
      const bytes = readFileSync(join(stage, path));
      manifest.files[path] = { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length };
    }
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    execFileSync(process.execPath, [join(stage, "tools/build-index.mjs"), "--write"], { stdio: "inherit" });
  } else if (options.length) {
    throw Error("Run npm run catalog in the authoring checkout, or use --write in the public catalog checkout.");
  } else {
    console.log(JSON.stringify(checkUsageContracts(manifest.items, manifest.files, manifest.version, sdkDirectory)));
  }
}
