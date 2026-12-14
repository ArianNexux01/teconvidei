'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Copy, Eye, Loader2, Mic, Printer, QrCode } from 'lucide-react';
import { voiceBookApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { useMyWedding } from '@/hooks/use-event-data';
import { VoiceBookOverview, downloadBlob } from '@/lib/voice-book';
import { Button } from '@/components/ui/button';
import { MessageCard } from '@/components/voice-book/message-card';
import { BookOrder } from '@/components/voice-book/book-order';

/** Mensagens de voz dos convidados, deixadas pelo QR da mesa, e o livro impresso. */
export default function VoiceBookPage() {
  const queryClient = useQueryClient();
  const { data: wedding, isLoading: loadingWedding } = useMyWedding();
  const weddingId: string | undefined = wedding?.id;

  const { data, isLoading } = useQuery<VoiceBookOverview>({
    queryKey: ['voice-book', weddingId],
    queryFn: async () => (await voiceBookApi.overview(weddingId!)).data,
    enabled: !!weddingId,
    // Enquanto houver transcrições em curso, atualiza sozinho
    refetchInterval: (query) => (query.state.data?.messages.some((m) => m.transcriptStatus === 'PENDING') ? 5000 : false),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['voice-book'] });

  const [downloading, setDownloading] = useState<'cards' | 'preview' | null>(null);
  const [toggling, setToggling] = useState(false);

  const download = async (kind: 'cards' | 'preview') => {
    if (!weddingId) return;
    setDownloading(kind);
    try {
      const { data: blob } = kind === 'cards' ? await voiceBookApi.qrCardsPdf(weddingId) : await voiceBookApi.previewPdf(weddingId);
      downloadBlob(blob, kind === 'cards' ? 'cartoes-livro-de-vozes.pdf' : 'livro-de-vozes-previsualizacao.pdf');
    } catch (e: any) {
      // A resposta de erro também vem como Blob: lê a mensagem
      let message = 'Não foi possível gerar o PDF.';
      try {
        const text = await (e?.response?.data as Blob)?.text?.();
        message = JSON.parse(text)?.message || message;
      } catch {
        /* mensagem por omissão */
      }
      toast.error(message);
    } finally {
      setDownloading(null);
    }
  };

  const toggleOpen = async () => {
    if (!weddingId || !data) return;
    setToggling(true);
    try {
      await voiceBookApi.setOpen(weddingId, !data.open);
      refresh();
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível alterar.'));
    } finally {
      setToggling(false);
    }
  };

  if (loadingWedding || (weddingId && isLoading)) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-ink-soft" aria-label="A carregar" />
      </div>
    );
  }
  if (!wedding || !data) {
    return <p className="rounded-[1.5rem] border border-hairline/70 bg-white p-10 text-center text-ink-soft">Configure primeiro o seu evento.</p>;
  }

  const inBook = data.messages.filter((m) => m.includeInBook).length;
  const transcribed = data.messages.filter((m) => m.transcript?.trim()).length;

  return (
    <div className="space-y-6 pb-24">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl leading-tight sm:text-4xl">Livro de vozes</h1>
          <p className="mt-1 max-w-2xl text-ink-soft">
            Cada mesa tem um código QR. Os convidados apontam o telemóvel, gravam uma mensagem para vocês e não instalam nada. Depois, as
            mensagens viram um livro com a foto, o texto e um código para ouvir a voz.
          </p>
        </div>
        <div className="flex flex-col gap-2 min-[420px]:flex-row">
          <Button variant="outline" onClick={() => download('cards')} disabled={downloading !== null || data.tables.length === 0}>
            {downloading === 'cards' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <QrCode className="mr-2 h-4 w-4" />}
            Cartões para as mesas
          </Button>
          <Button variant="outline" onClick={() => download('preview')} disabled={downloading !== null || inBook === 0}>
            {downloading === 'preview' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}
            Pré-visualizar livro
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Mensagens" value={data.messages.length} />
        <Stat label="No livro" value={inBook} />
        <Stat label="Com texto" value={transcribed} />
        <div className="col-span-2 flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-white px-4 py-3 sm:col-span-1">
          <div>
            <p className="text-xs font-medium text-ink-soft">Gravação</p>
            <p className={`mt-1 font-medium ${data.open ? 'text-sage' : 'text-ink-soft'}`}>{data.open ? 'Aberta' : 'Fechada'}</p>
          </div>
          <Button size="sm" variant="outline" onClick={toggleOpen} disabled={toggling}>
            {data.open ? 'Fechar' : 'Abrir'}
          </Button>
        </div>
      </div>

      {!data.transcriptionAvailable && (
        <p className="rounded-2xl border border-hairline bg-paper px-4 py-3 text-sm text-ink-soft">
          A transcrição automática não está ativa nesta plataforma. Pode ouvir cada mensagem e escrever o texto que vai para o livro.
        </p>
      )}

      {data.tables.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-hairline bg-white px-6 py-12 text-center">
          <QrCode className="mx-auto h-8 w-8 text-brand" aria-hidden />
          <h2 className="mt-3 font-display text-2xl">Primeiro, as mesas</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">Cada mesa recebe o seu código. Crie as mesas do salão e volte aqui.</p>
          <Link href="/dashboard/seating" className="mt-4 inline-block font-medium text-brand underline underline-offset-4">
            Ir para as mesas
          </Link>
        </div>
      ) : (
        <details className="rounded-[1.5rem] border border-hairline/70 bg-white p-4 sm:p-5">
          <summary className="cursor-pointer font-medium">Endereços de gravação por mesa ({data.tables.length})</summary>
          <p className="mt-2 text-sm text-ink-soft">
            Os cartões em PDF já têm estes códigos. Também pode enviar o endereço por mensagem a quem não estiver à mesa.
          </p>
          <ul className="mt-3 divide-y divide-hairline/70">
            {data.tables.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  {t.name} <span className="text-ink-soft">· {t.messages} {t.messages === 1 ? 'mensagem' : 'mensagens'}</span>
                </span>
                <button
                  onClick={() => navigator.clipboard?.writeText(t.recordUrl).then(() => toast.success('Endereço copiado.'))}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden /> Copiar endereço
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <section aria-labelledby="messages-title">
        <h2 id="messages-title" className="flex items-center gap-2 font-display text-2xl">
          <Mic className="h-5 w-5 text-brand" aria-hidden /> Mensagens
        </h2>
        {data.messages.length === 0 ? (
          <p className="mt-3 rounded-[1.5rem] border border-dashed border-hairline bg-white px-6 py-10 text-center text-sm text-ink-soft">
            Ainda não há mensagens. Imprima os cartões e ponha um em cada mesa no dia da festa.
          </p>
        ) : (
          <ul className="mt-3 grid gap-4 xl:grid-cols-2">
            {data.messages.map((m) => (
              <MessageCard key={m.id} message={m} weddingId={wedding.id} transcriptionAvailable={data.transcriptionAvailable} onChanged={refresh} />
            ))}
          </ul>
        )}
      </section>

      {data.messages.length > 0 && <BookOrder weddingId={wedding.id} pages={inBook} />}

      <p className="flex items-center gap-2 text-xs text-ink-soft">
        <Printer className="h-4 w-4" aria-hidden /> A pré-visualização tem marca de água. O livro impresso sai sem ela.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-hairline bg-white px-4 py-3 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">
      <p className="text-xs font-medium text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-3xl leading-none">{value}</p>
    </div>
  );
}
