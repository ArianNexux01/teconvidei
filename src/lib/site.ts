/** Endereço público do site, usado em links absolutos (SEO, partilha, calendário). */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.FRONTEND_URL ||
  (process.env.NODE_ENV === 'production' ? 'https://convideite.com' : 'http://localhost:3000')
).replace(/\/$/, '');

export const SITE_NAME = 'Te Convidei';

/** Como as pessoas escrevem a marca ao pesquisar (o domínio é convideite.com). */
export const SITE_ALTERNATE_NAMES = ['Convideite', 'convideite.com', 'TeConvidei'];

export const SITE_DESCRIPTION =
  'Convites digitais e impressos com QR Code, confirmação de presença online, mesas, galeria de fotos e validação da entrada no telemóvel. Para casamentos e outros eventos em Angola. Comece grátis.';

/** Campos de Open Graph comuns. O Next substitui o openGraph do layout pelo da página, não os junta. */
export const BASE_OPEN_GRAPH = { type: 'website' as const, locale: 'pt_AO', siteName: 'Te Convidei' };

export const BRAND_COLOR = '#A83A5A';
export const PAPER_COLOR = '#FBF7F2';

/** Serializa JSON-LD para um <script>, sem permitir fechar a tag a partir dos dados. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, '\u003c') };
}
