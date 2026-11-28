import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import { chromium } from "playwright-core";
import { build } from "vite";

test("native reset keeps the mounted default or the latest controlled value after a rerender", async t => {
  const bundle = await build({
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      write: false,
      lib: { entry: resolve("tests/fixtures/radio-group-reset.tsx"), formats: ["iife"], name: "radioFixture" },
    },
  });
  const entry = bundle[0].output.find(asset => asset.type === "chunk" && asset.isEntry);
  assert.ok(entry);
  const executablePath = process.env.RAMS_CHROME_EXECUTABLE_PATH;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent("<form></form>");
  await page.addScriptTag({ content: entry.code });

  const state = () => page.evaluate(() => radioFixture.state());
  const render = (mode, value) => page.evaluate(([mode, value]) => radioFixture.render(mode, value), [mode, value]);
  const reset = () => page.evaluate(async () => {
    document.querySelector("form").reset();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });

  await render("uncontrolled", "first");
  await page.getByRole("radio", { name: "Third" }).check();
  await render("uncontrolled", "second");
  assert.deepEqual(await state(), { value: "third", changes: ["third"] });
  await reset();
  assert.deepEqual(await state(), { value: "first", changes: ["third"] });

  await render("controlled", "first");
  await render("controlled", "second");
  await reset();
  assert.deepEqual(await state(), { value: "second", changes: ["third"] });
});
