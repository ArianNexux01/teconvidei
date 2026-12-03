/** Pétala decorativa para os fundos em rosa (cabeçalhos do painel). */
export function Petal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden fill="currentColor">
      <path d="M100 10c30 35 60 55 60 95a60 60 0 0 1-120 0c0-40 30-60 60-95Z" />
    </svg>
  );
}

/** Classes do cabeçalho rosado, partilhadas pelas páginas do painel. */
export const softHeroClass =
  'relative overflow-hidden rounded-[2rem] border border-blush-deep/60 bg-gradient-to-br from-blush-soft via-white to-blush';
