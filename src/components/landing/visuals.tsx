/**
 * Ilustrações da landing page, desenhadas em HTML/CSS/SVG com o aspeto real do produto.
 * Os convites são os modelos verdadeiros da plataforma; os nomes e dados são de exemplo.
 */

// QR Code ilustrativo (determinístico, para não haver diferenças entre servidor e browser)
const QR_SIZE = 25;

function buildQrCells(): boolean[][] {
  let seed = 11;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };

  const grid: boolean[][] = Array.from({ length: QR_SIZE }, () =>
    Array.from({ length: QR_SIZE }, () => next() > 0.52),
  );

  const finder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = row + r;
        const cc = col + c;
        if (rr < 0 || cc < 0 || rr >= QR_SIZE || cc >= QR_SIZE) continue;
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const ring = r === 0 || r === 6 || c === 0 || c === 6;
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[rr][cc] = inside && (ring || core);
      }
    }
  };
  finder(0, 0);
  finder(0, QR_SIZE - 7);
  finder(QR_SIZE - 7, 0);
  return grid;
}

const QR_CELLS = buildQrCells();

export function QrCode({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
      className={className}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR Code de exemplo"
    >
      <rect width={QR_SIZE} height={QR_SIZE} fill="#fff" />
      {QR_CELLS.flatMap((row, y) =>
        row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#221C1A" /> : null)),
      )}
    </svg>
  );
}

const CheckIcon = ({ className = 'h-5 w-5' }: { className?: string }) => (
  <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <circle cx="10" cy="10" r="8.5" />
    <path d="M6 10.5l2.6 2.6L14 7.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Leque de convites reais, com o ecrã de resposta do convidado e um aviso de entrada validada. */
export function HeroVisual() {
  return (
    <figure className="relative mx-auto w-full max-w-[540px]">
      <div className="relative h-[470px] sm:h-[600px]">
        {/* Brilho atrás do leque */}
        <div
          aria-hidden
          className="absolute left-1/2 top-[44%] h-[78%] w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-[#F6D5D2] via-[#F8E4D0] to-[#EBDDF3] opacity-80 blur-3xl"
        />

        {/* Convite de trás, à esquerda */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/landing/lilas-floral.webp"
          alt=""
          width={640}
          height={905}
          decoding="async"
          className="absolute left-0 top-12 w-[170px] -rotate-[9deg] rounded-sm shadow-[0_24px_50px_-26px_rgba(34,28,26,0.6)] ring-1 ring-black/5 sm:top-16 sm:w-[225px]"
        />
        {/* Convite de trás, à direita */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/landing/eucalipto-arco.webp"
          alt=""
          width={640}
          height={905}
          decoding="async"
          className="absolute right-0 top-14 w-[170px] rotate-[8deg] rounded-sm shadow-[0_24px_50px_-26px_rgba(34,28,26,0.6)] ring-1 ring-black/5 sm:top-20 sm:w-[225px]"
        />
        {/* Convite principal: o modelo Rosa Pêssego */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/landing/rosa-pessego.webp"
          alt="Convite de casamento do modelo Rosa Pêssego, com rosas aguareladas e moldura dourada"
          width={640}
          height={905}
          fetchPriority="high"
          className="absolute left-1/2 top-0 w-[225px] -translate-x-1/2 rounded-sm shadow-[0_34px_70px_-26px_rgba(34,28,26,0.7)] ring-1 ring-black/5 sm:w-[300px]"
        />

        {/* Ecrã de resposta do convidado */}
        <div className="absolute -bottom-2 right-0 w-[215px] rounded-2xl border border-hairline bg-white/95 p-4 shadow-[0_24px_50px_-22px_rgba(34,28,26,0.55)] backdrop-blur sm:bottom-2 sm:right-[-6px] sm:w-[250px] sm:p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand">Mariana &amp; Paulo</p>
          <p className="mt-2 font-display text-lg leading-snug text-ink">Olá, Ana. Vem celebrar connosco?</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[13px] font-medium">
            <span className="rounded-full bg-brand px-3 py-2 text-center text-white">Sim, vou</span>
            <span className="rounded-full border border-hairline bg-white px-3 py-2 text-center text-ink">Não posso</span>
          </div>
        </div>

        {/* Aviso de entrada validada */}
        <div className="absolute bottom-6 left-0 hidden items-center gap-2 rounded-full border border-hairline bg-white/95 py-2 pl-3 pr-4 shadow-[0_18px_40px_-20px_rgba(34,28,26,0.5)] backdrop-blur sm:bottom-12 sm:left-[-8px] sm:flex">
          <CheckIcon className="h-5 w-5 text-sage" />
          <span className="text-[13px] font-medium text-ink">Entrada validada · Ana Costa</span>
        </div>
      </div>
      <figcaption className="mt-5 text-center text-xs text-ink-soft">
        Modelos Rosa Pêssego, Lilás Floral e Eucalipto em Arco, e a página onde o convidado responde.
      </figcaption>
    </figure>
  );
}

/** Ecrã do protocolo à porta: o código do convite, o resultado e um convite já usado. */
export function CheckInVisual() {
  return (
    <div className="mx-auto w-full max-w-[440px]" aria-label="Exemplo de validação de convites à entrada">
      <div className="rounded-[1.75rem] border border-white/15 bg-white/[0.06] p-3 shadow-2xl backdrop-blur">
        <div className="rounded-[1.25rem] bg-paper p-5 text-ink">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brand">Validação de entrada</p>
          <p className="mt-1 font-display text-xl leading-tight">Mariana &amp; Paulo</p>
          <p className="mt-0.5 text-xs text-ink-soft">42 de 120 convidados já entraram</p>

          <div className="mt-4 grid grid-cols-3 gap-1.5 text-center text-[11px] font-medium">
            <span className="rounded-full bg-brand px-2 py-1.5 text-white">Código</span>
            <span className="rounded-full border border-hairline px-2 py-1.5 text-ink-soft">QR Code</span>
            <span className="rounded-full border border-hairline px-2 py-1.5 text-ink-soft">Lista</span>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <div className="flex-1 rounded-lg border border-hairline bg-white px-3 py-2.5 text-center font-mono text-lg tracking-[0.3em] text-ink">
              K7M-29X
            </div>
            <span className="rounded-lg bg-ink px-3 py-3 text-xs font-semibold text-paper">Procurar</span>
          </div>

          <div className="mt-4 rounded-xl border border-sage/40 bg-[#F1F6F1] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sage">
              <CheckIcon />
              Convite válido
            </div>
            <p className="mt-2 font-display text-2xl leading-tight">Ana Costa</p>
            <p className="mt-0.5 text-sm text-ink-soft">Mesa 4 · Confirmou presença</p>
            <span className="mt-3 block rounded-full bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white">
              Confirmar entrada
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-paper backdrop-blur">
        <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-[#F2C879]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="10" cy="10" r="8.5" />
          <path d="M10 5.5v5.5M10 14v.5" strokeLinecap="round" />
        </svg>
        <div>
          <p className="text-sm font-semibold">Pedro Oliveira · convite já utilizado</p>
          <p className="text-xs text-paper/65">Validado às 15h42. Não pode entrar outra vez.</p>
        </div>
      </div>
    </div>
  );
}
