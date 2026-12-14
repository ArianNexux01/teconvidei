import type { Metadata } from 'next';

// Página aberta pelo QR de uma mesa: não deve aparecer nos motores de pesquisa
export const metadata: Metadata = {
  title: 'Deixe uma mensagem de voz | Te Convidei',
  robots: { index: false, follow: false },
};

export default function VoiceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
