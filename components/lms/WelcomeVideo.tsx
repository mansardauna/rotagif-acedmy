"use client";
import { useApi } from "@/lib/lms/api";

export type Welcome = { youtubeId: string; title: string };

// The academy welcome video an administrator chooses (Admin → Academy settings). Null until one is set,
// and again if its content register entry is retired.
export function useWelcomeVideo() {
  const { data } = useApi<{ welcomeVideo: Welcome | null }>("/settings");
  return data?.welcomeVideo ?? null;
}

// YouTube's privacy-enhanced player, captions on, no suggested videos from other channels at the end.
export function WelcomePlayer({ video, className = "" }: { video: Welcome; className?: string }) {
  return (
    <div className={`aspect-video w-full overflow-hidden rounded-xl bg-black ${className}`}>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0&cc_load_policy=1&playsinline=1`}
        title={video.title}
        className="size-full"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
