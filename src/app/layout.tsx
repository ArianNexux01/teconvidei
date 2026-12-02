import type { Metadata } from 'next';
// Tipos de letra servidos por nós (pacotes @fontsource): o build não depende do Google
// e os visitantes não fazem pedidos a terceiros. As variáveis CSS estão em globals.css.
import '@fontsource-variable/inter';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/fraunces/wght.css';
import '@fontsource-variable/fraunces/wght-italic.css';
import './globals.css';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: 'Te Convidei | Convites, confirmações e entrada para o seu evento',
  description:
    'Envie convites com QR Code, receba as confirmações dos convidados online, organize as mesas e valide a entrada no telemóvel. Comece grátis.',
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
      </body>
    </html>
  );
}
