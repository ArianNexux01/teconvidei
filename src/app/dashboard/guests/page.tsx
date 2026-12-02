'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Plus, 
  Pencil, 
  Trash2, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Clock,
  UserPlus,
  Table2
} from 'lucide-react';
import { toast } from 'sonner';
import { PlanUsage } from '@/components/plan-usage';

const rsvpStatuses: Record<string, { label: string; color: string; icon: any }> = {
  PENDING: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  ACCEPTED: { label: 'Confirmado', color: 'bg-green-100 text-green-800', icon: CheckCircle2 },
  DECLINED: { label: 'Recusado', color: 'bg-red-100 text-red-800', icon: XCircle },
};

export default function GuestsPage() {
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingGuest, setEditingGuest] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  const [formData, setFormData] = useState({
    firstName: '',
    email: '',
    phone: '',
    tableId: '',
  });

  // Fetch wedding
  const { data: wedding } = useQuery({
    queryKey: ['my-wedding'],
    queryFn: async () => {
      const response = await apiClient.weddingApi.getMyWedding();
      return response.data;
    },
  });

  // Fetch guests
  const { data: guests, isLoading } = useQuery({
    queryKey: ['guests', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return [];
      const response = await apiClient.guestsApi.getAll(wedding.id);
      return response.data;
    },
    enabled: !!wedding?.id,
  });

  // Fetch tables
  const { data: tables } = useQuery({
    queryKey: ['tables', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return [];
      const response = await apiClient.seatingApi.getTables(wedding.id);
      return response.data;
    },
    enabled: !!wedding?.id,
  });

  // Fetch statistics
  const { data: stats } = useQuery({
    queryKey: ['guest-statistics', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return null;
      const response = await apiClient.guestsApi.getStatistics(wedding.id);
      return response.data;
    },
    enabled: !!wedding?.id,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => apiClient.guestsApi.create({ ...data, weddingId: wedding?.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      queryClient.invalidateQueries({ queryKey: ['guest-statistics'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      toast.success('Convidado adicionado com sucesso!');
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao adicionar convidado');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      apiClient.guestsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      queryClient.invalidateQueries({ queryKey: ['guest-statistics'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      toast.success('Convidado atualizado com sucesso!');
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao atualizar convidado');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.guestsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      queryClient.invalidateQueries({ queryKey: ['guest-statistics'] });
      toast.success('Convidado removido com sucesso!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao remover convidado');
    },
  });

  const resetForm = () => {
    setFormData({
      firstName: '',
      email: '',
      phone: '',
      tableId: '',
    });
    setShowAddForm(false);
    setEditingGuest(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName.trim()) {
      toast.error('Nome é obrigatório');
      return;
    }

    const submitData = {
      ...formData,
      firstName: formData.firstName.trim(),
      lastName: formData.firstName.trim(), // Use o mesmo nome para compatibilidade
      email: formData.email.trim() || undefined,
      phone: formData.phone.trim() || undefined,
      guestType: 'ADULT',
      tableId: formData.tableId || undefined,
    };

    if (editingGuest) {
      updateMutation.mutate({ id: editingGuest.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleEdit = (guest: any) => {
    setEditingGuest(guest);
    setFormData({
      firstName: guest.firstName,
      email: guest.email || '',
      phone: guest.phone || '',
      tableId: guest.tableId || '',
    });
    setShowAddForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja remover este convidado?')) {
      deleteMutation.mutate(id);
    }
  };

  // Filter guests
  const filteredGuests = guests?.filter((guest: any) => {
    const matchesSearch = 
      guest.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      guest.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      guest.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = 
      filterStatus === 'ALL' || guest.rsvpStatus === filterStatus;

    return matchesSearch && matchesStatus;
  });

  if (!wedding) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            Crie um casamento primeiro para gerenciar convidados.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold mb-2">Convidados</h1>
          <p className="text-gray-600">Gerencie sua lista de convidados</p>
        </div>
        <Button onClick={() => setShowAddForm(!showAddForm)}>
          <Plus className="h-4 w-4 mr-2" />
          {showAddForm ? 'Cancelar' : 'Adicionar Convidado'}
        </Button>
      </div>

      <PlanUsage />

      {/* Statistics */}
      {stats && (
        <div className="grid md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total</p>
                  <p className="text-2xl font-bold">{stats.total || 0}</p>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Confirmados</p>
                  <p className="text-2xl font-bold">{stats.accepted || 0}</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pendentes</p>
                  <p className="text-2xl font-bold">{stats.pending || 0}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Recusados</p>
                  <p className="text-2xl font-bold">{stats.declined || 0}</p>
                </div>
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Add/Edit Form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingGuest ? 'Editar Convidado' : 'Adicionar Convidado'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="firstName">Nome Completo *</Label>
                <Input
                  id="firstName"
                  placeholder="Ex: João Silva"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  required
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email (opcional)</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@exemplo.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Telefone (opcional)</Label>
                  <Input
                    id="phone"
                    placeholder="(11) 98765-4321"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="table">Mesa (opcional)</Label>
                <div className="flex gap-2">
                  <Select 
                    value={formData.tableId || undefined} 
                    onValueChange={(value) => setFormData({ ...formData, tableId: value })}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Selecione uma mesa (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {tables?.map((table: any) => (
                        <SelectItem key={table.id} value={table.id}>
                          {table.name} ({table.capacity} lugares)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formData.tableId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setFormData({ ...formData, tableId: '' })}
                      title="Remover mesa"
                    >
                      ✕
                    </Button>
                  )}
                </div>
                {formData.tableId && (
                  <p className="text-xs text-gray-500 mt-1">
                    Mesa selecionada. Clique no × para remover.
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {createMutation.isPending || updateMutation.isPending ? 'Salvando...' : editingGuest ? 'Atualizar' : 'Adicionar'}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search and Filter */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar por nome ou email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos</SelectItem>
                <SelectItem value="PENDING">Pendentes</SelectItem>
                <SelectItem value="ACCEPTED">Confirmados</SelectItem>
                <SelectItem value="DECLINED">Recusados</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Guests List */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Convidados ({filteredGuests?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground">Carregando...</p>
          ) : filteredGuests?.length === 0 ? (
            <div className="text-center py-8">
              <UserPlus className="h-12 w-12 mx-auto text-gray-400 mb-2" />
              <p className="text-muted-foreground">Nenhum convidado encontrado</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredGuests?.map((guest: any) => {
                const StatusIcon = rsvpStatuses[guest.rsvpStatus]?.icon || Clock;
                const guestTable = tables?.find((t: any) => t.id === guest.tableId);
                return (
                  <div
                    key={guest.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{guest.firstName}</p>
                        {guestTable && (
                          <Badge variant="outline" className="text-xs">
                            <Table2 className="h-3 w-3 mr-1" />
                            {guestTable.name}
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3 text-sm text-gray-600 mt-1">
                        {guest.email && <span>📧 {guest.email}</span>}
                        {guest.phone && <span>📱 {guest.phone}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={rsvpStatuses[guest.rsvpStatus]?.color}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {rsvpStatuses[guest.rsvpStatus]?.label}
                      </Badge>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEdit(guest)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(guest.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
