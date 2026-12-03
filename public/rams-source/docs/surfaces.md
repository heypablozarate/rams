# Surfaces

Use Dialog for a focused task, AlertDialog for a decision that requires explicit confirmation, and Sheet for supporting details beside the current view. Give each modal a Title and Description. Escape and explicit close return focus to the trigger by default; applications can override that return when navigation changes the destination.

Pass the application's translated close button name as `closeLabel` on `DialogContent` in both Dialog variants or on `SheetContent`. Pass the same prop to `DialogCloseButton` when composing the shared icon button yourself. An omitted or blank label uses “Close”. The label names the button and leaves the dialog title and description independent.

Sheet initially focuses its content panel instead of opening an input keyboard. To choose another initial focus, handle `onOpenAutoFocus`, call `preventDefault()`, and focus the intended element. Keep the close control reachable.

<a id="tooltip-or-popover"></a>

## Tooltip or Popover

Tooltip provides a short, non-interactive explanation for a control that already has an accessible name. Keep interactive controls out of Tooltip.

Use Popover for a small panel with controls, such as editable settings. Avoid opening a Popover when the trigger only needs a short explanation. Give the panel an accessible name.

Use persistent text for essential instructions. HoverCard provides supplementary read-only reference material.

The fragment shows how to attach the Tooltip. Connect the export action to your application when adapting it. The Proof Desk example below includes a working local download.

```tsx
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from './rams/components/tooltip';
import { Button } from './rams/components/button';

<TooltipProvider>
  <Tooltip>
    <TooltipTrigger asChild><Button variant="outline" aria-label="Export edition">Export</Button></TooltipTrigger>
    <TooltipContent>Download the edition as JSON</TooltipContent>
  </Tooltip>
</TooltipProvider>
```

Mount TooltipProvider around the relevant application region. Content components portal their surfaces; Radix owns dismissal, focus and keyboard behavior; RAMS styles set the visual layer. `asChild` requires one element and preserves that chosen root. Dialog and Sheet use the same RAMS close control; AlertDialog uses its explicit Cancel and Action controls.

Read the full [Proof Desk example](../examples/proof-desk.tsx) for a local edit, archive and download workflow. The example stores its edition in React state; it does not call a service or persist across reloads. A production application supplies persistence.
