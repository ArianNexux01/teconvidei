'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { mediaUrl } from '@/lib/media';
import { PhotoUploader } from './photo-uploader';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const PAGE_SIZE = 24;

export interface EventPhoto {
  id: string;
  url: string;
  thumbnailUrl: string | null;
  caption: string | null;
  uploadedBy: string | null;
}

export function EventGallery({
  slug,
  initialPhotos,
  initialTotal,
  uploadsOpen,
  moderated,
}: {
  slug: string;
  initialPhotos: EventPhoto[];
  initialTotal: number;
  uploadsOpen: boolean;
  moderated: boolean;
}) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const trigger = useRef<HTMLElement | null>(null);

  const fetchPage = useCallback(
    async (page: number) => {
      const response = await fetch(`${API_URL}/public/events/${encodeURIComponent(slug)}/photos?page=${page}&pageSize=${PAGE_SIZE}`);
      if (!response.ok) throw new Error('falhou');
      return (await response.json()) as { photos: EventPhoto[]; total: number };
    },
    [slug],
  );

  const loadMore = async () => {
    setLoading(true);
    try {
      const page = Math.floor(photos.length / PAGE_SIZE) + 1;
      const data = await fetchPage(page);
      setPhotos((current) => {
        const known = new Set(current.map((p) => p.id));
        return [...current, ...data.photos.filter((p) => !known.has(p.id))];
      });
      setTotal(data.total);
    } catch {
      /* mantém as fotos já carregadas */
    } finally {
      setLoading(false);
    }
  };

  // Depois de um envio sem moderação, mostra logo as fotos novas
  const refresh = async () => {
    try {
      const data = await fetchPage(1);
      setPhotos(data.photos);
      setTotal(data.total);
    } catch {
      /* a página continua válida */
    }
  };

  const close = useCallback(() => {
    setOpenIndex(null);
    trigger.current?.focus();
  }, []);

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowRight') setOpenIndex((i) => (i === null ? i : Math.min(i + 1, photos.length - 1)));
      if (event.key === 'ArrowLeft') setOpenIndex((i) => (i === null ? i : Math.max(i - 1, 0)));
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [openIndex, photos.length, close]);

  const current = openIndex === null ? null : photos[openIndex];

  return (
    <div className="space-y-8">
      {photos.length === 0 ? (
        <p className="rounded-2xl border border-ev-ink/15 bg-ev-card p-6 text-center text-ev-ink/70 sm:p-8">
          {uploadsOpen ? 'Ainda não há fotos. Seja o primeiro a partilhar um momento.' : 'Ainda não há fotos nesta galeria.'}
        </p>
      ) : (
        <ul className="columns-2 gap-3 sm:columns-3 lg:columns-4 [&>li]:mb-3">
          {photos.map((photo, index) => (
            <li key={photo.id} className="break-inside-avoid">
              <button
                type="button"
                onClick={(event) => {
                  trigger.current = event.currentTarget;
                  setOpenIndex(index);
                }}
                className="block w-full overflow-hidden rounded-xl bg-ev-ink/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ev-accent"
                aria-label={photo.caption ? `Ampliar foto: ${photo.caption}` : 'Ampliar foto'}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mediaUrl(photo.thumbnailUrl || photo.url)}
                  alt={photo.caption || 'Foto partilhada por um convidado'}
                  loading="lazy"
                  className="w-full transition-transform duration-300 hover:scale-[1.03]"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {photos.length < total && (
        <div className="text-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="w-full rounded-full border border-ev-ink/15 bg-ev-card px-5 py-2.5 text-sm font-medium text-ev-ink hover:bg-ev-ink/5 disabled:opacity-50 sm:w-auto"
          >
            {loading ? 'A carregar...' : `Ver mais (${total - photos.length})`}
          </button>
        </div>
      )}

      {uploadsOpen ? (
        <PhotoUploader slug={slug} moderated={moderated} onUploaded={refresh} />
      ) : (
        <p className="text-center text-sm text-ev-ink/60">O envio de fotos está encerrado.</p>
      )}

      {current && openIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Foto ampliada"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 px-3 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-[calc(4rem+env(safe-area-inset-top))] sm:p-4"
          onClick={close}
        >
          <button
            type="button"
            onClick={close}
            aria-label="Fechar"
            autoFocus
            className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 sm:right-4 sm:top-4 sm:p-2"
          >
            <X className="h-6 w-6" />
          </button>

          {openIndex > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenIndex(openIndex - 1);
              }}
              aria-label="Foto anterior"
              className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] left-6 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 sm:bottom-auto sm:left-3 sm:p-2"
            >
              <ChevronLeft className="h-7 w-7" />
            </button>
          )}
          {openIndex < photos.length - 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenIndex(openIndex + 1);
              }}
              aria-label="Foto seguinte"
              className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] right-6 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 sm:bottom-auto sm:right-3 sm:p-2"
            >
              <ChevronRight className="h-7 w-7" />
            </button>
          )}

          <figure className="max-h-full max-w-full text-center" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mediaUrl(current.url)}
              alt={current.caption || 'Foto partilhada por um convidado'}
              className="mx-auto max-h-[calc(100dvh-11rem)] max-w-full rounded-lg object-contain sm:max-h-[80vh]"
            />
            {(current.caption || current.uploadedBy) && (
              <figcaption className="mt-3 break-words px-2 text-sm text-white/85">
                {current.caption}
                {current.uploadedBy && <span className="ml-2 text-white/60">por {current.uploadedBy}</span>}
              </figcaption>
            )}
          </figure>
        </div>
      )}
    </div>
  );
}
