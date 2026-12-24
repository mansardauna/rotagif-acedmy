import type { MetadataRoute } from "next";

// This copy of the site is a demo running on sample data: keep it out of search results.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
