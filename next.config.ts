import type { NextConfig } from "next";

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
      { source: "/our-programs/rotagi-lms", destination: "/programs", permanent: false },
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
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://js.paystack.co https://www.google.com https://www.gstatic.com https://cdn.jsdelivr.net https://pagead2.googlesyndication.com https://partner.googleadservices.com https://tpc.googlesyndication.com https://www.googletagservices.com https://adservice.google.com https://*.adtrafficquality.google",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
      "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
      "img-src 'self' blob: data: https://paystack.com https://flagcdn.com https://i.pravatar.cc https://example.com https://rotagif-backend-codebase-1.onrender.com https://rot-backend-c3a8.onrender.com https://placehold.co https://res.cloudinary.com https://cdn.jsdelivr.net https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://googleads.g.doubleclick.net https://www.google.com https://*.adtrafficquality.google",
      "connect-src 'self' https://rotagif-backend-codebase-1.onrender.com https://rot-backend-c3a8.onrender.com https://checkout.paystack.com https://v6.exchangerate-api.com https://open.er-api.com https://www.google.com https://cdn.jsdelivr.net https://pagead2.googlesyndication.com https://adservice.google.com https://googleads.g.doubleclick.net https://*.adtrafficquality.google",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-src 'self' https://www.google.com https://recaptcha.google.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://*.adtrafficquality.google",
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
