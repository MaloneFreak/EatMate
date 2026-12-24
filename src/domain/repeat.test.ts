import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { FoodIndex } from './foodIndex';
import { describeItems, repeatForNow, repeatItems, repeatOptions, repeatTime } from './repeat';
import type { Meal, MealItem, MealType } from './types';

const TODAY = '2026-12-24';
let nextId = 0;

/** Refeição de `daysAgo` dias atrás: meal(1, 'cafe_manha', 'Café, Pão francês=2 fatias'). */
function meal(daysAgo: number, type: MealType, foods: string, time?: string): Meal {
  const id = `m${nextId++}`;
  const items = foods
    ? foods.split(', ').map((food, i): MealItem => {
        const [name = '', quantity] = food.split('=');
        return { id: `${id}-${i}`, name, ...(quantity ? { quantity } : {}) };
      })
    : [];
  return { id, date: addDays(TODAY, -daysAgo), type, time, items, createdAt: 0, updatedAt: 0 };
}
const foods = (meals: Meal[]) => meals.map(describeItems);

describe('refeições para repetir', () => {
  it('junta as iguais e mostra a última vez, com as quantidades', () => {
    const options = repeatOptions(
      [
        meal(3, 'cafe_manha', 'Pão francês, Café'),
        meal(1, 'cafe_manha', 'Café, Pão francês=2 fatias'),
        meal(1, 'almoco', 'Arroz'),
      ],
      'cafe_manha',
      TODAY,
    );
    expect(options).toHaveLength(1);
    expect(foods(options)).toEqual(['Café, Pão francês (2 fatias)']);
  });

  it('o de costume vem antes do que aconteceu uma vez', () => {
    const usual = [2, 3, 4, 5].map((day) => meal(day, 'cafe_manha', 'Café, Pão'));
    const options = repeatOptions(
      [...usual, meal(1, 'cafe_manha', 'Panqueca')],
      'cafe_manha',
      TODAY,
    );
    expect(foods(options)).toEqual(['Café, Pão', 'Panqueca']);
  });

  it('um hábito antigo perde para o que é recente', () => {
    const old = [90, 91, 92, 93, 94, 95].map((day) => meal(day, 'cafe_manha', 'Vitamina'));
    const options = repeatOptions([...old, meal(1, 'cafe_manha', 'Café')], 'cafe_manha', TODAY);
    expect(foods(options)).toEqual(['Café', 'Vitamina']);
  });

  it('não oferece as do próprio dia nem as vazias, e respeita o limite', () => {
    const meals = [
      meal(0, 'jantar', 'Sopa'),
      meal(1, 'jantar', ''),
      ...['Pizza', 'Omelete', 'Arroz', 'Peixe'].map((food, i) => meal(i + 2, 'jantar', food)),
    ];
    expect(foods(repeatOptions(meals, 'jantar', TODAY))).toEqual(['Pizza', 'Omelete', 'Arroz']);
  });
});

describe('sugestão da tela inicial', () => {
  const breakfast = meal(1, 'cafe_manha', 'Café', '07:30');
  const lunch = meal(1, 'almoco', 'Arroz', '12:30');
  const dinner = meal(1, 'jantar', 'Sopa', '20:00');
  const meals = [breakfast, lunch, dinner];

  it('segue o horário', () => {
    expect(repeatForNow(meals, TODAY, '08:00')).toBe(breakfast);
    expect(repeatForNow(meals, TODAY, '12:10')).toBe(lunch);
    expect(repeatForNow(meals, TODAY, '19:30')).toBe(dinner);
  });

  it('volta para a refeição anterior que ficou sem registro', () => {
    // 10h é hora do lanche da manhã, que esta pessoa não faz.
    expect(repeatForNow(meals, TODAY, '10:00')).toBe(breakfast);
    expect(repeatForNow([...meals, meal(0, 'almoco', 'Feijão')], TODAY, '13:00')).toBe(breakfast);
  });

  it('some quando não há o que repetir', () => {
    expect(repeatForNow([], TODAY, '08:00')).toBeUndefined();
    expect(repeatForNow([...meals, meal(0, 'cafe_manha', 'Pão')], TODAY, '08:00')).toBeUndefined();
    expect(repeatForNow([meal(40, 'cafe_manha', 'Café')], TODAY, '08:00')).toBeUndefined();
  });

  it('de madrugada só oferece a ceia', () => {
    expect(repeatForNow(meals, TODAY, '01:00')).toBeUndefined();
    const supper = meal(1, 'ceia', 'Chá');
    expect(repeatForNow([...meals, supper], TODAY, '01:00')).toBe(supper);
  });
});

describe('o que é copiado', () => {
  it('nome, quantidade e alimento, sem o identificador antigo', () => {
    const index = new FoodIndex();
    const original = meal(1, 'almoco', 'Arroz=2 colheres, Macarrão, Quitute da vovó');
    original.items[0]!.foodId = 'arroz';
    expect(repeatItems(original, index)).toEqual([
      { name: 'Arroz', quantity: '2 colheres', foodId: 'arroz' },
      // Antes sem classificação; agora o app conhece.
      { name: 'Macarrão', quantity: undefined, foodId: 'macarrao' },
      { name: 'Quitute da vovó', quantity: undefined, foodId: undefined },
    ]);
  });

  it('usa o horário de agora ou, se a refeição já passou, o de costume', () => {
    const breakfast = meal(1, 'cafe_manha', 'Café', '07:30');
    expect(repeatTime(breakfast, '08:10')).toBe('08:10');
    expect(repeatTime(breakfast, '13:00')).toBe('07:30');
    // Nunca um horário que ainda não chegou.
    expect(repeatTime(meal(1, 'jantar', 'Sopa', '20:00'), '18:00')).toBe('18:00');
    expect(repeatTime(meal(1, 'jantar', 'Sopa'), '22:00')).toBe('22:00');
  });
});
