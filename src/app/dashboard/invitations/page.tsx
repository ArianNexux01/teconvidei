'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Mail, Send, CheckCircle2, Clock, Eye, Users, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DoorCodeCard } from '@/components/door-code-card';

const invitationStatuses: Record<string, { label: string; color: string; icon: any }> = {
  DRAFT: { label: 'Rascunho', color: 'bg-gray-100 text-gray-800', icon: Clock },
  SENDING: { label: 'A enviar', color: 'bg-amber-100 text-amber-800', icon: Loader2 },
  SENT: { label: 'Enviado', color: 'bg-blue-100 text-blue-800', icon: Mail },
  OPENED: { label: 'Aberto', color: 'bg-purple-100 text-purple-800', icon: Eye },
  RESPONDED: { label: 'Respondido', color: 'bg-green-100 text-green-800', icon: CheckCircle2 },
};

/** Progresso do envio em segundo plano (e o resultado do último envio). */
function SendProgress({ invitation }: { invitation: any }) {
  const total: number = invitation.sendTotal ?? 0;
  const sent: number = invitation.sendSent ?? 0;
  const failed: number = invitation.sendFailed ?? 0;
  const skipped: number = invitation.sendSkipped ?? 0;
  const done = sent + failed + skipped;

  if (invitation.status === 'SENDING') {
    const ratio = total > 0 ? Math.min(done / total, 1) : 0;
    return (
      <div className="mb-3" role="status" aria-live="polite">
        <p className="text-sm text-amber-900">
          A enviar: {sent} de {total} convites enviados
        </p>
        <div className="mt-1 h-2 max-w-md rounded-full bg-gray-100" aria-hidden>
          <div className="h-2 rounded-full bg-amber-500 transition-all" style={{ width: `${ratio * 100}%` }} />
        </div>
      </div>
    );
  }

  if (invitation.status === 'DRAFT' && invitation.sendError) {
    return (
      <p role="alert" className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
        {invitation.sendError} {sent > 0 && `(${sent} já tinham sido enviados.)`}
      </p>
    );
  }

  if (total > 0 && (failed > 0 || skipped > 0)) {
    return (
      <p className="mb-3 text-sm text-gray-700">
        {sent} enviados
        {skipped > 0 && `, ${skipped} sem email nem telemóvel`}
        {failed > 0 && `, ${failed} falharam`}.
      </p>
    );
  }

  return null;
}

export default function InvitationsPage() {
  const queryClient = useQueryClient();
  const [selectedGuests, setSelectedGuests] = useState<string[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Fetch wedding
  const { data: wedding } = useQuery({
    queryKey: ['my-wedding'],
    queryFn: async () => {
      const response = await apiClient.weddingApi.getMyWedding();
      return response.data;
    },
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

  // Fetch invitations
  const { data: invitations, isLoading } = useQuery({
    queryKey: ['invitations', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return [];
      const response = await apiClient.invitationsApi.getAll(wedding.id);
      return response.data;
    },
    enabled: !!wedding?.id,
    // O envio corre em segundo plano: enquanto houver convites a enviar, consulta o progresso
    refetchInterval: (query) =>
      (query.state.data as any[] | undefined)?.some((inv) => inv.status === 'SENDING') ? 2000 : false,
  });

  // Create invitation mutation
  const createInvitationMutation = useMutation({
    mutationFn: (guestIds: string[]) =>
      apiClient.invitationsApi.create({
        weddingId: wedding?.id,
        guestIds,
        type: 'FORMAL_INVITATION',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations'] });
      toast.success('Convite criado com sucesso!');
      setSelectedGuests([]);
      setShowCreateForm(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao criar convite');
    },
  });

  // Send invitation mutation
  const sendInvitationMutation = useMutation({
    mutationFn: (id: string) => apiClient.invitationsApi.send(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations'] });
      toast.success('Envio iniciado. Pode continuar a usar a aplicação enquanto os convites seguem.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao enviar convite');
    },
  });

  // Confirmação em dois passos (sem janela do browser): o primeiro clique pede confirmação
  const [confirmSendId, setConfirmSendId] = useState<string | null>(null);

  const handleCreateInvitation = () => {
    if (selectedGuests.length === 0) {
      toast.error('Selecione pelo menos um convidado');
      return;
    }
    createInvitationMutation.mutate(selectedGuests);
  };

  const handleSendInvitation = (id: string) => {
    if (confirmSendId !== id) {
      setConfirmSendId(id);
      return;
    }
    setConfirmSendId(null);
    sendInvitationMutation.mutate(id);
  };

  const toggleGuestSelection = (guestId: string) => {
    setSelectedGuests((prev) =>
      prev.includes(guestId)
        ? prev.filter((id) => id !== guestId)
        : [...prev, guestId]
    );
  };

  const selectAll = () => {
    if (selectedGuests.length === guestsWithoutInvitations?.length) {
      setSelectedGuests([]);
    } else {
      setSelectedGuests(guestsWithoutInvitations?.map((g: any) => g.id) || []);
    }
  };

  // Filter guests that don't have invitations yet
  const guestsWithoutInvitations = guests?.filter((guest: any) => {
    return !invitations?.some((inv: any) =>
      inv.guests?.some((g: any) => g.id === guest.id)
    );
  });

  if (!wedding) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            Crie um casamento primeiro para gerenciar convites.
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
          <h1 className="font-serif text-3xl font-bold mb-2">Convites</h1>
          <p className="text-gray-600">Gerencie e envie convites para seus convidados</p>
        </div>
        <Button onClick={() => setShowCreateForm(!showCreateForm)}>
          <Mail className="h-4 w-4 mr-2" />
          {showCreateForm ? 'Cancelar' : 'Criar Convite'}
        </Button>
      </div>

      <DoorCodeCard weddingId={wedding.id} />

      {/* Statistics */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total de Convites</p>
                <p className="text-2xl font-bold">{invitations?.length || 0}</p>
              </div>
              <Mail className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Enviados</p>
                <p className="text-2xl font-bold">
                  {invitations?.filter((i: any) => i.status !== 'DRAFT').length || 0}
                </p>
              </div>
              <Send className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Abertos</p>
                <p className="text-2xl font-bold">
                  {invitations?.filter((i: any) => i.status === 'OPENED' || i.status === 'RESPONDED').length || 0}
                </p>
              </div>
              <Eye className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Respondidos</p>
                <p className="text-2xl font-bold">
                  {invitations?.filter((i: any) => i.status === 'RESPONDED').length || 0}
                </p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-teal-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create Invitation Form */}
      {showCreateForm && (
        <Card>
          <CardHeader>
            <CardTitle>Criar Novo Convite</CardTitle>
            <CardDescription>
              Selecione os convidados que receberão este convite
            </CardDescription>
          </CardHeader>
          <CardContent>
            {guestsWithoutInvitations?.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Todos os convidados já possuem convites.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={selectedGuests.length === guestsWithoutInvitations?.length}
                      onCheckedChange={selectAll}
                    />
                    <label className="text-sm font-medium">
                      Selecionar todos ({selectedGuests.length} selecionados)
                    </label>
                  </div>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {guestsWithoutInvitations?.map((guest: any) => (
                    <div
                      key={guest.id}
                      className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50"
                    >
                      <Checkbox
                        checked={selectedGuests.includes(guest.id)}
                        onCheckedChange={() => toggleGuestSelection(guest.id)}
                      />
                      <div className="flex-1">
                        <p className="font-medium">
                          {guest.firstName} {guest.lastName}
                        </p>
                        {guest.email && (
                          <p className="text-sm text-gray-600">{guest.email}</p>
                        )}
                      </div>
                      {guest.familyGroup && (
                        <Badge variant="outline">{guest.familyGroup}</Badge>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 mt-4">
                  <Button
                    onClick={handleCreateInvitation}
                    disabled={selectedGuests.length === 0 || createInvitationMutation.isPending}
                  >
                    {createInvitationMutation.isPending ? 'Criando...' : 'Criar Convite'}
                  </Button>
                  <Button variant="outline" onClick={() => setShowCreateForm(false)}>
                    Cancelar
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Invitations List */}
      <Card>
        <CardHeader>
          <CardTitle>Convites Criados</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground">Carregando...</p>
          ) : invitations?.length === 0 ? (
            <div className="text-center py-8">
              <Mail className="h-12 w-12 mx-auto text-gray-400 mb-2" />
              <p className="text-muted-foreground">Nenhum convite criado ainda</p>
            </div>
          ) : (
            <div className="space-y-4">
              {invitations?.map((invitation: any) => {
                const StatusIcon = invitationStatuses[invitation.status]?.icon || Clock;
                return (
                  <div
                    key={invitation.id}
                    className="border rounded-lg p-4 hover:bg-gray-50"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={invitationStatuses[invitation.status]?.color}>
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {invitationStatuses[invitation.status]?.label}
                          </Badge>
                          <Badge variant="outline">
                            <Users className="h-3 w-3 mr-1" />
                            {invitation.guests?.length} convidados
                          </Badge>
                        </div>

                        <SendProgress invitation={invitation} />

                        <div className="space-y-1">
                          <p className="text-sm font-medium">Convidados:</p>
                          <div className="flex flex-wrap gap-1">
                            {invitation.guests?.map((guest: any) => (
                              <span
                                key={guest.id}
                                className="text-sm bg-gray-100 px-2 py-1 rounded"
                              >
                                {guest.firstName} {guest.lastName}
                              </span>
                            ))}
                          </div>
                        </div>

                        {invitation.sentAt && (
                          <p className="text-xs text-gray-500 mt-2">
                            Enviado em: {new Date(invitation.sentAt).toLocaleString('pt-BR')}
                          </p>
                        )}
                        {invitation.openedAt && (
                          <p className="text-xs text-gray-500">
                            Aberto em: {new Date(invitation.openedAt).toLocaleString('pt-BR')}
                          </p>
                        )}
                      </div>

                      {invitation.status === 'DRAFT' && (
                        <div className="flex items-center gap-2">
                          {confirmSendId === invitation.id && (
                            <Button size="sm" variant="ghost" onClick={() => setConfirmSendId(null)}>
                              Cancelar
                            </Button>
                          )}
                          <Button
                            size="sm"
                            onClick={() => handleSendInvitation(invitation.id)}
                            disabled={sendInvitationMutation.isPending}
                          >
                            <Send className="h-4 w-4 mr-2" />
                            {confirmSendId === invitation.id ? 'Confirmar envio' : 'Enviar'}
                          </Button>
                        </div>
                      )}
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
