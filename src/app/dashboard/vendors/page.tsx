'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { vendorProfilesApi } from '@/lib/api-client';
import { Search, Star, MapPin, Phone } from 'lucide-react';
import Link from 'next/link';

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

export default function VendorsMarketplacePage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [city, setCity] = useState('');

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['vendors', selectedCategory, searchTerm, city],
    queryFn: async () => {
      const params: any = {};
      if (selectedCategory) params.category = selectedCategory;
      if (searchTerm) params.query = searchTerm;
      if (city) params.city = city;
      
      const { data } = await vendorProfilesApi.search(params);
      return data;
    },
  });

  return (
    <div className="max-w-full overflow-hidden">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl mb-2 break-words">Marketplace de Fornecedores</h1>
          <p className="text-ink-soft">Encontre e contrate fornecedores para seu casamento</p>
        </div>

        {/* Category Pills - Scrollable */}
        <div className="-mx-3 sm:mx-0">
          <div className="flex gap-2 overflow-x-auto px-3 pb-3 sm:px-0 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
            <Button
              variant={!selectedCategory ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory('')}
              className="h-10 shrink-0 sm:h-9"
            >
              Todos
            </Button>
            {CATEGORIES.map((cat) => (
              <Button
                key={cat.value}
                variant={selectedCategory === cat.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(cat.value)}
                className="h-10 shrink-0 whitespace-nowrap sm:h-9"
              >
                {cat.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Search Filters */}
        <Card className="w-full">
          <CardContent className="pt-4 sm:pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-soft/60" />
                <Input
                  placeholder="Buscar por nome..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full"
                />
              </div>
              <Input
                placeholder="Cidade..."
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full"
              />
              <div className="flex items-center text-sm text-ink-soft">
                {vendors.length} {vendors.length === 1 ? 'fornecedor encontrado' : 'fornecedores encontrados'}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand/40 mx-auto"></div>
            <p className="text-ink-soft/80 mt-4">Carregando fornecedores...</p>
          </div>
        ) : vendors.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-ink-soft/80">
              <p className="font-semibold mb-2">Nenhum fornecedor encontrado</p>
              <p className="text-sm">Tente ajustar os filtros de busca</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {vendors.map((vendor: any) => (
              <Card key={vendor.id} className="hover:shadow-lg transition-all hover:-translate-y-1 flex flex-col h-full">
                <CardHeader className="flex-shrink-0">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg break-words line-clamp-2">
                        {vendor.businessName}
                      </CardTitle>
                      <Badge variant="outline" className="mt-1">
                        {CATEGORIES.find(c => c.value === vendor.category)?.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold text-sm">{vendor.rating.toFixed(1)}</span>
                      <span className="text-xs text-ink-soft/80">({vendor.reviewCount})</span>
                    </div>
                  </div>
                  {vendor.priceRange && (
                    <p className="text-sm font-semibold text-brand break-words">
                      {vendor.priceRange}
                    </p>
                  )}
                </CardHeader>
                
                <CardContent className="flex-1 flex flex-col">
                  <p className="text-sm text-ink-soft mb-4 line-clamp-3 break-words">
                    {vendor.description || 'Fornecedor profissional para seu casamento'}
                  </p>
                  
                  <div className="space-y-2 text-sm mb-4">
                    {vendor.city && (
                      <div className="flex items-center gap-2 text-ink-soft">
                        <MapPin className="h-4 w-4 shrink-0" />
                        <span className="truncate">{vendor.city}</span>
                      </div>
                    )}
                    {vendor.phone && (
                      <div className="flex items-center gap-2 text-ink-soft">
                        <Phone className="h-4 w-4 shrink-0" />
                        <span className="truncate">{vendor.phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-auto">
                    <Link href={`/dashboard/vendors/${vendor.id}`} className="w-full">
                      <Button variant="outline" className="h-10 w-full sm:h-9" size="sm">
                        Ver Perfil
                      </Button>
                    </Link>
                    <Link href={`/dashboard/vendors/${vendor.id}`} className="w-full">
                      <Button size="sm" className="h-10 w-full sm:h-9">
                        Contratar
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Become a Vendor CTA */}
        <Card className="bg-blush-soft border-blush-deep/60">
          <CardContent className="py-6 sm:py-8 text-center">
            <h3 className="font-serif text-xl sm:text-2xl font-bold mb-2">É um fornecedor?</h3>
            <p className="text-ink-soft mb-4 max-w-2xl mx-auto">
              Cadastre-se e seja encontrado por casais que buscam seus serviços
            </p>
            <Link href="/auth/register-vendor" className="inline-block w-full sm:w-auto">
              <Button size="lg" className="w-full whitespace-normal px-4 sm:w-auto sm:px-8">
                Cadastrar como Fornecedor
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
