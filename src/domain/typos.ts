import type { LanguageRules } from './lang';
import { normalize } from './text';

/*
 * Erros de escrita: "macarao" → macarrão, "linguissa" → linguiça, "brocolli" → broccoli.
 *
 * Uma palavra desconhecida é comparada com as palavras dos nomes de alimentos de dois
 * jeitos, e vale o menor custo:
 * - pelas letras: cada letra faltando, sobrando, invertida ou trocada por uma vizinha no
 *   teclado ou de som parecido custa 1; por outra qualquer, 1,5; repetir ou deixar de repetir
 *   uma letra custa a metade, porque é o erro mais comum;
 * - pelo som, com as regras do idioma (`sounds`): "xuxu" soa como "chuchu".
 *
 * O limite cresce com o tamanho da palavra: em palavras curtas, uma letra já muda tudo
 * ("bolo" e "bola", "pera" e "pega").
 */

const LETTER = 1;
/** Trocar por uma letra distante no teclado e de outro som: quase sempre é outra palavra. */
const OTHER_LETTER = 1.5;
const DOUBLE_LETTER = 0.5;
/** Mesmo som, escrito de outro jeito. */
const SAME_SOUND = 0.5;
/** Quase ninguém erra a primeira letra, a não ser pelo som ("serveja"). */
const FIRST_LETTER = 0.5;

const NEARBY = new Set(
  (
    'qw we er rt ty yu ui io op as sd df fg gh hj jk kl zx xc cv vb bn nm qa ws ed rf tg yh uj ik ol ' +
    'az sx dc fv gb hn jm ' +
    // som ou traço parecido
    'ei ou ae bp dt gk ck cq kq sz cs xs gj lr mn vf iy vw'
  )
    .split(' ')
    .flatMap(([a, b]) => [`${a}${b}`, `${b}${a}`]),
);

/** Quanto uma palavra pode estar errada e ainda ser corrigida sozinha. */
export function typoLimit(length: number): number {
  if (length < 4) return 0;
  if (length < 5) return 0.5;
  if (length < 7) return 1;
  return length < 9 ? 1.5 : 2;
}

/** Custo para transformar `typed` em `word` (com `prefix`, no começo de `word`). */
export function typoCost(typed: string, word: string, prefix = false): number {
  const rows = typed.length;
  const cols = word.length;
  let beforePrevious: number[] = [];
  let previous = [0];
  for (let j = 1; j <= cols; j++) {
    previous.push(previous[j - 1]! + (word[j - 1] === word[j - 2] ? DOUBLE_LETTER : LETTER));
  }
  for (let i = 1; i <= rows; i++) {
    const a = typed[i - 1]!;
    const extra = a === typed[i - 2] ? DOUBLE_LETTER : LETTER;
    const current = [previous[0]! + extra];
    for (let j = 1; j <= cols; j++) {
      const b = word[j - 1]!;
      const missing = b === word[j - 2] ? DOUBLE_LETTER : LETTER;
      let cost = Math.min(
        previous[j - 1]! + (a === b ? 0 : NEARBY.has(a + b) ? LETTER : OTHER_LETTER),
        previous[j]! + extra,
        current[j - 1]! + missing,
      );
      if (i > 1 && j > 1 && a === word[j - 2] && typed[i - 2] === b && a !== b) {
        cost = Math.min(cost, beforePrevious[j - 2]! + LETTER);
      }
      current.push(cost);
    }
    beforePrevious = previous;
    previous = current;
  }
  const cost = prefix ? Math.min(...previous) : previous[cols]!;
  return cost && typed[0] !== word[0] ? cost + FIRST_LETTER : cost;
}

/** Como o texto soa no idioma: "linguiça" e "linguissa" → "linguisa". */
export function soundKey(text: string, rules: LanguageRules, wholeWords = true): string {
  return normalize(text.replace(/ç/gi, 'ss'))
    .split(' ')
    .map((word) =>
      (rules.sounds ?? []).reduce(
        (sound, [pattern, replacement]) => sound.replace(pattern, replacement),
        wholeWords ? rules.singularize(word) : word,
      ),
    )
    .join(' ')
    .replace(/([a-z])\1+/g, '$1');
}

/** Letras que aparecem na palavra, uma por bit. */
function letterSet(word: string): number {
  let set = 0;
  for (let i = 0; i < word.length; i++) set |= 1 << (word.charCodeAt(i) - 97);
  return set;
}

/**
 * Custo mínimo possível, sem comparar letra a letra: cada erro muda no máximo duas letras do
 * conjunto. Descarta quase todas as palavras e deixa a busca umas dez vezes mais rápida.
 */
const leastCost = (a: number, b: number) => countBits(a ^ b) / 2;

function countBits(bits: number): number {
  let count = 0;
  for (let rest = bits; rest; rest &= rest - 1) count++;
  return count;
}

interface KnownWord {
  key: string;
  sound: string;
  normSet: number;
  keySet: number;
  soundSet: number;
}

export interface SimilarWord {
  /** Chave da palavra certa (ver `foodKey`). */
  key: string;
  cost: number;
  /** Custo só pelas letras, para desempatar. */
  letters: number;
}

/** Palavras conhecidas, para achar a mais parecida com uma desconhecida. */
export class Vocabulary {
  /** Pela forma escrita: "fatia" e "fatias" são a mesma palavra, mas erros diferentes. */
  private readonly words = new Map<string, KnownWord>();

  constructor(private readonly rules: LanguageRules) {}

  add(text: string): void {
    for (const part of text.split(/[\s\-/]+/)) {
      const norm = normalize(part);
      const key = this.rules.singularize(norm);
      if (key.length < 3 || !/^[a-z]+$/.test(key) || this.words.has(norm)) continue;
      const sound = soundKey(part, this.rules);
      this.words.set(norm, {
        key,
        sound,
        normSet: letterSet(norm),
        keySet: letterSet(key),
        soundSet: letterSet(sound),
      });
    }
  }

  /**
   * Palavras parecidas o bastante para ser a mesma com um erro, da mais para a menos parecida.
   * `extra` afrouxa o limite quando as palavras vizinhas ajudam ("batata fita").
   */
  similar(text: string, extra = 0): SimilarWord[] {
    const norm = normalize(text);
    if (!/^[a-z]+$/.test(norm)) return [];
    const typed = this.rules.singularize(norm);
    const sound = soundKey(text, this.rules);
    // A regra de plural encurta a palavra: o limite de cada comparação usa o tamanho comparado.
    const limit = typoLimit(norm.length) + extra;
    const keyLimit = typoLimit(typed.length) + extra;
    const soundLimit = Math.min(keyLimit, typoLimit(sound.length) + extra);
    const normSet = letterSet(norm);
    const keySet = letterSet(typed);
    const soundSet = letterSet(sound);
    // "aros" pode ser "arroz", e não o plural de "aro".
    const fullSound = soundKey(text, this.rules, false);
    const found = new Map<string, SimilarWord>();
    for (const [form, word] of this.words) {
      const { key } = word;
      if (Math.abs(key.length - typed.length) > 3) continue;
      let cost = Infinity;
      const consider = (value: number, max: number) => {
        if (value <= max && value < cost) cost = value;
      };
      if (leastCost(normSet, word.normSet) <= limit) consider(typoCost(norm, form), limit);
      if (leastCost(keySet, word.keySet) <= keyLimit) consider(typoCost(typed, key), keyLimit);
      if (sound === word.sound) {
        if (sound.length >= 3) consider(SAME_SOUND, keyLimit);
      } else if (fullSound === word.sound) {
        consider(SAME_SOUND, limit);
      } else if (SAME_SOUND + leastCost(soundSet, word.soundSet) <= soundLimit) {
        consider(SAME_SOUND + typoCost(sound, word.sound), soundLimit);
      }
      if (cost < Infinity) {
        const letters = Math.min(typoCost(norm, form), typoCost(typed, key));
        const other = found.get(key);
        if (!other || cost < other.cost || (cost === other.cost && letters < other.letters)) {
          found.set(key, { key, cost, letters });
        }
      }
    }
    return [...found.values()].sort((a, b) => a.cost - b.cost || a.letters - b.letters);
  }

  /** Palavras que podem ser a que ainda está sendo digitada: "linguis" → linguiça. */
  starting(text: string): Map<string, number> {
    const found = new Map<string, number>();
    const norm = normalize(text);
    if (!/^[a-z]+$/.test(norm)) return found;
    const sound = soundKey(text, this.rules, false);
    const limit = typoLimit(norm.length);
    const soundLimit = Math.min(limit, typoLimit(sound.length));
    const normSet = letterSet(norm);
    const soundSet = letterSet(sound);
    for (const [form, word] of this.words) {
      let cost = Infinity;
      // Cada letra digitada que a palavra não tem custa pelo menos 1.
      if (countBits(normSet & ~word.normSet) <= limit) {
        const letters = typoCost(norm, form, true);
        if (letters <= limit) cost = letters;
      }
      if (SAME_SOUND + countBits(soundSet & ~word.soundSet) <= soundLimit) {
        const bySound = SAME_SOUND + typoCost(sound, word.sound, true);
        if (bySound <= soundLimit) cost = Math.min(cost, bySound);
      }
      if (cost < (found.get(word.key) ?? Infinity)) found.set(word.key, cost);
    }
    return found;
  }
}
