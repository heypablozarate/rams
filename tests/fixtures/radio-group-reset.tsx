import * as React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { RadioGroup, RadioGroupItem } from "../../src/primitives/radio-group";

const form = document.querySelector("form")!;
const root = createRoot(form);
const changes: string[] = [];

export function render(mode: "controlled" | "uncontrolled", selected: string) {
  const props = mode === "controlled" ? { value: selected } : { defaultValue: selected };
  flushSync(() => {
    root.render(
      <RadioGroup key={mode} name="choice" {...props} onValueChange={(value) => changes.push(value)}>
        <RadioGroupItem value="first" aria-label="First" />
        <RadioGroupItem value="second" aria-label="Second" />
        <RadioGroupItem value="third" aria-label="Third" />
      </RadioGroup>,
    );
  });
}

export function state() {
  return { value: new FormData(form).get("choice"), changes: [...changes] };
}
