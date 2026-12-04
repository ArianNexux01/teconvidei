'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { vendorContractsApi, weddingApi } from '@/lib/api-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ContractChat } from '@/components/contract-chat';
import { Briefcase, Calendar, DollarSign, User, ChevronDown, ChevronUp, Star } from 'lucide-react';

export default function MyContractsPage() {
  const [expandedContract, setExpandedContract] = useState<string | null>(null);

  // Get wedding first
  const { data: wedding } = useQuery({
    queryKey: ['my-wedding'],
    queryFn: async () => {
      const { data } = await weddingApi.getMyWedding();
      return data;
    },
  });

  const { data: contracts = [], isLoading } = useQuery({
    queryKey: ['my-wedding-contracts', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return [];
      const { data } = await vendorContractsApi.getWeddingContracts(wedding.id);
      return data;
    },
    enabled: !!wedding?.id,
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; label: string; color: string }> = {
      PENDING: { variant: 'secondary', label: 'Aguardando Resposta', color: 'bg-yellow-100 text-yellow-800' },
      ACCEPTED: { variant: 'default', label: 'Aceito', color: 'bg-green-100 text-green-800' },
      REJECTED: { variant: 'destructive', label: 'Rejeitado', color: 'bg-red-100 text-red-800' },
      BOOKED: { variant: 'default', label: 'Confirmado', color: 'bg-blue-100 text-blue-800' },
      COMPLETED: { variant: 'default', label: 'Concluído', color: 'bg-sand/60 text-ink' },
      CANCELLED: { variant: 'destructive', label: 'Cancelado', color: 'bg-red-100 text-red-800' },
    };
    const config = variants[status] || { variant: 'secondary', label: status, color: 'bg-sand/60' };
    return <Badge variant={config.variant} className={config.color}>{config.label}</Badge>;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl mb-2">Meus Contratos</h1>
          <p className="text-ink-soft">Gerencie os fornecedores contratados</p>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-ink-soft/80">Carregando...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl mb-2">Meus Contratos</h1>
        <p className="text-ink-soft">Gerencie os fornecedores contratados para seu casamento</p>
      </div>

      {!wedding ? (
        <Card>
          <CardContent className="py-12 text-center text-ink-soft/80">
            <p className="font-semibold mb-2">Nenhum casamento encontrado</p>
            <p className="text-sm">Crie um casamento primeiro para contratar fornecedores</p>
          </CardContent>
        </Card>
      ) : contracts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-ink-soft/80">
            <Briefcase className="h-12 w-12 mx-auto mb-4 text-ink-soft/60" />
            <p className="font-semibold mb-2">Nenhum contrato ainda</p>
            <p className="text-sm">Explore o marketplace e envie propostas para fornecedores</p>
            <Button className="mt-4" onClick={() => window.location.href = '/dashboard/vendors'}>
              Buscar Fornecedores
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {contracts.map((contract: any) => (
            <Card key={contract.id} className="overflow-hidden">
              <CardHeader className="bg-sand">
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:justify-between">
                  <div className="min-w-0">
                    <CardTitle className="break-words text-lg sm:text-xl">
                      {contract.vendorProfile?.businessName || contract.name}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {contract.category}
                    </CardDescription>
                  </div>
                  {getStatusBadge(contract.status)}
                </div>
              </CardHeader>
              
              <CardContent className="pt-4 sm:pt-6">
                {/* Main Info */}
                <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 mb-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 shrink-0 text-brand" />
                    <div className="min-w-0">
                      <p className="text-xs text-ink-soft/80">Contato</p>
                      <p className="font-medium break-words">{contract.contactPerson || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 shrink-0 text-brand" />
                    <div className="min-w-0">
                      <p className="text-xs text-ink-soft/80">Valor Proposto</p>
                      <p className="font-medium break-words">{formatCurrency(contract.proposedPrice || 0)}</p>
                    </div>
                  </div>
                  {contract.vendorProfile?.rating > 0 && (
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 shrink-0 text-yellow-500 fill-yellow-500" />
                      <div className="min-w-0">
                        <p className="text-xs text-ink-soft/80">Avaliação</p>
                        <p className="font-medium break-words">{contract.vendorProfile.rating.toFixed(1)} ({contract.vendorProfile.reviewCount})</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Proposed Message */}
                {contract.proposedMessage && (
                  <div className="mb-4 p-3 bg-blue-50 rounded-md border border-blue-200">
                    <p className="text-xs font-semibold text-blue-900 mb-1">Sua Mensagem:</p>
                    <p className="text-sm text-blue-800 whitespace-pre-line break-words">{contract.proposedMessage}</p>
                  </div>
                )}

                {/* Response from Vendor */}
                {contract.responseMessage && (
                  <div className={`mb-4 p-3 rounded-md border ${
                    contract.status === 'ACCEPTED' 
                      ? 'bg-green-50 border-green-200' 
                      : 'bg-red-50 border-red-200'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-x-2 mb-1">
                      <p className={`text-xs font-semibold ${
                        contract.status === 'ACCEPTED' ? 'text-green-900' : 'text-red-900'
                      }`}>
                        Resposta do Fornecedor:
                      </p>
                      {contract.respondedAt && (
                        <p className="text-xs text-ink-soft/80">
                          {formatDate(contract.respondedAt)}
                        </p>
                      )}
                    </div>
                    <p className={`text-sm whitespace-pre-line break-words ${
                      contract.status === 'ACCEPTED' ? 'text-green-800' : 'text-red-800'
                    }`}>
                      {contract.responseMessage}
                    </p>
                  </div>
                )}

                {/* Final Cost display for accepted contracts */}
                {contract.status === 'ACCEPTED' && contract.finalCost && (
                  <div className="mb-4 p-4 bg-green-50 rounded-lg border-2 border-green-300">
                    <p className="text-sm font-semibold text-green-900 mb-1">✓ Valor Final Acordado:</p>
                    <p className="text-xl font-bold text-green-700 break-words sm:text-2xl">{formatCurrency(contract.finalCost)}</p>
                  </div>
                )}

                {/* Vendor Contact Info */}
                {contract.status === 'ACCEPTED' && (
                  <div className="mb-4 p-3 bg-paper rounded-md">
                    <p className="text-xs font-semibold text-ink-soft mb-2">Contato do Fornecedor:</p>
                    <div className="grid md:grid-cols-2 gap-2 text-sm min-w-0">
                      {contract.email && (
                        <div>
                          <span className="text-ink-soft">Email:</span>{' '}
                          <a href={`mailto:${contract.email}`} className="break-all text-brand hover:underline">
                            {contract.email}
                          </a>
                        </div>
                      )}
                      {contract.phone && (
                        <div>
                          <span className="text-ink-soft">Telefone:</span>{' '}
                          <a href={`tel:${contract.phone}`} className="text-brand hover:underline">
                            {contract.phone}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Status specific messages */}
                {contract.status === 'PENDING' && (
                  <div className="mb-4 p-3 bg-yellow-50 rounded-md border border-yellow-200">
                    <p className="text-sm text-yellow-800">
                      ⏳ Aguardando resposta do fornecedor. Você será notificado quando responderem.
                    </p>
                  </div>
                )}

                {contract.status === 'REJECTED' && (
                  <div className="mb-4 p-3 bg-red-50 rounded-md border border-red-200">
                    <p className="text-sm text-red-800">
                      ✗ Este fornecedor não está disponível. Tente outro fornecedor do marketplace.
                    </p>
                  </div>
                )}

                {/* Chat Section */}
                <div className="mt-4 pt-4 border-t sm:mt-6 sm:pt-6">
                  <ContractChat contractId={contract.id} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

