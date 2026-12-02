'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, apiErrorMessage } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { AuthShell, FormError, TextField, submitButtonClass } from '@/components/auth-shell';

export default function RegisterPage() {
  const router = useRouter();
  const { refetchUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    if (password.length < 6) {
      setError('A palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data } = await api.post('/auth/register', { email, password, role: 'COUPLE_ADMIN' });
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      await refetchUser();
      router.push('/dashboard');
    } catch (e: any) {
      setError(
        e?.response?.status === 409
          ? 'Já existe uma conta com este email. Tente entrar.'
          : apiErrorMessage(e, 'Não foi possível criar a conta. Tente novamente.'),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Comece grátis, com até 50 convidados. Não é preciso cartão."
      footer={
        <>
          Já tem conta?{' '}
          <Link href="/auth/login" className="font-medium text-brand underline underline-offset-4">
            Entrar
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
          autoComplete="new-password"
          hint="Pelo menos 6 caracteres."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
        />

        <FormError message={error} />

        <button type="submit" className={submitButtonClass} disabled={loading}>
          {loading ? 'A criar a conta...' : 'Criar conta'}
        </button>
      </form>

      <p className="mt-6 border-t border-hairline pt-4 text-center text-sm text-ink-soft">
        Presta serviços para eventos?{' '}
        <Link href="/auth/register-vendor" className="font-medium text-brand underline underline-offset-4">
          Registe a sua empresa
        </Link>
      </p>
    </AuthShell>
  );
}
