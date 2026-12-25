import { describe, expect, it } from 'vitest';
import { FoodIndex, getDefaultFoodIndex } from './foodIndex';
import { LANGUAGE_RULES } from './lang';
import type { Language } from './language';
import { parseFoodText } from './parser';
import {
  GRAMS_BY_FOOD,
  MAX_FV_SERVINGS,
  MAX_SERVINGS,
  MIN_SERVINGS,
  MIX_IDS,
  SEASONING_IDS,
  UNITS_PER_SERVING,
  findUnit,
  fruitAndVegetableServings,
  mealServings,
  quantityServings,
} from './servings';
import type { ScoredFood } from './types';

const index = getDefaultFoodIndex();

const servings = (foodId: string, quantity?: string) =>
  quantityServings(index.get(foodId) as ScoredFood, quantity);

/** Itens de uma refeição escrita em texto livre. */
const meal = (text: string, foods: FoodIndex = index) =>
  parseFoodText(text, foods).map((i) => ({ food: foods.get(i.foodId), quantity: i.quantity }));

const fv = (text: string) => fruitAndVegetableServings(meal(text));

describe('tabelas de porções', () => {
  it('só citam alimentos que existem na base', () => {
    const ids = [
      ...SEASONING_IDS,
      ...MIX_IDS,
      ...Object.keys(UNITS_PER_SERVING),
      ...Object.keys(GRAMS_BY_FOOD),
    ];
    expect(ids.filter((id) => !index.get(id))).toEqual([]);
  });

  it.each(Object.keys(LANGUAGE_RULES) as Language[])(
    'conhecem todas as unidades de medida do idioma %s',
    (language) => {
      expect(LANGUAGE_RULES[language].units.filter((unit) => !findUnit(unit))).toEqual([]);
    },
  );
});

describe('quantityServings', () => {
  it('uma fração de uma fruta grande vale mais de uma porção', () => {
    expect(servings('melao', '1/4')).toBe(1.5);
    expect(servings('melancia', 'metade')).toBe(MAX_FV_SERVINGS);
    expect(servings('frango', 'meio')).toBe(3);
    // "1 melancia" costuma ser uma porção, e não a fruta inteira.
    expect(servings('melancia', '1')).toBe(1);
    expect(servings('banana', 'meia')).toBe(0.5);
  });

  it('entende medidas caseiras conforme o alimento', () => {
    expect(servings('pizza', '2 fatias')).toBe(1);
    expect(servings('pizza', '6 pedaços')).toBe(3);
    expect(servings('pao_integral', '2 fatias')).toBe(1);
    expect(servings('refrigerante', '2 latas')).toBe(2);
    expect(servings('arroz', '8 colheres de sopa')).toBe(2);
    expect(servings('acucar', '2 colheres de sopa')).toBe(2);
    expect(servings('acucar', '3 colheres de chá')).toBe(1);
    expect(servings('refrigerante', '1 garrafa')).toBe(2);
  });

  it('entende contagens, frações e números por extenso', () => {
    expect(servings('ovo', '3')).toBe(3);
    expect(servings('ovo', '3 unidades')).toBe(3);
    expect(servings('uva', '10')).toBe(1);
    expect(servings('abacate', 'meio')).toBe(1);
    expect(servings('abacate', 'metade')).toBe(1);
    expect(servings('pizza', '1')).toBe(2);
    expect(servings('arroz', '1,5 prato')).toBe(1.5);
    expect(servings('arroz', '1 1/2 prato')).toBe(1.5);
    expect(servings('arroz', '1½ prato')).toBe(1.5);
    expect(servings('arroz', '3/2 prato')).toBe(1.5);
    expect(servings('arroz', 'dois pratos')).toBe(2);
    expect(servings('ovo', 'meia dúzia')).toBe(MAX_SERVINGS);
    expect(servings('pao_de_queijo', 'meia dúzia')).toBe(3);
  });

  it('entende peso e volume', () => {
    expect(servings('brocolis', '120g')).toBe(1.5);
    expect(servings('arroz', '200 g')).toBe(2);
    expect(servings('refrigerante', '600 ml')).toBe(2);
    expect(servings('refrigerante', '1 litro')).toBeCloseTo(3.33, 2);
    expect(servings('queijo', '60 g')).toBe(2);
  });

  it('respeita o piso e o teto', () => {
    expect(servings('pizza', '30 fatias')).toBe(MAX_SERVINGS);
    expect(servings('refrigerante', '6 latas')).toBe(MAX_SERVINGS);
    expect(servings('banana', '6')).toBe(MAX_FV_SERVINGS);
    expect(servings('chocolate', '1 g')).toBe(MIN_SERVINGS);
    expect(servings('arroz', 'um pouquinho')).toBe(MIN_SERVINGS);
  });

  it('ignora o que não diz quanto foi', () => {
    for (const text of ['', 'grande', 'bem passado', '0', 'à vontade']) {
      expect(servings('arroz', text)).toBeUndefined();
    }
    expect(servings('arroz')).toBeUndefined();
  });

  it('vale igual nos seis idiomas', () => {
    const pizza: [Language, string][] = [
      ['pt', '6 fatias de pizza'],
      ['en', '6 slices of pizza'],
      ['es', '6 trozos de pizza'],
      ['de', '6 Stück Pizza'],
      ['fr', '6 parts de pizza'],
      ['it', '6 fette di pizza'],
    ];
    for (const [language, text] of pizza) {
      expect([language, mealServings(meal(text, getDefaultFoodIndex(language)))]).toEqual([
        language,
        [3],
      ]);
    }
  });

  it('não depende do idioma em que o app está agora', () => {
    // Registrado em alemão ou francês, lido com o app em português.
    expect(servings('refrigerante', '2 Dosen')).toBe(2);
    expect(servings('arroz', 'zwei Teller')).toBe(2);
    expect(servings('acucar', '3 cuillères à café')).toBe(1);
    expect(servings('salada', "l'assiette")).toBe(servings('salada', '1 prato'));
  });
});

describe('mealServings', () => {
  it('"salada" e a lista dos ingredientes valem quase o mesmo', () => {
    expect(fv('salada')).toBe(1.25);
    expect(fv('alface e tomate')).toBe(1.25);
    expect(fv('alface, tomate, cebola, cenoura, pepino')).toBe(1.75);
    expect(fv('alface, tomate, cenoura, pepino, beterraba, rúcula, repolho, couve')).toBeCloseTo(2);
    expect(fv('salada, alface, tomate, cenoura, pepino, beterraba, rúcula')).toBeCloseTo(2);
  });

  it('a ordem dos itens não muda o resultado', () => {
    expect(fv('salada, brócolis')).toBe(fv('brócolis, salada'));
  });

  it('quem diz a quantidade não fica no limite do prato', () => {
    expect(fv('200 g de brócolis, 1 prato de salada')).toBe(3.25);
  });

  it('cada fruta é uma porção', () => {
    expect(fv('banana, maçã, mamão')).toBe(3);
  });

  it('temperos não são porção e pesam pouco', () => {
    expect(fv('frango, alho, cebola, salsinha, limão')).toBe(0);
    expect(mealServings(meal('2 dentes de alho'))).toContain(MIN_SERVINGS);
  });

  it('água, café e chá não pesam mais com a quantidade', () => {
    expect(mealServings(meal('8 copos de água'))).toEqual([1]);
  });

  it('itens não reconhecidos valem 0', () => {
    expect(mealServings(meal('xpto, arroz'))).toEqual([0, 1]);
  });
});
