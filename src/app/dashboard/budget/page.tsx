'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { budgetApi } from '@/lib/api-client';
import { useWedding } from '@/hooks/use-wedding';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/utils';
import { Plus, DollarSign, TrendingUp, TrendingDown, Heart } from 'lucide-react';

const CATEGORIES = [
  'VENUE',
  'CATERING',
  'PHOTOGRAPHY',
  'VIDEOGRAPHY',
  'MUSIC',
  'FLOWERS',
  'DECORATION',
  'ATTIRE',
  'BEAUTY',
  'INVITATIONS',
  'FAVORS',
  'TRANSPORT',
  'ACCOMMODATION',
  'HONEYMOON',
  'RINGS',
  'GIFTS',
  'OTHER',
];

const categoryLabels: Record<string, string> = {
  VENUE: 'Local',
  CATERING: 'Buffet',
  PHOTOGRAPHY: 'Fotografia',
  VIDEOGRAPHY: 'Filmagem',
  MUSIC: 'Música',
  FLOWERS: 'Flores',
  DECORATION: 'Decoração',
  ATTIRE: 'Vestuário',
  BEAUTY: 'Beleza',
  INVITATIONS: 'Convites',
  FAVORS: 'Lembrancinhas',
  TRANSPORT: 'Transporte',
  ACCOMMODATION: 'Hospedagem',
  HONEYMOON: 'Lua de Mel',
  RINGS: 'Alianças',
  GIFTS: 'Presentes',
  OTHER: 'Outros',
};

export default function BudgetPage() {
  const { data: wedding } = useWedding();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [newItem, setNewItem] = useState({
    category: 'VENUE',
    name: '',
    estimatedCost: '',
  });

  const { data: items = [] } = useQuery({
    queryKey: ['budget', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return [];
      const { data } = await budgetApi.getAll(wedding.id);
      return data;
    },
    enabled: !!wedding?.id,
  });

  const { data: summary } = useQuery({
    queryKey: ['budget-summary', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return null;
      const { data } = await budgetApi.getSummary(wedding.id);
      return data;
    },
    enabled: !!wedding?.id,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => budgetApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget'] });
      queryClient.invalidateQueries({ queryKey: ['budget-summary'] });
      toast({ title: 'Item adicionado com sucesso!' });
      setIsAdding(false);
      setNewItem({ category: 'VENUE', name: '', estimatedCost: '' });
    },
    onError: () => {
      toast({ title: 'Erro ao adicionar item', variant: 'destructive' });
    },
  });

  const handleAdd = () => {
    if (!wedding?.id || !newItem.name || !newItem.estimatedCost) return;

    createMutation.mutate({
      weddingId: wedding.id,
      category: newItem.category,
      name: newItem.name,
      estimatedCost: parseFloat(newItem.estimatedCost),
    });
  };

  const difference = (summary?.totalEstimated || 0) - (summary?.totalActual || 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl mb-1 sm:mb-2">Orçamento</h1>
        <p className="text-ink-soft">Controle seus gastos e mantenha tudo organizado</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm text-ink-soft">Estimado</p>
                <p className="mt-1 font-display text-base leading-tight text-ink [overflow-wrap:anywhere] sm:text-2xl md:text-3xl">
                  {formatCurrency(summary?.totalEstimated || 0)}
                </p>
              </div>
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-brand sm:inline-flex"><DollarSign className="h-5 w-5" aria-hidden /></span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm text-ink-soft">Real</p>
                <p className="mt-1 font-display text-base leading-tight text-ink [overflow-wrap:anywhere] sm:text-2xl md:text-3xl">
                  {formatCurrency(summary?.totalActual || 0)}
                </p>
              </div>
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-brand sm:inline-flex"><TrendingUp className="h-5 w-5" aria-hidden /></span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm text-ink-soft">Pago</p>
                <p className="mt-1 font-display text-base leading-tight text-ink [overflow-wrap:anywhere] sm:text-2xl md:text-3xl">
                  {formatCurrency(summary?.totalPaid || 0)}
                </p>
              </div>
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-brand sm:inline-flex"><DollarSign className="h-5 w-5" aria-hidden /></span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm text-ink-soft">A Pagar</p>
                <p className="mt-1 font-display text-base leading-tight text-ink [overflow-wrap:anywhere] sm:text-2xl md:text-3xl">
                  {formatCurrency(summary?.remaining || 0)}
                </p>
              </div>
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-brand sm:inline-flex"><TrendingDown className="h-5 w-5" aria-hidden /></span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Difference Alert */}
      {difference !== 0 && (
        <div
          className={`rounded-[1.5rem] px-4 py-3 text-sm sm:px-5 sm:py-4 sm:text-base ${
            difference > 0 ? 'bg-[#EEF3EF] text-sage' : 'bg-red-50 text-red-800'
          }`}
        >
          {difference > 0 ? (
            <p>Você está {formatCurrency(Math.abs(difference))} abaixo do orçamento! 🎉</p>
          ) : (
            <p>Você está {formatCurrency(Math.abs(difference))} acima do orçamento. ⚠️</p>
          )}
        </div>
      )}

      {/* Budget Items */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <CardTitle>Itens do Orçamento</CardTitle>
              <CardDescription>Gerencie seus gastos por categoria</CardDescription>
            </div>
            <Button onClick={() => setIsAdding(!isAdding)} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Item
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Add Form */}
          {isAdding && (
            <div className="mb-6 rounded-[1.5rem] border border-blush-deep/60 bg-blush-soft p-4 sm:p-5">
              <h3 className="font-semibold mb-4">Novo Item</h3>
              <div className="grid md:grid-cols-3 gap-4">
                <select
                  className="h-11 w-full min-w-0 rounded-xl border border-hairline/80 bg-white px-4 text-sm focus:outline-none focus:ring-4 focus:ring-blush"
                  value={newItem.category}
                  onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {categoryLabels[cat]}
                    </option>
                  ))}
                </select>
                <Input
                  placeholder="Nome do item"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                />
                <Input
                  type="number"
                  placeholder="Valor estimado"
                  value={newItem.estimatedCost}
                  onChange={(e) => setNewItem({ ...newItem, estimatedCost: e.target.value })}
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-4 [&>*]:flex-1 sm:[&>*]:flex-none">
                <Button onClick={handleAdd} disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
                <Button variant="outline" onClick={() => setIsAdding(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {/* Items List */}
          <div className="space-y-3">
            {items.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center text-ink-soft/80">
                <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-blush text-brand"><Heart className="h-5 w-5" aria-hidden /></span>
                Ainda não há custos registados. Comece pelos maiores: local, comida e decoração.
              </div>
            ) : (
              items.map((item: any) => (
                <div key={item.id} className="flex flex-col gap-2 rounded-2xl border border-hairline/70 p-3 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4 hover:bg-blush-soft/60">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="shrink-0 px-2 py-1 bg-blush-soft text-brand text-xs rounded">
                        {categoryLabels[item.category]}
                      </span>
                      <h3 className="min-w-0 break-words font-semibold">{item.name}</h3>
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 sm:block sm:shrink-0 sm:text-right">
                    <p className="text-sm text-ink-soft">Estimado</p>
                    <p className="whitespace-nowrap font-semibold">{formatCurrency(item.estimatedCost)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

