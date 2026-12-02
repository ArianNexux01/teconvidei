/**
 * Pré-visualização de modelos de convite no browser: substitui as variáveis {{...}} por dados de
 * exemplo, tal como o backend faz (invitation-template-renderer.ts) com os dados reais.
 */

const QR_SIZE = 25;

/** QR Code ilustrativo (não é legível), só para ocupar o lugar certo na pré-visualização. */
function sampleQrDataUrl(): string {
  let seed = 11;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const grid = Array.from({ length: QR_SIZE }, () => Array.from({ length: QR_SIZE }, () => next() > 0.52));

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

  const cells = grid
    .flatMap((row, y) => row.map((on, x) => (on ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '')))
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${QR_SIZE} ${QR_SIZE}" shape-rendering="crispEdges"><rect width="${QR_SIZE}" height="${QR_SIZE}" fill="#fff"/><g fill="#111">${cells}</g></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SAMPLE: Record<string, string> = {
  guestName: 'Ana Costa',
  coupleName1: 'Mariana',
  coupleName2: 'Paulo',
  initials: 'MP',
  dayOfWeek: 'Sábado',
  dayNumber: '20',
  monthName: 'Março',
  monthYear: 'Março de 2027',
  year: '2027',
  ceremonyTime: '15:00',
  ceremonyVenue: 'Igreja de São Paulo',
  ceremonyAddress: 'Rua da Missão, 120, Luanda',
  ceremonyGoogleMapsLink: '#',
  receptionTime: '18:00',
  receptionVenue: 'Salão Jardim das Acácias',
  receptionAddress: 'Avenida 4 de Fevereiro, 45, Luanda',
  receptionGoogleMapsLink: '#',
  customMessage: 'Será uma honra partilhar este dia tão especial convosco.',
  dressCode: 'Traje social',
  rsvpUrl: '#',
  inviteCode: 'K7M-29X',
  parent1Name1: '',
  parent1Name2: '',
  parent2Name1: '',
  parent2Name2: '',
  nameLength: 'short',
  textLength: 'short',
};

/** Devolve o HTML do modelo com dados de exemplo, pronto para um iframe (srcDoc). */
export function renderTemplateSample(html: string): string {
  const values: Record<string, string> = { ...SAMPLE, qrcodeDataUrl: sampleQrDataUrl() };

  let out = html;
  for (const [key, value] of Object.entries(values)) {
    out = out.split(`{{${key}}}`).join(value);
  }

  // {{#if nome}}...{{/if}}: mostra o bloco só se a variável tiver conteúdo
  out = out.replace(/\{\{#if (\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, name: string, content: string) => {
    const value = values[name];
    return value !== undefined && value !== '' && value !== '#' ? content : '';
  });

  // Sem nomes dos pais, esconde o bloco (como no envio real)
  if (out.includes('</head>')) {
    out = out.replace('</head>', () => '<style>.parents{display:none !important}</style></head>');
  }
  return out;
}

export const TEMPLATE_PAGE = { width: 794, height: 1123 } as const;
