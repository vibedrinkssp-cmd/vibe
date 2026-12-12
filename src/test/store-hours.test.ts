import { describe, expect, it } from 'vitest';
import { isStoreOpenAt, storeHoursLabel } from '@/lib/store-hours';

// Brasília = UTC-3 (sem horário de verão). Helper: hora local de SP -> Date.
const sp = (iso: string) => new Date(`${iso}-03:00`);

describe('horário regular (14h às 5h, fechado às terças)', () => {
  it('abre às 14h e fecha às 5h', () => {
    expect(isStoreOpenAt(sp('2026-12-11T13:59:00'))).toBe(false); // sexta
    expect(isStoreOpenAt(sp('2026-12-11T14:00:00'))).toBe(true);
    expect(isStoreOpenAt(sp('2026-12-12T04:59:00'))).toBe(true);
    expect(isStoreOpenAt(sp('2026-12-12T05:00:00'))).toBe(false);
  });

  it('fica fechado o turno de terça (inclusive a madrugada de quarta)', () => {
    expect(isStoreOpenAt(sp('2026-12-15T15:00:00'))).toBe(false); // terça
    expect(isStoreOpenAt(sp('2026-12-16T01:00:00'))).toBe(false); // madrugada de quarta
    expect(isStoreOpenAt(sp('2026-12-15T01:00:00'))).toBe(true); // madrugada de terça = turno de segunda
  });
});

describe('novo horário a partir de 01/01/2027 (14h às 2h; sex, sáb e dom 12h às 2h)', () => {
  it('sexta, sábado e domingo abrem às 12h', () => {
    expect(isStoreOpenAt(sp('2027-01-01T11:59:00'))).toBe(false); // sexta
    expect(isStoreOpenAt(sp('2027-01-01T12:00:00'))).toBe(true);
    expect(isStoreOpenAt(sp('2027-01-02T12:00:00'))).toBe(true); // sábado
    expect(isStoreOpenAt(sp('2027-01-03T12:00:00'))).toBe(true); // domingo
  });

  it('segunda, quarta e quinta abrem às 14h', () => {
    expect(isStoreOpenAt(sp('2027-01-04T13:59:00'))).toBe(false); // segunda
    expect(isStoreOpenAt(sp('2027-01-04T14:00:00'))).toBe(true);
    expect(isStoreOpenAt(sp('2027-01-06T12:00:00'))).toBe(false); // quarta
    expect(isStoreOpenAt(sp('2027-01-07T12:00:00'))).toBe(false); // quinta
  });

  it('fecha às 2h', () => {
    expect(isStoreOpenAt(sp('2027-01-02T01:59:00'))).toBe(true); // madrugada de sábado
    expect(isStoreOpenAt(sp('2027-01-02T02:00:00'))).toBe(false);
    expect(isStoreOpenAt(sp('2027-01-04T01:59:00'))).toBe(true); // domingo vira segunda
    expect(isStoreOpenAt(sp('2027-01-04T02:00:00'))).toBe(false);
  });

  it('1º de janeiro de madrugada ainda segue o turno de 31/12 (até 5h)', () => {
    expect(isStoreOpenAt(sp('2027-01-01T04:59:00'))).toBe(true);
    expect(isStoreOpenAt(sp('2027-01-01T05:00:00'))).toBe(false);
  });

  it('continua fechado às terças', () => {
    expect(isStoreOpenAt(sp('2027-01-05T15:00:00'))).toBe(false); // terça
    expect(isStoreOpenAt(sp('2027-01-05T01:00:00'))).toBe(true); // madrugada de terça = turno de segunda
    expect(isStoreOpenAt(sp('2027-01-06T01:00:00'))).toBe(false); // madrugada de quarta
  });
});

describe('o novo horário continua depois de janeiro', () => {
  it('fevereiro segue 12h às 2h na sexta e 14h às 2h nos outros dias', () => {
    expect(isStoreOpenAt(sp('2027-02-05T12:00:00'))).toBe(true); // sexta
    expect(isStoreOpenAt(sp('2027-02-04T12:00:00'))).toBe(false); // quinta
    expect(isStoreOpenAt(sp('2027-02-04T14:00:00'))).toBe(true);
    expect(isStoreOpenAt(sp('2027-02-06T01:59:00'))).toBe(true);
    expect(isStoreOpenAt(sp('2027-02-06T02:00:00'))).toBe(false); // não volta às 5h
    expect(isStoreOpenAt(sp('2027-02-09T15:00:00'))).toBe(false); // terça fechada
  });
});

describe('storeHoursLabel', () => {
  it('descreve o horário de cada período', () => {
    expect(storeHoursLabel(sp('2026-12-20T12:00:00'))).toBe('14h às 05h (fechado às terças)');
    expect(storeHoursLabel(sp('2027-01-10T12:00:00'))).toBe(
      '14h às 02h; sexta, sábado e domingo das 12h às 02h (fechado às terças)',
    );
    expect(storeHoursLabel(sp('2027-02-10T12:00:00'))).toBe(
      '14h às 02h; sexta, sábado e domingo das 12h às 02h (fechado às terças)',
    );
  });
});
