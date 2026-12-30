import assert from "node:assert/strict";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import { build } from "vite";

let browser, assets;
before(async () => {
  const [bundle] = await build({
    configFile: false,
    logLevel: "error",
    esbuild: { jsx: "automatic" },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      write: false,
      lib: { entry: resolve("tests/fixtures/tag-input.tsx"), formats: ["iife"], name: "fixture" },
    },
  });
  assets = bundle.output;
  const executablePath = process.env.RAMS_CHROME_EXECUTABLE_PATH;
  browser = await chromium.launch({ executablePath });
});
after(() => browser?.close());

async function mount(t) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  await page.setContent('<div id="root"></div>');
  for (const file of assets) {
    if (file.fileName.endsWith(".css")) await page.addStyleTag({ content: file.source });
    if (file.isEntry) await page.addScriptTag({ content: file.code });
  }
  return page;
}

const paste = (input, text) => input.evaluate((node, value) => {
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", value);
  return node.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData }));
}, text);
const changes = page => page.evaluate(() => fixture.changes);

test("a controlled draft and a pasted list produce one ordered change with native form associations", async t => {
  const page = await mount(t);
  const field = page.getByRole("textbox", { name: "Topics" });
  await page.locator("label[for=topics]").click();
  assert.equal(await field.evaluate(node => node === document.activeElement && node.validity.valueMissing), true);
  assert.equal(await field.getAttribute("name"), "draft");
  assert.equal(await field.getAttribute("aria-describedby"), "topics-description error");
  assert.equal(await field.getAttribute("aria-invalid"), "true");
  await field.fill("Draft");
  assert.equal(await paste(field, "single value"), true);
  assert.equal(await paste(field, " Design, ART\r\nart\rAI\n\n, draft , Research "), false);
  assert.deepEqual(await changes(page), [["Draft", "Design", "ART", "AI", "Research"]]);
  assert.deepEqual(await page.evaluate(() => fixture.drafts), ["Draft", ""]);
  assert.equal(await field.evaluate(node => node.required || !node.validity.valid), false);
  assert.equal(await field.getAttribute("aria-invalid"), "false");
  assert.equal(await field.getAttribute("placeholder"), "Add another");
  await field.fill(" design ");
  await field.press("Enter");
  assert.equal(await field.inputValue(), "");
  assert.equal((await changes(page)).length, 1);
  await field.fill("Motion, systems");
  await field.press("Enter");
  await field.fill("Type, paper");
  await field.press("Tab");
  assert.deepEqual((await changes(page)).at(-1).slice(-4), ["Motion", "systems", "Type", "paper"]);
  assert.equal((await changes(page)).length, 3);
  assert.deepEqual(await page.evaluate(() => fixture.submits), []);
});

test("composition keys cannot commit or delete values, removal keeps the draft and focus", async t => {
  const page = await mount(t);
  const field = page.getByLabel("Topics");
  await field.fill("京都");
  await field.evaluate(node => {
    const key = options => node.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter", ...options }));
    key({ isComposing: true });
    node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    key({ key: "," });
    node.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    key({ keyCode: 229 });
  });
  assert.deepEqual(await changes(page), []);
  await field.press("Enter");
  await field.fill("Writing");
  await field.press("Home");
  await field.press("Backspace");
  assert.deepEqual(await changes(page), [["京都"]]);
  await page.getByRole("button", { name: "Remove 京都" }).click();
  assert.equal(await field.inputValue(), "Writing");
  assert.equal(await field.evaluate(node => document.activeElement === node), true);
  assert.deepEqual(await changes(page), [["京都"], []]);
  await field.press(",");
  await field.press("Backspace");
  assert.deepEqual(await changes(page), [["京都"], [], ["Writing"], []]);
  assert.equal(await field.evaluate(node => node.validity.valueMissing), true);
});

test("the default keeps single-value paste and two-step deletion, explicit commit and locked fields remain independent", async t => {
  const page = await mount(t);
  const original = page.getByLabel("Original");
  const explicit = page.getByLabel("Explicit");
  assert.equal(await paste(original, "A,B"), true);
  await original.fill("paper");
  await original.press("Enter");
  assert.equal(await original.inputValue(), "paper");
  await original.fill("");
  await original.press("Backspace");
  assert.equal(await page.locator("[data-picked=true]").getAttribute("data-tag"), "Paper");
  await original.press("Backspace");
  await page.getByRole("button", { name: "Remove Paper" }).waitFor({ state: "hidden" });
  await original.fill("A,B");
  await explicit.fill("Pending");
  await original.focus();
  assert.equal(await explicit.inputValue(), "Pending");
  assert.equal(await page.getByRole("button", { name: "Remove A,B" }).count(), 1);
  await explicit.press("Enter");
  assert.equal(await page.getByRole("button", { name: "Remove Pending" }).count(), 1);
  for (const name of ["Disabled", "Read only"]) assert.equal(await paste(page.getByLabel(name), "No, change"), true);
  assert.equal(await page.getByRole("button", { name: "Remove Fixed" }).isDisabled(), true);
  assert.equal(await page.getByRole("button", { name: "Remove Locked" }).count(), 0);
  assert.equal(await page.getByLabel("Read only").isEditable(), false);
  assert.equal(await page.locator('[data-tag="No"]').count(), 0);
});

test("a long tag wraps without clipping its text or removal control at 200% text size", async t => {
  const page = await mount(t);
  await page.setViewportSize({ width: 320, height: 620 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const input = page.getByLabel("Topics");
  const keyword = "LongUnbrokenLabel".repeat(6);
  await input.fill(keyword);
  await input.press("Enter");
  const button = page.getByRole("button", { name: `Remove ${keyword}` });
  await button.focus();
  const result = await button.evaluate(async node => {
    await document.fonts.ready;
    const chip = node.closest("[data-tag]");
    const icon = node.querySelector("svg");
    const box = node.getBoundingClientRect();
    const style = getComputedStyle(chip);
    return {
      fits: chip.scrollWidth <= chip.clientWidth && document.documentElement.scrollWidth === innerWidth,
      radiusFits: parseFloat(style.borderTopLeftRadius) <= parseFloat(style.minHeight) / 2,
      reachable: node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)),
      glyphSize: getComputedStyle(icon).width,
      token: style.getPropertyValue("--rams-detail-tag-remove-glyph-size").trim(),
      validDimensions: ["width", "height"].every(key => !icon.getAttribute(key)?.includes("var(")),
    };
  });
  assert.ok(result.fits && result.radiusFits && result.reachable && result.validDimensions);
  assert.equal(result.glyphSize, result.token);
  await button.press("Enter");
  assert.equal(await input.evaluate(node => document.activeElement === node), true);
});
