import { diffDays } from './dates';
import type { FoodIndex } from './foodIndex';
import { MEAL_TYPES, suggestMealType } from './meals';
import { normalize } from './text';
import type { Meal, MealItem, MealType } from './types';

/*
 * Repetir uma refeição: quais oferecer e o que copiar. Refeições com os mesmos alimentos
 * contam como uma só, e vêm primeiro as mais frequentes e recentes: cada registro vale 1
 * no dia e perde metade do valor a cada duas semanas. Assim o café de todo dia ganha do
 * pão de queijo de ontem, mas não de algo que a pessoa deixou de comer há meses.
 */
const HALF_LIFE_DAYS = 14;

/** Na tela inicial, só entra o que foi comido há pouco tempo. */
const RECENT_DAYS = 14;

/** Os mesmos alimentos, em qualquer ordem e quantidade, são a mesma refeição. */
const signature = (meal: Meal) =>
  meal.items
    .map((item) => normalize(item.name))
    .sort()
    .join('|');

/** Refeições de um tipo que a pessoa pode querer repetir em `date`, sem as do próprio dia. */
export function repeatOptions(meals: Meal[], type: MealType, date: string, limit = 3): Meal[] {
  const options = new Map<string, { latest: Meal; weight: number }>();
  for (const meal of meals) {
    if (meal.type !== type || meal.date === date || !meal.items.length) continue;
    const weight = 0.5 ** (Math.abs(diffDays(meal.date, date)) / HALF_LIFE_DAYS);
    const key = signature(meal);
    const option = options.get(key);
    // Guarda a última vez, com as quantidades mais atuais.
    const latest = option && option.latest.date > meal.date ? option.latest : meal;
    options.set(key, { latest, weight: (option?.weight ?? 0) + weight });
  }
  return [...options.values()]
    .sort((a, b) => b.weight - a.weight || b.latest.date.localeCompare(a.latest.date))
    .slice(0, limit)
    .map(({ latest }) => latest);
}

/**
 * Refeição para repetir com um toque na tela inicial: a deste horário ou, se ela já foi
 * registrada ou não tem o que repetir, a anterior de hoje que ficou sem registro.
 */
export function repeatForNow(meals: Meal[], today: string, now: string): Meal | undefined {
  const current = MEAL_TYPES.findIndex((m) => m.type === suggestMealType(now));
  // De madrugada é a ceia, e as outras refeições do dia ainda não aconteceram.
  const isLateNight = current > 0 && toMinutes(now) < MEAL_TYPES[0]!.startsAt;
  const first = isLateNight ? current : 0;
  for (let i = current; i >= first; i--) {
    const { type } = MEAL_TYPES[i]!;
    if (meals.some((m) => m.date === today && m.type === type)) continue;
    const [option] = repeatOptions(meals, type, today, 1);
    if (option && diffDays(option.date, today) <= RECENT_DAYS) return option;
  }
  return undefined;
}

/** Itens para um registro novo. O que ficou sem classificação é procurado de novo na base. */
export function repeatItems(meal: Meal, index: FoodIndex): Omit<MealItem, 'id'>[] {
  return meal.items.map(({ name, quantity, foodId }) => ({
    name,
    quantity,
    foodId: index.get(foodId) ? foodId : (index.lookup(name)?.food.id ?? foodId),
  }));
}

/** Horário do registro de hoje: agora, ou o de costume se a hora dessa refeição já passou. */
export function repeatTime(meal: Meal, now: string): string {
  if (suggestMealType(now) === meal.type || !meal.time) return now;
  return meal.time < now ? meal.time : now;
}

/** "Café com leite, Pão francês (2 fatias)" */
export function describeItems(meal: Meal): string {
  return meal.items.map((i) => (i.quantity ? `${i.name} (${i.quantity})` : i.name)).join(', ');
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}
