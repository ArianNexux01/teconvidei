/** Guarda a sessão devolvida por /auth/register, /auth/login ou /auth/google. */
export function storeSession(data: { accessToken: string; refreshToken: string; user?: unknown }) {
  localStorage.setItem('accessToken', data.accessToken);
  localStorage.setItem('refreshToken', data.refreshToken);
  if (data.user) {
    localStorage.setItem('user', JSON.stringify(data.user));
  }
}

/** Nome a mostrar para a conta: nome, email ou telefone, por esta ordem. */
export function accountLabel(user: { name?: string | null; email?: string | null; phone?: string | null }) {
  return user.name || user.email || user.phone || 'Conta';
}
