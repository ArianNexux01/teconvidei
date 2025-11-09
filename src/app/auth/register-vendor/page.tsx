'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api, vendorProfilesApi } from '@/lib/api-client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth-context';
import LogoImage from 'next/image';
const CATEGORIES = [
  { value: 'VENUE', label: 'Local' },
  { value: 'CATERING', label: 'Buffet' },
  { value: 'PHOTOGRAPHY', label: 'Fotografia' },
  { value: 'VIDEOGRAPHY', label: 'Filmagem' },
  { value: 'MUSIC_DJ', label: 'DJ' },
  { value: 'MUSIC_BAND', label: 'Banda' },
  { value: 'FLORIST', label: 'Florista' },
  { value: 'DECORATION', label: 'Decoração' },
  { value: 'CAKE', label: 'Bolo' },
  { value: 'DRESS', label: 'Vestido' },
  { value: 'SUIT', label: 'Traje' },
  { value: 'MAKEUP', label: 'Maquiagem' },
  { value: 'HAIR', label: 'Cabelo' },
  { value: 'INVITATIONS', label: 'Convites' },
  { value: 'FAVORS', label: 'Lembrancinhas' },
  { value: 'TRANSPORT', label: 'Transporte' },
  { value: 'ACCOMMODATION', label: 'Hospedagem' },
  { value: 'OTHER', label: 'Outros' },
];

export default function RegisterVendorPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { refetchUser } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [authData, setAuthData] = useState({
    email: '',
    password: '',
  });

  const [profileData, setProfileData] = useState({
    category: 'PHOTOGRAPHY',
    businessName: '',
    contactPerson: '',
    email: '',
    phone: '',
    website: '',
    description: '',
    city: '',
    priceRange: '',
  });

  const handleStep1Submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (loading) return;
    setLoading(true);

    try {
      const { data } = await api.post('/auth/register', {
        email: authData.email,
        password: authData.password,
        role: 'VENDOR'
      });

      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);

      // Refetch user data
      await refetchUser();

      setStep(2);
      toast({ title: 'Conta criada! Agora complete seu perfil' });
    } catch (error: any) {
      toast({
        title: 'Erro no cadastro',
        description: error.response?.data?.message || 'Erro ao criar conta',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (loading) return;
    setLoading(true);

    try {
      await vendorProfilesApi.create(profileData);

      toast({
        title: 'Perfil criado com sucesso!',
        description: 'Agora você pode receber solicitações de casais',
      });

      router.push('/dashboard/vendor-profile');
    } catch (error: any) {
      toast({
        title: 'Erro ao criar perfil',
        description: error.response?.data?.message || 'Erro ao salvar dados',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-pink-50 to-white p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 font-serif text-3xl font-bold text-primary">
            <LogoImage
              src="/images/logo.svg"
              alt="Te Convidei"
              width={280}
              height={60}
              priority
            />
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Cadastro de Fornecedor</CardTitle>
            <CardDescription>
              {step === 1 ? 'Crie sua conta' : 'Complete seu perfil profissional'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Progress */}
            <div className="flex items-center gap-2 mb-6">
              <div className={`flex-1 h-2 rounded ${step >= 1 ? 'bg-primary' : 'bg-gray-200'}`} />
              <div className={`flex-1 h-2 rounded ${step >= 2 ? 'bg-primary' : 'bg-gray-200'}`} />
            </div>

            {step === 1 ? (
              <form onSubmit={handleStep1Submit} className="space-y-4" noValidate>
                <div>
                  <label className="text-sm font-medium mb-2 block">Email</label>
                  <Input
                    type="email"
                    placeholder="seu@email.com"
                    value={authData.email}
                    onChange={(e) => setAuthData({ ...authData, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Senha</label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={authData.password}
                    onChange={(e) => setAuthData({ ...authData, password: e.target.value })}
                    required
                    minLength={6}
                  />
                  <p className="text-xs text-gray-500 mt-1">Mínimo de 6 caracteres</p>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Criando conta...' : 'Continuar'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleStep2Submit} className="space-y-4" noValidate>
                <div>
                  <label className="text-sm font-medium mb-2 block">Categoria</label>
                  <select
                    className="w-full border rounded-md px-3 py-2"
                    value={profileData.category}
                    onChange={(e) => setProfileData({ ...profileData, category: e.target.value })}
                    required
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Nome do Negócio</label>
                    <Input
                      placeholder="Studio Fotográfico XYZ"
                      value={profileData.businessName}
                      onChange={(e) => setProfileData({ ...profileData, businessName: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Pessoa de Contato</label>
                    <Input
                      placeholder="João Silva"
                      value={profileData.contactPerson}
                      onChange={(e) => setProfileData({ ...profileData, contactPerson: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Email de Contato</label>
                    <Input
                      type="email"
                      placeholder="contato@negocio.com"
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Telefone</label>
                    <Input
                      placeholder="(11) 99999-9999"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Cidade</label>
                    <Input
                      placeholder="São Paulo"
                      value={profileData.city}
                      onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Faixa de Preço</label>
                    <Input
                      placeholder="R$ 1.000 - R$ 5.000"
                      value={profileData.priceRange}
                      onChange={(e) => setProfileData({ ...profileData, priceRange: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Website (opcional)</label>
                  <Input
                    placeholder="https://seunegocio.com"
                    value={profileData.website}
                    onChange={(e) => setProfileData({ ...profileData, website: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Descrição</label>
                  <textarea
                    className="w-full border rounded-md px-3 py-2 min-h-[100px]"
                    placeholder="Conte sobre seus serviços..."
                    value={profileData.description}
                    onChange={(e) => setProfileData({ ...profileData, description: e.target.value })}
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    Voltar
                  </Button>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? 'Salvando...' : 'Finalizar Cadastro'}
                  </Button>
                </div>
              </form>
            )}

            <div className="mt-4 text-center text-sm">
              <span className="text-gray-600">Já tem uma conta? </span>
              <Link href="/auth/login" className="text-primary hover:underline font-medium">
                Fazer login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

