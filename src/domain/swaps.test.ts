import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { FoodIndex } from './foodIndex';
import { periodEndingOn } from './periods';
import { buildReport } from './report';
import { GROUP_SWAPS, SWAPS, findSwaps, swapOfTheDay } from './swaps';
import type { Food, Meal, MealType } from './types';

const END = '2026-12-23';
const period = periodEndingOn(END);
const index = new FoodIndex();
let nextId = 0;

/** Refeição de `daysAgo` dias antes do fim do período, com ids de alimentos. */
function meal(daysAgo: number, type: MealType, foods: string): Meal {
  const id = `m${nextId++}`;
  const items = foods.split(' ').map((food, i) => {
    const [foodId = '', quantity] = food.split('=');
    return { id: `${id}-${i}`, name: foodId, foodId, ...(quantity ? { quantity } : {}) };
  });
  return { id, date: addDays(END, -daysAgo), type, items, createdAt: 0, updatedAt: 0 };
}
/** Uma semana igual todos os dias, menos o que o teste muda. */
const week = (lunch: (day: number) => string) =>
  [0, 1, 2, 3, 4, 5, 6].flatMap((day) => [
    meal(day, 'cafe_manha', 'cafe_com_leite pao_frances'),
    meal(day, 'almoco', lunch(day)),
    meal(day, 'jantar', 'sopa'),
  ]);
const plan = (meals: Meal[], foods = index) => findSwaps(meals, foods, period);

describe('tabela de trocas', () => {
  const entries = [
    ...Object.entries(SWAPS).map(([id, options]) => [index.get(id), options] as const),
    ...Object.entries(GROUP_SWAPS).map(
      ([group, options]) => [{ id: group, grade: 'D' } as Partial<Food>, options] as const,
    ),
  ];
  it('só leva a alimentos da base com nota melhor', () => {
    for (const [from, options] of entries) {
      expect(from).toBeDefined();
      for (const id of options) {
        const to = index.get(id);
        expect([from!.id, id, !!to?.grade && to.grade < from!.grade!]).toEqual([
          from!.id,
          id,
          true,
        ]);
      }
    }
  });
});

describe('trocas da semana', () => {
  it('sugere trocar o que se repetiu, com o ganho calculado pela própria nota', () => {
    const lunch = (drink: string) => (day: number) => `arroz feijao frango${day < 3 ? drink : ''}`;
    const meals = week(lunch(' refrigerante=2_latas'));
    const result = plan(meals)!;
    expect(result.swaps).toHaveLength(1);
    const [swap] = result.swaps;
    expect(swap).toMatchObject({ times: 3, from: { id: 'refrigerante' } });
    expect(swap!.options[0]!.id).toBe('agua');

    const total = (list: Meal[]) =>
      buildReport({ meals: list, index, period, profileName: '' }).score!.total;
    expect(result.score).toBe(total(meals));
    expect(result.scoreWithAll).toBe(total(week(lunch(' agua'))));
    expect(swap!.gain).toBe(result.scoreWithAll - result.score);
    expect(swap!.gain).toBeGreaterThan(0);
  });

  it('com o dia em andamento, parte da mesma nota do termômetro', () => {
    const all = week((day) => `arroz feijao frango${day < 3 ? ' refrigerante' : ''}`);
    const meals = all.filter((m) => m.date !== END || m.type === 'cafe_manha');
    const clock = { today: END, now: '08:30' };
    const live = findSwaps(meals, index, period, clock)!;
    expect(live.score).toBe(
      buildReport({ meals, index, period, profileName: '', clock }).score!.total,
    );
    expect(live.score).toBeGreaterThan(plan(meals)!.score);
  });

  it('não se incomoda com o que apareceu uma vez, nem com quem já come bem', () => {
    expect(plan(week((day) => (day ? 'arroz feijao salada' : 'pizza')))).toBeNull();
    expect(plan(week(() => 'arroz feijao salada frango'))).toBeNull();
    // Manteiga duas vezes: a troca renderia 1 ponto ou menos.
    expect(plan(week((day) => `arroz feijao salada${day < 2 ? ' manteiga' : ''}`))).toBeNull();
    expect(plan([])).toBeNull();
  });

  it('dá preferência ao que a pessoa já come', () => {
    const snack = (day: number) => `arroz feijao${day < 3 ? ' linguica' : ''}`;
    const options = (meals: Meal[]) => plan(meals)!.swaps[0]!.options.map((o) => o.id);
    expect(options(week(snack))).toEqual(['frango', 'carne', 'ovo']);
    // Quem come ovo e nunca registrou frango vê o ovo primeiro, mesmo de semanas atrás.
    expect(options([...week(snack), meal(30, 'almoco', 'ovo')])).toEqual([
      'ovo',
      'frango',
      'carne',
    ]);
  });

  it('mostra no máximo três, das que mais ajudam para as que menos ajudam', () => {
    const { swaps, score, scoreWithAll } = plan(
      week(() => 'miojo refrigerante salsicha biscoito_recheado maionese pao_forma'),
    )!;
    expect(swaps).toHaveLength(3);
    expect(swaps.map((s) => s.gain)).toEqual(swaps.map((s) => s.gain).sort((a, b) => b - a));
    expect(scoreWithAll).toBeGreaterThan(score + swaps[0]!.gain);
  });

  it('vale para um doce que a pessoa classificou, mas não para açúcar e mel', () => {
    const custom: Food = { id: 'c1', name: 'Quitute', group: 'doces', grade: 'E', nova: 4 };
    const result = plan(
      week(() => 'arroz c1 acucar mel'),
      new FoodIndex([custom]),
    )!;
    expect(result.swaps.map((s) => [s.from.id, s.options[0]!.id])).toEqual([['c1', 'fruta']]);
  });
});

it('a troca do dia aparece dia sim, dia não, e passa por todas', () => {
  const swaps = plan(week(() => 'miojo refrigerante salsicha biscoito_recheado'))!;
  const shown = [1, 2, 3, 4, 5, 6].map((d) => swapOfTheDay(swaps, `2026-01-0${d}`));
  expect(shown).toEqual([
    ...[undefined, swaps.swaps[0], undefined, swaps.swaps[1]],
    ...[undefined, swaps.swaps[2]],
  ]);
  expect(swapOfTheDay(null, '2026-01-02')).toBeUndefined();
});
