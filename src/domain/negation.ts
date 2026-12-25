import type { FoodIndex } from './foodIndex';
import {
  absentAt,
  absorbAt,
  foodEnd,
  GAP,
  isStopword,
  phraseAt,
  type Compiled,
  type Token,
} from './tokens';

/*
 * O que a pessoa disse que NÃO comeu.
 *
 * Uma negação vale do "não" até o fim do trecho, ou até algo dizer que o assunto mudou:
 * "mas", "só", um novo "comi", o fim da frase. Tudo o que está dentro dela sai do texto antes
 * da leitura dos alimentos: "não comi arroz nem feijão, só salada" vira só "salada".
 *
 * "Sem" e parecidos, que descrevem o alimento anterior ("hambúrguer sem queijo"), ficam com
 * `parser.ts`, que os mostra no nome do item.
 *
 * Na dúvida, o alimento fica: um item a mais aparece na tela e a pessoa tira; um item que
 * sumiu passa despercebido. Por isso a vírgula encerra a negação ("não comi arroz, feijão").
 */

interface Range {
  start: number;
  end: number;
}

export interface Eaten {
  tokens: Token[];
  /**
   * A negação ("not") ou o "sem" ("without") chegou ao fim do trecho e pode continuar no
   * próximo: "não comi arroz, feijão nem carne".
   */
  open?: 'not' | 'without';
  /** Alguma coisa foi negada. */
  negated: boolean;
  /** Só "não comi", sem dizer o quê: fala do trecho anterior ("feijão, não comi"). */
  bare: boolean;
}

/** O que uma negação alcança. */
interface Scope {
  end: number;
  /** Tem algum alimento. */
  food: boolean;
  /** Tem alguma coisa além de verbos e palavras de ligação. */
  content: boolean;
  /** A pessoa comeu, só que menos: "não comi muito arroz". */
  partial: boolean;
  /** "não comi", "não quis", e não só "não". */
  verb: boolean;
  /** O verbo é de refeição ("não almocei"). */
  meal: boolean;
}

/**
 * Tira do trecho o que não foi comido e deixa um separador no lugar. `continues`: o trecho
 * anterior acabou dentro de uma negação ("não comi nada, exceto arroz").
 */
export function dropNotEaten(
  tokens: Token[],
  index: FoodIndex,
  c: Compiled,
  continues = false,
): Eaten {
  return new NegationReader(tokens, index, c).read(continues);
}

class NegationReader {
  private readonly n: Compiled['negation'];
  private readonly keys: string[];
  /** Trechos que saem do texto. */
  private readonly removed: Range[] = [];
  /** Alimentos já lidos, fora das negações. */
  private readonly foods: Range[] = [];
  private open: Eaten['open'];
  private negated = false;
  private bare = false;

  constructor(
    private readonly tokens: Token[],
    private readonly index: FoodIndex,
    private readonly c: Compiled,
  ) {
    this.n = c.negation;
    this.keys = tokens.map((t) => index.baseKey(t.key));
  }

  read(continues: boolean): Eaten {
    let i = 0;
    while (i < this.tokens.length) {
      const except = continues && i === 0 && this.phrase(this.n.except, i);
      i =
        this.skip(i, this.phrase(this.n.exceptions, i) || except || 0) ??
        this.readInstead(i) ??
        this.readSwap(i) ??
        this.readAfter(i) ??
        this.readWithout(i) ??
        this.readNegation(i) ??
        this.readFood(i) ??
        i + 1;
    }
    return { tokens: this.kept(), open: this.open, negated: this.negated, bare: this.bare };
  }

  // Cada leitura devolve a próxima posição, ou `undefined` se não há nada seu em `i`.

  /** Tira palavras que não negam nada: "nada além de" em "nada além de arroz". */
  private skip(i: number, length: number): number | undefined {
    if (!length) return undefined;
    this.removed.push({ start: i, end: i + length });
    return i + length;
  }

  /** "em vez de arroz", "tudo menos arroz" */
  private readInstead(i: number): number | undefined {
    const length = this.phrase(this.n.insteadOf, i) || this.phrase(this.n.except, i);
    if (!length) return undefined;
    return this.drop(i, this.scope(i + length, this.isFirst(i), true).end);
  }

  /** "troquei o arroz por salada", "arroz trocado por salada", "Reis durch Salat ersetzt" */
  private readSwap(i: number): number | undefined {
    if (!this.n.swaps.verbs.has(this.norm(i))) return undefined;
    const isTo = (k: number) => this.n.swaps.to.has(this.norm(k));
    let to = i + 1;
    while (this.tokens[to] && !isTo(to) && !this.tokens[to - 1]!.stop) to = this.next(to);
    if (isTo(to) && to > i + 1) return this.drop(this.lead(i), to + 1);

    const pivot = isTo(to) ? to : this.tokens.findLastIndex((_, k) => k < i && isTo(k));
    const start = pivot < 0 ? undefined : this.foodBefore(Math.min(pivot, i), false);
    if (start === undefined) return undefined;
    this.drop(start, pivot + 1);
    this.open = undefined;
    this.skip(i, 1);
    return Math.max(i, pivot) + 1;
  }

  /** "Zucker weggelassen" */
  private readAfter(i: number): number | undefined {
    if (!this.n.after.has(this.norm(i))) return undefined;
    return this.drop(this.foodBefore(i, true) ?? this.lead(i), i + 1);
  }

  /** "sem queijo" descreve o alimento e fica no texto; "sem fome" sai. */
  private readWithout(i: number): number | undefined {
    const absent = absentAt(this.tokens, this.keys, i, this.index, this.c);
    if (absent) {
      this.open = absent >= this.tokens.length ? 'without' : undefined;
      this.negated = true;
      return absent;
    }
    const isWithout = this.c.withoutWords.has(this.norm(i));
    if (!isWithout || this.isVerb(i + 1) || !this.isFirst(i)) return undefined;
    let k = i + 1;
    while (this.tokens[k] && !this.tokens[k - 1]!.stop) {
      if (this.isSeparator(k) || this.isNumber(k) || this.isVerb(k) || this.foodAt(k)) break;
      k++;
    }
    return this.drop(i, k);
  }

  /** "não comi arroz", "sem comer arroz", "arroz não" */
  private readNegation(i: number): number | undefined {
    const { n, c } = this;
    const without = c.withoutWords.has(this.norm(i)) && this.isVerb(i + 1) ? 1 : 0;
    const length = this.phrase(n.words, i) || without;
    if (!length || this.foodAt(i)) return undefined;
    const next = i + length;
    if (this.isDetail(i, next)) return next + 1;
    const taste = this.tasteEnd(i, next);
    if (taste) return this.drop(i, taste);

    const scope = this.scope(next, this.isFirst(i));
    if (scope.partial && scope.food) {
      // "não comi muito arroz", "não gostei do bolo": comeu, então só a negação sai.
      this.removed.push({ start: this.lead(i), end: next });
      for (let k = next; k < scope.end; k = this.next(k)) {
        const word = this.word(k);
        if (n.partial.has(word) && !c.halves.has(word)) this.skip(k, 1);
      }
      return next;
    }
    const end = Math.max(scope.end, next);
    if (scope.partial && !scope.content) {
      // "não comi só arroz"
      this.removed.push({ start: this.lead(i), end });
      return end;
    }
    const empty = !scope.content && !scope.food && !scope.meal;
    const refersBack = empty && !n.nothing.has(this.norm(i));
    const start = refersBack ? this.foodBefore(i, scope.verb) : undefined;
    this.bare =
      empty &&
      scope.verb &&
      start === undefined &&
      end >= this.tokens.length &&
      this.isVerb(this.tokens.length - 1);
    return this.drop(start ?? this.lead(i), end);
  }

  private readFood(i: number): number | undefined {
    const end = this.foodAt(i);
    if (!end) return undefined;
    // "du riz mais pas de haricots"
    if (this.isBut(i) && this.phrase(this.n.words, i + 1)) return this.skip(i, 1);
    this.foods.push({ start: i, end });
    return end;
  }

  /**
   * Alcance da negação a partir de `from`. `list`: vale para todos os alimentos seguintes, e
   * não só para o primeiro. `instead`: depois de "em vez de", que acaba no próximo verbo.
   */
  private scope(from: number, list: boolean, instead = false): Scope {
    const { n, tokens } = this;
    const found = { food: false, content: false, partial: false, verb: false, meal: false };
    /** Há mais do que "não" antes do alimento: "não quis comer arroz". */
    let phrase = false;
    /** Um separador ou "nem" veio depois do último alimento. */
    let joined = true;
    let separated = false;
    let lastFoodEnd = -1;
    let contentEnd = -1;
    let k = from;
    for (; k < tokens.length; k++) {
      const stop = tokens[k - 1]?.stop;
      if (stop === 'sentence' || (stop && found.content)) break;

      // "não comi nada além de arroz", "não comi nada exceto arroz"
      const exception = this.phrase(n.exceptions, k);
      if (exception) return { ...found, food: false, content: true, end: k + exception };
      const except = this.phrase(n.except, k);
      if (except) return { ...found, content: true, end: k + except };

      const word = this.word(k);
      if (n.only.has(word)) {
        // "não comi só arroz" (comeu) ou "não comi arroz, só salada"
        if (!found.content) found.partial = true;
        break;
      }
      if (n.or.has(word)) {
        joined = true;
        found.content = false;
        continue;
      }
      if (this.phrase(n.insteadOf, k)) break;
      if (this.isBut(k)) return { ...found, content: true, end: k + 1 };
      if (n.ate.has(word)) {
        if (found.content || separated) break;
        phrase = found.verb = true;
        found.meal = n.meals.has(word);
        continue;
      }
      if (n.verbs.has(word)) {
        if (instead && found.content) break;
        phrase = found.verb = true;
        continue;
      }
      if (n.partial.has(word)) {
        // "não comi muito arroz", "não comi o arroz todo", mas não "arroz com muito queijo"
        if (!found.food || k === lastFoodEnd) found.partial = true;
        continue;
      }
      if (this.isSeparator(k)) {
        // "nada de doce e uma fruta"
        const several = phrase || (list && !this.isNumber(k + 1));
        if (found.food && !several) break;
        joined = separated = true;
        continue;
      }
      const end = this.foodAt(k);
      if (!end && this.phrase(n.words, k)) {
        // "não comi pão e não bebi café" são duas negações; "não comi nada", uma só.
        if (found.content) break;
        found.content = true;
        continue;
      }
      if (contentEnd === k && this.isWithin(k)) break;
      if (end) {
        // "em vez de arroz salada", "salada e não arroz e feijão"
        if (found.food && !joined && !phrase) break;
        found.food = found.content = true;
        joined = false;
        lastFoodEnd = contentEnd = this.flavorEnd(k, end);
        k = lastFoodEnd - 1;
        continue;
      }
      if (isStopword(tokens[k]!, this.c) || this.isNumber(k)) continue;
      if (!found.content) phrase = true;
      found.content = true;
      contentEnd = k + 1;
    }
    return { ...found, end: k };
  }

  /** Começo do alimento anterior, com a quantidade e os detalhes: "2 pães não comi". */
  private foodBefore(i: number, wholeList: boolean): number | undefined {
    const { foods, n, tokens } = this;
    let at = foods.findLastIndex((food) => food.end <= i);
    const last = foods[at];
    if (!last || !this.sameClause(last.end, i)) return undefined;
    // "bolo de cenoura não": o sabor vai junto.
    const isFlavor = () => {
      const between = tokens.slice(foods[at - 1]?.end ?? 0, foods[at]!.start);
      return at > 0 && between.length > 0 && between.every((t) => this.c.ofWords.has(t.norm));
    };
    while (isFlavor()) at--;
    const startOf = (position: number) => {
      const from = foods[position - 1]?.end ?? 0;
      let { start } = foods[position]!;
      while (start > from && !tokens[start - 1]!.stop) {
        if (this.isSeparator(start - 1) || this.isVerb(start - 1)) break;
        start--;
      }
      return start;
    };
    const single = startOf(at);
    if (!wholeList) return single;
    // "arroz e feijão não comi": a lista toda, se nenhum "comi" veio antes dela.
    let start = single;
    while (at > 0 && this.isSeparator(start - 1) && !n.but.has(this.norm(start - 1))) {
      const previous = foods[at - 1]!;
      if (previous.end !== start - 1 || tokens[previous.end - 1]!.stop) break;
      at--;
      start = startOf(at);
    }
    return n.ate.has(this.norm(start - 1)) ? single : start;
  }

  /** Começo da negação, com as palavras soltas antes dela: "acho que não comi arroz". */
  private lead(i: number): number {
    const lastFood = this.foods.at(-1)?.end ?? 0;
    const from = Math.max(lastFood, this.removed.at(-1)?.end ?? 0);
    let start = i;
    while (start > from && !this.isSeparator(start - 1) && !this.tokens[start - 1]!.stop) {
      if (this.n.ate.has(this.norm(start - 1))) return i;
      start--;
    }
    return start > 0 && start === lastFood ? i : start;
  }

  private drop(start: number, end: number): number {
    this.removed.push({ start, end });
    while (this.foods.length && this.foods.at(-1)!.start >= start) this.foods.pop();
    this.open = end >= this.tokens.length ? 'not' : undefined;
    this.negated = true;
    return end;
  }

  private kept(): Token[] {
    if (!this.removed.length) return this.tokens;
    const out: Token[] = [];
    let at = 0;
    for (const { start, end } of this.removed.sort((a, b) => a.start - b.start)) {
      if (start > at) out.push(...this.tokens.slice(at, start));
      if (end > at) out.push(GAP);
      at = Math.max(at, end);
    }
    return [...out, ...this.tokens.slice(at)];
  }

  private norm(k: number): string {
    return this.tokens[k]?.norm ?? '';
  }

  /** A palavra em `k`, ou vazio dentro de um nome: "whole" em "whole grain bread" não conta. */
  private word(k: number): string {
    return this.next(k) > k + 1 ? '' : this.norm(k);
  }

  private phrase(phrases: string[][], k: number): number {
    return phraseAt(phrases, this.tokens, k);
  }

  /** Fim do alimento que começa em `k`. */
  private foodAt(k: number): number | undefined {
    return foodEnd(this.tokens, this.keys, k, this.index, this.c);
  }

  /** Próxima posição, sem parar no meio de um nome. */
  private next(k: number): number {
    return this.foodAt(k) ?? k + 1;
  }

  /** Fim do alimento com o sabor: "bolo de cenoura". */
  private flavorEnd(k: number, end: number): number {
    if (this.n.within.has(this.norm(end))) return end;
    if (!this.index.matchAt(this.keys, k)?.term.food.absorbs) return end;
    return absorbAt(this.tokens, end, this.index, this.c)?.end ?? end;
  }

  private isSeparator(k: number): boolean {
    return this.c.separators.has(this.norm(k));
  }

  private isVerb(k: number): boolean {
    return this.n.verbs.has(this.norm(k));
  }

  private isNumber(k: number): boolean {
    return !!this.tokens[k]?.isNumber || this.norm(k) in this.c.rules.numberWords;
  }

  /** Em francês, "mais" sem trema é "mas"… ou milho, depois de "de": "pas de mais". */
  private isBut(k: number): boolean {
    if (!this.n.but.has(this.norm(k))) return false;
    if (this.isSeparator(k)) return true;
    const typed = this.tokens[k]!.raw.toLowerCase();
    return typed === this.norm(k) && !this.c.ofWords.has(this.norm(k - 1));
  }

  /** "não pus açúcar no café": o café foi tomado. */
  private isWithin(k: number): boolean {
    if (!this.n.within.has(this.norm(k))) return false;
    let next = k + 1;
    while (
      this.tokens[next] &&
      isStopword(this.tokens[next]!, this.c) &&
      !this.isSeparator(next) &&
      !this.foodAt(next)
    ) {
      next++;
    }
    return !!this.foodAt(next);
  }

  /** "leite não integral": um detalhe do alimento, que continua no nome. */
  private isDetail(i: number, next: number): boolean {
    const token = this.tokens[next];
    if (!token || this.foods.at(-1)?.end !== i || this.tokens[i - 1]!.stop) return false;
    return !(
      isStopword(token, this.c) ||
      this.isSeparator(next) ||
      this.isNumber(next) ||
      this.n.partial.has(token.norm) ||
      this.phrase(this.n.words, next) ||
      this.foodAt(next)
    );
  }

  /** Fim de "não muito doce" em "café não muito doce": também um detalhe, e não um doce. */
  private tasteEnd(i: number, next: number): number | undefined {
    if (this.foods.at(-1)?.end !== i || this.tokens[i - 1]!.stop) return undefined;
    let k = next;
    while (this.n.partial.has(this.norm(k))) k++;
    return this.c.adjectives.has(this.norm(k)) ? k + 1 : undefined;
  }

  /**
   * Nenhum alimento antes, nesta frase: a negação vale para a lista toda. Em "salada e não
   * arroz e suco" ela vale só para o arroz.
   */
  private isFirst(i: number): boolean {
    const last = this.foods.at(-1);
    if (!last) return true;
    return this.tokens.slice(last.end - 1, i).some((t) => !!t.stop || this.n.but.has(t.norm));
  }

  /** Entre `from` e `to` a frase continua, sem separador nem ponto final. */
  private sameClause(from: number, to: number): boolean {
    if (this.tokens[from - 1]?.stop) return false;
    return !this.tokens.slice(from, to).some((t) => !!t.stop || this.c.separators.has(t.norm));
  }
}

/**
 * Quantos trechos separados por vírgula ainda são da negação aberta: em "não comi arroz,
 * feijão nem carne" a lista só acaba no "nem". Sem ele, a vírgula encerra a negação.
 */
export function stillNegated(segments: Token[][], index: FoodIndex, c: Compiled): number {
  const n = c.negation;
  for (const [i, tokens] of segments.entries()) {
    const keys = tokens.map((t) => index.baseKey(t.key));
    let ends = false;
    for (let k = 0; k < tokens.length; k++) {
      // O "o" de "filet-o-fish" faz parte do nome.
      const end = foodEnd(tokens, keys, k, index, c);
      if (end) {
        k = end - 1;
        continue;
      }
      const { norm } = tokens[k]!;
      if (n.or.has(norm)) ends = true;
      else if (n.ate.has(norm) || n.only.has(norm) || n.but.has(norm)) return 0;
      else if (phraseAt(n.words, tokens, k)) return 0;
    }
    if (ends) return i + 1;
    if (!tokens.length) return 0;
  }
  return 0;
}
