'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Mail, MessageSquare } from 'lucide-react';
import { invitationsApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Guest, guestName, hasContact } from '@/lib/guests';

/**
 * Confirmação do envio: mostra quem recebe, quem já tinha recebido (reenvio)
 * e quem fica de fora por não ter contacto, antes de enviar.
 */
export function SendInvitesDialog({
  guests,
  weddingId,
  onOpenChange,
  onSent,
}: {
  guests: Guest[] | null;
  weddingId: string;
  onOpenChange: (open: boolean) => void;
  onSent: () => void;
}) {
  const [sending, setSending] = useState(false);
  const list = guests ?? [];

  const reachable = list.filter(hasContact);
  const noContact = list.filter((guest) => !hasContact(guest));
  const resend = reachable.filter((guest) => guest.invitationSentAt);
  const byEmail = reachable.filter((guest) => guest.email).length;
  const bySms = reachable.filter((guest) => guest.phone).length;

  const send = async () => {
    setSending(true);
    try {
      await invitationsApi.sendToGuests(
        weddingId,
        reachable.map((guest) => guest.id),
      );
      toast.success(
        `A enviar ${reachable.length} ${reachable.length === 1 ? 'convite' : 'convites'}. Pode continuar a usar a aplicação.`,
      );
      onSent();
      onOpenChange(false);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível enviar os convites.'));
    } finally {
      setSending(false);
    }
  };

  const title =
    reachable.length === 1 ? `Enviar convite a ${guestName(reachable[0])}` : `Enviar convite a ${reachable.length} convidados`;

  return (
    <Dialog open={guests !== null} onOpenChange={onOpenChange}>
      <DialogContent
        title={reachable.length === 0 ? 'Ninguém para convidar' : title}
        description={
          reachable.length === 0
            ? 'Nenhum dos convidados escolhidos tem telemóvel ou email. Edite-os para acrescentar um contacto.'
            : 'Cada pessoa recebe o convite com o link para confirmar presença e o código de entrada.'
        }
      >
        {reachable.length > 0 && (
          <ul className="space-y-2 text-sm">
            {byEmail > 0 && (
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden />
                {byEmail} por email, com o convite em PDF
              </li>
            )}
            {bySms > 0 && (
              <li className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden />
                {bySms} por SMS
              </li>
            )}
            {resend.length > 0 && (
              <li className="rounded-xl bg-blush-soft px-3 py-2">
                {resend.length === 1 ? `${guestName(resend[0])} já tinha recebido` : `${resend.length} já tinham recebido`} e vai
                receber de novo.
              </li>
            )}
            {noContact.length > 0 && (
              <li className="rounded-md bg-amber-50 px-3 py-2 text-amber-900">
                {noContact.length === 1
                  ? `${guestName(noContact[0])} não tem contacto e fica de fora.`
                  : `${noContact.length} não têm contacto e ficam de fora.`}
              </li>
            )}
          </ul>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {reachable.length === 0 ? 'Fechar' : 'Cancelar'}
          </Button>
          {reachable.length > 0 && (
            <Button onClick={send} disabled={sending}>
              {sending ? 'A enviar...' : 'Enviar agora'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
