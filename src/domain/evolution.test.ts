import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { buildDemoMeals } from './demo';
import { evolutionDays, scoreEvolution } from './evolution';
import { FoodIndex } from './foodIndex';
import { currentPeriod, periodEndingOn, registeredDates } from './periods';
import { buildReport } from './report';
import type { Meal } from './types';

const index = new FoodIndex();
const START = '2026-01-01';

/** Semanas de exemplo; a cada semana, um dia fica sem registro para as notas variarem. */
const weeks = (count: number): Meal[] =>
  Array.from({ length: count }, (_, w) => {
    const meals = buildDemoMeals(addDays(START, 7 * w + 6), index);
    const skipped = w === 0 || w === count - 1 ? '' : addDays(START, 7 * w + (w % 7));
    return meals.filter((m) => m.date !== skipped);
  }).flat();

describe('evolução da nota', () => {
  it('cada ponto é a nota dos 7 dias até a data, igual ao relatório e ao termômetro', () => {
    const meals = weeks(4);
    const dates = registeredDates(meals);
    const points = scoreEvolution(meals, index);
    const report = (period: { start: string; end: string }) =>
      buildReport({ meals, index, period, profileName: '' }).score!;
    expect(points).toHaveLength(4 * 7 - 6);
    expect(points[0]!.date).toBe(addDays(START, 6));
    for (const { date, score, grade } of points) {
      const { total, grade: letter } = report(periodEndingOn(date));
      expect([date, score, grade]).toEqual([date, total, letter]);
    }
    expect(points[points.length - 1]!.score).toBe(report(currentPeriod(dates)!).total);
  });

  it('com o dia em andamento, só o último ponto muda, e é o do termômetro', () => {
    const all = weeks(4);
    const today = addDays(START, 27);
    const meals = all.filter((m) => m.date !== today || m.type === 'cafe_manha');
    const clock = { today, now: '08:30' };
    const live = scoreEvolution(meals, index, Infinity, clock);
    const full = scoreEvolution(meals, index);
    expect(live.slice(0, -1)).toEqual(full.slice(0, -1));
    const period = periodEndingOn(today);
    const report = buildReport({ meals, index, period, profileName: '', clock });
    expect(live[live.length - 1]!.score).toBe(report.score!.total);
    expect(report.score!.total).toBeGreaterThan(full[full.length - 1]!.score!);
  });

  it('só começa quando a primeira semana termina', () => {
    const meals = weeks(1);
    expect(scoreEvolution([], index)).toEqual([]);
    expect(scoreEvolution(meals.slice(0, 8), index)).toEqual([]);
    expect(scoreEvolution(meals, index)).toHaveLength(1);
    expect(evolutionDays(registeredDates(meals))).toBe(1);
  });

  it('mostra só os últimos dias pedidos', () => {
    const points = scoreEvolution(weeks(6), index, 30);
    expect(points).toHaveLength(30);
    expect(points[29]!.date).toBe(addDays(START, 41));
  });

  it('fica sem nota quando passam 7 dias sem registro', () => {
    const meals = [
      ...weeks(1),
      ...weeks(1).map((m) => ({ ...m, id: `${m.id}-b`, date: addDays(m.date, 21) })),
    ];
    const points = scoreEvolution(meals, index);
    expect(points.filter((p) => p.score === null).map((p) => p.date)).toEqual(
      Array.from({ length: 8 }, (_, i) => addDays(START, 13 + i)),
    );
  });

  it('em períodos longos, pula dias sem perder o mais recente', () => {
    const points = scoreEvolution(weeks(60), index);
    expect(points.length).toBeLessThanOrEqual(120);
    expect(points.length).toBeGreaterThan(80);
    expect(points[points.length - 1]!.date).toBe(addDays(START, 419));
  });
});
