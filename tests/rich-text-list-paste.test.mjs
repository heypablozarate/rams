import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { chromium } from "playwright-core";
import { build } from "vite";
import { planListPaste } from "../public/rams-source/components/rich-text-list-paste.ts";

test("the portable list planner uses the host's selection units and keeps empty rows out of the plan", async () => {
  assert.equal(
    await readFile("src/primitives/rich-text-list-paste.ts", "utf8"),
    await readFile("public/rams-source/components/rich-text-list-paste.ts", "utf8"),
  );
  const options = {
    prefix: ["before"], suffix: ["after"],
    text: row => row.join(""), append: (a, b) => a.concat(b), size: row => row.length,
  };
  assert.deepEqual(planListPaste([[" "], ["\u200b"]], options), []);
  assert.deepEqual(planListPaste([[], ["a"], [], ["b", "c"], []], options), [
    { first: true, last: false, content: ["before", "a"], caret: null },
    { first: false, last: true, content: ["b", "c", "after"], caret: 2 },
  ]);
  assert.deepEqual(planListPaste([[], ["a"], []], options), [
    { first: true, last: true, content: ["before", "a", "after"], caret: 2 },
  ]);
});

test("the mounted editor splits a paste in one list item as one undoable edit", async t => {
  const bundle = await build({
    configFile: false,
    logLevel: "error",
    esbuild: { jsx: "automatic" },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      write: false,
      lib: { entry: resolve("tests/fixtures/rich-text-list-paste.tsx"), formats: ["iife"], name: "fixture" },
    },
  });
  const entry = bundle[0].output.find(asset => asset.type === "chunk" && asset.isEntry);
  assert.ok(entry);
  const executablePath = process.env.RAMS_CHROME_EXECUTABLE_PATH;
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setContent("<main></main>");
  await page.addScriptTag({ content: entry.code });
  const mount = (html, mode = "split") => page.evaluate(args => fixture.mount(...args), [html, mode]);
  const state = () => page.evaluate(() => fixture.state());
  const paste = options => page.evaluate(({ text = "", html = "", selector = "li", start = 0, end = start, composing = false }) => {
    const editor = document.querySelector('[role="textbox"]');
    const target = editor.querySelector(selector);
    const node = target.firstChild?.nodeType === Node.TEXT_NODE ? target.firstChild : target;
    editor.focus();
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, end);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    if (composing) editor.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    const data = new DataTransfer();
    data.setData("text/plain", text);
    if (html) data.setData("text/html", html);
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: data });
    editor.dispatchEvent(event);
    return fixture.state();
  }, options);

  const empty = "<ul><li><br></li></ul>";
  await mount(empty);
  const seven = await paste({ text: "1\r\n2\r3\n\n4\n  \n5\r\n6\n7\n" });
  assert.equal(seven.html, "<ul>" + Array.from("1234567", n => "<li>" + n + "</li>").join("") + "</ul>");
  assert.equal(seven.changes, 2); // Initial value and one paste.
  await page.keyboard.press("Control+z");
  assert.equal((await state()).html, empty);
  await page.keyboard.press("Control+Shift+z");
  assert.equal((await state()).html, seven.html);

  const initial = "<ol><li>Before</li><li><em>AxxZ</em></li><li>After</li></ol>";
  await mount(initial);
  const rich = await paste({
    selector: "li em", start: 1, end: 3,
    html: '<div><p><b>One</b></p><p><br></p><ul><li><a href="/more" onclick="bad()">Two</a></li><li><a href="javascript:bad()">Three</a></li></ul><script>bad()</script><i>Four<br>Five</i></div>',
  });
  assert.equal(rich.html, '<ol><li>Before</li><li><em>A</em><strong>One</strong></li><li><a href="/more">Two</a></li><li>Three</li><li><em>Four</em></li><li><em>Five</em><em>Z</em></li><li>After</li></ol>');
  await page.keyboard.press("Control+z");
  assert.equal((await state()).html, initial);
  assert.equal(await page.evaluate(() => getSelection().toString()), "xx");
  await page.keyboard.press("Control+Shift+z");
  assert.equal((await state()).html, rich.html);
  await page.keyboard.insertText("!");
  assert.match((await state()).text, /Five!Z/);

  await mount("<ul><li>Parent<ol><li>Sub</li><li>Keep</li></ol></li><li>Next</li></ul>");
  const nested = await paste({ selector: "ol li", start: 3, html: "<ol><li> A<ul><li>Nested</li></ul></li></ol><pre>B\nC</pre>" });
  assert.equal(nested.html, "<ul><li>Parent<ol><li>Sub A</li><li>Nested</li><li><code>B</code></li><li><code>C</code></li><li>Keep</li></ol></li><li>Next</li></ul>");
  await mount(empty);
  const markdown = await paste({ text: "- **First**\n- [More](/more)\n- <i>Literal</i>" });
  assert.equal(markdown.html, '<ul><li><strong>First</strong></li><li><a href="/more">More</a></li><li>&lt;i&gt;Literal&lt;/i&gt;</li></ul>');

  await mount("<ul><li>Keep</li></ul>");
  const before = await state();
  assert.deepEqual(await paste({ html: "<p><br></p><script>bad()</script>", end: 4 }), before);
  assert.deepEqual(await paste({ text: "One\nTwo", composing: true, end: 4 }), before);
  await mount(empty, "read-only");
  assert.equal((await paste({ text: "One\nTwo" })).html, empty);
  await mount(empty, "default");
  assert.equal((await paste({ text: "One\nTwo" })).html, "<ul><li>One Two</li></ul>");
  await mount("<pre>Z</pre>");
  assert.equal((await paste({ selector: "pre", text: "One\nTwo" })).html, "<pre>One\nTwoZ</pre>");
  assert.deepEqual(errors, []);
});
