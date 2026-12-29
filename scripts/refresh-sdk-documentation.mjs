// A publisher build derives documentation descriptors from its committed
// Markdown inputs. Do not regenerate component, font, executable or contract
// digests to paper over an integrity failure.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generateAgentIndex } from "../public/rams-source/tools/build-index.mjs";
import { materializeSourceNotices } from "../public/rams-source/tools/source-notices.mjs";

const descriptor = bytes => ({sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length});
function checked(root, file) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(file) ||
      file.split("/").some(segment => !segment || segment.startsWith("."))) {
    throw Error("Unsafe documentation path: " + file);
  }
  let current = root;
  for (const segment of file.split("/")) {
    current = join(current, segment);
    if (lstatSync(current, {throwIfNoEntry:false})?.isSymbolicLink()) throw Error("Symbolic link: " + file);
  }
  return current;
}

export function refreshSdkDocumentation(root) {
  const manifestPath = join(root, "rams.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (manifest.format !== "rams-source-manifest" || manifest.schemaVersion !== 1) throw Error("Unsupported SDK manifest");
  const required = new Set(manifest.coreFiles);
  for (const item of Object.values(manifest.items)) {
    for (const file of item.files) required.add(file);
    required.add(item.documentation);
    required.add(item.usageContract);
  }
  materializeSourceNotices(root);
  const changed = [];
  for (const [file, old] of Object.entries(manifest.files)) {
    if (!file.endsWith(".md")) continue;
    const path = checked(root, file);
    const entry = lstatSync(path, {throwIfNoEntry: false});
    if (!entry) {
      // Entrypoints, skill files and referenced guides remain mandatory.
      if (required.has(file) || /^(?:AGENTS|README)\.md$|^skills\//.test(file)) throw Error("Missing required documentation: " + file);
      delete manifest.files[file];
      changed.push(file + " (removed)");
      continue;
    }
    if (!entry.isFile()) throw Error("Expected regular documentation file: " + file);
    const next = descriptor(readFileSync(path));
    if (old.sha256 !== next.sha256 || old.bytes !== next.bytes) {
      manifest.files[file] = next;
      changed.push(file);
    }
  }
  if (changed.length) {
    // A changed guide heading can affect the derived agent index. Its input
    // files and item definitions retain their separately verified identities.
    generateAgentIndex(root, manifest.items, manifest.version, manifest.files);
    manifest.files["agent-index.json"] = descriptor(readFileSync(join(root,"agent-index.json")));
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    console.log("Refreshed source documentation: " + changed.join(", "));
  }
  return changed;
}
