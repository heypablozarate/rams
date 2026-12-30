import { expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { formExampleScenarios } from "./example-browser-form-scenarios.mjs";

async function shortlist({ page, document, root }) {
  const keep = root.getByRole("button", { name: "Keep proof", exact: true });
  const hint = document.getByRole("tooltip");
  await keep.focus();
  await expect(keep).toHaveAccessibleDescription(
    "Add Terrace / 12 to the shortlist.",
  );
  await expect(hint).toHaveText("Add Terrace / 12 to the shortlist.");
  await expect(hint.getByRole("button")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(hint).toHaveCount(0);
  await expect(keep).toBeFocused();
  await keep.hover();
  await expect(hint).toHaveText("Add Terrace / 12 to the shortlist.");
  await keep.press("Enter");
  const remove = root.getByRole("button", {
    name: "Remove proof",
    exact: true,
  });
  await expect(root.getByRole("status")).toContainText(
    "Shortlist: Terrace / 12, Rosario.",
  );
  await expect(remove).toBeFocused();
  await remove.press("Space");
  await expect(keep).toBeFocused();
}

async function cropGuides({ page, document, root }) {
  const trigger = root.getByRole("button", { name: "Crop marks", exact: true });
  const hint = document.getByRole("tooltip");
  const marks = root.locator("[data-crop-marks]");
  await trigger.focus();
  await expect(trigger).toHaveAccessibleDescription("Cut guides.");
  await expect(hint).toHaveAccessibleName("Cut guides.");
  await expect(hint.getByRole("button")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(hint).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(trigger).toHaveAttribute("aria-pressed", "true");
  await expect(marks.locator("path")).toHaveCount(4);
  await expect(root.locator("output")).toContainText("Crop marks on");
  await trigger.press("Space");
  await expect(trigger).toHaveAttribute("aria-pressed", "false");
  await expect(marks).toHaveCount(0);
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-pressed", "true");
  await expect(marks).toHaveCount(1);
}

async function printMarks({ page, document, root }) {
  const trigger = root.getByRole("button", {
    name: "Print marks",
    exact: true,
  });
  const settings = document.getByRole("dialog", {
    name: "Print mark settings",
  });
  const trim = settings.getByRole("checkbox", {
    name: "Trim corners",
    exact: true,
  });
  const grain = settings.getByRole("checkbox", {
    name: "Grain arrow",
    exact: true,
  });
  await trigger.press("Enter");
  await expect(settings).toBeVisible();
  await trim.press("Space");
  await expect(root.locator('[data-print-mark="trim"]')).toHaveCount(1);
  await grain.press("Space");
  await expect(root.locator('[data-print-mark="grain"]')).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(settings).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(trim).toBeChecked();
  await expect(grain).not.toBeChecked();
}

async function inkPasses({ page, document, root }) {
  const trigger = root.getByRole("button", { name: "Ink passes", exact: true });
  const settings = document.getByRole("dialog", { name: "Ink pass settings" });
  const passes = settings.getByRole("combobox", {
    name: "Passes",
    exact: true,
  });
  await trigger.press("Enter");
  await expect(settings).toBeVisible();
  await passes.press("Enter");
  await document.getByRole("option", { name: "2", exact: true }).click();
  await expect(root.locator("[data-ink-pass]")).toHaveCount(2);
  await expect(root.locator("output")).toContainText("120 impressions.");
  await settings
    .getByRole("button", { name: "Done", exact: true })
    .press("Enter");
  await expect(settings).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(passes).toContainText("2");
  await passes.press("Enter");
  await document.getByRole("option", { name: "1", exact: true }).click();
  await expect(root.locator("[data-ink-pass]")).toHaveCount(1);
  await expect(root.locator("output")).toContainText("60 impressions.");
  await page.keyboard.press("Escape");
  await expect(settings).toBeHidden();
  await expect(trigger).toBeFocused();
}

async function shortlistButton({ root }) {
  const keep = root.getByRole("button", {
    name: "Keep terrace study",
    exact: true,
  });
  const remove = root.getByRole("button", {
    name: "Remove from shortlist",
    exact: true,
  });
  const status = root.getByRole("status").locator("span:not([aria-hidden])");
  await expect(status).toBeEmpty();
  await keep.press("Enter");
  await expect(status).toHaveText("Shortlist: Terrace study / Rosario.");
  await expect(remove).toBeFocused();
  await remove.press("Space");
  await expect(status).toBeEmpty();
  await expect(keep).toBeFocused();
}

async function discardButton({ root }) {
  const discard = root.getByRole("button", {
    name: "Discard proof",
    exact: true,
  });
  const restore = root.getByRole("button", {
    name: "Restore proof",
    exact: true,
  });
  const status = root.getByRole("status").locator("span:not([aria-hidden])");
  await discard.press("Enter");
  await expect(status).toHaveText("Folded proof / 03 was removed.");
  await expect(restore).toBeFocused();
  await restore.press("Space");
  await expect(status).toHaveText("Folded proof / 03 is ready for review.");
  await expect(discard).toBeFocused();
}

async function loadingButton({ root }) {
  const preparing = root.getByRole("button", {
    name: "Preparing",
    exact: true,
  });
  await expect(preparing).toBeDisabled();
  await expect(preparing).toHaveAttribute("aria-busy", "true");
}

async function portfolioLink({ root }) {
  const link = root.getByRole("link", { name: /Pablo Zarate/ });
  await expect(link).toHaveAttribute("href", "https://pablozarate.com");
  await link.focus();
  await expect(link).toBeFocused();
}

async function checkboxGroup({ root }) {
  const group = root.getByRole("checkbox", {
    name: "Include both print sheets",
    exact: true,
  });
  const terrace = root.getByRole("checkbox", {
    name: "Terrace / 01",
    exact: true,
  });
  const courtyard = root.getByRole("checkbox", {
    name: "Courtyard / 02",
    exact: true,
  });
  await expect(group).toHaveAttribute("aria-checked", "mixed");
  await group.press("Space");
  await expect(group).toBeChecked();
  await expect(terrace).toBeChecked();
  await expect(courtyard).toBeChecked();
  await terrace.press("Space");
  await expect(group).toHaveAttribute("aria-checked", "mixed");
  await courtyard.press("Space");
  await expect(group).not.toBeChecked();
}

async function labeledCheckbox({ root }) {
  const label = "Include the fold diagram";
  const control = root.getByRole("checkbox", { name: label, exact: true });
  await expect(control).toHaveAccessibleDescription(
    "Add the assembly drawing to this print packet.",
  );
  await root.getByText(label, { exact: true }).click();
  await expect(control).toBeChecked();
  await control.press("Space");
  await expect(control).not.toBeChecked();
}

async function disabledCheckbox({ root }) {
  const control = root.getByRole("checkbox", {
    name: "Filed print sheet",
    exact: true,
  });
  await expect(control).toBeDisabled();
  await expect(control).toBeChecked();
}

async function colophonSwitch({ root }) {
  const label = "Include the colophon";
  const control = root.getByRole("switch", { name: label, exact: true });
  const specimen = root.getByText(
    "Set and printed in Rosario. Two inks on uncoated paper.",
    { exact: true },
  );
  await expect(specimen).toBeVisible();
  await control.press("Space");
  await expect(control).not.toBeChecked();
  await expect(specimen).toHaveCount(0);
  await root.getByText(label, { exact: true }).click();
  await expect(control).toBeChecked();
  await expect(specimen).toBeVisible();
}

async function titleToggle({ root }) {
  const control = root.getByRole("button", {
    name: "Italic title",
    exact: true,
  });
  const specimen = root.getByText("Barranca / A folded afternoon", {
    exact: true,
  });
  await expect(specimen).toHaveCSS("font-style", "normal");
  await control.press("Space");
  await expect(control).toHaveAttribute("aria-pressed", "true");
  await expect(specimen).toHaveCSS("font-style", "italic");
  await control.press("Space");
  await expect(control).toHaveAttribute("aria-pressed", "false");
  await expect(specimen).toHaveCSS("font-style", "normal");
}

async function disabledTitleToggle({ root }) {
  await expect(
    root.getByRole("button", { name: "Italic title", exact: true }),
  ).toBeDisabled();
  await expect(
    root.getByText("Barranca / A folded afternoon", { exact: true }),
  ).toHaveCSS("font-style", "normal");
}

async function collapseNotes({ root }) {
  const trigger = root.getByRole("button", {
    name: "Patio / 07 — production notes",
    exact: true,
  });
  const content = root.getByText("60 impressions on uncoated stock.", {
    exact: true,
  });
  await trigger.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(content).toBeVisible();
  await trigger.press("Space");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(content).toBeHidden();
  await expect(trigger).toBeFocused();
}

async function pressTabs({ root }) {
  const paper = root.getByRole("tab", { name: "Paper", exact: true });
  const press = root.getByRole("tab", { name: "Press", exact: true });
  const draft = root.getByRole("textbox", {
    name: "Paper specification",
    exact: true,
  });
  await draft.fill("Linen / 160 gsm");
  await paper.press("ArrowRight");
  await expect(press).toBeFocused();
  await expect(press).toHaveAttribute("aria-selected", "true");
  await root
    .getByRole("textbox", { name: "Press order", exact: true })
    .fill("Terrace, then grid");
  await root
    .getByRole("button", { name: "Keep press order", exact: true })
    .press("Enter");
  await expect(
    root.getByRole("status", { name: "Saved print detail" }),
  ).toHaveText("Press: Terrace, then grid");
  await paper.click();
  await expect(draft).toHaveValue("Linen / 160 gsm");
  await draft.fill("");
  await root
    .getByRole("button", { name: "Keep paper note", exact: true })
    .click();
  await expect(draft).toBeFocused();
}

async function printPagination({ root }) {
  await root
    .getByRole("button", { name: "Previous", exact: true })
    .press("Enter");
  const current = root.getByRole("button", { name: "Page 1", exact: true });
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current).toBeFocused();
  await expect(root).toContainText("Terrace / 01");
}

async function proofPagination({ root }) {
  await root
    .getByRole("button", { name: "Next page", exact: true })
    .press("Enter");
  await expect(
    root.getByRole("button", { name: "Page 2", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(root).toContainText(/5[–-]8/);
}

async function progressChecklist({ root }) {
  const progress = root.getByRole("progressbar", {
    name: "Proof checks complete",
    exact: true,
  });
  await expect(progress).toHaveJSProperty("value", (1 / 3) * 100);
  await root.getByText("Registration aligned", { exact: true }).click();
  await expect(progress).toHaveJSProperty("value", (2 / 3) * 100);
  await expect(
    root.getByText("2 of 3 proof checks complete", { exact: true }),
  ).toBeVisible();
  await root.getByText("Trim marks checked", { exact: true }).click();
  await expect(progress).toHaveJSProperty("value", 100);
  await root.getByText("Paper grain confirmed", { exact: true }).click();
  await expect(progress).toHaveJSProperty("value", (2 / 3) * 100);
}

async function pasteLines(target, text) {
  await target.evaluate((element, lines) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", lines);
    element.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
  }, text);
}

async function archiveTags({ root }) {
  const input = root.getByLabel("Archive filters", { exact: true });
  await input.focus();
  await pasteLines(input, "River, line\r\nline");
  await expect(root.getByRole("button", { name: /^Remove river$/i })).toHaveCount(1);
  const remove = root.getByRole("button", { name: "Remove line", exact: true });
  await expect(remove).toHaveCount(1);
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await remove.click();
  await expect(remove).toHaveCount(0);
  await expect(input).toBeFocused();
}

async function proofListPaste({ root }) {
  const editor = root.getByLabel("Edit the Edition 18 proof notes", { exact: true });
  const items = editor.locator("li");
  await expect(items).toHaveCount(2);
  const before = await items.allTextContents();
  await editor.focus();
  await items.first().evaluate((item) => {
    const selection = window.getSelection();
    selection.selectAllChildren(item);
  });
  await pasteLines(editor, "First check\n\nSecond check");
  await expect(items).toHaveText(["First check", "Second check", before[1]]);
  await editor.press("Control+z");
  await expect(items).toHaveText(before);
  await editor.press("Control+Shift+z");
  await expect(items).toHaveText(["First check", "Second check", before[1]]);
}

async function indexSearch({ root }) {
  const search = root.getByRole("searchbox", {
    name: "Search the print index",
    exact: true,
  });
  const matches = root.getByRole("listitem");
  await expect(matches).toHaveCount(6);
  await search.fill("Stencil");
  await expect(matches).toHaveCount(1);
  await expect(matches).toContainText("Stencil proof 12");
  await search.fill("not-in-the-index");
  await expect(matches).toHaveCount(0);
  await expect(root.getByText("0 entries", { exact: true })).toBeVisible();
  await root.getByRole("button", { name: "Clear search", exact: true }).click();
  await expect(search).toBeFocused();
  await expect(search).toBeEmpty();
  await expect(matches).toHaveCount(6);
}

async function archiveSidebar({ root }) {
  const sidebar = root.locator('[data-slot="sidebar"]');
  const toggle = root.getByRole("button", {
    name: "Toggle print collections",
    exact: true,
  });
  const grids = sidebar.getByRole("button", { name: "Grids", exact: true });
  await grids.press("Enter");
  await expect(grids).toHaveAttribute("aria-current", "page");
  await expect(
    root.getByRole("region", { name: "Selected collection" }),
  ).toContainText("River grid / 14");
  await toggle.press("Enter");
  await expect(sidebar).toHaveAttribute("inert");
  await expect(toggle).toBeFocused();
  await toggle.press("Enter");
  await expect(sidebar).not.toHaveAttribute("inert");
  await expect(grids).toHaveAttribute("aria-current", "page");
}

async function tooltipGuide({ page, document, root }) {
  const trigger = root.getByRole("button", {
    name: "Export edition",
    exact: true,
  });
  await trigger.focus();
  await expect(trigger).toHaveAccessibleDescription(
    "Download the edition as JSON",
  );
  await expect(document.getByRole("tooltip")).toHaveText(
    "Download the edition as JSON",
  );
  await page.keyboard.press("Escape");
  await expect(document.getByRole("tooltip")).toHaveCount(0);
  await expect(trigger).toBeFocused();
}

async function responsiveGuide({ page, root }) {
  const status = root.getByRole("status");
  await expect(status).toHaveText("Wide reading column. Full navigation.");
  await page.setViewportSize({ width: 700, height: 900 });
  await expect(status).toHaveText("Wide reading column. Compact navigation.");
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(status).toHaveText("Narrow reading column. Compact navigation.");
}

async function authenticationGuide({ root }) {
  const status = root.getByRole("status");
  await expect(status).toHaveText("Ready to sign in.");
  await root
    .getByRole("button", { name: "Continue to sign in", exact: true })
    .press("Enter");
  await expect(status).toHaveText("Provider action invoked.");
}

async function actionHierarchyGuide({ root }) {
  const save = root.getByRole("button", { name: "Save changes", exact: true });
  const preview = root.getByRole("button", { name: "Preview", exact: true });
  const status = root.getByRole("status");
  await expect(save).toHaveAttribute("data-variant", "default");
  await expect(preview).toHaveAttribute("data-variant", "outline");
  await save.press("Enter");
  await expect(status).toHaveText("Changes saved");
  await preview.press("Space");
  await expect(status).toHaveText("Preview opened");
}

async function motionGuide({ root }) {
  const notes = root.getByText("Edition notes", { exact: true });
  await expect(notes).toHaveCSS("opacity", "1");
  await expect(notes).toBeVisible();
}

async function planComparison({ document, root }) {
  const rows = root.getByRole("table").getByRole("rowheader");
  const finished = root.getByRole("combobox", {
    name: "Finished-sheet allocation",
    exact: true,
  });
  const differences = root.getByRole("switch", {
    name: "Show differences only",
    exact: true,
  });
  const status = root.getByRole("status");
  await expect(rows).toHaveCount(8);
  await finished.press("Enter");
  await document
    .getByRole("option", { name: "500 sheets", exact: true })
    .click();
  await root
    .getByRole("button", { name: "Select Duotone", exact: true })
    .press("Enter");
  await expect(status).toHaveText(
    "Duotone: 500 finished sheets + 100 spare sheets · ARS 310,000 total",
  );
  await differences.press("Space");
  await expect(rows).toHaveCount(5);
  await differences.press("Space");
  await expect(rows).toHaveCount(8);
  await root
    .getByRole("button", { name: "Selected", exact: true })
    .press("Enter");
  await expect(status).toHaveText(
    "Select a method to calculate the paper allocation.",
  );
}

async function editionChoice({ root }) {
  const status = root.getByRole("status");
  await expect(status).toHaveText("No output selected.");
  await root
    .getByRole("button", { name: "Select Proof", exact: true })
    .press("Enter");
  await expect(status).toHaveText("Selected: proof");
  await root
    .getByRole("button", { name: "Selected", exact: true })
    .press("Enter");
  await expect(status).toHaveText("No output selected.");
}

async function proofDesk({ page, document, root }) {
  const edit = root.getByRole("button", { name: "Edit edition", exact: true });
  const record = root.getByRole("region", { name: "Current edition" });
  const dialog = document.getByRole("dialog", {
    name: "Edit edition",
    exact: true,
  });
  await edit.press("Enter");
  const title = dialog.getByRole("textbox", { name: "Edition title" });
  const save = dialog.getByRole("button", { name: "Save title", exact: true });
  await title.fill("");
  await save.press("Enter");
  await expect(dialog.getByRole("alert")).toHaveText("Enter an edition title.");
  await expect(title).toBeFocused();
  await title.fill("River proof / 24");
  await save.press("Enter");
  await expect(record.getByRole("heading")).toHaveText("River proof / 24");
  await expect(edit).toBeFocused();

  await root
    .getByRole("button", { name: "Archive edition", exact: true })
    .press("Enter");
  await document
    .getByRole("alertdialog")
    .getByRole("button", { name: "Archive edition", exact: true })
    .press("Enter");
  await expect(record.getByRole("status")).toHaveText("Archived");

  const [file] = await Promise.all([
    page.waitForEvent("download", { timeout: 5000 }),
    root
      .getByRole("button", { name: "Export edition", exact: true })
      .press("Enter"),
  ]);
  expect(file.suggestedFilename()).toBe("edition-proof.json");
  expect(JSON.parse(await readFile(await file.path(), "utf8"))).toEqual({
    title: "River proof / 24",
    notes: "Dry flat before packing.",
    widthCm: 35,
    archived: true,
  });
}

// Assertions here apply to variants whose distributed example renders the same
// scenario as the catalog. The caller runs each on both actual entry points.
export const exampleScenarios = {
  ...formExampleScenarios,
  "baseline-button-demo": shortlistButton,
  "baseline-button-outline": shortlistButton,
  "baseline-button-secondary": shortlistButton,
  "baseline-button-ghost": shortlistButton,
  "baseline-button-link": portfolioLink,
  "baseline-button-icon": portfolioLink,
  "baseline-button-destructive": discardButton,
  "baseline-button-loading": loadingButton,
  "baseline-checkbox-demo": checkboxGroup,
  "baseline-checkbox-with-text": labeledCheckbox,
  "baseline-checkbox-disabled": disabledCheckbox,
  "baseline-switch-demo": colophonSwitch,
  "baseline-toggle-demo": titleToggle,
  "baseline-toggle-outline": titleToggle,
  "baseline-toggle-disabled": disabledTitleToggle,
  "baseline-collapsible-demo": collapseNotes,
  "baseline-tabs-demo": pressTabs,
  "baseline-pagination-demo": printPagination,
  "motion-pagination": proofPagination,
  "baseline-progress-demo": progressChecklist,
  "motion-search-field": indexSearch,
  "motion-tag-input": archiveTags,
  "motion-rich-text-editor": proofListPaste,
  "baseline-sidebar-demo": archiveSidebar,
  "baseline-sidebar-controlled": archiveSidebar,
  "motion-plan-comparison": planComparison,
  "baseline-tooltip-demo": shortlist,
  "motion-tooltip": cropGuides,
  "baseline-popover-demo": printMarks,
  "motion-popover": inkPasses,
  "guide-surfaces-1": tooltipGuide,
  "guide-responsive-hooks-1": responsiveGuide,
  "guide-authentication-1": authenticationGuide,
  "guide-action-hierarchy-guide-1": actionHierarchyGuide,
  "guide-motion-guide-1": motionGuide,
  "guide-comparison-1": planComparison,
  "guide-comparison-2": editionChoice,
  "installed-proof-desk": proofDesk,
};
