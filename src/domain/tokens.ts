import type { FoodIndex } from './foodIndex';
import { LANGUAGE_RULES, type LanguageRules } from './lang';
import type { Language } from './language';
import { normalize } from './text';

/*
 * O texto digitado em palavras, com as regras do idioma prontas para consulta. Base comum
 * de quem lê alimentos (`parser.ts`), quantidades (`quantity.ts`) e negações (`negation.ts`).
 */

export interface Token {
  raw: string;
  norm: string;
  key: string;
  isNumber: boolean;
  /** Seguido de apóstrofo: "d'" em "jus d'orange", "all'" em "torta all'arancia". */
  elided?: boolean;
  /** Última palavra de uma frase ("." , "!", ")") ou antes de dois-pontos. */
  stop?: 'sentence' | 'colon';
  /** Palavra digitada, se esta for uma correção (vazia nas partes seguintes: "pãodequeijo"). */
  typed?: string;
}

interface Negation {
  words: string[][];
  nothing: Set<string>;
  after: Set<string>;
  exceptions: string[][];
  partial: Set<string>;
  only: Set<string>;
  but: Set<string>;
  or: Set<string>;
  /** Verbos que contam o que foi comido, inclusive os de refeição ("almocei"). */
  ate: Set<string>;
  meals: Set<string>;
  /** Todos os verbos conhecidos. */
  verbs: Set<string>;
  within: Set<string>;
  insteadOf: string[][];
  except: string[][];
  swaps: { verbs: Set<string>; to: Set<string> };
}

export interface Compiled {
  rules: LanguageRules;
  separators: Set<string>;
  stopwords: Set<string>;
  stopPhrases: string[][];
  units: Set<string>;
  ofWords: Set<string>;
  adjectives: Set<string>;
  withoutWords: Set<string>;
  notTypos: Set<string>;
  labelClaims: string[][];
  negation: Negation;
  halves: Set<string>;
  parts: Map<string, number>;
  andHalf: string[][];
  pairs: Set<string>;
  halfAndHalf: string[][];
  complements?: { units: Set<string>; joiners: Set<string>; kinds: Set<string> };
  lastSegment: RegExp;
}

/**
 * Fica no lugar do que não foi comido. Nenhuma palavra digitada é igual, então vale como
 * um separador: nada antes dela se junta ao que vem depois.
 */
export const GAP: Token = { raw: '|', norm: '|', key: '|', isNumber: false };

const TOKEN_RE = /\d+(?:[.,/]\d+)?|[½¼¾⅓⅔]|[\p{L}\p{M}\d]+/gu;
const FRACTION_SIGNS: Record<string, string> = {
  '½': '1/2',
  '¼': '1/4',
  '¾': '3/4',
  '⅓': '1/3',
  '⅔': '2/3',
};

const compiled = new Map<Language, Compiled>();

export function compile(language: Language): Compiled {
  const cached = compiled.get(language);
  if (cached) return cached;
  const rules = LANGUAGE_RULES[language];
  const { negation, fractions } = rules;
  const words = (list: string[]) => list.flatMap((w) => [w, rules.singularize(w)]);
  const phrases = (list: string[]) => list.map((p) => p.split(' '));
  const verbs = [...negation.ate, ...negation.meals, ...negation.otherVerbs];
  const result: Compiled = {
    rules,
    separators: new Set([...rules.separators, GAP.norm]),
    stopwords: new Set([
      ...words([...rules.stopwords, ...rules.units, ...rules.ofWords]),
      ...verbs,
      ...negation.only,
      ...negation.within,
    ]),
    stopPhrases: phrases(rules.stopPhrases),
    units: new Set(words(rules.units)),
    ofWords: new Set(rules.ofWords),
    adjectives: new Set(rules.adjectives),
    withoutWords: new Set(rules.withoutWords),
    // As palavras da negação e das frações também estão certas como foram escritas.
    notTypos: new Set([
      ...words(rules.notTypos ?? []),
      ...[
        ...negation.words,
        ...(negation.after ?? []),
        ...negation.exceptions,
        ...negation.partial,
        ...negation.but,
        ...negation.insteadOf,
        ...negation.except,
        ...negation.swaps.verbs,
        ...negation.swaps.to,
        ...fractions.halves,
        ...Object.keys(fractions.parts),
        ...fractions.andHalf,
        ...fractions.pairs,
      ].flatMap((phrase) => phrase.split(' ')),
    ]),
    labelClaims: phrases(rules.labelClaims ?? []),
    negation: {
      words: phrases(negation.words),
      nothing: new Set(negation.nothing),
      after: new Set(negation.after),
      exceptions: phrases(negation.exceptions),
      partial: new Set(negation.partial),
      only: new Set(negation.only),
      but: new Set(negation.but),
      or: new Set(negation.or),
      ate: new Set([...negation.ate, ...negation.meals]),
      meals: new Set(negation.meals),
      verbs: new Set(verbs),
      within: new Set(negation.within),
      insteadOf: phrases(negation.insteadOf),
      except: phrases(negation.except),
      swaps: { verbs: new Set(negation.swaps.verbs), to: new Set(negation.swaps.to) },
    },
    halves: new Set(fractions.halves),
    parts: new Map(Object.entries(fractions.parts)),
    andHalf: phrases(fractions.andHalf),
    pairs: new Set(fractions.pairs),
    halfAndHalf: phrases(fractions.halfAndHalf),
    ...(rules.unitComplements
      ? {
          complements: {
            units: new Set(rules.unitComplements.units),
            joiners: new Set(rules.unitComplements.joiners),
            kinds: new Set(rules.unitComplements.kinds),
          },
        }
      : {}),
    lastSegment: new RegExp(`^(.*(?:[,;\\n+]|\\s(?:${rules.separators.join('|')})\\s))(.*)$`, 'is'),
  };
  compiled.set(language, result);
  return result;
}

export function tokenizeRaw(segment: string, c: Compiled): Token[] {
  const out: Token[] = [];
  for (const match of segment.matchAll(TOKEN_RE)) {
    const raw = match[0];
    const after = segment.slice(match.index + raw.length);
    const stop = /^[.!?…)]+(?=\s|$)/.test(after)
      ? ('sentence' as const)
      : /^\s*:/.test(after)
        ? ('colon' as const)
        : undefined;
    const sign = FRACTION_SIGNS[raw];
    // "ovos x2"
    const times = /^x(\d+)$/i.exec(raw)?.[1];
    if (sign || times || /^\d/.test(raw)) {
      const number = sign ?? times ?? raw;
      out.push({
        raw: number,
        norm: number,
        key: number,
        isNumber: /^\d+(?:[.,/]\d+)?$/.test(number),
        ...(stop ? { stop } : {}),
      });
      continue;
    }
    // "2x arroz"
    if (/^x$/i.test(raw) && /\d/.test(segment.charAt(match.index - 1))) continue;
    const elided = /^['’]/.test(after);
    const normalized = normalize(raw);
    const parts = normalized.split(' ').filter(Boolean);
    parts.forEach((norm, i) => {
      const last = i === parts.length - 1;
      out.push({
        raw: norm === normalized ? raw : norm,
        norm,
        key: c.rules.singularize(norm),
        isNumber: false,
        ...(elided && last ? { elided } : {}),
        ...(stop && last ? { stop } : {}),
      });
    });
  }
  return out;
}

export const isStopword = (t: Token, c: Compiled) =>
  c.stopwords.has(t.norm) || c.stopwords.has(t.key);

/** Tamanho da expressão da lista que começa em `i`, ou 0. */
export function phraseAt(phrases: string[][], tokens: Token[], i: number): number {
  let longest = 0;
  for (const phrase of phrases) {
    if (phrase.length > longest && phrase.every((word, k) => tokens[i + k]?.norm === word)) {
      longest = phrase.length;
    }
  }
  return longest;
}

/** Fim do alimento que começa em `i`, inclusive palavras compostas do alemão. */
export function foodEnd(
  tokens: Token[],
  keys: string[],
  i: number,
  index: FoodIndex,
  c: Compiled,
): number | undefined {
  const token = tokens[i];
  if (!token) return undefined;
  const match = index.matchAt(keys, i);
  if (match) return i + match.length;
  const compound = c.rules.compounds && !token.isNumber && !isStopword(token, c);
  return compound && index.matchSuffix(token.norm) ? i + 1 : undefined;
}

/**
 * Fim de "sem queijo", "without the cheese", "ohne Zucker": o que não foi comido, com os
 * que vêm em seguida em "sem queijo ou tomate".
 */
export function absentAt(
  tokens: Token[],
  keys: string[],
  i: number,
  index: FoodIndex,
  c: Compiled,
): number | undefined {
  if (!c.withoutWords.has(tokens[i]!.norm)) return undefined;
  /** Alimento em `k`, depois de artigos e afins. */
  const next = (k: number) => {
    // Uma medida também pode ser um alimento: "né fettina", "senza chili con carne".
    let single: number | undefined;
    for (; tokens[k]; k++) {
      const { norm } = tokens[k]!;
      const end = foodEnd(tokens, keys, k, index, c);
      const skip = isStopword(tokens[k]!, c) && !c.separators.has(norm);
      if (!skip || c.negation.verbs.has(norm) || (end && end > k + 1)) return end ?? single;
      single ??= end;
    }
    return single;
  };
  let end = next(i + 1);
  while (end && tokens[end] && c.negation.or.has(tokens[end]!.norm)) {
    const more = next(end + 1);
    if (!more) break;
    end = more;
  }
  return end;
}

/** Complemento que descreve o alimento: "de cenoura" em "bolo de cenoura", "al cioccolato"… */
export function absorbAt(tokens: Token[], start: number, index: FoodIndex, c: Compiled) {
  const of = tokens[start];
  if (!of || !c.ofWords.has(of.norm)) return undefined;
  const words: Token[] = [];
  let k = start + 1;
  while (k < tokens.length && words.length < 3) {
    const t = tokens[k]!;
    if (c.separators.has(t.norm) || t.isNumber) break;
    if (isStopword(t, c) && !c.ofWords.has(t.norm)) break;
    words.push(t);
    k++;
  }
  while (words.length && c.ofWords.has(words[words.length - 1]!.norm)) {
    words.pop();
    k--;
  }
  if (!words.some((w) => !c.ofWords.has(w.norm))) return undefined;
  // Usa a grafia da base para corrigir acentos ("limao" → "limão"), mas mantém o
  // que foi digitado quando muda algo além disso ("aux carottes" continua no plural).
  const typed = words.map((w) => w.raw.toLowerCase()).join(' ');
  const known = index.lookupKey(words.map((w) => w.key).join(' '));
  const complement =
    known && normalize(known.text) === normalize(typed) ? known.text.toLowerCase() : typed;
  return { text: `${of.raw.toLowerCase()}${of.elided ? "'" : ' '}${complement}`, end: k };
}
