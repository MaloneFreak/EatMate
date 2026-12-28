import { CLASSIFY_OPTIONS, SWEETENER_IDS, type ClassifyKey } from './groups';
import type { Food, FoodGroup, ScoredFood } from './types';

/*
 * "Por que esta nota?": o que puxa a nota de cada alimento para cima ou para baixo. As
 * notas são estimativas escritas à mão em foods.ts, então os motivos também são: não saem
 * de uma tabela nutricional. O texto de cada motivo fica nas mensagens de cada idioma.
 */

/** O que pesa a favor. */
export const GOOD_REASONS = [
  'fresh',
  'fiber',
  'fiber_protein',
  'whole',
  'basic',
  'protein',
  'calcium',
  'good_fats',
  'low_sat_fat',
  'no_sugar',
  'homemade',
  'seasoning',
] as const;

/** O que pesa contra. */
export const BAD_REASONS = [
  'ultra',
  'cured',
  'alcohol',
  'almost_sugar',
  'sugar',
  'some_sugar',
  'juice',
  'dried_fruit',
  'sweeteners',
  'sat_fat',
  'some_sat_fat',
  'fat',
  'fried',
  'dense',
  'salt',
  'pure_salt',
  'refined',
  'red_meat',
  'recipe',
  'varies',
] as const;

export type GoodReason = (typeof GOOD_REASONS)[number];
export type BadReason = (typeof BAD_REASONS)[number];
export type Reason = GoodReason | BadReason;

/** Vale para os alimentos do grupo que não estão em `REASONS`. */
const GROUP_REASONS: Partial<Record<FoodGroup, Reason[]>> = {
  frutas: ['fresh'],
  verduras_legumes: ['fresh'],
  leguminosas: ['fiber_protein'],
  cereais: ['basic'],
  carnes_ovos: ['protein'],
  bebidas: ['no_sugar'],
  doces: ['sugar'],
  bebidas_adocadas: ['sugar'],
  alcool: ['alcohol'],
};

/** Os ultraprocessados (NOVA 4) não precisam dizer isso aqui: `foodReasons` acrescenta. */
const REASONS: Record<string, Reason[]> = {
  // Frutas, verduras e legumes
  abacate: ['fresh', 'good_fats'],
  polpa_acai: ['fresh', 'good_fats'],
  coco: ['fiber', 'sat_fat'],
  frutas_secas: ['fiber', 'dried_fruit'],
  palmito: ['fiber', 'salt'],
  azeitona: ['good_fats', 'salt'],
  picles: ['low_sat_fat', 'salt'],
  // Feijões e leguminosas
  tofu: ['protein', 'low_sat_fat'],
  homus: ['fiber_protein', 'recipe'],
  falafel: ['fiber_protein', 'fried'],
  tutu: ['fiber_protein', 'recipe'],
  feijoada: ['fiber_protein', 'sat_fat', 'salt'],
  feijao_tropeiro: ['fiber_protein', 'sat_fat', 'salt'],
  baiao_de_dois: ['fiber_protein', 'recipe'],
  carne_vegetal: ['protein', 'salt'],
  // Cereais, pães, raízes e tubérculos
  pao_frances: ['refined'],
  pao_forma: ['refined'],
  pao_sirio: ['refined'],
  torrada: ['refined'],
  pao_de_queijo: ['sat_fat', 'salt'],
  pao_na_chapa: ['refined', 'some_sat_fat'],
  tapioca: ['refined'],
  pamonha: ['fiber', 'varies'],
  pipoca: ['whole', 'recipe'],
  mingau: ['varies'],
  granola: ['fiber', 'sugar'],
  muesli: ['whole', 'some_sugar'],
  cereal_matinal: ['sugar', 'refined'],
  barra_cereal: ['sugar'],
  pure: ['recipe'],
  farofa: ['recipe'],
  farinha_mandioca: ['dense'],
  broa: ['varies'],
  // Carnes, peixes e ovos
  frango_frito: ['protein', 'fried'],
  nuggets: ['fat', 'salt'],
  carne: ['protein', 'red_meat'],
  carne_moida: ['protein', 'red_meat'],
  porco: ['protein', 'red_meat'],
  cordeiro: ['protein', 'red_meat'],
  churrasco: ['protein', 'red_meat', 'sat_fat'],
  picanha: ['protein', 'red_meat', 'sat_fat'],
  costela: ['protein', 'red_meat', 'sat_fat'],
  cupim: ['protein', 'red_meat', 'sat_fat'],
  pato: ['protein', 'sat_fat'],
  torresmo: ['fried', 'sat_fat', 'salt'],
  bacon: ['cured', 'sat_fat'],
  linguica: ['cured', 'sat_fat'],
  salsicha: ['cured', 'sat_fat'],
  mortadela: ['cured', 'sat_fat'],
  salame: ['cured', 'sat_fat'],
  presunto: ['protein', 'cured'],
  peito_peru: ['protein', 'cured'],
  hamburguer_carne: ['protein', 'sat_fat', 'salt'],
  carne_seca: ['protein', 'salt'],
  peixe_frito: ['protein', 'fried'],
  sardinha: ['protein', 'good_fats', 'salt'],
  bacalhau: ['protein', 'salt'],
  ovo_frito: ['protein', 'fried'],
  omelete: ['protein', 'recipe'],
  kani: ['salt'],
  // Leite e derivados
  leite: ['calcium', 'some_sat_fat'],
  cafe_com_leite: ['calcium', 'some_sat_fat'],
  iogurte_natural: ['calcium'],
  iogurte: ['calcium', 'sugar'],
  bebida_lactea: ['sugar'],
  queijo: ['calcium', 'sat_fat', 'salt'],
  queijo_minas: ['calcium', 'sat_fat'],
  ricota: ['calcium', 'some_sat_fat'],
  requeijao: ['calcium', 'sat_fat', 'salt'],
  bebida_vegetal: ['low_sat_fat'],
  vitamina: ['fiber', 'calcium', 'some_sugar'],
  whey: ['protein'],
  // Castanhas e sementes
  castanhas: ['good_fats', 'fiber', 'dense'],
  amendoim: ['good_fats', 'fiber', 'dense'],
  pasta_amendoim: ['good_fats', 'dense'],
  sementes: ['good_fats', 'fiber'],
  // Bebidas
  cafe_acucar: ['some_sugar'],
  cafe_mel: ['some_sugar'],
  agua_coco: ['some_sugar'],
  kombucha: ['some_sugar'],
  suco_natural: ['juice'],
  refrigerante_zero: ['no_sugar', 'sweeteners'],
  cerveja_zero: ['some_sugar'],
  // Doces
  chocolate: ['sugar', 'sat_fat'],
  chocolate_amargo: ['sat_fat', 'some_sugar'],
  brigadeiro: ['sugar', 'sat_fat'],
  bolo: ['sugar', 'refined'],
  bolo_cobertura: ['sugar', 'sat_fat'],
  bolinho_industrializado: ['sugar', 'sat_fat'],
  biscoito_recheado: ['sugar', 'sat_fat'],
  biscoito_doce: ['sugar', 'refined'],
  cookie: ['sugar', 'sat_fat'],
  sorvete: ['sugar', 'sat_fat'],
  milkshake: ['sugar', 'sat_fat'],
  mousse: ['sugar', 'sat_fat'],
  torta_doce: ['sugar', 'sat_fat'],
  doce_de_leite: ['sugar', 'sat_fat'],
  alfajor: ['sugar', 'sat_fat'],
  churros: ['sugar', 'fried'],
  pao_doce: ['sugar', 'refined'],
  waffle: ['sugar', 'refined'],
  // Lanches, salgados e fast food
  coxinha: ['fried', 'salt'],
  pastel: ['fried', 'salt'],
  salgado_frito: ['fried', 'salt'],
  batata_frita: ['fried', 'salt'],
  mandioca_frita: ['fried', 'salt'],
  esfiha: ['refined', 'salt'],
  salgado_assado: ['refined', 'salt'],
  empada: ['sat_fat', 'salt'],
  hamburguer: ['sat_fat', 'salt'],
  cachorro_quente: ['cured', 'refined'],
  misto_quente: ['cured', 'sat_fat'],
  queijo_quente: ['sat_fat', 'salt'],
  pizza: ['refined', 'sat_fat', 'salt'],
  sanduiche_natural: ['homemade', 'refined'],
  sanduiche: ['refined', 'recipe'],
  salgadinho: ['fat', 'salt'],
  biscoito_salgado: ['refined', 'salt'],
  // Pratos e preparações
  sopa: ['homemade'],
  massa_molho: ['homemade', 'refined'],
  crepioca: ['protein', 'refined'],
  galinhada: ['homemade', 'recipe'],
  prato_feito: ['homemade', 'recipe'],
  cuscuz_paulista: ['homemade', 'recipe'],
  quibe_assado: ['protein', 'recipe'],
  sushi: ['protein', 'salt'],
  torta_salgada: ['refined', 'recipe'],
  estrogonofe: ['protein', 'sat_fat'],
  lasanha: ['sat_fat', 'salt'],
  risoto: ['recipe'],
  caldo_verde: ['homemade', 'cured'],
  ramen: ['salt'],
  escondidinho: ['recipe'],
  panqueca: ['refined', 'recipe'],
  arroz_carreteiro: ['protein', 'salt'],
  parmegiana: ['protein', 'recipe'],
  bobo: ['protein', 'sat_fat'],
  vatapa: ['recipe'],
  yakisoba: ['homemade', 'salt'],
  salada_maionese: ['fat'],
  sopa_pacote: ['salt'],
  miojo: ['salt', 'fat'],
  prato_congelado: ['salt'],
  // Gorduras, molhos e temperos
  azeite: ['good_fats', 'dense'],
  oleo: ['low_sat_fat', 'dense'],
  manteiga: ['sat_fat', 'dense'],
  margarina: ['fat'],
  maionese: ['fat', 'salt'],
  ketchup: ['sugar', 'salt'],
  mostarda: ['salt'],
  molho_tomate: ['low_sat_fat', 'salt'],
  molho: ['recipe'],
  shoyu: ['salt'],
  creme_de_leite: ['sat_fat'],
  leite_coco: ['sat_fat'],
  tempero_pronto: ['salt'],
  temperos: ['seasoning'],
  pate: ['sat_fat', 'salt'],
  sal: ['pure_salt'],
  adocante: ['sweeteners'],
};

const good = new Set<Reason>(GOOD_REASONS);
export const isGoodReason = (reason: Reason): reason is GoodReason => good.has(reason);

/** Os motivos da nota de um alimento da base: primeiro o que ajuda, depois o que pesa. */
export function foodReasons(food: ScoredFood): Reason[] {
  const own = (): Reason[] => {
    if (SWEETENER_IDS.has(food.id)) return ['almost_sugar'];
    const listed = REASONS[food.id];
    if (listed) return listed;
    if (food.tags?.includes('integral')) return ['whole'];
    return GROUP_REASONS[food.group] ?? [];
  };
  const reasons = own();
  return [
    ...reasons.filter(isGoodReason),
    ...(food.nova === 4 ? (['ultra'] as const) : []),
    ...reasons.filter((r) => !isGoodReason(r)),
  ];
}

/** Criado pela pessoa ao classificar: a nota é a da categoria, e não há motivos próprios. */
export const isCustomFood = (food: Food): boolean => 'custom' in food && food.custom === true;

/** A categoria escolhida pela pessoa; `undefined` se veio de um backup com outra combinação. */
export function classifiedAs(food: Food): ClassifyKey | undefined {
  return CLASSIFY_OPTIONS.find(
    (o) => o.group === food.group && o.grade === food.grade && o.nova === food.nova,
  )?.key;
}
