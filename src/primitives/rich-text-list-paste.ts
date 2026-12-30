/**
 * Plan the replacement for one list item without interpreting the host schema.
 * Rows must already be sanitized. Use immutable append and measure in the
 * host's selection units (for example child offsets or fragment positions).
 * An empty plan leaves both the current item and the selection untouched.
 */
export function planListPaste<T>(
  rows: readonly T[],
  { prefix, suffix, text, append, size }: {
    prefix: T;
    suffix: T;
    text: (row: T) => string;
    append: (left: T, right: T) => T;
    size: (row: T) => number;
  },
) {
  const nonempty = rows.filter(row => text(row).replace(/\u200b/g, "").trim());
  return nonempty.map((row, index) => {
    const first = index === 0;
    const last = index === nonempty.length - 1;
    const inserted = first ? append(prefix, row) : row;
    return {
      first,
      last,
      caret: last ? size(inserted) : null,
      content: last ? append(inserted, suffix) : inserted,
    };
  });
}
