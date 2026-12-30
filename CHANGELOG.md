# Changelog

## Authoring controls

- Tag Input can commit several pasted values together, keep a controlled draft and remove a tag with one Backspace. It respects composition and retains two-step removal by default.
- Rich Text Editor accepts separate pasted list items with inline formatting and one-step undo. The same placement helper is available to custom document models.

## RAMS UI Research

- Research interface decisions with verifiable evidence and actual RAMS contracts.
- Connect the research brief to prototyping, implementation, and Design Evals.
- Install the skill with the existing workflow; preserve previous managed instructions and local edits.
- Publish ten mandatory interface quality requirements in core guidance, discovery, and usage contracts; each includes review evidence and applicable boundaries.

## Catalog verification and usage contracts

- Generate a YAML contract per component family, with item IDs, variant guidance,
  alternatives, and links to RAMS sources. Include contracts for standalone
  installable recipes and hooks.
- CLI and MCP lookups resolve the contract. The installer copies it with the
  selected source and guide.
- CI validates generated contracts, installs and compiles the public examples,
  and checks Chromium rendering and documented interaction scenarios.
