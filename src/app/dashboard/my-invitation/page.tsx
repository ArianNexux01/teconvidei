'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, Calendar, MapPin, Clock, Users, Mail } from 'lucide-react';
import Link from 'next/link';

export default function MyInvitationPage() {
  // TODO: Fetch guest's invitation from API
  const invitation = null; // Placeholder

  if (!invitation) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold font-serif mb-2">Meu Convite</h1>
          <p className="text-gray-600">Visualize os detalhes do seu convite</p>
        </div>

        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <Mail className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="font-semibold mb-2">Nenhum convite encontrado</p>
            <p className="text-sm">
              Você ainda não recebeu nenhum convite de casamento
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center">
        <Heart className="h-16 w-16 text-primary mx-auto mb-4" />
        <h1 className="text-4xl font-bold font-serif mb-2">
          {invitation.brideName} & {invitation.groomName}
        </h1>
        <p className="text-xl text-gray-600">Convidam você para o casamento</p>
      </div>

      {/* RSVP Status */}
      <Card className="border-2 border-primary">
        <CardContent className="py-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Status da Confirmação</p>
              <Badge variant={invitation.rsvpStatus === 'ACCEPTED' ? 'default' : 'secondary'} className="text-lg py-1 px-3">
                {invitation.rsvpStatus === 'ACCEPTED' && '✓ Presença Confirmada'}
                {invitation.rsvpStatus === 'DECLINED' && '✗ Não Poderá Ir'}
                {invitation.rsvpStatus === 'PENDING' && '⏳ Aguardando Confirmação'}
              </Badge>
            </div>
            <Link href="/dashboard/rsvp">
              <Button>
                {invitation.rsvpStatus === 'PENDING' ? 'Confirmar Presença' : 'Alterar Resposta'}
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Event Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Detalhes do Evento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="flex gap-4">
              <Calendar className="h-6 w-6 text-primary shrink-0" />
              <div>
                <p className="font-semibold mb-1">Data</p>
                <p className="text-gray-600">{invitation.date}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Clock className="h-6 w-6 text-primary shrink-0" />
              <div>
                <p className="font-semibold mb-1">Horário</p>
                <p className="text-gray-600">{invitation.time}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <MapPin className="h-6 w-6 text-primary shrink-0" />
              <div>
                <p className="font-semibold mb-1">Local</p>
                <p className="text-gray-600">{invitation.venue}</p>
                <p className="text-sm text-gray-500">{invitation.address}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Users className="h-6 w-6 text-primary shrink-0" />
              <div>
                <p className="font-semibold mb-1">Acompanhantes</p>
                <p className="text-gray-600">
                  {invitation.guestsAllowed} {invitation.guestsAllowed === 1 ? 'pessoa' : 'pessoas'}
                </p>
              </div>
            </div>
          </div>

          {invitation.dressCode && (
            <div className="p-4 bg-primary/10 rounded-lg">
              <p className="font-semibold mb-1">Dress Code</p>
              <p className="text-gray-600">{invitation.dressCode}</p>
            </div>
          )}

          {invitation.specialMessage && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="font-semibold mb-2">Mensagem Especial</p>
              <p className="text-gray-600 italic">{invitation.specialMessage}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Map */}
      {invitation.mapUrl && (
        <Card>
          <CardHeader>
            <CardTitle>Como Chegar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-gray-200 rounded-lg flex items-center justify-center">
              <p className="text-gray-500">Mapa (integração com Google Maps)</p>
            </div>
            <Button variant="outline" className="w-full mt-4" asChild>
              <a href={invitation.mapUrl} target="_blank" rel="noopener noreferrer">
                Abrir no Google Maps
              </a>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

