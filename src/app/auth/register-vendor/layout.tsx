import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Registo de fornecedor',
  description: 'Presta serviços para eventos? Registe o seu negócio no Te Convidei e chegue a quem está a organizar o casamento.',
  alternates: { canonical: '/auth/register-vendor' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
