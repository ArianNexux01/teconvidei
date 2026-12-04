'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, KeyRound, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** O casal vê aqui o código que entrega ao protocolo para abrir a validação de entrada. */
export function DoorCodeCard({ weddingId }: { weddingId: string }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const key = ['door-code', weddingId];

  const { data, isLoading, isError } = useQuery<{ code: string }>({
    queryKey: key,
    queryFn: async () => (await api.get(`/weddings/${weddingId}/door-code`)).data,
  });

  const regenerate = useMutation({
    mutationFn: async () => (await api.post(`/weddings/${weddingId}/door-code/regenerate`)).data,
    onSuccess: (result) => {
      queryClient.setQueryData(key, result);
      setConfirming(false);
      toast.success('Código novo criado. O anterior deixou de funcionar.');
    },
    onError: () => toast.error('Não foi possível gerar um código novo.'),
  });

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copiado');
    } catch {
      toast.error('Não foi possível copiar. Selecione o texto e copie à mão.');
    }
  };

  const doorUrl = typeof window !== 'undefined' ? `${window.location.origin}/scan-invite` : '/scan-invite';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-5 w-5" />
          Código para o protocolo
        </CardTitle>
        <CardDescription>
          Quem recebe os convidados abre a página de validação sem conta, só com este código, e passa a ver a lista de convidados e o leitor de QR Code.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <p className="text-sm text-gray-600">A carregar...</p>
        ) : isError || !data ? (
          <p role="alert" className="text-sm text-red-700">Não foi possível carregar o código.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <span className="max-w-full break-all rounded-md border bg-gray-50 px-4 py-2 font-mono text-xl tracking-widest sm:text-2xl" aria-label="Código de validação">
                {data.code}
              </span>
              <Button variant="outline" size="sm" onClick={() => copy(data.code)}>
                <Copy className="mr-2 h-4 w-4" />
                Copiar código
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-700">
              <span className="min-w-0">
                Página para o protocolo: <span className="break-all font-medium">{doorUrl}</span>
              </span>
              <Button variant="outline" size="sm" onClick={() => copy(doorUrl)}>
                <Copy className="mr-2 h-4 w-4" />
                Copiar ligação
              </Button>
            </div>
            {confirming ? (
              <div className="flex flex-wrap items-center gap-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
                <span className="w-full sm:w-auto">O código atual deixa de funcionar. Quem já entrou com ele mantém a sessão até esta terminar.</span>
                <Button size="sm" onClick={() => regenerate.mutate()} disabled={regenerate.isPending}>
                  {regenerate.isPending ? 'A gerar...' : 'Gerar código novo'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setConfirming(false)}>
                  Cancelar
                </Button>
              </div>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Gerar código novo
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
