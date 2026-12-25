import { isScored } from './groups';
import { LANGUAGE_RULES } from './lang';
import { normalize } from './text';
import type { Food, ScoredFood, ScoredGroup } from './types';

/*
 * Porções: quanto cada item pesa na nota.
 *
 * A ideia continua sendo não pesar comida nem contar calorias. Sem quantidade, o
 * item vale uma porção comum; quando a pessoa escreve a quantidade ("8 fatias",
 * "2 latas", "200 g"), ela vira porções aproximadas, com piso e teto por item.
 *
 * As mesmas regras servem para os seis idiomas: a quantidade fica salva como foi
 * digitada, e a pessoa pode trocar o idioma do app depois.
 */

export interface ServingItem {
  food?: Food;
  /** Quantidade livre, ex.: "2 fatias". */
  quantity?: string;
}

/** Piso e teto de porções de um item (o teto evita que um só item domine a semana). */
export const MIN_SERVINGS = 0.5;
export const MAX_SERVINGS = 4;
/** O mesmo item vale no máximo 2 das 5 porções de frutas e verduras do dia. */
export const MAX_FV_SERVINGS = 2;
/** Verduras sem quantidade na mesma refeição formam um prato só: no máximo 2 porções. */
export const MAX_SIDE_VEGETABLES = 2;

/** Usados para temperar: não são porção de fruta ou verdura e têm meio peso nas médias. */
export const SEASONING_IDS = new Set([
  'alho',
  'cebola',
  'cheiro_verde',
  'limao',
  'sal',
  'adocante',
]);

/** Cada verdura a mais no mesmo prato, sem quantidade. */
const EXTRA_VEGETABLE = 0.25;
/** Misturas ("salada") valem o mesmo que "alface e tomate": a primeira mais uma. */
const MIX_SERVINGS = 1 + EXTRA_VEGETABLE;
export const MIX_IDS = new Set(['salada', 'legumes', 'salada_frutas']);

/**
 * Quantas unidades formam uma porção, para o que não se come de um em um
 * ("10 uvas" é uma porção). Abaixo de 1, uma unidade inteira vale mais de uma
 * porção: "meio abacate" é uma, "1 pizza" são duas.
 */
export const UNITS_PER_SERVING: Record<string, number> = {
  uva: 10,
  morango: 7,
  jabuticaba: 10,
  acerola: 10,
  pitanga: 10,
  frutas_vermelhas: 10,
  lichia: 6,
  seriguela: 5,
  umbu: 3,
  caja: 3,
  nespera: 3,
  kiwi: 2,
  ameixa: 2,
  figo: 2,
  frutas_secas: 3,
  abacate: 0.5,
  mamao: 0.5,
  azeitona: 8,
  cogumelo: 5,
  aspargo: 5,
  quiabo: 5,
  couve_bruxelas: 6,
  castanhas: 10,
  amendoim: 20,
  torrada: 2,
  torrada_integral: 2,
  pao_de_queijo: 2,
  falafel: 3,
  nuggets: 5,
  sushi: 6,
  pizza: 0.5,
  salgadinho: 15,
  biscoito_salgado: 5,
  biscoito_doce: 4,
  biscoito_recheado: 3,
  cookie: 2,
  brigadeiro: 2,
  kani: 4,
  bala: 4,
};

/**
 * Porções em uma fruta grande ou um frango inteiros. Só valem para frações ("1/4 de melancia"):
 * quem escreve "1 melancia" costuma querer dizer uma porção.
 */
const SERVINGS_IN_WHOLE: Record<string, number> = { melancia: 20, melao: 6, abacaxi: 8, frango: 6 };

/** Gramas (ou ml) de uma porção em cada grupo; 80 g de frutas e verduras é a referência da OMS. */
const GRAMS_PER_SERVING: Record<ScoredGroup, number> = {
  frutas: 80,
  verduras_legumes: 80,
  leguminosas: 100,
  cereais: 100,
  carnes_ovos: 100,
  leite_derivados: 200,
  oleaginosas: 30,
  bebidas: 200,
  bebidas_adocadas: 300,
  doces: 40,
  lanches: 120,
  pratos: 300,
  gorduras_molhos: 15,
  alcool: 300,
};

/** Exceções aos valores do grupo: alimentos secos, queijos, doces gelados e bebidas fortes. */
export const GRAMS_BY_FOOD: Record<string, number> = {
  frutas_secas: 30,
  queijo: 30,
  queijo_minas: 30,
  requeijao: 30,
  ricota: 50,
  whey: 30,
  pao_frances: 50,
  pao_forma: 50,
  pao_integral: 50,
  pao_sirio: 50,
  aveia: 30,
  granola: 30,
  muesli: 30,
  cereal_matinal: 30,
  barra_cereal: 25,
  salgadinho: 30,
  biscoito_salgado: 30,
  sorvete: 60,
  picole: 60,
  pudim: 100,
  gelatina: 100,
  milkshake: 300,
  acai_tigela: 250,
  vinho: 150,
  destilado: 40,
};

type Measure = 'slice' | 'piece' | 'bit' | 'spoon' | 'teaspoon';

/** Quantas medidas caseiras formam uma porção: 2 fatias de pão, 3 colheres de legumes… */
const MEASURES_PER_SERVING: Record<
  Measure,
  { other: number } & Partial<Record<ScoredGroup, number>>
> = {
  slice: {
    other: 1,
    cereais: 2,
    lanches: 2,
    carnes_ovos: 2,
    leite_derivados: 2,
    verduras_legumes: 4,
  },
  piece: { other: 1, lanches: 2 },
  bit: { other: 4 },
  spoon: { other: 4, frutas: 3, verduras_legumes: 3, oleaginosas: 2, doces: 1, gorduras_molhos: 1 },
  teaspoon: {
    other: 12,
    frutas: 9,
    verduras_legumes: 9,
    oleaginosas: 6,
    doces: 3,
    gorduras_molhos: 3,
  },
};

type Unit =
  /** Medida que muda conforme o alimento. */
  | { measure: Measure }
  /** Recipientes e porções: "1 prato", "2 copos". */
  | { servings: number }
  /** Peso ou volume, em gramas ou ml. */
  | { grams: number }
  /** Contagem: "3 unidades", "1 dúzia". */
  | { count: number };

const UNIT_WORDS: [Unit, string][] = [
  [{ count: 1 }, 'unidade un und unidad stk'],
  [{ count: 12 }, 'duzia docena dozen dutzend douzaine dozzina dozzine'],
  [
    { servings: 1 },
    `prato pratinho copo copinho xicara xicrinha taca caneca lata latinha pote potinho tigela cumbuca
     bola dose punhado concha scoop medida barra file espiga cacho pacotinho saquinho porcao porcoes
     plato taza tacita vaso copa copita bol tazon punado cucharon porcion
     cup mug glass glasses bowl plate plateful can pot portion serving helping handful bar packet bag stick
     tasse tassen tasschen glas glaser glaschen becher teller schussel schusseln schale schalen dosen buchse
     portionen handvoll riegel beutel tute kugel kugeln viertel achtel
     verre assiette canette boite barquette poignee boule grappe sachet louche chope flute
     capsula capsulas comprimido comprimidos sache saches pastilla pastillas capsule capsules tablet tablets
     pill pills softgel softgels kapsel kapseln tabletten gelule gelules comprime comprimes compressa
     compresse pastiglia pastiglie
     tazza tazze tazzina tazzine bicchiere bicchieri calice calici boccale boccali piatto piatti ciotola
     ciotole scodella scodelle mestolo mestoli misurino misurini lattina lattine porzione porzioni manciata
     manciate pallina palline vasetto vasetti vaschetta vaschette pacchetto pacchetti busta buste bustina
     bustine scatola scatole scatoletta scatolette`,
  ],
  [
    { servings: 2 },
    `garrafa garrafinha pacote botella jarra pinta pinte paquete bottle pack flasche flaschen kanne karaffe
     krug mass schoppen packung packungen paket tafel bouteille brique paquet tablette
     bottiglia bottiglie confezione confezioni tavoletta tavolette`,
  ],
  [
    { servings: 0.5 },
    'pouco pouca pouquinho bocado poco poquito little bisschen wenig peu pochino',
  ],
  [
    { measure: 'slice' },
    `fatia fatiazinha rebanada loncha lonja feta slice scheibe scheiben scheibchen tranche fetta fette
     fettina fettine`,
  ],
  [
    { measure: 'piece' },
    `pedaco pedacinho trozo pedazo piece stuck stucke stuckchen morceau morceaux part bout pezzo pezzi
     pezzetto pezzetti trancio tranci`,
  ],
  [
    { measure: 'bit' },
    `rodela gomo folha rondelle quartier carre feuille pincee gorgee prise schuss schluck zehe spicchio
     spicchi foglia foglie filo goccio goccia gocce zolletta zollette`,
  ],
  [
    { measure: 'spoon' },
    `colher colheres colherada cuchara cucharada spoon spoonful tablespoon tbsp loffel essloffel el
     cuillere cuilleree cucchiaio cucchiai`,
  ],
  [
    { measure: 'teaspoon' },
    'cucharadita teaspoon tsp teeloffel kaffeeloffel tl cucchiaino cucchiaini',
  ],
  [{ grams: 1 }, 'g gr grama gramo gram gramm gramme grammo grammi ml'],
  [{ grams: 10 }, 'cl'],
  [{ grams: 100 }, 'dl etto etti'],
  [{ grams: 1000 }, 'kg quilo kilo chilo chili l litro litri liter litre'],
  [{ grams: 28 }, 'oz ounce'],
  [{ grams: 454 }, 'lb lbs pound'],
  [{ grams: 500 }, 'pfund'],
];

const UNITS = new Map(
  UNIT_WORDS.flatMap(([unit, words]) => words.split(/\s+/).map((word) => [word, unit] as const)),
);

/** "colher de chá", "cuillère à café": colheres pequenas. */
const SMALL_SPOONS = new Set(['cha', 'cafe', 'sobremesa', 'the', 'dessert']);

const HALVES = ['metade', 'mitad', 'half', 'halfte', 'moitie', 'meta'];
/**
 * Números por extenso dos seis idiomas. Os artigos curtos ("a", "un") ficam de fora:
 * uma medida sem número já vale 1, e "à vontade" não é uma quantidade.
 */
const NUMBER_WORDS = new Map<string, number>([
  ...Object.values(LANGUAGE_RULES)
    .flatMap(({ numberWords }) => Object.entries(numberWords))
    .filter(([word]) => word.length > 2)
    // Sem valor, a palavra é "meia", "half", "demi"…
    .map(([word, value]) => [word, value ? Number(value.replace(',', '.')) : 0.5] as const),
  ...HALVES.map((word) => [word, 0.5] as const),
]);

/** Medida pelo nome já normalizado, no singular ou no plural ("copos", "porciones"). */
export function findUnit(word: string): Unit | undefined {
  const exact = UNITS.get(word);
  if (exact || word.length <= 3) return exact;
  return UNITS.get(word.replace(/s$/, '')) ?? UNITS.get(word.replace(/es$/, ''));
}

const TOKEN_RE = /\d+(?:[.,]\d+)?(?:\/\d+)?|[½¼¾]|[\p{L}\p{M}]+/gu;
const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75 };

function toNumber(token: string): number | undefined {
  if (token in FRACTIONS) return FRACTIONS[token];
  if (!/^\d/.test(token)) return undefined;
  const [top, bottom] = token.replace(',', '.').split('/').map(Number);
  const value = bottom === undefined ? top! : top! / bottom;
  return Number.isFinite(value) ? value : undefined;
}

interface Amount {
  value: number;
  unit?: Unit;
}

/** Lê a quantidade digitada: "2 fatias", "1,5 copo", "meia xícara", "200g", "1 1/2 cup". */
function readAmount(quantity: string): Amount | undefined {
  const tokens = quantity.match(TOKEN_RE) ?? [];
  const words = tokens.map(normalize);

  let value: number | undefined;
  let next = 0;
  const digit = tokens.findIndex((t) => toNumber(t) !== undefined);
  if (digit >= 0) {
    value = toNumber(tokens[digit]!)!;
    next = digit + 1;
    // "1 1/2", "1½"
    const fraction = tokens[next] && /[/½¼¾]/.test(tokens[next]!) ? toNumber(tokens[next]!) : 0;
    if (fraction) {
      value += fraction;
      next++;
    }
  } else {
    const word = words.findIndex((w) => NUMBER_WORDS.has(w));
    if (word >= 0) {
      value = NUMBER_WORDS.get(words[word]!)!;
      next = word + 1;
      // "meia dúzia", "uma meia xícara"
      const half = NUMBER_WORDS.get(words[next] ?? '');
      if (half === 0.5) {
        value *= half;
        next++;
      }
    }
  }
  if (value !== undefined && value <= 0) return undefined;

  for (let i = next; i < words.length; i++) {
    const word = words[i]!;
    // Sem número, palavras curtas são artigos ("l'assiette", "el vaso"), não litros ou colheres.
    if (value === undefined && word.length <= 2) continue;
    let unit = findUnit(word);
    if (!unit) continue;
    if (
      'measure' in unit &&
      unit.measure === 'spoon' &&
      words.slice(i + 1).some((w) => SMALL_SPOONS.has(w))
    ) {
      unit = { measure: 'teaspoon' };
    }
    return { value: value ?? 1, unit };
  }
  return value === undefined ? undefined : { value };
}

export const isSeasoning = (food: Food): boolean => SEASONING_IDS.has(food.id);

/** Conta para a meta de frutas, verduras e legumes (temperos não contam). */
export function isFruitOrVegetable(food: Food): boolean {
  return (food.group === 'frutas' || food.group === 'verduras_legumes') && !isSeasoning(food);
}

const usualServings = (food: Food) => (MIX_IDS.has(food.id) ? MIX_SERVINGS : 1);

/** Porções da quantidade digitada, ou `undefined` se ela não diz quanto foi ("grande"). */
export function quantityServings(
  food: ScoredFood,
  quantity: string | undefined,
): number | undefined {
  const amount = quantity ? readAmount(quantity) : undefined;
  if (!amount) return undefined;
  const { value, unit } = amount;
  const perServing = UNITS_PER_SERVING[food.id] ?? 1;

  let servings: number;
  if (unit && 'grams' in unit) {
    servings = (value * unit.grams) / (GRAMS_BY_FOOD[food.id] ?? GRAMS_PER_SERVING[food.group]);
  } else if (unit && 'servings' in unit) {
    servings = value * unit.servings * usualServings(food);
  } else if (unit && 'measure' in unit && !(unit.measure === 'piece' && perServing > 1)) {
    const measures = MEASURES_PER_SERVING[unit.measure];
    servings = value / (measures[food.group] ?? measures.other);
  } else {
    // "3", "3 unidades", "1 dúzia" ou pedaços do que se conta um a um ("6 pieces" de sushi).
    const count = unit && 'count' in unit ? unit.count : 1;
    const whole = !unit && value < 1 ? SERVINGS_IN_WHOLE[food.id] : undefined;
    servings = whole ? value * whole : ((value * count) / perServing) * usualServings(food);
  }
  const max = isFruitOrVegetable(food) ? MAX_FV_SERVINGS : MAX_SERVINGS;
  return Math.min(max, Math.max(MIN_SERVINGS, servings));
}

/**
 * Porções de cada item de uma refeição (0 para itens não reconhecidos e suplementos).
 *
 * Verduras e legumes sem quantidade são somados como um prato só, para "salada" e
 * "alface, tomate, cenoura e pepino" valerem quase o mesmo: a primeira vale uma
 * porção (ou 1,25, se for uma mistura) e cada outra soma 0,25, até 2 porções no total.
 * Quem come mais do que isso pode dizer quanto ("200 g de brócolis").
 */
export function mealServings(items: ServingItem[]): number[] {
  const sides: number[] = [];
  const servings = items.map(({ food, quantity }, i) => {
    if (!food || !isScored(food)) return 0;
    if (isSeasoning(food)) return MIN_SERVINGS;
    // Água, café e chá: beber mais não dilui o resto da alimentação.
    if (food.group === 'bebidas') return 1;
    const typed = quantityServings(food, quantity);
    if (typed !== undefined) return typed;
    if (food.group === 'verduras_legumes') sides.push(i);
    return usualServings(food);
  });

  if (sides.length > 1) {
    const main = sides.reduce((best, i) => (servings[i]! > servings[best]! ? i : best));
    for (const i of sides) if (i !== main) servings[i] = EXTRA_VEGETABLE;
    const total = sides.reduce((sum, i) => sum + servings[i]!, 0);
    if (total > MAX_SIDE_VEGETABLES) {
      for (const i of sides) servings[i]! *= MAX_SIDE_VEGETABLES / total;
    }
  }
  return servings;
}

/** Porções de frutas, verduras e legumes de uma refeição. */
export function fruitAndVegetableServings(items: ServingItem[]): number {
  const servings = mealServings(items);
  return items.reduce(
    (sum, { food }, i) => (food && isFruitOrVegetable(food) ? sum + servings[i]! : sum),
    0,
  );
}
