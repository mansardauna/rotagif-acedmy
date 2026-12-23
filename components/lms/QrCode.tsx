"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

// A QR code drawn in the page (no image service), so it prints sharp and works offline.
export default function QrCode({ value, label, className = "" }: { value: string; label: string; className?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toString(value, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#41122B", light: "#0000" } })
      .then((s) => { if (live) setSvg(s); })
      .catch(() => {});
    return () => { live = false; };
  }, [value]);
  // The markup comes from the qrcode library, built from our own address, so it is safe to place.
  return <span role="img" aria-label={label} className={`block [&_svg]:size-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
