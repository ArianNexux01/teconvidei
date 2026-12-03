import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Criar conta grátis',
  description: 'Crie a sua conta grátis e comece a enviar convites com QR Code e a receber confirmações de presença online.',
  alternates: { canonical: '/auth/register' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
