'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ImageIcon, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { galleryApi, voiceBookApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { mediaUrl } from '@/lib/media';
import { TranscriptStatus, VoiceMessage, formatDuration } from '@/lib/voice-book';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent } from '@/components/ui/dialog';

const STATUS: Record<TranscriptStatus, { label: string; className: string }> = {
  PENDING: { label: 'A transcrever', className: 'bg-amber-50 text-amber-800' },
  DONE: { label: 'Transcrita', className: 'bg-emerald-50 text-emerald-800' },
  MANUAL: { label: 'Texto vosso', className: 'bg-blush text-brand' },
  FAILED: { label: 'Transcrição falhou', className: 'bg-rose-50 text-rose-800' },
  SKIPPED: { label: 'Sem transcrição', className: 'bg-paper text-ink-soft' },
};

/** Uma mensagem de voz: ouvir, corrigir o texto, escolher a foto e decidir se entra no livro. */
export function MessageCard({
  message,
  weddingId,
  transcriptionAvailable,
  onChanged,
}: {
  message: VoiceMessage;
  weddingId: string;
  transcriptionAvailable: boolean;
  onChanged: () => void;
}) {
  const [text, setText] = useState(message.transcript ?? '');
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [choosingPhoto, setChoosingPhoto] = useState(false);

  useEffect(() => setText(message.transcript ?? ''), [message.transcript]);

  const dirty = text.trim() !== (message.transcript ?? '').trim();
  const status = STATUS[message.transcriptStatus];

  const update = async (data: Parameters<typeof voiceBookApi.updateMessage>[1], done?: string) => {
    try {
      await voiceBookApi.updateMessage(message.id, data);
      if (done) toast.success(done);
      onChanged();
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível guardar.'));
    }
  };

  const saveText = async () => {
    setSaving(true);
    await update({ transcript: text }, 'Texto guardado.');
    setSaving(false);
  };

  const retranscribe = async () => {
    setBusy(true);
    try {
      await voiceBookApi.transcribe(message.id);
      onChanged();
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível transcrever.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    try {
      await voiceBookApi.deleteMessage(message.id);
      toast.success('Mensagem apagada.');
      onChanged();
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível apagar.'));
    }
  };

  const photo = message.bookPhoto;

  return (
    <li
      className={`rounded-[1.5rem] border bg-white p-4 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-5 ${
        message.includeInBook ? 'border-hairline/70' : 'border-dashed border-hairline opacity-75'
      }`}
    >
      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => setChoosingPhoto(true)}
          className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:h-24 sm:w-24"
          aria-label={photo ? 'Trocar a foto desta página' : 'Escolher uma foto para esta página'}
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl(photo.thumbnailUrl || photo.url)} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] text-ink-soft">
              <ImageIcon className="h-5 w-5" aria-hidden /> Foto
            </span>
          )}
          {photo && message.photoSuggested && (
            <span className="absolute inset-x-0 bottom-0 bg-ink/60 py-0.5 text-center text-[10px] text-white">sugerida</span>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="truncate font-medium">{message.authorName}</h3>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${status.className}`}>{status.label}</span>
          </div>
          <p className="text-xs text-ink-soft">
            {[message.table?.name, formatDuration(message.durationSec), new Date(message.createdAt).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <audio controls preload="none" className="mt-2 h-10 w-full">
            <source src={mediaUrl(message.audioUrl)} type={message.mimeType} />
          </audio>
        </div>
      </div>

      <label htmlFor={`t-${message.id}`} className="mt-4 block text-sm font-medium">
        Texto no livro
      </label>
      <textarea
        id={`t-${message.id}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={3000}
        rows={3}
        placeholder={message.transcriptStatus === 'PENDING' ? 'A transcrição automática está a ser feita...' : 'Escreva o que a pessoa disse, ou deixe em branco.'}
        className="mt-1 w-full rounded-xl border border-hairline/80 px-3 py-2 text-base focus:border-brand/40 focus:outline-none focus:ring-4 focus:ring-blush sm:text-sm"
      />
      {message.transcriptStatus === 'FAILED' && message.transcriptError && <p className="mt-1 text-xs text-rose-700">{message.transcriptError}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {dirty && (
          <Button size="sm" onClick={saveText} disabled={saving}>
            {saving ? 'A guardar...' : 'Guardar texto'}
          </Button>
        )}
        {transcriptionAvailable && (message.transcriptStatus === 'FAILED' || message.transcriptStatus === 'SKIPPED') && (
          <Button size="sm" variant="outline" onClick={retranscribe} disabled={busy}>
            {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-1.5 h-4 w-4" />}
            Transcrever
          </Button>
        )}
        <label className="ml-auto flex min-h-[2.5rem] items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={message.includeInBook}
            onChange={(e) => update({ includeInBook: e.target.checked })}
            className="h-5 w-5 accent-[#A83A5A] sm:h-4 sm:w-4"
          />
          Entra no livro
        </label>
        <button
          onClick={() => setConfirmDelete(true)}
          aria-label={`Apagar a mensagem de ${message.authorName}`}
          className="rounded p-2 text-ink-soft hover:bg-blush-soft hover:text-rose-700"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <PhotoPicker
        open={choosingPhoto}
        onOpenChange={setChoosingPhoto}
        weddingId={weddingId}
        currentId={photo?.id ?? null}
        hasChoice={!!message.photoId}
        onChoose={(photoId) => update({ photoId }, photoId ? 'Foto escolhida.' : 'Voltou à foto sugerida.')}
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Apagar esta mensagem?"
        description={`A gravação de ${message.authorName} é apagada de vez.`}
        confirmLabel="Apagar"
        onConfirm={remove}
      />
    </li>
  );
}

interface GalleryPhoto {
  id: string;
  url: string;
  thumbnailUrl: string | null;
  uploadedBy: string | null;
}

function PhotoPicker({
  open,
  onOpenChange,
  weddingId,
  currentId,
  hasChoice,
  onChoose,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weddingId: string;
  currentId: string | null;
  hasChoice: boolean;
  onChoose: (photoId: string | null) => void;
}) {
  const { data: photos = [], isLoading } = useQuery<GalleryPhoto[]>({
    queryKey: ['photos', weddingId, 'APPROVED'],
    queryFn: async () => (await galleryApi.getAll(weddingId, 'APPROVED')).data,
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Foto desta página" description="Fotos aprovadas da galeria do evento." className="sm:max-w-2xl">
        {isLoading ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-ink-soft" aria-label="A carregar" />
        ) : photos.length === 0 ? (
          <p className="text-sm text-ink-soft">Ainda não há fotos aprovadas na galeria. A página sai sem foto.</p>
        ) : (
          <ul className="grid max-h-[55vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
            {photos.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => {
                    onChoose(p.id);
                    onOpenChange(false);
                  }}
                  className={`relative block aspect-square w-full overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    p.id === currentId ? 'ring-4 ring-brand' : ''
                  }`}
                  aria-label={`Usar a foto${p.uploadedBy ? ` de ${p.uploadedBy}` : ''}`}
                  aria-pressed={p.id === currentId}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(p.thumbnailUrl || p.url)} alt="" className="h-full w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {hasChoice && (
          <button
            onClick={() => {
              onChoose(null);
              onOpenChange(false);
            }}
            className="mt-4 text-sm font-medium text-brand hover:underline"
          >
            Voltar à foto sugerida
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
