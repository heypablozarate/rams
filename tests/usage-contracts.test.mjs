import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { checkUsageContracts, compileUsageContracts } from "../scripts/usage-contracts.mjs";

const sdk = existsSync("distribution/public/rams.json") ? "distribution/public" : "public/rams-source";
const read = path => readFileSync(join(sdk, path), "utf8");
const manifest = JSON.parse(read("rams.json"));
const { items, files, version } = manifest;
const discover = (...args) => JSON.parse(execFileSync(process.execPath, [join(sdk, "tools/discover.mjs"), ...args], { encoding: "utf8" }));

test("every item resolves to the generated usage contract and its documented sources", () => {
  const stats = checkUsageContracts(items, files, version, sdk);
  assert.equal(stats.installableItems, Object.keys(items).length);
  assert.ok(stats.catalogVariants > stats.contracts);
});

test("the gate rejects a broken item reference and stale contract bytes", () => {
  const broken = { ...items, tooltip: { ...items.tooltip, usageContract: "usage/absent/usage.yml" } };
  assert.throws(() => checkUsageContracts(broken, files, version, sdk), /Incorrect contract reference for tooltip/);
  const stale = { ...files, [items.tooltip.usageContract]: { sha256: "obsolete" } };
  assert.throws(() => checkUsageContracts(items, stale, version, sdk), /Missing or stale usage contract: usage\/tooltip\/usage.yml/);
  assert.throws(() => compileUsageContracts(items, version, path => {
    const text = read(path);
    return path === "docs/surfaces.md" ? text.replace('id="tooltip-or-popover"', 'id="old-anchor"') : text;
  }), /Stale usage decision contextual-explanation-or-controls\/tooltip/);
});

test("the CLI distinguishes short explanations from content with controls and cites the guide", () => {
  for (const [query, expected] of [
    ["explicación breve no interactiva", "tooltip"],
    ["contenido con controles", "popover"],
  ]) {
    const results = discover("--query", query);
    const decision = results.decisions.find(({ id }) => id === "contextual-explanation-or-controls");
    assert.deepEqual(decision.matchedOptions, [expected]);
    assert.equal(results.items[0].id, expected);
    const option = decision.options.find(({ id }) => id === expected);
    const source = read(option.source.path);
    assert.match(option.source.url, /\/rams\/rams-source\/docs\/surfaces.md#tooltip-or-popover$/);
    assert.ok(source.includes(option.when));
    const item = discover("--item", expected);
    assert.equal(item.usageContract.path, items[expected].usageContract);
    assert.equal(item.usageContract.sha256, files[item.usageContract.path].sha256);
    assert.match(read(item.usageContract.path), /status: "documented"/);
  }
});

test("the MCP resolves the same decision and contract as the CLI", () => {
  const request = (id, method, params) => ({ jsonrpc: "2.0", id, method, params });
  const args = [
    request(1, "initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "usage-contract-test", version: "1" } }),
    { jsonrpc: "2.0", method: "notifications/initialized" },
    request(2, "tools/call", { name: "search_components", arguments: { query: "contenido con controles" } }),
    request(3, "tools/call", { name: "get_component", arguments: { id: "popover" } }),
  ];
  const output = execFileSync(process.execPath, [join(sdk, "tools/mcp.mjs")], {
    input: args.map(request => JSON.stringify(request)).join("\n") + "\n",
    encoding: "utf8",
    timeout: 15_000,
  });
  const responses = new Map(output.trim().split("\n").map(line => JSON.parse(line)).map(row => [row.id, row.result]));
  assert.equal(responses.get(1).serverInfo.name, "rams");
  const result = id => {
    assert.equal(responses.get(id).isError, undefined);
    return JSON.parse(responses.get(id).content[0].text);
  };
  assert.deepEqual(result(2).decisions, discover("--query", "contenido con controles").decisions);
  const component = result(3);
  assert.deepEqual(component.usageContract, discover("--item", "popover").usageContract);
  assert.ok(component.guide.markdown.includes('id="tooltip-or-popover"'));
});
