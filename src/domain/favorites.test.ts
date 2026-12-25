import { describe, expect, it } from 'vitest';
import { favoriteOptions, withFavorite } from './favorites';
import { FoodIndex, getDefaultFoodIndex } from './foodIndex';
import type { CustomFood, Favorite, Meal, MealType } from './types';

const index = getDefaultFoodIndex();

let nextId = 0;
/** "Arroz: 4 colheres, Feijão" */
const meal = (date: string, type: MealType, text: string): Meal => ({
  id: `m${nextId++}`,
  date,
  type,
  items: text.split(', ').map((item) => {
    const [name, quantity] = item.split(': ');
    return { id: `i${nextId++}`, name: name!, ...(quantity ? { quantity } : {}) };
  }),
  createdAt: 0,
  updatedAt: 0,
});

const names = (favorites: Favorite[]) => favorites.map((f) => f.name);

describe('withFavorite', () => {
  it('inclui no fim e não repete', () => {
    const list = withFavorite([{ name: 'Arroz' }], { name: 'Café', foodId: 'cafe' }, true);
    expect(list).toEqual([{ name: 'Arroz' }, { name: 'Café', foodId: 'cafe' }]);
    expect(withFavorite(list, { name: 'cafe' }, true)).toBe(list);
  });

  it('guarda só o nome e o alimento', () => {
    const item = { name: 'Pão', foodId: 'pao_frances', quantity: '2', key: 'x' };
    expect(withFavorite([], item, true)).toEqual([{ name: 'Pão', foodId: 'pao_frances' }]);
  });

  it('tira pelo nome, sem mexer em outro sabor do mesmo alimento', () => {
    const list = [
      { name: 'Bolo de cenoura', foodId: 'bolo' },
      { name: 'Bolo de fubá', foodId: 'bolo' },
    ];
    expect(names(withFavorite(list, { name: 'bolo de cenoura' }, false))).toEqual(['Bolo de fubá']);
  });

  it('não confunde nomes sem letras latinas', () => {
    const list = withFavorite([{ name: '饺子' }], { name: '寿司' }, true);
    expect(names(list)).toEqual(['饺子', '寿司']);
  });
});

describe('favoriteOptions', () => {
  const favorites: Favorite[] = [
    { name: 'Arroz', foodId: 'arroz' },
    { name: 'Banana', foodId: 'banana' },
    { name: 'Café', foodId: 'cafe' },
  ];

  it('mostra primeiro o que a pessoa mais come naquela refeição', () => {
    const meals = [
      meal('2026-10-01', 'cafe_manha', 'Café'),
      meal('2026-10-01', 'almoco', 'Arroz, Banana'),
      meal('2026-10-02', 'cafe_manha', 'Café, Banana'),
      meal('2026-10-02', 'almoco', 'Arroz'),
    ];
    const order = (type: MealType) => names(favoriteOptions(favorites, meals, type, index));
    expect(order('cafe_manha')).toEqual(['Café', 'Banana', 'Arroz']);
    expect(order('almoco')).toEqual(['Arroz', 'Banana', 'Café']);
    // Sem histórico nessa refeição e com o mesmo total, vale a ordem em que foram marcados.
    expect(order('ceia')).toEqual(['Arroz', 'Banana', 'Café']);
  });

  it('traz a quantidade da última vez, em qualquer refeição', () => {
    const meals = [
      meal('2026-10-01', 'almoco', 'arroz: 4 colheres, Café: 1 xícara'),
      meal('2026-10-02', 'jantar', 'Arroz: 2 colheres, Café'),
    ];
    const quantities = favoriteOptions(favorites, meals, 'almoco', index).map((o) => o.quantity);
    // Da última vez, o café foi registrado sem quantidade.
    expect(quantities).toEqual(['2 colheres', undefined, undefined]);
  });

  it('procura de novo pelo nome quem não tem mais o alimento salvo', () => {
    const quitute: CustomFood = {
      id: 'custom_2',
      name: 'Quitute da vovó',
      group: 'frutas',
      grade: 'A',
      nova: 1,
      custom: true,
      createdAt: 0,
    };
    const list = [{ name: 'Quitute da vovó' }, { name: 'Xpto', foodId: 'custom_1' }];
    const ids = (foods: CustomFood[]) =>
      favoriteOptions(list, [], 'almoco', new FoodIndex(foods)).map((o) => o.foodId);
    expect(ids([])).toEqual([undefined, 'custom_1']);
    expect(ids([quitute])).toEqual(['custom_2', 'custom_1']);
  });
});
