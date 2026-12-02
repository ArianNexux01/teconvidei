'use client';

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
    'rounded-md border px-2.5 py-1 text-xs font-medium disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Galeria de fotos</h1>
        <p className="mt-1 text-gray-600">Aprove as fotos enviadas pelos convidados antes de ficarem visíveis.</p>
      </div>

      {count('PENDING_APPROVAL') > 0 && (
        <button
          type="button"
          disabled={approveAll.isPending}
          onClick={() => approveAll.mutate()}
          className="rounded-md border border-green-300 bg-white px-3 py-1.5 text-sm font-medium text-green-800 hover:bg-green-50 disabled:opacity-50"
        >
          Aprovar todas as pendentes ({count('PENDING_APPROVAL')})
        </button>
      )}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por estado">
        {FILTERS.map((item) => {
          const total = item.value === 'ALL' ? photos.length : count(item.value);
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-full border px-3 py-1.5 text-sm ${
                filter === item.value ? 'border-brand bg-sand font-medium text-brand' : 'border-gray-200 bg-white text-gray-700'
              }`}
            >
              {item.label} ({total})
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-500">A carregar...</p>
      ) : visible.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-10 text-center">
          <p className="font-medium text-gray-900">Nenhuma foto</p>
          <p className="mt-1 text-sm text-gray-600">As fotos enviadas pelos convidados aparecerão aqui.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((photo) => (
            <li key={photo.id} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
              <div className="relative aspect-square bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(photo.thumbnailUrl || photo.url)} alt={photo.caption || 'Foto enviada por um convidado'} className="h-full w-full object-cover" />
                <span className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-xs ${STATUS_STYLE[photo.status]}`}>
                  {STATUS_LABEL[photo.status]}
                </span>
              </div>

              <div className="space-y-2 p-3">
                {(photo.caption || photo.uploadedBy) && (
                  <p className="text-sm text-gray-600">
                    {photo.caption}
                    {photo.uploadedBy && <span className="block text-xs text-gray-500">por {photo.uploadedBy}</span>}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {photo.status !== 'APPROVED' && (
                    <button type="button" disabled={busy} onClick={() => approve.mutate(photo.id)} className={`${action} border-green-300 text-green-800 hover:bg-green-50`}>
                      Aprovar
                    </button>
                  )}
                  {photo.status !== 'REJECTED' && (
                    <button type="button" disabled={busy} onClick={() => reject.mutate(photo.id)} className={`${action} border-gray-300 text-gray-700 hover:bg-gray-50`}>
                      Rejeitar
                    </button>
                  )}
                  {confirmingId === photo.id ? (
                    <>
                      <button type="button" disabled={busy} onClick={() => remove.mutate(photo.id)} className={`${action} border-red-400 bg-red-600 text-white hover:bg-red-700`}>
                        Confirmar remoção
                      </button>
                      <button type="button" onClick={() => setConfirmingId(null)} className={`${action} border-gray-300 text-gray-700`}>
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
