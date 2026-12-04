'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Petal } from '@/components/ui/petal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Heart, Calendar, MapPin, Clock, Save, Edit2, X, Palette } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { InvitationTemplateSelectorV2 } from '@/components/invitation-template-selector-v2';

export default function WeddingInfoPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    coupleName1: '',
    coupleName2: '',
    weddingDate: '',
    venueName: '',
    venueAddress: '',
    ceremonyTime: '',
    receptionTime: '',
    story: '',
    invitationTemplate: 'floral-elegante',
  });

  // Fetch wedding data
  const { data: wedding, isLoading, error } = useQuery({
    queryKey: ['my-wedding'],
    queryFn: async () => {
      const response = await apiClient.weddingApi.getMyWedding();
      return response.data;
    },
  });

  // Update form when wedding data loads
  useEffect(() => {
    if (wedding) {
      setFormData({
        coupleName1: wedding.coupleName1 || '',
        coupleName2: wedding.coupleName2 || '',
        weddingDate: wedding.weddingDate ? wedding.weddingDate.split('T')[0] : '',
        venueName: wedding.venueName || '',
        venueAddress: wedding.venueAddress || '',
        ceremonyTime: wedding.ceremonyTime || '',
        receptionTime: wedding.receptionTime || '',
        invitationTemplate: (wedding as any).invitationTemplate || 'floral-elegante',
        story: wedding.story || '',
      });
    }
  }, [wedding]);

  // Create wedding mutation
  const createWeddingMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      
      return apiClient.weddingApi.create({
        coupleName1: data.coupleName1,
        coupleName2: data.coupleName2,
        weddingDate: new Date(data.weddingDate).toISOString(),
        venueName: data.venueName || undefined,
        venueAddress: data.venueAddress || undefined,
        ceremonyTime: data.ceremonyTime || undefined,
        receptionTime: data.receptionTime || undefined,
        story: data.story || undefined,
        invitationTemplate: data.invitationTemplate || 'floral-elegante',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-wedding'] });
      setIsEditing(false);
      toast.success('Evento criado.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao criar casamento');
    },
  });

  // Update wedding mutation
  const updateWeddingMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!wedding?.id) throw new Error('Wedding ID not found');
      
      
      const payload = {
        coupleName1: data.coupleName1,
        coupleName2: data.coupleName2,
        weddingDate: new Date(data.weddingDate).toISOString(),
        venueName: data.venueName || undefined,
        venueAddress: data.venueAddress || undefined,
        ceremonyTime: data.ceremonyTime || undefined,
        receptionTime: data.receptionTime || undefined,
        story: data.story || undefined,
        invitationTemplate: data.invitationTemplate || 'floral-elegante',
      };
      
      
      return apiClient.weddingApi.update(wedding.id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-wedding'] });
      setIsEditing(false);
      toast.success('Informações atualizadas.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao atualizar casamento');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.coupleName1 || !formData.coupleName2 || !formData.weddingDate) {
      toast.error('Por favor, preencha os campos obrigatórios: Noivo(a) 1, Noivo(a) 2 e Data do Casamento');
      return;
    }

    if (wedding?.id) {
      updateWeddingMutation.mutate(formData);
    } else {
      createWeddingMutation.mutate(formData);
    }
  };

  const handleCancel = () => {
    if (wedding) {
      setFormData({
        coupleName1: wedding.coupleName1 || '',
        coupleName2: wedding.coupleName2 || '',
        weddingDate: wedding.weddingDate ? wedding.weddingDate.split('T')[0] : '',
        venueName: wedding.venueName || '',
        venueAddress: wedding.venueAddress || '',
        ceremonyTime: wedding.ceremonyTime || '',
        receptionTime: wedding.receptionTime || '',
        story: wedding.story || '',
        invitationTemplate: wedding.invitationTemplate || 'floral-elegante',
      });
      setIsEditing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6">
            <p className="text-center text-yellow-800">
              Erro ao carregar informações do casamento. Tente novamente.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Se não tem casamento, sempre em modo de edição/criação
  const showCreateForm = !wedding;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl mb-1 sm:mb-2">
            {wedding ? 'O meu evento' : 'Criar evento'}
          </h1>
          <p className="text-ink-soft">
            {wedding
              ? 'Os detalhes do vosso grande dia, tal como aparecem nos convites.'
              : 'Preencha as informações principais do evento.'}
          </p>
        </div>
        {wedding && !isEditing && (
          <Button onClick={() => setIsEditing(true)} variant="outline" className="w-full sm:w-auto">
            <Edit2 className="h-4 w-4 mr-2" />
            Editar
          </Button>
        )}
      </div>

      {/* Modo Visualização */}
      {!isEditing && !showCreateForm && wedding && (
        <div className="space-y-6">
          {/* Card Principal */}
          <Card className="relative overflow-hidden border-blush-deep/60 bg-gradient-to-br from-blush-soft via-white to-blush">
            <Petal className="absolute -right-10 -top-14 h-44 w-44 text-blush-deep/45" />
            <CardHeader className="relative">
              <div className="flex items-center gap-3 min-w-0">
                <div className="shrink-0 rounded-full bg-white p-2.5 shadow-sm ring-1 ring-blush-deep/60 sm:p-3">
                  <Heart className="h-6 w-6 text-brand" fill="currentColor" />
                </div>
                <div className="min-w-0">
                  <CardTitle className="break-words text-2xl sm:text-4xl">
                    {[wedding.coupleName1, wedding.coupleName2].filter((n: string | null) => n?.trim()).join(' & ')}
                  </CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    {wedding.weddingDate && (
                      <span className="flex items-start gap-2 mt-1">
                        <Calendar className="mt-0.5 h-4 w-4 shrink-0" />
                        {new Date(wedding.weddingDate).toLocaleDateString('pt-PT', {
                          weekday: 'long',
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                    )}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative space-y-4">
              {wedding.story && (
                <div className="rounded-2xl border border-blush-deep/60 bg-white/80 p-4">
                  <h3 className="font-semibold text-sm text-ink-soft mb-2">Nossa História</h3>
                  <p className="text-ink-soft whitespace-pre-wrap break-words">{wedding.story}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Detalhes do Local e Horários */}
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
            {/* Local */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MapPin className="h-5 w-5 text-brand" />
                  Local do Evento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {wedding.venueName ? (
                  <>
                    <div>
                      <Label className="text-xs text-ink-soft/80">Nome do Local</Label>
                      <p className="font-medium break-words">{wedding.venueName}</p>
                    </div>
                    {wedding.venueAddress && (
                      <div>
                        <Label className="text-xs text-ink-soft/80">Endereço</Label>
                        <p className="text-sm text-ink-soft break-words">{wedding.venueAddress}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-ink-soft/60 italic">Nenhum local definido</p>
                )}
              </CardContent>
            </Card>

            {/* Horários */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="h-5 w-5 text-brand" />
                  Horários
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {wedding.ceremonyTime || wedding.receptionTime ? (
                  <>
                    {wedding.ceremonyTime && (
                      <div>
                        <Label className="text-xs text-ink-soft/80">Cerimônia</Label>
                        <p className="font-medium">{wedding.ceremonyTime}</p>
                      </div>
                    )}
                    {wedding.receptionTime && (
                      <div>
                        <Label className="text-xs text-ink-soft/80">Recepção</Label>
                        <p className="font-medium">{wedding.receptionTime}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-ink-soft/60 italic">Nenhum horário definido</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Informações Adicionais */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informações Adicionais</CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-ink-soft/80">Data de Criação</Label>
                <p className="text-sm">
                  {new Date(wedding.createdAt).toLocaleDateString('pt-PT', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <div>
                <Label className="text-xs text-ink-soft/80">Última Atualização</Label>
                <p className="text-sm">
                  {new Date(wedding.updatedAt).toLocaleDateString('pt-PT', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modo Edição/Criação */}
      {(isEditing || showCreateForm) && (
        <Card>
          <CardHeader>
            <CardTitle>
              {showCreateForm ? 'Criar Casamento' : 'Editar Informações'}
            </CardTitle>
            <CardDescription>
              {showCreateForm
                ? 'Preencha as informações do seu casamento'
                : 'Atualize as informações conforme necessário'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Nomes do Casal */}
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Heart className="h-5 w-5 text-brand" />
                  Informações do Casal
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="coupleName1">Noivo(a) 1 *</Label>
                    <Input
                      id="coupleName1"
                      placeholder="Nome completo"
                      value={formData.coupleName1}
                      onChange={(e) => setFormData({ ...formData, coupleName1: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="coupleName2">Noivo(a) 2 *</Label>
                    <Input
                      id="coupleName2"
                      placeholder="Nome completo"
                      value={formData.coupleName2}
                      onChange={(e) => setFormData({ ...formData, coupleName2: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Data */}
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-brand" />
                  Data do Casamento
                </h3>
                <div>
                  <Label htmlFor="weddingDate">Data *</Label>
                  <Input
                    id="weddingDate"
                    type="date"
                    className="min-w-0 appearance-none"
                    value={formData.weddingDate}
                    onChange={(e) => setFormData({ ...formData, weddingDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Local */}
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-brand" />
                  Local do Evento
                </h3>
                <div>
                  <Label htmlFor="venueName">Nome do Local</Label>
                  <Input
                    id="venueName"
                    placeholder="Ex: Fazenda Vista Alegre"
                    value={formData.venueName}
                    onChange={(e) => setFormData({ ...formData, venueName: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="venueAddress">Endereço Completo</Label>
                  <Input
                    id="venueAddress"
                    placeholder="Rua, número, bairro, cidade"
                    value={formData.venueAddress}
                    onChange={(e) => setFormData({ ...formData, venueAddress: e.target.value })}
                  />
                </div>
              </div>

              {/* Horários */}
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Clock className="h-5 w-5 text-brand" />
                  Horários
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="ceremonyTime">Hora da Cerimônia</Label>
                    <Input
                      id="ceremonyTime"
                      type="time"
                      className="min-w-0 appearance-none"
                      value={formData.ceremonyTime}
                      onChange={(e) => setFormData({ ...formData, ceremonyTime: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="receptionTime">Hora da Recepção</Label>
                    <Input
                      id="receptionTime"
                      type="time"
                      className="min-w-0 appearance-none"
                      value={formData.receptionTime}
                      onChange={(e) => setFormData({ ...formData, receptionTime: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* História */}
              <div className="space-y-4">
                <h3 className="font-semibold">Nossa História (opcional)</h3>
                <div>
                  <Label htmlFor="story">Conte sua história de amor</Label>
                  <Textarea
                    id="story"
                    placeholder="Como vocês se conheceram? Momento especial que querem compartilhar..."
                    value={formData.story}
                    onChange={(e) => setFormData({ ...formData, story: e.target.value })}
                    rows={5}
                  />
                </div>
              </div>

              {/* Seletor de Template de Convite */}
              <div className="min-w-0 space-y-4 pt-6 border-t">
                <div className="flex items-center gap-2 mb-4">
                  <Palette className="h-5 w-5 text-brand" />
                  <h3 className="font-semibold text-lg">Design do Convite</h3>
                </div>
                <InvitationTemplateSelectorV2
                  selectedTemplate={formData.invitationTemplate}
                  onTemplateSelect={(templateId) =>
                    setFormData({ ...formData, invitationTemplate: templateId })
                  }
                />
              </div>

              {/* Botões */}
              <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex gap-3 border-t bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4 sm:backdrop-blur-none">
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={createWeddingMutation.isPending || updateWeddingMutation.isPending}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {createWeddingMutation.isPending || updateWeddingMutation.isPending
                    ? 'Salvando...'
                    : showCreateForm
                    ? 'Criar Casamento'
                    : 'Salvar Alterações'}
                </Button>
                {!showCreateForm && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                    disabled={createWeddingMutation.isPending || updateWeddingMutation.isPending}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancelar
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

