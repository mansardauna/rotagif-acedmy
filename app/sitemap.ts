import { MetadataRoute } from 'next';

// Must match the host Google Search Console tracks. rotagif.com redirects to
// www, so www is the canonical host; URLs on any other domain are ignored.
const baseUrl = 'https://www.rotagif.com';

// Public, indexable pages only — no admin, login, learner dashboards or
// payment result pages.
const routes = [
  '',
  '/about',
  '/programs',
  '/programs/she-ignite',
  '/programs/she-blossom',
  '/programs/she-blaze',
  '/programs/she-ascend',
  '/cohort',
  '/sheempower',
  '/events',
  '/events/she-empower',
  '/blog',
  '/team',
  '/partner',
  '/mentors',
  '/volunteer',
  '/faq',
  '/contact',
  '/donate',
  '/privacy',
  '/terms',
  '/child-protection',
  '/code-of-conduct',
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: route === '' ? 1 : 0.8,
  }));
}
