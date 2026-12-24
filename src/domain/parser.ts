import type { FoodIndex } from './foodIndex';
import { LANGUAGE_RULES, type LanguageRules } from './lang';
import type { Language } from './language';
import { capitalizeFirst, normalize } from './text';
import type { Food } from './types';
import { typoCost, typoLimit, type SimilarWord } from './typos';

/** Item extraído do texto digitado. Sem `foodId`, o alimento não foi reconhecido. */
export interface ParsedItem {
  name: string;
  foodId?: string;
  quantity?: string;
  /** O que a pessoa escreveu, quando o app corrigiu um erro de escrita. */
  typed?: string;
}

export interface ParseOptions {
  /** Corrigir erros de escrita ("macarao" → Macarrão)? Por padrão, sim. */
  fixTypos?: boolean;
}

interface Token {
  raw: string;
  norm: string;
  key: string;
  isNumber: boolean;
  /** Seguido de apóstrofo: "d'" em "jus d'orange", "all'" em "torta all'arancia". */
  elided?: boolean;
  /** Palavra digitada, se esta for uma correção (vazia nas partes seguintes: "pãodequeijo"). */
  typed?: string;
}

interface Compiled {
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
  complements?: { units: Set<string>; joiners: Set<string>; kinds: Set<string> };
  lastSegment: RegExp;
}

// Vírgulas entre números ("1,5 xícara") não separam itens.
const SEGMENT_SPLIT = /(?<!\d),|,(?!\d)|[\n;+•|]/;
const TOKEN_RE = /\d+(?:[.,/]\d+)?|[\p{L}\p{M}\d]+/gu;

const compiled = new Map<Language, Compiled>();

function compile(language: Language): Compiled {
  const cached = compiled.get(language);
  if (cached) return cached;
  const rules = LANGUAGE_RULES[language];
  const words = (list: string[]) => list.flatMap((w) => [w, rules.singularize(w)]);
  const result: Compiled = {
    rules,
    separators: new Set(rules.separators),
    stopwords: new Set(words([...rules.stopwords, ...rules.units, ...rules.ofWords])),
    stopPhrases: rules.stopPhrases.map((p) => p.split(' ')),
    units: new Set(words(rules.units)),
    ofWords: new Set(rules.ofWords),
    adjectives: new Set(rules.adjectives),
    withoutWords: new Set(rules.withoutWords),
    notTypos: new Set(words(rules.notTypos ?? [])),
    labelClaims: (rules.labelClaims ?? []).map((p) => p.split(' ')),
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

function tokenizeRaw(segment: string, c: Compiled): Token[] {
  const out: Token[] = [];
  for (const match of segment.matchAll(TOKEN_RE)) {
    const raw = match[0];
    if (/^\d/.test(raw)) {
      out.push({ raw, norm: raw, key: raw, isNumber: /^\d+(?:[.,/]\d+)?$/.test(raw) });
      continue;
    }
    const elided = /['’]/.test(segment.charAt(match.index + raw.length));
    const normalized = normalize(raw);
    const parts = normalized.split(' ').filter(Boolean);
    parts.forEach((norm, i) => {
      out.push({
        raw: norm === normalized ? raw : norm,
        norm,
        key: c.rules.singularize(norm),
        isNumber: false,
        ...(elided && i === parts.length - 1 ? { elided } : {}),
      });
    });
  }
  return out;
}

const isStopword = (t: Token, c: Compiled) => c.stopwords.has(t.norm) || c.stopwords.has(t.key);

/** Tamanho da expressão da lista que começa em `i`, ou 0. */
function phraseAt(phrases: string[][], tokens: Token[], i: number): number {
  for (const phrase of phrases) {
    if (phrase.every((word, k) => tokens[i + k]?.norm === word)) return phrase.length;
  }
  return 0;
}

/** Fim de "sem queijo", "without the cheese", "ohne Zucker": o que não foi comido. */
function absentAt(tokens: Token[], keys: string[], i: number, index: FoodIndex, c: Compiled) {
  if (!c.withoutWords.has(tokens[i]!.norm)) return undefined;
  let k = i + 1;
  while (tokens[k] && isStopword(tokens[k]!, c) && !c.separators.has(tokens[k]!.norm)) k++;
  if (!tokens[k]) return undefined;
  const match = index.matchAt(keys, k);
  if (match) return k + match.length;
  return c.rules.compounds && index.matchSuffix(tokens[k]!.norm) ? k + 1 : undefined;
}

/** Texto digitado de dois alimentos que viraram um item só ("carot" + "cake"). */
const joinTyped = (item: ParsedItem, text: string, typed: string | undefined) =>
  item.typed || typed ? `${item.typed ?? item.name} ${typed ?? text}` : undefined;

interface QuantityMatch {
  text: string;
  end: number;
}

/** Lê uma quantidade: "2", "2 fatias de", "meia xícara de", "a cup of", "eine Tasse", "100 g". */
function quantityAt(
  tokens: Token[],
  keys: string[],
  i: number,
  index: FoodIndex,
  c: Compiled,
): QuantityMatch | undefined {
  const first = tokens[i];
  if (!first) return undefined;
  const word = first.isNumber ? undefined : c.rules.numberWords[first.norm];
  if (!first.isNumber && word === undefined) return undefined;
  // Em alemão os substantivos (unidades incluídas) começam com maiúscula: "2 Scheiben".
  const lower = (raw: string) => (c.rules.language === 'de' ? raw : raw.toLowerCase());
  const parts = [first.isNumber ? first.raw : word || first.raw.toLowerCase()];

  let end = i + 1;
  const unit = tokens[end];
  // A unidade não pode ser o começo do nome de um alimento ("un pot-au-feu", "un carré frais").
  const startsFood = (index.matchAt(keys, end)?.length ?? 0) > 1;
  if (unit && !unit.isNumber && !startsFood && (c.units.has(unit.norm) || c.units.has(unit.key))) {
    parts.push(lower(unit.raw));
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
  }
  if (tokens[end] && c.ofWords.has(tokens[end]!.norm)) end++;
  return { text: parts.join(' '), end };
}

/** Complemento que descreve o alimento: "de cenoura" em "bolo de cenoura", "al cioccolato"… */
function absorbAt(tokens: Token[], start: number, index: FoodIndex, c: Compiled) {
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

/** Quanto a mais uma palavra pode estar errada quando forma um nome com as vizinhas. */
const NAME_CONTEXT = 0.5;
/** Palavras compostas já são reconhecidas pelo final: só um erro claro as troca por outra. */
const COMPOUND_LIMIT = 1;

/** "fatais" → "fatias", e não "fatia": mantém o plural das unidades. */
function unitLike(key: string, typed: string, c: Compiled): string {
  const forms = [...c.units].filter((unit) => c.rules.singularize(unit) === key);
  return forms.sort((a, b) => typoCost(typed, a) - typoCost(typed, b))[0] ?? key;
}

/**
 * Corrige os erros de escrita das palavras que não fazem parte de nenhum alimento. Só troca
 * uma palavra se o resultado for um alimento, e desiste quando dois alimentos empatam.
 */
function fixTypos(original: Token[], index: FoodIndex, c: Compiled): Token[] {
  const known = (t: Token) =>
    t.isNumber ||
    t.typed !== undefined ||
    t.norm.length < 4 ||
    isStopword(t, c) ||
    c.separators.has(t.norm) ||
    c.withoutWords.has(t.norm) ||
    c.adjectives.has(t.norm) ||
    c.notTypos.has(t.norm) ||
    c.notTypos.has(t.key) ||
    t.norm in c.rules.numberWords;

  const tokens = [...original];
  const keysOf = () => tokens.map((t) => index.baseKey(t.key));
  let keys = keysOf();
  /** Fim do alimento que começa em `i`, se houver. */
  const foodEnd = (i: number) => {
    const match = index.matchAt(keys, i);
    return match && i + match.length;
  };
  /** Alimento escrito com um espaço a mais: "milk shake", "Kartoffel Salat". */
  const joinedKey = (i: number) => {
    const [a, b] = [tokens[i]!, tokens[i + 1]];
    if (!b || a.isNumber || b.isNumber || a.norm.length < 3 || b.norm.length < 3) return undefined;
    if (a.typed !== undefined || b.typed !== undefined) return undefined;
    // Outro nome começa na segunda palavra: "salada carne seca".
    if ((foodEnd(i + 1) ?? 0) > i + 2) return undefined;
    const joined = a.norm + b.norm;
    const key = c.rules.singularize(joined);
    return index.lookupKey(key) && !c.notTypos.has(joined) ? key : undefined;
  };
  /** Palavra composta reconhecida só pelo final ("Kirschkuchen" → Kuchen). */
  const isCompound = (i: number) =>
    !!c.rules.compounds && !known(tokens[i]!) && !!index.matchSuffix(tokens[i]!.norm);
  // Recebe as chaves prontas: passar uma chave de novo para o singular pode mudá-la
  // (em alemão, "Kartoffel" → "kartoffel" → "kartoff").
  const replace = (at: number, count: number, fixedKeys: string[]) => {
    const typed = tokens
      .slice(at, at + count)
      .map((t) => t.raw)
      .join(' ');
    const fixed = fixedKeys.map((key, k): Token => ({
      raw: key,
      norm: key,
      key,
      isNumber: false,
      typed: k ? '' : typed,
    }));
    tokens.splice(at, count, ...fixed);
    keys = keysOf();
  };

  let i = 0;
  // Fim do último alimento, sem separador nem quantidade depois dele.
  let lastFoodEnd = -1;
  while (i < tokens.length) {
    const end = foodEnd(i);
    // "pop corn" é pipoca, e não refrigerante e milho.
    const together = !end || end === i + 1 ? joinedKey(i) : undefined;
    if (together) {
      replace(i, 2, [together]);
      continue;
    }
    if (end) {
      i = end;
      lastFoodEnd = end;
      continue;
    }
    const token = tokens[i]!;
    if (known(token)) {
      if (c.separators.has(token.norm) || token.isNumber || token.norm in c.rules.numberWords) {
        lastFoodEnd = -1;
      }
      i++;
      continue;
    }

    // "paodequeijo": faltaram os espaços.
    const joined = index.lookupJoined(token.key);
    if (joined) {
      replace(i, 1, joined.key.split(' '));
      continue;
    }

    // Colada em outro alimento, uma palavra desconhecida costuma ser um detalhe dele ("suco
    // gelado"): só é corrigida se formar um nome com as vizinhas ("arroz integrau").
    const isDetail =
      (lastFoodEnd >= 0 && lastFoodEnd <= i) ||
      (c.rules.qualifiers === 'before' && i + 1 < tokens.length && !!foodEnd(i + 1));
    const compound = isCompound(i);
    let best: (SimilarWord & { length: number; food?: Food; isName?: boolean }) | undefined;
    let tie = false;
    // Palavra que só aparece dentro de outros nomes ("chocolat" em "pain au chocolat"): só
    // um deslize evidente a transforma em outra.
    const isPart = index.hasWord(token.key);
    const partLimit = token.norm.length < 7 ? 0.5 : 1;
    for (const { key, cost, letters } of index.similarWords(token.raw, NAME_CONTEXT)) {
      if (isPart && (key === token.key || letters > partLimit)) continue;
      if (best && cost > best.cost) break;
      const attempt = [...keys];
      attempt[i] = key;
      const alone = cost <= (compound ? COMPOUND_LIMIT : typoLimit(token.norm.length));
      let option: typeof best;
      for (let start = Math.max(0, i - index.maxTermLength + 1); start <= i; start++) {
        const match = index.matchAt(attempt, start);
        if (!match || start + match.length <= i) continue;
        if (match.length === 1 ? isDetail || !alone : isPart) continue;
        option = {
          key,
          cost,
          letters,
          length: match.length,
          food: match.term.food,
          isName: match.term.isName,
        };
        break;
      }
      if (!option && alone && (c.units.has(key) || c.stopwords.has(key))) {
        option = { key, cost, letters, length: 0 };
      }
      if (!option) continue;
      // Empate: vale o nome mais longo, depois a palavra mais parecida e o nome principal.
      const order =
        best &&
        (option.length - best.length ||
          best.letters - option.letters ||
          Number(!!option.isName) - Number(!!best.isName));
      if (order === undefined || order > 0) {
        best = option;
        tie = false;
      } else if (order === 0 && option.food !== best!.food) tie = true;
    }
    if (best && !tie) {
      replace(i, 1, [best.length ? best.key : unitLike(best.key, token.norm, c)]);
      // Volta ao começo do nome que a correção completou.
      i = Math.max(0, i - best.length + 1);
      if (!best.length) i++;
      continue;
    }
    i++;
    if (compound) lastFoodEnd = i;
  }
  return tokens;
}

function parseSegment(
  segment: string,
  index: FoodIndex,
  c: Compiled,
  options: ParseOptions,
): ParsedItem[] {
  const original = tokenizeRaw(segment, c);
  const tokens = options.fixTypos === false ? original : fixTypos(original, index, c);
  const keys = tokens.map((t) => index.baseKey(t.key));
  const items: ParsedItem[] = [];
  const before = c.rules.qualifiers === 'before';
  // Em alemão os substantivos começam com maiúscula ("gebratenes Hähnchen").
  const lowerFirst = (text: string) =>
    c.rules.language === 'de' ? text : text.charAt(0).toLowerCase() + text.slice(1);
  const rawText = (words: Token[]) => words.map((t) => lowerFirst(t.raw)).join(' ');
  const runText = (run: Token[]) => {
    const words = [...run];
    while (words.length && isStopword(words[0]!, c)) words.shift();
    while (words.length && isStopword(words[words.length - 1]!, c)) words.pop();
    return words.map((t) => t.raw).join(' ');
  };

  /** O que foi digitado, se alguma das palavras foi corrigida. */
  const typedText = (words: Token[]) =>
    words.some((t) => t.typed)
      ? words
          .map((t) => t.typed ?? t.raw)
          .filter(Boolean)
          .join(' ')
      : undefined;

  let pendingQuantity: string | undefined;
  let run: Token[] = [];
  let runAfterFood = false;
  // Último alimento reconhecido no trecho: palavras desconhecidas logo depois
  // dele são tratadas como detalhes ("arroz soltinho", "chicken teriyaki").
  let last: { item: ParsedItem; qualifiers: number; blocked: boolean; end: number } | undefined;
  let separatorSinceLast = true;

  const appendQualifiers = (words: Token[]) => {
    if (!last || last.blocked) return;
    for (const w of words) {
      if (last.qualifiers >= 2) break;
      last.item.name += ` ${lowerFirst(w.raw)}`;
      last.qualifiers++;
    }
  };

  /** "frita" em "banana frita", "sweet" em "sweet popcorn": detalhe, e não outro alimento. */
  const isDetail = (at: number) => {
    const { norm } = tokens[at]!;
    if (!c.adjectives.has(norm)) return false;
    if (before) return !!index.matchAt(keys, at + 1);
    if (!last || separatorSinceLast || pendingQuantity) return false;
    // Concorda em número: "bananas fritas", mas não "hambúrguer fritas refri".
    return !norm.endsWith('s') || tokens[at - 1]!.norm.endsWith('s');
  };

  const flushRun = () => {
    const content = run.filter((t) => !isStopword(t, c));
    if (content.length) {
      if (before && runAfterFood && last && !last.blocked) {
        appendQualifiers(content);
      } else {
        items.push({
          name: capitalizeFirst(runText(run)),
          ...(pendingQuantity ? { quantity: pendingQuantity } : {}),
        });
        pendingQuantity = undefined;
      }
    }
    run = [];
    runAfterFood = false;
  };

  let i = 0;
  while (i < tokens.length) {
    const skip = phraseAt(c.stopPhrases, tokens, i);
    if (skip) {
      flushRun();
      if (last) last.blocked = true;
      i += skip;
      continue;
    }

    // "iogurte zero açúcar", "sugar free cookies": o açúcar não é um item. Um nome mais
    // longo da base vem antes ("sugar-free soda" é refrigerante zero).
    const claim = phraseAt(c.labelClaims, tokens, i);
    if (claim && claim >= (index.matchAt(keys, i)?.length ?? 0)) {
      const words = tokens.slice(i, i + claim);
      if (before) {
        if (!run.length) runAfterFood = !!last && !separatorSinceLast;
        run.push(...words);
      } else if (last && !separatorSinceLast) {
        last.item.name += ` ${rawText(words)}`;
      }
      i += claim;
      continue;
    }

    // "hambúrguer sem queijo": o queijo não foi comido, só descreve o hambúrguer.
    const absentEnd = absentAt(tokens, keys, i, index, c);
    if (absentEnd) {
      flushRun();
      if (last && !separatorSinceLast) {
        last.item.name += ` ${rawText(tokens.slice(i, absentEnd))}`;
        last.blocked = true;
      }
      i = absentEnd;
      continue;
    }

    let match = index.matchAt(keys, i);
    if (match?.length === 1 && isDetail(i)) match = undefined;
    let text = match?.term.text ?? '';
    if (!match && c.rules.compounds) {
      const t = tokens[i]!;
      const term = t.isNumber || isStopword(t, c) ? undefined : index.matchSuffix(t.norm);
      if (term) {
        match = { term, length: 1 };
        text = t.raw;
      }
    }
    if (match) {
      const food = match.term.food;
      let name = capitalizeFirst(text);
      let quantity = pendingQuantity;
      let next = i + match.length;

      // Detalhe antes do alimento: "grilled chicken", "gebratenes Hähnchen".
      const prefix = before && run.length ? runText(run) : '';
      let typed = typedText([...(prefix ? run : []), ...tokens.slice(i, next)]);
      if (prefix) {
        name = `${capitalizeFirst(prefix)} ${lowerFirst(text)}`;
        run = [];
      } else {
        flushRun();
        quantity = pendingQuantity;
      }

      if (food.absorbs && c.rules.absorbs === 'after') {
        const absorbed = absorbAt(tokens, next, index, c);
        if (absorbed) {
          name = `${name} ${absorbed.text}`;
          next = absorbed.end;
        }
      } else if (
        food.absorbs &&
        c.rules.absorbs === 'before' &&
        !prefix &&
        last &&
        last.end === i &&
        items[items.length - 1] === last.item
      ) {
        // "carrot cake": o alimento anterior vira o sabor deste.
        items.pop();
        name = `${last.item.name} ${lowerFirst(text)}`;
        quantity = last.item.quantity ?? quantity;
        typed = joinTyped(last.item, text, typed);
      }

      const between = last ? tokens.slice(last.end, i) : [];
      if (
        !prefix &&
        !quantity &&
        last &&
        between.every((t) => c.ofWords.has(t.norm)) &&
        last.item.foodId === food.id &&
        items[items.length - 1] === last.item
      ) {
        // Dois nomes do mesmo alimento em seguida são um item só: "queijo brie", "filete de ternera".
        last.item.name += ` ${[...between.map((t) => t.raw.toLowerCase()), lowerFirst(name)].join(' ')}`;
        typed = joinTyped(last.item, text, typed);
        if (typed) last.item.typed = typed;
        last.end = next;
        i = next;
        continue;
      }

      const item: ParsedItem = {
        name,
        foodId: food.id,
        ...(quantity ? { quantity } : {}),
        ...(typed ? { typed } : {}),
      };
      pendingQuantity = undefined;
      items.push(item);
      last = { item, qualifiers: 0, blocked: false, end: next };
      separatorSinceLast = false;
      i = next;
      continue;
    }

    const token = tokens[i]!;
    if (c.separators.has(token.norm)) {
      flushRun();
      pendingQuantity = undefined;
      separatorSinceLast = true;
      i++;
      continue;
    }

    const quantity = quantityAt(tokens, keys, i, index, c);
    if (quantity) {
      const atEnd = quantity.end >= tokens.length || c.separators.has(tokens[quantity.end]!.norm);
      if (last && !separatorSinceLast && !last.item.quantity && atEnd && !run.length) {
        // Quantidade depois do alimento: "arroz 100 g", "ovos 2".
        last.item.quantity = quantity.text;
      } else {
        flushRun();
        pendingQuantity = quantity.text;
      }
      i = quantity.end;
      continue;
    }

    if (isStopword(token, c)) {
      if (run.length) run.push(token);
      if (last && !separatorSinceLast) last.blocked = true;
      if (!run.length) pendingQuantity = undefined;
      i++;
      continue;
    }

    if (!before && last && !separatorSinceLast) {
      if (!last.blocked) appendQualifiers([token]);
      i++;
      continue;
    }

    if (!run.length) runAfterFood = !!last && !separatorSinceLast;
    run.push(token);
    i++;
  }
  flushRun();
  return items;
}

/**
 * Transforma o texto digitado em itens de refeição, no idioma do índice.
 *
 * Exemplos:
 * - "tomei café e comi torradas" → Café, Torrada
 * - "2 fatias de pão integral com requeijão" → Pão integral (2 fatias), Requeijão
 * - "a cup of coffee and two slices of toast" → Coffee (1 cup), Toast (2 slices)
 */
export function parseFoodText(
  text: string,
  index: FoodIndex,
  options: ParseOptions = {},
): ParsedItem[] {
  const c = compile(index.language);
  return text
    .split(SEGMENT_SPLIT)
    .map((segment) => segment.trim())
    .filter(Boolean)
    .flatMap((segment) => parseSegment(segment, index, c, options));
}

/**
 * Separa o que a pessoa está digitando agora do restante, para o autocompletar:
 * "arroz, 2 fatias de pã" → { done: "arroz,", leading: "2 fatias de", query: "pã" }.
 */
export function splitTyping(
  text: string,
  language: Language,
): { done: string; leading: string; query: string } {
  const c = compile(language);
  const match = c.lastSegment.exec(text);
  const done = match ? match[1]! : '';
  const current = match ? match[2]! : text;
  const words = current.trimStart().split(/\s+/);
  let cut = 0;
  while (cut < words.length - 1) {
    const word = normalize(words[cut]!);
    const isFiller =
      !word ||
      /^\d/.test(word) ||
      c.stopwords.has(word) ||
      c.stopwords.has(c.rules.singularize(word)) ||
      word in c.rules.numberWords;
    if (!isFiller) break;
    cut++;
  }
  return { done, leading: words.slice(0, cut).join(' '), query: words.slice(cut).join(' ') };
}
