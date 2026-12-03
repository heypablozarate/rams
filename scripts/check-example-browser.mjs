import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { exampleScenarios } from "./lib/example-browser-scenarios.mjs";

const { values: options } = parseArgs({
  options: {
    catalog: { type: "string" },
    "catalog-build": { type: "string" },
    consumer: { type: "string" },
    filter: { type: "string" },
    report: { type: "string" },
  },
});
if (
  !(options.catalog || options["catalog-build"] || options.consumer) ||
  (options.catalog && options["catalog-build"])
) {
  throw Error(
    "Use --catalog <URL> or --catalog-build <directory>, and/or --consumer <fixture directory>.",
  );
}

const closeResources = [];
async function serveBuild(directory, base = "/") {
  const app = await preview({
    configFile: false,
    base,
    publicDir: false,
    build: { outDir: resolve(directory) },
    preview: { host: "127.0.0.1", port: 0, strictPort: true },
  });
  closeResources.push(() => app.close());
  const address = app.httpServer.address();
  if (!address || typeof address === "string")
    throw Error(`Preview failed to listen: ${directory}`);
  return `http://127.0.0.1:${address.port}${base}`;
}

async function catalogCases() {
  const catalog = JSON.parse(
    await readFile(
      new URL("../src/catalog/catalog-data.json", import.meta.url),
      "utf8",
    ),
  );
  const base = new URL(
    options.catalog ??
      (await serveBuild(
        options["catalog-build"],
        process.env.RAMS_CATALOG_BASE,
      )),
  );
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const mount = base.pathname.replace(/\/$/, "") || "/";
  const manifestUrl = new URL("components.json", base);
  const response = await fetch(manifestUrl);
  if (!response.ok)
    throw Error(
      `Could not read catalog manifest: ${response.status} ${manifestUrl}`,
    );
  const published = await response.json();
  const entries = new Map(
    published.entries.map((family) => [family.id, family]),
  );
  if (
    entries.size !== catalog.length ||
    published.familyCount !== catalog.length ||
    published.variantCount !==
      catalog.flatMap((family) => family.variants).length
  ) {
    throw Error(`Published family/variant totals differ from ${manifestUrl}`);
  }
  return catalog.flatMap((family) =>
    family.variants.map((variant) => {
      const record = entries
        .get(family.id)
        ?.variants.find(({ id }) => id === variant.id);
      if (!record?.links.preview || !record.preview.checks.length) {
        throw Error(
          `Missing published preview or manual checks: ${family.id}/${variant.id}`,
        );
      }
      const url = new URL(record.links.preview, base);
      if (
        url.origin !== manifestUrl.origin ||
        ![mount, base.pathname].includes(url.pathname) ||
        url.hash !== `#/components/${family.id}/${variant.id}`
      ) {
        throw Error(`Incorrect preview route for ${variant.id}: ${url}`);
      }
      return {
        kind: "catalog",
        id: variant.id,
        family: family.id,
        variants: [variant.id],
        frame: Boolean(variant.requiresFrame),
        // Vite preview serves the directory entry at /rams/; Lab's actual
        // published hash links can use /rams. Request those verbatim live.
        url: options.catalog ? url.href : new URL(url.hash, base).href,
        documentation: record.links.documentation,
        manualChecks: record.preview.checks,
        // Sidebar exposes one shared preview and two separate integration recipes.
        ...(family.id === "sidebar" && variant.id !== family.variants[0].id
          ? {
              sharedPreview: family.variants[0].id,
              standalone: new URL(`#/preview/${variant.id}`, base).href,
            }
          : {}),
      };
    }),
  );
}

async function consumerCases() {
  const root = resolve(options.consumer);
  const examples = JSON.parse(
    await readFile(join(root, "example-manifest.json"), "utf8"),
  );
  const output = await mkdtemp(join(root, ".rams-example-browser-"));
  closeResources.push(() => rm(output, { recursive: true }));
  const { build } = await import(
    pathToFileURL(join(root, "node_modules/vite/dist/node/index.js")).href
  );
  await build({
    root,
    esbuild: { jsx: "automatic" },
    logLevel: "error",
    build: { outDir: output, emptyOutDir: true },
  });
  const base = await serveBuild(output);
  return examples
    .filter((example) => example.renderableExport)
    .map((example) => ({
      kind: "consumer",
      id: example.id,
      variants: example.variants,
      sources: example.sources,
      items: example.items,
      url: new URL(`?${new URLSearchParams({ example: example.id })}`, base)
        .href,
    }));
}

async function checkCase(context, specimen) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    const resource = response.request().resourceType();
    if (
      response.status() >= 400 &&
      ["script", "stylesheet"].includes(resource)
    ) {
      errors.push(`${response.status()} ${response.url()}`);
    }
  });
  const scenarioIds = [...new Set([specimen.id, ...specimen.variants])].filter(
    (id) => Object.hasOwn(exampleScenarios, id),
  );
  let mount = "fail";
  const behavior = [];
  try {
    const response = await page.goto(specimen.url, { waitUntil: "load" });
    if (!response?.ok())
      throw Error(
        `Could not load page (${response?.status() ?? "no response"})`,
      );
    let stage =
      specimen.kind === "catalog"
        ? page.locator(`[data-selected-variant="${specimen.id}"]`)
        : page;
    if (specimen.sharedPreview) {
      await expect(stage.locator("iframe")).toHaveAttribute(
        "src",
        `#/preview/${specimen.sharedPreview}`,
      );
      await page.goto(specimen.standalone, { waitUntil: "load" });
      stage = page;
    }
    const embedded = specimen.frame && !specimen.standalone;
    const document = embedded ? stage.frameLocator("iframe") : page;
    const selector =
      specimen.kind === "catalog"
        ? `[data-component-preview="${specimen.id}"]`
        : `[data-example-id="${specimen.id}"]`;
    // Use the embed document for demos that need a viewport. Check the family
    // binding as well so a working standalone preview cannot hide a broken route.
    const root = (embedded ? document : stage).locator(selector);
    await expect(root).toBeVisible({ timeout: 8000 });
    await expect(document.locator("[data-preview-error]")).toHaveCount(0);
    await expect
      .poll(
        () =>
          root.evaluate(
            (element) =>
              element.childElementCount > 0 ||
              Boolean(element.textContent?.trim()),
          ),
        { timeout: 4000 },
      )
      .toBe(true);
    if (errors.length) throw Error(errors.join("\n"));
    mount = "pass";
    for (const id of scenarioIds) {
      await exampleScenarios[id]({ page, document, root });
      behavior.push(id);
    }
    if (errors.length) throw Error(errors.join("\n"));
    return { ...specimen, mount, behavior };
  } catch (error) {
    return { ...specimen, mount, behavior, error: error.message };
  } finally {
    await page.close();
  }
}

try {
  const cases = [
    ...(options.catalog || options["catalog-build"]
      ? await catalogCases()
      : []),
    ...(options.consumer ? await consumerCases() : []),
  ].filter(
    (specimen) =>
      !options.filter ||
      specimen.id === options.filter ||
      specimen.family === options.filter,
  );
  if (!cases.length)
    throw Error("No renderable examples matched the browser check.");
  const browser = await chromium.launch({
    executablePath: process.env.RAMS_CHROMIUM_PATH || undefined,
  });
  closeResources.push(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  context.setDefaultTimeout(5000);
  const outcomes = [];
  // Bound parallelism and keep all failures visible in a single inventory pass.
  for (let start = 0; start < cases.length; start += 4) {
    outcomes.push(
      ...(await Promise.all(
        cases
          .slice(start, start + 4)
          .map((specimen) => checkCase(context, specimen)),
      )),
    );
  }
  const totals = Object.fromEntries(
    [...new Set(outcomes.map(({ kind }) => kind))].map((kind) => {
      const results = outcomes.filter((result) => result.kind === kind);
      return [
        kind,
        {
          examples: results.length,
          mounted: results.filter((result) => result.mount === "pass").length,
          withBehaviorAssertions: results.filter(
            (result) => result.behavior.length,
          ).length,
          mountOnly: results.filter(
            (result) => !result.error && !result.behavior.length,
          ).length,
          failed: results.filter((result) => result.error).length,
        },
      ];
    }),
  );
  if (options.report)
    await writeFile(
      options.report,
      JSON.stringify({ totals, outcomes }, null, 2) + "\n",
    );
  console.log(JSON.stringify({ browser: browser.version(), totals }));
  const failures = outcomes.filter((result) => result.error);
  for (const { kind, id, error } of failures)
    console.error(`${kind}/${id} ${error}`);
  if (failures.length) process.exitCode = 1;
} finally {
  for (const close of closeResources.reverse()) await close();
}
