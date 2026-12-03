'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { giftsApi } from '@/lib/api-client';
import { useWedding } from '@/hooks/use-wedding';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/utils';
import { Plus, Gift, Heart, DollarSign } from 'lucide-react';

export default function GiftsPage() {
  const { data: wedding } = useWedding();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [newGift, setNewGift] = useState({
    type: 'PHYSICAL_ITEM',
    name: '',
    description: '',
    price: '',
    isFund: false,
    fundGoal: '',
  });

  const { data: gifts = [] } = useQuery({
    queryKey: ['gifts', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return [];
      const { data } = await giftsApi.getAll(wedding.id);
      return data;
    },
    enabled: !!wedding?.id,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => giftsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gifts'] });
      toast({ title: 'Presente adicionado com sucesso!' });
      setIsAdding(false);
      setNewGift({
        type: 'PHYSICAL_ITEM',
        name: '',
        description: '',
        price: '',
        isFund: false,
        fundGoal: '',
      });
    },
    onError: () => {
      toast({ title: 'Erro ao adicionar presente', variant: 'destructive' });
    },
  });

  const handleAdd = () => {
    if (!wedding?.id || !newGift.name) return;

    const data: any = {
      weddingId: wedding.id,
      type: newGift.type,
      name: newGift.name,
      description: newGift.description,
    };

    if (newGift.type === 'CASH_FUND') {
      data.isFund = true;
      data.fundGoal = parseFloat(newGift.fundGoal);
    } else {
      data.price = parseFloat(newGift.price);
    }

    createMutation.mutate(data);
  };

  const physicalGifts = gifts.filter((g: any) => !g.isFund);
  const funds = gifts.filter((g: any) => g.isFund);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl leading-tight text-ink sm:text-4xl mb-2">Lista de Presentes</h1>
        <p className="text-ink-soft">Gerencie sua lista e fundos de contribuição</p>
      </div>

      {/* Summary */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-ink-soft">Total de Presentes</p>
                <p className="text-2xl font-bold">{physicalGifts.length}</p>
              </div>
              <Gift className="h-8 w-8 text-brand" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-ink-soft">Comprados</p>
                <p className="text-2xl font-bold">
                  {physicalGifts.filter((g: any) => g.status === 'PURCHASED').length}
                </p>
              </div>
              <Heart className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-ink-soft">Fundos Arrecadados</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(funds.reduce((sum: number, f: any) => sum + f.fundRaised, 0))}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Gift */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Presentes</CardTitle>
              <CardDescription>Adicione itens ou fundos de contribuição</CardDescription>
            </div>
            <Button onClick={() => setIsAdding(!isAdding)}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Presente
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isAdding && (
            <div className="mb-6 p-4 border rounded-lg bg-paper">
              <h3 className="font-semibold mb-4">Novo Presente</h3>
              <div className="space-y-4">
                <select
                  className="w-full border rounded-md px-3 py-2"
                  value={newGift.type}
                  onChange={(e) => setNewGift({ ...newGift, type: e.target.value })}
                >
                  <option value="PHYSICAL_ITEM">Presente Físico</option>
                  <option value="CASH_FUND">Fundo de Contribuição</option>
                  <option value="EXPERIENCE">Experiência</option>
                </select>
                <Input
                  placeholder="Nome do presente"
                  value={newGift.name}
                  onChange={(e) => setNewGift({ ...newGift, name: e.target.value })}
                />
                <Input
                  placeholder="Descrição"
                  value={newGift.description}
                  onChange={(e) => setNewGift({ ...newGift, description: e.target.value })}
                />
                {newGift.type === 'CASH_FUND' ? (
                  <Input
                    type="number"
                    placeholder="Meta do fundo"
                    value={newGift.fundGoal}
                    onChange={(e) => setNewGift({ ...newGift, fundGoal: e.target.value })}
                  />
                ) : (
                  <Input
                    type="number"
                    placeholder="Preço"
                    value={newGift.price}
                    onChange={(e) => setNewGift({ ...newGift, price: e.target.value })}
                  />
                )}
              </div>
              <div className="flex gap-2 mt-4">
                <Button onClick={handleAdd} disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
                <Button variant="outline" onClick={() => setIsAdding(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {/* Funds */}
          {funds.length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold mb-3">Fundos de Contribuição</h3>
              <div className="grid md:grid-cols-2 gap-4">
                {funds.map((fund: any) => (
                  <Card key={fund.id}>
                    <CardContent className="pt-6">
                      <h4 className="font-semibold mb-2">{fund.name}</h4>
                      <p className="text-sm text-ink-soft mb-3">{fund.description}</p>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Arrecadado</span>
                          <span className="font-semibold">{formatCurrency(fund.fundRaised)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Meta</span>
                          <span>{formatCurrency(fund.fundGoal)}</span>
                        </div>
                        <div className="w-full bg-sand rounded-full h-2">
                          <div
                            className="bg-brand h-2 rounded-full"
                            style={{ width: `${Math.min((fund.fundRaised / fund.fundGoal) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Physical Gifts */}
          <h3 className="font-semibold mb-3">Presentes Físicos</h3>
          <div className="grid md:grid-cols-3 gap-4">
            {physicalGifts.length === 0 ? (
              <div className="col-span-3 text-center py-8 text-ink-soft/80">
                Nenhum presente adicionado ainda
              </div>
            ) : (
              physicalGifts.map((gift: any) => (
                <Card key={gift.id}>
                  <CardContent className="pt-6">
                    <h4 className="font-semibold mb-2">{gift.name}</h4>
                    <p className="text-sm text-ink-soft mb-3">{gift.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-lg">{formatCurrency(gift.price)}</span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          gift.status === 'PURCHASED'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {gift.status === 'PURCHASED' ? 'Comprado' : 'Disponível'}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

