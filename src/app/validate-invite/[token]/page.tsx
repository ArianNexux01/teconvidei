'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api, apiErrorMessage } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';

interface InviteData {
  guest: { id: string; firstName: string; lastName: string; rsvpStatus: string; tableName?: string };
  wedding: {
    coupleName1: string;
    coupleName2: string;
    weddingDate: string | null;
    ceremonyVenue: string | null;
    receptionVenue: string | null;
  };
  validatedAt: string | null;
  validatedBy: string | null;
}

const RSVP_TEXT: Record<string, string> = {
  ACCEPTED: 'Confirmou presença',
  DECLINED: 'Recusou o convite',
  MAYBE: 'Ainda não sabe',
  PENDING: 'Ainda não respondeu',
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('pt-PT', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' });

export default function ValidateInvitePage() {
  const { token } = useParams<{ token: string }>();
  const { user, loading: authLoading } = useAuth();

  const { data, isLoading, error, refetch } = useQuery<InviteData>({
    queryKey: ['validate-invite', token],
    queryFn: async () => (await api.get(`/invitations/validate/${token}`)).data,
    retry: false,
  });

  // A identidade de quem valida vem sempre da sessão: não se pergunta nome nenhum
  const checkIn = useMutation({
    mutationFn: async () => (await api.post(`/invitations/validate/${token}/checkin`)).data,
    onSuccess: () => refetch(),
    onError: (e: any) => {
      // 409: já tinha sido usado entretanto. Atualiza para mostrar quem e quando.
      if (e?.response?.status === 409) refetch();
    },
  });

  const wrapper = (content: React.ReactNode) => (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 text-ink">
      <div className="w-full max-w-md">{content}</div>
    </main>
  );

  if (isLoading) {
    return wrapper(
      <p className="text-center text-ink-soft" role="status">
        A validar o convite...
      </p>,
    );
  }

  if (error || !data) {
    return wrapper(
      <div role="alert" className="border border-hairline bg-white p-6 text-center">
        <h1 className="font-display text-2xl text-brand">Convite inválido</h1>
        <p className="mt-3 text-ink-soft">Este QR Code não é válido ou o convite não foi encontrado.</p>
        <Link href="/" className="mt-5 inline-block text-sm font-medium underline underline-offset-4">
          Voltar ao início
        </Link>
      </div>,
    );
  }

  const used = !!data.validatedAt;
  const checkInStatus = (checkIn.error as any)?.response?.status;

  return wrapper(
    <div className="border border-hairline bg-white">
      <div className={`px-6 py-4 text-sm font-semibold ${used ? 'bg-sand text-brand' : 'bg-sage text-white'}`} role="status">
        {used ? 'Convite já utilizado' : 'Convite válido'}
      </div>

      <div className="space-y-6 p-6">
        <div>
          <h1 className="font-display text-3xl leading-tight">
            {data.guest.firstName} {data.guest.lastName}
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            {RSVP_TEXT[data.guest.rsvpStatus] ?? data.guest.rsvpStatus}
            {data.guest.tableName ? ` · ${data.guest.tableName}` : ''}
          </p>
        </div>

        <div className="border-t border-hairline pt-4 text-sm text-ink-soft">
          <p className="font-medium text-ink">
            {data.wedding.coupleName1} e {data.wedding.coupleName2}
          </p>
          {data.wedding.ceremonyVenue && <p className="mt-1">{data.wedding.ceremonyVenue}</p>}
        </div>

        {used ? (
          <p className="rounded bg-sand px-3 py-3 text-sm text-ink">
            Entrada registada em {formatDateTime(data.validatedAt!)}
            {data.validatedBy ? ` por ${data.validatedBy}` : ''}. Este convite não pode ser usado outra vez.
          </p>
        ) : authLoading ? null : !user ? (
          <div className="space-y-3">
            <p className="text-sm text-ink-soft">Para registar a entrada, inicie sessão com a conta de quem organiza o evento.</p>
            <Link
              href={`/auth/login?next=${encodeURIComponent(`/validate-invite/${token}`)}`}
              className="block rounded-md bg-brand px-5 py-3 text-center text-sm font-semibold text-white hover:bg-brand-dark"
            >
              Iniciar sessão
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => checkIn.mutate()}
              disabled={checkIn.isPending}
              className="w-full rounded-md bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {checkIn.isPending ? 'A registar...' : 'Confirmar entrada'}
            </button>
            {checkIn.isError && checkInStatus !== 409 && (
              <p role="alert" className="text-sm text-red-700">
                {checkInStatus === 403
                  ? 'Esta conta não pode validar convites deste evento.'
                  : apiErrorMessage(checkIn.error, 'Não foi possível registar a entrada.')}
              </p>
            )}
          </div>
        )}
      </div>
    </div>,
  );
}
