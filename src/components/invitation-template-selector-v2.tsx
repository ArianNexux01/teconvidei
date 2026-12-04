'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ZoomIn } from 'lucide-react';
import { api } from '@/lib/api';
import { TemplatePreviewDialog } from '@/components/template-preview';

interface TemplateInfo {
  name: string;
  displayName: string;
  description: string | null;
  category: string | null;
  colors: string[];
  tags: string[];
}

const CATEGORY_LABEL: Record<string, string> = {
  romantic: 'Romântico',
  rustic: 'Rústico',
  classic: 'Clássico',
  modern: 'Moderno',
  botanical: 'Botânico',
  minimalist: 'Minimalista',
  vintage: 'Vintage',
  boho: 'Boho',
  tropical: 'Tropical',
  african: 'Africano',
  elegant: 'Elegante',
};

// Usado se a API não responder: os modelos de origem, só com o essencial
const FALLBACK: TemplateInfo[] = [
  { name: 'floral-elegante', displayName: 'Floral Elegante', description: null, category: 'romantic', colors: ['#f5f1e8', '#c4b5a0', '#8b7355'], tags: [] },
  { name: 'rustico', displayName: 'Rústico', description: null, category: 'rustic', colors: ['#f4ebe0', '#8b6f47', '#5a4a3a'], tags: [] },
  { name: 'classico', displayName: 'Clássico Sofisticado', description: null, category: 'classic', colors: ['#1a1a1a', '#d4af37', '#b8945f'], tags: [] },
  { name: 'moderno', displayName: 'Moderno', description: null, category: 'modern', colors: ['#00b894', '#00cec9', '#2d3436'], tags: [] },
  { name: 'botanico', displayName: 'Botânico', description: null, category: 'botanical', colors: ['#e8f5e9', '#66bb6a', '#2e7d32'], tags: [] },
];

interface InvitationTemplateSelectorProps {
  selectedTemplate?: string;
  onTemplateSelect: (templateId: string) => void;
}

/** Pré-visualização A4 do modelo, com as cores dele se a imagem não existir. */
function Thumbnail({ template }: { template: TemplateInfo }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col" aria-hidden>
        {template.colors.map((color) => (
          <div key={color} className="flex-1" style={{ backgroundColor: color }} />
        ))}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/templates/${template.name}.png`}
      alt={`Pré-visualização do modelo ${template.displayName}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover object-top"
    />
  );
}

export function InvitationTemplateSelectorV2({
  selectedTemplate = 'floral-elegante',
  onTemplateSelect,
}: InvitationTemplateSelectorProps) {
  const [category, setCategory] = useState<string>('all');
  const [previewing, setPreviewing] = useState<TemplateInfo | null>(null);

  const { data, isLoading } = useQuery<TemplateInfo[]>({
    queryKey: ['invitation-templates'],
    queryFn: async () => (await api.get('/admin/templates/active')).data,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const templates = data && data.length > 0 ? data : FALLBACK;

  const categories = useMemo(() => {
    const present = new Set(templates.map((t) => t.category).filter(Boolean) as string[]);
    return ['all', ...Array.from(present)];
  }, [templates]);

  const visible = category === 'all' ? templates : templates.filter((t) => t.category === category);

  return (
    <div className="w-full">
      <div className="mb-4">
        <h3 className="mb-1 text-lg font-semibold">Escolha o modelo do convite</h3>
        <p className="text-sm text-gray-600">
          {templates.length} modelos. Selecione o que melhor representa o estilo do seu evento.
        </p>
      </div>

      <div
        className="mb-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label="Filtrar por estilo"
      >
        {categories.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={category === value}
            onClick={() => setCategory(value)}
            className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm sm:min-h-0 ${
              category === value ? 'border-brand bg-sand font-medium text-brand' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
            }`}
          >
            {value === 'all' ? 'Todos' : CATEGORY_LABEL[value] ?? value}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-500">A carregar modelos...</p>
      ) : (
        <div role="radiogroup" aria-label="Modelo do convite" className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
          {visible.map((template) => {
            const isSelected = selectedTemplate === template.name;

            return (
              <div key={template.name} className="relative min-w-0">
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onTemplateSelect(template.name)}
                className={`group block w-full overflow-hidden rounded-lg border bg-white text-left transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
                  isSelected ? 'border-brand ring-2 ring-brand' : 'border-gray-200 hover:shadow-md'
                }`}
              >
                <div className="relative aspect-[210/297] bg-gray-100">
                  <Thumbnail template={template} />
                  {isSelected && (
                    <span className="absolute right-1.5 top-1.5 flex h-7 w-7 sm:right-2 sm:top-2 items-center justify-center rounded-full bg-brand text-white shadow">
                      <Check className="h-4 w-4" aria-hidden />
                    </span>
                  )}
                </div>
                <div className="p-2.5 sm:p-3">
                  <p className="break-words text-sm font-medium leading-snug text-gray-900 sm:text-base">{template.displayName}</p>
                  {template.category && (
                    <p className="mt-0.5 text-xs text-gray-500">{CATEGORY_LABEL[template.category] ?? template.category}</p>
                  )}
                </div>
              </button>
              {/* Fora do botão do modelo: um botão dentro de outro não é válido */}
              <button
                type="button"
                onClick={() => setPreviewing(template)}
                aria-label={`Ampliar a pré-visualização de ${template.displayName}`}
                className="absolute left-1.5 top-1.5 flex h-10 w-10 sm:left-2 sm:top-2 items-center justify-center rounded-full bg-white/95 text-gray-800 shadow hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <ZoomIn className="h-5 w-5" aria-hidden />
              </button>
              </div>
            );
          })}
        </div>
      )}

      {previewing && (
        <TemplatePreviewDialog title={previewing.displayName} name={previewing.name} onClose={() => setPreviewing(null)} />
      )}
    </div>
  );
}
