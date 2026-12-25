import type { FoodIndex } from './foodIndex';
import { parseFoodText } from './parser';
import { nameKey } from './text';
import type { Meal, MealItem } from './types';

/*
 * Releitura do histórico: o que ficou sem classificação ("?") e o app reconhece hoje, porque
 * ganhou alimentos, aprendeu a corrigir a escrita ou a pessoa classificou o nome depois.
 * Nada muda sozinho: a pessoa confere a lista antes, porque a nota de dias passados muda junto.
 */

/** Um nome sem classificação no histórico. */
export interface UnknownName {
  key: string;
  /** Como está escrito no registro mais recente. */
  written: string;
  /** Em quantos itens aparece. */
  count: number;
}

/** O alimento que o app reconhece hoje em um nome. */
export interface Reading {
  /** Só é diferente do que está escrito se havia erro de escrita ou quantidade no nome. */
  name: string;
  foodId: string;
  quantity?: string;
}

export interface Rereading extends UnknownName, Reading {
  /** Nome e alimento: é o que fica guardado quando a pessoa recusa (`AppSettings.leftUnknown`). */
  id: string;
}

const rereadingId = (key: string, foodId: string) => `${key}|${foodId}`;

const isUnknown = (item: MealItem, index: FoodIndex) => !index.get(item.foodId);

/** Lê de novo um nome salvo. Se ele fala de mais de um alimento, ou de nenhum, fica como está. */
export function readName(name: string, index: FoodIndex): Reading | undefined {
  const exact = index.lookup(name);
  if (exact) return { name, foodId: exact.food.id };
  const [item, ...others] = parseFoodText(name, index);
  if (!item?.foodId || others.length) return undefined;
  const { foodId, quantity, typed } = item;
  return {
    name: typed || quantity ? item.name : name,
    foodId,
    ...(quantity ? { quantity } : {}),
  };
}

/** Os nomes sem classificação, dos mais repetidos aos menos. `meals` em ordem de data. */
export function unknownNames(meals: Meal[], index: FoodIndex): UnknownName[] {
  const names = new Map<string, UnknownName>();
  for (const meal of meals) {
    for (const item of meal.items) {
      if (!isUnknown(item, index)) continue;
      const key = nameKey(item.name);
      names.set(key, { key, written: item.name, count: (names.get(key)?.count ?? 0) + 1 });
    }
  }
  return [...names.values()].sort((a, b) => b.count - a.count);
}

/** O que dá para oferecer: os nomes que o app reconhece agora, menos o que a pessoa recusou. */
export function rereadings(
  names: UnknownName[],
  read: (name: string) => Reading | undefined,
  left: string[] = [],
): Rereading[] {
  const refused = new Set(left);
  return names.flatMap((unknown) => {
    const reading = read(unknown.written);
    if (!reading) return [];
    const id = rereadingId(unknown.key, reading.foodId);
    return refused.has(id) ? [] : [{ ...unknown, ...reading, id }];
  });
}

/** O que guardar quando a pessoa diz que um nome não é o alimento que o app reconheceu. */
export function refusalOf(name: string, index: FoodIndex): string | undefined {
  const reading = readName(name, index);
  return reading && rereadingId(nameKey(name), reading.foodId);
}

/** As refeições que mudam, já com os alimentos aceitos. */
export function rereadMeals(meals: Meal[], accepted: Rereading[], index: FoodIndex): Meal[] {
  const byKey = new Map(accepted.map((r) => [r.key, r]));
  return meals.flatMap((meal) => {
    let changed = false;
    const items = meal.items.map((item) => {
      const reading = isUnknown(item, index) ? byKey.get(nameKey(item.name)) : undefined;
      if (!reading) return item;
      changed = true;
      const quantity = item.quantity ?? reading.quantity;
      return {
        ...item,
        name: reading.name === reading.written ? item.name : reading.name,
        foodId: reading.foodId,
        ...(quantity ? { quantity } : {}),
      };
    });
    return changed ? [{ ...meal, items }] : [];
  });
}
