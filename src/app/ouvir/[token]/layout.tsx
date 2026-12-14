import type { Metadata } from 'next';

// Aberta pelo QR impresso no livro de vozes
export const metadata: Metadata = {
  title: 'Mensagem de voz | Te Convidei',
  robots: { index: false, follow: false },
};

export default function ListenLayout({ children }: { children: React.ReactNode }) {
  return children;
}
