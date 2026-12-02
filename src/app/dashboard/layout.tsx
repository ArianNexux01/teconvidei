'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Heart, Users, Mail, Table2, DollarSign, Gift, Calendar, Image, Briefcase, Store, LogOut, Loader2, Camera,
  CreditCard, Menu, X, Globe,
} from 'lucide-react';
import { useAuth, UserRole } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { PlanUsage } from '@/components/plan-usage';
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

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  if (loading || !user || user.role === UserRole.ADMIN) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="A carregar" />
      </div>
    );
  }

  const isCoupleAdmin = user.role === UserRole.COUPLE_ADMIN;
  const isVendor = user.role === UserRole.VENDOR;

  const greeting = isCoupleAdmin ? 'Organizador' : isVendor ? 'Fornecedor' : 'Conta';

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="sticky top-0 z-30 border-b bg-white">
        <div className="container mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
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
              <LogoImage src="/images/logo.svg" alt="Te Convidei" width={140} height={37} priority />
            </Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden text-sm text-gray-600 sm:inline">
              {greeting}: {user.email}
            </span>
            <Button onClick={handleLogout} variant="ghost" size="sm">
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-6 lg:py-8">
        <div className="flex gap-8">
          {/* Menu lateral: fixo em ecrãs grandes, gaveta em telemóvel */}
          <aside
            className={`${
              menuOpen ? 'fixed inset-x-0 bottom-0 top-[57px] z-20 overflow-y-auto bg-gray-50 p-4' : 'hidden'
            } lg:static lg:block lg:w-64 lg:shrink-0 lg:overflow-visible lg:bg-transparent lg:p-0`}
          >
            <div className="rounded-lg border bg-white p-4 lg:sticky lg:top-24">
              <nav className="space-y-1" aria-label="Menu principal">
                <NavLink href="/dashboard" pathname={pathname} exact icon={<Heart className="h-5 w-5" />}>
                  Início
                </NavLink>

                {isCoupleAdmin && (
                  <>
                    <NavLink href="/dashboard/wedding" pathname={pathname} icon={<Calendar className="h-5 w-5" />}>
                      O meu evento
                    </NavLink>
                    <NavLink href="/dashboard/guests" pathname={pathname} icon={<Users className="h-5 w-5" />}>
                      Convidados
                    </NavLink>
                    <NavLink href="/dashboard/invitations" pathname={pathname} icon={<Mail className="h-5 w-5" />}>
                      Convites
                    </NavLink>
                    <NavLink href="/dashboard/scan-qrcode" pathname={pathname} icon={<Camera className="h-5 w-5" />}>
                      Validar entrada
                    </NavLink>
                    <NavLink href="/dashboard/seating" pathname={pathname} icon={<Table2 className="h-5 w-5" />}>
                      Mesas
                    </NavLink>
                    <NavLink href="/dashboard/budget" pathname={pathname} icon={<DollarSign className="h-5 w-5" />}>
                      Orçamento
                    </NavLink>
                    <NavLink href="/dashboard/vendors" pathname={pathname} icon={<Briefcase className="h-5 w-5" />}>
                      Fornecedores
                    </NavLink>
                    <NavLink href="/dashboard/my-contracts" pathname={pathname} icon={<Store className="h-5 w-5" />}>
                      Os meus contratos
                    </NavLink>
                    <NavLink href="/dashboard/gifts" pathname={pathname} icon={<Gift className="h-5 w-5" />}>
                      Presentes
                    </NavLink>
                    <NavLink href="/dashboard/gallery" pathname={pathname} icon={<Image className="h-5 w-5" />}>
                      Galeria
                    </NavLink>
                    <NavLink href="/dashboard/public-page" pathname={pathname} icon={<Globe className="h-5 w-5" />}>
                      Página pública
                    </NavLink>
                    <NavLink href="/dashboard/plano" pathname={pathname} icon={<CreditCard className="h-5 w-5" />}>
                      O meu plano
                    </NavLink>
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
                <div className="mt-4 border-t pt-4">
                  <PlanUsage compact />
                </div>
              )}
            </div>
          </aside>

          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}

function NavLink({
  href,
  pathname,
  exact = false,
  icon,
  children,
}: {
  href: string;
  pathname: string;
  exact?: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
        active ? 'bg-primary/10 font-medium text-primary' : 'text-gray-700 hover:bg-primary/10 hover:text-primary'
      }`}
    >
      {icon}
      <span>{children}</span>
    </Link>
  );
}
