import { describe, expect, it } from 'vitest';
import { FoodIndex } from './foodIndex';
import { LANGUAGE_RULES } from './lang';
import type { Language } from './language';
import { parseFoodText } from './parser';
import { soundKey, typoCost, typoLimit } from './typos';

const indexes = new Map<Language, FoodIndex>();
const indexOf = (language: Language) => {
  if (!indexes.has(language)) indexes.set(language, new FoodIndex([], language));
  return indexes.get(language)!;
};
/** "Arroz ‹arros› + Feijão" */
const read = (text: string, language: Language = 'pt') =>
  parseFoodText(text, indexOf(language))
    .map((i) => `${i.name}${i.foodId ? '' : ' (?)'}${i.typed ? ` ‹${i.typed}›` : ''}`)
    .join(' + ');

describe('distância entre palavras', () => {
  it('repetir uma letra custa menos que trocar por outra', () => {
    expect(typoCost('macarao', 'macarrao')).toBe(0.5);
    expect(typoCost('laranga', 'laranja')).toBe(1);
    expect(typoCost('fejiao', 'feijao')).toBe(1);
    expect(typoCost('pega', 'pera')).toBeGreaterThan(1);
    expect(typoCost('linguis', 'linguica', true)).toBeLessThan(typoCost('linguis', 'linguica'));
  });

  it('palavras curtas quase não têm folga', () => {
    expect(typoLimit(3)).toBe(0);
    expect(typoLimit(4)).toBeLessThan(typoLimit(8));
  });

  it.each([
    ['pt', 'xuxu', 'chuchu'],
    ['pt', 'linguissa', 'linguiça'],
    ['pt', 'pexe', 'peixe'],
    ['es', 'poyo', 'pollo'],
    ['es', 'serbesa', 'cerveza'],
    ['fr', 'fromaje', 'fromage'],
    ['it', 'zucca', 'zuca'],
  ] as const)('%s: “%s” soa como “%s”', (language, a, b) => {
    const rules = LANGUAGE_RULES[language];
    expect(soundKey(a, rules)).toBe(soundKey(b, rules));
  });
});

describe('erros de escrita', () => {
  it('corrige e guarda o que foi digitado', () => {
    expect(read('arros com fejao e biffe acebolado')).toBe(
      'Arroz ‹arros› + Feijão ‹fejao› + Bife acebolado ‹biffe acebolado›',
    );
    expect(read('pao intregal com mantega')).toBe(
      'Pão integral ‹pao intregal› + Manteiga ‹mantega›',
    );
    expect(read('suco de laranga')).toBe('Suco de laranja ‹suco de laranga›');
  });

  it('falta de acento e plural não são erros a mostrar', () => {
    expect(read('macarrao, macas e feijao')).toBe('Macarrão + Maçã + Feijão');
  });

  it.each([
    [
      'en',
      'scramled eggs and toast with buter',
      'Scrambled eggs ‹scramled eggs› + Toast + Butter ‹buter›',
    ],
    ['es', 'quezo fresco y serbesa', 'Queso fresco ‹quezo fresco› + Cerveza ‹serbesa›'],
    ['de', 'Hänchen mit Reiss', 'Hähnchen ‹Hänchen› + Reis ‹Reiss›'],
    ['fr', 'poulais roti et yahourt', 'Poulet rôti ‹poulais roti› + Yaourt ‹yahourt›'],
    ['it', 'pane e proscuto', 'Pane + Prosciutto ‹proscuto›'],
  ] as const)('funciona em %s', (language, text, expected) => {
    expect(read(text, language)).toBe(expected);
  });

  it('corrige as medidas', () => {
    expect(parseFoodText('2 fatais de queijo e uma xicra de cafe', indexOf('pt'))).toMatchObject([
      { name: 'Queijo', quantity: '2 fatias' },
      { name: 'Café', quantity: '1 xicara' },
    ]);
  });

  it('entende espaço faltando ou sobrando', () => {
    expect(read('paodequeijo')).toBe('Pão de queijo ‹paodequeijo›');
    expect(read('pop corn', 'en')).toBe('Popcorn ‹pop corn›');
    expect(read('Kartoffel Salat', 'de')).toBe('Kartoffelsalat ‹Kartoffel Salat›');
    // Uma lista sem vírgulas continua sendo uma lista.
    expect(read('Toast Schinken Käse', 'de')).toBe('Toast + Schinken + Käse');
  });

  it('entende diminutivos com erro', () => {
    expect(read('arrosinho com linguisinha')).toBe('Arroz ‹arrosinho› + Linguiça ‹linguisinha›');
  });

  it('não troca palavras comuns por comida', () => {
    for (const text of ['casa', 'trabalho', 'filha', 'viagem', 'sozinha']) {
      expect(read(text)).toMatch(/\(\?\)$/);
    }
    for (const text of ['friend', 'party', 'bitter']) expect(read(text, 'en')).toMatch(/\(\?\)$/);
    for (const text of ['Kollegen', 'Kirche', 'Schwester']) {
      expect(read(text, 'de')).toMatch(/\(\?\)$/);
    }
  });

  it('não corrige os detalhes do prato', () => {
    expect(read('arroz soltinho')).toBe('Arroz soltinho');
    expect(read('suco gelado')).toBe('Suco gelado');
  });

  it('não escolhe quando dois alimentos são igualmente parecidos', () => {
    const food = { group: 'doces', grade: 'D', nova: 4 } as const;
    const twins = new FoodIndex(
      [
        { ...food, id: 'c1', name: 'Palmita' },
        { ...food, id: 'c2', name: 'Palmite' },
      ],
      'pt',
      [],
    );
    expect(parseFoodText('palmit', twins)).toEqual([{ name: 'Palmit' }]);
    expect(parseFoodText('palmitta', twins)).toMatchObject([{ foodId: 'c1' }]);
  });

  it('prefere o alimento criado pela pessoa, escrito como ela escreve', () => {
    const custom = new FoodIndex([
      { id: 'c1', name: 'Macarao', group: 'cereais', grade: 'C', nova: 3 },
    ]);
    const [item] = parseFoodText('macarao', custom);
    expect(item).toMatchObject({ foodId: 'c1' });
    expect(item?.typed).toBeUndefined();
  });

  it('pode ser desligada, para desfazer uma troca', () => {
    expect(parseFoodText('macarao', indexOf('pt'), { fixTypos: false })).toEqual([
      { name: 'Macarao' },
    ]);
  });

  it.each(['pt', 'en', 'es', 'de', 'fr', 'it'] as const)(
    'nenhum nome da base em %s muda com a correção',
    (language) => {
      const index = indexOf(language);
      const changed = index.foods
        .flatMap((food) => [food.name, ...(food.aliases ?? [])])
        .filter((name) => parseFoodText(name, index).some((item) => item.typed));
      expect(changed).toEqual([]);
    },
  );
});

describe('sugestões com erros de escrita', () => {
  const search = (query: string, language: Language = 'pt') =>
    indexOf(language)
      .search(query)
      .map((s) => s.text);

  it('completa mesmo com a palavra errada ou pela metade', () => {
    expect(search('macarao')[0]).toBe('Macarrão');
    expect(search('linguis')[0]).toBe('Linguiça');
    expect(search('xuxu')).toEqual(['Chuchu']);
    expect(search('arros integ')).toEqual(['Arroz integral']);
    expect(search('chiken bre', 'en')[0]).toBe('Chicken breast');
  });

  it('os nomes exatos vêm antes dos parecidos', () => {
    const names = search('chuch');
    expect(names[0]).toBe('Chuchu');
    expect(search('zzzz')).toEqual([]);
  });
});
