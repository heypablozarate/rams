import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

let cacheDir;
let vite;
let Header;
before(async () => {
  cacheDir = await mkdtemp(join(tmpdir(), "rams-header-test-"));
  vite = await createServer({
    cacheDir,
    configFile: false,
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false },
  });
  ({ PublicHeader: Header } = await vite.ssrLoadModule("/public/rams-source/components/motion-public-header.tsx"));
});
after(async () => {
  await vite?.close();
  if (cacheDir) await rm(cacheDir, { recursive: true, force: true });
});

const props = {
  currentPath: "/work",
  navItems: [{ href: "/work", label: "Work" }, { href: "/notes", label: "Notes" }],
  wordmark: "Brand",
  copy: { primaryNavigationLabel: "Navigation", mobileNavigationLabel: "Mobile navigation", openNavigationLabel: "Open", closeNavigationLabel: "Close", menuLabel: "Menu" },
};

test("the default header renders ordinary destination anchors", () => {
  const html = renderToStaticMarkup(createElement(Header, props));
  assert.equal((html.match(/<a /g) || []).length, 5);
  assert.equal((html.match(/aria-current="page"/g) || []).length, 2);
});

test("the supplied link handles the wordmark and both lists with native anchor props", () => {
  const calls = [];
  function RouterLink(attributes) {
    calls.push(attributes);
    return createElement("a", { ...attributes, "data-router": true });
  }
  const html = renderToStaticMarkup(createElement(Header, { ...props, linkComponent: RouterLink }));
  assert.equal((html.match(/data-router="true"/g) || []).length, 5);
  assert.deepEqual(calls.map(link => link.href), ["/", "/work", "/notes", "/work", "/notes"]);
  assert.deepEqual(calls.map(link => link.children), ["Brand", "Work", "Notes", "Work", "Notes"]);
  assert.equal(calls[1]["aria-current"], "page");
  assert.equal(calls[4]["aria-current"], undefined);
  assert.equal(typeof calls[3].onClick, "function");
  assert.equal(calls[3].className, "mobile-nav-link");
});
