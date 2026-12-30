import { useState } from "react";
import { createRoot } from "react-dom/client";
import "../../public/rams-source/styles.css";
import { TagInput } from "../../public/rams-source/components/motion-tag-input";

export const changes: string[][] = [];
export const drafts: string[] = [];
export const submits: string[] = [];

function Fields() {
  const [values, setValues] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  return (
    <form onSubmit={event => { event.preventDefault(); submits.push("submit"); }}>
      <label htmlFor="topics">Topics</label>
      <TagInput
        id="topics"
        name="draft"
        splitOnPaste
        placeholderWhenPopulated="Add another"
        backspaceBehavior="remove"
        value={values}
        inputValue={draft}
        onInputValueChange={text => { drafts.push(text); setDraft(text); }}
        onValueChange={tags => { changes.push(tags); setValues(tags); }}
        required
        description="One or more."
        aria-describedby="error"
        aria-invalid={!values.length}
      />
      <span id="error">{!values.length && "Add a topic."}</span>
      <TagInput label="Original" defaultValue={["Paper"]} />
      <TagInput label="Explicit" commitOnBlur={false} />
      <TagInput label="Disabled" defaultValue={["Fixed"]} disabled splitOnPaste />
      <TagInput label="Read only" defaultValue={["Locked"]} readOnly splitOnPaste />
      <button type="submit">Save</button>
    </form>
  );
}
createRoot(document.getElementById("root")!).render(<Fields />);
