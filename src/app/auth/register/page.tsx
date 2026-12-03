'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, apiErrorMessage } from '@/lib/api';
import { weddingApi } from '@/lib/api-client';
import { useAuth } from '@/contexts/auth-context';
import { storeSession } from '@/lib/auth-session';
import {
  EVENT_TYPES,
  EMPTY_DRAFT,
  EventDraft,
  clearDraft,
  draftToPayload,
  loadDraft,
  nameLabels,
  saveDraft,
} from '@/lib/event-draft';
import { AuthShell, FormError, TextField, submitButtonClass } from '@/components/auth-shell';
import { GoogleSignInButton, OrDivider } from '@/components/google-sign-in-button';
import { InvitationTemplateSelectorV2 } from '@/components/invitation-template-selector-v2';

const STEPS = ['O evento', 'Data e local', 'Convite', 'Conta'] as const;
const STEP_KEY = 'eventDraftStep';

const secondaryButtonClass =
  'inline-flex h-11 items-center justify-center rounded-md border border-hairline bg-white px-6 text-sm font-medium text-ink transition-colors hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-60';

export default function RegisterPage() {
  return (
    <Suspense>
      <EventWizard />
    </Suspense>
  );
}

/**
 * Criação do evento em passos: primeiro configura-se o evento, só no fim se cria a conta
 * (email, telefone ou Google). Conta e evento são criados no mesmo pedido.
 */
function EventWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, refetchUser } = useAuth();

  const [draft, setDraft] = useState<EventDraft>(EMPTY_DRAFT);
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // O rascunho só existe no browser: carrega depois da montagem para não divergir do HTML do servidor
  useEffect(() => {
    setDraft(loadDraft());
    const savedStep = Number(sessionStorage.getItem(STEP_KEY));
    if (savedStep > 0 && savedStep < STEPS.length) setStep(savedStep);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveDraft(draft);
  }, [draft, ready]);

  useEffect(() => {
    if (ready) sessionStorage.setItem(STEP_KEY, String(step));
  }, [step, ready]);

  const update = (patch: Partial<EventDraft>) => setDraft((current) => ({ ...current, ...patch }));

  const goTo = (next: number) => {
    setError(null);
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const validateStep = (index: number): string | null => {
    if (index === 0) {
      const labels = nameLabels(draft.eventType);
      if (!draft.coupleName1.trim()) return `Indique: ${labels.first.toLowerCase()}.`;
      if (labels.secondRequired && !draft.coupleName2.trim()) return `Indique: ${labels.second.toLowerCase()}.`;
    }
    return null;
  };

  const next = () => {
    const problem = validateStep(step);
    if (problem) {
      setError(problem);
      return;
    }
    goTo(step + 1);
  };

  /** Fim do assistente: limpa o rascunho e entra no painel. */
  const finish = async (message: string) => {
    clearDraft();
    sessionStorage.removeItem(STEP_KEY);
    await refetchUser();
    toast.success(message);
    router.push('/dashboard');
  };

  const fromGoogle = searchParams.get('from') === 'google';

  return (
    <AuthShell
      wide
      title={step === STEPS.length - 1 ? (user ? 'Confirme o evento' : 'Falta só a sua conta') : 'Crie o seu evento'}
      subtitle={
        step === STEPS.length - 1
          ? user
            ? 'Está quase. Confirme os dados para criar o evento na sua conta.'
            : 'O evento está pronto. Crie a conta para o guardar e começar a convidar.'
          : 'Configure o essencial agora. Tudo pode ser alterado mais tarde.'
      }
      aside={<Stepper current={step} />}
      footer={
        user ? null : (
          <>
            Já tem conta?{' '}
            <Link href="/auth/login?next=/auth/register" className="font-medium text-brand underline underline-offset-4">
              Entrar
            </Link>
          </>
        )
      }
    >
      {fromGoogle && step === 0 && (
        <p className="mb-5 rounded border border-hairline bg-paper px-3 py-2 text-sm">
          Ainda não existe conta com esse Google. Configure o evento: no último passo, escolha &laquo;Continuar com Google&raquo;.
        </p>
      )}

      {step === 0 && <StepEvent draft={draft} update={update} />}
      {step === 1 && <StepDateVenue draft={draft} update={update} />}
      {step === 2 && (
        <div>
          <p className="mb-4 text-sm text-ink-soft">Escolha o modelo do convite. Pode trocá-lo sempre que quiser.</p>
          <InvitationTemplateSelectorV2
            selectedTemplate={draft.invitationTemplate}
            onTemplateSelect={(invitationTemplate) => update({ invitationTemplate })}
          />
        </div>
      )}
      {step === 3 &&
        (authLoading ? null : user ? (
          <StepCreateForLoggedUser draft={draft} onDone={finish} />
        ) : (
          <StepAccount draft={draft} onDone={finish} />
        ))}

      {step < STEPS.length - 1 && (
        <div className="mt-6 space-y-4">
          <FormError message={error} />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            {step > 0 ? (
              <button type="button" className={secondaryButtonClass} onClick={() => goTo(step - 1)}>
                Voltar
              </button>
            ) : (
              <span />
            )}
            <button type="button" className={`${submitButtonClass} sm:w-auto`} onClick={next}>
              Continuar
            </button>
          </div>
        </div>
      )}

      {step === STEPS.length - 1 && (
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-hairline pt-4 text-sm">
          <button type="button" className="font-medium text-ink-soft underline underline-offset-4 hover:text-ink" onClick={() => goTo(step - 1)}>
            Voltar ao convite
          </button>
          <Link href="/auth/register-vendor" className="text-ink-soft underline underline-offset-4 hover:text-ink">
            Sou fornecedor
          </Link>
        </div>
      )}
    </AuthShell>
  );
}

function Stepper({ current }: { current: number }) {
  return (
    <ol className="mb-6 flex items-center gap-2 text-xs" aria-label="Passos">
      {STEPS.map((label, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'todo';
        return (
          <li key={label} className="flex flex-1 flex-col gap-1.5" aria-current={state === 'current' ? 'step' : undefined}>
            <span className={`h-1 rounded-full ${state === 'todo' ? 'bg-hairline' : 'bg-brand'}`} />
            <span className={state === 'current' ? 'font-semibold text-ink' : 'text-ink-soft'}>
              <span className="sr-only">Passo {index + 1}: </span>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function StepEvent({ draft, update }: { draft: EventDraft; update: (patch: Partial<EventDraft>) => void }) {
  const labels = nameLabels(draft.eventType);

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="text-sm font-medium">Que evento vai organizar?</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {EVENT_TYPES.map((type) => {
            const selected = draft.eventType === type.value;
            return (
              <label
                key={type.value}
                className={`cursor-pointer rounded-md border p-4 transition-colors focus-within:ring-2 focus-within:ring-brand ${
                  selected ? 'border-brand bg-brand/5' : 'border-hairline hover:border-ink-soft'
                }`}
              >
                <input
                  type="radio"
                  name="eventType"
                  value={type.value}
                  checked={selected}
                  onChange={() => update({ eventType: type.value })}
                  className="sr-only"
                />
                <span className="block font-medium">{type.label}</span>
                <span className="mt-1 block text-xs text-ink-soft">{type.description}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="coupleName1"
          label={labels.first}
          value={draft.coupleName1}
          onChange={(e) => update({ coupleName1: e.target.value })}
          maxLength={200}
          required
        />
        <TextField
          id="coupleName2"
          label={labels.second}
          value={draft.coupleName2}
          onChange={(e) => update({ coupleName2: e.target.value })}
          maxLength={200}
          required={labels.secondRequired}
        />
      </div>
    </div>
  );
}

function StepDateVenue({ draft, update }: { draft: EventDraft; update: (patch: Partial<EventDraft>) => void }) {
  const isWedding = draft.eventType === 'WEDDING';
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-4">
      <TextField
        id="weddingDate"
        label="Data do evento"
        type="date"
        min={today}
        hint="Ainda sem data? Deixe em branco e defina depois."
        value={draft.weddingDate}
        onChange={(e) => update({ weddingDate: e.target.value })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="ceremonyTime"
          label={isWedding ? 'Hora da cerimónia' : 'Hora de início'}
          type="time"
          value={draft.ceremonyTime}
          onChange={(e) => update({ ceremonyTime: e.target.value })}
        />
        <TextField
          id="receptionTime"
          label={isWedding ? 'Hora da receção' : 'Hora da festa (opcional)'}
          type="time"
          value={draft.receptionTime}
          onChange={(e) => update({ receptionTime: e.target.value })}
        />
      </div>
      <TextField
        id="venueName"
        label="Local"
        placeholder="Ex.: Quinta das Acácias"
        value={draft.venueName}
        onChange={(e) => update({ venueName: e.target.value })}
        maxLength={200}
      />
      <TextField
        id="venueAddress"
        label="Morada"
        placeholder="Rua, bairro, cidade"
        value={draft.venueAddress}
        onChange={(e) => update({ venueAddress: e.target.value })}
        maxLength={500}
      />
    </div>
  );
}

function EventSummary({ draft }: { draft: EventDraft }) {
  const type = EVENT_TYPES.find((t) => t.value === draft.eventType)?.label;
  const names = [draft.coupleName1, draft.coupleName2].map((n) => n.trim()).filter(Boolean).join(' & ');
  const date = draft.weddingDate
    ? new Date(`${draft.weddingDate}T12:00:00`).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Data por definir';

  return (
    <div className="mb-6 rounded-md border border-hairline bg-paper p-4 text-sm">
      <p className="text-xs uppercase tracking-wider text-ink-soft">{type}</p>
      <p className="mt-1 font-display text-xl">{names}</p>
      <p className="mt-1 text-ink-soft">
        {date}
        {draft.venueName.trim() ? `, ${draft.venueName.trim()}` : ''}
      </p>
    </div>
  );
}

type Method = 'email' | 'phone';

function StepAccount({ draft, onDone }: { draft: EventDraft; onDone: (message: string) => Promise<void> }) {
  const [method, setMethod] = useState<Method>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    if (method === 'email' && !email.trim()) return setError('Indique o seu email.');
    if (method === 'phone' && !phone.trim()) return setError('Indique o seu número de telefone.');
    if (password.length < 6) return setError('A palavra-passe deve ter pelo menos 6 caracteres.');

    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/auth/register', {
        ...(method === 'email' ? { email: email.trim() } : { phone: phone.trim() }),
        password,
        role: 'COUPLE_ADMIN',
        wedding: draftToPayload(draft),
      });
      storeSession(data);
      await onDone('Conta e evento criados.');
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível criar a conta. Tente novamente.'));
      setLoading(false);
    }
  };

  const handleGoogle = async (credential: string) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/auth/google', { credential, wedding: draftToPayload(draft) });
      storeSession(data);
      await onDone(data.created ? 'Conta e evento criados.' : 'Já tinha conta com este Google: entrou na sua conta.');
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível continuar com Google. Tente novamente.'));
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <EventSummary draft={draft} />

      <GoogleSignInButton text="signup_with" onCredential={handleGoogle} disabled={loading} />
      <OrDivider />

      <div role="tablist" aria-label="Criar conta com" className="mb-4 grid grid-cols-2 rounded-md border border-hairline p-1 text-sm">
        {(['email', 'phone'] as Method[]).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={method === option}
            onClick={() => {
              setMethod(option);
              setError(null);
            }}
            className={`h-9 rounded font-medium transition-colors ${method === option ? 'bg-brand text-white' : 'text-ink-soft hover:text-ink'}`}
          >
            {option === 'email' ? 'Email' : 'Telefone'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {method === 'email' ? (
          <TextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="nome@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        ) : (
          <TextField
            id="phone"
            label="Número de telefone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="923 456 789"
            hint="Números de Angola não precisam de +244. De outro país, comece por + e o indicativo."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        )}
        <TextField
          id="password"
          label="Palavra-passe"
          type="password"
          autoComplete="new-password"
          hint="Pelo menos 6 caracteres."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
        />

        <FormError message={error} />

        <button type="submit" className={submitButtonClass} disabled={loading}>
          {loading ? 'A criar...' : 'Criar conta e evento'}
        </button>
        <p className="text-center text-xs text-ink-soft">Grátis até 50 convidados. Não é preciso cartão.</p>
      </form>
    </div>
  );
}

/** Quem já tem sessão (conta antiga sem evento) cria só o evento. */
function StepCreateForLoggedUser({ draft, onDone }: { draft: EventDraft; onDone: (message: string) => Promise<void> }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: existing, isLoading } = useQuery({
    queryKey: ['my-wedding'],
    queryFn: async () => (await weddingApi.getMyWedding()).data || null,
  });

  const create = async () => {
    setLoading(true);
    setError(null);
    try {
      await weddingApi.create(draftToPayload(draft));
      await onDone('Evento criado.');
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível criar o evento. Tente novamente.'));
      setLoading(false);
    }
  };

  if (isLoading) return null;

  if (existing) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-sm">
        <p>A sua conta já tem um evento. Para alterar os dados, use a página do evento no painel.</p>
        <button type="button" className={submitButtonClass} onClick={() => router.push('/dashboard/wedding')}>
          Ir para o meu evento
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <EventSummary draft={draft} />
      <FormError message={error} />
      <button type="button" className={submitButtonClass} onClick={create} disabled={loading}>
        {loading ? 'A criar...' : 'Criar o evento'}
      </button>
    </div>
  );
}
