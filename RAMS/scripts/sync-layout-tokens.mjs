import { readFileSync, writeFileSync } from 'node:fs';

const authority = new URL('../../tokens.json', import.meta.url);
const output = new URL('../tokens/layout-roles.elyx', import.meta.url);
const source = JSON.parse(readFileSync(authority, 'utf8'));
const base = source.componentExtensions.base;
const typography = source.typography;
const rootPixels = 16;
const densityNames = ['compact', 'default', 'wide'];
const spaceSteps = Object.keys(base).flatMap((key) => /^--rams-detail-space-(\d+)$/.exec(key)?.slice(1) ?? [])
  .sort((a, b) => Number(a) - Number(b));
const captureProfiles = {
  compact: [390],
  default: [320, 390, 828, 860],
  wide: [1180]
};
const capturePrecision = (pixels) => Number(pixels.toFixed(2));
const layoutPrecision = (pixels) => capturePrecision(Math.floor(pixels * 64) / 64);

function lengthInPixels(length) {
  const match = /^(-?[\d.]+)(rem|px)$/.exec(length);
  if (!match) throw new Error(`Unsupported RAMS length: ${length}`);
  return Number(match[1]) * (match[2] === 'rem' ? rootPixels : 1);
}

function recipeInPixels(value, spacing) {
  const alias = /^var\(--rams-detail-([\w-]+)\)$/.exec(value);
  if (alias) return recipeInPixels(base[`--rams-detail-${alias[1]}`], spacing);
  const steps = /^calc\(var\(--spacing(?:, [\d.]+rem)?\) \* ([\d.]+)\)$/.exec(value);
  if (steps) return spacing * Number(steps[1]);
  return lengthInPixels(value);
}

function extensionInPixels(role, spacing) {
  return recipeInPixels(base[`--rams-detail-${role}`], spacing);
}

function insetsInPixels(role, count) {
  const values = base[`--rams-detail-${role}`].split(' ');
  if (values.length !== count) throw new Error(`Unsupported RAMS inset shorthand: ${role}`);
  return values.map(value => value === '0' ? 0 : lengthInPixels(value));
}

function emInPixels(value, fontPixels) {
  const match = /^([\d.]+)em$/.exec(value);
  if (!match) throw new Error(`Unsupported RAMS font-relative length: ${value}`);
  return Number(match[1]) * fontPixels;
}

function emExtensionInPixels(role, fontPixels) {
  return emInPixels(base[`--rams-detail-${role}`], fontPixels);
}

function vwInPixels(value, viewportPixels) {
  const match = /^([\d.]+)vw$/.exec(value);
  if (!match) throw new Error(`Unsupported RAMS viewport-relative length: ${value}`);
  return viewportPixels * Number(match[1]) / 100;
}

function fluidSize({ minRem, maxRem }, viewportPixels) {
  const { minRem: from, maxRem: to } = typography.fluid.viewport;
  const progress = Math.max(0, Math.min(1, (viewportPixels / rootPixels - from) / (to - from)));
  return (minRem + (maxRem - minRem) * progress) * rootPixels;
}

function scaleOfRole(role) {
  const match = /^var\(--(text-[\w-]+)\)$/.exec(typography.roles[role]?.size);
  if (!match) throw new Error(`Unsupported RAMS typography role: ${role}`);
  return match[1];
}

function firstFontFamily(stack) {
  const match = /^("[^"]+")\s*,/.exec(stack);
  if (!match) throw new Error(`Unsupported RAMS font stack: ${stack}`);
  return match[1];
}

function surfacePadding(spacing, viewportPixels) {
  const value = base['--rams-detail-surface-padding'];
  const match = /^min\(var\(--rams-detail-([\w-]+)\), ([\d.]+vw)\)$/.exec(value);
  if (!match) throw new Error(`Unsupported RAMS surface padding recipe: ${value}`);
  return Math.min(extensionInPixels(match[1], spacing), vwInPixels(match[2], viewportPixels));
}

function menuRole(role, selector) {
  const rule = source.componentExtensions.details.scopedRoles.families.menus.find(
    ({ selector: selectors, roles }) => selectors.split(',\n').includes(selector) && role in roles
  );
  if (!rule) throw new Error(`Missing RAMS menu role: ${role}`);
  return rule.roles[role];
}

function menuIndicatorClearance(fontPixels) {
  const value = menuRole('--rams-detail-menu-item-indicator-clearance', '.rams-menu__item:has(> .rams-menu__indicator)');
  const sum = /^calc\((.+)\)$/.exec(value);
  if (!sum) throw new Error(`Unsupported RAMS menu indicator clearance: ${value}`);
  return sum[1].split(' + ').reduce((total, term) => {
    const role = /^var\(--rams-detail-([\w-]+)\)$/.exec(term);
    if (!role) throw new Error(`Unsupported RAMS menu indicator term: ${term}`);
    return total + emExtensionInPixels(role[1], fontPixels);
  }, 0);
}

function nativeControlHeight(size, spacing) {
  const steps = Number(base[`--rams-detail-native-control-height-${size}-steps`]);
  if (!Number.isFinite(steps)) throw new Error(`Invalid RAMS control size: ${size}`);
  return spacing * steps;
}

const markerSize = extensionInPixels('timeline-marker-size');
const markerStart = extensionInPixels('timeline-marker-block-start');
const connectorGap = extensionInPixels('timeline-connector-gap');
const connectorThickness = extensionInPixels('timeline-connector-thickness');
const avatarSize = source.componentExtensions.details.chatThreadGeometry.senderAvatarPx;
const avatarBlockEnd = Number(base['--rams-detail-chat-thread-sender-avatar-anchor-bottom']);
const [, replyToggleInlineEnd, , replyToggleInlineStart] = insetsInPixels('comment-thread-toggle-padding', 4);
const [, , , replyToggleInlineOffset] = insetsInPixels('comment-thread-toggle-margin', 4);
const [, reactionClipInlineOffset] = insetsInPixels('chat-thread-reaction-clip-margin', 2);
if (![avatarSize, avatarBlockEnd].every(Number.isFinite)) throw new Error('Invalid RAMS chat avatar geometry');

const defaultSpacing = lengthInPixels(source.density.scales.default.spacing);
const inlineEditActionSize = extensionInPixels('inline-edit-action-size');
const blogGutterCap = /^([\d.]+)cqi$/.exec(base['--rams-detail-blog-grid-content-gutter-cap']);
if (!blogGutterCap) throw new Error('Unsupported RAMS blog content gutter cap');

const proofFieldBorder = extensionInPixels('primitive-border-width');
const proofMeasure = extensionInPixels('preview-measure');
const cardInlinePadding = /^min\(([\d.]+rem), ([\d.]+)%\)$/.exec(base['--rams-detail-card-padding-inline']);
if (!cardInlinePadding) throw new Error('Unsupported RAMS card inline padding');

const editorGeometry = source.componentExtensions.details.richTextEditorGeometry;
const editorLeading = Number(base['--rams-detail-rich-editor-body-leading']);

const groups = {
  surfaceGap: {},
  nativeControlHeight: {},
  nativeSelect: {
    'indicator-size': lengthInPixels(base['--rams-detail-native-select-indicator-size'].split(' ')[0]),
    'indicator-inline-end': lengthInPixels(base['--rams-detail-native-select-indicator-position'].split(' ')[1])
  },
  paperSpecimen: {
    ink: base['--rams-detail-preview-paper-ink'],
    fill: base['--rams-detail-preview-paper-fill']
  },
  command: {
    'dialog-max-inline': extensionInPixels('surface-dialog-inline-size'),
    'preview-field-gap': extensionInPixels('preview-element-gap'),
    'header-gap': lengthInPixels(menuRole('--rams-detail-menu-command-header-gap', '.rams-command-dialog .rams-command__header')),
    leading: Number(base['--rams-detail-menu-leading'])
  },
  focus: {
    'outline-width': extensionInPixels('focus-outline-width'),
    'outline-offset': extensionInPixels('focus-outline-offset'),
    'outline-extent': extensionInPixels('focus-outline-width') + extensionInPixels('focus-outline-offset'),
    'primitive-outline-offset': extensionInPixels('primitive-focus-outline-offset'),
    'primitive-outline-inset': -extensionInPixels('primitive-focus-outline-offset'),
    'primitive-outline-radius': lengthInPixels(source.shapeCustomization.primitives[source.shapeCustomization.roles.control])
      + extensionInPixels('primitive-focus-outline-offset')
  },
  border: { 'primitive-width': extensionInPixels('primitive-border-width') },
  separator: { thickness: extensionInPixels('separator-thickness') },
  formProof: {
    'preview-group-gap': extensionInPixels('preview-field-group-gap'),
    'card-block-inset': extensionInPixels('card-padding-block') + proofFieldBorder,
    'card-inline-inset': proofFieldBorder + Math.min(
      lengthInPixels(cardInlinePadding[1]),
      (proofMeasure - 2 * proofFieldBorder) * Number(cardInlinePadding[2]) / 100
    )
  },
  fileDropzone: {
    'error-gap': extensionInPixels('file-dropzone-error-gap'),
    'error-icon-offset': extensionInPixels('file-dropzone-error-icon-offset'),
    'error-icon-size': source.componentExtensions.details.fileDropzone.geometry.stateIconSize
  },
  datePan: {
    'compact-panel-padding': extensionInPixels('date-picker-motion-panel-padding-compact'),
    'calendar-gap': extensionInPixels('calendar-day-gap'),
    'header-gap': lengthInPixels(base['--rams-detail-calendar-motion-header-gap'].split(' ')[0]),
    'header-bottom-space': extensionInPixels('calendar-motion-header-margin-block-end'),
    'nav-gap': extensionInPixels('calendar-motion-nav-gap'),
    'nav-size': extensionInPixels('calendar-motion-nav-control-size'),
    'nav-glyph': extensionInPixels('calendar-motion-nav-glyph-size'),
    'weekday-bottom-space': extensionInPixels('calendar-motion-weekday-margin-block-end'),
    'today-dot': extensionInPixels('calendar-motion-today-dot-size'),
    'nav-disabled-opacity': Number(base['--rams-detail-calendar-motion-nav-disabled-opacity']),
    'disabled-opacity': Number(base['--rams-detail-calendar-motion-disabled-day-opacity']),
    'outside-disabled-opacity': Number(base['--rams-detail-calendar-motion-outside-disabled-day-opacity'])
  },
  richEditor: {
    'body-leading': editorLeading,
    'writing-inset': extensionInPixels('rich-editor-writing-padding-block'),
    'writing-min-block': extensionInPixels('rich-editor-writing-min-block'),
    'toolbar-gap': extensionInPixels('rich-editor-toolbar-gap'),
    'toolbar-inset': extensionInPixels('rich-editor-toolbar-padding') + proofFieldBorder,
    'toolbar-control-size': extensionInPixels('rich-editor-toolbar-control-size'),
    'toolbar-height': extensionInPixels('rich-editor-toolbar-control-size')
      + 2 * extensionInPixels('rich-editor-toolbar-padding'),
    'link-input-width': extensionInPixels('rich-editor-link-input-measure'),
    'link-input-inset': extensionInPixels('rich-editor-link-input-padding-inline'),
    'link-decoration-width': extensionInPixels('rich-editor-decoration-thickness'),
    'link-decoration-opacity': Number(base['--rams-detail-rich-editor-link-decoration-wash'].replace('%', '')) / 100,
    'menu-width': editorGeometry.slashWidthPx,
    'menu-inset': editorGeometry.slashBodyPaddingPx + proofFieldBorder,
    // The browser measures the inner menu before applying its border-box height.
    'menu-end-inset': editorGeometry.slashBodyPaddingPx - proofFieldBorder,
    'menu-row-block': extensionInPixels('rich-editor-slash-option-block'),
    'menu-row-gap': extensionInPixels('rich-editor-slash-option-gap'),
    'menu-row-inset': extensionInPixels('rich-editor-slash-option-padding-inline'),
    'menu-icon-slot': extensionInPixels('rich-editor-slash-icon-slot'),
    'menu-icon-size': extensionInPixels('motion-button-glyph-size'),
    'menu-highlight-opacity': Number(base['--rams-detail-rich-editor-slash-highlight-wash'].replace('%', '')) / 100
  },
  phone: { 'flag-gap': extensionInPixels('motion-phone-flag-gap') },
  rating: {
    'default-star-optical-offset': (extensionInPixels('rating-glyph-size-default')
      - extensionInPixels('rating-cell-size-default')) / 2
  },
  signature: {
    'export-content-gap': extensionInPixels('signature-export-content-gap'),
    'export-glyph-size': extensionInPixels('signature-export-glyph-size'),
    'export-text-start': extensionInPixels('signature-export-glyph-size') + extensionInPixels('signature-export-content-gap')
  },
  timeline: {
    'default-row-content-inset': markerSize + extensionInPixels('space-2', lengthInPixels(source.density.scales.default.spacing)),
    'marker-size': markerSize,
    'marker-block-start': markerStart,
    'connector-start': markerStart + markerSize + connectorGap,
    'connector-end': connectorGap - markerStart,
    'connector-inline': (markerSize - connectorThickness) / 2,
    'connector-thickness': connectorThickness
  },
  chatThread: {
    'avatar-size': avatarSize,
    'avatar-anchor-block-end': avatarBlockEnd,
    'avatar-inline-inset': -(avatarSize + extensionInPixels('chat-thread-row-gap')),
    'reaction-clip-inline-offset': reactionClipInlineOffset
  },
  commentThread: {
    'reply-toggle-gap': extensionInPixels('comment-thread-toggle-gap'),
    'reply-toggle-inline-start': replyToggleInlineStart,
    'reply-toggle-inline-end': replyToggleInlineEnd,
    'reply-toggle-inline-offset': replyToggleInlineOffset
  },
  sortableTable: {
    'sort-label-gap': extensionInPixels('sortable-table-sort-label-gap'),
    'sort-glyph-size': extensionInPixels('motion-button-glyph-size')
  },
  reorderableList: { 'row-gap': extensionInPixels('reorderable-list-gap') },
  nativeButton: {},
  colorPicker: { 'thumb-size': extensionInPixels('color-picker-thumb-size') },
  reactions: { 'pill-gap': extensionInPixels('reactions-pill-gap') },
  inlineEdit: {
    'action-size': inlineEditActionSize,
    'stacked-actions-height': inlineEditActionSize * 2 + extensionInPixels('inline-edit-action-gap')
  },
  cookieConsent: { 'close-hit-size': extensionInPixels('cookie-consent-close-hit-size') },
  expandableText: {
    'action-optical-offset': -extensionInPixels('expandable-text-action-inline-inset'),
    'action-min-height': extensionInPixels('expandable-text-action-min-block-size')
  },
  blogGrid: {
    'filter-min-height': extensionInPixels('blog-grid-nav-target'),
    'reader-back-min-height': extensionInPixels('blog-grid-nav-target'),
    'default-860-reader-back-offset': Math.max(
      -extensionInPixels('space-2', defaultSpacing),
      extensionInPixels('focus-outline-width') + extensionInPixels('focus-outline-offset')
        - Math.min(extensionInPixels('space-6', defaultSpacing), 860 * Number(blogGutterCap[1]) / 100)
    )
  },
  otp: { 'group-gap': extensionInPixels('otp-group-gap') },
  kbd: {},
  notification: {
    'trigger-size': extensionInPixels('notification-trigger-size'),
    'badge-size': extensionInPixels('notification-badge-size'),
    'badge-inset': extensionInPixels('notification-badge-inset'),
    'badge-border-width': extensionInPixels('notification-badge-border-width'),
    'badge-anchor-inset': extensionInPixels('primitive-border-width') - extensionInPixels('notification-badge-overlap'),
    'badge-leading': Number(base['--rams-detail-badge-leading']),
    'caption-gap': extensionInPixels('notification-caption-gap')
  },
  menu: {
    'bordered-content-inset': lengthInPixels(source.shapeCustomization.insets.menu)
      + lengthInPixels(source.shapeCustomization.insets.border)
  },
  space: {},
  surfacePadding: {},
  typeFamily: {
    // The CSS alias differs from the OpenType family name read by Elyx.
    interface: firstFontFamily(typography.stacks.sans).replace('"Geist Sans"', '"Geist"'),
    editorial: firstFontFamily(typography.stacks.serif)
  },
  typeSize: {},
  selection: { 'radio-group-gap': extensionInPixels('radio-group-gap') }
};

const commandHeight = menuRole(
  '--rams-detail-menu-control-height-compact',
  '.rams-command__input-wrap .rams-command__input'
);
const commandInputGap = menuRole('--rams-detail-menu-command-item-gap', '.rams-command__input-wrap');
const commandHeadingScale = /^var\(--type-([\w-]+)-size, [\d.]+rem\)$/.exec(
  menuRole('--rams-detail-menu-command-heading-size', '.rams-command__group [cmdk-group-heading]')
);
if (!commandHeadingScale || !Number.isFinite(groups.command.leading)) throw new Error('Unrecognized RAMS Command typography');
const commandHeadingRange = scaleOfRole(commandHeadingScale[1]);
if (!Number.isFinite(groups.notification['badge-leading'])) throw new Error('Unrecognized RAMS badge leading');

for (const density of densityNames) {
  const spacing = lengthInPixels(source.density.scales[density].spacing);
  for (const part of ['header', 'stack', 'footer']) {
    groups.surfaceGap[`${density}-${part}`] = extensionInPixels(`surface-${part}-gap`, spacing);
  }
  for (const size of ['xs', 'sm', 'md', 'lg']) {
    groups.nativeControlHeight[`${density}-${size}`] = nativeControlHeight(size, spacing);
  }
  groups.command[`${density}-field-height`] = recipeInPixels(commandHeight, spacing);
  groups.phone[`${density}-list-start`] = extensionInPixels('control-height-md', spacing)
    - 2 * groups.border['primitive-width'];

  for (const step of spaceSteps) {
    groups.space[`${density}-${step}`] = extensionInPixels(`space-${step}`, spacing);
  }

  for (const viewport of captureProfiles[density]) {
    const profile = `${density}-${viewport}`;
    const scales = typography.fluid.scales[density];
    const control = fluidSize(scales[scaleOfRole('control')], viewport);
    const body = fluidSize(scales[scaleOfRole('body')], viewport);
    groups.richEditor[`${profile}-line-box`] = layoutPrecision(body * editorLeading);
    groups.richEditor[`${profile}-divider-gap`] = layoutPrecision(emExtensionInPixels('rich-editor-separator-gap', body));
    const input = viewport < rootPixels * typography.mobileInputBreakpointRem
      ? Math.max(control, lengthInPixels(typography.mobileInputMinimum))
      : control;
    for (const [scale, range] of Object.entries(scales)) {
      groups.typeSize[`${profile}-${scale.slice('text-'.length)}`] = capturePrecision(fluidSize(range, viewport));
    }
    for (const role of Object.keys(typography.roles)) {
      const scale = scaleOfRole(role).slice('text-'.length);
      groups.typeSize[`${profile}-${role}`] = `${profile}-${scale}`;
    }
    groups.typeSize[`${profile}-input`] = input === control ? `${profile}-control` : capturePrecision(input);
    groups.typeSize[`${profile}-action`] = `${profile}-control`;

    const padding = surfacePadding(spacing, viewport);
    const wrapInset = Math.min(extensionInPixels('menu-input-wrap-padding', spacing), padding);
    const width = lengthInPixels(source.shapeCustomization.insets.border);
    groups.surfacePadding[profile] = capturePrecision(padding);
    groups.command[`${profile}-wrap-inset`] = capturePrecision(wrapInset);
    groups.command[`${profile}-dialog-inline`] = Math.min(
      groups.command['dialog-max-inline'], viewport - extensionInPixels('surface-viewport-inset', spacing)
    );
    groups.command[`${profile}-glyph`] = layoutPrecision(emExtensionInPixels('menu-item-icon-size', input));
    groups.command[`${profile}-field-inline-inset`] = layoutPrecision(emExtensionInPixels('menu-control-padding-inline', input));
    groups.command[`${profile}-input-gap`] = layoutPrecision(emInPixels(commandInputGap, input));
    groups.command[`${profile}-wrap-height`] = capturePrecision(groups.command[`${density}-field-height`] + 2 * wrapInset + width);
    const heading = fluidSize(scales[commandHeadingRange], viewport);
    groups.command[`${profile}-group-inline`] = layoutPrecision(emExtensionInPixels('menu-item-padding-inline', heading));

    // Chromium records box lengths in 1/64px layout units and paint radii separately.
    const checkbox = emExtensionInPixels('selection-indicator-size', control);
    const radio = emExtensionInPixels('selection-indicator-size', body);
    groups.selection[`${profile}-checkbox-size`] = layoutPrecision(checkbox);
    groups.selection[`${profile}-checkbox-indicator-size`] = layoutPrecision(checkbox - 2 * groups.border['primitive-width']);
    groups.selection[`${profile}-checkbox-radius`] = capturePrecision(emExtensionInPixels('checkbox-radius', control));
    groups.selection[`${profile}-radio-size`] = layoutPrecision(radio);
    groups.menu[`${profile}-row-block-inset`] = layoutPrecision(emExtensionInPixels('menu-item-padding-block', control));
    groups.menu[`${profile}-row-inline-inset`] = layoutPrecision(emExtensionInPixels('menu-item-padding-inline', control));

    if (profile === 'default-860') {
      groups.formProof['input-inline-inset'] = layoutPrecision(emExtensionInPixels('input-padding-inline', input)) + proofFieldBorder;
      groups.formProof['input-block-inset'] = layoutPrecision(Math.max(0,
        (groups.nativeControlHeight['default-md'] - input * typography.roles.control.lineHeight - 2 * proofFieldBorder) / 2
      )) + proofFieldBorder;
      groups.nativeButton[`${profile}-inline-glyph-gap`] = layoutPrecision(emExtensionInPixels('inline-glyph-gap', control));
      groups.menu[`${profile}-indicator-clearance`] = layoutPrecision(menuIndicatorClearance(control));
      groups.menu[`${profile}-indicator-inset`] = layoutPrecision(emExtensionInPixels('menu-item-indicator-inset', control));
      groups.menu[`${profile}-indicator-size`] = layoutPrecision(emExtensionInPixels('menu-item-icon-size', control));

      const otpInline = emExtensionInPixels('otp-slot-inline-size', control);
      const otpCap = vwInPixels(base['--rams-detail-otp-slot-viewport-cap'], viewport);
      groups.otp[`${profile}-slot-inline`] = layoutPrecision(Math.min(otpInline, otpCap));
      groups.otp[`${profile}-slot-block`] = layoutPrecision(emExtensionInPixels('otp-slot-block-size', control));

      const kbdFont = emExtensionInPixels('kbd-size', body);
      groups.kbd[`${profile}-type-size`] = capturePrecision(kbdFont);
      groups.kbd[`${profile}-min-size`] = layoutPrecision(emExtensionInPixels('kbd-min-size', kbdFont));
      groups.kbd[`${profile}-radius`] = capturePrecision(emExtensionInPixels('kbd-radius', kbdFont));
      groups.kbd[`${profile}-group-gap`] = layoutPrecision(emExtensionInPixels('kbd-group-gap', body));
    }
  }
}
groups.command['list-max-block'] = extensionInPixels('menu-command-list-max-block-size');
groups.command['list-inset'] = extensionInPixels('menu-separator-margin');

const header = '// Generated from ../tokens.json (relative to the Elyx project) by scripts/sync-layout-tokens.mjs.\n// Lengths use the canvas reference root of 16px. The per-viewport roles retain the browser capture precision.';
const blocks = Object.entries(groups).map(([group, roles]) => {
  const entries = Object.entries(roles).map(([name, value]) => `  ${name}: ${value}`);
  return `export ${group} = tokens {\n${entries.join(',\n')}\n}`;
});
const contents = `${header}\n${blocks.join('\n\n')}\n`;

if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== contents) throw new Error('Elyx layout roles differ from the RAMS source.');
} else {
  writeFileSync(output, contents);
}
