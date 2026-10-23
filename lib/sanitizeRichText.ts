import sanitizeHtml from "sanitize-html";
import { normalizeRichTextHtml } from "./utils";

// Blog posts and events are written in a rich-text editor and rendered with
// dangerouslySetInnerHTML. Whatever is stored goes through this first, so a
// <script>, an onerror= handler or a javascript: link can never reach a reader,
// even if it was saved straight through the API.
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "hr", "div", "span", "h1", "h2", "h3", "h4", "h5", "h6",
    "strong", "b", "em", "i", "u", "s", "strike", "sub", "sup", "mark",
    "blockquote", "pre", "code", "ul", "ol", "li",
    "a", "img", "figure", "figcaption",
    "table", "thead", "tbody", "tr", "th", "td", "iframe",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel", "title", "name"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    iframe: ["src", "width", "height", "allowfullscreen", "frameborder", "title"],
    // Quill puts alignment, indent and font choices in classes.
    "*": ["class", "style"],
    td: ["colspan", "rowspan", "class", "style"],
    th: ["colspan", "rowspan", "class", "style"],
  },
  allowedClasses: {
    "*": [/^ql-/, "blog-img", "text-center", "text-left", "text-right"],
  },
  allowedStyles: {
    "*": {
      color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i],
      "background-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i],
      "text-align": [/^(left|right|center|justify)$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https", "data"] },
  allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => {
      const attrs = { ...attribs };
      if (attrs.target === "_blank") attrs.rel = "noopener noreferrer";
      return { tagName, attribs: attrs };
    },
    img: (tagName, attribs) => {
      // Inline images may only be real image data, never an SVG or HTML data URL.
      if (attribs.src?.startsWith("data:") && !/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(attribs.src)) {
        const { src: _removed, ...rest } = attribs;
        return { tagName, attribs: rest };
      }
      return { tagName, attribs };
    },
  },
};

export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, OPTIONS);
}

// What public pages render: tidied, then stripped of anything executable.
// Server-only on purpose, so sanitize-html stays out of the browser bundle.
export function safeRichTextHtml(html: string): string {
  return sanitizeRichText(normalizeRichTextHtml(html));
}
