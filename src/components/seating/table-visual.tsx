import { Guest, Table, initials } from '@/lib/guests';

interface Seat {
  label: string;
  title: string;
  kind: 'guest' | 'plus' | 'free';
}

/** Um lugar por convidado, mais um por acompanhante, e o resto livres. */
export function seatsOf(table: Table): Seat[] {
  const seats: Seat[] = [];
  for (const guest of table.guests as Guest[]) {
    seats.push({ label: initials(guest), title: `${guest.firstName} ${guest.lastName}`.trim(), kind: 'guest' });
    if (guest.plusOne) seats.push({ label: '+', title: guest.plusOneName || 'Acompanhante', kind: 'plus' });
  }
  while (seats.length < table.capacity) seats.push({ label: '', title: 'Lugar livre', kind: 'free' });
  return seats.slice(0, Math.max(table.capacity, seats.length));
}

const seatFill = { guest: '#A83A5A', plus: '#D99AAB', free: '#FFFFFF' };

/**
 * Desenho da mesa vista de cima: redonda com cadeiras à volta,
 * retangular ou quadrada com cadeiras nos lados.
 */
export function TableVisual({ table, highlight }: { table: Table; highlight?: 'fits' | 'full' | null }) {
  const seats = seatsOf(table);
  const n = seats.length;
  const size = 168;
  const c = size / 2;
  const seatR = n > 12 ? 8 : 10;

  let positions: { x: number; y: number }[];
  let tableShape: React.ReactNode;
  const stroke = highlight === 'fits' ? '#4F6B55' : highlight === 'full' ? '#BE123C' : '#E8C4CF';
  const tableFill = highlight === 'fits' ? '#EEF3EF' : highlight === 'full' ? '#FFF1F2' : '#FCF4F5';

  if (table.shape === 'round') {
    const ring = c - seatR - 4;
    positions = seats.map((_, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { x: c + ring * Math.cos(angle), y: c + ring * Math.sin(angle) };
    });
    tableShape = <circle cx={c} cy={c} r={ring - seatR - 6} fill={tableFill} stroke={stroke} strokeWidth={2} />;
  } else {
    // Cadeiras distribuídas pelos quatro lados (retangular: mais nos lados compridos)
    const w = table.shape === 'square' ? 92 : 120;
    const h = table.shape === 'square' ? 92 : 64;
    const left = c - w / 2;
    const top = c - h / 2;
    const ratio = table.shape === 'square' ? 0.25 : w / (2 * (w + h));
    const perLong = Math.max(1, Math.round(n * ratio));
    const perShort = Math.max(0, Math.floor((n - 2 * perLong) / 2));
    const counts = [perLong, perShort, perLong, n - 2 * perLong - perShort];
    const gap = seatR + 6;
    positions = [];
    const spread = (count: number, from: number, length: number) =>
      Array.from({ length: count }, (_, i) => from + ((i + 1) * length) / (count + 1));
    spread(counts[0], left, w).forEach((x) => positions.push({ x, y: top - gap }));
    spread(counts[1], top, h).forEach((y) => positions.push({ x: left + w + gap, y }));
    spread(counts[2], left, w).reverse().forEach((x) => positions.push({ x, y: top + h + gap }));
    spread(counts[3], top, h).reverse().forEach((y) => positions.push({ x: left - gap, y }));
    tableShape = <rect x={left} y={top} width={w} height={h} rx={8} fill={tableFill} stroke={stroke} strokeWidth={2} />;
  }

  const occupied = seats.filter((s) => s.kind !== 'free').length;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full max-w-[168px]" role="img" aria-label={`${table.name}: ${occupied} de ${table.capacity} lugares ocupados`}>
      {tableShape}
      <text x={c} y={c - 2} textAnchor="middle" className="fill-ink" style={{ font: '600 15px var(--font-display, Georgia)' }}>
        {occupied}/{table.capacity}
      </text>
      <text x={c} y={c + 13} textAnchor="middle" className="fill-ink-soft" style={{ font: '9px var(--font-sans, sans-serif)' }}>
        lugares
      </text>
      {seats.map((seat, i) => (
        <g key={i}>
          <title>{seat.title}</title>
          <circle
            cx={positions[i]?.x}
            cy={positions[i]?.y}
            r={seatR}
            fill={seatFill[seat.kind]}
            stroke={seat.kind === 'free' ? '#D6C7B4' : 'none'}
            strokeWidth={1.5}
            strokeDasharray={seat.kind === 'free' ? '3 2' : undefined}
          />
          {seat.kind === 'guest' && (
            <text x={positions[i]?.x} y={(positions[i]?.y ?? 0) + 3} textAnchor="middle" fill="#fff" style={{ font: `600 ${seatR - 2}px sans-serif` }}>
              {seat.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
