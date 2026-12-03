import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Validar entrada',
  description: 'Validação dos convites à entrada do evento, para a equipa de protocolo.',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
