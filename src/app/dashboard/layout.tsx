'use client';

import Link from 'next/link';
import { Heart, Users, Mail, Table2, DollarSign, Gift, Calendar, Image, Briefcase, Store, LogOut, Loader2, Camera } from 'lucide-react';
import { useAuth, UserRole } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import LogoImage from 'next/image';


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    router.push('/auth/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    router.push('/auth/login');
    return null;
  }

  const isCoupleAdmin = user.role === UserRole.COUPLE_ADMIN;
  const isVendor = user.role === UserRole.VENDOR;
  const isGuest = user.role === UserRole.GUEST;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2 font-serif text-2xl font-bold text-primary">
            <LogoImage
              src="/images/logo.svg"
              alt="Te Convidei"
              width={160}
              height={48}
              priority
            />
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              {isCoupleAdmin && 'Olá, Casal! 💕'}
              {isVendor && 'Olá, Fornecedor! 💼'}
              {isGuest && 'Olá, Convidado! 🎉'}
            </span>
            <Button onClick={handleLogout} variant="ghost" size="sm">
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <aside className="w-64 shrink-0">
            <div className="bg-white rounded-lg border p-4 sticky top-8">
              <nav className="space-y-2">
                <NavLink href="/dashboard" icon={<Heart className="h-5 w-5" />}>
                  Dashboard
                </NavLink>

                {/* Menu para COUPLE_ADMIN */}
                {isCoupleAdmin && (
                  <>
                    <NavLink href="/dashboard/wedding" icon={<Calendar className="h-5 w-5" />}>
                      Meu Casamento
                    </NavLink>
                    <NavLink href="/dashboard/guests" icon={<Users className="h-5 w-5" />}>
                      Convidados
                    </NavLink>
                    <NavLink href="/dashboard/invitations" icon={<Mail className="h-5 w-5" />}>
                      Convites
                    </NavLink>
                    <NavLink href="/dashboard/scan-qrcode" icon={<Camera className="h-5 w-5" />}>
                      Scanner QR Code
                    </NavLink>
                    <NavLink href="/dashboard/seating" icon={<Table2 className="h-5 w-5" />}>
                      Mesas
                    </NavLink>
                    <NavLink href="/dashboard/budget" icon={<DollarSign className="h-5 w-5" />}>
                      Orçamento
                    </NavLink>
                    <NavLink href="/dashboard/vendors" icon={<Briefcase className="h-5 w-5" />}>
                      Buscar Fornecedores
                    </NavLink>
                    <NavLink href="/dashboard/my-contracts" icon={<Store className="h-5 w-5" />}>
                      Meus Contratos
                    </NavLink>
                    <NavLink href="/dashboard/gifts" icon={<Gift className="h-5 w-5" />}>
                      Presentes
                    </NavLink>
                    <NavLink href="/dashboard/timeline" icon={<Calendar className="h-5 w-5" />}>
                      Cronograma
                    </NavLink>
                    <NavLink href="/dashboard/gallery" icon={<Image className="h-5 w-5" />}>
                      Galeria
                    </NavLink>
                  </>
                )}

                {/* Menu para VENDOR */}
                {isVendor && (
                  <>
                    <NavLink href="/dashboard/vendor-profile" icon={<Store className="h-5 w-5" />}>
                      Meu Perfil
                    </NavLink>
                    <NavLink href="/dashboard/vendor-contracts" icon={<Briefcase className="h-5 w-5" />}>
                      Contratos
                    </NavLink>
                    <NavLink href="/dashboard/vendor-reviews" icon={<Heart className="h-5 w-5" />}>
                      Avaliações
                    </NavLink>
                  </>
                )}

                {/* Menu para GUEST */}
                {isGuest && (
                  <>
                    <NavLink href="/dashboard/my-invitation" icon={<Mail className="h-5 w-5" />}>
                      Meu Convite
                    </NavLink>
                    <NavLink href="/dashboard/rsvp" icon={<Heart className="h-5 w-5" />}>
                      Confirmar Presença
                    </NavLink>
                    <NavLink href="/dashboard/gallery" icon={<Image className="h-5 w-5" />}>
                      Galeria
                    </NavLink>
                  </>
                )}
              </nav>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}

function NavLink({ href, icon, children }: any) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-primary/10 hover:text-primary transition-colors"
    >
      {icon}
      <span>{children}</span>
    </Link>
  );
}

