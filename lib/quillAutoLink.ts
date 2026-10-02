import type { ComponentType } from "react";

// Turns a typed/pasted URL (http://, https:// or www.) into a real link as soon
// as the writer presses space or Enter, so nobody has to switch to "Paste HTML
// Source" just to add a link. Quill doesn't do this on its own.

const URL_AT_END = /(?:^|\s)((?:https?:\/\/|www\.)[^\s]+)$/i;
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'"]+$/;

let registered = false;

export function registerAutoLink(Quill: any) {
  if (registered || !Quill) return;
  registered = true;

  class AutoLink {
    constructor(quill: any) {
      quill.on("text-change", (delta: any, _old: any, source: string) => {
        if (source !== "user") return;

        // Find where whitespace was just inserted (a space, or the newline from Enter).
        let index = 0;
        let whitespaceAt = -1;
        for (const op of delta.ops || []) {
          if (typeof op.retain === "number") {
            index += op.retain;
          } else if (typeof op.insert === "string") {
            index += op.insert.length;
            if (/\s$/.test(op.insert)) whitespaceAt = index - 1;
          }
        }
        if (whitespaceAt < 0) return;

        const [line, offset] = quill.getLine(whitespaceAt);
        if (!line) return;
        const lineStart = whitespaceAt - offset;
        const before: string = quill.getText(lineStart, offset);
        const match = before.match(URL_AT_END);
        if (!match) return;

        const raw = match[1];
        const linkText = raw.replace(TRAILING_PUNCTUATION, "");
        if (linkText.length < 4) return;
        const start = lineStart + before.length - raw.length;
        const href = /^www\./i.test(linkText) ? `https://${linkText}` : linkText;

        // Quill dislikes edits from inside its own change event.
        setTimeout(() => {
          if (quill.getText(start, linkText.length) !== linkText) return;
          if (quill.getFormat(start, linkText.length).link) return;
          quill.formatText(start, linkText.length, "link", href, "user");
        }, 0);
      });
    }
  }

  Quill.register("modules/autoLink", AutoLink);
}

// Loads react-quill-new and registers the auto-link module before first use.
export async function loadQuillWithAutoLink(): Promise<ComponentType<any>> {
  const mod: any = await import("react-quill-new");
  registerAutoLink(mod.Quill);
  return mod.default;
}
