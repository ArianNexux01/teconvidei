'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Check, Mic, RotateCcw, Send, Square, Upload } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { formatDuration } from '@/lib/voice-book';

interface TableInfo {
  coupleName1: string;
  coupleName2: string;
  tableName: string;
  open: boolean;
  maxSeconds: number;
}

type Phase = 'idle' | 'recording' | 'review' | 'sending' | 'sent';

const NAME_KEY = 'teconvidei:voice-name';

/** Formatos por ordem de preferência; o Safari só grava MP4. */
function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((type) => MediaRecorder.isTypeSupported(type));
}

const field =
  'mt-1 w-full rounded-md border border-hairline bg-white px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-brand sm:text-sm';

export default function VoiceRecordPage() {
  const { token } = useParams<{ token: string }>();
  const [info, setInfo] = useState<TableInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [audio, setAudio] = useState<{ blob: Blob; url: string; seconds: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canRecord, setCanRecord] = useState(true);

  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(0);
  const stream = useRef<MediaStream | null>(null);

  useEffect(() => {
    setCanRecord(typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia);
    try {
      setName(localStorage.getItem(NAME_KEY) || '');
    } catch {
      /* sem armazenamento: continua a funcionar */
    }
    api
      .get<TableInfo>(`/public/voice/tables/${token}`)
      .then(({ data }) => setInfo(data))
      .catch((e) =>
        setLoadError(
          e?.response?.status === 404 ? 'Este código não corresponde a nenhuma mesa.' : apiErrorMessage(e, 'Não foi possível abrir a página.'),
        ),
      );
    return () => {
      if (timer.current) clearInterval(timer.current);
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, [token]);

  useEffect(
    () => () => {
      if (audio) URL.revokeObjectURL(audio.url);
    },
    [audio],
  );

  const stop = () => {
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
  };

  const start = async () => {
    setError(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setError('Não foi possível usar o microfone. Autorize o acesso nas definições do browser e tente de novo.');
      return;
    }
    const mimeType = pickMimeType();
    const rec = new MediaRecorder(stream.current, mimeType ? { mimeType } : undefined);
    chunks.current = [];
    rec.ondataavailable = (event) => event.data.size > 0 && chunks.current.push(event.data);
    rec.onstop = () => {
      if (timer.current) clearInterval(timer.current);
      stream.current?.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks.current, { type: rec.mimeType || mimeType || 'audio/webm' });
      const elapsed = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
      setAudio({ blob, url: URL.createObjectURL(blob), seconds: elapsed });
      setPhase('review');
    };
    recorder.current = rec;
    rec.start(1000);
    startedAt.current = Date.now();
    setSeconds(0);
    setPhase('recording');
    const max = info?.maxSeconds ?? 180;
    timer.current = setInterval(() => {
      const elapsed = Math.round((Date.now() - startedAt.current) / 1000);
      setSeconds(elapsed);
      if (elapsed >= max) stop();
    }, 250);
  };

  /** Sem gravador no browser: escolher um ficheiro de áudio gravado no telemóvel. */
  const pickFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setAudio({ blob: file, url: URL.createObjectURL(file), seconds: 0 });
    setPhase('review');
  };

  const redo = () => {
    setAudio(null);
    setPhase('idle');
  };

  const send = async () => {
    if (!audio) return;
    if (!name.trim() && !code.trim()) {
      setError('Escreva o seu nome, para os noivos saberem quem falou.');
      return;
    }
    setPhase('sending');
    setError(null);
    const ext = audio.blob.type.includes('mp4') ? 'm4a' : audio.blob.type.includes('ogg') ? 'ogg' : 'webm';
    const form = new FormData();
    form.append('audio', audio.blob, `mensagem.${ext}`);
    if (name.trim()) form.append('name', name.trim());
    if (code.trim()) form.append('code', code.trim());
    if (audio.seconds) form.append('durationSec', String(audio.seconds));
    try {
      await api.post(`/public/voice/tables/${token}/messages`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      try {
        localStorage.setItem(NAME_KEY, name.trim());
      } catch {
        /* sem armazenamento */
      }
      setPhase('sent');
    } catch (e: any) {
      setError(
        e?.response?.status === 429
          ? 'Muitas gravações seguidas. Aguarde um minuto e tente de novo.'
          : apiErrorMessage(e, 'Não foi possível enviar. Verifique a ligação e tente de novo.'),
      );
      setPhase('review');
    }
  };

  const max = info?.maxSeconds ?? 180;

  return (
    <main className="min-h-screen bg-paper px-4 py-10 text-ink sm:py-16">
      <div className="mx-auto w-full max-w-md">
        {loadError ? (
          <div role="alert" className="border border-hairline bg-white p-6 text-center">
            <h1 className="font-display text-2xl">Mesa não encontrada</h1>
            <p className="mt-3 text-ink-soft">{loadError}</p>
          </div>
        ) : !info ? (
          <p className="text-center text-ink-soft" role="status">
            A carregar...
          </p>
        ) : (
          <>
            <header className="text-center">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-ink-soft">Livro de vozes · {info.tableName}</p>
              <h1 className="mt-4 font-display text-4xl leading-tight">
                {info.coupleName1}
                <span className="mx-2 italic text-brand">&amp;</span>
                {info.coupleName2}
              </h1>
              <p className="mx-auto mt-4 max-w-sm text-ink-soft">
                Deixe-lhes uma mensagem de voz. Os noivos vão ouvi-la depois da festa, e ela pode ficar no livro do casamento.
              </p>
            </header>

            {!info.open ? (
              <p className="mt-10 border border-hairline bg-white p-6 text-center text-ink-soft">As mensagens de voz estão fechadas neste momento.</p>
            ) : phase === 'sent' ? (
              <section className="mt-10 border border-hairline bg-white p-6 text-center" role="status">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sage/15 text-sage">
                  <Check className="h-6 w-6" aria-hidden />
                </span>
                <h2 className="mt-4 font-display text-2xl">Mensagem entregue</h2>
                <p className="mt-2 text-ink-soft">Obrigado{name.trim() ? `, ${name.trim().split(' ')[0]}` : ''}. Os noivos vão adorar ouvir.</p>
                <button onClick={redo} className="mt-6 text-sm font-medium text-brand underline underline-offset-4">
                  Gravar outra mensagem
                </button>
              </section>
            ) : (
              <section className="mt-10 space-y-6 border border-hairline bg-white p-6">
                <div>
                  <label htmlFor="voice-name" className="text-sm font-medium">
                    O seu nome
                  </label>
                  <input id="voice-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" className={field} />
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-ink-soft">Tem o código do convite? (opcional)</summary>
                    <input
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="K7M-29X"
                      autoComplete="off"
                      aria-label="Código do convite"
                      className={`${field} font-mono tracking-widest`}
                    />
                  </details>
                </div>

                <div className="text-center">
                  {phase === 'recording' ? (
                    <>
                      <p className="font-mono text-4xl tabular-nums" aria-live="polite">
                        {formatDuration(seconds) || '0:00'}
                      </p>
                      <p className="mt-1 text-xs text-ink-soft">Máximo {formatDuration(max)}</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper" aria-hidden>
                        <div className="h-full bg-brand transition-all" style={{ width: `${Math.min(seconds / max, 1) * 100}%` }} />
                      </div>
                      <button
                        onClick={stop}
                        className="mx-auto mt-6 flex h-20 w-20 items-center justify-center rounded-full bg-ink text-white shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
                        aria-label="Parar a gravação"
                      >
                        <Square className="h-7 w-7" fill="currentColor" />
                      </button>
                      <p className="mt-3 text-sm text-ink-soft">A gravar. Toque para terminar.</p>
                    </>
                  ) : phase === 'review' || phase === 'sending' ? (
                    <>
                      {audio && <audio src={audio.url} controls className="w-full" />}
                      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                        <button
                          onClick={redo}
                          disabled={phase === 'sending'}
                          className="flex flex-1 items-center justify-center gap-2 rounded-md border border-hairline px-4 py-3 text-sm font-medium disabled:opacity-50"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden /> Gravar de novo
                        </button>
                        <button
                          onClick={send}
                          disabled={phase === 'sending'}
                          className="flex flex-1 items-center justify-center gap-2 rounded-md bg-brand px-4 py-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                        >
                          <Send className="h-4 w-4" aria-hidden /> {phase === 'sending' ? 'A enviar...' : 'Enviar aos noivos'}
                        </button>
                      </div>
                    </>
                  ) : canRecord ? (
                    <>
                      <button
                        onClick={start}
                        className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/30 hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
                        aria-label="Começar a gravar"
                      >
                        <Mic className="h-10 w-10" />
                      </button>
                      <p className="mt-3 text-sm text-ink-soft">Toque para gravar (até {Math.round(max / 60)} minutos).</p>
                    </>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-brand/50 px-4 py-6 text-sm font-medium text-brand">
                      <Upload className="h-6 w-6" aria-hidden />
                      Este browser não grava. Escolha uma gravação do telemóvel.
                      <input type="file" accept="audio/*" capture className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
                    </label>
                  )}
                </div>

                {error && (
                  <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                    {error}
                  </p>
                )}
              </section>
            )}
          </>
        )}
        <p className="mt-10 text-center text-xs text-ink-soft">Te Convidei</p>
      </div>
    </main>
  );
}
