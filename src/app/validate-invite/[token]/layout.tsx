import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Validar convite | Te Convidei',
  robots: { index: false, follow: false },
};

export default function ValidateInviteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
