'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
      console.log('📤 CREATE WEDDING - Frontend');
      console.log('📦 Dados:', data);
      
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
      toast.success('Casamento criado com sucesso! 💕');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao criar casamento');
    },
  });

  // Update wedding mutation
  const updateWeddingMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!wedding?.id) throw new Error('Wedding ID not found');
      
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📤 UPDATE WEDDING - Frontend');
      console.log('📋 Wedding ID:', wedding.id);
      console.log('📦 Form Data:', data);
      console.log('📊 Campos:', Object.keys(data).join(', '));
      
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
      
      console.log('📤 Payload:', JSON.stringify(payload, null, 2));
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      return apiClient.weddingApi.update(wedding.id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-wedding'] });
      setIsEditing(false);
      toast.success('Informações atualizadas com sucesso! 💕');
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold mb-2">
            {wedding ? 'Informações do Casamento' : 'Criar Casamento'} 💕
          </h1>
          <p className="text-gray-600">
            {wedding
              ? 'Visualize e edite as informações do seu grande dia'
              : 'Preencha as informações principais do seu casamento'}
          </p>
        </div>
        {wedding && !isEditing && (
          <Button onClick={() => setIsEditing(true)} variant="outline">
            <Edit2 className="h-4 w-4 mr-2" />
            Editar
          </Button>
        )}
      </div>

      {/* Modo Visualização */}
      {!isEditing && !showCreateForm && wedding && (
        <div className="space-y-6">
          {/* Card Principal */}
          <Card className="bg-gradient-to-br from-pink-50 via-white to-blue-50">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="bg-pink-100 p-3 rounded-full">
                  <Heart className="h-6 w-6 text-pink-600" />
                </div>
                <div>
                  <CardTitle className="text-2xl">
                    {wedding.coupleName1} & {wedding.coupleName2}
                  </CardTitle>
                  <CardDescription className="text-base">
                    {wedding.weddingDate && (
                      <span className="flex items-center gap-2 mt-1">
                        <Calendar className="h-4 w-4" />
                        {new Date(wedding.weddingDate).toLocaleDateString('pt-BR', {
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
            <CardContent className="space-y-4">
              {wedding.story && (
                <div className="p-4 bg-white/70 rounded-lg border border-pink-100">
                  <h3 className="font-semibold text-sm text-gray-700 mb-2">Nossa História</h3>
                  <p className="text-gray-600 whitespace-pre-wrap">{wedding.story}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Detalhes do Local e Horários */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Local */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MapPin className="h-5 w-5 text-blue-600" />
                  Local do Evento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {wedding.venueName ? (
                  <>
                    <div>
                      <Label className="text-xs text-gray-500">Nome do Local</Label>
                      <p className="font-medium">{wedding.venueName}</p>
                    </div>
                    {wedding.venueAddress && (
                      <div>
                        <Label className="text-xs text-gray-500">Endereço</Label>
                        <p className="text-sm text-gray-600">{wedding.venueAddress}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-400 italic">Nenhum local definido</p>
                )}
              </CardContent>
            </Card>

            {/* Horários */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="h-5 w-5 text-purple-600" />
                  Horários
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {wedding.ceremonyTime || wedding.receptionTime ? (
                  <>
                    {wedding.ceremonyTime && (
                      <div>
                        <Label className="text-xs text-gray-500">Cerimônia</Label>
                        <p className="font-medium">{wedding.ceremonyTime}</p>
                      </div>
                    )}
                    {wedding.receptionTime && (
                      <div>
                        <Label className="text-xs text-gray-500">Recepção</Label>
                        <p className="font-medium">{wedding.receptionTime}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-400 italic">Nenhum horário definido</p>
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
                <Label className="text-xs text-gray-500">Data de Criação</Label>
                <p className="text-sm">
                  {new Date(wedding.createdAt).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <div>
                <Label className="text-xs text-gray-500">Última Atualização</Label>
                <p className="text-sm">
                  {new Date(wedding.updatedAt).toLocaleDateString('pt-BR', {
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
                  <Heart className="h-5 w-5 text-pink-600" />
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
                  <Calendar className="h-5 w-5 text-blue-600" />
                  Data do Casamento
                </h3>
                <div>
                  <Label htmlFor="weddingDate">Data *</Label>
                  <Input
                    id="weddingDate"
                    type="date"
                    value={formData.weddingDate}
                    onChange={(e) => setFormData({ ...formData, weddingDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Local */}
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-green-600" />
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
                  <Clock className="h-5 w-5 text-purple-600" />
                  Horários
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="ceremonyTime">Hora da Cerimônia</Label>
                    <Input
                      id="ceremonyTime"
                      type="time"
                      value={formData.ceremonyTime}
                      onChange={(e) => setFormData({ ...formData, ceremonyTime: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="receptionTime">Hora da Recepção</Label>
                    <Input
                      id="receptionTime"
                      type="time"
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
              <div className="space-y-4 pt-6 border-t">
                <div className="flex items-center gap-2 mb-4">
                  <Palette className="h-5 w-5 text-pink-600" />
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
              <div className="flex gap-3 pt-4 border-t">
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

