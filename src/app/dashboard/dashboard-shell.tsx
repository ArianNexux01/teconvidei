'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Heart, Users, Table2, DollarSign, Calendar, Image, Briefcase, Store, LogOut, Loader2,
  CreditCard, Menu, X, Globe, Home,
  Printer, Mic,
} from 'lucide-react';
import { useAuth, UserRole } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { PlanUsage } from '@/components/plan-usage';
import { accountLabel } from '@/lib/auth-session';
import LogoImage from 'next/image';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // Redirecionamentos num efeito (e não durante o render)
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/auth/login?next=${encodeURIComponent(pathname)}`);
    } else if (user.role === UserRole.ADMIN) {
      router.replace('/admin');
    }
  }, [loading, user, pathname, router]);

  // Fecha o menu ao navegar
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Com a gaveta aberta, a página por trás não faz scroll; Escape fecha-a
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  if (loading || !user || user.role === UserRole.ADMIN) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand" aria-label="A carregar" />
      </div>
    );
  }

  const isCoupleAdmin = user.role === UserRole.COUPLE_ADMIN;
  const isVendor = user.role === UserRole.VENDOR;

  const greeting = isCoupleAdmin ? 'Organizador' : isVendor ? 'Fornecedor' : 'Conta';

  return (
    <div className="min-h-screen bg-gradient-to-b from-blush-soft via-paper to-paper">
      <nav className="sticky top-0 z-30 border-b border-hairline/60 bg-white/80 backdrop-blur-md">
        <div className="container mx-auto flex items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <Link href="/dashboard" className="flex items-center" aria-label="Te Convidei, início">
              <LogoImage src="/images/logo.png" alt="Te Convidei" width={140} height={37} priority className="h-8 w-auto sm:h-[37px]" />
            </Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden rounded-full bg-blush-soft px-3 py-1 text-sm text-ink-soft ring-1 ring-inset ring-blush-deep/40 sm:inline">
              {greeting}: {accountLabel(user)}
            </span>
            <Button onClick={handleLogout} variant="ghost" size="sm" aria-label="Sair">
              <LogOut className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-3 pb-28 pt-4 sm:px-4 sm:pt-6 lg:py-8">
        <div className="flex gap-8">
          {/* Fundo escuro da gaveta (só telemóvel) */}
          {menuOpen && (
            <div className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-[2px] lg:hidden" onClick={() => setMenuOpen(false)} aria-hidden />
          )}
          {/* Menu lateral: fixo em ecrãs grandes, gaveta em telemóvel */}
          <aside
            className={`${
              menuOpen ? 'fixed inset-y-0 left-0 z-50 block w-[85%] max-w-xs overflow-y-auto overscroll-contain bg-paper p-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl animate-in slide-in-from-left' : 'hidden'
            } lg:static lg:z-auto lg:block lg:w-64 lg:max-w-none lg:shrink-0 lg:overflow-visible lg:bg-transparent lg:p-0 lg:shadow-none lg:animate-none`}
            aria-label="Menu"
          >
            <div className="mb-3 flex items-center justify-between px-1 lg:hidden">
              <span className="truncate text-sm text-ink-soft">
                {greeting}: {accountLabel(user)}
              </span>
              <Button variant="ghost" size="icon" onClick={() => setMenuOpen(false)} aria-label="Fechar menu">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="rounded-[1.75rem] border border-hairline/70 bg-white/90 p-3 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] lg:sticky lg:top-24 lg:p-4">
              <nav className="space-y-1" aria-label="Menu principal">
                <NavLink href="/dashboard" pathname={pathname} exact icon={<Home className="h-5 w-5" />}>
                  Início
                </NavLink>

                {isCoupleAdmin && (
                  <>
                    <NavSection label="O evento" />
                    <NavLink href="/dashboard/wedding" pathname={pathname} icon={<Calendar className="h-5 w-5" />}>
                      O meu evento
                    </NavLink>
                    <NavLink href="/dashboard/public-page" pathname={pathname} icon={<Globe className="h-5 w-5" />}>
                      Página pública
                    </NavLink>

                    <NavSection label="Convidados" />
                    <NavLink
                      href="/dashboard/guests"
                      pathname={pathname}
                      icon={<Users className="h-5 w-5" />}
                      also={['/dashboard/invitations']}
                    >
                      Convidados e convites
                    </NavLink>
                    <NavLink href="/dashboard/seating" pathname={pathname} icon={<Table2 className="h-5 w-5" />}>
                      Mesas
                    </NavLink>
                    <NavLink href="/dashboard/convites-impressos" pathname={pathname} icon={<Printer className="h-5 w-5" />}>
                      Convites impressos
                    </NavLink>

                    <NavSection label="Planeamento" />
                    <NavLink href="/dashboard/budget" pathname={pathname} icon={<DollarSign className="h-5 w-5" />}>
                      Orçamento
                    </NavLink>
                    <NavLink href="/dashboard/gallery" pathname={pathname} icon={<Image className="h-5 w-5" />}>
                      Galeria
                    </NavLink>
                    <NavLink href="/dashboard/livro-de-vozes" pathname={pathname} icon={<Mic className="h-5 w-5" />}>
                      Livro de vozes
                    </NavLink>
                    <NavLink href="/dashboard/plano" pathname={pathname} icon={<CreditCard className="h-5 w-5" />}>
                      O meu plano
                    </NavLink>
                    {/* Ocultos por agora (as páginas continuam a existir): Fornecedores, Os meus contratos, Presentes, Validar entrada */}
                  </>
                )}

                {isVendor && (
                  <>
                    <NavLink href="/dashboard/vendor-profile" pathname={pathname} icon={<Store className="h-5 w-5" />}>
                      O meu perfil
                    </NavLink>
                    <NavLink href="/dashboard/vendor-contracts" pathname={pathname} icon={<Briefcase className="h-5 w-5" />}>
                      Contratos
                    </NavLink>
                    <NavLink href="/dashboard/vendor-reviews" pathname={pathname} icon={<Heart className="h-5 w-5" />}>
                      Avaliações
                    </NavLink>
                  </>
                )}

              </nav>

              {isCoupleAdmin && (
                <div className="mt-4 border-t border-hairline/60 pt-4">
                  <PlanUsage compact />
                </div>
              )}
            </div>
          </aside>

          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>

      {/* Barra inferior em telemóvel: os destinos mais usados à distância do polegar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline/70 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        aria-label="Atalhos"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          <BottomLink href="/dashboard" pathname={pathname} exact icon={<Home />} label="Início" />
          {isCoupleAdmin ? (
            <>
              <BottomLink href="/dashboard/wedding" pathname={pathname} icon={<Calendar />} label="Evento" />
              <BottomLink href="/dashboard/guests" pathname={pathname} icon={<Users />} label="Convidados" />
              <BottomLink href="/dashboard/seating" pathname={pathname} icon={<Table2 />} label="Mesas" />
            </>
          ) : isVendor ? (
            <>
              <BottomLink href="/dashboard/vendor-profile" pathname={pathname} icon={<Store />} label="Perfil" />
              <BottomLink href="/dashboard/vendor-contracts" pathname={pathname} icon={<Briefcase />} label="Contratos" />
              <BottomLink href="/dashboard/vendor-reviews" pathname={pathname} icon={<Heart />} label="Avaliações" />
            </>
          ) : (
            <>
              <span />
              <span />
              <span />
            </>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] text-ink-soft"
            aria-label="Abrir menu completo"
            aria-expanded={menuOpen}
          >
            <Menu className="h-5 w-5" />
            Mais
          </button>
        </div>
      </nav>
    </div>
  );
}

function BottomLink({
  href,
  pathname,
  exact = false,
  icon,
  label,
}: {
  href: string;
  pathname: string;
  exact?: boolean;
  icon: React.ReactNode;
  label: string;
}) {
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] [&>svg]:h-5 [&>svg]:w-5 ${
        active ? 'font-medium text-brand' : 'text-ink-soft'
      }`}
    >
      {icon}
      <span className="max-w-full truncate px-1">{label}</span>
    </Link>
  );
}

function NavSection({ label }: { label: string }) {
  return <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft/60">{label}</p>;
}

function NavLink({
  href,
  pathname,
  exact = false,
  also = [],
  icon,
  children,
}: {
  href: string;
  pathname: string;
  exact?: boolean;
  /** Outras rotas que contam como esta (por exemplo a antiga página de convites). */
  also?: string[];
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  const matches = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  const active = exact ? pathname === href : matches(href) || also.some(matches);

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`group flex items-center gap-3 rounded-full px-3 py-2 transition-colors ${
        active ? 'bg-blush font-medium text-brand' : 'text-ink-soft hover:bg-blush-soft hover:text-brand'
      }`}
    >
      <span
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors [&>svg]:h-4 [&>svg]:w-4 ${
          active ? 'bg-white text-brand shadow-sm' : 'bg-paper text-ink-soft group-hover:bg-white group-hover:text-brand'
        }`}
      >
        {icon}
      </span>
      <span>{children}</span>
    </Link>
  );
}
