'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, FileText, Users, Heart, LogOut, Menu, X, Settings, Loader2, Printer, BadgeDollarSign, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth, UserRole } from '@/contexts/auth-context';

const NAV_ITEMS = [
  { name: 'Visão geral', href: '/admin', icon: LayoutDashboard },
  { name: 'Visitas ao site', href: '/admin/visitas', icon: Eye },
  { name: 'Utilizadores', href: '/admin/users', icon: Users },
  { name: 'Eventos', href: '/admin/weddings', icon: Heart },
  { name: 'Convites impressos', href: '/admin/print-orders', icon: Printer },
  { name: 'Preços e pacotes', href: '/admin/precos', icon: BadgeDollarSign },
  { name: 'Modelos de convite', href: '/admin/templates', icon: FileText },
  { name: 'Configurações', href: '/admin/settings', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const isAdmin = user?.role === UserRole.ADMIN;

  // A sessão vem sempre do servidor (/auth/me), nunca do localStorage, que qualquer pessoa pode editar.
  // O acesso real aos dados é protegido pela API.
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/auth/login?next=/admin');
    } else if (!isAdmin) {
      router.replace('/dashboard');
    }
  }, [loading, user, isAdmin, router]);

  // Fecha o menu ao navegar
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  // Com o menu aberto em telemóvel, a página por trás não faz scroll
  useEffect(() => {
    if (!isSidebarOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isSidebarOpen]);

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  if (loading || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand" aria-label="A carregar" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="fixed left-0 right-0 top-0 z-30 h-16 border-b border-gray-200 bg-white">
        <div className="flex h-full items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarOpen((open) => !open)}
              className="lg:hidden"
              aria-label={isSidebarOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={isSidebarOpen}
            >
              {isSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand">
                <span className="text-sm font-bold text-white">TC</span>
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold leading-tight text-gray-900 sm:text-lg">Te Convidei</h1>
                <p className="text-xs text-gray-500">Administração</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="max-w-[16rem] truncate text-sm font-medium text-gray-900">{user?.email || user?.phone}</p>
              <p className="text-xs text-gray-500">Administrador</p>
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout} title="Sair" aria-label="Sair">
              <LogOut className="h-5 w-5 text-gray-600" />
            </Button>
          </div>
        </div>
      </header>

      <aside
        className={`fixed bottom-0 left-0 top-16 z-20 w-[85%] max-w-xs overflow-y-auto overscroll-contain border-r lg:w-64 border-gray-200 bg-white ${
          isSidebarOpen ? 'block' : 'hidden'
        } lg:block`}
      >
        <nav className="space-y-1 p-4" aria-label="Administração">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
                  isActive ? 'bg-sand font-medium text-brand' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="min-w-0 pt-16 lg:ml-64">
        <div className="p-3 sm:p-6">{children}</div>
      </main>

      {isSidebarOpen && (
        <div
          className="fixed inset-0 top-16 z-10 bg-black/50 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden
        />
      )}
    </div>
  );
}
