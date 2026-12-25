import type { FoodIndex } from './foodIndex';
import { isStopword, phraseAt, type Compiled, type Token } from './tokens';

export interface QuantityMatch {
  text: string;
  end: number;
}

interface Amount {
  text: string;
  end: number;
  /** Parte de alguma coisa, que aceita "de um" depois: "metade de um", "1/4 de", "half an". */
  part?: boolean;
  /** Metade por extenso: antes de uma medida com artigo, é escrita em números. */
  half?: boolean;
}

const isInteger = (text: string) => /^\d+$/.test(text);
/** 3 → "1 1/2": metade de um número. */
const halfOf = (value: number) =>
  value % 2 === 0 ? `${value / 2}` : value === 1 ? '1/2' : `${(value - 1) / 2} 1/2`;

/** "2", "1 1/2", "meia", "metade", "um quarto", "um par", "2 e meia". */
function amountAt(
  tokens: Token[],
  i: number,
  c: Compiled,
  isUnit: (k: number) => boolean,
  foodLength: (k: number) => number,
): Amount | undefined {
  const first = tokens[i];
  if (!first) return undefined;
  if (c.halves.has(first.norm)) {
    // "metade", "Hälfte"
    const text = c.rules.language === 'de' ? first.raw : first.raw.toLowerCase();
    return { text, end: i + 1, part: true, half: true };
  }
  const word = first.isNumber ? undefined : c.rules.numberWords[first.norm];
  if (!first.isNumber && word === undefined) {
    // "quarto de frango", sem o "um"
    const part = c.parts.get(first.norm);
    const of = tokens[i + 1];
    if (!part || c.units.has(first.norm) || !of || !c.ofWords.has(of.norm)) return undefined;
    const article = tokens[i + 2] && isStopword(tokens[i + 2]!, c) ? 1 : 0;
    const one = c.rules.numberWords[tokens[i + 2]?.norm ?? ''] === '1' ? 1 : article;
    return foodLength(i + 2) || foodLength(i + 2 + one)
      ? { text: `1/${part}`, end: i + 1, part: true }
      : undefined;
  }
  if (word === '') return { text: first.raw.toLowerCase(), end: i + 1, part: true, half: true };

  const text = first.isNumber ? first.raw : word!;
  const next = tokens[i + 1];
  if (!isInteger(text) || !next) {
    return { text, end: i + 1, ...(text.includes('/') ? { part: true } : {}) };
  }
  if (next.isNumber && next.raw.includes('/')) return { text: `${text} ${next.raw}`, end: i + 2 };

  const value = Number(text);
  const divisor = c.parts.get(next.norm) ?? (c.halves.has(next.norm) ? 2 : undefined);
  // "ein Viertel Wein" é uma medida; "drei viertel Tasse" é uma fração.
  const isPart = !c.units.has(next.norm) || value > 1 || isUnit(i + 2);
  // "a quarter pounder" é um hambúrguer.
  if (divisor && isPart && foodLength(i + 1) <= 1) {
    const whole = value % divisor === 0;
    return { text: whole ? `${value / divisor}` : `${text}/${divisor}`, end: i + 2, part: true };
  }
  if (value === 1 && c.pairs.has(next.norm)) return { text: '2', end: i + 2 };
  const half = phraseAt(c.andHalf, tokens, i + 1);
  if (half && tokens[i + 1 + half]) return { text: `${text} 1/2`, end: i + 1 + half };
  return { text, end: i + 1 };
}

/** Lê uma quantidade: "2", "2 fatias de", "meia xícara de", "a cup of", "metade de um", "100 g". */
export function quantityAt(
  tokens: Token[],
  keys: string[],
  i: number,
  index: FoodIndex,
  c: Compiled,
): QuantityMatch | undefined {
  const foodLength = (k: number) => index.matchAt(keys, k)?.length ?? 0;
  // A unidade não pode ser o começo do nome de um alimento ("un pot-au-feu", "un carré frais").
  const isUnit = (k: number) => {
    const unit = tokens[k];
    if (!unit || unit.isNumber || !(c.units.has(unit.norm) || c.units.has(unit.key))) return false;
    return foodLength(k) <= 1;
  };
  const amount = amountAt(tokens, i, c, isUnit, foodLength);
  if (!amount) return undefined;
  let { text, end } = amount;

  if (amount.part) {
    // "metade de um abacate", "3/4 de xícara", "half of the pizza", "la moitié d'une tasse"
    let k = end;
    let whole = 1;
    for (; k < end + 3 && tokens[k]; k++) {
      const t = tokens[k]!;
      const number = t.isNumber ? t.raw : c.rules.numberWords[t.norm];
      if (number !== undefined) {
        // "metade de 3", mas não "halb acht" (7h30)
        if (!isInteger(number) || (number !== '1' && (!amount.half || k === end))) break;
        whole = Number(number);
        k++;
        break;
      }
      const skip = isStopword(t, c) && !isUnit(k) && !c.separators.has(t.norm);
      if (!skip || c.negation.verbs.has(t.norm) || index.matchAt(keys, k)) break;
    }
    if (k > end && tokens[k] && !c.separators.has(tokens[k]!.norm)) {
      if (whole > 1) text = halfOf(whole);
      else if (amount.half && isUnit(k)) text = '1/2';
      end = k;
    }
  }

  const unit = tokens[end];
  if (unit && isUnit(end)) {
    // Em alemão os substantivos (unidades incluídas) começam com maiúscula: "2 Scheiben".
    const lower = (raw: string) => (c.rules.language === 'de' ? raw : raw.toLowerCase());
    const parts = [lower(unit.raw)];
    end++;
    // "colher de sopa", "cuillère à soupe"
    const joiner = tokens[end];
    const kind = tokens[end + 1];
    if (
      c.complements?.units.has(unit.norm) &&
      joiner &&
      kind &&
      c.complements.joiners.has(joiner.norm) &&
      c.complements.kinds.has(kind.norm)
    ) {
      parts.push(lower(joiner.raw), lower(kind.raw));
      end += 2;
    }
    // "uma xícara e meia de arroz"
    const half = isInteger(text) ? phraseAt(c.andHalf, tokens, end) : 0;
    if (half && !isUnit(end + half)) {
      text += ' 1/2';
      end += half;
    }
    text = [text, ...parts].join(' ');
  }
  if (tokens[end] && c.ofWords.has(tokens[end]!.norm)) end++;
  return { text, end };
}

/** "uma banana e meia": soma a metade dita depois do alimento, se ela não for de outro. */
export function andHalfAfter(
  tokens: Token[],
  i: number,
  quantity: string | undefined,
  c: Compiled,
): QuantityMatch | undefined {
  const length = phraseAt(c.andHalf, tokens, i);
  const next = tokens[i + length];
  if (!length || (next && !c.separators.has(next.norm))) return undefined;
  const [, number, unit = ''] = /^(\d+)((?: \D.*)?)$/.exec(quantity ?? '1') ?? [];
  return number ? { text: `${number} 1/2${unit}`, end: i + length } : undefined;
}

/**
 * Fim de "meia calabresa e meia mussarela" ou "meio a meio de calabresa e mussarela" depois
 * de "pizza": as metades são os sabores de um alimento só, e não outros dois.
 */
export function flavorsAt(
  tokens: Token[],
  keys: string[],
  i: number,
  index: FoodIndex,
  c: Compiled,
): number | undefined {
  const isHalf = (k: number) => {
    const t = tokens[k];
    return !!t && (c.halves.has(t.norm) || c.rules.numberWords[t.norm] === '');
  };
  /** Fim das palavras de um sabor. */
  const flavor = (start: number) => {
    let k = start;
    while (tokens[k] && k < start + 3 && !isHalf(k)) {
      const t = tokens[k]!;
      if (t.isNumber || c.separators.has(t.norm) || c.units.has(t.norm)) break;
      if (isStopword(t, c) && !c.ofWords.has(t.norm)) break;
      const group = index.matchAt(keys, k)?.term.food.group;
      if (group === 'alcool' || group?.startsWith('bebidas')) break;
      k++;
    }
    return k > start ? k : undefined;
  };
  const isSeparator = (k: number) => !!tokens[k] && c.separators.has(tokens[k]!.norm);

  const both = phraseAt(c.halfAndHalf, tokens, i);
  if (both) {
    const first = flavor(i + both);
    if (!first) return i + both;
    return (isSeparator(first) ? flavor(first + 1) : undefined) ?? first;
  }
  const first = isHalf(i) ? flavor(i + 1) : undefined;
  if (!first) return undefined;
  const second = isSeparator(first) ? first + 1 : first;
  return isHalf(second) ? flavor(second + 1) : undefined;
}
