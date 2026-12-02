/**
 * Valida o destino do parâmetro "next" do login: só caminhos internos.
 * Evita redirecionamentos abertos (por exemplo "//site-malicioso.com" ou "https://...").
 */
export function safeNextPath(value: string | null | undefined, fallback = '/dashboard'): string {
  if (!value) return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  return value;
}
