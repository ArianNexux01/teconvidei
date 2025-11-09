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
import { Table2, Plus, Pencil, Trash2, Users, UserPlus, UserMinus, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const tableShapes = [
  { value: 'round', label: 'Redonda' },
  { value: 'rectangular', label: 'Retangular' },
  { value: 'square', label: 'Quadrada' },
];

export default function SeatingPage() {
  const queryClient = useQueryClient();
  const [showAddTableForm, setShowAddTableForm] = useState(false);
  const [editingTable, setEditingTable] = useState<any>(null);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  const [tableFormData, setTableFormData] = useState({
    name: '',
    capacity: 8,
    shape: 'round',
  });

  // Fetch wedding
  const { data: wedding } = useQuery({
    queryKey: ['my-wedding'],
    queryFn: async () => {
      const response = await apiClient.weddingApi.getMyWedding();
      return response.data;
    },
  });

  // Fetch tables
  const { data: tables, isLoading } = useQuery({
    queryKey: ['tables', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return [];
      const response = await apiClient.seatingApi.getTables(wedding.id);
      return response.data;
    },
    enabled: !!wedding?.id,
  });

  // Fetch guests
  const { data: guests } = useQuery({
    queryKey: ['guests', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return [];
      const response = await apiClient.guestsApi.getAll(wedding.id);
      return response.data;
    },
    enabled: !!wedding?.id,
  });

  // Create table mutation
  const createTableMutation = useMutation({
    mutationFn: (data: any) =>
      apiClient.seatingApi.createTable({ ...data, weddingId: wedding?.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      toast.success('Mesa criada com sucesso!');
      resetTableForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao criar mesa');
    },
  });

  // Update table mutation
  const updateTableMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      apiClient.seatingApi.updateTable(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      toast.success('Mesa atualizada com sucesso!');
      resetTableForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao atualizar mesa');
    },
  });

  // Delete table mutation
  const deleteTableMutation = useMutation({
    mutationFn: (id: string) => apiClient.seatingApi.deleteTable(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      toast.success('Mesa removida com sucesso!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao remover mesa');
    },
  });

  // Assign guest mutation
  const assignGuestMutation = useMutation({
    mutationFn: ({ guestId, tableId }: { guestId: string; tableId: string }) =>
      apiClient.seatingApi.assignGuest(guestId, tableId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      toast.success('Convidado atribuído à mesa!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao atribuir convidado');
    },
  });

  // Unassign guest mutation
  const unassignGuestMutation = useMutation({
    mutationFn: (guestId: string) => apiClient.seatingApi.unassignGuest(guestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      toast.success('Convidado removido da mesa!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao remover convidado');
    },
  });

  const resetTableForm = () => {
    setTableFormData({
      name: '',
      capacity: 8,
      shape: 'round',
    });
    setShowAddTableForm(false);
    setEditingTable(null);
  };

  const handleSubmitTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableFormData.name) {
      toast.error('Nome da mesa é obrigatório');
      return;
    }

    if (editingTable) {
      updateTableMutation.mutate({ id: editingTable.id, data: tableFormData });
    } else {
      createTableMutation.mutate(tableFormData);
    }
  };

  const handleEditTable = (table: any) => {
    setEditingTable(table);
    setTableFormData({
      name: table.name,
      capacity: table.capacity,
      shape: table.shape || 'round',
    });
    setShowAddTableForm(true);
  };

  const handleDeleteTable = (id: string) => {
    if (confirm('Tem certeza que deseja remover esta mesa?')) {
      deleteTableMutation.mutate(id);
    }
  };

  const handleAssignGuest = (guestId: string) => {
    if (!selectedTable) {
      toast.error('Selecione uma mesa primeiro');
      return;
    }
    assignGuestMutation.mutate({ guestId, tableId: selectedTable });
  };

  const handleUnassignGuest = (guestId: string) => {
    if (confirm('Remover este convidado da mesa?')) {
      unassignGuestMutation.mutate(guestId);
    }
  };

  // Get guests without table
  const guestsWithoutTable = guests?.filter((guest: any) => !guest.tableId);

  // Get guests by table
  const getGuestsByTable = (tableId: string) => {
    return guests?.filter((guest: any) => guest.tableId === tableId) || [];
  };

  const totalSeated = guests?.filter((g: any) => g.tableId).length || 0;
  const totalCapacity = tables?.reduce((sum: number, t: any) => sum + t.capacity, 0) || 0;

  if (!wedding) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            Crie um casamento primeiro para organizar mesas.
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
          <h1 className="font-serif text-3xl font-bold mb-2">Organização de Mesas</h1>
          <p className="text-gray-600">Organize os convidados nas mesas</p>
        </div>
        <Button onClick={() => setShowAddTableForm(!showAddTableForm)}>
          <Plus className="h-4 w-4 mr-2" />
          {showAddTableForm ? 'Cancelar' : 'Adicionar Mesa'}
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total de Mesas</p>
                <p className="text-2xl font-bold">{tables?.length || 0}</p>
              </div>
              <Table2 className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Lugares Ocupados</p>
                <p className="text-2xl font-bold">
                  {totalSeated} / {totalCapacity}
                </p>
              </div>
              <Users className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Sem Mesa</p>
                <p className="text-2xl font-bold">{guestsWithoutTable?.length || 0}</p>
              </div>
              <UserPlus className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add/Edit Table Form */}
      {showAddTableForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingTable ? 'Editar Mesa' : 'Adicionar Mesa'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitTable} className="space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="name">Nome da Mesa *</Label>
                  <Input
                    id="name"
                    placeholder="Ex: Mesa 1"
                    value={tableFormData.name}
                    onChange={(e) =>
                      setTableFormData({ ...tableFormData, name: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="capacity">Capacidade *</Label>
                  <Input
                    id="capacity"
                    type="number"
                    min="1"
                    max="50"
                    value={tableFormData.capacity}
                    onChange={(e) =>
                      setTableFormData({ ...tableFormData, capacity: Number(e.target.value) })
                    }
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="shape">Formato</Label>
                  <Select
                    value={tableFormData.shape}
                    onValueChange={(value) =>
                      setTableFormData({ ...tableFormData, shape: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {tableShapes.map((shape) => (
                        <SelectItem key={shape.value} value={shape.value}>
                          {shape.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={createTableMutation.isPending || updateTableMutation.isPending}
                >
                  {createTableMutation.isPending || updateTableMutation.isPending
                    ? 'Salvando...'
                    : editingTable
                    ? 'Atualizar'
                    : 'Adicionar'}
                </Button>
                <Button type="button" variant="outline" onClick={resetTableForm}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Tables List */}
        <Card>
          <CardHeader>
            <CardTitle>Mesas ({tables?.length || 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center text-muted-foreground">Carregando...</p>
            ) : tables?.length === 0 ? (
              <div className="text-center py-8">
                <Table2 className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                <p className="text-muted-foreground">Nenhuma mesa criada ainda</p>
              </div>
            ) : (
              <div className="space-y-2">
                {tables?.map((table: any) => {
                  const guestsAtTable = getGuestsByTable(table.id);
                  const isSelected = selectedTable === table.id;
                  return (
                    <div
                      key={table.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        isSelected ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedTable(table.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{table.name}</p>
                            <Badge variant="outline">
                              {tableShapes.find((s) => s.value === table.shape)?.label}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 mt-2">
                            <div className="flex items-center gap-1 text-sm">
                              <Users className="h-4 w-4 text-gray-500" />
                              <span>
                                {guestsAtTable.length} / {table.capacity}
                              </span>
                            </div>
                            {guestsAtTable.length >= table.capacity && (
                              <Badge className="bg-yellow-100 text-yellow-800">Lotada</Badge>
                            )}
                          </div>
                          {guestsAtTable.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {guestsAtTable.map((guest: any) => (
                                <div
                                  key={guest.id}
                                  className="flex items-center justify-between text-sm bg-white px-2 py-1 rounded"
                                >
                                  <span>
                                    {guest.firstName} {guest.lastName}
                                  </span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleUnassignGuest(guest.id);
                                    }}
                                    className="text-red-600 hover:text-red-800"
                                  >
                                    <UserMinus className="h-3 w-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditTable(table);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTable(table.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Guests Without Table */}
        <Card>
          <CardHeader>
            <CardTitle>
              Convidados sem Mesa ({guestsWithoutTable?.length || 0})
            </CardTitle>
            <CardDescription>
              {selectedTable
                ? 'Clique em um convidado para atribuí-lo à mesa selecionada'
                : 'Selecione uma mesa primeiro'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {guestsWithoutTable?.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-2" />
                <p className="text-muted-foreground">Todos os convidados estão alocados!</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {guestsWithoutTable?.map((guest: any) => (
                  <div
                    key={guest.id}
                    className={`p-3 border rounded-lg ${
                      selectedTable
                        ? 'cursor-pointer hover:bg-gray-50'
                        : 'opacity-50 cursor-not-allowed'
                    }`}
                    onClick={() => selectedTable && handleAssignGuest(guest.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">
                          {guest.firstName} {guest.lastName}
                        </p>
                        {guest.familyGroup && (
                          <p className="text-sm text-gray-600">{guest.familyGroup}</p>
                        )}
                      </div>
                      {selectedTable && (
                        <UserPlus className="h-4 w-4 text-blue-600" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

