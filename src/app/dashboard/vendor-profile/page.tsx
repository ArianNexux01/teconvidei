'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Star, Save, Plus, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

const vendorCategories = [
  { value: 'VENUE', label: 'Espaço/Local' },
  { value: 'CATERING', label: 'Buffet/Catering' },
  { value: 'PHOTOGRAPHY', label: 'Fotografia' },
  { value: 'VIDEOGRAPHY', label: 'Filmagem' },
  { value: 'MUSIC_DJ', label: 'DJ/Música' },
  { value: 'MUSIC_BAND', label: 'Banda' },
  { value: 'DECORATION', label: 'Decoração' },
  { value: 'FLOWERS', label: 'Florista' },
  { value: 'CAKE', label: 'Bolo' },
  { value: 'MAKEUP', label: 'Maquiagem' },
  { value: 'HAIR', label: 'Cabelo' },
  { value: 'DRESS', label: 'Vestido' },
  { value: 'SUIT', label: 'Terno' },
  { value: 'INVITATIONS', label: 'Convites' },
  { value: 'GIFTS', label: 'Presentes' },
  { value: 'TRANSPORTATION', label: 'Transporte' },
  { value: 'ACCOMMODATION', label: 'Hospedagem' },
  { value: 'OTHER', label: 'Outro' },
];

export default function VendorProfileManagementPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [category, setCategory] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [services, setServices] = useState<string[]>([]);
  const [newService, setNewService] = useState('');
  const [portfolio, setPortfolio] = useState<string[]>([]);
  const [newPortfolioUrl, setNewPortfolioUrl] = useState('');
  const [isActive, setIsActive] = useState(true);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['my-vendor-profile'],
    queryFn: async () => (await apiClient.vendorProfilesApi.getMyProfile()).data,
    retry: false,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiClient.vendorProfilesApi.create(data),
    onSuccess: () => {
      toast.success('Perfil de fornecedor criado com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['my-vendor-profile'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao criar perfil');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => apiClient.vendorProfilesApi.updateMyProfile(data),
    onSuccess: () => {
      toast.success('Perfil atualizado com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['my-vendor-profile'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao atualizar perfil');
    },
  });

  useEffect(() => {
    if (profile) {
      setCategory(profile.category);
      setBusinessName(profile.businessName);
      setContactPerson(profile.contactPerson);
      setEmail(profile.email);
      setPhone(profile.phone);
      setWebsite(profile.website || '');
      setDescription(profile.description || '');
      setAddress(profile.address || '');
      setCity(profile.city || '');
      setState(profile.state || '');
      setPriceRange(profile.priceRange || '');
      setServices(profile.services || []);
      setPortfolio(profile.portfolio || []);
      setIsActive(profile.isActive);
    }
  }, [profile]);

  const handleAddService = () => {
    if (newService.trim() && !services.includes(newService.trim())) {
      setServices([...services, newService.trim()]);
      setNewService('');
    }
  };

  const handleRemoveService = (service: string) => {
    setServices(services.filter((s) => s !== service));
  };

  const handleAddPortfolio = () => {
    if (newPortfolioUrl.trim() && !portfolio.includes(newPortfolioUrl.trim())) {
      setPortfolio([...portfolio, newPortfolioUrl.trim()]);
      setNewPortfolioUrl('');
    }
  };

  const handleRemovePortfolio = (url: string) => {
    setPortfolio(portfolio.filter((p) => p !== url));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const data = {
      category,
      businessName,
      contactPerson,
      email,
      phone,
      website: website || undefined,
      description: description || undefined,
      address: address || undefined,
      city: city || undefined,
      state: state || undefined,
      priceRange: priceRange || undefined,
      services,
      portfolio,
      isActive,
    };

    if (profile) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-0 py-6 sm:px-4 sm:py-10">
        <p className="text-center text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-0 py-2 sm:px-4 sm:py-10">
      <div className="mb-6">
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl mb-2">Meu Perfil de Fornecedor</h1>
        <p className="text-muted-foreground">
          {profile
            ? 'Gerencie as informações do seu perfil profissional'
            : 'Complete seu perfil para começar a aparecer na busca de fornecedores'}
        </p>
      </div>

      {profile && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Estatísticas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              <div className="text-center p-3 sm:p-4 bg-muted rounded-lg">
                <div className="flex items-center justify-center gap-1 text-yellow-500 text-xl sm:text-2xl mb-1">
                  <Star className="h-5 w-5 fill-current sm:h-6 sm:w-6" />
                  <span className="font-bold">{profile.rating.toFixed(1)}</span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground">Avaliação</p>
              </div>
              <div className="text-center p-3 sm:p-4 bg-muted rounded-lg">
                <div className="text-xl sm:text-2xl font-bold mb-1">{profile.reviewCount}</div>
                <p className="text-xs sm:text-sm text-muted-foreground">Avaliações</p>
              </div>
              <div className="text-center p-3 sm:p-4 bg-muted rounded-lg">
                <Badge variant={profile.isActive ? 'default' : 'secondary'} className="mb-1">
                  {profile.isActive ? 'Ativo' : 'Inativo'}
                </Badge>
                <p className="text-xs sm:text-sm text-muted-foreground">Status</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Informações do Perfil</CardTitle>
          <CardDescription>
            Preencha todos os campos para tornar seu perfil mais atraente
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Category */}
            <div>
              <Label htmlFor="category">Categoria *</Label>
              <Select value={category} onValueChange={setCategory} required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma categoria" />
                </SelectTrigger>
                <SelectContent>
                  {vendorCategories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Business Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="businessName">Nome do Negócio *</Label>
                <Input
                  id="businessName"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="contactPerson">Pessoa de Contato *</Label>
                <Input
                  id="contactPerson"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="phone">Telefone *</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                type="url"
                placeholder="https://..."
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                placeholder="Conte sobre seu negócio, experiência e diferenciais..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </div>

            {/* Location */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="address">Endereço</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="city">Cidade</Label>
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="state">Estado</Label>
                <Input
                  id="state"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="priceRange">Faixa de Preço</Label>
                <Input
                  id="priceRange"
                  placeholder="Ex: R$ 1.000 - R$ 5.000"
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value)}
                />
              </div>
            </div>

            {/* Services */}
            <div>
              <Label>Serviços Oferecidos</Label>
              <div className="flex min-w-0 gap-2 mb-2">
                <Input
                  className="min-w-0"
                  placeholder="Digite um serviço..."
                  value={newService}
                  onChange={(e) => setNewService(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddService())}
                />
                <Button type="button" onClick={handleAddService} size="icon" className="h-11 w-11 shrink-0" aria-label="Adicionar serviço">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {services.map((service) => (
                  <Badge key={service} variant="secondary" className="max-w-full gap-1">
                    <span className="min-w-0 break-words">{service}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveService(service)}
                      className="-my-1 -mr-1 ml-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:text-destructive"
                      aria-label={`Remover ${service}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            {/* Portfolio */}
            <div>
              <Label>Portfólio (URLs de imagens)</Label>
              <div className="flex min-w-0 gap-2 mb-2">
                <Input
                  className="min-w-0"
                  placeholder="Cole a URL de uma imagem..."
                  value={newPortfolioUrl}
                  onChange={(e) => setNewPortfolioUrl(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddPortfolio())}
                />
                <Button type="button" onClick={handleAddPortfolio} size="icon" className="h-11 w-11 shrink-0" aria-label="Adicionar imagem">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
                {portfolio.map((url) => (
                  <div key={url} className="relative aspect-square bg-muted rounded-md overflow-hidden group">
                    <img src={url} alt="Portfolio" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemovePortfolio(url)}
                      className="absolute top-1 right-1 bg-destructive text-white p-2 rounded-full opacity-100 transition-opacity sm:p-1 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                      aria-label="Remover imagem"
                    >
                      <X className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Status */}
            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 sm:h-4 sm:w-4"
              />
              <Label htmlFor="isActive" className="cursor-pointer">
                Perfil ativo (aparecer nas buscas)
              </Label>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="flex-1"
              >
                <Save className="mr-2 h-4 w-4" />
                {createMutation.isPending || updateMutation.isPending
                  ? 'Salvando...'
                  : profile
                  ? 'Atualizar Perfil'
                  : 'Criar Perfil'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard')}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

