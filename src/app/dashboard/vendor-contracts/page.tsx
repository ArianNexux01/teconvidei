'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vendorContractsApi } from '@/lib/api-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { ContractChat } from '@/components/contract-chat';
import { Briefcase, Calendar, DollarSign, MapPin, Check, X, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';

export default function VendorContractsPage() {
  const queryClient = useQueryClient();
  const [expandedContract, setExpandedContract] = useState<string | null>(null);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [responseMessage, setResponseMessage] = useState('');
  const [finalCost, setFinalCost] = useState('');

  const { data: contracts = [], isLoading } = useQuery({
    queryKey: ['vendor-contracts'],
    queryFn: async () => {
      const { data } = await vendorContractsApi.getMyContracts();
      return data;
    },
  });

  const respondMutation = useMutation({
    mutationFn: (data: { contractId: string; accept: boolean; responseMessage?: string; finalCost?: number }) =>
      vendorContractsApi.respond(data.contractId, {
        accept: data.accept,
        responseMessage: data.responseMessage,
        finalCost: data.finalCost,
      }),
    onSuccess: () => {
      toast.success('Resposta enviada com sucesso!');
      setRespondingTo(null);
      setResponseMessage('');
      setFinalCost('');
      queryClient.invalidateQueries({ queryKey: ['vendor-contracts'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao responder contrato');
    },
  });

  const handleAccept = (contractId: string) => {
    if (!finalCost || Number(finalCost) <= 0) {
      toast.error('Por favor, informe o valor final do serviço');
      return;
    }
    if (confirm('Tem certeza que deseja aceitar este contrato?')) {
      respondMutation.mutate({
        contractId,
        accept: true,
        responseMessage: responseMessage.trim() || undefined,
        finalCost: Number(finalCost),
      });
    }
  };

  const handleReject = (contractId: string) => {
    if (confirm('Tem certeza que deseja rejeitar este contrato?')) {
      respondMutation.mutate({
        contractId,
        accept: false,
        responseMessage: responseMessage.trim() || undefined,
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; label: string }> = {
      PENDING: { variant: 'secondary', label: 'Aguardando Resposta' },
      ACCEPTED: { variant: 'default', label: 'Aceito' },
      REJECTED: { variant: 'destructive', label: 'Rejeitado' },
      BOOKED: { variant: 'default', label: 'Confirmado' },
      COMPLETED: { variant: 'default', label: 'Concluído' },
      CANCELLED: { variant: 'destructive', label: 'Cancelado' },
    };
    const config = variants[status] || { variant: 'secondary', label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl mb-2">Meus Contratos</h1>
          <p className="text-ink-soft">Gerencie seus contratos com casais</p>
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
        <p className="text-ink-soft">Gerencie seus contratos com casais</p>
      </div>

      {contracts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-ink-soft/80">
            <Briefcase className="h-12 w-12 mx-auto mb-4 text-ink-soft/60" />
            <p className="font-semibold mb-2">Nenhum contrato ainda</p>
            <p className="text-sm">
              Quando casais enviarem propostas de contrato, elas aparecerão aqui
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {contracts.map((contract: any) => (
            <Card key={contract.id} className="overflow-hidden">
              <CardHeader className="bg-blush-soft">
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:justify-between">
                  <div className="min-w-0">
                    <CardTitle className="break-words text-lg sm:text-xl">
                      {contract.wedding.coupleName1} & {contract.wedding.coupleName2}
                    </CardTitle>
                    <CardDescription className="mt-1 break-words">
                      {contract.name} - {contract.category}
                    </CardDescription>
                  </div>
                  {getStatusBadge(contract.status)}
                </div>
              </CardHeader>
              
              <CardContent className="pt-4 sm:pt-6">
                {/* Main Info */}
                <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 mb-4">
                  {contract.wedding.weddingDate && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0 text-brand" />
                      <div className="min-w-0">
                        <p className="text-xs text-ink-soft/80">Data do Evento</p>
                        <p className="font-medium break-words">{formatDate(contract.wedding.weddingDate)}</p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 shrink-0 text-brand" />
                    <div className="min-w-0">
                      <p className="text-xs text-ink-soft/80">Valor Proposto</p>
                      <p className="font-medium break-words">{formatCurrency(contract.proposedPrice || 0)}</p>
                    </div>
                  </div>
                  {(contract.wedding.ceremonyCity || contract.wedding.receptionCity) && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-brand" />
                      <div className="min-w-0">
                        <p className="text-xs text-ink-soft/80">Local</p>
                        <p className="font-medium break-words">
                          {contract.wedding.ceremonyCity || contract.wedding.receptionCity}, {contract.wedding.ceremonyState || contract.wedding.receptionState}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Proposed Message */}
                {contract.proposedMessage && (
                  <div className="mb-4 p-3 bg-blue-50 rounded-md border border-blue-200">
                    <p className="text-xs font-semibold text-blue-900 mb-1">Mensagem do Casal:</p>
                    <p className="text-sm text-blue-800 whitespace-pre-line break-words">{contract.proposedMessage}</p>
                  </div>
                )}

                {/* Response Message */}
                {contract.responseMessage && (
                  <div className="mb-4 p-3 bg-green-50 rounded-md border border-green-200">
                    <p className="text-xs font-semibold text-green-900 mb-1">Sua Resposta:</p>
                    <p className="text-sm text-green-800 whitespace-pre-line break-words">{contract.responseMessage}</p>
                  </div>
                )}

                {/* Expand Details */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setExpandedContract(expandedContract === contract.id ? null : contract.id)}
                  className="h-10 w-full mb-4"
                >
                  {expandedContract === contract.id ? (
                    <>
                      <ChevronUp className="h-4 w-4 mr-2" />
                      Ocultar Detalhes
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4 mr-2" />
                      Ver Detalhes do Casamento
                    </>
                  )}
                </Button>

                {/* Expanded Details */}
                {expandedContract === contract.id && (
                  <div className="p-3 sm:p-4 bg-paper rounded-md mb-4 space-y-2 text-sm break-words">
                    {contract.wedding.ceremonyVenue && (
                      <div>
                        <p className="font-semibold">Cerimônia:</p>
                        <p>{contract.wedding.ceremonyVenue}</p>
                        <p className="text-ink-soft">{contract.wedding.ceremonyAddress}, {contract.wedding.ceremonyCity}</p>
                      </div>
                    )}
                    {contract.wedding.receptionVenue && (
                      <div>
                        <p className="font-semibold">Recepção:</p>
                        <p>{contract.wedding.receptionVenue}</p>
                        <p className="text-ink-soft">{contract.wedding.receptionAddress}, {contract.wedding.receptionCity}</p>
                      </div>
                    )}
                    {contract.wedding.dressCode && (
                      <div>
                        <p className="font-semibold">Dress Code:</p>
                        <p>{contract.wedding.dressCode}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Actions for PENDING contracts */}
                {contract.status === 'PENDING' && (
                  <>
                    {respondingTo !== contract.id ? (
                      <Button
                        onClick={() => setRespondingTo(contract.id)}
                        className="w-full"
                      >
                        Responder Proposta
                      </Button>
                    ) : (
                      <div className="space-y-3 p-3 sm:p-4 bg-paper rounded-md">
                        <div>
                          <Label htmlFor="final-cost">Valor Final (R$) *</Label>
                          <Input
                            id="final-cost"
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder={`Sugestão: ${contract.proposedPrice}`}
                            value={finalCost}
                            onChange={(e) => setFinalCost(e.target.value)}
                          />
                        </div>
                        <div>
                          <Label htmlFor="response-message">Mensagem (opcional)</Label>
                          <Textarea
                            id="response-message"
                            placeholder="Adicione detalhes sobre o serviço, condições, etc..."
                            value={responseMessage}
                            onChange={(e) => setResponseMessage(e.target.value)}
                            rows={3}
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            onClick={() => handleAccept(contract.id)}
                            disabled={respondMutation.isPending}
                            className="flex-1"
                          >
                            <Check className="h-4 w-4 mr-2" />
                            {respondMutation.isPending ? 'Enviando...' : 'Aceitar'}
                          </Button>
                          <Button
                            onClick={() => handleReject(contract.id)}
                            disabled={respondMutation.isPending}
                            variant="destructive"
                            className="flex-1"
                          >
                            <X className="h-4 w-4 mr-2" />
                            Rejeitar
                          </Button>
                          <Button
                            onClick={() => {
                              setRespondingTo(null);
                              setResponseMessage('');
                              setFinalCost('');
                            }}
                            variant="outline"
                            className="w-full sm:w-auto"
                          >
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Final Cost display for accepted contracts */}
                {contract.status === 'ACCEPTED' && contract.finalCost && (
                  <div className="mt-4 p-3 bg-green-50 rounded-md border border-green-200">
                    <p className="text-xs font-semibold text-green-900 mb-1">Valor Final Acordado:</p>
                    <p className="text-lg font-bold text-green-700">{formatCurrency(contract.finalCost)}</p>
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

