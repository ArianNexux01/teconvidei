'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, apiErrorMessage } from '@/lib/api';
import { mediaUrl } from '@/lib/media';

interface Message {
  authorName: string;
  audioUrl: string;
  mimeType: string;
  durationSec: number | null;
  createdAt: string;
  coupleName1: string;
  coupleName2: string;
}

/** Página aberta pelo QR de cada página do livro de vozes: ouvir a voz original. */
export default function ListenPage() {
  const { token } = useParams<{ token: string }>();
  const [message, setMessage] = useState<Message | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Message>(`/public/voice/messages/${token}`)
      .then(({ data }) => setMessage(data))
      .catch((e) =>
        setError(e?.response?.status === 404 ? 'Esta mensagem já não está disponível.' : apiErrorMessage(e, 'Não foi possível abrir a mensagem.')),
      );
  }, [token]);

  return (
    <main className="flex min-h-screen items-center bg-paper px-4 py-10 text-ink">
      <div className="mx-auto w-full max-w-md text-center">
        {error ? (
          <p role="alert" className="border border-hairline bg-white p-6 text-ink-soft">
            {error}
          </p>
        ) : !message ? (
          <p className="text-ink-soft" role="status">
            A carregar...
          </p>
        ) : (
          <>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-ink-soft">
              Livro de vozes · {message.coupleName1} &amp; {message.coupleName2}
            </p>
            <h1 className="mt-5 font-display text-4xl leading-tight">{message.authorName}</h1>
            <p className="mt-2 text-sm text-ink-soft">
              {new Date(message.createdAt).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <audio controls autoPlay preload="auto" className="mt-8 w-full">
              <source src={mediaUrl(message.audioUrl)} type={message.mimeType} />
              O seu browser não consegue tocar esta gravação.
            </audio>
            <p className="mt-10 text-xs text-ink-soft">Te Convidei</p>
          </>
        )}
      </div>
    </main>
  );
}
