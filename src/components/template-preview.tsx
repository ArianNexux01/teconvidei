'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api } from '@/lib/api';
import { TEMPLATE_PAGE, renderTemplateSample } from '@/lib/template-sample';

/** Miniatura do modelo: a imagem pré-gerada, ou as cores do modelo se ainda não existir. */
export function TemplateThumb({
  name,
  displayName,
  colors = [],
  className = '',
}: {
  name: string;
  displayName: string;
  colors?: string[];
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`flex flex-col overflow-hidden ${className}`} aria-hidden>
        {(colors.length > 0 ? colors : ['#e5e7eb']).map((color) => (
          <div key={color} className="flex-1" style={{ backgroundColor: color }} />
        ))}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/templates/${name}.png`}
      alt={`Pré-visualização do modelo ${displayName}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover object-top ${className}`}
    />
  );
}

/** O convite pode ampliar-se acima do tamanho A4 (96 dpi) para ser lido com conforto. */
const MAX_SCALE = 1.4;

/** O convite A4 desenhado num iframe, reduzido para caber na largura disponível. */
function ScaledPage({ html, title }: { html: string; title: string }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;

    const update = () => setScale(Math.min(element.clientWidth / TEMPLATE_PAGE.width, MAX_SCALE));
    update();

    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapper} className="w-full overflow-hidden" style={{ height: TEMPLATE_PAGE.height * scale }}>
      <iframe
        title={title}
        srcDoc={html}
        // Sem scripts: o HTML do modelo pode ter sido escrito por um administrador
        sandbox=""
        style={{
          width: TEMPLATE_PAGE.width,
          height: TEMPLATE_PAGE.height,
          border: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          background: 'white',
          boxShadow: '0 2px 12px rgba(0,0,0,0.25)',
        }}
      />
    </div>
  );
}

/**
 * Vista grande do convite, com dados de exemplo. Recebe o HTML (por exemplo, o que está a ser
 * editado) ou só o nome do modelo, e nesse caso vai buscá-lo à API.
 */
export function TemplatePreviewDialog({
  title,
  name,
  html,
  onClose,
}: {
  title: string;
  name?: string;
  html?: string;
  onClose: () => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);

  const { data, isLoading, isError } = useQuery<{ htmlContent: string }>({
    queryKey: ['template-html', name],
    enabled: !html && !!name,
    queryFn: async () => (await api.get(`/admin/templates/by-name/${name}`)).data,
    staleTime: 5 * 60 * 1000,
  });

  const source = html ?? data?.htmlContent;

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Pré-visualização: ${title}`}
        className="min-h-full w-full max-w-[min(96vw,1180px)] bg-gray-100 px-3 pb-4 sm:my-4 sm:min-h-0 sm:rounded-lg sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 -mx-3 mb-3 flex items-center justify-between gap-3 bg-gray-100 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:static sm:mx-0 sm:gap-4 sm:px-0 sm:pb-0 sm:pt-0">
          <div className="min-w-0">
            <h2 className="break-words text-base font-semibold text-gray-900 sm:text-lg">{title}</h2>
            <p className="text-xs text-gray-600">Exemplo com dados fictícios. O QR Code é ilustrativo.</p>
          </div>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-gray-700 hover:bg-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {source ? (
          <ScaledPage html={renderTemplateSample(source)} title={`Convite ${title}`} />
        ) : isError ? (
          <p role="alert" className="py-10 text-center text-sm text-red-700">
            Não foi possível carregar este modelo.
          </p>
        ) : (
          <p className="py-10 text-center text-sm text-gray-600">{isLoading || name ? 'A carregar...' : 'Sem conteúdo para mostrar.'}</p>
        )}
      </div>
    </div>
  );
}
