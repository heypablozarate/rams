import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, posix } from "node:path";
import { catalogBase } from "./catalog-base.mts";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
function asset(path) {
  assert.ok(path.startsWith("/") && path === posix.normalize(path) && !path.includes("\\"), "Invalid asset path: " + path);
  return readFileSync(join(dist, path.slice(1)));
}
const json = path => JSON.parse(asset(path));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

const families = json("/components.json");
const variants = families.entries.flatMap(entry => entry.variants);
assert.equal(families.familyCount, families.entries.length);
assert.equal(families.variantCount, variants.length);
assert.equal(new Set(variants.map(row => row.id)).size, variants.length);
for (const variant of variants) {
  for (const source of variant.sources) {
    assert.ok(source.url.startsWith(catalogBase), source.url);
    assert.equal(sha(asset("/" + source.url.slice(catalogBase.length))), source.sha256, source.url);
  }
}

const sdk = json("/rams-source/rams.json");
const expectedSkills = [
  "skills/README.md",
  "skills/install.mjs",
  "skills/rams-design-evals/SKILL.md",
  "skills/rams-implement/SKILL.md",
  "skills/rams-interface-review/SKILL.md",
  "skills/rams-learn-criteria/SKILL.md",
  "skills/rams-motion-performance/SKILL.md",
  "skills/rams-motion-review/SKILL.md",
  "skills/rams-preview-stress-test/SKILL.md",
  "skills/rams-prototype/SKILL.md",
  "skills/rams-touch-interaction/SKILL.md",
  "skills/rams-ui-research/SKILL.md"
];
const declaredSkills = Object.keys(sdk.files).filter(path => path.startsWith("skills/")).sort();
assert.deepEqual(declaredSkills, expectedSkills.sort(), "The SDK lists the complete skill package");

for (const [name, descriptor] of Object.entries(sdk.files)) {
  const bytes = asset("/rams-source/" + name);
  assert.equal(bytes.length, descriptor.bytes, name);
  assert.equal(sha(bytes), descriptor.sha256, name);
}
for (const path of ["/assets/dependency-licenses.md", "/rams-source/NOTICE.md", "/rams-source/fonts/OFL.txt"]) {
  assert.ok(asset(path).length, "Missing release artifact: " + path);
}
const allowedFonts = new Set(["GeistSans-VF.ttf", "GeistSans-Italic-VF.ttf", "GeistSerif-Regular.ttf"].map(name => "rams-source/fonts/" + name));
function inspectTree(dir = "") {
  for (const entry of readdirSync(join(dist, dir), { withFileTypes: true })) {
    const path = posix.join(dir, entry.name);
    assert.ok(!entry.isSymbolicLink(), path);
    assert.notEqual(path, "rams-source.zip", "The catalog must not ship a source ZIP");
    if (entry.isDirectory()) { inspectTree(path); continue; }
    if (/\.(?:ttf|otf|ttc|woff2?|eot)$/i.test(path)) assert.ok(allowedFonts.delete(path), "Unexpected font: " + path);
  }
}
inspectTree();
assert.equal(allowedFonts.size, 0, "The distributable Geist faces are incomplete");
console.log("Verified %d families, %d variants and %d SDK files.", families.familyCount, variants.length, Object.keys(sdk.files).length);
