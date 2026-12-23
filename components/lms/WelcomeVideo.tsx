"use client";
import { useApi } from "@/lib/lms/api";

// A welcome video an administrator sets as a YouTube link (Admin → Academy settings).
export type Welcome = { youtubeId: string; title: string };
// The narrated onboarding video that ships with the site.
type BuiltIn = { src: string; poster: string; captions?: string; title: string };
export type WelcomeMedia = Welcome | BuiltIn;

export const ONBOARDING_VIDEO: BuiltIn = {
  src: "/academy/onboarding.mp4",
  poster: "/academy/onboarding-poster.jpg",
  title: "How ROTAGI Academy works",
};

// The academy's own onboarding video, unless an administrator has chosen a YouTube video to show instead.
// Null only while the setting is loading, so the built-in video never flashes before a chosen one.
export function useWelcomeVideo(): WelcomeMedia | null {
  const { data, error } = useApi<{ welcomeVideo: Welcome | null }>("/settings");
  if (!data && !error) return null;
  return data?.welcomeVideo ?? ONBOARDING_VIDEO;
}

export function WelcomePlayer({ video, className = "" }: { video: WelcomeMedia; className?: string }) {
  return (
    <div className={`aspect-video w-full overflow-hidden rounded-xl bg-black ${className}`}>
      {"youtubeId" in video ? (
        // YouTube's privacy-enhanced player, captions on, no suggested videos from other channels at the end.
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0&cc_load_policy=1&playsinline=1`}
          title={video.title}
          className="size-full"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        // Only the poster loads until the learner presses play. Captions are part of the picture.
        <video src={video.src} poster={video.poster} title={video.title} aria-label={video.title} className="size-full object-cover" controls playsInline preload="none" />
      )}
    </div>
  );
}
