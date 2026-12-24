import type { NextConfig } from "next";

// The LMS API (ROTAGI Learning). The academy pages under /academy call /lms-api/*, which is passed
// through to it here, so the browser only ever talks to this site and the LMS sign-in cookie stays first-party.
const lmsApi = (process.env.LMS_API_URL || "http://127.0.0.1:4100").replace(/\/+$/, "");
// The cohort portal API (ROTAGI Cohorts): the pages under /cohort call /cohort-api/*, passed through the same way.
const cohortApi = (process.env.COHORT_API_URL || "http://127.0.0.1:4200").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_API_BASE_URL:
      process.env.NEXT_PUBLIC_API_BASE_URL || process.env.APP_BASE_URL || "",
  },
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
    // The inquiry form now lives at the bottom of /partner; keep old links
    // and bookmarks working.
    return [
      { source: "/partner/inquiry", destination: "/partner#partner-form", permanent: true },
      // The program overview pages were replaced by the Program menu. Keep any
      // shared links working.
      { source: "/our-programs", destination: "/programs", permanent: false },
      { source: "/our-programs/community-bridge-project", destination: "/our-programs/ai-digital-bridge", permanent: false },
      { source: "/our-programs/she-tech-skills", destination: "/cohort", permanent: false },
      { source: "/our-programs/datacamp-scholarship", destination: "/programs", permanent: false },
      { source: "/our-programs/rotagi-lms", destination: "/academy", permanent: false },
      // The academy's sign-in and sign-up pages are rotagif.com's own /login and /signup.
      { source: "/academy/login", destination: "/login", permanent: false },
      { source: "/academy/register", destination: "/signup", permanent: false },
      // The academy was briefly at /learn.
      { source: "/learn", destination: "/academy", permanent: false },
      { source: "/learn/:path*", destination: "/academy/:path*", permanent: false },
      // The old shared-PIN cohort portal was replaced by the cohort portal at /cohort.
      { source: "/cohort/portal", destination: "/cohort/login", permanent: false },
      { source: "/cohort/portal/:path*", destination: "/cohort/login", permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: "/lms-api/:path*", destination: `${lmsApi}/api/:path*` },
      { source: "/cohort-api/:path*", destination: `${cohortApi}/api/:path*` },
    ];
  },
  async headers() {
    // Restoring unsafe-eval globally for debugging development issues.
    // The user's Turbopack runtime is being blocked.
    const isDev = process.env.NODE_ENV !== "production";
    
    // We are temporarily always including 'unsafe-eval' to resolve the immediate block.
    const csp = [
      "default-src 'self'",
      // Google AdSense (blog/event pages) — domains from Google's AdSense CSP guide.
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.youtube.com https://js.paystack.co https://www.google.com https://www.gstatic.com https://cdn.jsdelivr.net https://pagead2.googlesyndication.com https://partner.googleadservices.com https://tpc.googlesyndication.com https://www.googletagservices.com https://adservice.google.com https://*.adtrafficquality.google",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
      "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
      "img-src 'self' blob: data: https://i.ytimg.com https://paystack.com https://flagcdn.com https://i.pravatar.cc https://example.com https://rotagif-backend-codebase-1.onrender.com https://rot-backend-c3a8.onrender.com https://placehold.co https://res.cloudinary.com https://cdn.jsdelivr.net https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://googleads.g.doubleclick.net https://www.google.com https://*.adtrafficquality.google https://*.tile.openstreetmap.org",
      // The cohort map's tiles come from OpenStreetMap (img-src above). In development the main API can run on this machine.
      `connect-src 'self'${isDev ? " http://localhost:4000" : ""} https://rotagif-backend-codebase-1.onrender.com https://rot-backend-c3a8.onrender.com https://checkout.paystack.com https://v6.exchangerate-api.com https://open.er-api.com https://www.google.com https://cdn.jsdelivr.net https://pagead2.googlesyndication.com https://adservice.google.com https://googleads.g.doubleclick.net https://*.adtrafficquality.google`,
      // Audio files that instructors list as lesson resources (played inline, only when pressed).
      "media-src 'self' https:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://www.google.com https://recaptcha.google.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://*.adtrafficquality.google",
      "frame-ancestors 'none'",
      "block-all-mixed-content",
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
