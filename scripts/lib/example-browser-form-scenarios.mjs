import { expect } from "@playwright/test";

async function artworkFile({ root }) {
  const input = root.getByLabel("Cover artwork", { exact: true });
  await input.setInputFiles({
    name: "river-proof.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L1 1"/></svg>',
    ),
  });
  await expect(root.getByRole("status")).toHaveText(
    "Selected artwork: river-proof.svg",
  );
}

async function deliveryRegion({ root }) {
  const region = root.getByRole("combobox", {
    name: "Delivery region",
    exact: true,
  });
  await expect(region).toHaveAttribute("aria-invalid", "true");
  const errorId = await region.getAttribute("aria-describedby");
  expect(errorId).toBeTruthy();
  const error = root.locator(`[id=${JSON.stringify(errorId)}]`);
  await expect(error).toBeVisible();
  await region.selectOption("litoral");
  await expect(region).toHaveValue("litoral");
  await expect(region).not.toHaveAttribute("aria-invalid");
  await expect(region).not.toHaveAttribute("aria-describedby");
  await expect(error).toHaveCount(0);
}

async function proofLabelForm({ root }) {
  const input = root.getByRole("textbox", { name: "Proof label", exact: true });
  const keep = root.getByRole("button", { name: "Keep label", exact: true });
  const result = root.getByRole("region", {
    name: "Local proof label",
    exact: true,
  });
  await keep.press("Enter");
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toHaveAccessibleDescription(/Enter a proof label\./);
  await input.fill("AB");
  await keep.press("Enter");
  await expect(input).toHaveAccessibleDescription(
    /Use at least 3 characters\./,
  );
  await expect(result).toHaveCount(0);
  await input.fill("  River study / 24  ");
  await keep.press("Enter");
  await expect(result).toHaveText("River study / 24");
  await input.fill("Terrace study / 05");
  await keep.press("Enter");
  await expect(result).toHaveText("Terrace study / 05");
}

async function paperPicker({ document, root }) {
  const input = root.getByRole("combobox", {
    name: "Paper stock",
    exact: true,
  });
  await input.fill("recycled");
  await expect(document.getByRole("option")).toHaveCount(1);
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(root.getByRole("status")).toHaveText(
    "Selected stock: Córdoba — recycled 110 gsm.",
  );
  await root.getByRole("button", { name: /clear/i }).click();
  await expect(root.getByRole("status")).toHaveText("Selected stock: none.");
  await input.fill("No such stock");
  await expect(
    document.getByText("No matching stock.", { exact: true }),
  ).toBeVisible();
  await input.press("Escape");
  await input.fill("");
  await input.press("ArrowDown");
  await expect(document.getByRole("option")).toHaveCount(4);
}

async function reviewDialog({ page, document, root }) {
  const trigger = root.getByRole("button", {
    name: "Review terrace proof",
    exact: true,
  });
  const dialog = document.getByRole("dialog", {
    name: "Review the terrace proof",
    exact: true,
  });
  const aligned = dialog.getByRole("checkbox", {
    name: "The plates are aligned",
    exact: true,
  });
  const keep = dialog.getByRole("button", { name: "Keep review", exact: true });
  await trigger.press("Enter");
  await expect(keep).toBeDisabled();
  await aligned.press("Space");
  await expect(keep).toBeEnabled();
  await keep.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(root.getByRole("status")).toHaveText(
    "Terrace / 12: plate alignment reviewed.",
  );
  await trigger.click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
}

async function briefDialog({ document, root }) {
  const trigger = root.getByRole("button", {
    name: "Read edition brief",
    exact: true,
  });
  const dialog = document.getByRole("dialog", {
    name: "Patio / 07",
    exact: true,
  });
  for (const name of ["Close brief", "Close"]) {
    await trigger.press("Enter");
    await dialog.getByRole("button", { name, exact: true }).press("Enter");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  }
}

async function titleDialog({ page, document, root }) {
  const trigger = root.getByRole("button", {
    name: "Edit print title",
    exact: true,
  });
  const dialog = document.getByRole("dialog", {
    name: "Edit print title",
    exact: true,
  });
  const title = dialog.getByRole("textbox", {
    name: "Print title",
    exact: true,
  });
  await trigger.press("Enter");
  await expect(
    dialog.getByRole("button", { name: "Close", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(title).toBeFocused();
  await title.fill("   ");
  await title.press("Enter");
  await expect(dialog.getByRole("alert")).toHaveText("Enter a print title.");
  await expect(title).toHaveAttribute("aria-invalid", "true");
  await title.fill("  Estuary proof 09  ");
  await title.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(
    root.getByRole("heading", { name: "Estuary proof 09", exact: true }),
  ).toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await title.fill("Unsaved edition");
  await title.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(title).toHaveValue("Estuary proof 09");
}

async function replaceTrial({ document, root }) {
  const trigger = root.getByRole("button", {
    name: "Start a fresh trial",
    exact: true,
  });
  const dialog = document.getByRole("alertdialog", {
    name: "Replace this colour trial?",
    exact: true,
  });
  const cancel = dialog.getByRole("button", {
    name: "Keep trial",
    exact: true,
  });
  await trigger.press("Enter");
  await expect(cancel).toBeFocused();
  await cancel.press("Enter");
  await expect(root.locator("svg > g")).toHaveCount(1);
  await trigger.press("Enter");
  await dialog
    .getByRole("button", { name: "Start new trial", exact: true })
    .press("Enter");
  await expect(root.locator("svg > g")).toHaveCount(0);
  await expect(
    root.getByText("Colour trial 02 / Rosario", { exact: true }),
  ).toBeVisible();
  await expect(trigger).toBeFocused();
}

async function binderySheet({ document, root }) {
  const trigger = root.getByRole("button", {
    name: "Edit bindery note",
    exact: true,
  });
  const sheet = document.getByRole("dialog", {
    name: "Bindery note",
    exact: true,
  });
  const input = sheet.getByRole("textbox", {
    name: "Assembly instructions",
    exact: true,
  });
  const save = sheet.getByRole("button", {
    name: "Keep bindery note",
    exact: true,
  });
  const draft = "Dry the plates separately. Fold along the grain.";
  await trigger.press("Enter");
  await input.fill(draft);
  await input.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(input).toHaveValue(draft);
  await save.press("Enter");
  await expect(
    root.getByRole("region", { name: "Saved bindery note", exact: true }),
  ).toHaveText(draft);
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await input.fill("");
  await save.press("Enter");
  await expect(input).toBeFocused();
  await expect(sheet).toBeVisible();
}

async function directionalSheet({ page, document, root }) {
  const direction = root.getByRole("combobox", {
    name: "Panel direction",
    exact: true,
  });
  const trigger = root.getByRole("button", {
    name: "Open edition brief",
    exact: true,
  });
  const sheet = document.getByRole("dialog", {
    name: "Terrace / 12",
    exact: true,
  });
  for (const side of ["left", "right", "top", "bottom"]) {
    await direction.selectOption(side);
    await trigger.press("Enter");
    await expect(sheet).toHaveAttribute("data-side", side);
    await expect(sheet).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
  }
}

async function paperDrawer({ document, root }) {
  const trigger = root.getByRole("button", {
    name: "Choose paper",
    exact: true,
  });
  const dialog = document.getByRole("dialog", {
    name: "Choose paper",
    exact: true,
  });
  const stock = dialog.getByRole("combobox", {
    name: "Paper stock",
    exact: true,
  });
  await trigger.press("Enter");
  await stock.press("Enter");
  await document
    .getByRole("option", { name: "Rag · 220 gsm", exact: true })
    .click();
  await expect(stock).toBeFocused();
  await expect(
    dialog.getByText("220 gsm · Textured.", { exact: true }),
  ).toBeVisible();
  await dialog
    .getByRole("button", { name: "Done", exact: true })
    .press("Enter");
  await expect(trigger).toBeFocused();
  await expect(root.getByText("Rag", { exact: true })).toBeVisible();
  await expect(root.getByText("220 gsm", { exact: true })).toBeVisible();
}

async function registerMarks({ root }) {
  const label = "Include registration marks";
  const checkbox = root.getByRole("checkbox", { name: label, exact: true });
  await expect(checkbox).toBeChecked();
  await root.getByText(label, { exact: true }).click();
  await expect(checkbox).not.toBeChecked();
  await expect(
    root.getByRole("img", {
      name: "Print sheet without registration marks",
      exact: true,
    }),
  ).toBeVisible();
  await checkbox.press("Space");
  await expect(checkbox).toBeChecked();
  await expect(
    root.getByRole("img", {
      name: "Print sheet with registration marks",
      exact: true,
    }),
  ).toBeVisible();
}

async function trimPicker({ document, root }) {
  const input = root.getByRole("combobox", { name: "Trim size", exact: true });
  const copies = root.locator("[data-imposed-copy]");
  await expect(copies).toHaveCount(4);
  await expect(root.locator("output")).toContainText("18 sheets.");
  await input.fill("Leaflet");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(copies).toHaveCount(1);
  await expect(root.locator("output")).toContainText("72 sheets.");
  await input.fill("Poster");
  await expect(
    document.getByRole("option", { name: /^Poster/ }),
  ).toHaveAttribute("aria-disabled", "true");
  await input.press("Enter");
  await expect(copies).toHaveCount(1);
  await input.fill("not-a-trim");
  await expect(
    document.getByText("No trim matches.", { exact: true }),
  ).toBeVisible();
  await input.fill("Card");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(copies).toHaveCount(4);
  await root
    .getByRole("button", { name: "Clear selection", exact: true })
    .click();
  await expect(copies).toHaveCount(0);
  await expect(input).toBeFocused();
}

async function printCommands({ root }) {
  const search = root.getByRole("combobox", {
    name: "Search print records",
    exact: true,
  });
  const options = root
    .getByRole("listbox", { name: "Command results", exact: true })
    .getByRole("option");
  await expect(options).toHaveCount(5);
  await search.fill("Drypoint");
  await expect(options).toHaveCount(1);
  await search.press("ArrowDown");
  await search.press("Enter");
  await expect(
    root.getByRole("heading", { name: "Hill line · proof 07", exact: true }),
  ).toBeVisible();
  await expect(root.getByRole("img")).toHaveAccessibleName(
    "Hill line · proof 07 original print mark",
  );
  await expect(search).toBeFocused();
  await search.fill("absent record qxz");
  await expect(options).toHaveCount(0);
  await root.getByRole("button", { name: "Clear search", exact: true }).click();
  await expect(options).toHaveCount(5);
  await expect(search).toBeFocused();
}

async function coverChecklist({ root }) {
  const bar = root.getByRole("progressbar", {
    name: "Cover checks",
    exact: true,
  });
  await expect(bar).toHaveJSProperty("max", 3);
  await expect(bar).toHaveJSProperty("value", 0);
  for (const name of ["Stock selected", "Ink proof checked", "Fold scored"]) {
    await root.getByRole("checkbox", { name, exact: true }).press("Space");
  }
  await expect(bar).toHaveJSProperty("value", 3);
  await expect(bar).toHaveAttribute("aria-valuetext", "100%");
  await root
    .getByRole("checkbox", { name: "Ink proof checked", exact: true })
    .press("Space");
  await expect(bar).toHaveJSProperty("value", 2);
  await expect(bar).toHaveAttribute("aria-valuetext", "67%");
}

export const formExampleScenarios = {
  "baseline-input-file": artworkFile,
  "baseline-native-select-invalid": deliveryRegion,
  "integration-form": proofLabelForm,
  "integration-combobox": paperPicker,
  "baseline-dialog-demo": reviewDialog,
  "baseline-dialog-close-button": briefDialog,
  "motion-dialog": titleDialog,
  "baseline-alert-dialog-demo": replaceTrial,
  "baseline-sheet-demo": binderySheet,
  "baseline-sheet-side": directionalSheet,
  "motion-drawer": paperDrawer,
  "motion-checkbox": registerMarks,
  "motion-combobox": trimPicker,
  "motion-command-palette": printCommands,
  "motion-progress": coverChecklist,
};
