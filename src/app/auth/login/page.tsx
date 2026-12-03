'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, apiErrorMessage } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { safeNextPath } from '@/lib/safe-redirect';
import { storeSession } from '@/lib/auth-session';
import { AuthShell, FormError, TextField, submitButtonClass } from '@/components/auth-shell';
import { GoogleSignInButton, OrDivider } from '@/components/google-sign-in-button';

export default function LoginPage() {
  const router = useRouter();
  const { refetchUser } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Volta à página de onde veio (por exemplo a validação de um convite), senão vai para a área do papel. */
  const enter = async (data: any) => {
    storeSession(data);
    await refetchUser();
    const next = new URLSearchParams(window.location.search).get('next');
    const home = data.user?.role === 'ADMIN' ? '/admin' : '/dashboard';
    router.push(safeNextPath(next, home));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      const { data } = await api.post('/auth/login', { identifier: identifier.trim(), password });
      await enter(data);
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível entrar. Verifique a ligação e tente novamente.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (credential: string) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/auth/google', { credential });
      await enter(data);
    } catch (e: any) {
      // Sem conta: primeiro configura-se o evento, a conta cria-se no fim
      if (e?.response?.data?.code === 'GOOGLE_ACCOUNT_NOT_FOUND') {
        router.push('/auth/register?from=google');
        return;
      }
      setError(apiErrorMessage(e, 'Não foi possível entrar com Google. Tente novamente.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Entrar"
      subtitle="Aceda à sua conta para continuar a organizar o evento."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link href="/auth/register" className="font-medium text-brand underline underline-offset-4">
            Criar o meu evento
          </Link>
        </>
      }
    >
      <GoogleSignInButton text="signin_with" onCredential={handleGoogle} disabled={loading} />
      <OrDivider />

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <TextField
          id="identifier"
          label="Email ou telefone"
          type="text"
          autoComplete="username"
          inputMode="email"
          placeholder="nome@exemplo.com ou 923 456 789"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          required
        />
        <TextField
          id="password"
          label="Palavra-passe"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <FormError message={error} />

        <button type="submit" className={submitButtonClass} disabled={loading}>
          {loading ? 'A entrar...' : 'Entrar'}
        </button>
      </form>
    </AuthShell>
  );
}
