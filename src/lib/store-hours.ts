import { useEffect, useState } from 'react';

/** Horário de abertura/fechamento de um turno. O turno pertence ao dia em que começa. */
interface Shift {
  open: number;
  /** Hora em que fecha, no dia seguinte (horário de Brasília). */
  close: number;
}

/** Dias em que a loja não abre (0 = domingo ... 2 = terça). */
export const STORE_CLOSED_WEEKDAYS: readonly number[] = [2];

/** Horário até 31/12/2026. */
const REGULAR_SHIFT: Shift = { open: 14, close: 5 };
/** Novo horário, a partir de 01/01/2027: abre 14h e fecha 2h; sexta, sábado e domingo abre 12h. */
const NEW_YEAR_SHIFT: Shift = { open: 14, close: 2 };
const NEW_YEAR_WEEKEND_SHIFT: Shift = { open: 12, close: 2 };
const NEW_YEAR_WEEKEND_DAYS: readonly number[] = [5, 6, 0];
const NEW_HOURS_FIRST_YEAR = 2027;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface CalendarDay {
  year: number;
  month: number; // 1-12
  weekday: number;
}

function saoPauloClock(now: Date): CalendarDay & { day: number; hour: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const num = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const weekday = WEEKDAYS.indexOf(parts.find((p) => p.type === 'weekday')?.value ?? '');
  return { year: num('year'), month: num('month'), day: num('day'), weekday, hour: num('hour') };
}

function previousDay({ year, month, day }: { year: number; month: number; day: number }): CalendarDay {
  const d = new Date(Date.UTC(year, month - 1, day - 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, weekday: d.getUTCDay() };
}

function shiftFor({ year, weekday }: CalendarDay): Shift {
  if (year < NEW_HOURS_FIRST_YEAR) return REGULAR_SHIFT;
  return NEW_YEAR_WEEKEND_DAYS.includes(weekday) ? NEW_YEAR_WEEKEND_SHIFT : NEW_YEAR_SHIFT;
}

export function isStoreOpenAt(now: Date): boolean {
  const clock = saoPauloClock(now);
  // Madrugada ainda é o turno que começou na véspera (e usa o horário daquele dia).
  const yesterday = previousDay(clock);
  if (clock.hour < shiftFor(yesterday).close && !STORE_CLOSED_WEEKDAYS.includes(yesterday.weekday)) return true;
  return clock.hour >= shiftFor(clock).open && !STORE_CLOSED_WEEKDAYS.includes(clock.weekday);
}

const pad = (hour: number) => String(hour).padStart(2, '0');

/** Texto do horário em vigor na data informada, para avisos ao cliente. */
export function storeHoursLabel(now: Date = new Date()): string {
  const clock = saoPauloClock(now);
  const closedNote = '(fechado às terças)';
  if (clock.year >= NEW_HOURS_FIRST_YEAR) {
    const { open, close } = NEW_YEAR_SHIFT;
    return `${open}h às ${pad(close)}h; sexta, sábado e domingo das ${NEW_YEAR_WEEKEND_SHIFT.open}h às ${pad(close)}h ${closedNote}`;
  }
  return `${REGULAR_SHIFT.open}h às ${pad(REGULAR_SHIFT.close)}h ${closedNote}`;
}

/** Loja aberta agora pelo horário fixo; reavalia a cada minuto. */
export function useStoreOpenNow(): boolean {
  const [open, setOpen] = useState(() => isStoreOpenAt(new Date()));
  useEffect(() => {
    const id = setInterval(() => setOpen(isStoreOpenAt(new Date())), 60_000);
    return () => clearInterval(id);
  }, []);
  return open;
}
