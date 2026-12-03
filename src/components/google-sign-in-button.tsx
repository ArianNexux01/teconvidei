'use client';

import { useEffect, useRef, useState } from 'react';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

declare global {
  interface Window {
    google?: any;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error('Não foi possível carregar o Google.'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

/** O login com Google só aparece quando o Client ID está configurado. */
export const googleSignInEnabled = Boolean(CLIENT_ID);

/**
 * Botão oficial "Continuar com Google" (Google Identity Services).
 * Devolve o ID token em onCredential; o backend valida-o em /auth/google.
 */
export function GoogleSignInButton({
  onCredential,
  text = 'continue_with',
  disabled = false,
}: {
  onCredential: (credential: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
  disabled?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  // O Google guarda o callback da primeira inicialização: lemos sempre o mais recente
  callbackRef.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response: { credential?: string }) => {
            if (response.credential) callbackRef.current(response.credential);
          },
          ux_mode: 'popup',
          context: text === 'signup_with' ? 'signup' : 'signin',
        });
        const width = Math.min(containerRef.current.offsetWidth || 400, 400);
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text,
          locale: 'pt-PT',
          width,
        });
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!CLIENT_ID) {
    // Em desenvolvimento mostra onde o botão vai ficar e o que falta configurar; em produção não aparece
    if (process.env.NODE_ENV === 'production') return null;
    return (
      <div className="space-y-1">
        <button
          type="button"
          disabled
          className="flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-md border border-hairline bg-white text-sm font-medium text-ink opacity-60"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
            <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
            <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
          </svg>
          Continuar com Google
        </button>
        <p className="text-center text-xs text-ink-soft">
          Desativado: falta NEXT_PUBLIC_GOOGLE_CLIENT_ID no frontend/.env.local (só visível em desenvolvimento).
        </p>
      </div>
    );
  }

  if (failed) {
    return <p className="text-center text-xs text-ink-soft">O botão do Google não carregou. Verifique a ligação e recarregue a página.</p>;
  }

  return (
    <div
      ref={containerRef}
      className={`flex min-h-[44px] w-full justify-center ${disabled ? 'pointer-events-none opacity-60' : ''}`}
      aria-busy={disabled}
    />
  );
}

/** Separador "ou" entre o Google e o formulário. */
export function OrDivider() {
  if (!CLIENT_ID && process.env.NODE_ENV === 'production') return null;
  return (
    <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wider text-ink-soft" role="separator">
      <span className="h-px flex-1 bg-hairline" />
      ou
      <span className="h-px flex-1 bg-hairline" />
    </div>
  );
}
