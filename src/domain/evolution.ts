import { addDays, dateRange, diffDays, type Clock } from './dates';
import type { FoodIndex } from './foodIndex';
import { gradeFromScore } from './grades';
import { groupByDate } from './meals';
import { REPORT_DAYS, periodEndingOn, registeredDates } from './periods';
import { computeScore, scoreDay } from './scoring';
import type { Grade, Meal } from './types';

/*
 * Evolução da nota: a cada dia, a nota dos 7 dias que terminam nele, como o termômetro
 * mostraria. O último ponto é o termômetro de agora e o fim de cada semana é o relatório
 * daquela semana. Ao contrário da nota de um dia só, ela não pula com uma refeição diferente.
 */
export interface EvolutionPoint {
  /** Último dos 7 dias. */
  date: string;
  /** `null` se não há nada com nota nesses 7 dias. */
  score: number | null;
  grade: Grade | null;
}

/** Em períodos longos, pula dias: mais pontos que isto não cabem na tela do celular. */
const MAX_POINTS = 120;

/** Quantos dias o gráfico pode mostrar: do fim da primeira semana ao último registro. */
export function evolutionDays(dates: string[]): number {
  const first = dates[0];
  const last = dates[dates.length - 1];
  return first && last ? Math.max(0, diffDays(first, last) - REPORT_DAYS + 2) : 0;
}

/** Os pontos dos últimos `days` dias, do mais antigo para o mais recente. */
export function scoreEvolution(
  meals: Meal[],
  index: FoodIndex,
  days = Infinity,
  clock?: Clock,
): EvolutionPoint[] {
  const dates = registeredDates(meals);
  const last = dates[dates.length - 1];
  if (!last) return [];
  const count = Math.min(days, evolutionDays(dates));
  const step = Math.ceil(count / MAX_POINTS);
  const byDate = new Map(
    [...groupByDate(meals)].map(([date, ofDay]) => [date, scoreDay(date, ofDay, index, clock)]),
  );
  const points: EvolutionPoint[] = [];
  for (let back = 0; back < count; back += step) {
    const { start, end } = periodEndingOn(addDays(last, -back));
    const score = computeScore(dateRange(start, end).flatMap((d) => byDate.get(d) ?? []));
    const total = score?.total ?? null;
    points.push({ date: end, score: total, grade: total === null ? null : gradeFromScore(total) });
  }
  return points.reverse();
}
