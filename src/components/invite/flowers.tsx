'use client';

import { useId, useMemo } from 'react';

/*
 * Flores desenhadas em SVG para a página do convite. Pintam-se com a cor de destaque do convite
 * escolhido (variável --ev-accent), por isso combinam com qualquer modelo. São decorativas: ficam
 * escondidas dos leitores de ecrã.
 */

const PETAL = 'M0 0 C -20 -8 -26 -40 -6 -54 C -2 -57 2 -57 6 -54 C 26 -40 20 -8 0 0 Z';
const LEAF = 'M0 0 C 10 -8 26 -8 38 0 C 26 8 10 8 0 0 Z';
const SAGE = '138 160 130';
/** Duas casas decimais: o servidor e o browser arredondam o seno de forma diferente na última casa. */
const round = (n: number) => Math.round(n * 100) / 100;

/** Uma flor aberta, tipo peónia: três coroas de pétalas e um miolo dourado. */
export function Bloom({ size = 120, tone = 0, className = '', style }: { size?: number; tone?: number; className?: string; style?: React.CSSProperties }) {
  const id = useId().replace(/:/g, '');
  // tone muda a mistura de branco: flores mais claras ou mais intensas no mesmo ramo
  const light = 0.55 + tone * 0.2;
  const rings = [
    { count: 9, scale: 1, rotate: 0, fill: `${id}-outer` },
    { count: 7, scale: 0.74, rotate: 20, fill: `${id}-mid` },
    { count: 6, scale: 0.48, rotate: 8, fill: `${id}-inner` },
  ];
  return (
    <svg aria-hidden width={size} height={size} viewBox="-64 -64 128 128" className={className} style={style}>
      <defs>
        <radialGradient id={`${id}-outer`} cx="50%" cy="100%" r="100%">
          <stop offset="0%" style={{ stopColor: 'rgb(var(--ev-accent))', stopOpacity: 0.95 }} />
          <stop offset="100%" style={{ stopColor: `rgb(255 255 255 / ${light})` }} />
        </radialGradient>
        <radialGradient id={`${id}-mid`} cx="50%" cy="100%" r="100%">
          <stop offset="0%" style={{ stopColor: 'rgb(var(--ev-accent))' }} />
          <stop offset="100%" style={{ stopColor: `rgb(255 240 244 / ${light - 0.1})` }} />
        </radialGradient>
        <radialGradient id={`${id}-inner`} cx="50%" cy="100%" r="90%">
          <stop offset="0%" style={{ stopColor: 'rgb(var(--ev-accent))' }} />
          <stop offset="100%" style={{ stopColor: 'rgb(var(--ev-accent) / 0.55)' }} />
        </radialGradient>
      </defs>
      {rings.map((ring) =>
        Array.from({ length: ring.count }, (_, i) => (
          <path
            key={`${ring.fill}-${i}`}
            d={PETAL}
            fill={`url(#${ring.fill})`}
            stroke="rgb(255 255 255 / 0.35)"
            strokeWidth={0.6}
            transform={`rotate(${ring.rotate + (360 / ring.count) * i}) scale(${ring.scale})`}
          />
        )),
      )}
      <circle r={7} fill="rgb(214 172 92)" />
      {Array.from({ length: 10 }, (_, i) => (
        <circle key={i} r={1.4} cx={round(Math.cos((i / 10) * Math.PI * 2) * 9)} cy={round(Math.sin((i / 10) * Math.PI * 2) * 9)} fill="rgb(184 137 59)" />
      ))}
    </svg>
  );
}

/** Um botão de flor fechado, para dar ritmo aos ramos. */
function Bud({ x, y, rotate, scale = 1 }: { x: number; y: number; rotate: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <path d="M0 0 C -9 -6 -9 -22 0 -30 C 9 -22 9 -6 0 0 Z" fill="rgb(var(--ev-accent) / 0.85)" />
      <path d="M0 0 C -6 -4 -10 -12 -8 -18 C -3 -12 0 -6 0 0 Z M0 0 C 6 -4 10 -12 8 -18 C 3 -12 0 -6 0 0 Z" fill={`rgb(${SAGE})`} />
    </g>
  );
}

/** Um raminho de folhas com botões, desenhado ao longo de uma curva. */
export function Sprig({ width = 220, flip = false, className = '', style }: { width?: number; flip?: boolean; className?: string; style?: React.CSSProperties }) {
  const leaves = [
    { x: 30, y: 62, r: -140 },
    { x: 52, y: 50, r: -30 },
    { x: 78, y: 44, r: -150 },
    { x: 104, y: 32, r: -20 },
    { x: 130, y: 30, r: -160 },
    { x: 154, y: 20, r: -25 },
  ];
  return (
    <svg aria-hidden width={width} height={width * 0.45} viewBox="0 0 220 100" className={className} style={{ transform: flip ? 'scaleX(-1)' : undefined, ...style }}>
      <path d="M6 82 C 60 70 120 40 196 12" fill="none" stroke={`rgb(${SAGE})`} strokeWidth={2.2} strokeLinecap="round" />
      {leaves.map((leaf, i) => (
        <path
          key={i}
          d={LEAF}
          transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r}) scale(${0.9 + (i % 3) * 0.12})`}
          fill={`rgb(${SAGE} / ${0.75 + (i % 2) * 0.2})`}
        />
      ))}
      <Bud x={196} y={12} rotate={60} />
      <Bud x={118} y={36} rotate={-20} scale={0.7} />
    </svg>
  );
}

/** Um arranjo de canto: duas flores, um botão e folhagem, para emoldurar o envelope ou uma secção. */
export function FloralCorner({ className = '', size = 260, mirror = false, rotate = 0 }: { className?: string; size?: number; mirror?: boolean; rotate?: number }) {
  const transform = [rotate ? `rotate(${rotate}deg)` : '', mirror ? 'scaleX(-1)' : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div aria-hidden className={`pointer-events-none absolute ${className}`} style={{ width: size, height: size, transform }}>
      <Sprig width={size * 0.95} className="absolute left-[4%] top-[34%] origin-left rotate-[28deg]" />
      <Sprig width={size * 0.8} className="absolute left-[30%] top-[2%] origin-left rotate-[78deg]" />
      <Bloom size={size * 0.5} className="absolute left-[2%] top-[4%] drop-shadow-[0_10px_18px_rgba(0,0,0,0.18)]" />
      <Bloom size={size * 0.32} tone={1} className="absolute left-[40%] top-[30%] drop-shadow-[0_8px_14px_rgba(0,0,0,0.15)]" />
    </div>
  );
}

/** Pétalas a cair devagar depois de abrir o envelope. Sem nada a cair se o utilizador pedir menos movimento. */
export function PetalRain({ count = 22, active }: { count?: number; active: boolean }) {
  const petals = useMemo(() => {
    // Sequência fixa: o mesmo desenho no servidor e no browser
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: count }, () => ({
      left: rnd() * 100,
      size: 10 + rnd() * 14,
      delay: rnd() * 6,
      duration: 7 + rnd() * 6,
      sway: 20 + rnd() * 50,
      spin: (rnd() > 0.5 ? 1 : -1) * (180 + rnd() * 360),
      tint: 0.55 + rnd() * 0.45,
    }));
  }, [count]);

  if (!active) return null;
  return (
    <div aria-hidden className="invite-petals pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {petals.map((p, i) => (
        <span
          key={i}
          className="invite-petal absolute top-[-6vh] block"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 1.3,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              '--sway': `${p.sway}px`,
              '--spin': `${p.spin}deg`,
              background: `radial-gradient(circle at 30% 30%, rgb(255 255 255 / 0.85), rgb(var(--ev-accent) / ${p.tint}) 70%)`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
