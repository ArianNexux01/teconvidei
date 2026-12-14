/** Datas e horas de um evento, em hora de Luanda. Partilhado pela página pública e pelo convite pessoal. */

export interface EventTimes {
  weddingDate: string | null;
  ceremonyTime: string | null;
  receptionTime: string | null;
}

export function formatDate(iso: string | null, withWeekday = false) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('pt-PT', {
    weekday: withWeekday ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** "16:00", "16h30", "16h" passam a [16, 0], [16, 30], [16, 0]. */
export function parseTime(value: string | null): [number, number] | null {
  const match = value?.match(/(\d{1,2})\s*[:hH.]\s*(\d{2})?/);
  if (!match) return null;
  const [h, m] = [Number(match[1]), Number(match[2] ?? 0)];
  return h <= 23 && m <= 59 ? [h, m] : null;
}

/** Hora de Luanda (UTC+1, sem horário de verão) convertida para um instante UTC. */
export const LUANDA_UTC_OFFSET = 1;
export function instant(dateIso: string, time: [number, number]) {
  const d = new Date(dateIso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), time[0] - LUANDA_UTC_OFFSET, time[1]));
}

/** Início e fim do evento para a contagem e o calendário. */
export function eventWindow(e: EventTimes) {
  if (!e.weddingDate) return { start: null, end: null, day: null };
  const day = e.weddingDate.slice(0, 10);
  const ceremony = parseTime(e.ceremonyTime);
  const reception = parseTime(e.receptionTime);
  const first = ceremony ?? reception;
  if (!first) return { start: null, end: null, day };

  const start = instant(e.weddingDate, first);
  const receptionStart = reception ? instant(e.weddingDate, reception) : null;
  // A festa costuma durar umas horas depois de a receção começar
  const end =
    receptionStart && receptionStart > start
      ? new Date(receptionStart.getTime() + 5 * 3_600_000)
      : new Date(start.getTime() + 6 * 3_600_000);
  return { start: start.toISOString(), end: end.toISOString(), day };
}

export function daysUntil(iso: string | null) {
  if (!iso) return null;
  const target = new Date(iso);
  const today = new Date();
  return Math.ceil(
    (Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate()) -
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
      86_400_000,
  );
}
