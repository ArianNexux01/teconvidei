'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, apiErrorMessage } from '@/lib/api';
import { formatPhone, type SiteContacts } from '@/lib/site-contacts';

const fieldClass =
  'h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm focus:border-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-200';

interface Form {
  whatsapp: string;
  phone: string;
  email: string;
  facebookUrl: string;
  facebookName: string;
  instagram: string;
}

const toForm = (c: SiteContacts): Form => ({
  whatsapp: c.whatsapp ? formatPhone(c.whatsapp) : '',
  phone: c.phone ? formatPhone(c.phone) : '',
  email: c.email ?? '',
  facebookUrl: c.facebookUrl ?? '',
  facebookName: c.facebookName ?? '',
  instagram: c.instagramUrl ?? '',
});

const FIELDS: { key: keyof Form; label: string; placeholder: string; hint: string; type?: string }[] = [
  { key: 'whatsapp', label: 'WhatsApp', placeholder: '958 639 746', hint: 'Número do botão verde fixo e do cartão WhatsApp.', type: 'tel' },
  { key: 'phone', label: 'Telefone para chamadas', placeholder: '958 639 746', hint: 'Pode ser o mesmo número do WhatsApp.', type: 'tel' },
  { key: 'email', label: 'Email', placeholder: 'ola@convideite.com', hint: 'Endereço para onde os visitantes escrevem.', type: 'email' },
  { key: 'instagram', label: 'Instagram', placeholder: '@convideite ou https://www.instagram.com/convideite', hint: 'O nome do perfil ou o link.' },
  { key: 'facebookUrl', label: 'Link da página do Facebook', placeholder: 'https://www.facebook.com/convideite', hint: 'Copie o endereço da página no browser.' },
  { key: 'facebookName', label: 'Nome da página do Facebook', placeholder: 'Convideite', hint: 'O texto mostrado no cartão do Facebook.' },
];

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery<SiteContacts>({
    queryKey: ['site-contacts'],
    queryFn: async () => (await api.get('/site/contacts')).data,
  });

  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm(toForm(data));
  }, [data]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const updated = (await api.put('/admin/site/contacts', form)).data as SiteContacts;
      queryClient.setQueryData(['site-contacts'], updated);
      setForm(toForm(updated));
      toast.success('Contactos guardados. O site mostra-os dentro de um minuto.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Não foi possível guardar os contactos.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Configurações</h1>
        <p className="mt-1 text-gray-600">Configurações gerais da plataforma</p>
      </div>

      <section className="max-w-3xl rounded-lg border border-gray-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Contactos do site</h2>
            <p className="mt-0.5 text-sm text-gray-500">
              Aparecem na secção &quot;Fale connosco&quot; da página inicial, no rodapé e no botão fixo do WhatsApp. Um campo vazio
              deixa de aparecer no site.
            </p>
          </div>
          <a
            href="/#contactos"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
          >
            Ver no site <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        </div>

        {isLoading && <p className="mt-6 text-sm text-gray-500">A carregar contactos...</p>}
        {error && (
          <p role="alert" className="mt-6 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {apiErrorMessage(error, 'Não foi possível carregar os contactos.')}
          </p>
        )}

        {form && (
          <form onSubmit={save} className="mt-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {FIELDS.map((field) => (
                <div key={field.key} className={field.key === 'facebookUrl' || field.key === 'instagram' ? 'sm:col-span-2' : ''}>
                  <label htmlFor={`contact-${field.key}`} className="block text-sm font-medium text-gray-700">
                    {field.label}
                  </label>
                  <input
                    id={`contact-${field.key}`}
                    type={field.type ?? 'text'}
                    inputMode={field.type === 'tel' ? 'tel' : undefined}
                    autoComplete="off"
                    value={form[field.key]}
                    placeholder={field.placeholder}
                    onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                    aria-describedby={`contact-${field.key}-hint`}
                    className={`mt-1 ${fieldClass}`}
                  />
                  <p id={`contact-${field.key}-hint`} className="mt-1 text-xs text-gray-500">
                    {field.hint}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 pt-5">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-gray-900 px-5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                Guardar contactos
              </button>
              {data && (
                <button
                  type="button"
                  onClick={() => setForm(toForm(data))}
                  disabled={saving}
                  className="h-10 rounded-md px-4 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Repor
                </button>
              )}
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
