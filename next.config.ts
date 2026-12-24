import type { NextConfig } from "next";

// This copy of the site runs the academy and the cohort portal on built-in demo data in the browser (lib/demo), so it
// needs no backend. Set NEXT_PUBLIC_DATA=live to use the real APIs below instead.
//
// The LMS API (ROTAGI Learning). The academy pages under /academy call /lms-api/*, which is passed
// through to it here, so the browser only ever talks to this site and the LMS sign-in cookie stays first-party.
const lmsApi = (process.env.LMS_API_URL || "http://127.0.0.1:4100").replace(/\/+$/, "");
// The cohort portal API (ROTAGI Cohorts): the pages under /cohort call /cohort-api/*, passed through the same way.
const cohortApi = (process.env.COHORT_API_URL || "http://127.0.0.1:4200").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "example.com",
      },
      {
        protocol: "https",
        hostname: "rotagif-backend-codebase-1.onrender.com",
      },
      {
        protocol: "https",
        hostname: "*.onrender.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
    ],
  },
  async redirects() {
    return [
      // The academy's sign-in and sign-up pages are the site's own /login and /signup.
      { source: "/academy/login", destination: "/login", permanent: false },
      { source: "/academy/register", destination: "/signup", permanent: false },
      // The academy was briefly at /learn.
      { source: "/learn", destination: "/academy", permanent: false },
      { source: "/learn/:path*", destination: "/academy/:path*", permanent: false },
      { source: "/cohort/portal", destination: "/cohort/login", permanent: false },
      { source: "/cohort/portal/:path*", destination: "/cohort/login", permanent: false },
    ];
  },
  async rewrites() {
    // With the built-in demo data (the default) the pages never call these; they matter only with NEXT_PUBLIC_DATA=live.
    if (process.env.NEXT_PUBLIC_DATA !== "live") return [];
    return [
      { source: "/lms-api/:path*", destination: `${lmsApi}/api/:path*` },
      { source: "/cohort-api/:path*", destination: `${cohortApi}/api/:path*` },
    ];
  },
  async headers() {
    const isDev = process.env.NODE_ENV !== "production";
    const csp = [
      "default-src 'self'",
      // Next.js needs eval in development only; the accessibility widget loads from jsDelivr; lessons embed YouTube.
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.youtube.com https://cdn.jsdelivr.net`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
      "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
      // The cohort map's tiles come from OpenStreetMap; lesson thumbnails from YouTube.
      "img-src 'self' blob: data: https://i.ytimg.com https://res.cloudinary.com https://cdn.jsdelivr.net https://*.tile.openstreetmap.org",
      "connect-src 'self' https://cdn.jsdelivr.net",
      // Audio files that instructors list as lesson resources (played inline, only when pressed).
      "media-src 'self' https:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
      "frame-ancestors 'none'",
      "upgrade-insecure-requests",
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: csp,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
