'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const MAX_BYTES = 12 * 1024 * 1024;
const BATCH = 10;
const ACCEPT = 'image/jpeg,image/png,image/webp';
const CODE_KEY = 'teconvidei:invite-code';

interface Picked {
  file: File;
  preview: string;
}

function readSavedCode(slug: string): string {
  try {
    return localStorage.getItem(`${CODE_KEY}:${slug}`) || '';
  } catch {
    return '';
  }
}

function saveCode(slug: string, code: string) {
  try {
    localStorage.setItem(`${CODE_KEY}:${slug}`, code);
  } catch {
    /* sem armazenamento (modo privado): continua a funcionar */
  }
}

async function errorText(response: Response): Promise<string> {
  const data = await response.json().catch(() => ({}));
  const message = Array.isArray(data?.message) ? data.message.join('. ') : data?.message;
  if (response.status === 403) return message || 'Código de convite inválido.';
  if (response.status === 429) return 'Demasiados envios seguidos. Aguarde um minuto e tente de novo.';
  return message || 'Não foi possível enviar as fotos.';
}

export function PhotoUploader({
  slug,
  moderated,
  onUploaded,
}: {
  slug: string;
  moderated: boolean;
  onUploaded: () => void;
}) {
  const [code, setCode] = useState('');
  const [caption, setCaption] = useState('');
  const [picked, setPicked] = useState<Picked[]>([]);
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const previews = useRef<string[]>([]);

  useEffect(() => {
    setCode(readSavedCode(slug));
    return () => previews.current.forEach((url) => URL.revokeObjectURL(url));
  }, [slug]);

  const choose = (files: FileList | null) => {
    if (!files) return;
    setError('');
    setDone('');
    const next: Picked[] = [];
    const skipped: string[] = [];
    for (const file of Array.from(files)) {
      if (!ACCEPT.split(',').includes(file.type)) skipped.push(`${file.name} (formato não suportado)`);
      else if (file.size > MAX_BYTES) skipped.push(`${file.name} (mais de 12 MB)`);
      else {
        const preview = URL.createObjectURL(file);
        previews.current.push(preview);
        next.push({ file, preview });
      }
    }
    if (skipped.length) setError(`Não foram adicionadas: ${skipped.join(', ')}.`);
    setPicked((current) => [...current, ...next]);
    if (input.current) input.current.value = '';
  };

  const remove = (index: number) => setPicked((current) => current.filter((_, i) => i !== index));

  const send = async () => {
    if (!code.trim()) return setError('Indique o código do seu convite.');
    if (!picked.length) return setError('Escolha pelo menos uma foto.');

    setSending(true);
    setError('');
    setDone('');
    setProgress(0);

    try {
      let sent = 0;
      for (let i = 0; i < picked.length; i += BATCH) {
        const batch = picked.slice(i, i + BATCH);
        const form = new FormData();
        form.append('code', code.trim());
        if (caption.trim()) form.append('caption', caption.trim());
        batch.forEach((item) => form.append('photos', item.file));

        const response = await fetch(`${API_URL}/public/events/${encodeURIComponent(slug)}/photos`, {
          method: 'POST',
          body: form,
        });
        if (!response.ok) {
          // As fotos dos lotes anteriores já foram guardadas: mantém só as que faltam
          setPicked((current) => current.slice(sent));
          throw new Error(await errorText(response));
        }
        sent += batch.length;
        setProgress(Math.round((sent / picked.length) * 100));
      }

      saveCode(slug, code.trim());
      setPicked([]);
      setCaption('');
      setDone(
        moderated
          ? 'Fotos enviadas. Vão aparecer na galeria depois de aprovadas pelos noivos.'
          : 'Fotos enviadas. Já estão na galeria.',
      );
      onUploaded();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Não foi possível enviar as fotos. Verifique a ligação.');
    } finally {
      setSending(false);
    }
  };

  const field =
    'w-full min-w-0 rounded-xl border border-ev-ink/20 bg-ev-card px-3 py-2.5 text-base text-ev-ink sm:py-2 sm:text-sm placeholder:text-ev-ink/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ev-accent';

  return (
    <div className="rounded-2xl border border-ev-ink/15 bg-ev-card p-5 sm:p-6">
      <h3 className="font-ev-display text-xl text-ev-ink">Partilhe as suas fotos</h3>
      <p className="mt-1 text-sm text-ev-ink/70">
        Use o código que veio no seu convite (por exemplo K7M-29X). Aceitamos fotos JPEG, PNG ou WebP até 12 MB.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-ev-ink">Código do convite</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="K7M-29X"
            autoComplete="off"
            autoCapitalize="characters"
            className={`${field} font-mono tracking-widest`}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-ev-ink">Legenda (opcional)</span>
          <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} className={field} />
        </label>
      </div>

      <input ref={input} type="file" accept={ACCEPT} multiple className="sr-only" id="event-photos" onChange={(e) => choose(e.target.files)} />
      <label
        htmlFor="event-photos"
        className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-ev-accent/50 bg-ev-ink/[0.04] px-4 py-6 text-sm font-medium text-ev-accent hover:bg-ev-ink/5 focus-within:ring-2 focus-within:ring-ev-accent"
      >
        <Camera className="h-5 w-5" aria-hidden />
        Escolher fotos
      </label>

      {picked.length > 0 && (
        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {picked.map((item, index) => (
            <li key={item.preview} className="relative aspect-square overflow-hidden rounded-lg bg-ev-ink/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.preview} alt="" className="h-full w-full object-cover" />
              {!sending && (
                <button
                  type="button"
                  onClick={() => remove(index)}
                  aria-label={`Remover ${item.file.name}`}
                  className="absolute right-1 top-1 rounded-full bg-ev-ink/70 p-1.5 text-white hover:bg-ev-ink sm:p-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {sending && (
        <div className="mt-4" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-2 overflow-hidden rounded-full bg-ev-ink/5">
            <div className="h-full bg-ev-accent transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <div aria-live="polite" className="mt-3 text-sm">
        {error && <p className="break-words text-red-700">{error}</p>}
        {done && <p className="text-sage">{done}</p>}
      </div>

      <button
        type="button"
        onClick={send}
        disabled={sending || picked.length === 0}
        className="mt-4 w-full rounded-full bg-ev-accent px-5 py-3 text-sm font-medium text-ev-on-accent disabled:opacity-50 sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ev-accent focus-visible:ring-offset-2 ring-offset-ev-bg"
      >
        {sending ? 'A enviar...' : `Enviar ${picked.length || ''} ${picked.length === 1 ? 'foto' : 'fotos'}`.replace('  ', ' ')}
      </button>
    </div>
  );
}
