import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const catalogBase = process.env.RAMS_CATALOG_BASE ?? "/";
if (!/^\/(?:[a-z0-9_-]+\/)*$/.test(catalogBase)) {
  throw new Error("RAMS_CATALOG_BASE must be an absolute path ending in /");
}

// Rebase public discovery links while leaving the installable SDK and
// checksummed source listings byte-identical.
export function rebaseCatalogDocuments(dist: string) {
  if (catalogBase === "/") return;

  const mount = catalogBase.slice(0, -1);
  const rebase = (url: string) => {
    const path = url.split(/[?#]/, 1)[0];
    if (path === "/" && url.startsWith("/#/")) return mount + url.slice(1);
    if (path.startsWith("/") && !path.startsWith("//") && existsSync(join(dist, path))) {
      return mount + url;
    }
    return url;
  };

  for (const file of ["catalog.json", "components.json", "design-system.json", "motion.json", "legal/index.json"]) {
    const filename = join(dist, file);
    const data = JSON.parse(readFileSync(filename, "utf8"), (_key, value) =>
      typeof value === "string" ? rebase(value) : value,
    );
    writeFileSync(filename, JSON.stringify(data, null, 2) + "\n");
  }

  const documents = [
    ...readdirSync(dist).filter((file) => /\.(md|txt)$/.test(file)),
    ...readdirSync(join(dist, "components")).map((file) => "components/" + file),
  ];
  for (const file of documents) {
    const filename = join(dist, file);
    const text = readFileSync(filename, "utf8");
    writeFileSync(filename, text.replace(/\]\((\/[^\s)]+)\)/g, (_, url) => "](" + rebase(url) + ")"));
  }
}
