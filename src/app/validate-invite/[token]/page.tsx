'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Calendar, MapPin, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function ValidateInvitePage() {
  const params = useParams();
  const token = params.token as string;
  const [checkInName, setCheckInName] = useState('');

  // Buscar dados do convite
  const { data: inviteData, isLoading, error } = useQuery({
    queryKey: ['validate-invite', token],
    queryFn: async () => {
      const { data } = await api.get(`/invitations/validate/${token}`);
      return data;
    },
    retry: false,
  });

  // Mutation para check-in
  const checkInMutation = useMutation({
    mutationFn: async (validatedBy: string) => {
      const { data } = await api.post(`/invitations/validate/${token}/checkin`, {
        validatedBy,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Check-in realizado com sucesso! ✅');
      // Recarregar dados
      window.location.reload();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao realizar check-in');
    },
  });

  const handleCheckIn = () => {
    if (!checkInName.trim()) {
      toast.error('Por favor, informe seu nome');
      return;
    }
    checkInMutation.mutate(checkInName);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 via-white to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Validando convite...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 via-white to-purple-50 p-4">
        <Card className="max-w-md w-full border-red-200">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
            <CardTitle className="text-red-600">Convite Inválido</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-gray-600 mb-4">
              Este QR Code não é válido ou o convite não foi encontrado.
            </p>
            <Button
              onClick={() => (window.location.href = '/')}
              variant="outline"
            >
              Voltar ao início
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isValidated = !!inviteData?.validatedAt;

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50 p-4 py-12">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold font-serif text-primary mb-2">
            💕 Te Convidei
          </h1>
          <p className="text-gray-600">Validação de Convite</p>
        </div>

        {/* Status Card */}
        <Card className={isValidated ? 'border-green-200' : 'border-primary'}>
          <CardHeader className="text-center">
            <div
              className={`mx-auto mb-4 w-20 h-20 rounded-full flex items-center justify-center ${
                isValidated ? 'bg-green-100' : 'bg-primary/10'
              }`}
            >
              {isValidated ? (
                <CheckCircle2 className="h-10 w-10 text-green-600" />
              ) : (
                <Users className="h-10 w-10 text-primary" />
              )}
            </div>
            <CardTitle className="text-2xl mb-2">
              {isValidated ? 'Check-in Realizado!' : 'Convite Válido'}
            </CardTitle>
            {isValidated && (
              <Badge variant="outline" className="bg-green-50 text-green-700">
                Entrada registrada em {new Date(inviteData.validatedAt).toLocaleString('pt-BR')}
              </Badge>
            )}
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Guest Info */}
            <div className="bg-gray-50 rounded-lg p-6 text-center">
              <h3 className="text-xl font-semibold mb-2">
                {inviteData.guest.firstName} {inviteData.guest.lastName}
              </h3>
              {inviteData.guest.tableName && (
                <p className="text-gray-600 flex items-center justify-center gap-2">
                  <Users className="h-4 w-4" />
                  Mesa: {inviteData.guest.tableName}
                </p>
              )}
              <Badge
                variant={
                  inviteData.guest.rsvpStatus === 'ACCEPTED'
                    ? 'default'
                    : inviteData.guest.rsvpStatus === 'DECLINED'
                      ? 'destructive'
                      : 'secondary'
                }
                className="mt-2"
              >
                {inviteData.guest.rsvpStatus === 'ACCEPTED' && '✓ Confirmado'}
                {inviteData.guest.rsvpStatus === 'DECLINED' && '✗ Recusado'}
                {inviteData.guest.rsvpStatus === 'PENDING' && '⏳ Pendente'}
              </Badge>
            </div>

            {/* Wedding Info */}
            <div className="border-t pt-6">
              <h4 className="font-semibold text-lg mb-4 text-center">
                Casamento de
              </h4>
              <p className="text-2xl font-serif text-primary text-center mb-4">
                {inviteData.wedding.coupleName1} & {inviteData.wedding.coupleName2}
              </p>

              <div className="space-y-3">
                <div className="flex items-center gap-3 text-gray-700">
                  <Calendar className="h-5 w-5 text-primary" />
                  <span>
                    {new Date(inviteData.wedding.weddingDate).toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>

                {inviteData.wedding.ceremonyVenue && (
                  <div className="flex items-center gap-3 text-gray-700">
                    <MapPin className="h-5 w-5 text-primary" />
                    <span>{inviteData.wedding.ceremonyVenue}</span>
                  </div>
                )}

                {inviteData.wedding.receptionVenue && (
                  <div className="flex items-center gap-3 text-gray-700">
                    <MapPin className="h-5 w-5 text-primary" />
                    <span>{inviteData.wedding.receptionVenue}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Check-in Form (se ainda não validado) */}
            {!isValidated && (
              <div className="border-t pt-6">
                <h4 className="font-semibold mb-4 text-center">
                  Realizar Check-in
                </h4>
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="Nome de quem está realizando o check-in"
                    value={checkInName}
                    onChange={(e) => setCheckInName(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <Button
                    onClick={handleCheckIn}
                    disabled={checkInMutation.isPending}
                    className="w-full"
                    size="lg"
                  >
                    {checkInMutation.isPending
                      ? 'Registrando...'
                      : 'Confirmar Entrada'}
                  </Button>
                  <p className="text-xs text-gray-500 text-center">
                    Ao confirmar, o sistema registrará a entrada deste convidado
                  </p>
                </div>
              </div>
            )}

            {/* Validated Info */}
            {isValidated && inviteData.validatedBy && (
              <div className="bg-green-50 rounded-lg p-4 text-center">
                <p className="text-sm text-green-800">
                  Check-in realizado por:{' '}
                  <strong>{inviteData.validatedBy}</strong>
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-gray-500">
          <p>Te Convidei - Organize seu casamento</p>
        </div>
      </div>
    </div>
  );
}

