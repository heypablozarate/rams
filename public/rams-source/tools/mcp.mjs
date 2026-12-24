import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const root = realpathSync(fileURLToPath(new URL("..", import.meta.url)));
const entry = fileURLToPath(new URL("./discover.mjs", import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, "rams.json"), "utf8"));
const protocols = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const guides = new Map([
  ["composition", ["AGENTS.md", "docs/foundations.md", "docs/interface-quality.md"]],
  ["interface-quality", ["docs/interface-quality.md"]],
  ["foundations", ["docs/foundations.md"]],
  ["motion", ["docs/foundations.md"]],
]);

function discover(flag, value) {
  const result = spawnSync(process.execPath, [entry, flag, value], {
    encoding: "utf8",
    timeout: 5_000,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const reason = result.stderr.split("\n").find((line) => line.startsWith("Error: "));
    throw Error(reason?.slice(7) ?? "RAMS discovery failed.");
  }
  return JSON.parse(result.stdout);
}

function readGuide(path) {
  if (!/^(?:AGENTS\.md|docs\/[a-z0-9-]+\.md)$/.test(path) || !Object.hasOwn(manifest.files, path)) {
    throw Error("Guide is outside the portable manifest.");
  }
  const absolute = join(root, path);
  if (realpathSync(absolute) !== absolute) throw Error("Guide must be a regular package file: " + path);
  const bytes = readFileSync(absolute);
  if (createHash("sha256").update(bytes).digest("hex") !== manifest.files[path].sha256) {
    throw Error("Guide hash differs from the portable manifest: " + path);
  }
  return { path, markdown: bytes.toString("utf8") };
}

const tools = [
  {
    name: "search_components",
    description: "Find RAMS component candidates by name, ID or behavior keywords. Compare any decision options and their usage conditions. If the results are inconclusive, restate the interaction or inspect the catalog before resolving an exact ID with get_component.",
    key: "query",
    schema: { type: "string", minLength: 1, maxLength: 200 },
    run: (query) => discover("--query", query),
  },
  {
    name: "get_component",
    description: "Resolve an exact RAMS item before composing it. Returns its usage contract links, attached guide, source declarations, selection tradeoffs, dependencies and dry-run installer arguments. Check the actual exports and inherited props in source.",
    key: "id",
    schema: { type: "string", minLength: 1, maxLength: 120 },
    run: (id) => {
      const result = discover("--item", id);
      return {
        ...result,
        guide: readGuide(result.item.guide),
        compositionGuidance: { tool: "get_guidelines", arguments: { topic: "composition" } },
        installDryRun: ["node", "tools/install.mjs", "--target", "<app>", "--items", result.item.id, "--dry-run"],
      };
    },
  },
  {
    name: "get_guidelines",
    description: "Read composition before implementing RAMS in an app. It covers installed source, component choices, primary action scope, mandatory interface quality and verification. Foundations, interface-quality and motion are available for focused lookups.",
    key: "topic",
    schema: { type: "string", enum: [...guides.keys()] },
    run: (topic) => ({
      version: manifest.version,
      guides: guides.get(topic).map(readGuide),
    }),
  },
];
const toolList = tools.map(({ name, description, key, schema }) => ({
  name,
  description,
  inputSchema: {
    type: "object",
    properties: { [key]: schema },
    required: [key],
    additionalProperties: false,
  },
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
}));

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const respond = (id, payload) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, ...payload }) + "\n");
const error = (id, code, message) => respond(id, { error: { code, message } });
const success = (id, result) => respond(id, { result });
const toolError = (id, text) => success(id, { isError: true, content: [{ type: "text", text }] });
let phase = "starting";

function callTool(id, params) {
  const tool = tools.find(({ name }) => name === params?.name);
  if (!tool) return error(id, -32602, "Unknown RAMS tool");
  const args = params.arguments;
  const value = isObject(args) && Object.hasOwn(args, tool.key) ? args[tool.key] : undefined;
  if (typeof value !== "string" || !value.trim() || Object.keys(args).length !== 1
      || value.length > (tool.schema.maxLength ?? Infinity) || (tool.schema.enum && !tool.schema.enum.includes(value))) {
    return toolError(id, "Invalid tool input. See the input schema for " + tool.name + ".");
  }
  try {
    const result = tool.run(value.trim());
    return success(id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] });
  } catch (failure) {
    return toolError(id, failure.code ? "Could not read the declared RAMS source file." : failure.message);
  }
}

function receive(message) {
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return error(null, -32600, "Invalid Request");
  }
  const { id, method, params } = message;
  if (!Object.hasOwn(message, "id")) {
    if (method === "notifications/initialized" && phase === "initializing") phase = "ready";
    return;
  }
  if (typeof id !== "string" && typeof id !== "number") return error(null, -32600, "Invalid Request");
  if (method === "ping") return success(id, {});
  if (method === "initialize" && phase === "starting") {
    if (typeof params?.protocolVersion !== "string" || !isObject(params.capabilities) || !isObject(params.clientInfo)) {
      return error(id, -32602, "Invalid initialization parameters");
    }
    phase = "initializing";
    return success(id, {
      protocolVersion: protocols.includes(params.protocolVersion) ? params.protocolVersion : protocols[0],
      capabilities: { tools: {} },
      serverInfo: { name: "rams", version: manifest.version },
      instructions: "For RAMS interface work, read get_guidelines with topic composition. Inspect the target app's rules, src/rams/installation.json, actual files and style entry. Use the app's purpose, language, data and content. Compare interaction candidates with search_components, then resolve each chosen ID via get_component. Use installed RAMS exports and documented behavior. Verify the actual app and report the items used and checks run.",
    });
  }
  if (method !== "tools/list" && method !== "tools/call") return error(id, -32601, "Method not found");
  if (phase !== "ready") return error(id, -32000, "Server has not initialized");
  return method === "tools/list" ? success(id, { tools: toolList }) : callTool(id, params);
}

const input = createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false });
for await (const line of input) {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    error(null, -32700, "Parse error");
    continue;
  }
  receive(message);
}
