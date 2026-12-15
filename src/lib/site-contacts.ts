/** Contactos oficiais do site. São editados no painel (Administração > Configurações). */
export interface SiteContacts {
  whatsapp: string | null;
  phone: string | null;
  email: string | null;
  facebookUrl: string | null;
  facebookName: string | null;
  instagramUrl: string | null;
  instagramHandle: string | null;
}

/** Usado se a API não responder: o site mostra sempre um contacto. */
export const FALLBACK_CONTACTS: SiteContacts = {
  whatsapp: '244958639746',
  phone: '244958639746',
  email: null,
  facebookUrl: 'https://www.facebook.com/convideite',
  facebookName: 'Convideite',
  instagramUrl: null,
  instagramHandle: null,
};

const WHATSAPP_TEXT = 'Olá! Vim pelo site convideite.com e gostava de saber mais.';

/** 244958639746 -> +244 958 639 746 */
export function formatPhone(digits: string): string {
  if (digits.startsWith('244') && digits.length === 12) {
    return `+244 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  return `+${digits}`;
}

export const whatsappUrl = (digits: string) => `https://wa.me/${digits}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;

export async function getSiteContacts(): Promise<SiteContacts> {
  const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
  try {
    const res = await fetch(`${api}/site/contacts`, {
      // Uma alteração no painel aparece no site em até um minuto
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return FALLBACK_CONTACTS;
    return { ...FALLBACK_CONTACTS, ...((await res.json()) as Partial<SiteContacts>) };
  } catch {
    return FALLBACK_CONTACTS;
  }
}

export type ContactKind = 'whatsapp' | 'phone' | 'email' | 'instagram' | 'facebook';

export interface ContactLink {
  kind: ContactKind;
  title: string;
  detail: string;
  action: string;
  href: string;
  external: boolean;
}

/** Os contactos preenchidos, pela ordem em que aparecem no site. */
export function contactLinks(c: SiteContacts): ContactLink[] {
  const links: ContactLink[] = [];
  if (c.whatsapp) {
    links.push({ kind: 'whatsapp', title: 'WhatsApp', detail: formatPhone(c.whatsapp), action: 'Enviar mensagem', href: whatsappUrl(c.whatsapp), external: true });
  }
  if (c.phone) {
    links.push({ kind: 'phone', title: 'Telefone', detail: formatPhone(c.phone), action: 'Ligar agora', href: `tel:+${c.phone}`, external: false });
  }
  if (c.email) {
    links.push({ kind: 'email', title: 'Email', detail: c.email, action: 'Escrever email', href: `mailto:${c.email}`, external: false });
  }
  if (c.instagramUrl) {
    links.push({ kind: 'instagram', title: 'Instagram', detail: c.instagramHandle ? `@${c.instagramHandle}` : 'Instagram', action: 'Seguir no Instagram', href: c.instagramUrl, external: true });
  }
  if (c.facebookUrl) {
    links.push({ kind: 'facebook', title: 'Facebook', detail: c.facebookName || 'Facebook', action: 'Visitar a página', href: c.facebookUrl, external: true });
  }
  return links;
}
