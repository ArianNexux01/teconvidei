import type { CSSProperties } from 'react';

interface ThemeText {
  fontFamily: string;
  color: string;
  fontStyle: string;
  fontWeight: string;
  textTransform: string;
  letterSpacing: string;
}

/** O aspeto do convite escolhido, como a API o devolve (cores em rgb()). */
export interface EventTheme {
  fontLinks: string[];
  background: string;
  isDark: boolean;
  names: ThemeText;
  body: ThemeText;
  label: ThemeText;
  accent: string;
  backdropVersion: string;
}

/** "rgb(12, 34, 56)" passa a "12 34 56", o formato das variáveis --ev-*. */
function channels(color: string, fallback: string): string {
  const parts = color.match(/\d+(\.\d+)?/g);
  return parts && parts.length >= 3 ? parts.slice(0, 3).map((n) => Math.round(Number(n))).join(' ') : fallback;
}

function isLight(color: string): boolean {
  const [r, g, b] = channels(color, '0 0 0').split(' ').map(Number);
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

/** Variáveis CSS que vestem a página com as cores e as letras do convite. */
export function themeStyle(theme: EventTheme): CSSProperties {
  return {
    '--ev-bg': channels(theme.background, '251 247 242'),
    '--ev-ink': channels(theme.body.color, '34 28 26'),
    '--ev-names': channels(theme.names.color, '34 28 26'),
    '--ev-accent': channels(theme.accent, '168 58 90'),
    '--ev-label': channels(theme.label.color, '168 58 90'),
    '--ev-on-accent': isLight(theme.accent) ? '34 28 26' : '255 255 255',
    // Cartões: véu branco sobre convites claros, um vidro quase transparente sobre os escuros
    '--ev-card': '255 255 255',
    '--ev-card-alpha': theme.isDark ? '0.06' : '0.6',
    '--ev-font-display': theme.names.fontFamily,
    '--ev-font-body': theme.body.fontFamily,
    '--ev-font-label': theme.label.fontFamily,
    '--ev-names-style': theme.names.fontStyle,
    '--ev-names-weight': theme.names.fontWeight,
    '--ev-names-transform': theme.names.textTransform,
    '--ev-names-spacing': theme.names.letterSpacing,
    '--ev-label-transform': theme.label.textTransform,
    '--ev-label-spacing': theme.label.letterSpacing,
    '--ev-label-weight': theme.label.fontWeight,
    '--ev-title-scale': theme.names.textTransform === 'uppercase' ? '0.68' : '1',
    colorScheme: theme.isDark ? 'dark' : 'light',
  } as CSSProperties;
}

/**
 * Tamanho dos nomes no cartão, em cqw (percentagem da largura do cartão). Encolhe com o nome mais
 * comprido para nunca sair da área de texto; letras maiúsculas e espaçadas ocupam mais.
 */
export function namesFontSize(theme: EventTheme, ...names: (string | null | undefined)[]): number {
  const longest = Math.max(1, ...names.map((n) => (n ?? '').trim().length));
  const perChar = theme.names.textTransform === 'uppercase' ? 0.8 : 0.5;
  return Math.round(Math.min(13, 64 / (longest * perChar)) * 10) / 10;
}
