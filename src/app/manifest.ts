import type { MetadataRoute } from 'next';
import { BRAND_COLOR, PAPER_COLOR, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    lang: 'pt-AO',
    start_url: '/',
    display: 'standalone',
    background_color: PAPER_COLOR,
    theme_color: BRAND_COLOR,
    icons: [
      { src: '/icon', sizes: '64x64', type: 'image/png' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
  };
}
