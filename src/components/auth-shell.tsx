import Link from 'next/link';
import Image from 'next/image';
import type { ReactNode } from 'react';

/** Moldura das páginas de autenticação: papel quente, logótipo e um cartão simples. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  wide = false,
  aside,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Cartão mais largo, para o assistente de criação do evento. */
  wide?: boolean;
  /** Conteúdo por cima do título (por exemplo, os passos do assistente). */
  aside?: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 text-ink">
      <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
        <div className="mb-8 text-center">
          <Link href="/" className="inline-block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-paper" aria-label="Te Convidei, página inicial">
            <Image src="/images/logo.png" alt="Te Convidei" width={200} height={52} priority />
          </Link>
        </div>

        <div className="border border-hairline bg-white p-6 sm:p-8">
          {aside}
          <h1 className="font-display text-3xl leading-tight tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-ink-soft">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>

        {footer && <p className="mt-6 text-center text-sm text-ink-soft">{footer}</p>}
      </div>
    </main>
  );
}

const fieldClass =
  'mt-1 h-11 w-full rounded-md border border-hairline bg-white px-3 text-sm text-ink placeholder:text-ink-soft/60 focus:outline-none focus:ring-2 focus:ring-brand';

export function TextField({
  id,
  label,
  hint,
  ...props
}: { id: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input id={id} className={fieldClass} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {message}
    </p>
  );
}

export const submitButtonClass =
  'inline-flex h-11 w-full items-center justify-center rounded-md bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';
