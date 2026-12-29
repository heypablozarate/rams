// The repository has one canonical ARC notice in public/legal. These two
// compatibility paths remain part of distributable/installed snapshots, but
// no duplicate copy needs to be maintained in the repository.
import { createHash } from "node:crypto";
import { mkdirSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const hashes = Object.freeze({
  "licenses/ARC-LICENSE.txt": "1b73a3fbab233cb995e6e9b6a63d302f91975c74c1629919c8e9820902820dde",
  "licenses/EMIL-UI-RESEARCH-LICENSE.txt": "4ff5bdb7887ec1435c9cab0e8d1a7caee704d894d65c2a008ccc68b1cc2f260b",
});
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
export const generatedNoticePaths = Object.keys(hashes);

export function readPortableSource(root, file) {
  const path = join(root, file);
  const entry = lstatSync(path, {throwIfNoEntry: false});
  if (entry) {
    if (!entry.isFile()) throw Error("Source must be a regular file: " + file);
    return readFileSync(path);
  }
  if (!Object.hasOwn(hashes, file)) throw Error("Missing source file: " + file);
  const canonical = join(root, "../legal/ARC-LICENSE.txt");
  if (!lstatSync(canonical).isFile()) throw Error("Missing canonical MIT notice");
  const arc = readFileSync(canonical);
  if (hash(arc) !== hashes[generatedNoticePaths[0]]) throw Error("Canonical MIT notice hash mismatch");
  const bytes = file === generatedNoticePaths[0] ? arc :
    Buffer.from(arc.toString("utf8").replace("Elia Kuratli", "Emil Kowalski"), "utf8");
  if (hash(bytes) !== hashes[file]) throw Error("Generated MIT notice hash mismatch: " + file);
  return bytes;
}

export function materializeSourceNotices(root) {
  const directory = join(root, "licenses");
  const entry = lstatSync(directory, {throwIfNoEntry: false});
  if (entry && !entry.isDirectory()) throw Error("License output directory is not a regular directory");
  for (const file of generatedNoticePaths) {
    const path = join(root, file);
    const bytes = readPortableSource(root, file);
    if (hash(bytes) !== hashes[file]) throw Error("MIT notice hash mismatch: " + file);
    if (!lstatSync(path, {throwIfNoEntry: false})) {
      mkdirSync(directory, {recursive: true});
      writeFileSync(path, bytes, {flag: "wx"});
    }
  }
}
