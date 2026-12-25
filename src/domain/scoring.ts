import { GRADE_POINTS, NOVA_POINTS, gradeFromScore } from './grades';
import { dateRange, type Clock } from './dates';
import type { FoodIndex } from './foodIndex';
import { groupWeight, isScored } from './groups';
import { MAIN_MEALS, groupByDate, mainMealsSoFar } from './meals';
import type { Period } from './periods';
import { isFruitOrVegetable, mealServings, type ServingItem } from './servings';
import type { Grade, Meal, MealType, ScoreComponent, ScoreResult } from './types';

/*
 * Como a nota é calculada (0 a 100 pontos):
 *
 * 1. Qualidade nutricional (40%) — média das notas A–E dos alimentos.
 * 2. Grau de processamento (20%) — alimentos in natura valem mais,
 *    ultraprocessados valem zero (classificação NOVA).
 * 3. Frutas, verduras e legumes (20%) — porções por dia; a meta são 5
 *    (recomendação da OMS de ~400 g por dia).
 * 4. Variedade (10%) — quantidade de alimentos diferentes de boa qualidade.
 * 5. Regularidade (10%) — café da manhã, almoço e jantar registrados.
 *
 * Nos critérios 1 a 3, cada item pesa pelas porções (quantidade digitada, com piso e
 * teto; ver servings.ts), e não pelo número de linhas do registro.
 *
 * Suplementos (creatina, colágeno, vitaminas…) não têm nota e ficam fora da conta.
 * Num dia que ainda não acabou, as metas 3 a 5 acompanham as refeições principais que já
 * passaram (`ScoreDay.dueMeals`): depois do café da manhã, valem um terço.
 *
 * Só os dias com registro entram na conta. A nota final vira uma letra:
 * A ≥ 85, B ≥ 70, C ≥ 55, D ≥ 40 e E abaixo disso.
 */

/**
 * Versão do cálculo (2: a nota considera as porções). Ao mudar, os relatórios salvos
 * aparecem como desatualizados até a pessoa gerar de novo.
 */
export const SCORE_VERSION = 2;

export const FV_TARGET_PER_DAY = 5;

const GOOD_GRADES = new Set<Grade>(['A', 'B', 'C']);

export const SCORE_WEIGHTS = {
  qualidade: 0.4,
  processamento: 0.2,
  frutas_verduras: 0.2,
  variedade: 0.1,
  regularidade: 0.1,
} as const;

export interface ScoreMeal {
  type: MealType;
  items: ServingItem[];
}

export interface ScoreDay {
  date: string;
  meals: ScoreMeal[];
  /** Num dia em andamento, as refeições principais que já passaram; sem isto, as três. */
  dueMeals?: MealType[];
}

/**
 * Refeições prontas para o cálculo. Quem registra só um suplemento ("creatina" de manhã)
 * não fez uma refeição: ela não conta como café da manhã nem como dia registrado.
 */
export function scoreMeals(meals: Meal[], index: FoodIndex): ScoreMeal[] {
  return meals
    .map((meal) => ({
      type: meal.type,
      items: meal.items.map((i) => ({ food: index.get(i.foodId), quantity: i.quantity })),
    }))
    .filter(({ items }) => !items.length || items.some(({ food }) => !food || isScored(food)));
}

/** Um dia pronto para o cálculo. Com `clock`, hoje só cobra as refeições que já passaram. */
export function scoreDay(date: string, meals: Meal[], index: FoodIndex, clock?: Clock): ScoreDay {
  const ready = scoreMeals(meals, index);
  if (date !== clock?.today) return { date, meals: ready };
  const registered = ready.map((m) => m.type);
  return { date, meals: ready, dueMeals: mainMealsSoFar(registered, clock.now) };
}

/** Os dias de um período prontos para o cálculo. `meals` pode ter refeições de outras datas. */
export function scorePeriod(
  meals: Meal[],
  index: FoodIndex,
  { start, end }: Period,
  clock?: Clock,
): ScoreDay[] {
  const byDate = groupByDate(meals);
  return dateRange(start, end).map((date) => scoreDay(date, byDate.get(date) ?? [], index, clock));
}

/** Refeições principais que já passaram e ficaram sem registro. */
export function missedMainMeals({ meals, dueMeals = MAIN_MEALS }: ScoreDay): MealType[] {
  return dueMeals.filter((type) => !meals.some((m) => m.type === type));
}

/** Meta de variedade: 8 alimentos em 1 dia, crescendo até 20 em uma semana. */
export function varietyTarget(days: number): number {
  return Math.min(20, 8 + 2 * Math.max(0, days - 1));
}

/** Letra equivalente a uma média de pontos de alimentos (A=100 … E=0). */
export function averageGradeLetter(points: number): Grade {
  if (points >= 87.5) return 'A';
  if (points >= 62.5) return 'B';
  if (points >= 37.5) return 'C';
  if (points >= 12.5) return 'D';
  return 'E';
}

/** Peso de cada item de uma refeição nas médias: o do grupo vezes as porções. */
function itemWeights(items: ServingItem[]): number[] {
  const servings = mealServings(items);
  return items.map(({ food }, i) =>
    food && isScored(food) ? groupWeight(food.group) * servings[i]! : 0,
  );
}

/** Letra da média das notas dos alimentos de uma refeição. */
export function mealQuality(items: ServingItem[]): Grade | null {
  const weights = itemWeights(items);
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (!total) return null;
  const points = items.reduce(
    (sum, { food }, i) =>
      sum + (food && isScored(food) ? weights[i]! * GRADE_POINTS[food.grade] : 0),
    0,
  );
  return averageGradeLetter(points / total);
}

export function computeScore(days: ScoreDay[]): ScoreResult | null {
  const registered = days.filter((d) => d.meals.length > 0);
  if (!registered.length) return null;
  const entries = registered
    .flatMap((d) => d.meals)
    .flatMap(({ items }) => {
      const servings = mealServings(items);
      return items.flatMap(({ food }, i) =>
        food && isScored(food) ? [{ food, servings: servings[i]! }] : [],
      );
    });
  if (!entries.length) return null;
  const foods = entries.map((e) => e.food);

  let weightSum = 0;
  let gradeSum = 0;
  let novaSum = 0;
  let inNatura = 0;
  let ultra = 0;
  let fvServings = 0;
  for (const { food, servings } of entries) {
    const w = groupWeight(food.group) * servings;
    weightSum += w;
    gradeSum += w * GRADE_POINTS[food.grade];
    novaSum += w * NOVA_POINTS[food.nova];
    if (food.nova === 1) inNatura++;
    if (food.nova === 4) ultra++;
    if (isFruitOrVegetable(food)) fvServings += servings;
  }
  const quality = gradeSum / weightSum;
  const processing = novaSum / weightSum;

  // Dias que já passaram: um dia em andamento vale um terço por refeição principal devida
  // (no mínimo, até o café da manhã).
  const elapsedDays = registered.reduce(
    (sum, { dueMeals = MAIN_MEALS }) => sum + Math.max(1, dueMeals.length) / MAIN_MEALS.length,
    0,
  );

  const fvPerDay = fvServings / elapsedDays;
  const fvScore = Math.min(100, (fvPerDay / FV_TARGET_PER_DAY) * 100);

  const distinct = new Set(foods.filter((f) => GOOD_GRADES.has(f.grade)).map((f) => f.id)).size;
  const target = Math.round(varietyTarget(registered.length) * (elapsedDays / registered.length));
  const varietyScore = Math.min(100, (distinct / target) * 100);

  const due = registered.reduce((sum, { dueMeals = MAIN_MEALS }) => sum + dueMeals.length, 0);
  const missed = registered.reduce((sum, day) => sum + missedMainMeals(day).length, 0);
  const mainMealsShare = due ? 1 - missed / due : 1;
  const regularityScore = mainMealsShare * 100;

  const components: ScoreComponent[] = [
    { key: 'qualidade', weight: SCORE_WEIGHTS.qualidade, score: quality },
    { key: 'processamento', weight: SCORE_WEIGHTS.processamento, score: processing },
    { key: 'frutas_verduras', weight: SCORE_WEIGHTS.frutas_verduras, score: fvScore },
    { key: 'variedade', weight: SCORE_WEIGHTS.variedade, score: varietyScore },
    { key: 'regularidade', weight: SCORE_WEIGHTS.regularidade, score: regularityScore },
  ];

  const total = Math.round(components.reduce((sum, c) => sum + c.weight * c.score, 0));
  return {
    total,
    grade: gradeFromScore(total),
    components: components.map((c) => ({ ...c, score: Math.round(c.score) })),
    facts: {
      averageGrade: averageGradeLetter(quality),
      inNaturaShare: inNatura / foods.length,
      ultraShare: ultra / foods.length,
      fvPerDay,
      fvTarget: FV_TARGET_PER_DAY,
      distinctGood: distinct,
      varietyTarget: target,
      mainMealsShare,
    },
  };
}
