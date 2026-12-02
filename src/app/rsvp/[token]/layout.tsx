import type { Metadata } from 'next';

// Página pessoal de cada convidado: não deve aparecer nos motores de pesquisa
export const metadata: Metadata = {
  title: 'Confirmar presença | Te Convidei',
  robots: { index: false, follow: false },
};

export default function RsvpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
