"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Share2, X, Check, Link as LinkIcon } from "lucide-react";
import { FaWhatsapp, FaFacebookF, FaXTwitter, FaLinkedinIn, FaTelegram, FaEnvelope } from "react-icons/fa6";

type ShareButtonProps = {
  title: string;
  label: string;
  heading: string;
  className?: string;
};

// Opens a popup of social platforms. Each one opens that platform's own share
// screen with the page link filled in. Mobile browsers that have a native share
// sheet also get a "More options" entry, and everyone can copy the link.
export default function ShareButton({ title, label, heading, className = "" }: ShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const openPopup = () => {
    // Share the clean page address (no query string or #hash).
    setUrl(`${window.location.origin}${window.location.pathname}`);
    setCopied(false);
    setOpen(true);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title, url });
      setOpen(false);
    } catch {
      // dismissed or unsupported: leave the popup open so they can pick another option
    }
  };

  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const platforms = [
    { name: "WhatsApp", Icon: FaWhatsapp, bg: "#25D366", href: `https://wa.me/?text=${t}%20${u}` },
    { name: "Facebook", Icon: FaFacebookF, bg: "#1877F2", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: "X", Icon: FaXTwitter, bg: "#111111", href: `https://x.com/intent/post?text=${t}&url=${u}` },
    { name: "LinkedIn", Icon: FaLinkedinIn, bg: "#0A66C2", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { name: "Telegram", Icon: FaTelegram, bg: "#229ED9", href: `https://t.me/share/url?url=${u}&text=${t}` },
    { name: "Email", Icon: FaEnvelope, bg: "#6B7280", href: `mailto:?subject=${t}&body=${u}` },
  ];

  const popup = (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/50 p-4"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 className="text-lg font-bold text-gray-900">{heading}</h3>
            <p className="text-sm text-gray-500 line-clamp-2">{title}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="shrink-0 rounded-full p-2 text-gray-500 hover:bg-gray-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {platforms.map(({ name, Icon, bg, href }) => (
            <a
              key={name}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex flex-col items-center gap-2 rounded-2xl border border-gray-100 p-3 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: bg }}
              >
                <Icon size={18} />
              </span>
              {name}
            </a>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-gray-200 bg-gray-50 p-2">
          <LinkIcon size={16} className="ml-2 shrink-0 text-gray-400" />
          <input
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 bg-transparent text-xs text-gray-600 outline-none"
            aria-label="Page link"
          />
          <button
            type="button"
            onClick={copyLink}
            aria-live="polite"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gray-900 px-3 py-2 text-xs font-semibold text-white hover:bg-gray-700"
          >
            {copied ? <Check size={14} /> : null}
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>

        {canNativeShare && (
          <button
            type="button"
            onClick={nativeShare}
            className="mt-3 w-full rounded-2xl border border-gray-200 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            More options...
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <button type="button" onClick={openPopup} className={className}>
        <Share2 size={18} />
        {label}
      </button>
      {/* Portal to <body>: the detail-page cards use backdrop-blur/overflow-hidden,
          which would otherwise trap a fixed-position popup inside the card. */}
      {mounted && open ? createPortal(popup, document.body) : null}
    </>
  );
}
