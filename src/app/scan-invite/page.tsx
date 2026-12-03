'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import Link from 'next/link';
import LogoImage from 'next/image';
import { Camera, CheckCircle2, Hash, KeyRound, ListChecks, LogOut, Search, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  clearDoorSession,
  doorApi,
  doorErrorMessage,
  loadDoorSession,
  type DoorGuest,
  type DoorGuestList,
  type DoorInvite,
  type DoorSession,
} from '@/lib/door-session';
import './scanner-styles.css';

const RSVP_TEXT: Record<string, string> = {
  ACCEPTED: 'Confirmou',
  DECLINED: 'Recusou',
  MAYBE: 'Talvez',
  PENDING: 'Sem resposta',
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

/** O QR Code traz o link do convite ou só o token: o token é o último segmento. */
function tokenFromScan(text: string): string {
  try {
    const parts = new URL(text).pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] || text;
  } catch {
    return text.trim();
  }
}

export default function DoorPage() {
  const [session, setSession] = useState<DoorSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSession(loadDoorSession());
    setReady(true);
  }, []);

  const leave = useCallback(() => {
    clearDoorSession();
    setSession(null);
  }, []);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/" aria-label="Te Convidei, página inicial">
            <LogoImage src="/images/logo.png" alt="Te Convidei" width={160} height={32} priority />
          </Link>
          {session && (
            <Button variant="outline" size="sm" onClick={leave}>
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        {!ready ? null : session ? (
          <DoorConsole session={session} onExpired={leave} />
        ) : (
          <CodeGate onEnter={setSession} />
        )}
      </main>
    </div>
  );
}

/** Passo 1: o código criado pelo casal. */
function CodeGate({ onEnter }: { onEnter: (session: DoorSession) => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onEnter(await doorApi.login(code));
    } catch (e: any) {
      setError(
        e?.response?.status === 429
          ? 'Demasiadas tentativas. Aguarde um minuto e tente outra vez.'
          : e?.response?.status === 401
            ? 'Código inválido. Peça o código aos noivos.'
            : doorErrorMessage(e, 'Não foi possível validar o código.'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
        <KeyRound className="h-8 w-8 text-primary" />
      </div>
      <div>
        <h1 className="font-serif text-3xl font-bold">Validação de entrada</h1>
        <p className="mt-2 text-gray-600">Introduza o código que os noivos lhe deram para abrir a lista de convidados e o leitor de QR Code.</p>
      </div>
      <form onSubmit={submit} className="space-y-4 text-left">
        <label htmlFor="door-code" className="block text-sm font-medium">
          Código do evento
        </label>
        <Input
          id="door-code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="XXXX-XXXX"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          className="h-12 text-center font-mono text-lg tracking-widest"
          aria-describedby={error ? 'door-code-error' : undefined}
        />
        {error && (
          <p id="door-code-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={busy || code.replace(/[^A-Za-z0-9]/g, '').length < 6}>
          {busy ? 'A verificar...' : 'Entrar'}
        </Button>
      </form>
    </div>
  );
}

/** Passo 2: leitor de QR Code e lista de convidados. */
function DoorConsole({ session, onExpired }: { session: DoorSession; onExpired: () => void }) {
  const [tab, setTab] = useState<'scan' | 'code' | 'list'>('code');
  const [list, setList] = useState<DoorGuestList | null>(null);
  const [loadingList, setLoadingList] = useState(true);

  const handleAuth = useCallback(
    (error: any) => {
      if (error?.response?.status === 401) {
        toast.error('A sessão terminou. Introduza o código outra vez.');
        onExpired();
        return true;
      }
      return false;
    },
    [onExpired],
  );

  const refresh = useCallback(async () => {
    try {
      setList(await doorApi.guests());
    } catch (e) {
      if (!handleAuth(e)) toast.error(doorErrorMessage(e, 'Não foi possível carregar a lista.'));
    } finally {
      setLoadingList(false);
    }
  }, [handleAuth]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const stats = list?.stats;

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="font-serif text-3xl font-bold">
          {session.wedding.coupleName1} e {session.wedding.coupleName2}
        </h1>
        {stats && (
          <p className="mt-1 text-gray-600" role="status">
            {stats.checkedIn} de {stats.total} convidados já entraram
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="tablist">
        <Button role="tab" aria-selected={tab === 'code'} variant={tab === 'code' ? 'default' : 'outline'} onClick={() => setTab('code')}>
          <Hash className="mr-2 h-4 w-4" />
          Código do convite
        </Button>
        <Button role="tab" aria-selected={tab === 'scan'} variant={tab === 'scan' ? 'default' : 'outline'} onClick={() => setTab('scan')}>
          <Camera className="mr-2 h-4 w-4" />
          Ler QR Code
        </Button>
        <Button role="tab" aria-selected={tab === 'list'} variant={tab === 'list' ? 'default' : 'outline'} onClick={() => setTab('list')}>
          <ListChecks className="mr-2 h-4 w-4" />
          Lista de convidados
        </Button>
      </div>

      {tab === 'code' ? (
        <CodePanel onAuthError={handleAuth} onChanged={refresh} />
      ) : tab === 'scan' ? (
        <ScanPanel onAuthError={handleAuth} onChanged={refresh} />
      ) : (
        <GuestList list={list} loading={loadingList} onAuthError={handleAuth} onChanged={refresh} />
      )}
    </div>
  );
}

function ScanPanel({ onAuthError, onChanged }: { onAuthError: (e: any) => boolean; onChanged: () => void }) {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState<{ token: string; data: DoorInvite } | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  const stop = useCallback(() => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    scanner?.clear().catch(() => undefined);
  }, []);

  useEffect(() => stop, [stop]);

  const onRead = useCallback(
    async (text: string) => {
      stop();
      setScanning(false);
      if (navigator.vibrate) navigator.vibrate(150);
      const token = tokenFromScan(text);
      try {
        setInvite({ token, data: await doorApi.invite(token) });
        setNotFound(false);
      } catch (e: any) {
        if (onAuthError(e)) return;
        setInvite(null);
        setNotFound(true);
      }
    },
    [onAuthError, stop],
  );

  // O elemento #qr-reader só existe depois de "scanning" ficar verdadeiro: o scanner arranca aqui
  useEffect(() => {
    if (!scanning) return;
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 15,
        qrbox: 250,
        showTorchButtonIfSupported: true,
        rememberLastUsedCamera: true,
        videoConstraints: { facingMode: 'environment' },
      },
      false,
    );
    scannerRef.current = scanner;
    scanner.render(
      (text) => void onRead(text),
      () => undefined,
    );
    return stop;
  }, [scanning, onRead, stop]);

  const start = async () => {
    setError(null);
    setInvite(null);
    setNotFound(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Este navegador não dá acesso à câmara. Use a lista de convidados ou outro navegador.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
      setScanning(true);
    } catch {
      setError('Sem permissão para usar a câmara. Permita o acesso nas definições do navegador ou use a lista de convidados.');
    }
  };

  const confirm = async () => {
    if (!invite) return;
    setBusy(true);
    try {
      await doorApi.checkInByToken(invite.token);
      toast.success(`Entrada registada: ${invite.data.guest.firstName} ${invite.data.guest.lastName}`);
      setInvite({ token: invite.token, data: await doorApi.invite(invite.token) });
      onChanged();
    } catch (e: any) {
      if (onAuthError(e)) return;
      if (e?.response?.status === 409) {
        setInvite({ token: invite.token, data: await doorApi.invite(invite.token) });
        onChanged();
      } else {
        toast.error(doorErrorMessage(e, 'Não foi possível registar a entrada.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const used = !!invite?.data.validatedAt;

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}

      {notFound && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold text-red-800">Convite não reconhecido</p>
            <p className="text-sm text-red-700">Este QR Code não pertence a este evento. Procure o convidado na lista.</p>
          </div>
        </div>
      )}

      {invite && (
        <Card className={used ? 'border-amber-300' : 'border-green-400'}>
          <CardContent className="space-y-3 pt-6">
            <p className={`text-sm font-semibold ${used ? 'text-amber-800' : 'text-green-700'}`} role="status">
              {used ? 'Convite já utilizado' : 'Convite válido'}
            </p>
            <h2 className="font-serif text-3xl font-bold leading-tight">
              {invite.data.guest.firstName} {invite.data.guest.lastName}
            </h2>
            <p className="text-sm text-gray-600">
              {RSVP_TEXT[invite.data.guest.rsvpStatus] ?? invite.data.guest.rsvpStatus}
              {invite.data.guest.tableName ? ` · ${invite.data.guest.tableName}` : ''}
            </p>
            {used ? (
              <p className="rounded bg-amber-50 px-3 py-2 text-sm">
                Entrada registada em {formatDateTime(invite.data.validatedAt!)}
                {invite.data.validatedBy ? ` (${invite.data.validatedBy})` : ''}.
              </p>
            ) : (
              <Button size="lg" className="w-full" onClick={confirm} disabled={busy}>
                {busy ? 'A registar...' : 'Confirmar entrada'}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {scanning ? (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div id="qr-reader" className="mx-auto w-full" style={{ minHeight: 320 }} />
            <Button variant="outline" className="w-full" onClick={() => { stop(); setScanning(false); }}>
              Parar leitor
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Button size="lg" className="w-full" onClick={start}>
          <Camera className="mr-2 h-5 w-5" />
          {invite || notFound ? 'Ler o próximo QR Code' : 'Iniciar leitor'}
        </Button>
      )}
    </div>
  );
}

function GuestList({
  list,
  loading,
  onAuthError,
  onChanged,
}: {
  list: DoorGuestList | null;
  loading: boolean;
  onAuthError: (e: any) => boolean;
  onChanged: () => void;
}) {
  const [query, setQuery] = useState('');
  const [onlyPending, setOnlyPending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const guests = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (list?.guests ?? []).filter((guest) => {
      if (onlyPending && guest.validatedAt) return false;
      if (!needle) return true;
      return `${guest.firstName} ${guest.lastName} ${guest.plusOneName ?? ''}`.toLowerCase().includes(needle);
    });
  }, [list, query, onlyPending]);

  const checkIn = async (guest: DoorGuest) => {
    setBusyId(guest.id);
    try {
      await doorApi.checkInGuest(guest.id);
      toast.success(`Entrada registada: ${guest.firstName} ${guest.lastName}`);
    } catch (e: any) {
      if (onAuthError(e)) return;
      if (e?.response?.status !== 409) toast.error(doorErrorMessage(e, 'Não foi possível registar a entrada.'));
    } finally {
      setBusyId(null);
      onChanged();
    }
  };

  if (loading) return <p className="py-8 text-center text-gray-600">A carregar convidados...</p>;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Procurar convidado" className="pl-9" aria-label="Procurar convidado" />
        </div>
        <Button variant={onlyPending ? 'default' : 'outline'} onClick={() => setOnlyPending((value) => !value)} aria-pressed={onlyPending}>
          Por entrar
        </Button>
      </div>

      {guests.length === 0 ? (
        <p className="py-8 text-center text-gray-600">Nenhum convidado encontrado.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-white">
          {guests.map((guest) => (
            <li key={guest.id} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {guest.firstName} {guest.lastName}
                  {guest.plusOne && <span className="ml-2 text-xs text-gray-500">+1{guest.plusOneName ? ` ${guest.plusOneName}` : ''}</span>}
                </p>
                <p className="text-xs text-gray-600">
                  {RSVP_TEXT[guest.rsvpStatus] ?? guest.rsvpStatus}
                  {guest.tableName ? ` · ${guest.tableName}` : ''}
                </p>
              </div>
              {guest.validatedAt ? (
                <span className="flex shrink-0 items-center gap-1 text-sm text-green-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {formatDateTime(guest.validatedAt)}
                </span>
              ) : (
                <Button size="sm" onClick={() => checkIn(guest)} disabled={busyId === guest.id}>
                  {busyId === guest.id ? 'A registar...' : 'Registar entrada'}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** O convidado diz o código curto do convite (recebido por email e SMS) e o protocolo escreve-o aqui. */
function CodePanel({ onAuthError, onChanged }: { onAuthError: (e: any) => boolean; onChanged: () => void }) {
  const [code, setCode] = useState('');
  const [invite, setInvite] = useState<DoorInvite | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [looking, setLooking] = useState(false);
  const [busy, setBusy] = useState(false);

  const normalized = code.replace(/[^A-Za-z0-9]/g, '');

  const lookup = async (event: React.FormEvent) => {
    event.preventDefault();
    setLooking(true);
    setNotFound(false);
    setInvite(null);
    try {
      setInvite(await doorApi.inviteByCode(normalized));
    } catch (e: any) {
      if (onAuthError(e)) return;
      if (e?.response?.status === 429) toast.error('Demasiadas pesquisas seguidas. Aguarde um instante.');
      else setNotFound(true);
    } finally {
      setLooking(false);
    }
  };

  const confirm = async () => {
    if (!invite) return;
    setBusy(true);
    try {
      await doorApi.checkInGuest(invite.guest.id);
      toast.success(`Entrada registada: ${invite.guest.firstName} ${invite.guest.lastName}`);
      onChanged();
      // Pronto para o próximo convidado
      setInvite(null);
      setCode('');
    } catch (e: any) {
      if (onAuthError(e)) return;
      if (e?.response?.status === 409) {
        // Já tinha entrado: mostra quando e por quem
        setInvite(await doorApi.inviteByCode(normalized));
        onChanged();
      } else {
        toast.error(doorErrorMessage(e, 'Não foi possível registar a entrada.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const used = !!invite?.validatedAt;

  return (
    <div className="space-y-4">
      <form onSubmit={lookup} className="space-y-3">
        <label htmlFor="invite-code" className="block text-sm font-medium">
          Código que o convidado recebeu por email ou SMS
        </label>
        <div className="flex gap-2">
          <Input
            id="invite-code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setNotFound(false);
            }}
            placeholder="XXX-XXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={12}
            className="h-12 text-center font-mono text-lg tracking-widest"
          />
          <Button type="submit" size="lg" disabled={looking || normalized.length < 6}>
            {looking ? 'A procurar...' : 'Procurar'}
          </Button>
        </div>
      </form>

      {notFound && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold text-red-800">Código não encontrado</p>
            <p className="text-sm text-red-700">Confirme as letras e os números, ou procure o convidado pelo nome na lista.</p>
          </div>
        </div>
      )}

      {invite && (
        <Card className={used ? 'border-amber-300' : 'border-green-400'}>
          <CardContent className="space-y-3 pt-6">
            <p className={`text-sm font-semibold ${used ? 'text-amber-800' : 'text-green-700'}`} role="status">
              {used ? 'Convite já utilizado' : 'Convite válido'}
            </p>
            <h2 className="font-serif text-3xl font-bold leading-tight">
              {invite.guest.firstName} {invite.guest.lastName}
            </h2>
            <p className="text-sm text-gray-600">
              {RSVP_TEXT[invite.guest.rsvpStatus] ?? invite.guest.rsvpStatus}
              {invite.guest.tableName ? ` · ${invite.guest.tableName}` : ''}
            </p>
            {used ? (
              <p className="rounded bg-amber-50 px-3 py-2 text-sm">
                Entrada registada em {formatDateTime(invite.validatedAt!)}
                {invite.validatedBy ? ` (${invite.validatedBy})` : ''}.
              </p>
            ) : (
              <Button size="lg" className="w-full" onClick={confirm} disabled={busy}>
                {busy ? 'A registar...' : 'Confirmar entrada'}
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
