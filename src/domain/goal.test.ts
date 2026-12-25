import { describe, expect, it } from 'vitest';
import { loadLanguage, messagesFor } from '../i18n/messages';
import { addDays } from './dates';
import { FoodIndex } from './foodIndex';
import {
  GOALS,
  goalBaseline,
  goalWeek,
  isAvoidGoal,
  parseGoal,
  previousGoalWeek,
  suggestGoal,
} from './goal';
import { LANGUAGES } from './language';
import { parseFoodText } from './parser';
import type { GoalKey, Meal, MealType, WeeklyGoal } from './types';

const TODAY = '2026-12-24';
const index = new FoodIndex();
let nextId = 0;

/** Refeição de `daysAgo` dias atrás: meal(1, 'Arroz, Feijão=2 conchas'). */
function meal(daysAgo: number, foods: string, type: MealType = 'almoco'): Meal {
  const id = `m${nextId++}`;
  const items = foods.split(', ').map((food, i) => {
    const [name = '', quantity] = food.split('=');
    const found = index.lookup(name)?.food;
    if (!found) throw new Error(`Alimento desconhecido no teste: ${name}`);
    return { id: `${id}-${i}`, name, foodId: found.id, ...(quantity ? { quantity } : {}) };
  });
  return { id, date: addDays(TODAY, -daysAgo), type, items, createdAt: 0, updatedAt: 0 };
}

const goal = (key: GoalKey, days = 5, startedDaysAgo = 3, servings?: number): WeeklyGoal => ({
  key,
  days,
  since: addDays(TODAY, -startedDaysAgo),
  ...(servings ? { servings } : {}),
});
const statuses = (g: WeeklyGoal, meals: Meal[]) =>
  goalWeek(g, meals, index, TODAY).days.map((d) => d.status);

describe('andamento da meta', () => {
  it('incluir: o dia vale assim que o alimento aparece, e hoje fica em aberto até lá', () => {
    const past = [meal(3, 'Arroz, Feijão'), meal(2, 'Arroz'), meal(1, 'Lentilha')];
    expect(statuses(goal('feijao'), past)).toEqual([
      ...['feito', 'nao', 'feito', 'aberto'],
      ...['futuro', 'futuro', 'futuro'],
    ]);
    expect(statuses(goal('feijao'), [...past, meal(0, 'Feijão')])[3]).toBe('feito');
  });

  it('evitar: o dia só vale depois que acaba e se houve registro', () => {
    const meals = [meal(3, 'Arroz'), meal(2, 'Brigadeiro'), meal(0, 'Arroz')];
    // Sem registro (1 dia atrás), não dá para saber: não conta.
    expect(statuses(goal('doces'), meals).slice(0, 4)).toEqual(['feito', 'nao', 'nao', 'aberto']);
    expect(statuses(goal('doces'), [...meals, meal(0, 'Brigadeiro')])[3]).toBe('nao');
  });

  it('adoçar o café não é comer um doce, escrito de um jeito ou de outro', () => {
    const meals = [meal(2, 'Café com leite, Açúcar'), meal(1, 'Café com açúcar, Mel')];
    expect(statuses(goal('doces', 5, 2), meals).slice(0, 2)).toEqual(['feito', 'feito']);
  });

  it('frutas e verduras: soma as porções do dia, com o mesmo arredondamento da tela', () => {
    const meals = [meal(1, 'Banana, Maçã', 'cafe_manha'), meal(1, 'Laranja, Mamão', 'ceia')];
    const week = goalWeek(goal('frutas_verduras', 5, 1, 4), meals, index, TODAY);
    expect(week.days[0]).toMatchObject({ status: 'feito', servings: 4 });
    expect(statuses(goal('frutas_verduras', 5, 1, 5), meals)[0]).toBe('nao');
  });

  it('só creatina não é café da manhã', () => {
    const g = goal('cafe_manha', 5, 2);
    const meals = [meal(2, 'Creatina', 'cafe_manha'), meal(1, 'Pão francês', 'cafe_manha')];
    expect(statuses(g, meals).slice(0, 2)).toEqual(['nao', 'feito']);
  });

  it('avisa quando cumpriu e quando não dá mais', () => {
    const meals = [6, 5, 4].map((day) => meal(day, 'Feijão'));
    // Último dia da semana: 3 feitos e hoje em aberto.
    const week = (days: number) => goalWeek(goal('feijao', days, 6), meals, index, TODAY);
    expect(week(3)).toMatchObject({ done: 3, reached: true, possible: true });
    expect(week(4)).toMatchObject({ reached: false, possible: true });
    expect(week(5)).toMatchObject({ reached: false, possible: false });
  });

  it('recomeça a cada 7 dias e lembra a semana anterior', () => {
    const g = goal('feijao', 2, 8);
    const meals = [meal(8, 'Feijão'), meal(5, 'Feijão'), meal(1, 'Feijão')];
    expect(goalWeek(g, meals, index, TODAY)).toMatchObject({
      start: '2026-12-23',
      end: '2026-12-29',
      done: 1,
    });
    expect(previousGoalWeek(g, meals, index, TODAY)).toMatchObject({ done: 2, reached: true });
    expect(previousGoalWeek(goal('feijao', 2, 6), meals, index, TODAY)).toBeNull();
    expect(previousGoalWeek(g, [meal(1, 'Feijão')], index, TODAY)).toBeNull();
  });
});

describe('sugestão de meta', () => {
  it('parte do que a pessoa já faz nos últimos 7 dias', () => {
    const meals = [1, 2, 3, 4, 5, 6, 7].map((day) => meal(day, day <= 4 ? 'Feijão' : 'Arroz'));
    expect(goalBaseline({ key: 'feijao' }, meals, index, TODAY)).toMatchObject({
      registered: 7,
      done: 4,
    });
    expect(suggestGoal('feijao', meals, index, TODAY)).toEqual({
      key: 'feijao',
      days: 5,
      since: TODAY,
    });
    // Nunca sugere menos de 3 nem mais de 7 dias.
    expect(suggestGoal('doces', meals, index, TODAY).days).toBe(7);
    expect(suggestGoal('cafe_manha', meals, index, TODAY).days).toBe(3);
  });

  it('sugere uma porção a mais que a média, entre 3 e 5', () => {
    const fruits = (list: string) => [1, 2, 3].map((day) => meal(day, list, 'cafe_manha'));
    const servings = (meals: Meal[]) =>
      suggestGoal('frutas_verduras', meals, index, TODAY).servings;
    expect(servings(fruits('Arroz'))).toBe(3);
    expect(servings(fruits('Banana, Maçã, Laranja'))).toBe(4);
    expect(servings(fruits('Banana, Maçã, Laranja, Mamão, Pera, Uva'))).toBe(5);
  });

  it('funciona sem nenhum registro', () => {
    expect(goalBaseline({ key: 'doces' }, [meal(0, 'Arroz')], index, TODAY)).toBeNull();
    expect(suggestGoal('doces', [], index, TODAY).days).toBe(5);
    expect(suggestGoal('frutas_verduras', [], index, TODAY).servings).toBe(4);
  });
});

it('lê a meta de um backup e recusa as inválidas', () => {
  const sweets = goal('doces');
  const fruits = goal('frutas_verduras', 5, 0, 4);
  expect(parseGoal({ ...sweets, servings: 4, outro: '<b>' })).toEqual(sweets);
  expect(parseGoal(fruits)).toEqual(fruits);
  const invalid = [
    null,
    'doces',
    { ...sweets, key: 'jejum' },
    { ...sweets, days: 8 },
    { ...sweets, days: '5' },
    { ...sweets, since: '2026-02-31' },
    { ...fruits, servings: 40 },
    { ...fruits, servings: undefined },
  ];
  for (const value of invalid) expect(parseGoal(value)).toBeUndefined();
});

describe.each(LANGUAGES)('exemplos das metas de evitar (%s)', (language) => {
  it('cada alimento citado tira mesmo o dia da meta', async () => {
    await loadLanguage(language);
    const { goal: texts } = messagesFor(language);
    const foods = new FoodIndex([], language);
    for (const { key } of GOALS) {
      if (!isAvoidGoal(key)) continue;
      const items = parseFoodText(texts.examples[key], foods);
      expect(items.length).toBeGreaterThanOrEqual(3);
      for (const { name, foodId } of items) {
        const id = `${key}-${name}`;
        const day: Meal = {
          ...meal(1, 'Arroz'),
          items: [{ id, name, foodId }],
        };
        const week = goalWeek(goal(key, 5, 1), [day], foods, TODAY);
        expect([name, week.days[0]?.status]).toEqual([name, 'nao']);
      }
    }
  });
});
