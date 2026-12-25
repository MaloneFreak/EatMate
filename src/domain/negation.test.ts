import { describe, expect, it } from 'vitest';
import { FoodIndex } from './foodIndex';
import type { Language } from './language';
import { parseFoodText, readNegation } from './parser';

const indexes = new Map<Language, FoodIndex>();
const indexOf = (language: Language) => {
  if (!indexes.has(language)) indexes.set(language, new FoodIndex([], language));
  return indexes.get(language)!;
};
/** "Arroz + Pão (2 fatias)"; vazio quando nada foi comido. */
const read = (text: string, language: Language = 'pt') =>
  parseFoodText(text, indexOf(language))
    .map((i) => `${i.name}${i.foodId ? '' : ' (?)'}${i.quantity ? ` (${i.quantity})` : ''}`)
    .join(' + ');

describe('o que não foi comido', () => {
  it.each([
    ['não comi arroz, só salada', 'Salada'],
    ['não comi arroz nem feijão', ''],
    ['não comi arroz e feijão', ''],
    ['não comi arroz, feijão nem carne', ''],
    ['arroz e salada, não comi feijão', 'Arroz + Salada'],
    ['comi salada mas não comi o bife', 'Salada'],
    ['arroz, mas não feijão', 'Arroz'],
    ['arroz e não feijão e salada', 'Arroz + Salada'],
    ['nem arroz nem feijão', ''],
    ['nada de doce e uma fruta', 'Fruta (1)'],
    ['não jantei', ''],
    ['hoje não comi nada', ''],
    ['não estava com fome', ''],
    ['pulei a sobremesa e comi fruta', 'Fruta'],
    ['não quis arroz nem feijão, preferi salada', 'Salada'],
    ['n comi arroz', ''],
    ['não comi arros', ''],
  ])('“%s” → “%s”', (text, expected) => {
    expect(read(text)).toBe(expected);
  });

  it('a negação acaba quando o assunto muda', () => {
    expect(read('não comi arroz e comi salada')).toBe('Salada');
    expect(read('não comi pão e não bebi café, bebi água')).toBe('Água');
    expect(read('Não comi arroz. Salada e bife')).toBe('Salada + Bife');
    expect(read('não comi arroz e sim salada')).toBe('Salada');
    expect(read('salada (não comi o arroz) e suco')).toBe('Salada + Suco');
    expect(read('não tinha pão, então tapioca')).toBe('Tapioca');
    // Na dúvida, o alimento fica: tirar um item a mais é mais fácil do que notar a falta.
    expect(read('não comi arroz, feijão')).toBe('Feijão');
  });

  it('entende a negação depois do alimento', () => {
    expect(read('salada sim, arroz não')).toBe('Salada');
    expect(read('arroz e feijão não comi')).toBe('');
    expect(read('comi salada e arroz não')).toBe('Salada');
    expect(read('2 pães não comi')).toBe('');
    expect(read('feijão, não comi')).toBe('');
    expect(read('bolo de cenoura não')).toBe('');
    // Aqui o "não" é de outra coisa.
    expect(read('comi pão não almocei')).toBe('Pão');
    expect(read('banana, não comi no almoço')).toBe('Banana');
    expect(read('salada sem nada')).toBe('Salada');
  });

  it('em vez de, no lugar de, troquei', () => {
    expect(read('salada em vez de arroz')).toBe('Salada');
    expect(read('em vez de arroz e feijão, comi salada')).toBe('Salada');
    expect(read('em vez disso comi salada')).toBe('Salada');
    expect(read('salada no lugar do arroz')).toBe('Salada');
    expect(read('troquei o refrigerante por água')).toBe('Água');
    expect(read('arroz trocado por salada')).toBe('Salada');
    expect(read('pizza completa, exceto cebola')).toBe('Pizza completa');
  });

  it('nem todo “não” quer dizer que a pessoa não comeu', () => {
    expect(read('não comi muito arroz')).toBe('Arroz');
    expect(read('não comi o arroz todo')).toBe('Arroz');
    expect(read('não consegui terminar o macarrão')).toBe('Macarrão');
    expect(read('não gostei do bolo')).toBe('Bolo');
    expect(read('não resisti e comi 2 brigadeiros')).toBe('Brigadeiro (2)');
    expect(read('não comi só arroz')).toBe('Arroz');
    expect(read('nada além de arroz')).toBe('Arroz');
    expect(read('não comi nada, exceto arroz')).toBe('Arroz');
    expect(read('quase não comi arroz')).toBe('Arroz');
    expect(read('não deixei de comer bolo')).toBe('Bolo');
    expect(read('esqueci de anotar o café')).toBe('Café');
    // O "não" descreve o alimento, e não outro.
    expect(read('leite não integral')).toBe('Leite não integral');
    expect(read('café não muito doce')).toBe('Café');
    expect(read('não coloquei açúcar no café')).toBe('Café');
    expect(read('não comi a casca da maçã')).toBe('Maçã');
  });

  it('“sem” vale também para “sem queijo ou tomate” e “sem fome”', () => {
    expect(read('hambúrguer sem queijo ou tomate e suco')).toBe(
      'Hambúrguer sem queijo ou tomate + Suco',
    );
    expect(read('estou sem fome, comi maçã')).toBe('Maçã');
    expect(read('cerveja sem álcool')).toBe('Cerveja sem álcool');
    // O nome começa com uma palavra que sozinha não é comida.
    expect(read('salada sem prato feito')).toBe('Salada sem prato feito');
  });

  it.each([
    ['en', 'didn’t eat rice, just salad', 'Salad'],
    ['en', "had rice and didn't have beans", 'Rice'],
    ['en', 'no rice, beans or meat', ''],
    ['en', 'salad instead of rice', 'Salad'],
    ['en', 'swapped rice for salad', 'Salad'],
    ['en', "couldn't finish the rice", 'Rice'],
    ['en', 'nothing but rice', 'Rice'],
    ['en', 'didn’t eat whole grain bread', ''],
    ['en', 'I skipped lunch', ''],
    ['es', 'no comí arroz, solo ensalada', 'Ensalada'],
    ['es', 'arroz pero no frijoles', 'Arroz'],
    ['es', 'arroz no, ensalada sí', 'Ensalada'],
    ['es', 'cambié el arroz por ensalada', 'Ensalada'],
    ['es', 'nada más que arroz', 'Arroz'],
    ['es', 'filete sin queso, filet-o-fish', 'Filete sin queso + Filet-o-fish'],
    ['de', 'ich habe keinen Reis gegessen, nur Salat', 'Salat'],
    ['de', 'Reis und Bohnen habe ich nicht gegessen', ''],
    ['de', 'ich habe Salat gegessen und Reis nicht', 'Salat'],
    ['de', 'statt Reis habe ich Salat gegessen', 'Salat'],
    ['de', 'Reis durch Salat ersetzt', 'Salat'],
    ['de', 'noch ein Bier', 'Bier (1)'],
    ['fr', 'je n’ai pas mangé de riz, juste de la salade', 'Salade'],
    ['fr', 'du riz mais pas de haricots', 'Riz'],
    ['fr', 'du riz et du maïs', 'Riz + Maïs'],
    ['fr', 'le riz, je n’en ai pas mangé', ''],
    ['fr', 'riz sauté', 'Riz sauté'],
    ['fr', 'pas mal de riz', 'Riz'],
    ['it', 'non ho mangiato riso, solo insalata', 'Insalata'],
    ['it', 'né riso né fagioli', ''],
    ['it', 'insalata invece del riso', 'Insalata'],
    ['it', 'ho sostituito il caffè con latte con tè', 'Tè'],
    ['it', 'niente altro che riso', 'Riso'],
  ] as const)('%s: “%s” → “%s”', (language, text, expected) => {
    expect(read(text, language)).toBe(expected);
  });
});

describe('frases com qualquer alimento da base', () => {
  type Phrase = [make: (a: string, b: string) => string, eaten: 'a' | 'b' | ''];
  const PHRASES: Record<Language, Phrase[]> = {
    pt: [
      [(a, b) => `não comi ${a} nem ${b}`, ''],
      [(a, b) => `não comi ${a}, só ${b}`, 'b'],
      [(a, b) => `comi ${a} mas não comi ${b}`, 'a'],
      [(a, b) => `em vez de ${a} comi ${b}`, 'b'],
    ],
    en: [
      [(a) => `didn’t eat ${a}`, ''],
      [(a, b) => `${a} instead of ${b}`, 'a'],
    ],
    es: [
      [(a, b) => `no comí ${a} ni ${b}`, ''],
      [(a, b) => `${a} pero no ${b}`, 'a'],
    ],
    de: [
      [(a) => `ich habe kein ${a} gegessen`, ''],
      [(a, b) => `${a}, aber kein ${b}`, 'a'],
    ],
    fr: [
      [(a) => `je n’ai pas mangé de ${a}`, ''],
      [(a, b) => `${a} au lieu de ${b}`, 'a'],
    ],
    it: [
      [(a) => `non ho mangiato ${a}`, ''],
      [(a, b) => `niente ${a}, solo ${b}`, 'b'],
    ],
  };

  it.each(Object.keys(PHRASES) as Language[])('em %s', (language) => {
    const index = indexOf(language);
    const ids = (text: string) => parseFoodText(text, index).map((i) => i.foodId ?? '?');
    // Um nome por alimento, alternando entre o principal e os apelidos.
    const names = index.foods.map((food, i) => {
      const all = [food.name, ...(food.aliases ?? [])];
      return all[i % all.length]!;
    });
    const wrong = PHRASES[language].flatMap(([make, eaten]) =>
      names.flatMap((a, i) => {
        const b = names[(i * 7 + 3) % names.length]!;
        const expected = eaten ? ids(eaten === 'a' ? a : b) : [];
        return ids(make(a, b)).join() === expected.join() ? [] : [make(a, b)];
      }),
    );
    expect(wrong).toEqual([]);
  });
});

describe('readNegation', () => {
  it('diz se a pessoa ainda está escrevendo o que não comeu', () => {
    const open = (text: string, language: Language = 'pt') =>
      readNegation(text, indexOf(language)).open;
    expect(open('não comi arr')).toBe(true);
    expect(open('não comi arroz e fei')).toBe(true);
    expect(open('não comi arroz,')).toBe(false);
    expect(open('não comi arroz, sal')).toBe(false);
    expect(open('não comi arroz e comi sal')).toBe(false);
    expect(open('cerveja sem álcool')).toBe(false);
    // Pode ser o começo de "noci".
    expect(open('no', 'it')).toBe(false);
  });

  it('diz se alguma coisa foi negada', () => {
    expect(readNegation('não jantei', indexOf('pt')).negated).toBe(true);
    expect(readNegation('almoço', indexOf('pt')).negated).toBe(false);
  });
});
