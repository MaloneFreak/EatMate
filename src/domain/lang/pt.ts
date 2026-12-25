import { withOf, withPlurals, type LanguageRules } from './types';

/** Plural → singular aproximado: "pães" → "pao", "torradas" → "torrada". */
function singularize(word: string): string {
  if (word.length <= 3 || /\d/.test(word)) return word;
  // "franceses" → "frances" (e depois "france", como o próprio "frances").
  if (word.endsWith('eses')) word = word.slice(0, -2);
  if (word.endsWith('oes') || word.endsWith('aes')) return `${word.slice(0, -3)}ao`;
  if (word.endsWith('ais')) return `${word.slice(0, -3)}al`;
  if (word.endsWith('eis')) return `${word.slice(0, -3)}el`;
  if (word.endsWith('ois')) return `${word.slice(0, -3)}ol`;
  if (word.endsWith('res') || word.endsWith('zes')) return word.slice(0, -2);
  if (word.endsWith('ns')) return `${word.slice(0, -2)}m`;
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

/**
 * Diminutivo → formas simples possíveis, já sem acentos e no singular: "arrozinho" → arroz,
 * "saladinha" → salada, "suquinho" → suco, "macarrãozinho" → macarrão. Só vale a que for alimento.
 */
function baseForms(word: string): string[] {
  const [, stem, gender] = /^(.{2,})inh([oa])$/.exec(word) ?? [];
  if (!stem || !gender) return [];
  const root = stem.replace(/qu$/, 'c').replace(/gu$/, 'g');
  return [
    stem,
    // "pãozinho", "pãezinhos", "chazinho"
    ...(stem.endsWith('z') ? [stem.slice(0, -1), `${stem.slice(0, -3)}ao`] : []),
    ...[gender, 'e', gender === 'o' ? 'a' : 'o'].flatMap((ending) => [root + ending, stem + ending]),
  ];
}

export const pt: LanguageRules = {
  language: 'pt',
  singularize,
  baseForms,
  separators: ['e', 'com', 'ou', 'mais', 'mas', 'porem', 'entao', 'sim'],
  stopwords: [
    // verbos e marcadores de tempo
    'comi', 'come', 'comer', 'comendo', 'comemos', 'tomei', 'tomar', 'tomando', 'tomamos', 'bebi',
    'beber', 'bebendo', 'bebemos', 'almocei', 'jantei', 'lanchei', 'belisquei', 'provei', 'peguei',
    'fiz', 'foi', 'era', 'teve', 'tinha', 'eu', 'hoje', 'ontem', 'agora', 'cedo', 'depois', 'antes',
    'noite', 'manha', 'tarde', 'madrugada', 'almoco', 'jantar', 'janta', 'ceia', 'desjejum',
    'refeicao', 'sobremesa', 'entrada', 'acompanhamento',
    // artigos, preposições e afins
    'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'num', 'numa', 'ao', 'aos', 'a', 'o',
    'as', 'os', 'em', 'por', 'pelo', 'pela', 'para', 'pra', 'pro', 'que', 'sem', 'meu', 'minha',
    'um', 'uma', 'uns', 'umas', 'algum', 'alguma', 'alguns', 'algumas', 'tipo', 'vez', 'vezes',
    // intensidade
    'pouco', 'pouca', 'pouquinho', 'muito', 'muita', 'bastante', 'menos', 'tambem', 'so', 'apenas',
    'bem', 'meio', 'meia', 'metade',
  ],
  stopPhrases: ['cafe da manha', 'cafe de manha', 'cafe da tarde', 'lanche da manha', 'lanche da tarde',
    'em vez disso', 'ao inves disso', 'no lugar disso', 'no lugar', 'meio dia', 'meia noite', 'meia hora'],
  numberWords: {
    um: '1', uma: '1', dois: '2', duas: '2', tres: '3', quatro: '4', cinco: '5', seis: '6',
    sete: '7', oito: '8', nove: '9', dez: '10', onze: '11', doze: '12', treze: '13', quatorze: '14',
    catorze: '14',
    quinze: '15', vinte: '20', meio: '', meia: '',
  },
  units: [
    ...withPlurals(['unidade', 'fatia', 'copo', 'xicara', 'colherada', 'prato', 'concha', 'pedaco', 'lata',
      'latinha', 'garrafa', 'pote', 'tigela', 'bola', 'taca', 'dose', 'caneca', 'punhado', 'rodela', 'folha',
      'espiga', 'barra', 'pacote', 'file', 'scoop', 'medida', 'gomo', 'grama', 'litro',
      'capsula', 'comprimido', 'sache']),
    'un', 'und', 'fatiazinha', 'copinho', 'xicrinha', 'colher', 'colheres', 'pratinho', 'porcao', 'porcoes',
    'pedacinho', 'garrafinha', 'potinho', 'cumbuca', 'pacotinho', 'saquinho', 'cacho', 'duzia', 'duzias',
    'g', 'gr', 'kg',
    'quilo', 'ml', 'l',
  ],
  withoutWords: ['sem', 'nem'],
  negation: {
    words: (
      'nao|naum|nunca|jamais|nada|nenhum|nenhuma|tampouco|n comi|n tomei|n bebi|n almocei|n jantei|' +
      'n tive|n teve|n tinha|deixei|pulei|evitei|dispensei|recusei|esqueci|parei de|tirei'
    ).split('|'),
    nothing: ['nada'],
    exceptions: (
      'quase nada|quase nao|quase nenhum|quase nenhuma|nada alem|nada mais que|nada menos que|' +
      'nada mais nada menos que|nao mais que|a nao ser|se nao me engano|nao deixei|nao esqueci|' +
      'nao pulei|nao evitei'
    ).split('|'),
    partial: (
      'muito|muita|muitos|muitas|tanto|tanta|tudo|todo|toda|todos|todas|inteiro|inteira|metade|resto|' +
      'resisti|resistir|gostei|curti|repeti|terminei|acabei|exagerei|aguentei|terminar|acabar|anotar|' +
      'anotei|registrar|registrei|marcar|marquei'
    ).split('|'),
    only: 'so|somente|apenas|unicamente'.split('|'),
    but: 'mas|porem|contudo|entretanto|entao|senao|sim'.split('|'),
    or: 'ou|nem'.split('|'),
    ate: (
      'comi|comemos|comeu|tomei|tomamos|bebi|bebemos|belisquei|provei|experimentei|peguei|pedi|' +
      'pedimos|fiz|foi|fui|escolhi|preferi|optei'
    ).split('|'),
    meals: 'almocei|almocamos|jantei|jantamos|lanchei'.split('|'),
    otherVerbs: (
      'comer|comendo|comido|tomar|tomando|beber|bebendo|almocar|lanchar|repetir|quis|queria|quero|' +
      'tive|tinha|tem|teve|tenho|ter|havia|houve|sobrou|usei|coloquei|botei|pus|encontrei|achei|' +
      'comprei|consegui|pude|podia|posso|gosto|fiquei|deu|acho|porque|pois|estou|estava|esta|ne'
    ).split('|'),
    within: 'no|na|nos|nas|do|da|dos|das'.split('|'),
    insteadOf: withOf('em vez|ao inves|inves|no lugar|em lugar'.split('|'), 'de do da dos das'),
    except: 'exceto|tudo menos|todos menos|com excecao de|com excecao do|com excecao da'.split('|'),
    swaps: {
      verbs: 'troquei|trocamos|trocado|trocada|substitui|substituido|substituida'.split('|'),
      to: 'por|pelo|pela|pelos|pelas'.split('|'),
    },
  },
  fractions: {
    halves: ['metade'],
    parts: { metades: 2, quarto: 4, quartos: 4, terco: 3, tercos: 3 },
    andHalf: 'e meia|e meio'.split('|'),
    pairs: ['par'],
    halfAndHalf: ['meio a meio', 'metade metade'],
  },
  labelClaims: [
    'zero acucar', 'sem adicao de acucar', 'sem adicao de acucares', 'baixo teor de sodio',
    'zero gordura', 'baixo teor de gordura',
  ],
  sounds: [
    [/^[iy]orgut/, 'iogurt'], [/tz/g, 's'], [/ei(?=[xjrg])/g, 'e'], [/ou/g, 'o'],
    [/a(o|um|un)$/, 'au'], [/ch|sh/g, 'x'], [/ss|sc(?=[ei])|c(?=[ei])|z/g, 's'], [/g(?=[ei])/g, 'j'],
    [/([gq])u(?=[ei])/g, '$1'], [/[cq]/g, 'k'], [/([nl])h/g, '$1i'], [/h/g, ''], [/y/g, 'i'], [/w/g, 'v'],
    [/l(?![aeioul])/g, 'u'], [/m(?![aeioum])/g, 'n'], [/e$/, 'i'], [/o$/, 'u'],
  ],
  notTypos: (
    'parte partes pais centro centros neste nesta nestes nestas filho filha filhos filhas longo ' +
    'longos longa caminho caminhos questao questoes viagem viagens natal marca marcas carta cartas ' +
    'rosto casal casais passada passado passar passam passe passei sozinha sozinho perda perdas ' +
    'pedra pedras cozinha cheia cheio namorada pista pistas grave cancao beijo beijos perna pernas ' +
    'corpo corpos salao preta coroa limpa limpo garota garotas composta copia elite pesado pesada ' +
    'salas adeus bolso cortes corte poeta sairam venho doze marcha tento gratis ruins ruim belas ' +
    'barro barros make dente dentes calca calcas bacana horario habito habitos palmas bruto ' +
    'quintal atras maio china milhao milhoes atender comercio paul paulo carla carol carlos martin ' +
    'martins marques mateus charlie outra outras outro outros tempo carro carros linda lindo perto ' +
    'baixo banho vindo falta casa mesa correto feira praia escola sala quarto primo prima amigo ' +
    'amiga amigos irma irmao trabalho ' +
    'barata barato pesca pescar borracha pagos parto passava bordo baile afogado'
  ).split(' '),
  ofWords: ['de', 'do', 'da'],
  unitComplements: { units: ['colher', 'colheres'], joiners: ['de'], kinds: ['sopa', 'cha', 'sobremesa', 'cafe'] },
  absorbs: 'after',
  qualifiers: 'after',
  adjectives: [
    'frita', 'fritas', 'doce', 'doces', 'salgado', 'salgados', 'misto', 'mistos', 'frio', 'frios',
    'executivo', 'americano',
  ],
};
