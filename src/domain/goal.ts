import { addDays, dateRange, isValidISODate } from './dates';
import type { FoodIndex } from './foodIndex';
import { groupByDate } from './meals';
import { REPORT_DAYS, weekOf } from './periods';
import { MARKERS } from './report';
import { scoreMeals, type ScoreMeal } from './scoring';
import { fruitAndVegetableServings } from './servings';
import type { GoalKey, Meal, WeeklyGoal } from './types';

/*
 * Meta da semana: um objetivo simples e em quantos dias a pessoa quer cumpri-lo. Nada é
 * guardado por dia: o andamento sai das refeições registradas, então corrigir um dia
 * antigo corrige a meta também.
 */

/** `incluir`: o dia vale assim que o alimento aparece. `evitar`: só vale quando o dia acaba. */
export const GOALS: { key: GoalKey; kind: 'incluir' | 'evitar' }[] = [
  { key: 'frutas_verduras', kind: 'incluir' },
  { key: 'feijao', kind: 'incluir' },
  { key: 'cafe_manha', kind: 'incluir' },
  { key: 'adocadas', kind: 'evitar' },
  { key: 'doces', kind: 'evitar' },
  { key: 'embutidos', kind: 'evitar' },
  { key: 'salgadinhos', kind: 'evitar' },
];

export const GOAL_SERVINGS = [3, 4, 5];
export const GOAL_DAYS = [1, 2, 3, 4, 5, 6, 7];

export type GoalChoice = Pick<WeeklyGoal, 'key' | 'servings'>;

/** `feito`: conta para a meta. `aberto`: é hoje e ainda pode contar. `nao`: não contou. */
export type GoalDayStatus = 'feito' | 'aberto' | 'nao' | 'futuro';

export interface GoalDay {
  date: string;
  status: GoalDayStatus;
  registered: boolean;
  /** Porções de frutas e verduras, com 1 casa decimal (como aparecem na tela). */
  servings: number;
}

export interface GoalWeek {
  start: string;
  end: string;
  days: GoalDay[];
  done: number;
  reached: boolean;
  /** Ainda dá para chegar à meta com os dias que faltam. */
  possible: boolean;
}

export type AvoidGoalKey = Exclude<GoalKey, 'frutas_verduras' | 'feijao' | 'cafe_manha'>;

export const isAvoidGoal = (key: GoalKey): key is AvoidGoalKey =>
  GOALS.some((g) => g.key === key && g.kind === 'evitar');

/** Lê uma meta de um arquivo de backup; `undefined` se não for válida. */
export function parseGoal(value: unknown): WeeklyGoal | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { days, servings, since, ...rest } = value as Record<string, unknown>;
  const key = GOALS.find((g) => g.key === rest.key)?.key;
  if (!key || !GOAL_DAYS.includes(days as number)) return undefined;
  if (typeof since !== 'string' || !isValidISODate(since)) return undefined;
  const goal = { key, days: days as number, since };
  if (key !== 'frutas_verduras') return goal;
  if (!GOAL_SERVINGS.includes(servings as number)) return undefined;
  return { ...goal, servings: servings as number };
}

const dayServings = (meals: ScoreMeal[]) =>
  Math.round(meals.reduce((sum, m) => sum + fruitAndVegetableServings(m.items), 0) * 10) / 10;

/** O alimento (ou a refeição) da meta apareceu no dia. */
function appears({ key, servings = 0 }: GoalChoice, meals: ScoreMeal[]): boolean {
  if (key === 'frutas_verduras') return dayServings(meals) >= servings;
  if (key === 'cafe_manha') return meals.some((m) => m.type === 'cafe_manha');
  const { test } = MARKERS.find((m) => m.key === key)!;
  return meals.some((m) => m.items.some(({ food }) => !!food && test(food)));
}

function goalDays(
  goal: GoalChoice,
  meals: Meal[],
  index: FoodIndex,
  dates: string[],
  today: string,
): GoalDay[] {
  const inDates = new Set(dates);
  const byDate = groupByDate(meals.filter((m) => inDates.has(m.date)));
  const avoid = isAvoidGoal(goal.key);
  return dates.map((date) => {
    const ofDay = scoreMeals(byDate.get(date) ?? [], index);
    const registered = ofDay.length > 0;
    const found = appears(goal, ofDay);
    const status = (): GoalDayStatus => {
      if (date > today) return 'futuro';
      if (avoid && found) return 'nao';
      if (date === today) return found ? 'feito' : 'aberto';
      return (avoid ? registered : found) ? 'feito' : 'nao';
    };
    return { date, status: status(), registered, servings: dayServings(ofDay) };
  });
}

/** Andamento da meta na semana em que `date` cai (por padrão, a de hoje). */
export function goalWeek(
  goal: WeeklyGoal,
  meals: Meal[],
  index: FoodIndex,
  today: string,
  date = today,
): GoalWeek {
  const { start, end } = weekOf(goal.since, date);
  const days = goalDays(goal, meals, index, dateRange(start, end), today);
  const count = (...status: GoalDayStatus[]) =>
    days.filter((d) => status.includes(d.status)).length;
  const done = count('feito');
  return {
    start,
    end,
    days,
    done,
    reached: done >= goal.days,
    possible: done + count('aberto', 'futuro') >= goal.days,
  };
}

/** A semana anterior da meta; `null` na primeira ou se não houve registros. */
export function previousGoalWeek(
  goal: WeeklyGoal,
  meals: Meal[],
  index: FoodIndex,
  today: string,
): GoalWeek | null {
  if (weekOf(goal.since, today).number <= 1) return null;
  const week = goalWeek(goal, meals, index, today, addDays(today, -REPORT_DAYS));
  return week.days.some((d) => d.registered) ? week : null;
}

export interface GoalBaseline {
  /** Dias dos últimos 7 (até ontem) com registro. */
  registered: number;
  /** Em quantos deles a meta teria sido cumprida. */
  done: number;
  /** Média de porções de frutas e verduras nos dias com registro. */
  servings: number;
}

/** Como a pessoa já vai, para ela escolher uma meta possível. `null` sem registros recentes. */
export function goalBaseline(
  goal: GoalChoice,
  meals: Meal[],
  index: FoodIndex,
  today: string,
): GoalBaseline | null {
  const dates = dateRange(addDays(today, -REPORT_DAYS), addDays(today, -1));
  const days = goalDays(goal, meals, index, dates, today).filter((d) => d.registered);
  if (!days.length) return null;
  return {
    registered: days.length,
    done: days.filter((d) => d.status === 'feito').length,
    servings: days.reduce((sum, d) => sum + d.servings, 0) / days.length,
  };
}

/** Meta sugerida: um passo além do que a pessoa já faz, e não o ideal de uma vez. */
export function suggestGoal(
  key: GoalKey,
  meals: Meal[],
  index: FoodIndex,
  today: string,
): WeeklyGoal {
  let choice: GoalChoice = { key };
  if (key === 'frutas_verduras') {
    const average = goalBaseline({ key, servings: 5 }, meals, index, today)?.servings ?? 3;
    choice = { key, servings: Math.min(5, Math.max(3, Math.floor(average) + 1)) };
  }
  const now = goalBaseline(choice, meals, index, today);
  const usual = now ? Math.round((now.done / now.registered) * REPORT_DAYS) : 4;
  return { ...choice, days: Math.min(7, Math.max(3, usual + 1)), since: today };
}
