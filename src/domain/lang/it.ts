import { withOf, type LanguageRules } from './types';

// Em italiano o plural muda a vogal final (mela → mele, pomodoro → pomodori);
// os plurais mais comuns estão como apelidos na base de alimentos. Uma regra
// genérica (tirar a vogal final) juntaria palavras diferentes: "pesca"/"pesce"
// (pêssego/peixe) e "pera" → "per" (preposição).
const singularize = (word: string) => word;

export const it: LanguageRules = {
  language: 'it',
  singularize,
  separators: ['e', 'ed', 'con', 'col', 'coi', 'o', 'oppure', 'piu', 'ma', 'pero', 'invece', 'quindi', 'si'],
  stopwords: [
    // verbos e marcadores de tempo
    'ho', 'abbiamo', 'hai', 'mangiato', 'mangiata', 'mangiati', 'mangiate', 'mangio', 'mangiare', 'bevuto',
    'bevuta', 'bevuti', 'bevute', 'bevo', 'bere', 'preso', 'presa', 'presi', 'prese', 'prendo', 'fatto',
    'fatta', 'assaggiato', 'pranzato', 'cenato', 'sono', 'mi', 'ci', 'io', 'oggi', 'ieri', 'stamattina',
    'stamani', 'stasera', 'stanotte', 'mattina', 'pomeriggio', 'sera', 'notte', 'colazione', 'pranzo',
    'cena', 'merenda', 'spuntino', 'aperitivo', 'brunch', 'pasto', 'primo', 'secondo', 'contorno', 'dessert',
    // artigos, preposições e afins
    'il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'del', 'della', 'dello', 'dei', 'degli', 'delle', 'di', 'd',
    'al', 'alla', 'allo', 'ai', 'alle', 'a', 'ad', 'da', 'dal', 'dalla', 'dai', 'dalle', 'dall', 'in', 'nel',
    'nella', 'nei', 'nelle', 'nell', 'sul', 'sulla', 'sui', 'sulle', 'sull', 'per', 'poi', 'anche', 'solo',
    'mio', 'mia', 'miei', 'mie', 'che', 'dopo', 'prima', 'senza', 'qualche', 'alcuni', 'alcune', 'altro',
    'altra', 'altri', 'altre', 'ancora', 'circa', 'ne', 'mezzogiorno', 'mezzanotte',
    // intensidade e tamanho
    'poco', 'poca', 'pochi', 'poche', 'pochino', 'po', 'molto', 'molta', 'molti', 'molte', 'tanto', 'tanta',
    'tanti', 'tante', 'bel', 'grande', 'grandi', 'piccolo', 'piccola', 'piccoli', 'piccole',
  ],
  stopPhrases: [
    'al suo posto', 'mezza giornata', 'mezz ora',
    'senza zuccheri aggiunti', 'senza zucchero', 'senza zuccheri', 'senza lattosio', 'senza glutine',
    'fatto in casa', 'fatta in casa', 'fatti in casa', 'fatte in casa',
  ],
  numberWords: {
    un: '1', uno: '1', una: '1', due: '2', tre: '3', quattro: '4', cinque: '5', sei: '6', sette: '7',
    otto: '8', nove: '9', dieci: '10', undici: '11', dodici: '12', quindici: '15', venti: '20', mezzo: '',
    mezza: '',
  },
  units: [
    'capsula', 'capsule', 'compressa', 'compresse', 'pastiglia', 'pastiglie',
    'dozzina', 'dozzine', 'chilo', 'chili', 'pezzo', 'pezzi', 'pezzetto', 'pezzetti', 'fetta', 'fette',
    'fettina', 'fettine', 'tazza', 'tazze',
    'tazzina', 'tazzine', 'bicchiere', 'bicchieri', 'calice', 'calici', 'boccale', 'boccali', 'pinta',
    'pinte', 'piatto', 'piatti', 'ciotola', 'ciotole', 'scodella', 'scodelle', 'cucchiaio', 'cucchiai',
    'cucchiaino', 'cucchiaini', 'mestolo', 'mestoli', 'misurino', 'misurini', 'lattina', 'lattine',
    'bottiglia', 'bottiglie', 'porzione', 'porzioni', 'manciata', 'manciate', 'pallina', 'palline',
    'tavoletta', 'tavolette', 'vasetto', 'vasetti', 'vaschetta', 'vaschette',
    'confezione', 'confezioni', 'pacchetto', 'pacchetti', 'busta', 'buste', 'bustina', 'bustine',
    'scatola', 'scatole', 'scatoletta', 'scatolette', 'trancio', 'tranci', 'spicchio', 'spicchi', 'foglia',
    'foglie', 'filo', 'goccio', 'goccia', 'gocce', 'zolletta', 'zollette', 'g', 'gr', 'grammi', 'grammo',
    'etto', 'etti', 'kg', 'ml', 'cl', 'l', 'litro', 'litri',
  ],
  withoutWords: ['senza', 'ne'],
  negation: {
    words: (
      'non|mai|niente|nulla|nessun|nessuno|nessuna|nemmeno|neanche|ho saltato|abbiamo saltato|evitato|' +
      'rifiutato|dimenticato|lasciato|no'
    ).split('|'),
    nothing: ['niente', 'nulla'],
    exceptions: (
      'quasi niente|quasi nessun|quasi nessuna|quasi non|niente altro che|nient altro che|altro che|' +
      'non piu di|non piu che|niente male|se non sbaglio|non ho saltato|non ho dimenticato|' +
      'non ho evitato'
    ).split('|'),
    partial: (
      'molto|molta|molti|molte|tanto|tanta|troppo|tutto|tutta|tutti|tutte|intero|intera|meta|resto|' +
      'resistito|finito|abbastanza|piaciuto|piaciuta|finire|annotare|annotato|segnare|segnato|' +
      'registrare|registrato'
    ).split('|'),
    only: 'solo|soltanto|solamente'.split('|'),
    but: 'ma|pero|bensi|invece|quindi|si'.split('|'),
    or: 'o|oppure|ne'.split('|'),
    ate: (
      'mangiato|mangiata|mangiati|mangiate|bevuto|bevuta|preso|presa|assaggiato|ordinato|scelto'
    ).split('|'),
    meals: 'pranzato|cenato'.split('|'),
    otherVerbs: (
      'ho|abbiamo|avevo|aveva|ha|avuto|mangiare|bere|prendere|voluto|volevo|voglio|potuto|messo|usato|' +
      'trovato|comprato|fatto|era|erano|c|riuscito|toccato|andava|perche|credo|penso|sto|stavo|stava'
    ).split('|'),
    within: 'nel|nella|nei|nelle|nell|sul|sulla|sui|sulle|sull|del|della|dello|dell|dei|delle'.split('|'),
    insteadOf: withOf('invece|al posto'.split('|'), 'di d del dell della dello dei degli delle'),
    except: 'tranne|eccetto|tutto tranne|tutto meno'.split('|'),
    swaps: { verbs: 'sostituito|sostituita|scambiato|rimpiazzato'.split('|'), to: ['con'] },
  },
  fractions: {
    halves: ['meta'],
    parts: { quarto: 4, quarti: 4, terzo: 3, terzi: 3 },
    andHalf: 'e mezza|e mezzo'.split('|'),
    pairs: ['paio'],
    halfAndHalf: ['meta e meta', 'meta meta'],
  },
  labelClaims: [
    'senza zuccheri aggiunti', 'senza zucchero aggiunto', 'zero zuccheri', 'zero zucchero',
  ],
  sounds: [
    [/tz/g, 'z'],
    [/ch/g, 'k'], [/gh/g, 'g'], [/c?q/g, 'k'], [/c(?!c?[ei])/g, 'k'], [/gn/g, 'ni'], [/gli/g, 'li'],
    [/^h|(?<=[^s])h/g, ''], [/[yj]/g, 'i'], [/x/g, 's'], [/w/g, 'v'],
  ],
  notTypos: (
    'parte parti meglio morte morto morta consiglio conto maggio mente piazza piazze colpa presto ' +
    'papa carta carte costa costo costi campagna campagne porto porti nato canzone canzoni miglior ' +
    'santa coppia conte estate capelli avvocato persino composto grecia dando artista passati ' +
    'passato passata bordo gravi cani cane macchine macchina distretto animale animali michele ' +
    'cristiano martino martin stretto torre muore carino palla bomba ricetta catania colonna ' +
    'corretto pista ridotto argentina cerimonia compagnie compagnia salva affetto amare amato ' +
    'amici amico amica gamba gambe scale concetti banco portogallo tagliare campania tomba netto ' +
    'quinta splendida alice barba coperta fontana match penna ginocchio giacca ladro monastero ' +
    'conflitti accento marte sofia silvia abbraccio batte puzza colombo basilica margini mamma ' +
    'padre madre fratello sorella nonna nonno marito moglie figlio figlia figli casa cucina lavoro ' +
    'ufficio scuola festa vacanza spiaggia sala tavolo ' +
    'perde persa vieni troppa troppo panni passate'
  ).split(' '),
  ofWords: ['di', 'd', 'del', 'dell', 'della', 'dello', 'al', 'all', 'alla', 'allo', 'ai', 'agli', 'alle'],
  absorbs: 'after',
  qualifiers: 'after',
};
