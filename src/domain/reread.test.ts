import { describe, expect, it } from 'vitest';
import { FoodIndex, getDefaultFoodIndex } from './foodIndex';
import { readName, refusalOf, rereadMeals, rereadings, unknownNames } from './reread';
import type { CustomFood, Meal, MealItem } from './types';

const index = getDefaultFoodIndex('pt');

let next = 0;
const meal = (date: string, items: Omit<MealItem, 'id'>[]): Meal => ({
  id: `m${++next}`,
  date,
  type: 'almoco',
  items: items.map((item, i) => ({ id: `${next}-${i}`, ...item })),
  createdAt: 1,
  updatedAt: 1,
});
const offer = (meals: Meal[], foods = index, left?: string[]) =>
  rereadings(unknownNames(meals, foods), (name) => readName(name, foods), left);

describe('ler de novo um nome salvo', () => {
  it('reconhece o nome exato e mantém como a pessoa escreveu', () => {
    expect(readName('TAPIOCA', index)).toEqual({ name: 'TAPIOCA', foodId: 'tapioca' });
    expect(readName('Arroz soltinho', index)).toEqual({ name: 'Arroz soltinho', foodId: 'arroz' });
  });

  it('corrige a escrita e separa a quantidade que ficou no nome', () => {
    expect(readName('Macarao', index)).toEqual({ name: 'Macarrão', foodId: 'macarrao' });
    expect(readName('2 fatias de abacaxi', index)).toEqual({
      name: 'Abacaxi',
      foodId: 'abacaxi',
      quantity: '2 fatias',
    });
  });

  it('não arrisca: vários alimentos, nada conhecido ou algo que não foi comido', () => {
    expect(readName('Arroz e feijão', index)).toBeUndefined();
    expect(readName('Quitute da vovó', index)).toBeUndefined();
    expect(readName('Não comi arroz', index)).toBeUndefined();
    expect(readName('', index)).toBeUndefined();
  });
});

describe('o que oferecer', () => {
  it('junta os nomes iguais, do mais repetido ao menos, e ignora o que já tem classificação', () => {
    const meals = [
      meal('2026-10-01', [{ name: 'tapioca' }, { name: 'Macarao' }]),
      meal('2026-10-02', [{ name: 'Tapioca' }, { name: 'Arroz', foodId: 'arroz' }]),
      meal('2026-10-03', [{ name: 'Quitute da vovó' }]),
    ];
    expect(offer(meals)).toEqual([
      {
        id: 'tapioca|tapioca',
        key: 'tapioca',
        written: 'Tapioca',
        name: 'Tapioca',
        foodId: 'tapioca',
        count: 2,
      },
      {
        id: 'macarao|macarrao',
        key: 'macarao',
        written: 'Macarao',
        name: 'Macarrão',
        foodId: 'macarrao',
        count: 1,
      },
    ]);
  });

  it('inclui o alimento personalizado que a pessoa excluiu, se a base tiver o nome', () => {
    const [found] = offer([meal('2026-10-01', [{ name: 'Tapioca', foodId: 'custom_1' }])]);
    expect(found).toMatchObject({ foodId: 'tapioca' });
  });

  it('não insiste no que a pessoa recusou, a não ser que o alimento passe a ser outro', () => {
    const meals = [meal('2026-10-01', [{ name: 'Macarao' }])];
    const refusal = refusalOf('Macarao', index)!;
    expect(refusal).toBe('macarao|macarrao');
    expect(offer(meals, index, [refusal])).toEqual([]);

    // Depois, a própria pessoa classificou "Macarao".
    const food: CustomFood = {
      id: 'custom_1',
      name: 'Macarao',
      group: 'pratos',
      grade: 'C',
      nova: 3,
      custom: true,
      createdAt: 1,
    };
    expect(offer(meals, new FoodIndex([food], 'pt'), [refusal])).toMatchObject([
      { foodId: 'custom_1', name: 'Macarao' },
    ]);
  });
});

describe('atualizar as refeições', () => {
  it('muda só os itens aceitos e devolve só as refeições que mudaram', () => {
    const meals = [
      meal('2026-10-01', [
        { name: 'tapioca', quantity: '1 grande' },
        { name: 'Macarao' },
        { name: 'Arroz', foodId: 'arroz' },
      ]),
      meal('2026-10-02', [{ name: 'Macarao' }]),
      meal('2026-10-03', [{ name: 'Tapioca' }]),
    ];
    const accepted = offer(meals).filter((r) => r.foodId === 'tapioca');
    const changed = rereadMeals(meals, accepted, index);
    expect(changed.map((m) => m.date)).toEqual(['2026-10-01', '2026-10-03']);
    expect(changed[0]!.items).toEqual([
      { ...meals[0]!.items[0]!, name: 'tapioca', quantity: '1 grande', foodId: 'tapioca' },
      meals[0]!.items[1],
      meals[0]!.items[2],
    ]);
    // Os registros originais não são alterados: servem para desfazer.
    expect(meals[0]!.items[0]!.foodId).toBeUndefined();
  });

  it('usa o nome corrigido e a quantidade do nome, sem trocar a que já existia', () => {
    const meals = [
      meal('2026-10-01', [{ name: '2 fatias de abacaxi' }, { name: 'Macarao' }]),
      meal('2026-10-02', [{ name: '2 fatias de abacaxi', quantity: '100 g' }]),
    ];
    const items = rereadMeals(meals, offer(meals), index).flatMap((m) => m.items);
    expect(items.map(({ name, quantity }) => [name, quantity])).toEqual([
      ['Abacaxi', '2 fatias'],
      ['Macarrão', undefined],
      ['Abacaxi', '100 g'],
    ]);
  });
});
