import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  KeyRound,
  Camera,
  Globe,
  Mail,
  MessageCircle,
  Facebook,
  Instagram,
  Phone,
  Palette,
  ScanLine,
  Smartphone,
  Sparkles,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import { HeroVisual, CheckInVisual } from '@/components/landing/visuals';
import { WhatsAppButton } from '@/components/landing/whatsapp-button';
import { contactLinks, getSiteContacts, type ContactKind } from '@/lib/site-contacts';
import { BASE_OPEN_GRAPH, SITE_ALTERNATE_NAMES, SITE_DESCRIPTION, SITE_NAME, SITE_URL, jsonLd } from '@/lib/site';

// O canónico fica só nesta página: no layout seria herdado por todas as outras
export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: {
    ...BASE_OPEN_GRAPH,
    url: '/',
    title: 'Te Convidei | Convites e confirmações para o seu evento',
    description: SITE_DESCRIPTION,
  },
};

interface Plan {
  code: string;
  name: string;
  description: string | null;
  priceKz: number;
  maxGuests: number | null;
  features: string[];
}

// Valores usados se a API não responder. Os preços reais vêm de GET /plans.
const FALLBACK_PLANS: Plan[] = [
  { code: 'FREE', name: 'Gratuito', description: 'Para começar a organizar o seu evento.', priceKz: 0, maxGuests: 50, features: ['Até 50 convidados', 'Convites digitais com QR Code', 'Confirmação de presença online', 'Mesas e orçamento'] },
  { code: 'ESSENTIAL', name: 'Essencial', description: 'Tudo o que precisa para um evento de média dimensão.', priceKz: 15000, maxGuests: 200, features: ['Até 200 convidados', 'Convites digitais com QR Code', 'Confirmação de presença online', 'Mesas e orçamento'] },
  { code: 'COMPLETE', name: 'Completo', description: 'Sem limites de convidados nem de fotos.', priceKz: 35000, maxGuests: null, features: ['Convidados ilimitados', 'Convites digitais com QR Code', 'Confirmação de presença online', 'Mesas e orçamento'] },
];

async function getPlans(): Promise<Plan[]> {
  const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
  try {
    const res = await fetch(`${api}/plans`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return FALLBACK_PLANS;
    const plans = (await res.json()) as Plan[];
    return Array.isArray(plans) && plans.length > 0 ? plans : FALLBACK_PLANS;
  } catch {
    return FALLBACK_PLANS;
  }
}

function formatKz(value: number): string {
  if (value === 0) return 'Grátis';
  return `${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Kz`;
}

const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-paper';

const primaryButton = `inline-flex items-center justify-center gap-2 rounded-full bg-brand px-7 py-3.5 text-sm font-semibold text-white shadow-[0_12px_28px_-12px_rgba(168,58,90,0.7)] transition-all hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-[0_16px_32px_-12px_rgba(168,58,90,0.75)] ${focus}`;

const outlineButton = `inline-flex items-center justify-center gap-2 rounded-full border border-ink/80 px-7 py-3.5 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper ${focus}`;

const eyebrow = 'text-xs font-semibold uppercase tracking-[0.2em] text-brand';

// Reveal ao carregar; desligado para quem pede menos movimento
const reveal = 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700 motion-safe:fill-mode-both';

const TRUST = [
  { icon: Users, text: 'Os convidados não precisam de conta' },
  { icon: Palette, text: '40 modelos de convite' },
  { icon: Wallet, text: 'Pagamento único por evento' },
];

const CHANNELS = [
  { icon: Mail, text: 'Convite por email e SMS' },
  { icon: ClipboardCheck, text: 'Confirmação online' },
  { icon: ScanLine, text: 'Entrada por QR Code ou código' },
  { icon: Users, text: 'Mesas e orçamento' },
];

const SHOWCASE = [
  { name: 'Pêssego Dourado', style: 'Aguarela e ouro', file: 'pessego-dourado' },
  { name: 'Damasco Salva', style: 'Ornamental', file: 'damasco-salva' },
  { name: 'Rosas Bordô', style: 'Gala', file: 'rosas-bordo' },
  { name: 'Marinho e Rosa', style: 'Romântico', file: 'marinho-rosa' },
  { name: 'Ramos Dourados', style: 'Minimalista', file: 'ramos-dourados' },
  { name: 'Videira Lavanda', style: 'Delicado', file: 'videira-lavanda' },
];

const STEPS = [
  {
    icon: Users,
    title: 'Crie o evento e a lista',
    text: 'Adicione os convidados um a um ou importe uma lista em CSV. Cada convidado fica com o seu convite, o seu QR Code e um código curto.',
  },
  {
    icon: Mail,
    title: 'Envie os convites',
    text: 'Por email, com o convite em PDF no modelo que escolheu, e por SMS, com o código e o link para responder.',
  },
  {
    icon: ClipboardCheck,
    title: 'Acompanhe as respostas',
    text: 'Veja quem aceitou, quem recusou e quem ainda não respondeu. Fica registado quem leva acompanhante e as restrições alimentares.',
  },
  {
    icon: ScanLine,
    title: 'Valide a entrada',
    text: 'À porta, o protocolo lê o QR Code ou escreve o código que o convidado recebeu. Cada convite só entra uma vez.',
  },
];

const FEATURES = [
  { icon: Palette, title: 'Convites digitais', text: '40 modelos de convite em PDF, do clássico ao africano, com os nomes do casal e o QR Code de cada convidado.' },
  { icon: ClipboardCheck, title: 'Confirmação de presença', text: 'O convidado responde por um link, sem criar conta. Aceita, recusa e indica se leva acompanhante.' },
  { icon: KeyRound, title: 'Entrada sem conta', text: 'O casal dá um código ao protocolo, que abre a lista e o leitor de QR Code sem precisar de conta.' },
  { icon: Users, title: 'Mesas', text: 'Distribua os convidados pelas mesas e peça uma sugestão de arranjo por grupo familiar.' },
  { icon: Wallet, title: 'Orçamento', text: 'Registe o valor previsto, o gasto e o pago por categoria, e consulte o resumo a qualquer momento.' },
  { icon: Camera, title: 'Galeria colaborativa', text: 'Os convidados enviam fotos com o código do convite. Os noivos aprovam antes de ficarem visíveis.' },
  { icon: Globe, title: 'Página do evento', text: 'Uma página pública com os detalhes, os mapas e a galeria, num endereço à escolha do casal.' },
  { icon: Store, title: 'Fornecedores', text: 'Encontre profissionais, envie pedidos de contrato e converse com eles na própria plataforma.' },
];

const COMING_SOON = [
  'Lista de presentes para os convidados',
  'Cronograma de tarefas',
];

const DOOR_POINTS = [
  'O casal cria um código e entrega-o ao protocolo, sem conta',
  'O convidado mostra o QR Code ou diz o código que recebeu por SMS ou email',
  'Um convite já usado é recusado, com a hora da primeira entrada',
];

const FAQ = [
  {
    q: 'Os convidados precisam de criar conta?',
    a: 'Não. Recebem o convite por email ou SMS e respondem através de um link pessoal. Só quem organiza o evento tem conta.',
  },
  {
    q: 'Como funciona a validação à entrada?',
    a: 'O casal cria um código na plataforma e entrega-o a quem recebe os convidados. Com esse código, sem conta, o protocolo vê a lista de convidados e lê o QR Code. Se o convidado não tiver o QR à mão, basta dizer o código curto do convite, que recebeu por email e SMS. Se o convite já tiver sido usado, a plataforma avisa.',
  },
  {
    q: 'Como se paga?',
    a: 'Por Multicaixa Express ou por Referência Multicaixa, num único pagamento por evento. Não há mensalidades. Se mudar para um plano superior mais tarde, paga apenas a diferença.',
  },
  {
    q: 'O que acontece se ultrapassar o limite de convidados do plano?',
    a: 'Não consegue adicionar mais convidados até mudar de plano. Os que já adicionou e os convites já enviados continuam a funcionar.',
  },
  {
    q: 'Serve para eventos que não sejam casamentos?',
    a: 'Hoje a plataforma está pensada para casamentos. Aniversários e eventos de empresa estão previstos.',
  },
];

const CONTACT_STYLE: Record<ContactKind, { icon: typeof Phone; tone: string }> = {
  whatsapp: { icon: MessageCircle, tone: 'bg-[#25D366] text-white' },
  phone: { icon: Phone, tone: 'bg-brand text-white' },
  email: { icon: Mail, tone: 'bg-ink text-paper' },
  instagram: { icon: Instagram, tone: 'bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white' },
  facebook: { icon: Facebook, tone: 'bg-[#1877F2] text-white' },
};

const CONTACT_GRID: Record<number, string> = {
  1: 'max-w-xs',
  2: 'max-w-2xl sm:grid-cols-2',
  3: 'max-w-4xl sm:grid-cols-3',
  4: 'max-w-5xl sm:grid-cols-2 lg:grid-cols-4',
  5: 'max-w-6xl sm:grid-cols-2 lg:grid-cols-5',
};

export default async function HomePage() {
  const [plans, contacts] = await Promise.all([getPlans(), getSiteContacts()]);
  const contactItems = contactLinks(contacts);
  const sameAs = [contacts.facebookUrl, contacts.instagramUrl].filter((url): url is string => Boolean(url));
  const highlighted = plans.length >= 3 ? plans[1].code : null;

  // Dados estruturados: a organização, o site, o serviço com os preços e as perguntas frequentes
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: SITE_ALTERNATE_NAMES,
        url: SITE_URL,
        logo: `${SITE_URL}/images/logo.png`,
        ...(sameAs.length ? { sameAs } : {}),
        contactPoint: {
          '@type': 'ContactPoint',
          ...(contacts.phone || contacts.whatsapp ? { telephone: `+${contacts.phone || contacts.whatsapp}` } : {}),
          ...(contacts.email ? { email: contacts.email } : {}),
          contactType: 'customer service',
          areaServed: 'AO',
          availableLanguage: ['Portuguese'],
        },
        areaServed: { '@type': 'Country', name: 'Angola' },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: SITE_NAME,
        alternateName: SITE_ALTERNATE_NAMES,
        url: SITE_URL,
        inLanguage: 'pt-AO',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'SoftwareApplication',
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Web',
        inLanguage: 'pt-AO',
        publisher: { '@id': `${SITE_URL}/#organization` },
        offers: plans.map((plan) => ({
          '@type': 'Offer',
          name: plan.name,
          description: plan.description ?? undefined,
          price: plan.priceKz,
          priceCurrency: 'AOA',
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData)} />
      {/* Cabeçalho */}
      <header className="sticky top-0 z-50 border-b border-hairline/80 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8">
          <Link href="/" className={`rounded-sm ${focus}`} aria-label="Te Convidei, página inicial">
            <Image src="/images/logo.png" alt="Te Convidei" width={150} height={39} priority />
          </Link>

          <nav aria-label="Principal" className="hidden items-center gap-8 text-sm text-ink-soft md:flex">
            <a href="#modelos" className={`rounded-sm hover:text-ink ${focus}`}>Modelos</a>
            <a href="#como-funciona" className={`rounded-sm hover:text-ink ${focus}`}>Como funciona</a>
            <a href="#funcionalidades" className={`rounded-sm hover:text-ink ${focus}`}>Funcionalidades</a>
            <a href="#precos" className={`rounded-sm hover:text-ink ${focus}`}>Preços</a>
            <a href="#perguntas" className={`rounded-sm hover:text-ink ${focus}`}>Perguntas</a>
            {contactItems.length > 0 && (
              <a href="#contactos" className={`rounded-sm hover:text-ink ${focus}`}>Contactos</a>
            )}
          </nav>

          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/auth/login" className={`rounded-sm px-2 py-2 text-sm font-medium hover:text-brand ${focus}`}>
              Entrar
            </Link>
            <Link href="/auth/register" className={`${primaryButton} !px-5 !py-2.5`}>
              Criar conta
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -left-32 -top-24 h-[28rem] w-[28rem] rounded-full bg-[#F7D9D4] opacity-70 blur-3xl" />
            <div className="absolute -right-24 top-10 h-[26rem] w-[26rem] rounded-full bg-[#EADCF2] opacity-60 blur-3xl" />
            <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-[#F8E7CF] opacity-60 blur-3xl" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-16 pt-12 sm:px-8 md:pb-24 md:pt-16 lg:grid-cols-12 lg:gap-8 lg:pt-20">
            <div className={`lg:col-span-6 ${reveal}`}>
              <p className="inline-flex items-center gap-2 rounded-full border border-hairline bg-white/80 px-4 py-1.5 text-xs font-medium text-ink-soft shadow-sm backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
                Convites, confirmações e entrada num só lugar
              </p>
              <h1 className="mt-6 text-balance font-display text-[2.6rem] leading-[1.04] tracking-tight sm:text-5xl lg:text-[3.6rem]">
                Saiba <span className="italic text-brand">quem vem</span> ao seu casamento e receba cada convidado à porta.
              </h1>
              <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-ink-soft">
                Envie convites com QR Code por email e SMS, receba as confirmações online, organize as mesas e valide a
                entrada no telemóvel. Comece grátis, com até 50 convidados.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link href="/auth/register" className={primaryButton}>
                  Criar conta grátis
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <a
                  href="#modelos"
                  className={`rounded-sm text-sm font-medium underline decoration-hairline decoration-2 underline-offset-8 hover:decoration-brand ${focus}`}
                >
                  Ver os modelos
                </a>
              </div>
              <ul className="mt-10 grid gap-3 text-sm text-ink-soft sm:grid-cols-1">
                {TRUST.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-hairline">
                      <Icon className="h-4 w-4 text-brand" aria-hidden />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>

            <div className={`lg:col-span-6 ${reveal} motion-safe:delay-150`}>
              <HeroVisual />
            </div>
          </div>
        </section>

        {/* Faixa de canais */}
        <section aria-label="Resumo" className="border-y border-hairline bg-white">
          <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-y-5 px-5 py-6 sm:px-8 md:grid-cols-4">
            {CHANNELS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center justify-center gap-3 text-sm font-medium text-ink md:justify-start">
                <Icon className="h-5 w-5 shrink-0 text-brand" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </section>

        {/* Modelos */}
        <section id="modelos" className="relative scroll-mt-16 overflow-hidden">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="mx-auto max-w-2xl text-center">
              <p className={eyebrow}>Modelos de convite</p>
              <h2 className="mt-3 text-balance font-display text-3xl leading-tight tracking-tight sm:text-5xl">
                Um convite com a sua cara
              </h2>
              <p className="mt-5 text-pretty leading-relaxed text-ink-soft">
                Escolha entre 40 modelos, do aguarela ao africano, do minimalista ao de gala. Cada convidado recebe o
                convite com o seu nome, o QR Code e o código de entrada.
              </p>
            </div>

            <ul className="mt-14 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:gap-x-8">
              {SHOWCASE.map((template, index) => (
                <li key={template.file} className={index % 3 === 1 ? 'sm:mt-10' : ''}>
                  <div className="group overflow-hidden rounded-md bg-white shadow-[0_22px_50px_-28px_rgba(34,28,26,0.55)] ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_30px_60px_-28px_rgba(34,28,26,0.65)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/landing/${template.file}.webp`}
                      alt={`Convite do modelo ${template.name}`}
                      width={640}
                      height={905}
                      loading="lazy"
                      decoding="async"
                      className="block h-auto w-full"
                    />
                  </div>
                  <p className="mt-4 font-display text-lg leading-tight">{template.name}</p>
                  <p className="text-sm text-ink-soft">{template.style}</p>
                </li>
              ))}
            </ul>

            <div className="mt-14 text-center">
              <Link href="/auth/register" className={outlineButton}>
                Ver os 40 modelos
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section id="como-funciona" className="scroll-mt-16 border-y border-hairline bg-sand">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="max-w-2xl">
              <p className={eyebrow}>Como funciona</p>
              <h2 className="mt-3 text-balance font-display text-3xl leading-tight tracking-tight sm:text-5xl">
                Do convite à entrada, em quatro passos
              </h2>
              <p className="mt-5 leading-relaxed text-ink-soft">
                Sem folhas de cálculo, sem mensagens a perguntar quem já respondeu e sem listas em papel à porta.
              </p>
            </div>

            <ol className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ icon: Icon, title, text }, index) => (
                <li
                  key={title}
                  className="relative rounded-2xl border border-hairline bg-white p-7 shadow-[0_18px_40px_-30px_rgba(34,28,26,0.5)]"
                >
                  <span className="absolute right-6 top-5 font-display text-5xl leading-none text-brand/15" aria-hidden>
                    {index + 1}
                  </span>
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-6 text-lg font-semibold">
                    <span className="sr-only">Passo {index + 1}: </span>
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Funcionalidades */}
        <section id="funcionalidades" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-20 sm:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className={eyebrow}>Funcionalidades</p>
            <h2 className="mt-3 text-balance font-display text-3xl leading-tight tracking-tight sm:text-5xl">
              O que já pode fazer hoje
            </h2>
            <p className="mt-5 leading-relaxed text-ink-soft">
              Estas funcionalidades estão disponíveis em todos os planos, dentro dos limites de convidados de cada um.
            </p>
          </div>

          <ul className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="group rounded-2xl border border-hairline bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_24px_50px_-30px_rgba(168,58,90,0.5)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sand text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
              </li>
            ))}
          </ul>

          <div className="mt-8 rounded-2xl border border-dashed border-hairline bg-white/60 p-6 sm:p-8">
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-soft">A caminho</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {COMING_SOON.map((item) => (
                <li key={item} className="rounded-full border border-hairline bg-white px-4 py-1.5 text-sm text-ink-soft">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Validação à entrada */}
        <section className="relative overflow-hidden bg-ink text-paper">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-brand/30 blur-3xl" />
            <div className="absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-[#7D5AA6]/25 blur-3xl" />
          </div>
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-28">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#F2C879]">
                <Smartphone className="h-4 w-4" aria-hidden />
                Validação de entrada
              </p>
              <h2 className="mt-4 text-balance font-display text-3xl leading-tight tracking-tight sm:text-5xl">
                À porta, saiba logo quem pode entrar
              </h2>
              <p className="mt-5 max-w-lg leading-relaxed text-paper/75">
                Quem recebe os convidados não precisa de conta nem de instalar nada. Abre a página no telemóvel, escreve o
                código do evento e fica com a lista e o leitor à mão.
              </p>
              <ul className="mt-8 space-y-4">
                {DOOR_POINTS.map((point) => (
                  <li key={point} className="flex gap-3 text-paper/90">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <Check className="h-3.5 w-3.5 text-[#F2C879]" aria-hidden />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <CheckInVisual />
          </div>
        </section>

        {/* Preços */}
        <section id="precos" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-20 sm:px-8 lg:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <p className={eyebrow}>Preços</p>
            <h2 className="mt-3 text-balance font-display text-3xl leading-tight tracking-tight sm:text-5xl">
              Pague uma vez por evento
            </h2>
            <p className="mt-5 leading-relaxed text-ink-soft">
              Sem mensalidades. O plano gratuito não tem prazo e pode mudar de plano quando precisar.
            </p>
          </div>

          <div className="mt-14 grid items-stretch gap-6 md:grid-cols-3">
            {plans.map((plan) => {
              const isHighlighted = plan.code === highlighted;
              return (
                <article
                  key={plan.code}
                  className={`relative flex flex-col rounded-3xl border bg-white p-8 transition-shadow ${
                    isHighlighted
                      ? 'border-brand shadow-[0_30px_60px_-30px_rgba(168,58,90,0.55)] md:-translate-y-3'
                      : 'border-hairline shadow-[0_18px_40px_-32px_rgba(34,28,26,0.5)]'
                  }`}
                >
                  {isHighlighted && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-4 py-1 text-xs font-semibold text-white">
                      Mais escolhido
                    </span>
                  )}
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  <p className="mt-4 font-display text-5xl tracking-tight">{formatKz(plan.priceKz)}</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    {plan.priceKz === 0 ? 'Sem prazo' : 'Pagamento único por evento'}
                  </p>
                  {plan.description && <p className="mt-4 min-h-[2.75rem] text-sm leading-relaxed text-ink-soft">{plan.description}</p>}

                  <ul className="mt-6 space-y-3 border-t border-hairline pt-6 text-sm">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage/10">
                          <Check className="h-3 w-3 text-sage" aria-hidden />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto flex flex-col pt-8">
                    <Link href="/auth/register" className={isHighlighted ? primaryButton : outlineButton}>
                      {plan.priceKz === 0 ? 'Começar grátis' : `Escolher ${plan.name}`}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="mt-8 text-center text-sm text-ink-soft">
            Pagamento por Multicaixa Express ou Referência Multicaixa. Ao mudar para um plano superior, paga apenas a
            diferença.
          </p>
        </section>

        {/* Fornecedores */}
        <section className="border-y border-hairline bg-sand">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-center">
            <div className="flex max-w-2xl gap-5">
              <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-brand shadow-sm ring-1 ring-hairline sm:flex">
                <Store className="h-6 w-6" aria-hidden />
              </span>
              <div>
                <h2 className="font-display text-2xl tracking-tight sm:text-3xl">Presta serviços para eventos?</h2>
                <p className="mt-3 leading-relaxed text-ink-soft">
                  Fotografia, catering, decoração, música e muito mais. Crie o perfil da sua empresa e receba pedidos de
                  casais e organizadores.
                </p>
              </div>
            </div>
            <Link href="/auth/register-vendor" className={`${outlineButton} shrink-0 bg-white/60`}>
              Registar a minha empresa
            </Link>
          </div>
        </section>

        {/* Perguntas */}
        <section id="perguntas" className="mx-auto max-w-3xl scroll-mt-16 px-5 py-20 sm:px-8 lg:py-28">
          <div className="text-center">
            <p className={eyebrow}>Perguntas</p>
            <h2 className="mt-3 text-balance font-display text-3xl leading-tight tracking-tight sm:text-5xl">
              Perguntas frequentes
            </h2>
          </div>
          <div className="mt-12 space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="group rounded-2xl border border-hairline bg-white px-6 open:shadow-[0_18px_40px_-32px_rgba(34,28,26,0.5)]">
                <summary
                  className={`flex cursor-pointer list-none items-center justify-between gap-6 rounded-2xl py-5 text-left font-medium [&::-webkit-details-marker]:hidden ${focus}`}
                >
                  {item.q}
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sand text-lg leading-none text-brand transition-transform group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-2xl pb-6 leading-relaxed text-ink-soft">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Contactos (editados no painel de administração) */}
        {contactItems.length > 0 && (
          <section id="contactos" className="scroll-mt-16 border-y border-hairline bg-sand">
            <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
              <div className="text-center">
                <p className={eyebrow}>Contactos</p>
                <h2 className="mt-3 text-balance font-display text-3xl leading-tight tracking-tight sm:text-5xl">Fale connosco</h2>
                <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">
                  Tem dúvidas sobre os convites, os preços ou o dia do evento? Escolha a forma que lhe der mais jeito e
                  respondemos o mais depressa possível.
                </p>
              </div>
              <ul className={`mx-auto mt-12 grid gap-4 ${CONTACT_GRID[contactItems.length] ?? CONTACT_GRID[5]}`}>
                {contactItems.map((item) => {
                  // No telemóvel o cartão é uma linha (ícone, texto, seta); a partir de sm fica em coluna
                  const { icon: Icon, tone } = CONTACT_STYLE[item.kind];
                  return (
                    <li key={item.kind}>
                      <a
                        href={item.href}
                        {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className={`group flex h-full items-center gap-4 rounded-2xl border border-hairline bg-white px-5 py-4 text-left transition-all sm:flex-col sm:gap-0 sm:py-8 sm:text-center hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(34,28,26,0.5)] ${focus}`}
                      >
                        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${tone}`}>
                          <Icon className="h-5 w-5" aria-hidden />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col sm:items-center">
                          <span className="font-medium text-ink sm:mt-4">{item.title}</span>
                          <span className="mt-0.5 break-all text-sm text-ink-soft sm:mt-1">{item.detail}</span>
                          <span className="mt-4 hidden items-center gap-1 text-sm font-semibold text-brand sm:inline-flex">
                            {item.action}
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                          </span>
                        </span>
                        <ArrowRight className="h-5 w-5 shrink-0 text-brand sm:hidden" aria-hidden />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        )}

        {/* Chamada final */}
        <section className="px-5 pb-20 sm:px-8 lg:pb-28">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-dark via-brand to-[#C2587A] px-6 py-16 text-center text-white sm:px-12 lg:py-24">
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <div className="absolute -left-16 -top-16 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
              <div className="absolute -bottom-20 -right-10 h-80 w-80 rounded-full bg-[#F2C879]/20 blur-3xl" />
            </div>
            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-balance font-display text-3xl leading-tight tracking-tight sm:text-5xl">
                Comece pelo plano gratuito
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-balance leading-relaxed text-white/85">
                Crie o evento, adicione os primeiros convidados e envie o primeiro convite hoje.
              </p>
              <Link
                href="/auth/register"
                className="mt-9 inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-brand-dark shadow-lg transition-all hover:-translate-y-0.5 hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand"
              >
                Criar conta grátis
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Rodapé */}
      <footer className="border-t border-hairline bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-ink-soft sm:px-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Image src="/images/logo.png" alt="Te Convidei" width={110} height={29} />
            <p>&copy; {new Date().getFullYear()} Te Convidei · convideite.com</p>
          </div>
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/auth/login" className={`rounded-sm hover:text-ink ${focus}`}>Entrar</Link>
            <Link href="/auth/register" className={`rounded-sm hover:text-ink ${focus}`}>Criar conta</Link>
            <Link href="/auth/register-vendor" className={`rounded-sm hover:text-ink ${focus}`}>Sou fornecedor</Link>
            <Link href="/scan-invite" className={`rounded-sm hover:text-ink ${focus}`}>Validar entrada</Link>
            {contactItems
              .filter((item) => item.kind !== 'phone')
              .map((item) => (
                <a
                  key={item.kind}
                  href={item.href}
                  {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className={`rounded-sm hover:text-ink ${focus}`}
                >
                  {item.kind === 'whatsapp' ? `WhatsApp ${item.detail}` : item.kind === 'email' ? item.detail : item.title}
                </a>
              ))}
          </nav>
        </div>
      </footer>

      <WhatsAppButton number={contacts.whatsapp} />
    </div>
  );
}
