"use client";
import { useEffect, useRef, useState } from "react";

type Player = { getCurrentTime?: () => number; destroy: () => void };
declare global {
  interface Window { YT?: { Player: new (el: HTMLElement, options: unknown) => Player }; onYouTubeIframeAPIReady?: () => void }
}

let loading: Promise<void> | null = null;
const loadApi = () =>
  (loading ??= new Promise<void>((resolve, reject) => {
    if (window.YT?.Player) return resolve();
    const script = document.createElement("script");
    const fail = () => { loading = null; script.remove(); reject(new Error("YouTube did not load")); };
    const timeout = setTimeout(fail, 15000);
    window.onYouTubeIframeAPIReady = () => { clearTimeout(timeout); resolve(); };
    script.onerror = () => { clearTimeout(timeout); fail(); };
    script.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(script);
  }));

// Remembers where the learner stopped. It does not decide completion: YouTube cannot prove viewing.
export default function Video({ youtubeId, start, onPosition }: { youtubeId: string; start: number; onPosition: (seconds: number) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const report = useRef(onPosition);
  const startAt = useRef(start);
  const [failed, setFailed] = useState(false);
  useEffect(() => { report.current = onPosition; });

  useEffect(() => {
    let player: Player | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let last = startAt.current;
    let gone = false;
    loadApi().then(() => {
      if (gone || !holder.current) return;
      const target = holder.current.appendChild(document.createElement("div"));
      player = new window.YT!.Player(target, {
        host: "https://www.youtube-nocookie.com",
        videoId: youtubeId,
        width: "100%",
        height: "100%",
        playerVars: { start: startAt.current, rel: 0, cc_load_policy: 1, playsinline: 1 },
      });
      timer = setInterval(() => {
        const now = Math.floor(player?.getCurrentTime?.() ?? 0);
        if (now > 0 && Math.abs(now - last) >= 10) { last = now; report.current(now); }
      }, 5000);
    }).catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; clearInterval(timer); player?.destroy(); };
  }, [youtubeId]);

  if (failed) return <p role="alert" className="card">The video could not load. Check your connection and reload the page, or read the transcript.</p>;
  return <div ref={holder} className="aspect-video w-full overflow-hidden rounded-xl bg-black" />;
}
