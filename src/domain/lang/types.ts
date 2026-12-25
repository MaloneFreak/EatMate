import type { Language } from '../language';

/**
 * Palavras que dizem o que não foi comido: "não comi arroz", "salada em vez de arroz"
 * (ver `negation.ts`). Expressões com espaço valem inteiras.
 */
export interface NegationRules {
  /** Começam uma negação: "não", "nunca", "didn't", "kein"… */
  words: string[];
  /** Destas, as que não negam o que veio antes: em "pão com nada", o pão foi comido. */
  nothing: string[];
  /** Só negam o que veio antes: "Zucker weggelassen". */
  after?: string[];
  /** Parecem negação, mas não são: "nada além de arroz", "quase nada de arroz". */
  exceptions: string[];
  /**
   * Com elas a pessoa comeu: "não comi muito arroz", "não terminei o arroz", "não gostei do
   * arroz", "esqueci de anotar o arroz".
   */
  partial: string[];
  /** "só", "apenas": o que vem depois foi comido. */
  only: string[];
  /** Encerram a negação: "não comi arroz, mas salada". */
  but: string[];
  /** Continuam a negação: "arroz nem feijão", "queijo ou tomate". */
  or: string[];
  /** Verbos que contam o que foi comido; um novo encerra a negação: "não comi arroz e comi salada". */
  ate: string[];
  /** Iguais, mas sem dizer o alimento: em "comi pão não almocei", o pão foi comido. */
  meals: string[];
  /** Outros verbos e ligações da frase, que não encerram a negação: "não quis comer arroz". */
  otherVerbs: string[];
  /** "não pus açúcar no café", "não comi a casca da maçã": o que vem depois foi comido. */
  within: string[];
  /** "em vez de arroz": o alimento seguinte não foi comido. */
  insteadOf: string[];
  /** "comi tudo menos arroz" (não comeu) e "não comi nada, exceto arroz" (comeu). */
  except: string[];
  /** "troquei o arroz por salada": o que vem antes de "por" não foi comido. */
  swaps: { verbs: string[]; to: string[] };
}

/** Frações por extenso: "metade de um abacate", "três quartos", "uma xícara e meia". */
export interface FractionRules {
  /** "metade", "half", "moitié"… */
  halves: string[];
  /** Partes contadas: "quarto" → 4, "terço" → 3. */
  parts: Record<string, number>;
  /** "e meia" depois de um número, de uma medida ou do alimento. */
  andHalf: string[];
  /** "um par de ovos" são dois. */
  pairs: string[];
  /** "pizza meio a meio": dois sabores de um alimento só. */
  halfAndHalf: string[];
}

/** Junta cada expressão às formas de "de": "em vez" → "em vez de", "em vez do"… */
export const withOf = (phrases: string[], of: string) =>
  phrases.flatMap((phrase) => of.split(' ').map((word) => `${phrase} ${word}`));

/**
 * Regras de cada idioma para entender o que a pessoa digita
 * ("tomei café e comi 2 torradas", "a cup of coffee and two toasts"…).
 * Todas as palavras ficam na forma normalizada (minúsculas, sem acentos).
 */
export interface LanguageRules {
  language: Language;
  /** Plural → singular (aproximado; vale igual para o texto e para a base). */
  singularize: (word: string) => string;
  /** Palavras que separam alimentos: "e", "com", "and", "mit"… */
  separators: string[];
  /** Palavras ignoradas: verbos ("comi"), artigos, nomes de refeição… */
  stopwords: string[];
  /** Expressões que não são alimentos, ex.: "café da manhã" (para não virar "café"). */
  stopPhrases: string[];
  /** Números por extenso → como exibir na quantidade ("dois" → "2", "meia" → "meia"). */
  numberWords: Record<string, string>;
  /** "sem", "without", "ohne"…: o alimento seguinte não foi comido ("hambúrguer sem queijo"). */
  withoutWords: string[];
  /** O que mais diz que um alimento não foi comido: "não", "em vez de", "troquei". */
  negation: NegationRules;
  /** "metade", "um quarto", "e meia"… */
  fractions: FractionRules;
  /** Promessas de rótulo com nome de alimento, que só descrevem o item: "zero açúcar", "sugar free". */
  labelClaims?: string[];
  /** Formas simples de um diminutivo: "saladinha" → "salada", "suquinho" → "suco". */
  baseForms?: (word: string) => string[];
  /**
   * Letras diferentes com o mesmo som, para entender erros de escrita ("xuxu", "serveja"):
   * trocas aplicadas em ordem à palavra normalizada, com "ç" já escrito como "ss".
   */
  sounds?: [RegExp, string][];
  /** Palavras comuns que parecem um alimento com erro de escrita, mas não são. */
  notTypos?: string[];
  /** Unidades de medida: "fatia", "xícara", "cup", "Scheibe"… */
  units: string[];
  /** Ligação entre quantidade/alimento e complemento: "de", "of", "di"… */
  ofWords: string[];
  /** Complemento de unidades compostas: "colher de sopa", "cuillère à soupe". */
  unitComplements?: { units: string[]; joiners: string[]; kinds: string[] };
  /**
   * Como um alimento "absorve" o sabor:
   * - after: "bolo de cenoura" (português, espanhol, francês, italiano);
   * - before: "carrot cake" (inglês);
   * - none: palavras compostas, como "Karottenkuchen" (alemão), ficam na base.
   */
  absorbs: 'after' | 'before' | 'none';
  /**
   * Palavras compostas desconhecidas são reconhecidas pela última parte:
   * "Kirschkuchen" → Kuchen, "Ziegenkäse" → Käse (alemão).
   */
  compounds?: boolean;
  /** Onde ficam os detalhes do alimento: "frango grelhado" (after) ou "grilled chicken" (before). */
  qualifiers: 'after' | 'before';
  /**
   * Nomes de alimento que também são adjetivos: colados em outro alimento, são só um
   * detalhe dele ("banana frita" não é banana mais batata frita, "sweet popcorn" não
   * soma um doce). Sozinhos ou depois de "com", continuam sendo alimentos.
   */
  adjectives?: string[];
}

/** Gera as formas singular/plural de unidades, para listar menos palavras. */
export const withPlurals = (words: string[], plural: (w: string) => string = (w) => `${w}s`) =>
  words.flatMap((w) => [w, plural(w)]);
