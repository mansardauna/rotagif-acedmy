import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Some posts/events were pasted from Word/Docs/AI drafts using real non-breaking
// spaces (U+00A0 / &nbsp;) instead of regular ones, leaving prose with no valid
// line-wrap points - the browser then hard-breaks mid-word to avoid overflowing.
// Normalizing them to regular spaces restores normal word wrapping.
export function normalizeRichTextHtml(html: string) {
  const NBSP = String.fromCharCode(0x00a0);
  return html.split(NBSP).join(" ").replace(/&nbsp;/gi, " ");
}

// Save-time catch-all for bare URLs (http://, https://, www.) that were never
// turned into links — e.g. one at the very end of a paragraph with no trailing
// space, or typed in "Paste HTML Source" mode. Only touches text outside tags
// and outside existing <a>…</a>, so real links and attributes are left alone.
export function autoLinkHtml(html: string) {
  let anchorDepth = 0;
  return html.replace(/(<[^>]+>)|([^<]+)/g, (_m, tag: string | undefined, text: string | undefined) => {
    if (tag) {
      if (/^<a[\s>]/i.test(tag)) anchorDepth += 1;
      else if (/^<\/a\s*>/i.test(tag)) anchorDepth = Math.max(0, anchorDepth - 1);
      return tag;
    }
    if (anchorDepth > 0 || !text) return text ?? "";
    return text.replace(/(^|[\s(])((?:https?:\/\/|www\.)[^\s<"]+)/gi, (_full, pre: string, url: string) => {
      const linkText = url.replace(/[.,;:!?)\]}']+$/, "");
      if (linkText.length < 4) return _full;
      const rest = url.slice(linkText.length);
      const href = /^www\./i.test(linkText) ? `https://${linkText}` : linkText;
      return `${pre}<a href="${href}" target="_blank" rel="noopener noreferrer">${linkText}</a>${rest}`;
    });
  });
}
