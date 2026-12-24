import { describe, expect, it } from 'vitest';
import { BUILTIN_FOODS } from './foods';
import { FoodIndex } from './foodIndex';
import { isScored } from './groups';
import type { Language } from './language';
import { parseFoodText } from './parser';

describe('base de alimentos', () => {
  it('não tem ids repetidos', () => {
    const ids = BUILTIN_FOODS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('tem uma base com boa cobertura', () => {
    expect(BUILTIN_FOODS.length).toBeGreaterThan(200);
  });
});

describe('nomes da base', () => {
  // Um nome que começa com número é lido como quantidade ("7 up").
  const STARTS_WITH_NUMBER = ['7up'];

  it.each<Language>(['pt', 'en', 'es', 'de', 'fr', 'it'])(
    'todo nome em %s é lido como o próprio alimento',
    (language) => {
      const index = new FoodIndex([], language);
      const wrong = index.foods.flatMap((food) =>
        [food.name, ...(food.aliases ?? [])]
          .filter((name) => !STARTS_WITH_NUMBER.includes(name.toLowerCase()))
          .filter((name) => {
            const items = parseFoodText(name, index);
            return items.length !== 1 || items[0]!.foodId !== food.id;
          })
          .map((name) => `${name} (${food.id})`),
      );
      expect(wrong).toEqual([]);
    },
  );
});

describe('suplementos e alimentos novos', () => {
  const scored = BUILTIN_FOODS.filter(isScored);

  it('só os suplementos ficam sem nota', () => {
    const unscored = BUILTIN_FOODS.filter((f) => !isScored(f));
    expect(unscored.map((f) => f.id)).toEqual(
      expect.arrayContaining(['creatina', 'colageno', 'pre_treino', 'hipercalorico', 'omega_3']),
    );
    expect(unscored.every((f) => f.grade === undefined && f.nova === undefined)).toBe(true);
    expect(scored.every((f) => f.grade && f.nova)).toBe(true);
    // Whey é proteína do leite: continua com nota.
    expect(scored.map((f) => f.id)).toContain('whey');
  });

  it.each<[Language, Record<string, string>]>([
    [
      'pt',
      {
        creatina: 'creatina',
        alfajor: 'alfajor',
        fricassê: 'estrogonofe',
        barreado: 'carne',
        empanada: 'empada',
        adoçante: 'adocante',
        'bubble tea': 'bubble_tea',
        'cerveja sem álcool': 'cerveja_zero',
        'hambúrguer vegano': 'carne_vegetal',
      },
    ],
    ['en', { creatine: 'creatina', 'bubble tea': 'bubble_tea', 'fish oil': 'omega_3' }],
    ['es', { creatina: 'creatina', alfajor: 'alfajor', 'cerveza sin alcohol': 'cerveja_zero' }],
    ['de', { Kreatin: 'creatina', Süßstoff: 'adocante', 'Alkoholfreies Bier': 'cerveja_zero' }],
    ['fr', { créatine: 'creatina', édulcorant: 'adocante', 'bière sans alcool': 'cerveja_zero' }],
    ['it', { creatina: 'creatina', dolcificante: 'adocante', 'birra analcolica': 'cerveja_zero' }],
  ])('reconhece os nomes novos em %s', (language, expected) => {
    const index = new FoodIndex([], language);
    const found = Object.keys(expected).map((name) => [name, index.lookup(name)?.food.id]);
    expect(Object.fromEntries(found)).toEqual(expected);
  });

  it('bebidas sem álcool não contam como álcool', () => {
    const index = new FoodIndex();
    for (const name of ['cerveja sem álcool', 'vinho sem álcool', 'drink sem álcool']) {
      expect(index.lookup(name)?.food.group).toBe('bebidas_adocadas');
    }
  });
});

describe('FoodIndex.search', () => {
  const index = new FoodIndex();

  it('encontra por prefixo, sem acento', () => {
    const results = index.search('feij').map((r) => r.food.id);
    expect(results[0]).toBe('feijao');
  });

  it('mostra o apelido que casou', () => {
    const [first] = index.search('coca');
    expect(first?.food.id).toBe('refrigerante');
    expect(first?.text).toBe('Coca');
  });

  it('prioriza alimentos usados com frequência', () => {
    const usage = new Map([['pao_integral', 10]]);
    expect(index.search('pao', { usage })[0]?.food.id).toBe('pao_integral');
    expect(index.search('pao')[0]?.food.id).toBe('pao_frances');
  });

  it('dá prioridade aos alimentos personalizados', () => {
    const custom = new FoodIndex([
      { id: 'custom_1', name: 'Pão', group: 'cereais', grade: 'A', nova: 1, aliases: [] },
    ]);
    expect(custom.lookup('pao')?.food.id).toBe('custom_1');
  });
});
