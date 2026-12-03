# Shared application rules

Use the installed semantic styles and the selected component's real exports. Keep application data,
service boundaries and callback ownership explicit. A preview's local model is not authentication,
storage, delivery or a backend service.

## Integrate application CSS

Import RAMS `styles.css` once from the application entry. When using the optional palette, load
`palette.css` next, then load the application stylesheet. Component modules import their own CSS.

- Put grids, spacing and page layout on application-owned wrappers. Give application elements their
  own classes. A selector such as `.workspace button` still matches a RAMS button inside that wrapper.
  Scope resets to the elements they serve and preserve the components' focus, interaction and motion styles.
- Start with the component's documented variants, parts and semantic roles. Apply instance styles
  through documented props such as `className` or `style` on the part you intend to customize.
  Check which roles the chosen variant reads before overriding them.
- The portable package uses both layered and unlayered styles. Within the same origin and context,
  normal unlayered declarations take precedence over normal declarations in named layers.
  If your application uses `@layer`, inspect the effective rules and keep selectors scoped to their
  intended elements. [CSS cascade layer ordering](https://www.w3.org/TR/css-cascade-5/#layer-order)
- A portal uses its rendered DOM ancestry for selectors and inheritance. Pass a local class to
  the actual content part for a single overlay. Set document-wide theme roles on a DOM ancestor
  that contains both the application and its portals, such as the document root for default portals.

In the running app, inspect the winning styles for changed controls on hover, focus, selection and
disabled states as applicable. Open portaled views and recheck the applicable themes, text enlargement
and reduced-motion settings.

## Typography and space

Geist Sans supplies UI/body with real upright and italic weights 100–900.
The supplied Geist Serif file is Regular 400; use `rams-editorial-title` for an intentional editorial
display role. Do not synthesize weights or assume metric equivalence with other fonts.
Fluid role sizes preserve browser text preferences. Let labels wrap and controls grow; do not shrink
text to force a single line. Check narrow layouts and text at 200% separately from browser zoom.
Use the installed roles for color, type, spacing, size, radius, borders, shadows, layers, opacity and motion.
Compose the shared field, menu and dialog parts so their alignment and state rules travel together.
Keep layout relationships and sample data in the composition. Author shared visual values at the token source.

## Actions and behavior

Use the action scope and verification procedure in [Working with RAMS](../AGENTS.md).
For example, when the header saves the current settings, use a secondary treatment for an
edit action inside a settings section. Check the rendered view again after opening and closing a modal.
Primary actions use neutral `--rams-primary` and `--rams-on-primary` colors with a bold label.
If you customize the primary fill, review `--rams-primary-hover`, `--rams-primary-pressed`, text and focus contrast together.
Buttons perform actions; links navigate. Explicitly use `type="submit"` for form submission.
Preserve controlled state, refs, keyboard behavior, validation associations and visible focus.
Check return of focus when dismissing overlays or removing the focused element.

## Color and motion

The default installed foundation is neutral. Import `palette.css` after `styles.css` to opt into
Brand Accent `#ED4107`, exposed as `--rams-brand-accent` in OKLCH, and the related chart tones.
Text selection and selected controls retain their neutral role pairs in both themes. Use semantic status colors
according to what the outcome means in the application.
Use labels/values/strokes as well as color to distinguish data. Check contrast in both themes,
including translucent selection and hover states; a color token is not a contrast certification.

Preserve reduced-motion behavior and meaningful state updates. Keep application commits tied
to the operation's real result. Settle at the latest requested state on interruption, also when
reduced motion is enabled while the app is open. A size transition needs one animation owner
and must allow the label to reflow at rest. Read the selected guide for the component's lifecycle.

## Validation before delivery

Follow the [consumer checks](../AGENTS.md#verify-the-consuming-view-before-handoff) for the
changed view. Inspect default, changed, invalid, disabled, pending and recovery states that
the selected contract promises. Include long labels and check contrast at the rendered opacity
where the composition changes color or overlays.
