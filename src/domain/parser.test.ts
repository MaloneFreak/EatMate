import { describe, expect, it } from 'vitest';
import { FoodIndex } from './foodIndex';
import type { Language } from './language';
import { parseFoodText, splitTyping } from './parser';

const index = new FoodIndex();
const parse = (text: string) =>
  parseFoodText(text, index).map((i) => ({ name: i.name, foodId: i.foodId, quantity: i.quantity }));
const names = (text: string) => parseFoodText(text, index).map((i) => i.name);

describe('parseFoodText', () => {
  it('entende frases do dia a dia', () => {
    expect(names('tomei café e comi torradas')).toEqual(['Café', 'Torrada']);
    expect(names('Tomei café da manhã com pão e manteiga')).toEqual(['Pão', 'Manteiga']);
    expect(names('arroz, feijão, bife e salada')).toEqual(['Arroz', 'Feijão', 'Bife', 'Salada']);
  });

  it('reconhece nomes compostos antes das palavras isoladas', () => {
    expect(parse('café com leite')).toEqual([
      { name: 'Café com leite', foodId: 'cafe_com_leite', quantity: undefined },
    ]);
    expect(names('pão de queijo')).toEqual(['Pão de queijo']);
    expect(names('batata doce e batata frita')).toEqual(['Batata-doce', 'Batata frita']);
    expect(names('arroz integral')).toEqual(['Arroz integral']);
    expect(names('romeu e julieta')).toEqual(['Romeu e julieta']);
  });

  it('junta dois nomes seguidos do mesmo alimento num item só', () => {
    expect(parse('queijo brie')).toEqual([
      { name: 'Queijo brie', foodId: 'queijo', quantity: undefined },
    ]);
    expect(names('arroz basmati com cordeiro')).toEqual(['Arroz basmati', 'Cordeiro']);
    expect(names('queijo, brie')).toEqual(['Queijo', 'Brie']);
  });

  it('reconhece nomes usados em vários idiomas', () => {
    expect(parse('200g de burrata com tomate')).toEqual([
      { name: 'Burrata', foodId: 'queijo', quantity: '200 g' },
      { name: 'Tomate', foodId: 'tomate', quantity: undefined },
    ]);
    expect(parse('quark com morango')[0]?.foodId).toBe('ricota');
    expect(parse('falafel com homus e tabule').map((i) => i.foodId)).toEqual([
      'falafel',
      'homus',
      'salada',
    ]);
  });

  it('ignora acentos, maiúsculas e plural', () => {
    expect(parse('PAES')[0]?.foodId).toBe('pao_frances');
    expect(parse('ovos mexidos')[0]?.foodId).toBe('ovo_mexido');
    expect(parse('limoes')[0]?.foodId).toBe('limao');
    expect(parse('2 pães franceses')).toEqual([
      { name: 'Pão francês', foodId: 'pao_frances', quantity: '2' },
    ]);
    expect(parse('pastéis')[0]?.foodId).toBe('pastel');
  });

  it('extrai quantidades', () => {
    expect(parse('2 fatias de pão integral com requeijão')).toEqual([
      { name: 'Pão integral', foodId: 'pao_integral', quantity: '2 fatias' },
      { name: 'Requeijão', foodId: 'requeijao', quantity: undefined },
    ]);
    expect(parse('um copo de suco de laranja')[0]).toEqual({
      name: 'Suco de laranja',
      foodId: 'suco_natural',
      quantity: '1 copo',
    });
    expect(parse('meia xícara de aveia')[0]?.quantity).toBe('meia xícara');
    expect(parse('1 colher de sopa de azeite')[0]).toEqual({
      name: 'Azeite',
      foodId: 'azeite',
      quantity: '1 colher de sopa',
    });
    expect(parse('arroz 100g')[0]?.quantity).toBe('100 g');
    expect(parse('1,5 copo de leite')[0]?.quantity).toBe('1,5 copo');
    expect(parse('um pouco de arroz')[0]).toEqual({
      name: 'Arroz',
      foodId: 'arroz',
      quantity: undefined,
    });
  });

  it('entende frações, metades e dúzias', () => {
    const quantities = (text: string) =>
      parse(text).map((i) => [i.name, i.quantity].filter(Boolean).join(': '));
    expect(quantities('metade de um abacate')).toEqual(['Abacate: metade']);
    expect(quantities('metade da pizza e meio mamão')).toEqual(['Pizza: metade', 'Mamão: meio']);
    expect(quantities('abacate (metade)')).toEqual(['Abacate: metade']);
    expect(quantities('metade de uma xícara de arroz')).toEqual(['Arroz: 1/2 xícara']);
    expect(quantities('metade de 3 pizzas')).toEqual(['Pizza: 1 1/2']);
    expect(quantities('um quarto de melão')).toEqual(['Melão: 1/4']);
    expect(quantities('três quartos de xícara de aveia')).toEqual(['Aveia: 3/4 xícara']);
    expect(quantities('3/4 de xícara de aveia')).toEqual(['Aveia: 3/4 xícara']);
    expect(quantities('½ abacate')).toEqual(['Abacate: 1/2']);
    expect(quantities('meia dúzia de ovos')).toEqual(['Ovo: meia dúzia']);
    expect(quantities('um par de ovos')).toEqual(['Ovo: 2']);
    expect(quantities('2x arroz')).toEqual(['Arroz: 2']);
    expect(quantities('quinze uvas')).toEqual(['Uva: 15']);
  });

  it('soma o “e meia” à quantidade certa', () => {
    const quantities = (text: string) => parse(text).map((i) => [i.name, i.quantity]);
    expect(quantities('uma banana e meia')).toEqual([['Banana', '1 1/2']]);
    expect(quantities('uma xícara e meia de arroz')).toEqual([['Arroz', '1 1/2 xícara']]);
    expect(quantities('1 e meia xícara de arroz')).toEqual([['Arroz', '1 1/2 xícara']]);
    expect(quantities('1½ xícara de arroz')).toEqual([['Arroz', '1 1/2 xícara']]);
    expect(quantities('2 fatias de pizza e meia')).toEqual([['Pizza', '2 1/2 fatias']]);
    // Aqui a metade é do segundo alimento.
    expect(quantities('uma maçã e meia pera')).toEqual([
      ['Maçã', '1'],
      ['Pera', 'meia'],
    ]);
    expect(quantities('uma xícara de arroz e meia de feijão')).toEqual([
      ['Arroz', '1 xícara'],
      ['Feijão', 'meia'],
    ]);
  });

  it('as metades de uma pizza são os sabores dela', () => {
    expect(names('pizza meia calabresa e meia mussarela')).toEqual([
      'Pizza meia calabresa e meia mussarela',
    ]);
    expect(names('pizza meio a meio de calabresa e frango, suco')).toEqual([
      'Pizza meio a meio de calabresa e frango',
      'Suco',
    ]);
    expect(names('pizza meio a meio e suco')).toEqual(['Pizza meio a meio', 'Suco']);
  });

  it('a hora não é uma quantidade', () => {
    expect(names('meio-dia comi arroz')).toEqual(['Arroz']);
    expect(names('meia hora depois comi pão')).toEqual(['Pão']);
  });

  it('junta complementos com "de" em alimentos que descrevem sabor', () => {
    expect(parse('bolo de cenoura')).toEqual([
      { name: 'Bolo de cenoura', foodId: 'bolo', quantity: undefined },
    ]);
    expect(names('suco de acerola e pizza de calabresa')).toEqual([
      'Suco de acerola',
      'Pizza de calabresa',
    ]);
    expect(names('chá de camomila')).toEqual(['Chá de camomila']);
    expect(names('suco de limao')).toEqual(['Suco de limão']);
    expect(names('sorvete de chocolate com calda')).toEqual(['Sorvete de chocolate', 'Calda']);
  });

  it('separa "café da manhã" (refeição) de "café" (bebida)', () => {
    expect(names('no café da manhã comi tapioca')).toEqual(['Tapioca']);
    expect(names('café da tarde: café e bolo')).toEqual(['Café', 'Bolo']);
  });

  it('mantém detalhes ditos logo depois do alimento', () => {
    expect(names('frango temperado')).toEqual(['Frango temperado']);
    expect(names('arroz bem soltinho e feijão')).toEqual(['Arroz', 'Feijão']);
  });

  it('cria itens sem classificação para o que não conhece', () => {
    expect(parse('comi xpto e arroz')).toEqual([
      { name: 'Xpto', foodId: undefined, quantity: undefined },
      { name: 'Arroz', foodId: 'arroz', quantity: undefined },
    ]);
    expect(parse('2 coisas estranhas')).toEqual([
      { name: 'Coisas estranhas', foodId: undefined, quantity: '2' },
    ]);
    expect(names('comi qualquercoisa, fruta')).toEqual(['Qualquercoisa', 'Fruta']);
  });

  it('não cria itens só com palavras de ligação', () => {
    expect(parse('almoço')).toEqual([]);
    expect(parse('comi um pouco')).toEqual([]);
    expect(parse('')).toEqual([]);
  });

  it('usa os nomes populares', () => {
    expect(parse('x-tudo com fritas e coca')).toEqual([
      { name: 'X-tudo', foodId: 'hamburguer', quantity: undefined },
      { name: 'Fritas', foodId: 'batata_frita', quantity: undefined },
      { name: 'Coca', foodId: 'refrigerante', quantity: undefined },
    ]);
    expect(parse('coca zero')[0]?.foodId).toBe('refrigerante_zero');
    expect(parse('miojo')[0]?.foodId).toBe('miojo');
  });
});

describe('palavras que não são outro alimento', () => {
  const ids = (text: string, language: Language = 'pt') =>
    parseFoodText(text, new FoodIndex([], language)).map((i) => i.foodId);

  it('adjetivos com nome de alimento descrevem o item anterior', () => {
    expect(parse('abobrinha frita')).toEqual([
      { name: 'Abobrinha frita', foodId: 'abobrinha', quantity: undefined },
    ]);
    // "Banana frita" tem nota própria (fritura), e não soma uma batata frita.
    expect(ids('banana frita')).toEqual(['mandioca_frita']);
    expect(ids('purê de batata doce')).toEqual(['pure']);
    expect(ids('pavo asado, almendras tostadas', 'es')).toEqual(['frango', 'castanhas']);
    expect(ids('sweet popcorn', 'en')).toEqual(['pipoca']);
    expect(ids('banana bread')).toEqual(['bolo']);
    // Sozinhos, ou depois de "com" e "e", continuam sendo alimentos.
    expect(ids('hambúrguer com fritas')).toEqual(['hamburguer', 'batata_frita']);
    expect(ids('hambúrguer fritas refri')).toEqual(['hamburguer', 'batata_frita', 'refrigerante']);
    expect(ids('café y tostadas', 'es')).toEqual(['cafe', 'torrada']);
  });

  it('o que vem depois de "sem" não foi comido', () => {
    expect(names('hambúrguer sem queijo e suco')).toEqual(['Hambúrguer sem queijo', 'Suco']);
    expect(ids('hambúrguer sem queijo e suco')).toEqual(['hamburguer', 'suco_natural']);
    expect(ids('café sem açúcar nem leite')).toEqual(['cafe']);
    expect(ids('burger without the cheese', 'en')).toEqual(['hamburguer']);
    expect(ids('hamburguesa sin queso', 'es')).toEqual(['hamburguer']);
    expect(ids('Salat ohne Käsesoße', 'de')).toEqual(['salada']);
    expect(ids('burger sans fromage', 'fr')).toEqual(['hamburguer']);
    expect(ids('panino senza formaggio', 'it')).toEqual(['sanduiche']);
  });

  it('promessas de rótulo não viram açúcar nem gordura', () => {
    expect(names('iogurte zero açúcar com banana')).toEqual(['Iogurte zero açúcar', 'Banana']);
    expect(ids('chocolate sem adição de açúcar')).toEqual(['chocolate']);
    expect(ids('coca cola zero açúcar')).toEqual(['refrigerante_zero']);
    expect(ids('sugar free cookies, no sugar added yogurt', 'en')).toEqual([
      'biscoito_doce',
      'iogurte',
    ]);
    expect(ids('yaourt sans sucre ajouté', 'fr')).toEqual(['iogurte']);
    expect(ids('sugar-free soda', 'en')).toEqual(['refrigerante_zero']);
  });

  it('entende diminutivos sem confundir com nomes que terminam igual', () => {
    expect(ids('arrozinho, feijãozinho, saladinha e um suquinho')).toEqual([
      'arroz',
      'feijao',
      'salada',
      'suco_natural',
    ]);
    expect(ids('2 pãezinhos com queijinho')).toEqual(['pao_frances', 'queijo']);
    expect(ids('caldinho de feijão')).toEqual(['sopa']);
    expect(ids('coxinha, sardinha, farinha')).toEqual(['coxinha', 'sardinha', 'farinha_mandioca']);
    expect(ids('vizinho')).toEqual([undefined]);
  });
});

describe('splitTyping', () => {
  it('isola o alimento que está sendo digitado', () => {
    expect(splitTyping('arroz, fei', 'pt')).toEqual({ done: 'arroz,', leading: '', query: 'fei' });
    expect(splitTyping('pão com mant', 'pt')).toEqual({
      done: 'pão com ',
      leading: '',
      query: 'mant',
    });
    expect(splitTyping('tomei café e comi torr', 'pt')).toEqual({
      done: 'tomei café e ',
      leading: 'comi',
      query: 'torr',
    });
    expect(splitTyping('2 fatias de pã', 'pt')).toEqual({
      done: '',
      leading: '2 fatias de',
      query: 'pã',
    });
    expect(splitTyping('banana', 'pt')).toEqual({ done: '', leading: '', query: 'banana' });
  });
});

describe('parseFoodText em inglês', () => {
  const en = new FoodIndex([], 'en');
  const parseEn = (text: string) =>
    parseFoodText(text, en).map((i) => [i.name, i.foodId, i.quantity]);

  it('entende frases, quantidades e unidades', () => {
    expect(parseEn('I had a cup of coffee and two slices of toast')).toEqual([
      ['Coffee', 'cafe', '1 cup'],
      ['Toast', 'torrada', '2 slices'],
    ]);
    expect(parseEn('a bowl of oatmeal with banana and honey')).toEqual([
      ['Oatmeal', 'aveia', '1 bowl'],
      ['Banana', 'banana', undefined],
      ['Honey', 'mel', undefined],
    ]);
  });

  it('mantém os detalhes que vêm antes do alimento', () => {
    expect(parseEn('grilled chicken, rice and beans')).toEqual([
      ['Grilled chicken', 'frango', undefined],
      ['Rice', 'arroz', undefined],
      ['Beans', 'feijao', undefined],
    ]);
    expect(parseEn('carrot cake')).toEqual([['Carrot cake', 'bolo', undefined]]);
  });

  it('ignora o nome da refeição', () => {
    expect(parseEn('for lunch I ate a tuna sandwich')).toEqual([
      ['Tuna sandwich', 'sanduiche_natural', '1'],
    ]);
    expect(parseEn('afternoon tea with scones').map(([, id]) => id)).toEqual(['pao_doce']);
  });

  it('isola o alimento que está sendo digitado', () => {
    expect(splitTyping('coffee and two slices of to', 'en')).toEqual({
      done: 'coffee and ',
      leading: 'two slices of',
      query: 'to',
    });
  });
});

describe('palavras compostas em alemão', () => {
  it('reconhece o alimento pela última parte da palavra', () => {
    const de = new FoodIndex([], 'de');
    const [item] = parseFoodText('Kirschkuchen', de);
    expect(de.lookup('Kuchen')?.food.id).toBe('bolo');
    expect(item?.foodId).toBe('bolo');
    expect(item?.name).toBe('Kirschkuchen');
    // Finais curtos, que a regra de plural mudaria na palavra inteira.
    const ids = (text: string) => parseFoodText(text, de).map((i) => i.foodId);
    expect(ids('Ziegenkäse, Kräutertee und Rotwein')).toEqual(['queijo', 'cha', 'vinho']);
    expect(ids('Himbeeren')).toEqual(['frutas_vermelhas']);
  });
});

describe('complementos e unidades em outros idiomas', () => {
  const parseIn = (language: Language, text: string) =>
    parseFoodText(text, new FoodIndex([], language)).map((i) => [i.name, i.foodId, i.quantity]);

  it('mantém o plural e o apóstrofo do complemento', () => {
    expect(parseIn('fr', 'gâteau aux carottes')).toEqual([
      ['Gâteau aux carottes', 'bolo', undefined],
    ]);
    expect(parseIn('it', "una fetta di torta all'arancia")).toEqual([
      ["Torta all'arancia", 'bolo', '1 fetta'],
    ]);
    expect(parseIn('pt', 'suco de limao')).toEqual([['Suco de limão', 'suco_natural', undefined]]);
  });

  it('entende frases em espanhol', () => {
    expect(parseIn('es', 'para cenar tomé una copa de vino tinto y tacos')).toEqual([
      ['Vino tinto', 'vinho', '1 copa'],
      ['Tacos', 'sanduiche', undefined],
    ]);
    expect(parseIn('es', 'un vaso de zumo de naranja')).toEqual([
      ['Zumo de naranja', 'suco_natural', '1 vaso'],
    ]);
  });

  it.each([
    ['en', 'half of an avocado', 'half'],
    ['en', 'half a cup of rice', '1/2 cup'],
    ['en', 'one and a half cups of rice', '1 1/2 cups'],
    ['en', 'a banana and a half', '1 1/2'],
    ['en', 'half a dozen eggs', '1/2 dozen'],
    ['en', 'a couple of eggs', '2'],
    ['es', 'la mitad de un aguacate', 'mitad'],
    ['es', 'una taza y media de arroz', '1 1/2 taza'],
    ['es', 'medio kilo de carne', 'medio kilo'],
    ['de', 'die Hälfte einer Avocado', 'Hälfte'],
    ['de', 'drei viertel Tasse Haferflocken', '3/4 Tasse'],
    ['de', 'ein halbes Dutzend Eier', 'halbes Dutzend'],
    ['fr', 'la moitié d’un avocat', 'moitié'],
    ['fr', 'une tasse et demie de riz', '1 1/2 tasse'],
    ['it', 'la metà di un avocado', 'metà'],
    ['it', 'mezza dozzina di uova', 'mezza dozzina'],
  ] as const)('entende frações em %s: “%s”', (language, text, quantity) => {
    const items = parseIn(language, text);
    expect(items).toHaveLength(1);
    expect(items[0]![1]).toBeDefined();
    expect(items[0]![2]).toBe(quantity);
  });

  it('“a quarter pounder” é um hambúrguer, e “halb acht” não é a metade de 8', () => {
    expect(parseIn('en', 'a quarter pounder')).toEqual([['Quarter pounder', 'hamburguer', '1']]);
    expect(parseIn('de', 'halb acht Brot')[0]?.[2]).not.toBe('4');
  });

  it('não trata como unidade o começo do nome de um alimento', () => {
    expect(parseIn('fr', 'un pot-au-feu')[0]?.[0]).toBe('Pot-au-feu');
  });
});

describe('café adoçado', () => {
  it.each([
    ['pt', 'café com açúcar', 'café com mel'],
    ['en', 'coffee with sugar', 'coffee with honey'],
    ['es', 'café con azúcar', 'café con miel'],
    ['fr', 'café avec du sucre', 'café avec du miel'],
    ['de', 'Kaffee mit Zucker', 'Kaffee mit Honig'],
    ['it', 'caffè con zucchero', 'caffè con miele'],
  ] as [Language, string, string][])(
    'com mel vale o mesmo que com açúcar em %s',
    (language, sugar, honey) => {
      const index = new FoodIndex([], language);
      const read = (text: string) => parseFoodText(text, index).map((i) => index.get(i.foodId));
      const [withSugar, ...restSugar] = read(sugar);
      const [withHoney, ...restHoney] = read(honey);
      expect([withSugar?.id, withHoney?.id]).toEqual(['cafe_acucar', 'cafe_mel']);
      expect([restSugar, restHoney]).toEqual([[], []]);
      expect(withHoney).toMatchObject({
        group: withSugar!.group,
        grade: withSugar!.grade,
        nova: withSugar!.nova,
      });
    },
  );
});
