'use client';

import { Heart } from 'lucide-react';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { galleryApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { useWedding } from '@/hooks/use-wedding';
import { mediaUrl } from '@/lib/media';

type Status = 'APPROVED' | 'PENDING_APPROVAL' | 'REJECTED';

interface Photo {
  id: string;
  url: string;
  thumbnailUrl: string | null;
  caption: string | null;
  uploadedBy: string | null;
  status: Status;
}

const STATUS_LABEL: Record<Status, string> = {
  APPROVED: 'Aprovada',
  PENDING_APPROVAL: 'Pendente',
  REJECTED: 'Rejeitada',
};

const STATUS_STYLE: Record<Status, string> = {
  APPROVED: 'bg-green-100 text-green-800',
  PENDING_APPROVAL: 'bg-amber-100 text-amber-800',
  REJECTED: 'bg-red-100 text-red-800',
};

const FILTERS: { value: Status | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING_APPROVAL', label: 'Pendentes' },
  { value: 'APPROVED', label: 'Aprovadas' },
  { value: 'REJECTED', label: 'Rejeitadas' },
];

export default function GalleryPage() {
  const queryClient = useQueryClient();
  const { data: wedding } = useWedding();
  const [filter, setFilter] = useState<Status | 'ALL'>('ALL');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const queryKey = ['photos', wedding?.id];

  const { data: photos = [], isLoading } = useQuery<Photo[]>({
    queryKey,
    enabled: !!wedding?.id,
    queryFn: async () => (await galleryApi.getAll(wedding.id)).data,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const onError = (error: unknown) => toast.error(apiErrorMessage(error, 'Não foi possível concluir a ação.'));

  const approve = useMutation({ mutationFn: (id: string) => galleryApi.approve(id), onSuccess: refresh, onError });
  const reject = useMutation({ mutationFn: (id: string) => galleryApi.reject(id), onSuccess: refresh, onError });
  const approveAll = useMutation({
    mutationFn: () => galleryApi.approveAll(wedding.id),
    onSuccess: () => {
      toast.success('Fotos aprovadas.');
      refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (id: string) => galleryApi.delete(id),
    onSuccess: () => {
      setConfirmingId(null);
      refresh();
    },
    onError,
  });

  const count = (status: Status) => photos.filter((p) => p.status === status).length;
  const visible = filter === 'ALL' ? photos : photos.filter((p) => p.status === filter);
  const busy = approve.isPending || reject.isPending || remove.isPending;

  const action =
    'min-h-[36px] rounded-full border px-3 py-1.5 text-xs font-medium disabled:opacity-50 sm:min-h-0 sm:py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl">Galeria de fotos</h1>
        <p className="mt-1 text-ink-soft">Aprove as fotos enviadas pelos convidados antes de ficarem visíveis.</p>
      </div>

      {count('PENDING_APPROVAL') > 0 && (
        <button
          type="button"
          disabled={approveAll.isPending}
          onClick={() => approveAll.mutate()}
          className="w-full rounded-full border border-green-300 bg-white px-4 py-2.5 text-sm font-medium text-green-800 sm:w-auto sm:py-1.5 hover:bg-green-50 disabled:opacity-50"
        >
          Aprovar todas as pendentes ({count('PENDING_APPROVAL')})
        </button>
      )}

      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="tablist" aria-label="Filtrar por estado">
        {FILTERS.map((item) => {
          const total = item.value === 'ALL' ? photos.length : count(item.value);
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm sm:px-3 sm:py-1.5 ${
                filter === item.value ? 'border-brand bg-sand font-medium text-brand' : 'border-hairline/70 bg-white text-ink-soft'
              }`}
            >
              {item.label} ({total})
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <p className="text-sm text-ink-soft/80">A carregar...</p>
      ) : visible.length === 0 ? (
        <div className="rounded-[1.5rem] border border-hairline/70 bg-white p-6 text-center shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-10">
          <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-blush text-brand"><Heart className="h-5 w-5" aria-hidden /></span>
          <p className="font-medium text-ink">Nenhuma foto</p>
          <p className="mt-1 text-sm text-ink-soft">As fotos enviadas pelos convidados aparecerão aqui.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {visible.map((photo) => (
            <li key={photo.id} className="min-w-0 overflow-hidden rounded-2xl sm:rounded-[1.5rem] border border-hairline/70 bg-white shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">
              <div className="relative aspect-square bg-sand/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(photo.thumbnailUrl || photo.url)} alt={photo.caption || 'Foto enviada por um convidado'} className="h-full w-full object-cover" />
                <span className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[11px] sm:text-xs ${STATUS_STYLE[photo.status]}`}>
                  {STATUS_LABEL[photo.status]}
                </span>
              </div>

              <div className="space-y-2 p-2.5 sm:p-3">
                {(photo.caption || photo.uploadedBy) && (
                  <p className="break-words text-sm text-ink-soft">
                    {photo.caption}
                    {photo.uploadedBy && <span className="block text-xs text-ink-soft/80">por {photo.uploadedBy}</span>}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {photo.status !== 'APPROVED' && (
                    <button type="button" disabled={busy} onClick={() => approve.mutate(photo.id)} className={`${action} border-green-300 text-green-800 hover:bg-green-50`}>
                      Aprovar
                    </button>
                  )}
                  {photo.status !== 'REJECTED' && (
                    <button type="button" disabled={busy} onClick={() => reject.mutate(photo.id)} className={`${action} border-hairline/70 text-ink-soft hover:bg-blush-soft`}>
                      Rejeitar
                    </button>
                  )}
                  {confirmingId === photo.id ? (
                    <>
                      <button type="button" disabled={busy} onClick={() => remove.mutate(photo.id)} className={`${action} border-red-400 bg-red-600 text-white hover:bg-red-700`}>
                        Confirmar remoção
                      </button>
                      <button type="button" onClick={() => setConfirmingId(null)} className={`${action} border-hairline/70 text-ink-soft`}>
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setConfirmingId(photo.id)} className={`${action} border-red-300 text-red-700 hover:bg-red-50`}>
                      Remover
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
