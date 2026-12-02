'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, apiErrorMessage } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { safeNextPath } from '@/lib/safe-redirect';
import { AuthShell, FormError, TextField, submitButtonClass } from '@/components/auth-shell';

export default function LoginPage() {
  const router = useRouter();
  const { refetchUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      const { data } = await api.post('/auth/login', { email, password });

      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      await refetchUser();

      // Volta à página de onde veio (por exemplo a validação de um convite), senão vai para a área do papel
      const next = new URLSearchParams(window.location.search).get('next');
      const home = data.user?.role === 'ADMIN' ? '/admin' : '/dashboard';
      router.push(safeNextPath(next, home));
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível entrar. Verifique a ligação e tente novamente.'));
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
            Criar conta
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="nome@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
