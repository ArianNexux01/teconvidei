'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api, apiErrorMessage } from '@/lib/api';

interface AdminPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  priceKz: number;
  maxGuests: number | null;
  maxPhotos: number | null;
  includedPrints: number;
  features: string[];
  isActive: boolean;
  sortOrder: number;
  events: number;
}

interface PricingSettings {
  printedInvitePriceKz: number;
  voiceBookPriceKz: number;
  customEnabled: boolean;
  customBaseKz: number;
  customGuestPriceKz: number;
  customPrintPriceKz: number;
  customMinGuests: number;
  customMaxGuests: number;
  customMaxPrints: number;
  customMaxPhotos: number | null;
  updatedAt: string;
}

const formatKz = (value: number) => `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Kz`;

const field =
  'h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm focus:border-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-200';
const label = 'block text-xs font-medium text-gray-600';

/** Campo numérico guardado como texto, para o admin poder apagar e reescrever. */
const toInt = (value: string) => {
  const n = Number.parseInt(value.replace(/\D/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
};

export default function AdminPricingPage() {
  const { data: plans, isLoading } = useQuery<AdminPlan[]>({
    queryKey: ['admin-plans'],
    queryFn: async () => (await api.get('/admin/billing/plans')).data,
  });
  const { data: pricing } = useQuery<PricingSettings>({
    queryKey: ['admin-pricing'],
    queryFn: async () => (await api.get('/admin/billing/pricing')).data,
  });
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Preços e pacotes</h1>
        <p className="mt-1 text-gray-600">
          Os preços novos valem para as compras seguintes. Quem já pagou mantém o que comprou.
        </p>
      </div>

      {pricing && <PricingForm settings={pricing} />}

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-gray-900">Planos</h2>
            <p className="text-sm text-gray-600">
              Um plano pode incluir convites impressos: o cliente encomenda-os sem pagar à parte.
            </p>
          </div>
          {!creating && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex min-h-10 items-center justify-center gap-2 self-start whitespace-nowrap rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
            >
              <Plus className="h-4 w-4" aria-hidden /> Novo plano
            </button>
          )}
        </div>

        {creating && <PlanEditor onDone={() => setCreating(false)} />}

        {isLoading ? (
          <p className="text-sm text-gray-500">A carregar...</p>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {plans?.map((plan) => (
              <li key={plan.id}>
                <PlanEditor plan={plan} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PricingForm({ settings }: { settings: PricingSettings }) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState(() => toForm(settings));
  const [saving, setSaving] = useState(false);

  useEffect(() => setValues(toForm(settings)), [settings]);

  const set = (key: keyof ReturnType<typeof toForm>) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  // Exemplo com os valores escritos, para o admin ver o efeito antes de gravar
  const example = toInt(values.customBaseKz) + 100 * toInt(values.customGuestPriceKz) + 100 * toInt(values.customPrintPriceKz);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/billing/pricing', {
        printedInvitePriceKz: toInt(values.printedInvitePriceKz),
        voiceBookPriceKz: toInt(values.voiceBookPriceKz),
        customEnabled: values.customEnabled,
        customBaseKz: toInt(values.customBaseKz),
        customGuestPriceKz: toInt(values.customGuestPriceKz),
        customPrintPriceKz: toInt(values.customPrintPriceKz),
        customMinGuests: toInt(values.customMinGuests),
        customMaxGuests: toInt(values.customMaxGuests),
        customMaxPrints: toInt(values.customMaxPrints),
        customMaxPhotos: values.customPhotosUnlimited ? null : toInt(values.customMaxPhotos),
      });
      toast.success('Preços guardados.');
      queryClient.invalidateQueries({ queryKey: ['admin-pricing'] });
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível guardar os preços.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-4 lg:grid-cols-2">
      <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        <h2 className="text-lg font-semibold text-gray-900">Convite impresso avulso</h2>
        <p className="mt-1 text-sm text-gray-600">Preço de cada convite em papel encomendado à parte do pacote.</p>
        <label className="mt-4 block max-w-xs">
          <span className={label}>Preço por convite (Kz)</span>
          <input className={field} inputMode="numeric" value={values.printedInvitePriceKz} onChange={set('printedInvitePriceKz')} />
        </label>
        <h2 className="mt-6 text-lg font-semibold text-gray-900">Livro de vozes impresso</h2>
        <p className="mt-1 text-sm text-gray-600">Preço de cada exemplar do livro com as mensagens de voz dos convidados.</p>
        <label className="mt-4 block max-w-xs">
          <span className={label}>Preço por exemplar (Kz)</span>
          <input className={field} inputMode="numeric" value={values.voiceBookPriceKz} onChange={set('voiceBookPriceKz')} />
        </label>
      </section>

      <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-gray-900">Pacote personalizado</h2>
            <p className="mt-1 text-sm text-gray-600">
              O cliente escolhe quantos convidados digitais e quantos convites impressos quer.
            </p>
          </div>
          <label className="flex shrink-0 items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={values.customEnabled} onChange={set('customEnabled')} className="h-4 w-4" />
            Disponível
          </label>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label>
            <span className={label}>Taxa base (Kz)</span>
            <input className={field} inputMode="numeric" value={values.customBaseKz} onChange={set('customBaseKz')} />
          </label>
          <label>
            <span className={label}>Por convidado digital (Kz)</span>
            <input className={field} inputMode="numeric" value={values.customGuestPriceKz} onChange={set('customGuestPriceKz')} />
          </label>
          <label>
            <span className={label}>Por convite impresso (Kz)</span>
            <input className={field} inputMode="numeric" value={values.customPrintPriceKz} onChange={set('customPrintPriceKz')} />
          </label>
          <label>
            <span className={label}>Mínimo de convidados</span>
            <input className={field} inputMode="numeric" value={values.customMinGuests} onChange={set('customMinGuests')} />
          </label>
          <label>
            <span className={label}>Máximo de convidados</span>
            <input className={field} inputMode="numeric" value={values.customMaxGuests} onChange={set('customMaxGuests')} />
          </label>
          <label>
            <span className={label}>Máximo de impressos</span>
            <input className={field} inputMode="numeric" value={values.customMaxPrints} onChange={set('customMaxPrints')} />
          </label>
          <label className="sm:col-span-2">
            <span className={label}>Fotos na galeria</span>
            <div className="flex items-center gap-3">
              <input
                className={field}
                inputMode="numeric"
                disabled={values.customPhotosUnlimited}
                value={values.customPhotosUnlimited ? '' : values.customMaxPhotos}
                placeholder={values.customPhotosUnlimited ? 'Ilimitadas' : ''}
                onChange={set('customMaxPhotos')}
              />
              <span className="flex shrink-0 items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={values.customPhotosUnlimited} onChange={set('customPhotosUnlimited')} className="h-4 w-4" />
                Ilimitadas
              </span>
            </div>
          </label>
        </div>
        <p className="mt-3 text-sm text-gray-600">
          Exemplo: 100 convidados e 100 impressos custam <strong className="text-gray-900">{formatKz(example)}</strong>.
        </p>
      </section>

      <div className="lg:col-span-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-10 w-full items-center justify-center whitespace-nowrap rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50 sm:w-auto"
        >
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
          Guardar preços
        </button>
      </div>
    </form>
  );
}

function toForm(s: PricingSettings) {
  return {
    printedInvitePriceKz: String(s.printedInvitePriceKz),
    voiceBookPriceKz: String(s.voiceBookPriceKz),
    customEnabled: s.customEnabled,
    customBaseKz: String(s.customBaseKz),
    customGuestPriceKz: String(s.customGuestPriceKz),
    customPrintPriceKz: String(s.customPrintPriceKz),
    customMinGuests: String(s.customMinGuests),
    customMaxGuests: String(s.customMaxGuests),
    customMaxPrints: String(s.customMaxPrints),
    customMaxPhotos: s.customMaxPhotos === null ? '' : String(s.customMaxPhotos),
    customPhotosUnlimited: s.customMaxPhotos === null,
  };
}

/** Edita um plano existente, ou cria um novo quando não recebe plano. */
function PlanEditor({ plan, onDone }: { plan?: AdminPlan; onDone?: () => void }) {
  const queryClient = useQueryClient();
  const isFree = plan?.code === 'FREE';
  const [v, setV] = useState(() => ({
    code: plan?.code ?? '',
    name: plan?.name ?? '',
    description: plan?.description ?? '',
    priceKz: String(plan?.priceKz ?? ''),
    guestsUnlimited: plan ? plan.maxGuests === null : false,
    maxGuests: plan?.maxGuests != null ? String(plan.maxGuests) : '',
    photosUnlimited: plan ? plan.maxPhotos === null : false,
    maxPhotos: plan?.maxPhotos != null ? String(plan.maxPhotos) : '',
    includedPrints: String(plan?.includedPrints ?? 0),
    features: (plan?.features ?? []).join('\n'),
    isActive: plan?.isActive ?? true,
    sortOrder: String(plan?.sortOrder ?? 10),
  }));
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((old) => ({
      ...old,
      [key]: e.target instanceof HTMLInputElement && e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = {
      name: v.name.trim(),
      description: v.description.trim() || null,
      priceKz: toInt(v.priceKz),
      maxGuests: v.guestsUnlimited ? null : toInt(v.maxGuests),
      maxPhotos: v.photosUnlimited ? null : toInt(v.maxPhotos),
      includedPrints: toInt(v.includedPrints),
      features: v.features.split('\n').map((f) => f.trim()).filter(Boolean),
      isActive: v.isActive,
      sortOrder: toInt(v.sortOrder),
    };
    setSaving(true);
    try {
      if (plan) {
        await api.patch(`/admin/billing/plans/${plan.id}`, body);
        toast.success(`Plano ${body.name} guardado.`);
      } else {
        await api.post('/admin/billing/plans', { ...body, code: v.code.trim().toUpperCase() });
        toast.success(`Plano ${body.name} criado.`);
        onDone?.();
      }
      queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível guardar o plano.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={save}
      className={`h-full min-w-0 rounded-lg border bg-white p-4 sm:p-5 ${plan && !plan.isActive ? 'border-dashed border-gray-300 opacity-80' : 'border-gray-200'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-mono text-gray-500">{plan ? plan.code : 'Novo plano'}</p>
          {plan && (
            <p className="text-xs text-gray-500">
              {plan.events === 1 ? '1 evento com este plano' : `${plan.events} eventos com este plano`}
            </p>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={v.isActive} disabled={isFree} onChange={set('isActive')} className="h-4 w-4" />
          À venda
        </label>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {!plan && (
          <label>
            <span className={label}>Código (fixo)</span>
            <input className={`${field} font-mono uppercase`} required placeholder="EX: CASAMENTO_PAPEL" value={v.code} onChange={set('code')} />
          </label>
        )}
        <label className={plan ? 'sm:col-span-2' : ''}>
          <span className={label}>Nome</span>
          <input className={field} required maxLength={60} value={v.name} onChange={set('name')} />
        </label>
        <label className="sm:col-span-2">
          <span className={label}>Descrição</span>
          <input className={field} maxLength={300} value={v.description} onChange={set('description')} />
        </label>
        <label>
          <span className={label}>Preço (Kz)</span>
          <input className={field} inputMode="numeric" disabled={isFree} value={v.priceKz} onChange={set('priceKz')} />
        </label>
        <label>
          <span className={label}>Convites impressos incluídos</span>
          <input className={field} inputMode="numeric" disabled={isFree} value={v.includedPrints} onChange={set('includedPrints')} />
        </label>
        <label>
          <span className={label}>Convidados digitais</span>
          <div className="flex items-center gap-2">
            <input
              className={field}
              inputMode="numeric"
              disabled={v.guestsUnlimited}
              placeholder={v.guestsUnlimited ? 'Ilimitados' : ''}
              value={v.guestsUnlimited ? '' : v.maxGuests}
              onChange={set('maxGuests')}
            />
            <span className="flex shrink-0 items-center gap-1 text-xs text-gray-600">
              <input type="checkbox" checked={v.guestsUnlimited} onChange={set('guestsUnlimited')} /> Sem limite
            </span>
          </div>
        </label>
        <label>
          <span className={label}>Fotos na galeria</span>
          <div className="flex items-center gap-2">
            <input
              className={field}
              inputMode="numeric"
              disabled={v.photosUnlimited}
              placeholder={v.photosUnlimited ? 'Ilimitadas' : ''}
              value={v.photosUnlimited ? '' : v.maxPhotos}
              onChange={set('maxPhotos')}
            />
            <span className="flex shrink-0 items-center gap-1 text-xs text-gray-600">
              <input type="checkbox" checked={v.photosUnlimited} onChange={set('photosUnlimited')} /> Sem limite
            </span>
          </div>
        </label>
        <label className="sm:col-span-2">
          <span className={label}>Vantagens mostradas ao cliente (uma por linha)</span>
          <textarea
            className="min-h-[6rem] w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-200"
            value={v.features}
            onChange={set('features')}
          />
        </label>
        <label>
          <span className={label}>Ordem na lista</span>
          <input className={field} inputMode="numeric" value={v.sortOrder} onChange={set('sortOrder')} />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-10 items-center whitespace-nowrap rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
          {plan ? 'Guardar' : 'Criar plano'}
        </button>
        {!plan && (
          <button type="button" onClick={onDone} className="min-h-10 whitespace-nowrap rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
