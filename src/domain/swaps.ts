import { diffDays, type Clock } from './dates';
import type { FoodIndex } from './foodIndex';
import { SWEETENER_IDS, isScored } from './groups';
import type { Period } from './periods';
import { computeScore, scorePeriod, type ScoreDay } from './scoring';
import type { Food, Grade, Meal, ScoredFood, ScoredGroup } from './types';

/*
 * Trocas inteligentes: o que a pessoa repetiu na semana e dá para trocar por algo que
 * cumpre o mesmo papel (o lanche por outro lanche, a bebida por outra bebida). O ganho
 * não é uma estimativa solta: é a própria nota refeita com a troca.
 */

/** Uma vez na semana não é hábito, e não precisa de sugestão. */
export const SWAP_MIN_TIMES = 2;
/** Por menos que isto, a sugestão só incomoda. */
const MIN_GAIN = 2;
const MAX_SWAPS = 3;
/** Alternativas mostradas em cada troca. */
const MAX_OPTIONS = 3;

/** Alternativas de cada alimento, da mais indicada para a menos. Todas têm nota melhor. */
export const SWAPS: Record<string, string[]> = {
  // Bebidas
  refrigerante: ['agua', 'cha', 'agua_coco'],
  refrigerante_zero: ['agua', 'cha'],
  suco_caixinha: ['fruta', 'agua', 'suco_natural'],
  suco_po: ['agua', 'fruta', 'suco_natural'],
  suco_acucar: ['fruta', 'agua', 'suco_natural'],
  cha_gelado: ['cha', 'agua'],
  energetico: ['cafe', 'cha', 'agua'],
  isotonico: ['agua', 'agua_coco'],
  achocolatado: ['cafe_com_leite', 'vitamina', 'leite'],
  caldo_cana: ['agua_coco', 'suco_natural'],
  cappuccino: ['cafe_com_leite', 'cafe'],
  bubble_tea: ['cha', 'vitamina'],
  cafe_acucar: ['cafe', 'cafe_com_leite'],
  cafe_mel: ['cafe', 'cafe_com_leite'],
  cerveja: ['cerveja_zero', 'agua'],
  // Pães, biscoitos e café da manhã
  pao_forma: ['pao_integral', 'pao_frances'],
  pao_de_queijo: ['tapioca', 'pao_integral', 'pao_frances'],
  pao_doce: ['pao_integral', 'fruta'],
  waffle: ['aveia', 'pao_integral'],
  cereal_matinal: ['aveia', 'muesli', 'fruta'],
  granola: ['aveia', 'muesli'],
  barra_cereal: ['castanhas', 'fruta', 'frutas_secas'],
  iogurte: ['iogurte_natural'],
  bebida_lactea: ['iogurte_natural', 'vitamina'],
  requeijao: ['ricota', 'queijo_minas', 'homus'],
  queijo: ['queijo_minas', 'ricota', 'ovo'],
  manteiga: ['azeite', 'ricota'],
  margarina: ['azeite', 'ricota'],
  pate: ['homus', 'ricota', 'atum'],
  geleia: ['fruta', 'pasta_amendoim'],
  // Doces e lanches
  chocolate: ['fruta', 'frutas_secas', 'chocolate_amargo'],
  biscoito_recheado: ['fruta', 'castanhas', 'pipoca'],
  biscoito_doce: ['fruta', 'castanhas', 'pipoca'],
  sorvete: ['iogurte_natural', 'salada_frutas'],
  milkshake: ['vitamina', 'iogurte_natural'],
  acai_tigela: ['polpa_acai', 'salada_frutas', 'vitamina'],
  gelatina: ['salada_frutas', 'iogurte_natural'],
  salgadinho: ['pipoca', 'castanhas', 'amendoim'],
  biscoito_salgado: ['pipoca', 'torrada_integral', 'castanhas'],
  coxinha: ['sanduiche_natural', 'salgado_assado'],
  pastel: ['sanduiche_natural', 'salgado_assado'],
  empada: ['sanduiche_natural', 'salgado_assado'],
  salgado_frito: ['sanduiche_natural', 'salgado_assado'],
  hamburguer: ['sanduiche_natural', 'prato_feito'],
  cachorro_quente: ['sanduiche_natural', 'prato_feito'],
  misto_quente: ['sanduiche_natural', 'ovo_mexido'],
  queijo_quente: ['sanduiche_natural', 'ovo_mexido'],
  pizza: ['massa_molho', 'omelete', 'sanduiche_natural'],
  batata_frita: ['batata', 'batata_doce', 'mandioca'],
  mandioca_frita: ['mandioca', 'batata'],
  // Carnes e embutidos
  nuggets: ['frango', 'peixe', 'ovo'],
  linguica: ['frango', 'carne', 'ovo'],
  salsicha: ['frango', 'carne_moida', 'ovo'],
  hamburguer_carne: ['carne_moida', 'frango'],
  bacon: ['ovo', 'frango'],
  presunto: ['ovo', 'frango', 'atum'],
  mortadela: ['ovo', 'frango', 'atum'],
  salame: ['ovo', 'frango', 'atum'],
  peito_peru: ['frango', 'ovo'],
  torresmo: ['carne', 'frango'],
  costela: ['carne', 'frango', 'peixe'],
  cupim: ['carne', 'frango', 'peixe'],
  kani: ['peixe', 'atum'],
  // Pratos e molhos
  miojo: ['massa_molho', 'sopa'],
  sopa_pacote: ['sopa'],
  prato_congelado: ['prato_feito', 'massa_molho', 'sopa'],
  maionese: ['azeite', 'homus'],
  ketchup: ['molho_tomate'],
  creme_de_leite: ['iogurte_natural'],
  tempero_pronto: ['temperos'],
};

/** Para os outros alimentos do grupo com nota D ou E, inclusive os que a pessoa classificou. */
export const GROUP_SWAPS: Partial<Record<ScoredGroup, string[]>> = {
  doces: ['fruta', 'iogurte_natural', 'frutas_secas'],
  bebidas_adocadas: ['agua', 'cha', 'fruta'],
};

/** Adoçar não tem um "outro alimento" no lugar: aqui o caminho é usar menos. */
const WITHOUT_SWAP = SWEETENER_IDS;
/** Todo mundo conhece, mesmo que nunca tenha registrado. */
const ALWAYS_FAMILIAR = new Set(['agua', 'fruta']);
const POOR = new Set<Grade>(['D', 'E']);

export interface Swap {
  from: ScoredFood;
  /** Quantas vezes apareceu no período. */
  times: number;
  /** A primeira é a usada no cálculo do ganho. */
  options: ScoredFood[];
  /** Pontos a mais na nota do período, trocando todas as vezes. */
  gain: number;
}

export interface SwapPlan {
  swaps: Swap[];
  score: number;
  /** A nota com todas as trocas juntas. */
  scoreWithAll: number;
}

const optionIds = (food: ScoredFood): string[] => {
  if (WITHOUT_SWAP.has(food.id)) return [];
  return SWAPS[food.id] ?? (POOR.has(food.grade) ? (GROUP_SWAPS[food.group] ?? []) : []);
};

const isScoredFood = (food: Food | undefined): food is ScoredFood => !!food && isScored(food);

/** Alternativas de um alimento, na ordem da tabela, para quem quer variar. */
export const swapOptions = (food: ScoredFood, index: FoodIndex): ScoredFood[] =>
  optionIds(food)
    .map((id) => index.get(id))
    .filter(isScoredFood)
    .slice(0, MAX_OPTIONS);

/** Os mesmos dias com um alimento no lugar de outro, sempre numa porção comum. */
const swapIn = (days: ScoreDay[], from: ScoredFood, to: ScoredFood): ScoreDay[] =>
  days.map((day) => ({
    ...day,
    meals: day.meals.map((meal) => ({
      ...meal,
      items: meal.items.map((item) => (item.food?.id === from.id ? { food: to } : item)),
    })),
  }));

/**
 * As trocas que mais mudariam a nota do período, entre o que se repetiu nele. `null` se
 * não houver nenhuma que valha a pena. `meals` pode ter refeições de qualquer data: elas
 * dizem o que a pessoa já come, para sugerir primeiro algo que faz parte da vida dela.
 */
export function findSwaps(
  meals: Meal[],
  index: FoodIndex,
  period: Period,
  clock?: Clock,
): SwapPlan | null {
  const days = scorePeriod(meals, index, period, clock);
  const total = (list: ScoreDay[]) => computeScore(list)?.total ?? 0;
  const score = total(days);

  const known = new Set(ALWAYS_FAMILIAR);
  for (const { items } of meals) for (const { foodId } of items) if (foodId) known.add(foodId);

  const times = new Map<string, number>();
  for (const { food } of days.flatMap((d) => d.meals).flatMap((m) => m.items)) {
    if (food) times.set(food.id, (times.get(food.id) ?? 0) + 1);
  }

  const swaps = [...times]
    .flatMap(([id, count]): Swap[] => {
      const from = index.get(id);
      if (count < SWAP_MIN_TIMES || !isScoredFood(from)) return [];
      const options = optionIds(from)
        .map((option) => index.get(option))
        .filter(isScoredFood)
        .sort((a, b) => Number(known.has(b.id)) - Number(known.has(a.id)))
        .slice(0, MAX_OPTIONS);
      if (!options.length) return [];
      return [
        { from, times: count, options, gain: total(swapIn(days, from, options[0]!)) - score },
      ];
    })
    .filter((swap) => swap.gain >= MIN_GAIN)
    .sort((a, b) => b.gain - a.gain || b.times - a.times)
    .slice(0, MAX_SWAPS);
  if (!swaps.length) return null;

  const all = swaps.reduce((list, { from, options }) => swapIn(list, from, options[0]!), days);
  return { swaps, score, scoreWithAll: total(all) };
}

/** Dia sim, dia não, a dica da tela inicial dá lugar a uma das trocas da semana. */
export function swapOfTheDay(plan: SwapPlan | null, today: string): Swap | undefined {
  const day = Math.abs(diffDays('2026-01-01', today));
  if (!plan || day % 2 === 0) return undefined;
  return plan.swaps[((day - 1) / 2) % plan.swaps.length];
}
