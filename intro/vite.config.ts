import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const source = fileURLToPath(new URL('./src/', import.meta.url));
const ramsStyles = join(source, 'rams/styles.css');
const detailToken = /--rams-detail-[\w-]+/g;
const hosted = process.env.RAMS_INTRO_HOSTED === '1';
const fonts = '/rams/assets/webpz-typography';

function collectTokenReferences(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return collectTokenReferences(path);
    if (path === ramsStyles || !/\.(css|tsx?)$/.test(entry.name)) return [];
    return readFileSync(path, 'utf8').match(detailToken) ?? [];
  });
}

function extractEditionTokens(css: string) {
  // The generated RAMS sheet emits its detail declarations on separate lines.
  const declaration = /^[ \t]+(--rams-detail-[\w-]+):([^;\r\n]+);[ \t]*$/gm;
  const references = new Set([
    ...collectTokenReferences(source),
    ...(css.replace(declaration, '').match(detailToken) ?? []),
  ]);
  const dependencies = new Map<string, Set<string>>();

  for (const [, name, value] of css.matchAll(declaration)) {
    const links = dependencies.get(name) ?? new Set<string>();
    for (const reference of value.match(detailToken) ?? []) links.add(reference);
    dependencies.set(name, links);
  }

  // Include aliases from every theme and walk dependencies added to the set.
  for (const name of references) {
    for (const dependency of dependencies.get(name) ?? []) references.add(dependency);
  }
  return css.replace(declaration, (line, name: string) => references.has(name) ? line : '');
}

export default defineConfig({
  base: hosted ? '/rams/intro/' : '/',
  plugins: [{
    name: 'edition-appearance',
    transformIndexHtml(html) {
      const script = readFileSync(new URL('./public/appearance.js', import.meta.url), 'utf8');
      const typography = hosted
        ? `<link rel="stylesheet" href="${fonts}/host.css" data-rams-host-typography>
    <link rel="preload" href="${fonts}/TimelessGroteskVF.woff2" as="font" type="font/woff2" crossorigin>`
        : '';
      return html.replace('<!-- edition-appearance -->', () => `${typography}<script>${script}</script>`);
    },
  }, {
    name: 'edition-css',
    apply: 'build',
    enforce: 'pre',
    transform(css, id) {
      if (id === ramsStyles) return extractEditionTokens(css);
    },
  }],
});
