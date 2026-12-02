'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, apiErrorMessage } from '@/lib/api';

type Choice = 'ACCEPTED' | 'DECLINED' | 'MAYBE';

interface RsvpData {
  guest: {
    firstName: string;
    lastName: string;
    rsvpStatus: 'PENDING' | Choice;
    plusOne: boolean;
    plusOneName: string | null;
    attendingCeremony: boolean | null;
    attendingReception: boolean | null;
    dietaryRestrictions: string | null;
    allergies: string | null;
  };
  wedding: {
    coupleName1: string;
    coupleName2: string;
    weddingDate: string | null;
    ceremonyTime: string | null;
    receptionTime: string | null;
    ceremonyVenue: string | null;
    ceremonyAddress: string | null;
    receptionVenue: string | null;
    receptionAddress: string | null;
    dressCode: string | null;
  };
}

const CHOICES: { value: Choice; title: string; text: string }[] = [
  { value: 'ACCEPTED', title: 'Sim, vou', text: 'Conte comigo.' },
  { value: 'DECLINED', title: 'Não posso ir', text: 'Lamento, não vou conseguir.' },
  { value: 'MAYBE', title: 'Ainda não sei', text: 'Confirmo mais tarde.' },
];

const ANSWER_LABEL: Record<string, string> = {
  ACCEPTED: 'Confirmou a sua presença',
  DECLINED: 'Indicou que não pode comparecer',
  MAYBE: 'Indicou que ainda não sabe',
};

const field =
  'mt-1 w-full rounded-md border border-hairline bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand';

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function RsvpPage() {
  const { token } = useParams<{ token: string }>();

  const [data, setData] = useState<RsvpData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [choice, setChoice] = useState<Choice | null>(null);
  const [plusOne, setPlusOne] = useState(false);
  const [plusOneName, setPlusOneName] = useState('');
  const [ceremony, setCeremony] = useState(true);
  const [reception, setReception] = useState(true);
  const [dietary, setDietary] = useState('');
  const [allergies, setAllergies] = useState('');

  useEffect(() => {
    let cancelled = false;

    api
      .get<RsvpData>(`/rsvp/${token}`)
      .then(({ data }) => {
        if (cancelled) return;
        setData(data);
        // Se já respondeu, mostra a resposta anterior para poder alterar
        if (data.guest.rsvpStatus !== 'PENDING') {
          setChoice(data.guest.rsvpStatus);
          setPlusOne(data.guest.plusOne);
          setPlusOneName(data.guest.plusOneName ?? '');
          setCeremony(data.guest.attendingCeremony ?? true);
          setReception(data.guest.attendingReception ?? true);
          setDietary(data.guest.dietaryRestrictions ?? '');
          setAllergies(data.guest.allergies ?? '');
        }
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(
          error?.response?.status === 404
            ? 'Este convite não foi encontrado. Confirme se abriu o link completo que recebeu por email.'
            : apiErrorMessage(error, 'Não foi possível carregar o convite. Tente novamente dentro de instantes.'),
        );
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!choice) return;

    setSubmitting(true);
    setSubmitError(null);

    const attending = choice !== 'DECLINED';
    try {
      await api.post(`/rsvp/${token}`, {
        rsvpStatus: choice,
        plusOne: attending ? plusOne : false,
        plusOneName: attending && plusOne && plusOneName.trim() ? plusOneName.trim() : undefined,
        attendingCeremony: attending ? ceremony : false,
        attendingReception: attending ? reception : false,
        dietaryRestrictions: attending && dietary.trim() ? dietary.trim() : undefined,
        allergies: attending && allergies.trim() ? allergies.trim() : undefined,
      });
      setSaved(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setSubmitError(apiErrorMessage(error, 'Não foi possível guardar a resposta. Tente novamente.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-paper px-4 py-10 text-ink sm:py-16">
      <div className="mx-auto w-full max-w-xl">
        {loadError ? (
          <div role="alert" className="border border-hairline bg-white p-6 text-center">
            <h1 className="font-display text-2xl">Convite não encontrado</h1>
            <p className="mt-3 text-ink-soft">{loadError}</p>
          </div>
        ) : !data ? (
          <p className="text-center text-ink-soft" role="status">
            A carregar o convite...
          </p>
        ) : (
          <>
            <header className="text-center">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-ink-soft">Convite de casamento</p>
              <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">
                {data.wedding.coupleName1}
                <span className="mx-2 italic text-brand">&amp;</span>
                {data.wedding.coupleName2}
              </h1>

              <div className="mx-auto mt-6 max-w-sm space-y-1 text-sm leading-relaxed text-ink-soft">
                {data.wedding.weddingDate && <p className="first-letter:uppercase">{formatDate(data.wedding.weddingDate)}</p>}
                {data.wedding.ceremonyVenue && (
                  <p>
                    Cerimónia{data.wedding.ceremonyTime ? ` às ${data.wedding.ceremonyTime}` : ''}: {data.wedding.ceremonyVenue}
                    {data.wedding.ceremonyAddress ? `, ${data.wedding.ceremonyAddress}` : ''}
                  </p>
                )}
                {data.wedding.receptionVenue && (
                  <p>
                    Receção{data.wedding.receptionTime ? ` às ${data.wedding.receptionTime}` : ''}: {data.wedding.receptionVenue}
                    {data.wedding.receptionAddress ? `, ${data.wedding.receptionAddress}` : ''}
                  </p>
                )}
                {data.wedding.dressCode && <p>Traje: {data.wedding.dressCode}</p>}
              </div>
            </header>

            {saved ? (
              <section className="mt-10 border border-hairline bg-white p-6 text-center" role="status">
                <h2 className="font-display text-2xl">Resposta registada</h2>
                <p className="mt-3 text-ink-soft">
                  {choice === 'ACCEPTED' && `Obrigado, ${data.guest.firstName}. Contamos consigo.`}
                  {choice === 'DECLINED' && `Obrigado por nos avisar, ${data.guest.firstName}. Vamos sentir a sua falta.`}
                  {choice === 'MAYBE' && `Obrigado, ${data.guest.firstName}. Quando souber, volte a esta página para confirmar.`}
                </p>
                <button
                  type="button"
                  onClick={() => setSaved(false)}
                  className="mt-6 text-sm font-medium text-brand underline underline-offset-4"
                >
                  Alterar a resposta
                </button>
              </section>
            ) : (
              <form onSubmit={submit} className="mt-10 space-y-6 border border-hairline bg-white p-6 sm:p-8">
                <div>
                  <h2 className="font-display text-2xl">Olá, {data.guest.firstName}</h2>
                  <p className="mt-1 text-ink-soft">Vem celebrar connosco?</p>
                  {data.guest.rsvpStatus !== 'PENDING' && (
                    <p className="mt-3 rounded bg-sand px-3 py-2 text-sm text-ink-soft">
                      {ANSWER_LABEL[data.guest.rsvpStatus]}. Pode alterar a resposta abaixo.
                    </p>
                  )}
                </div>

                <fieldset>
                  <legend className="sr-only">A sua resposta</legend>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {CHOICES.map((option) => (
                      <label
                        key={option.value}
                        className={`cursor-pointer border p-3 text-sm transition-colors ${
                          choice === option.value ? 'border-brand bg-sand' : 'border-hairline hover:border-ink-soft'
                        } focus-within:ring-2 focus-within:ring-brand`}
                      >
                        <input
                          type="radio"
                          name="choice"
                          value={option.value}
                          checked={choice === option.value}
                          onChange={() => setChoice(option.value)}
                          className="sr-only"
                          required
                        />
                        <span className="block font-semibold">{option.title}</span>
                        <span className="mt-0.5 block text-ink-soft">{option.text}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {(choice === 'ACCEPTED' || choice === 'MAYBE') && (
                  <div className="space-y-5 border-t border-hairline pt-6">
                    <div>
                      <label className="flex items-center gap-3 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={plusOne}
                          onChange={(e) => setPlusOne(e.target.checked)}
                          className="h-4 w-4 accent-[#A83A5A]"
                        />
                        Vou com acompanhante
                      </label>
                      {plusOne && (
                        <div className="mt-3">
                          <label htmlFor="plusOneName" className="text-sm text-ink-soft">
                            Nome do acompanhante
                          </label>
                          <input
                            id="plusOneName"
                            value={plusOneName}
                            onChange={(e) => setPlusOneName(e.target.value)}
                            maxLength={200}
                            className={field}
                          />
                        </div>
                      )}
                    </div>

                    <fieldset>
                      <legend className="text-sm font-medium">Estarei presente</legend>
                      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={ceremony} onChange={(e) => setCeremony(e.target.checked)} className="h-4 w-4 accent-[#A83A5A]" />
                          Na cerimónia
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={reception} onChange={(e) => setReception(e.target.checked)} className="h-4 w-4 accent-[#A83A5A]" />
                          Na receção
                        </label>
                      </div>
                    </fieldset>

                    <div>
                      <label htmlFor="dietary" className="text-sm font-medium">
                        Restrições alimentares <span className="font-normal text-ink-soft">(opcional)</span>
                      </label>
                      <input id="dietary" value={dietary} onChange={(e) => setDietary(e.target.value)} maxLength={500} className={field} />
                    </div>

                    <div>
                      <label htmlFor="allergies" className="text-sm font-medium">
                        Alergias <span className="font-normal text-ink-soft">(opcional)</span>
                      </label>
                      <input id="allergies" value={allergies} onChange={(e) => setAllergies(e.target.value)} maxLength={500} className={field} />
                    </div>
                  </div>
                )}

                {submitError && (
                  <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!choice || submitting}
                  className="w-full rounded-md bg-brand px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? 'A guardar...' : 'Enviar resposta'}
                </button>
              </form>
            )}
          </>
        )}

        <p className="mt-10 text-center text-xs text-ink-soft">Te Convidei</p>
      </div>
    </main>
  );
}
