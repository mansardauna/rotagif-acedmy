import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/', '/_next/', '/sheempower/summit-preview/'],
    },
    sitemap: 'https://www.rotagif.com/sitemap.xml',
  };
}
