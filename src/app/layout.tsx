import type { Metadata, Viewport } from 'next';
// Tipos de letra servidos por nós (pacotes @fontsource): o build não depende do Google
// e os visitantes não fazem pedidos a terceiros. As variáveis CSS estão em globals.css.
import '@fontsource-variable/inter';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/fraunces/wght.css';
import '@fontsource-variable/fraunces/wght-italic.css';
import './globals.css';
import { Providers } from '@/components/providers';
import { PageViewTracker } from '@/components/analytics/page-view-tracker';
import { BASE_OPEN_GRAPH, BRAND_COLOR, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

/** Código da Google Search Console (método "Etiqueta HTML"), definido como variável no GitHub. */
const GOOGLE_SITE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Te Convidei (Convideite) | Convites digitais e confirmação de presença em Angola',
    template: '%s | Te Convidei',
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'Te Convidei',
    'Convideite',
    'convideite.com',
    'convites digitais',
    'convite de casamento',
    'convites com QR Code',
    'confirmação de presença',
    'RSVP',
    'lista de convidados',
    'organização de casamentos',
    'convites impressos',
    'Angola',
    'Luanda',
  ],
  openGraph: {
    ...BASE_OPEN_GRAPH,
    title: 'Te Convidei | Convites e confirmações para o seu evento',
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Te Convidei | Convites e confirmações para o seu evento',
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true, 'max-image-preview': 'large' },
  ...(GOOGLE_SITE_VERIFICATION ? { verification: { google: GOOGLE_SITE_VERIFICATION } } : {}),
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: BRAND_COLOR,
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-AO" suppressHydrationWarning>
      <body className="font-sans">
        <Providers>{children}</Providers>
        <PageViewTracker />
      </body>
    </html>
  );
}
