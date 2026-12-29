import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { planAgentEntry } from "../tools/agent-entry.mjs";
import { readPortableSource } from "../tools/source-notices.mjs";

const usage = "From the source package: node skills/install.mjs --target <project-directory> [--activate-only]";
const source = fileURLToPath(new URL("../", import.meta.url));
const skillPath = /^skills\/(rams-[a-z0-9-]+)\/SKILL\.md$/;

function checkDirectory(path) {
  const entry = lstatSync(path, { throwIfNoEntry: false });
  if (entry && !entry.isDirectory()) throw new Error(`Expected a directory without a symbolic link: ${path}`);
}

function existingSkill(path, bytes) {
  const entry = lstatSync(path, { throwIfNoEntry: false });
  if (!entry) return false;
  if (!entry.isFile() || !readFileSync(path).equals(bytes)) {
    throw new Error(`Existing skill differs or is not a regular file: ${path}. Review it before rerunning the installer.`);
  }
  return true;
}

function install(target, activateOnly) {
  const project = realpathSync(resolve(target));
  if (!lstatSync(project).isDirectory()) throw new Error(`Target must be a project directory: ${project}`);
  const agentEntry = planAgentEntry(project);
  if (activateOnly) {
    agentEntry.apply();
    console.log(`RAMS automatic instructions: ${agentEntry.action} ${agentEntry.path}`);
    return;
  }
  const agents = join(project, ".agents");
  const destination = join(agents, "skills");
  checkDirectory(agents);
  checkDirectory(destination);

  const manifest = JSON.parse(readFileSync(join(source, "rams.json"), "utf8"));
  if (manifest.format !== "rams-source-manifest" || manifest.schemaVersion !== 1) {
    throw new Error("Unsupported RAMS source manifest.");
  }
  const plan = [];
  for (const [path, entry] of Object.entries(manifest.files)) {
    const match = path.match(skillPath);
    if (!match) continue;
    const bytes = readFileSync(join(source, path));
    if (bytes.length !== entry.bytes || createHash("sha256").update(bytes).digest("hex") !== entry.sha256) {
      throw new Error(`Source hash mismatch: ${path}`);
    }
    const folder = join(destination, match[1]);
    checkDirectory(folder);
    const output = join(folder, "SKILL.md");
    plan.push({ folder, output, bytes, keep: existingSkill(output, bytes) });
  }
  if (!plan.length) throw new Error("No RAMS skills in the source manifest.");

  // Keep the upstream MIT notice with an installed adapted skill, without
  // requiring it to appear in the skill's instructional Markdown.
  const noticePath = "licenses/EMIL-UI-RESEARCH-LICENSE.txt";
  const research = plan.find(row => row.folder === join(destination, "rams-ui-research"));
  let notice;
  if (research) {
    const entry = manifest.files[noticePath];
    const bytes = readPortableSource(source, noticePath);
    if (!entry || bytes.length !== entry.bytes || createHash("sha256").update(bytes).digest("hex") !== entry.sha256) {
      throw Error("Source notice hash mismatch: " + noticePath);
    }
    const output = join(research.folder, "LICENSE.txt");
    notice = {folder:research.folder, output, bytes, keep:existingSkill(output,bytes)};
  }

  let installed = 0;
  for (const { folder, output, bytes, keep } of plan) {
    if (keep) continue;
    mkdirSync(folder, { recursive: true });
    try {
      writeFileSync(output, bytes, { flag: "wx" });
      installed += 1;
    } catch (error) {
      if (error.code !== "EEXIST" || !existingSkill(output, bytes)) throw error;
    }
  }
  if (notice && !notice.keep) {
    mkdirSync(notice.folder, {recursive:true});
    try { writeFileSync(notice.output, notice.bytes, {flag:"wx"}); }
    catch (error) { if (error.code !== "EEXIST" || !existingSkill(notice.output,notice.bytes)) throw error; }
  }
  agentEntry.apply();
  console.log(`RAMS skills: ${installed} installed, ${plan.length - installed} already present in ${destination}`);
  console.log(`RAMS automatic instructions: ${agentEntry.action} ${agentEntry.path}`);
}

try {
  const { values } = parseArgs({ options: { target: { type: "string" }, "activate-only": { type: "boolean" }, help: { type: "boolean" } } });
  if (values.help) console.log(usage);
  else if (!values.target) throw new Error(usage);
  else install(values.target, values["activate-only"]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
