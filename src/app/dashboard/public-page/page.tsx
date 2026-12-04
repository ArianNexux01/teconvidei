'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { galleryApi, weddingApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { useWedding } from '@/hooks/use-wedding';

function Switch({
  checked,
  onChange,
  disabled,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  label: string;
  hint: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-3 sm:gap-4">
      <div className="min-w-0">
        <p className="font-medium text-ink">{label}</p>
        <p className="text-sm text-ink-soft">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
          checked ? 'bg-brand' : 'bg-sand'
        }`}
      >
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}

export default function PublicPageSettings() {
  const queryClient = useQueryClient();
  const { data: wedding, isLoading } = useWedding();
  const [slug, setSlug] = useState('');
  const [origin, setOrigin] = useState('');

  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    if (wedding?.slug) setSlug(wedding.slug);
  }, [wedding?.slug]);

  const { data: pending = 0 } = useQuery<number>({
    queryKey: ['photos-pending', wedding?.id],
    enabled: !!wedding?.id,
    queryFn: async () => (await galleryApi.getAll(wedding.id, 'PENDING_APPROVAL')).data.length,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['wedding'] });
  const onError = (error: unknown) => toast.error(apiErrorMessage(error, 'Não foi possível guardar.'));

  const toggle = useMutation({
    mutationFn: (enabled: boolean) => weddingApi.togglePublic(wedding.id, enabled),
    onSuccess: refresh,
    onError,
  });
  const settings = useMutation({
    mutationFn: (data: { galleryUploadsOpen?: boolean; galleryAutoApprove?: boolean }) => weddingApi.update(wedding.id, data),
    onSuccess: refresh,
    onError,
  });
  const saveSlug = useMutation({
    mutationFn: () => weddingApi.updateSlug(wedding.id, slug.trim().toLowerCase()),
    onSuccess: () => {
      toast.success('Endereço guardado.');
      refresh();
    },
    onError: (error: any) =>
      toast.error(error?.response?.status === 409 ? 'Esse endereço já está em uso. Escolha outro.' : apiErrorMessage(error, 'Endereço inválido.')),
  });

  if (isLoading || !wedding) return <p className="text-sm text-ink-soft/80">A carregar...</p>;

  const link = wedding.slug ? `${origin}/e/${wedding.slug}` : '';
  const field =
    'w-full rounded-xl border border-hairline/80 bg-paper/50 px-4 py-2.5 text-sm focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blush';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copiado.');
    } catch {
      toast.error('Não foi possível copiar. Selecione o link e copie à mão.');
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl">Página pública</h1>
        <p className="mt-1 text-ink-soft">
          Uma página do evento para partilhar com os convidados: detalhes, mapas e galeria de fotos.
        </p>
      </div>

      <section className="rounded-[1.5rem] border border-hairline/70 bg-white p-4 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-5">
        <Switch
          checked={!!wedding.publicPageEnabled}
          disabled={toggle.isPending}
          onChange={(value) => toggle.mutate(value)}
          label="Página pública ativa"
          hint="Desligada, o endereço deixa de funcionar e as fotos ficam escondidas."
        />

        <div className="mt-4 border-t border-hairline/70 pt-4">
          <label className="block text-sm font-medium text-ink" htmlFor="slug">
            Endereço da página
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <div className="flex min-w-0 flex-1 items-center rounded-xl border border-hairline/80 bg-paper/50 pl-4 focus-within:bg-white focus-within:ring-4 focus-within:ring-blush">
              <span className="max-w-[55%] shrink-0 truncate text-sm text-ink-soft/80 sm:max-w-none">{origin.replace(/^https?:\/\//, '')}/e/</span>
              <input
                id="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="maria-e-joao"
                className="h-11 w-full min-w-0 flex-1 border-0 bg-transparent px-1 py-2 text-sm focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => saveSlug.mutate()}
              disabled={saveSlug.isPending || !slug.trim() || slug.trim() === wedding.slug}
              className="h-11 rounded-full bg-brand px-5 py-2 text-sm font-medium text-white shadow-md shadow-brand/20 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none"
            >
              Guardar
            </button>
          </div>
          <p className="mt-1 text-xs text-ink-soft/80">Letras minúsculas, números e hífens.</p>
        </div>

        {wedding.publicPageEnabled && link && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-blush-soft p-3.5 text-sm">
            <a href={link} target="_blank" rel="noopener noreferrer" className="min-w-0 break-all font-medium text-brand underline underline-offset-4">
              {link}
            </a>
            <button type="button" onClick={copy} className="rounded-full border border-blush-deep/60 bg-white px-4 py-2 text-xs font-medium text-ink-soft sm:px-3 sm:py-1">
              Copiar link
            </button>
          </div>
        )}
      </section>

      <section className="rounded-[1.5rem] border border-hairline/70 bg-white p-4 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-5">
        <h2 className="text-lg font-semibold text-ink">Galeria colaborativa</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Os convidados enviam fotos com o código do convite deles. Nada fica visível sem aprovação, a não ser que ative a aprovação automática.
        </p>
        <div className="mt-2 divide-y divide-hairline/60">
          <Switch
            checked={wedding.galleryUploadsOpen !== false}
            disabled={settings.isPending}
            onChange={(value) => settings.mutate({ galleryUploadsOpen: value })}
            label="Aceitar fotos dos convidados"
            hint="Desligue depois do evento para fechar os envios."
          />
          <Switch
            checked={!!wedding.galleryAutoApprove}
            disabled={settings.isPending}
            onChange={(value) => settings.mutate({ galleryAutoApprove: value })}
            label="Aprovar fotos automaticamente"
            hint="As fotos aparecem logo na página, sem passar por si."
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-blush-soft p-3.5 text-sm">
          <span className="text-ink-soft">
            {pending === 0 ? 'Nenhuma foto à espera de aprovação.' : `${pending} ${pending === 1 ? 'foto à espera' : 'fotos à espera'} de aprovação.`}
          </span>
          <Link href="/dashboard/gallery" className="font-medium text-brand underline underline-offset-4">
            Moderar fotos
          </Link>
        </div>
      </section>
    </div>
  );
}
