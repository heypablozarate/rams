import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  mkdirSync,
  existsSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const source = fileURLToPath(
  new URL("../public/rams-source/", import.meta.url),
);

test("skills install together and preserve an existing, locally edited skill", (context) => {
  const root = mkdtempSync(join(tmpdir(), "rams-skills-test-"));
  context.after(() => rmSync(root, { recursive: true }));
  const project = join(root, "Project with spaces");
  mkdirSync(project);
  const destination = join(project, ".agents", "skills");
  const install = () =>
    spawnSync(
      process.execPath,
      [join(source, "skills/install.mjs"), "--target", project],
      { encoding: "utf8" },
    );
  const skills = [
    "design-evals",
    "implement",
    "interface-review",
    "learn-criteria",
    "motion-performance",
    "motion-review",
    "preview-stress-test",
    "prototype",
    "touch-interaction",
    "ui-research",
  ];
  const last = join(destination, "rams-touch-interaction", "SKILL.md");
  mkdirSync(join(last, ".."), { recursive: true });
  writeFileSync(last, "Local criteria");

  const conflict = install();
  assert.equal(conflict.status, 1);
  assert.match(conflict.stderr, /Existing skill differs/);
  assert.equal(readFileSync(last, "utf8"), "Local criteria");
  assert.equal(existsSync(join(destination, "rams-interface-review")), false);

  rmSync(last);
  const first = install();
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /10 installed, 0 already present/);
  const instructions = join(project, "AGENTS.md");
  const active = readFileSync(instructions, "utf8");
  assert.match(active, /rams-design-evals\/SKILL.md/);
  assert.match(active, /rams-ui-research\/SKILL.md/);
  // Upgrade the exact previous block and preserve the surrounding project instructions.
  const legacy = active
    .split("\n")
    .filter((line) => !line.includes("rams-design-evals") && !line.includes("rams-ui-research"))
    .join("\n");
  writeFileSync(
    instructions,
    "Local prefix\r\n" + legacy.replaceAll("\n", "\r\n") + "Local suffix",
  );
  rmSync(join(destination, "rams-design-evals"), { recursive: true });
  const upgrade = install();
  assert.equal(upgrade.status, 0, upgrade.stderr);
  assert.match(upgrade.stdout, /1 installed, 9 already present/);
  assert.equal(
    readFileSync(instructions, "utf8"),
    "Local prefix\r\n" + active.replaceAll("\n", "\r\n") + "Local suffix",
  );
  for (const name of skills) {
    const relative = join(`rams-${name}`, "SKILL.md");
    assert.deepEqual(
      readFileSync(join(destination, relative)),
      readFileSync(join(source, "skills", relative)),
    );
  }
  const evalSkill = readFileSync(join(destination, "rams-design-evals", "SKILL.md"), "utf8");
  assert.match(evalSkill, /Case: official component and live tokens/);
  assert.match(evalSkill, /Official Button with its styles intact \| Yes \| Yes \| `pass`/);
  assert.match(evalSkill, /Official Button with a hard-coded local background \| Yes \| No \| `fail`/);
  assert.match(evalSkill, /Native copy with a hard-coded background \| No \| No \| `fail`/);
  assert.match(evalSkill, /Native copy that uses the token \| No \| Yes \| `fail`/);
  assert.match(evalSkill, /only a screenshot.*`not-tested`/);
  assert.match(evalSkill, /Report in the language of the request/);

  const second = install();
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /0 installed, 10 already present/);
  assert.equal(existsSync(join(project, "src")), false);
});

test("RAMS UI Research upgrades the prior managed block and supplies a verifiable handoff", (context) => {
  const project = mkdtempSync(join(tmpdir(), "rams-ui-research-test-"));
  context.after(() => rmSync(project, { recursive: true }));
  const instructions = join(project, "AGENTS.md");
  const run = (...args) => spawnSync(process.execPath, [join(source, "skills/install.mjs"), "--target", project, ...args], { encoding: "utf8" });
  const install = run();
  assert.equal(install.status, 0, install.stderr);
  const active = readFileSync(instructions, "utf8");
  const old = active.split("\n").filter(line => !line.includes("rams-ui-research")).join("\n");
  writeFileSync(instructions, "Project rules\n\n" + old);
  const skill = join(project, ".agents/skills/rams-ui-research/SKILL.md");
  rmSync(skill);
  const upgrade = run();
  assert.equal(upgrade.status, 0, upgrade.stderr);
  assert.match(upgrade.stdout, /1 installed, 9 already present/);
  assert.equal(readFileSync(instructions, "utf8"), "Project rules\n\n" + active);
  const content = readFileSync(skill, "utf8");
  assert.match(content, /^---\nname: rams-ui-research\n/);
  for (const requirement of [/usage contract/, /semantic styles/, /observed interaction/, /image only/, /zero or one primary action/, /acceptance case/, /rams-design-evals/, /neither changes code/]) assert.match(content, requirement);
  const notice = readFileSync(join(skill, "..", "LICENSE.txt"));
  assert.match(notice.toString("utf8"), /Copyright \(c\) 2026 Emil Kowalski/);
  assert.deepEqual(notice, readFileSync(join(source, "licenses/EMIL-UI-RESEARCH-LICENSE.txt")));
  assert.equal(existsSync(join(project, "src")), false);
  const altered = active.replace("Research alone does not authorize application edits.", "Locally modified rule.");
  writeFileSync(instructions, altered);
  const conflict = run("--activate-only");
  assert.equal(conflict.status, 1);
  assert.match(conflict.stderr, /Managed RAMS instructions differ/);
  assert.equal(readFileSync(instructions, "utf8"), altered);
});
