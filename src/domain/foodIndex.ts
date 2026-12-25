import { localizedFoods } from './foods';
import { LANGUAGE_RULES } from './lang';
import type { Language } from './language';
import { capitalizeFirst, foodKey, normalize } from './text';
import type { Food } from './types';
import { Vocabulary, type SimilarWord } from './typos';

/** Um nome pelo qual um alimento é reconhecido (o nome principal ou um apelido). */
export interface FoodTerm {
  food: Food;
  /** Texto como deve aparecer na tela, ex.: "Coca-cola". */
  text: string;
  /** Chave de comparação (sem acentos e no singular), ex.: "coca cola". */
  key: string;
  /** Texto normalizado sem singularizar, usado na busca por prefixo. */
  normalized: string;
  isName: boolean;
}

export interface FoodSuggestion {
  food: Food;
  /** Texto que casou com a busca (nome ou apelido). */
  text: string;
}

export interface FoodMatch {
  term: FoodTerm;
  /** Quantidade de palavras consumidas. */
  length: number;
}

/**
 * Índice de busca dos alimentos (base do app no idioma escolhido + alimentos
 * personalizados). Alimentos personalizados têm prioridade em caso de nomes repetidos.
 */
export class FoodIndex {
  readonly foods: Food[];
  private readonly byId = new Map<string, Food>();
  private readonly byKey = new Map<string, FoodTerm>();
  private readonly terms: FoodTerm[] = [];
  readonly maxTermLength: number;
  /** Palavras que aparecem em algum nome de alimento. */
  private readonly words = new Set<string>();
  /** Montados só quando aparece uma palavra desconhecida. */
  private vocabulary?: Vocabulary;
  private joined?: Map<string, FoodTerm>;
  private readonly singularize: (word: string) => string;

  constructor(
    customFoods: Food[] = [],
    readonly language: Language = 'pt',
    builtinFoods: Food[] = localizedFoods(language),
  ) {
    this.singularize = LANGUAGE_RULES[language].singularize;
    this.foods = [...customFoods, ...builtinFoods];
    let maxLength = 1;
    for (const food of this.foods) {
      if (this.byId.has(food.id)) continue;
      this.byId.set(food.id, food);
      const texts = [food.name, ...(food.aliases ?? [])];
      texts.forEach((text, i) => {
        const key = foodKey(text, this.singularize);
        if (!key || this.byKey.has(key)) return;
        const term: FoodTerm = { food, text, key, normalized: normalize(text), isName: i === 0 };
        this.byKey.set(key, term);
        this.terms.push(term);
        const words = key.split(' ');
        for (const word of words) this.words.add(word);
        maxLength = Math.max(maxLength, words.length);
      });
    }
    this.maxTermLength = maxLength;
  }

  get(id: string | undefined): Food | undefined {
    return id ? this.byId.get(id) : undefined;
  }

  /** Procura o nome exato (já convertido em chave, ver `foodKey`). */
  lookupKey(key: string): FoodTerm | undefined {
    return this.byKey.get(key);
  }

  /** Procura o nome exato, ignorando acentos, maiúsculas e plural. */
  lookup(text: string): FoodTerm | undefined {
    return this.byKey.get(foodKey(text, this.singularize));
  }

  /** Alimento de um item salvo; se ele não existe mais, procura de novo pelo nome. */
  resolveId(name: string, id: string | undefined): string | undefined {
    return this.get(id) ? id : (this.lookup(name)?.food.id ?? id);
  }

  /** Palavras de alimentos parecidas com uma palavra desconhecida, da mais para a menos parecida. */
  similarWords(word: string, extra = 0): SimilarWord[] {
    const vocabulary = this.getVocabulary();
    const similar = vocabulary.similar(word, extra);
    if (similar.length) return similar;
    // Diminutivo escrito errado: "arrosinho" → "arros" → arroz.
    const forms = LANGUAGE_RULES[this.language].baseForms?.(normalize(word)) ?? [];
    return forms
      .flatMap((form) => vocabulary.similar(form))
      .filter(({ cost }) => cost <= 0.5)
      .sort((a, b) => a.cost - b.cost || a.letters - b.letters);
  }

  private getVocabulary(): Vocabulary {
    if (!this.vocabulary) {
      const rules = LANGUAGE_RULES[this.language];
      this.vocabulary = new Vocabulary(rules);
      for (const term of this.terms) this.vocabulary.add(term.text);
      // Unidades e palavras de ligação também são escritas com erro ("xicra", "almosso").
      for (const known of [...rules.units, ...rules.stopwords]) this.vocabulary.add(known);
    }
    return this.vocabulary;
  }

  /** A palavra aparece em algum nome de alimento? */
  hasWord(key: string): boolean {
    return this.words.has(key);
  }

  /** Nome escrito sem os espaços: "paodequeijo", "cocacola". */
  lookupJoined(key: string): FoodTerm | undefined {
    if (!this.joined) {
      this.joined = new Map();
      for (const term of this.terms) {
        const joined = term.key.replace(/ /g, '');
        if (joined.length >= 6 && joined !== term.key && !this.joined.has(joined)) {
          this.joined.set(joined, term);
        }
      }
    }
    return this.joined.get(key);
  }

  /** Troca um diminutivo desconhecido pelo alimento: "arrozinho" → "arroz" (mas "coxinha" fica). */
  baseKey(key: string): string {
    if (this.words.has(key)) return key;
    const forms = LANGUAGE_RULES[this.language].baseForms?.(key) ?? [];
    return forms.find((form) => this.byKey.has(form)) ?? key;
  }

  /** Maior nome conhecido que começa na posição `start` da lista de chaves de palavras. */
  matchAt(keys: string[], start: number): FoodMatch | undefined {
    const max = Math.min(this.maxTermLength, keys.length - start);
    for (let length = max; length >= 1; length--) {
      const term = this.byKey.get(keys.slice(start, start + length).join(' '));
      if (term) return { term, length };
    }
    return undefined;
  }

  /**
   * Alimento pela última parte de uma palavra composta, já normalizada:
   * "ziegenkase" → Käse, "krautertee" → Tee, "himbeeren" → Beere. A regra de
   * plural vale para cada final testado, porque ela muda a palavra inteira de
   * outro jeito ("ziegenkase" → "ziegenkas"). A parte final precisa ter ao menos
   * 3 letras e sobrar ao menos 3 antes dela; ganha o final mais longo.
   */
  matchSuffix(word: string): FoodTerm | undefined {
    for (let cut = 3; cut <= word.length - 3; cut++) {
      const term = this.byKey.get(this.singularize(word.slice(cut)));
      if (term && !term.key.includes(' ')) return term;
    }
    return undefined;
  }

  /**
   * Sugestões para o campo de busca. `usage` (id → nº de vezes registrado)
   * dá preferência aos alimentos que a pessoa costuma comer.
   */
  search(
    query: string,
    { limit = 8, usage }: { limit?: number; usage?: Map<string, number> } = {},
  ): FoodSuggestion[] {
    const normalized = normalize(query);
    if (!normalized) return [];
    const key = foodKey(query, this.singularize);
    const best = new Map<string, { term: FoodTerm; score: number }>();

    for (const term of this.terms) {
      const score = scoreTerm(term, normalized, key);
      if (score <= 0) continue;
      const boosted =
        score + Math.min(25, (usage?.get(term.food.id) ?? 0) * 3) + (term.isName ? 1 : 0);
      const current = best.get(term.food.id);
      if (!current || boosted > current.score) best.set(term.food.id, { term, score: boosted });
    }

    // Quase nada com essa grafia: completa com nomes parecidos, sempre depois dos exatos.
    if (best.size < Math.min(3, limit)) {
      for (const [id, { term, score }] of this.searchSimilar(normalized, usage)) {
        if (!best.has(id)) best.set(id, { term, score: score - 1000 });
      }
    }

    return [...best.values()]
      .sort((a, b) => b.score - a.score || a.term.text.length - b.term.text.length)
      .slice(0, limit)
      .map(({ term }) => ({ food: term.food, text: capitalizeFirst(term.text) }));
  }

  /** Nomes em que cada palavra digitada se parece com alguma, contando a última como incompleta. */
  private searchSimilar(normalized: string, usage?: Map<string, number>) {
    const found = new Map<string, { term: FoodTerm; score: number }>();
    const typed = normalized.split(' ');
    const vocabulary = this.getVocabulary();
    const options = typed.map((word, i) => {
      if (i === typed.length - 1) {
        const starting = vocabulary.starting(word);
        for (const key of this.words) if (key.startsWith(word)) starting.set(key, 0);
        return starting;
      }
      const key = this.singularize(word);
      if (this.words.has(key)) return new Map([[key, 0]]);
      return new Map(vocabulary.similar(word).map((similar) => [similar.key, similar.cost]));
    });
    if (options.some((words) => !words.size)) return found;

    for (const term of this.terms) {
      const words = term.key.split(' ');
      let cost = 0;
      for (const option of options) {
        let least = Infinity;
        for (const word of words) least = Math.min(least, option.get(word) ?? Infinity);
        cost += least;
        if (cost === Infinity) break;
      }
      if (cost === Infinity) continue;
      const score =
        60 -
        cost * 20 -
        (options[0]!.has(words[0]!) ? 0 : 15) -
        Math.min(10, (term.normalized.length - normalized.length) * 0.5) +
        Math.min(10, (usage?.get(term.food.id) ?? 0) * 3) +
        (term.isName ? 1 : 0);
      const current = found.get(term.food.id);
      if (!current || score > current.score) found.set(term.food.id, { term, score });
    }
    return found;
  }
}

function scoreTerm(term: FoodTerm, normalized: string, key: string): number {
  if (term.key === key || term.normalized === normalized) return 100;
  if (term.normalized.startsWith(normalized) || term.key.startsWith(key)) {
    return 80 - Math.min(20, (term.normalized.length - normalized.length) * 0.5);
  }
  if (term.normalized.includes(` ${normalized}`)) return 60;
  if (normalized.length >= 3 && term.normalized.includes(normalized)) return 40;
  return 0;
}

const defaultIndexes = new Map<Language, FoodIndex>();

/** Índice somente com a base do app (sem alimentos personalizados). */
export function getDefaultFoodIndex(language: Language = 'pt'): FoodIndex {
  let index = defaultIndexes.get(language);
  if (!index) {
    index = new FoodIndex([], language);
    defaultIndexes.set(language, index);
  }
  return index;
}
