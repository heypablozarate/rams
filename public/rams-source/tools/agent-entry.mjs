import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const start = "<!-- RAMS AGENT START -->";
const end = "<!-- RAMS AGENT END -->";
const evaluation = "For RAMS Design Evals, brief-based audits or A/B evaluations, read `.agents/skills/rams-design-evals/SKILL.md` when present. Report evidence and untested criteria. Only edit the product if requested.";
const research = "For interface research, benchmarking or unresolved pattern decisions, read `.agents/skills/rams-ui-research/SKILL.md` when present. Translate evidence into RAMS contracts and an acceptance case for Design Evals. Research alone does not authorize application edits.";
const instructions = [
  "When a task asks to use RAMS (including “usá RAMS”) or changes an existing RAMS view, apply the RAMS implementation workflow before editing.",
  "Inspect the project profile, current RAMS imports and shared style entry. Read `src/rams/AGENTS.md` and `src/rams/installation.json` when present. Respect any explicit RAMS Personal instructions.",
  "Follow the installed `rams-implement` skill when available. Otherwise use the installed rules or the CLI or MCP from https://github.com/heypablozarate/rams to resolve exact IDs, guides and source.",
  "Reuse real RAMS components and semantic styles. Check the actual consuming view and report the components, interactions and checks performed.",
];

export function planAgentEntry(project) {
  const override = join(project, "AGENTS.override.md");
  const path = lstatSync(override, { throwIfNoEntry: false }) ? "AGENTS.override.md" : "AGENTS.md";
  const destination = join(project, path);
  const file = lstatSync(destination, { throwIfNoEntry: false });
  if (file && !file.isFile()) throw Error("Agent instructions must be a regular file: " + path);
  const previous = file ? readFileSync(destination) : null;
  const text = previous?.toString("utf8") ?? "";
  if (previous && !Buffer.from(text).equals(previous)) throw Error("Agent instructions must use UTF-8: " + path);

  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const legacy = [start, ...instructions, end].join(newline);
  const previousBlock = [start, evaluation, ...instructions, end].join(newline);
  const block = [start, research, evaluation, ...instructions, end].join(newline);
  const first = text.indexOf(start);
  const last = text.indexOf(end);
  let content;
  if (first !== -1 || last !== -1) {
    const managed = text.slice(first, last + end.length);
    if (first < 0 || last < first || text.indexOf(start, first + 1) !== -1 || text.indexOf(end, last + 1) !== -1
      || (managed !== block && managed !== previousBlock && managed !== legacy)) {
      throw Error("Managed RAMS instructions differ. Preserve the file and review the block: " + path);
    }
    if (managed === block) return { path, action: "keep", apply: () => {} };
    content = text.slice(0, first) + block + text.slice(last + end.length);
  } else {
    const bom = text.startsWith("\uFEFF") ? "\uFEFF" : "";
    const original = text.slice(bom.length);
    content = bom + block + newline + (original ? newline + original : "");
  }
  return {
    path,
    action: first !== -1 ? "update" : previous ? "add" : "create",
    apply: () => {
      if (previous) {
        if (!lstatSync(destination).isFile() || !readFileSync(destination).equals(previous)) {
          throw Error("Agent instructions changed during installation: " + path);
        }
        writeFileSync(destination, content);
      } else {
        writeFileSync(destination, content, { flag: "wx" });
      }
    },
  };
}
