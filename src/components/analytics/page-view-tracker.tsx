'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const PRIVATE = /^\/(admin|dashboard|checkout|scan-invite|validate-invite)(\/|$)/;

/**
 * Conta as páginas vistas para o painel de administração. Sem cookies e sem dados pessoais: envia só
 * o caminho e a página de origem; o servidor esconde os tokens e não guarda o IP.
 * Respeita "Do Not Track" e o Global Privacy Control.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname === last.current || PRIVATE.test(pathname)) return;
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.doNotTrack === '1' || nav.globalPrivacyControl) return;

    // A origem externa só interessa na primeira página da visita
    const referrer = last.current === null ? document.referrer || undefined : undefined;
    last.current = pathname;

    fetch(`${API_URL}/analytics/pageview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pathname, referrer }),
      credentials: 'omit',
      keepalive: true,
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
