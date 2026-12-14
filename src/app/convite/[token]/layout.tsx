import type { Metadata } from 'next';

// Convite pessoal de cada convidado: não deve aparecer nos motores de pesquisa
export const metadata: Metadata = {
  title: 'O seu convite | Te Convidei',
  robots: { index: false, follow: false },
};

export default function InviteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
