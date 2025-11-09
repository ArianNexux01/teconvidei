'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Users, CheckCircle, XCircle, Clock, DollarSign, Gift, Heart, Calendar } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/contexts/auth-context';

export default function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [showCreateWedding, setShowCreateWedding] = useState(false);
  const [formData, setFormData] = useState({
    coupleName1: '',
    coupleName2: '',
    weddingDate: '',
    venueName: '',
    venueAddress: '',
    ceremonyTime: '',
    receptionTime: '',
  });

  // Fetch wedding data
  const { data: wedding, isLoading } = useQuery({
    queryKey: ['my-wedding'],
    queryFn: async () => {
      const response = await apiClient.weddingApi.getMyWedding();
      return response.data || null;
    },
    enabled: user?.role === 'COUPLE_ADMIN',
  });

  // Create wedding mutation
  const createWeddingMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return apiClient.weddingApi.create({
        coupleName1: data.coupleName1,
        coupleName2: data.coupleName2,
        weddingDate: new Date(data.weddingDate).toISOString(),
        venueName: data.venueName,
        venueAddress: data.venueAddress,
        ceremonyTime: data.ceremonyTime,
        receptionTime: data.receptionTime,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-wedding'] });
      setShowCreateWedding(false);
      setFormData({
        coupleName1: '',
        coupleName2: '',
        weddingDate: '',
        venueName: '',
        venueAddress: '',
        ceremonyTime: '',
        receptionTime: '',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.coupleName1 || !formData.coupleName2 || !formData.weddingDate) {
      alert('Por favor, preencha os campos obrigatórios: Noivo(a) 1, Noivo(a) 2 e Data do Casamento');
      return;
    }
    createWeddingMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  // Se não tem casamento, mostra o formulário
  if (!wedding && user?.role === 'COUPLE_ADMIN') {
    return (
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-pink-100 mb-4">
            <Heart className="h-8 w-8 text-pink-600" />
          </div>
          <h1 className="font-serif text-4xl font-bold mb-2">Bem-vindos! 💕</h1>
          <p className="text-gray-600">Vamos começar criando seu casamento</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Criar Meu Casamento</CardTitle>
            <CardDescription>Preencha as informações principais do seu grande dia</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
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

              <div>
                <Label htmlFor="weddingDate">Data do Casamento *</Label>
                <Input
                  id="weddingDate"
                  type="date"
                  value={formData.weddingDate}
                  onChange={(e) => setFormData({ ...formData, weddingDate: e.target.value })}
                  required
                />
              </div>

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
                <Label htmlFor="venueAddress">Endereço do Local</Label>
                <Input
                  id="venueAddress"
                  placeholder="Rua, número, cidade"
                  value={formData.venueAddress}
                  onChange={(e) => setFormData({ ...formData, venueAddress: e.target.value })}
                />
              </div>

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

              <Button
                type="submit"
                className="w-full"
                disabled={createWeddingMutation.isPending}
              >
                {createWeddingMutation.isPending ? 'Criando...' : 'Criar Meu Casamento'}
              </Button>

              {createWeddingMutation.isError && (
                <p className="text-sm text-red-600 text-center">
                  Erro ao criar casamento. Tente novamente.
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Se tem casamento, mostra o dashboard normal
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-4xl font-bold mb-2">
          {wedding ? `${wedding.coupleName1} & ${wedding.coupleName2}` : 'Bem-vindos!'} 💕
        </h1>
        <p className="text-gray-600">
          {wedding && wedding.weddingDate
            ? `Casamento em ${new Date(wedding.weddingDate).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })}`
            : 'Acompanhe o progresso do planejamento do seu casamento'}
        </p>
      </div>

      {wedding && (
        <Card className="bg-gradient-to-r from-pink-50 to-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="bg-white p-3 rounded-lg">
                <Calendar className="h-6 w-6 text-pink-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-2">Detalhes do Casamento</h3>
                <div className="grid md:grid-cols-2 gap-2 text-sm">
                  {wedding.venueName && (
                    <p>
                      <span className="font-medium">Local:</span> {wedding.venueName}
                    </p>
                  )}
                  {wedding.venueAddress && (
                    <p>
                      <span className="font-medium">Endereço:</span> {wedding.venueAddress}
                    </p>
                  )}
                  {wedding.ceremonyTime && (
                    <p>
                      <span className="font-medium">Cerimônia:</span> {wedding.ceremonyTime}
                    </p>
                  )}
                  {wedding.receptionTime && (
                    <p>
                      <span className="font-medium">Recepção:</span> {wedding.receptionTime}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatsCard
          title="Total de Convidados"
          value="0"
          icon={<Users className="h-5 w-5" />}
          color="text-blue-600"
        />
        <StatsCard
          title="Confirmados"
          value="0"
          icon={<CheckCircle className="h-5 w-5" />}
          color="text-green-600"
        />
        <StatsCard
          title="Pendentes"
          value="0"
          icon={<Clock className="h-5 w-5" />}
          color="text-yellow-600"
        />
        <StatsCard
          title="Orçamento Total"
          value="R$ 0,00"
          icon={<DollarSign className="h-5 w-5" />}
          color="text-purple-600"
        />
        <StatsCard
          title="Presentes"
          value="0"
          icon={<Gift className="h-5 w-5" />}
          color="text-pink-600"
        />
        <StatsCard
          title="Declinados"
          value="0"
          icon={<XCircle className="h-5 w-5" />}
          color="text-red-600"
        />
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Próximas Tarefas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <p>Nenhuma tarefa pendente no momento</p>
            <p className="text-sm mt-2">Comece adicionando seus convidados ou buscando fornecedores!</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatsCard({ title, value, icon, color }: any) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 mb-1">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
          <div className={`${color} bg-gray-100 p-3 rounded-lg`}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}
