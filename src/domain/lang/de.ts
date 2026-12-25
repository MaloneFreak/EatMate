import type { LanguageRules } from './types';

/**
 * Chave igual para singular e plural: "Tomaten"/"Tomate" → "tomat",
 * "Kekse"/"Keks" → "kek", "Nudeln"/"Nudel" → "nudel". (Umlaute já foram removidos.)
 */
function singularize(word: string): string {
  if (word.length <= 3 || /\d/.test(word)) return word;
  let key = word;
  if (key.length > 4 && key.endsWith('n')) key = key.slice(0, -1);
  if (key.length > 4 && key.endsWith('e')) key = key.slice(0, -1);
  if (key.length > 5 && key.endsWith('er')) key = key.slice(0, -2);
  if (key.length > 4 && key.endsWith('s') && !key.endsWith('ss')) key = key.slice(0, -1);
  return key;
}

export const de: LanguageRules = {
  language: 'de',
  singularize,
  separators: ['und', 'mit', 'oder', 'plus', 'sowie', 'aber', 'sondern', 'stattdessen'],
  stopwords: [
    'ich', 'wir', 'habe', 'hab', 'hatte', 'hatten', 'gegessen', 'esse', 'essen', 'isst', 'ass', 'getrunken',
    'trinke', 'trinken', 'trank', 'gefruhstuckt', 'zu', 'zum', 'zur', 'mittag', 'mittags', 'mittagessen',
    'abendessen', 'abendbrot', 'fruhstuck', 'abend', 'abends', 'morgens', 'morgen', 'heute', 'gestern',
    'nachmittag', 'nachmittags', 'vormittag', 'der', 'die', 'das', 'den', 'dem', 'des', 'etwas', 'bisschen',
    'viel', 'viele', 'wenig', 'sehr', 'nur', 'auch', 'noch', 'mein', 'meine', 'meinen', 'von', 'vom', 'aus',
    'als', 'dann', 'danach', 'nachtisch', 'zwischendurch', 'ohne', 'im', 'am', 'in',
    // mais verbos, pronomes e marcadores ("es gab", "hab mir… gemacht", "dazu ein Bier", "in der Früh")
    'es', 'gab', 'gibt', 'mir', 'uns', 'haben', 'hat', 'gehabt', 'genommen', 'nahm', 'probiert', 'genascht',
    'gemacht', 'genossen', 'bei', 'beim', 'nach', 'vor', 'fur', 'dazu', 'paar', 'einige', 'ca', 'circa', 'etwa',
    'ungefahr', 'wieder', 'schon', 'mal', 'fruh', 'ja',
    // nomes de refeição e de prato (inclusive regionais: Jause, Brotzeit, Vesper, Znüni…)
    'dessert', 'nachspeise', 'vorspeise', 'hauptspeise', 'hauptgericht', 'beilage', 'mahlzeit', 'snack',
    'imbiss', 'jause', 'brotzeit', 'vesper', 'zmorge', 'znuni', 'zmittag', 'zvieri', 'znacht',
  ],
  // "Tee ohne Zucker" não deve registrar o açúcar.
  stopPhrases: [
    'ohne zucker', 'ohne zuckerzusatz', 'ohne sussstoff', 'ohne milch', 'ohne sahne', 'ohne butter',
    'ohne sosse', 'ohne sauce', 'ohne salz', 'ohne fett', 'ohne ol', 'ohne kase', 'ohne fleisch', 'ohne mayo',
    'ohne ketchup', 'ohne brot', 'ohne eis', 'ohne kohlensaure',
  ],
  numberWords: {
    ein: '1', eine: '1', einen: '1', einem: '1', einer: '1', eins: '1', zwei: '2', drei: '3', vier: '4',
    funf: '5', sechs: '6', sieben: '7', acht: '8', neun: '9', zehn: '10', elf: '11', zwolf: '12',
    funfzehn: '15', zwanzig: '20', zweieinhalb: '2,5', dreieinhalb: '3,5', halb: '', halbe: '', halben: '',
    halber: '', halbes: '', eineinhalb: '1,5', anderthalb: '1,5',
  },
  units: [
    'dutzend', 'kilo', 'pfund', 'kapsel', 'kapseln', 'tablette', 'tabletten',
    'stuck', 'stucke', 'stuckchen', 'scheibe', 'scheiben', 'scheibchen', 'tasse', 'tassen', 'tasschen', 'glas',
    'glaser', 'glaschen', 'becher', 'teller', 'schussel', 'schusseln', 'schale', 'schalen', 'loffel',
    'essloffel',
    'el', 'teeloffel', 'kaffeeloffel', 'tl', 'dose', 'dosen', 'buchse', 'flasche', 'flaschen', 'portion',
    'portionen', 'handvoll', 'riegel', 'tafel', 'packung', 'packungen', 'paket', 'beutel', 'tute', 'kugel',
    'kugeln', 'kanne', 'karaffe', 'krug', 'mass', 'schoppen', 'viertel', 'achtel', 'prise', 'schuss', 'schluck',
    'zehe', 'stk', 'g', 'gramm', 'kg', 'ml', 'cl', 'dl', 'l', 'liter',
  ],
  withoutWords: ['ohne'],
  negation: {
    words: 'nicht|kein|keine|keinen|keinem|keiner|keines|nie|niemals|nichts|weder|nein'.split('|'),
    nothing: ['nichts'],
    after: 'verzichtet|weggelassen|ausgelassen'.split('|'),
    exceptions: (
      'fast kein|fast keine|fast keinen|fast nichts|kaum|nichts ausser|nichts anderes als|nichts als|' +
      'nicht mehr als|wenn ich mich nicht irre'
    ).split('|'),
    partial: (
      'viel|viele|vielen|ganz|ganze|ganzen|ganzes|alles|alle|halfte|rest|genug|aufgegessen|geschafft|' +
      'widerstehen|geschmeckt|schaffen|aufessen|notiert|eingetragen|aufgeschrieben|notieren|eintragen|' +
      'aufschreiben'
    ).split('|'),
    only: 'nur|bloss|lediglich'.split('|'),
    but: 'aber|sondern|stattdessen|dafur'.split('|'),
    or: 'oder|noch'.split('|'),
    ate: (
      'gegessen|getrunken|genommen|gehabt|probiert|genascht|bestellt|gemacht|esse|ass|trinke|trank|' +
      'nahm|gab'
    ).split('|'),
    meals: ['gefruhstuckt'],
    otherVerbs: (
      'habe|hab|haben|hat|hatte|hatten|essen|trinken|wollte|wollten|konnte|mochte|mag|war|waren|gibt|' +
      'bekommen|weil|denn|glaube|bin|ist|getan'
    ).split('|'),
    within: 'im|in|ins|auf|vom|zum'.split('|'),
    insteadOf: 'statt|anstatt|anstelle|an stelle'.split('|'),
    except: 'ausser|alles ausser'.split('|'),
    swaps: {
      verbs: 'ersetzt|ersetzte|getauscht|ausgetauscht|eingetauscht'.split('|'),
      to: 'durch|gegen'.split('|'),
    },
  },
  fractions: {
    halves: ['halfte'],
    parts: { halften: 2, viertel: 4, drittel: 3 },
    andHalf: 'und eine halbe|und einen halben|und ein halbes|und ein halber'.split('|'),
    pairs: [],
    halfAndHalf: ['halb und halb', 'halb halb'],
  },
  sounds: [
    [/gn/g, 'nj'], [/nais/, 'nes'],
    [/([aou])e/g, '$1'], [/ie/g, 'i'], [/ph|v/g, 'f'], [/ck/g, 'k'], [/c(?!h)/g, 'k'], [/tz/g, 'z'],
    [/y/g, 'i'], [/dt$|d$/, 't'], [/([aeiou])h(?![aeiou])/g, '$1'],
  ],
  notTypos: (
    'kommt leben berlin sagen sagte wegen gehen ganze ganzen alten alte alter altes lieber zeigen ' +
    'mehrere konnten kirche kirchen mitte weise reihe monat monate runde rund martin china schule ' +
    'schulen schuler gruppe gruppen kollege kollegen kollegin sender party cool kalte kalt warme ' +
    'krank kranke reichen karriere bieten herz herzen dritten vierten waffen polen brief briefe ' +
    'schrieb schweden schweiz schweizer breite breit stadten stadt besseren bessere langer lange ' +
    'kochen gekocht schmerzen speziell spezielle stern wechsel mission flucht munster mainz hafen ' +
    'hammer klasse klassen rauchen enden blaue blauen riesen tante onkel mutter vater bruder ' +
    'schwester schwestern freund freunde freundin kasse stuhl zimmer kuche arbeit buro madels frau ' +
    'mann kinder kind wieder leere leer klavier schreien trauer brunnen partie partien platte ' +
    'platten geladen eingeladen gelegen basel bonn hamburg philipp stephan robin thomas manuel ' +
    'feiern feier urlaub reise strand haus zuhause garten tisch ' +
    'toastschinken salatgurke salatgurken bierschinken bierwurst biersalami magen spitze schwere schwerer dunkel tropfen lacht muster'
  ).split(' '),
  ofWords: ['von'],
  absorbs: 'none',
  compounds: true,
  qualifiers: 'before',
};
