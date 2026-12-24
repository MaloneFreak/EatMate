import { addDays, todayISO } from '../domain/dates';
import type { FoodIndex } from '../domain/foodIndex';
import { computeScore, scoreMeals } from '../domain/scoring';
import { fruitAndVegetableServings } from '../domain/servings';
import type { Meal, ScoreResult } from '../domain/types';
import type { I18n } from '../i18n/I18nProvider';

/** "Hoje", "Ontem" ou "18 de outubro". */
export function dayTitle(date: string, { t, f }: I18n): string {
  const today = todayISO();
  if (date === today) return t.common.today;
  if (date === addDays(today, -1)) return t.common.yesterday;
  return f.dayMonth(date);
}

/** Nota de um conjunto de refeições (por exemplo, as de um dia). */
export function scoreForMeals(meals: Meal[], index: FoodIndex): ScoreResult | null {
  return computeScore([{ date: meals[0]?.date ?? '', meals: scoreMeals(meals, index) }]);
}

export interface DaySummary {
  date: string;
  meals: Meal[];
  itemsCount: number;
  score: ScoreResult | null;
  /** Porções de frutas, verduras e legumes. */
  fruitsAndVegetables: number;
  ultraProcessed: number;
  unclassified: number;
}

export function summarizeDay(date: string, meals: Meal[], index: FoodIndex): DaySummary {
  const items = meals.flatMap((m) => m.items);
  const foods = items.flatMap((i) => {
    const food = index.get(i.foodId);
    return food ? [food] : [];
  });
  return {
    date,
    meals,
    itemsCount: items.length,
    score: scoreForMeals(meals, index),
    fruitsAndVegetables: scoreMeals(meals, index).reduce(
      (sum, m) => sum + fruitAndVegetableServings(m.items),
      0,
    ),
    ultraProcessed: foods.filter((f) => f.nova === 4).length,
    unclassified: items.length - foods.length,
  };
}

/** Agrupa as refeições por dia, do mais recente para o mais antigo. */
export function groupMealsByDay(meals: Meal[], index: FoodIndex): DaySummary[] {
  const byDate = new Map<string, Meal[]>();
  for (const meal of meals) {
    const list = byDate.get(meal.date);
    if (list) list.push(meal);
    else byDate.set(meal.date, [meal]);
  }
  return [...byDate.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, dayMeals]) => summarizeDay(date, dayMeals, index));
}
