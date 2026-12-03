# Changelog

## Catalog verification and usage contracts

- Generate a YAML contract per component family, with item IDs, variant guidance,
  alternatives, and links to RAMS sources. Include contracts for standalone
  installable recipes and hooks.
- CLI and MCP lookups resolve the contract. The installer copies it with the
  selected source and guide.
- CI validates generated contracts, installs and compiles the public examples,
  and checks Chromium rendering and documented interaction scenarios.
