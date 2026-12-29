import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { refreshSdkDocumentation } from "../scripts/refresh-sdk-documentation.mjs";

const descriptor = bytes => ({sha256:createHash("sha256").update(bytes).digest("hex"), bytes:bytes.length});

test("publisher accepts edited Markdown without blessing modified executable source", t => {
  const base = mkdtempSync(join(tmpdir(), "rams-doc-integrity-"));
  t.after(() => rmSync(base, {recursive:true, force:true}));
  const root = join(base, "rams-source");
  mkdirSync(join(base, "legal"), {recursive:true});
  mkdirSync(join(root, "docs"), {recursive:true});
  writeFileSync(join(base, "legal", "ARC-LICENSE.txt"), readFileSync(new URL("../public/legal/ARC-LICENSE.txt", import.meta.url)));
  const original = Buffer.from("# Original\n");
  const edited = Buffer.from("# Revised\n");
  const originalCode = Buffer.from("export const x = 1;\n");
  writeFileSync(join(root, "README.md"), edited);
  writeFileSync(join(root, "code.ts"), "export const x = 2;\n");
  const manifest = {format:"rams-source-manifest",schemaVersion:1,version:"1.0.0",coreFiles:["README.md"],items:{},files:{
    "README.md":descriptor(original), "code.ts":descriptor(originalCode), "docs/old.md":descriptor(original)
  }};
  writeFileSync(join(root, "rams.json"), JSON.stringify(manifest));
  const changed = refreshSdkDocumentation(root);
  const result = JSON.parse(readFileSync(join(root, "rams.json"),"utf8"));
  assert.deepEqual(changed, ["README.md","docs/old.md (removed)"]);
  assert.deepEqual(result.files["README.md"],descriptor(edited));
  assert.deepEqual(result.files["code.ts"],descriptor(originalCode));
  assert.notDeepEqual(result.files["code.ts"],descriptor(readFileSync(join(root,"code.ts"))));
  assert.ok(!Object.hasOwn(result.files,"docs/old.md"));
  assert.equal(readFileSync(join(root,"README.md"),"utf8"),edited.toString());
  assert.equal(descriptor(readFileSync(join(root,"licenses/ARC-LICENSE.txt"))).sha256,"1b73a3fbab233cb995e6e9b6a63d302f91975c74c1629919c8e9820902820dde");
  assert.equal(descriptor(readFileSync(join(root,"licenses/EMIL-UI-RESEARCH-LICENSE.txt"))).sha256,"4ff5bdb7887ec1435c9cab0e8d1a7caee704d894d65c2a008ccc68b1cc2f260b");
  assert.deepEqual(refreshSdkDocumentation(root),[]);
  rmSync(join(root,"README.md"));
  assert.throws(() => refreshSdkDocumentation(root),/Missing required documentation/);
});
