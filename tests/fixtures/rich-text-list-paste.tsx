import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { RichTextEditor, type RichTextValue } from "../../public/rams-source/components/motion-rich-text-editor";

const root = createRoot(document.querySelector("main")!);
let revision = 0;
const changes: RichTextValue[] = [];

export function mount(html: string, mode: "split" | "default" | "read-only") {
  changes.length = 0;
  flushSync(() => root.render(
    <RichTextEditor
      key={++revision}
      defaultValue={html}
      listPaste={mode === "default" ? undefined : "split"}
      readOnly={mode === "read-only"}
      onValueChange={(_, details) => changes.push(details)}
    />,
  ));
}

export function state() {
  return { changes: changes.length, ...changes.at(-1) };
}
