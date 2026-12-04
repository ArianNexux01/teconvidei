'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Star, MapPin, Phone, Mail, Globe, ArrowLeft, Briefcase, DollarSign } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const categoryLabels: Record<string, string> = {
  VENUE: 'Espaço/Local',
  CATERING: 'Buffet/Catering',
  PHOTOGRAPHY: 'Fotografia',
  VIDEOGRAPHY: 'Filmagem',
  MUSIC_DJ: 'DJ/Música',
  MUSIC_BAND: 'Banda',
  DECORATION: 'Decoração',
  FLOWERS: 'Florista',
  CAKE: 'Bolo',
  MAKEUP: 'Maquiagem',
  HAIR: 'Cabelo',
  DRESS: 'Vestido',
  SUIT: 'Terno',
  INVITATIONS: 'Convites',
  GIFTS: 'Presentes',
  TRANSPORTATION: 'Transporte',
  ACCOMMODATION: 'Hospedagem',
  OTHER: 'Outro',
};

export default function VendorProfilePage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const vendorId = params.id as string;

  // Debug logs

  const [showContractForm, setShowContractForm] = useState(false);
  const [proposedPrice, setProposedPrice] = useState('');
  const [proposedMessage, setProposedMessage] = useState('');

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  // Fetch user's wedding automatically
  const { data: wedding } = useQuery({
    queryKey: ['my-wedding'],
    queryFn: async () => {
      try {
        const { data } = await apiClient.weddingApi.getMyWedding();
        return data;
      } catch (error) {
        console.error('Error fetching wedding:', error);
        return null;
      }
    },
  });

  const { data: vendor, isLoading, error: vendorError } = useQuery({
    queryKey: ['vendor-profile', vendorId],
    queryFn: async () => {
      try {
        const response = await apiClient.vendorProfilesApi.getById(vendorId);
        // The API returns data directly in response.data
        const vendorData = response.data;
        return vendorData;
      } catch (error: any) {
        console.error('❌ Error fetching vendor:', error);
        console.error('❌ Error response:', error.response);
        throw error;
      }
    },
    retry: false,
  });

  const contractMutation = useMutation({
    mutationFn: (data: { vendorProfileId: string; weddingId: string; proposedPrice: number; proposedMessage?: string }) =>
      apiClient.vendorContractsApi.create(data),
    onSuccess: () => {
      toast.success('Proposta de contrato enviada com sucesso! O fornecedor receberá e poderá aceitar ou rejeitar.');
      setShowContractForm(false);
      setProposedPrice('');
      setProposedMessage('');
      queryClient.invalidateQueries({ queryKey: ['vendor-profile', vendorId] });
      router.push('/dashboard/my-contracts');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao enviar proposta de contrato');
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (data: { vendorProfileId: string; weddingId: string; rating: number; comment?: string }) =>
      apiClient.vendorProfilesApi.review(
        data.vendorProfileId,
        data.weddingId,
        data.rating,
        data.comment
      ),
    onSuccess: () => {
      toast.success('Avaliação enviada com sucesso!');
      setShowReviewForm(false);
      setRating(5);
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['vendor-profile', vendorId] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao enviar avaliação');
    },
  });

  const handleContract = () => {
    if (!wedding) {
      toast.error('Você precisa criar um casamento primeiro. Vá para o Dashboard e crie seu casamento.');
      router.push('/dashboard');
      return;
    }
    if (!proposedPrice || Number(proposedPrice) <= 0) {
      toast.error('Por favor, informe um valor válido');
      return;
    }
    contractMutation.mutate({
      vendorProfileId: vendorId,
      weddingId: wedding.id,
      proposedPrice: Number(proposedPrice),
      proposedMessage: proposedMessage.trim() || undefined,
    });
  };

  const handleReview = () => {
    if (!wedding) {
      toast.error('Você precisa criar um casamento primeiro para avaliar fornecedores.');
      router.push('/dashboard');
      return;
    }
    if (rating < 1 || rating > 5) {
      toast.error('A nota deve estar entre 1 e 5');
      return;
    }
    reviewMutation.mutate({
      vendorProfileId: vendorId,
      weddingId: wedding.id,
      rating,
      comment: comment.trim() || undefined,
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-0 py-6 sm:px-4 sm:py-10">
        <p className="text-center text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (vendorError) {
    return (
      <div className="container mx-auto max-w-2xl px-0 py-2 sm:px-4 sm:py-10">
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-red-600">Erro ao Carregar Fornecedor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-red-50 rounded-md">
              <p className="text-sm text-red-800 mb-2">
                <strong>Mensagem:</strong> {(vendorError as any)?.response?.data?.message || (vendorError as any)?.message || 'Erro desconhecido'}
              </p>
              <p className="text-xs text-red-600">
                <strong>Status:</strong> {(vendorError as any)?.response?.status || 'N/A'}
              </p>
              <p className="text-xs text-red-600">
                <strong>Vendor ID:</strong> <span className="break-all">{vendorId}</span>
              </p>
            </div>
            <div className="text-sm text-ink-soft">
              <p><strong>Possíveis causas:</strong></p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>O fornecedor foi removido</li>
                <li>Você não tem permissão para ver este fornecedor</li>
                <li>ID inválido</li>
                <li>Problema de conexão com o servidor</li>
              </ul>
            </div>
            <Button onClick={() => router.push('/dashboard/vendors')} variant="outline" className="w-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar ao Marketplace
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="container mx-auto px-0 py-6 sm:px-4 sm:py-10">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">Fornecedor não encontrado</p>
            <p className="text-sm text-ink-soft/80 mb-4 break-all">ID: {vendorId}</p>
            <Button onClick={() => router.push('/dashboard/vendors')} variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-5xl px-0 py-2 sm:px-4 sm:py-10">
      <Button onClick={() => router.push('/dashboard/vendors')} variant="outline" className="mb-4 sm:mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      {/* Header */}
      <Card className="mb-4 sm:mb-6">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <CardTitle className="mb-2 break-words text-2xl sm:text-3xl">{vendor.businessName}</CardTitle>
              <CardDescription className="text-base break-words">{vendor.contactPerson}</CardDescription>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <Badge variant="secondary" className="text-sm">
                  <Briefcase className="mr-1 h-3 w-3" />
                  {categoryLabels[vendor.category] || vendor.category}
                </Badge>
                {vendor.isActive ? (
                  <Badge variant="default" className="bg-green-500">Ativo</Badge>
                ) : (
                  <Badge variant="destructive">Inativo</Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 sm:block sm:text-right">
              <div className="flex items-center gap-1 text-yellow-500 text-xl">
                <Star className="h-6 w-6 fill-current" />
                <span className="font-bold">{vendor.rating.toFixed(1)}</span>
              </div>
              <p className="text-sm text-muted-foreground">{vendor.reviewCount} avaliações</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {vendor.description && (
            <p className="text-muted-foreground mb-4 whitespace-pre-line break-words">{vendor.description}</p>
          )}

          {/* Contact Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
              <a href={`mailto:${vendor.email}`} className="min-w-0 break-all hover:underline">{vendor.email}</a>
            </div>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
              <a href={`tel:${vendor.phone}`} className="min-w-0 break-words hover:underline">{vendor.phone}</a>
            </div>
            {vendor.website && (
              <div className="flex min-w-0 items-center gap-2 text-sm">
                <Globe className="h-4 w-4 shrink-0 text-muted-foreground" />
                <a href={vendor.website} target="_blank" rel="noopener noreferrer" className="min-w-0 break-all hover:underline">
                  {vendor.website}
                </a>
              </div>
            )}
            {vendor.address && (
              <div className="flex min-w-0 items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 break-words">{vendor.address}, {vendor.city}, {vendor.state}</span>
              </div>
            )}
          </div>

          {vendor.priceRange && (
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 break-words text-sm font-medium">{vendor.priceRange}</span>
            </div>
          )}

          {/* Services */}
          {vendor.services && vendor.services.length > 0 && (
            <div className="mb-4">
              <h3 className="font-semibold mb-2">Serviços Oferecidos</h3>
              <div className="flex flex-wrap gap-2">
                {vendor.services.map((service: string, idx: number) => (
                  <Badge key={idx} variant="outline" className="max-w-full break-words">{service}</Badge>
                ))}
              </div>
            </div>
          )}

          {/* Portfolio */}
          {vendor.portfolio && vendor.portfolio.length > 0 && (
            <div className="mb-4">
              <h3 className="font-semibold mb-2">Portfólio</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3">
                {vendor.portfolio.map((url: string, idx: number) => (
                  <div key={idx} className="aspect-square bg-muted rounded-md overflow-hidden">
                    <img src={url} alt={`Portfolio ${idx + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 sm:mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Contratar Fornecedor</CardTitle>
            <CardDescription>Adicione este fornecedor ao seu casamento</CardDescription>
          </CardHeader>
          <CardContent>
            {!showContractForm ? (
              <Button
                onClick={() => setShowContractForm(true)}
                className="w-full"
                disabled={!wedding}
              >
                {wedding ? 'Enviar Proposta' : 'Criar Casamento Primeiro'}
              </Button>
            ) : (
              <div className="space-y-3">
                {wedding && (
                  <div className="p-3 bg-blue-50 rounded-md border border-blue-200">
                    <p className="text-xs font-semibold text-blue-900 mb-1">Casamento:</p>
                    <p className="text-sm text-blue-800">
                      {wedding.coupleName1} & {wedding.coupleName2}
                    </p>
                  </div>
                )}
                <div>
                  <Label htmlFor="proposed-price">Valor Proposto (R$) *</Label>
                  <Input
                    id="proposed-price"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Ex: 5000.00"
                    value={proposedPrice}
                    onChange={(e) => setProposedPrice(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="proposed-message">Mensagem (opcional)</Label>
                  <Textarea
                    id="proposed-message"
                    placeholder="Ex: Pacote Gold, 6 horas de cobertura, entrega de fotos editadas..."
                    value={proposedMessage}
                    onChange={(e) => setProposedMessage(e.target.value)}
                    rows={3}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={handleContract}
                    disabled={contractMutation.isPending}
                    className="flex-1"
                  >
                    {contractMutation.isPending ? 'Enviando...' : 'Enviar Proposta'}
                  </Button>
                  <Button
                    onClick={() => setShowContractForm(false)}
                    variant="outline"
                    disabled={contractMutation.isPending}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Avaliar Fornecedor</CardTitle>
            <CardDescription>Compartilhe sua experiência</CardDescription>
          </CardHeader>
          <CardContent>
            {!showReviewForm ? (
              <Button
                onClick={() => setShowReviewForm(true)}
                variant="outline"
                className="w-full"
                disabled={!wedding}
              >
                {wedding ? 'Deixar Avaliação' : 'Criar Casamento Primeiro'}
              </Button>
            ) : (
              <div className="space-y-3">
                {wedding && (
                  <div className="p-3 bg-blue-50 rounded-md border border-blue-200">
                    <p className="text-xs font-semibold text-blue-900 mb-1">Avaliando como:</p>
                    <p className="text-sm text-blue-800">
                      {wedding.coupleName1} & {wedding.coupleName2}
                    </p>
                  </div>
                )}
                <div>
                  <Label htmlFor="rating">Nota (1-5) *</Label>
                  <Input
                    id="rating"
                    type="number"
                    min="1"
                    max="5"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                  />
                  <div className="flex gap-0.5 mt-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="inline-flex h-10 w-10 items-center justify-center focus:outline-none"
                        aria-label={`${star} estrelas`}
                      >
                        <Star
                          className={`h-6 w-6 ${star <= rating
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-ink-soft/60'
                            }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label htmlFor="comment">Comentário (opcional)</Label>
                  <Textarea
                    id="comment"
                    placeholder="Conte sua experiência com este fornecedor..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={4}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={handleReview}
                    disabled={reviewMutation.isPending}
                    className="flex-1"
                  >
                    {reviewMutation.isPending ? 'Enviando...' : 'Enviar Avaliação'}
                  </Button>
                  <Button
                    onClick={() => setShowReviewForm(false)}
                    variant="outline"
                    disabled={reviewMutation.isPending}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

