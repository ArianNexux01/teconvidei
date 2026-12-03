import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Entrar',
  description: 'Entre na sua conta Te Convidei para gerir convidados, convites e a entrada do seu evento.',
  alternates: { canonical: '/auth/login' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
