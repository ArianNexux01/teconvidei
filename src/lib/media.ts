const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

/** As fotos são servidas pela API (/media/...): devolve o endereço completo. */
export function mediaUrl(url: string | null | undefined): string {
  if (!url) return '';
  return url.startsWith('/') ? `${API_URL}${url}` : url;
}

/** Endereço da API para pedidos feitos pelo servidor do Next (pode ser interno, na rede Docker). */
export function serverApiUrl(): string {
  return process.env.API_INTERNAL_URL || API_URL;
}
