import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Áreas privadas e páginas pessoais de cada convidado
      disallow: ['/admin', '/dashboard', '/checkout', '/rsvp/', '/validate-invite/', '/scan-invite'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
