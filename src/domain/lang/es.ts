import { withOf, withPlurals, type LanguageRules } from './types';

/**
 * Chave igual para singular e plural (não precisa ser a palavra real):
 * "tomates"/"tomate" → "tomat", "panes"/"pan" → "pan", "nueces"/"nuez" → "nuez".
 */
function singularize(word: string): string {
  if (word.length <= 3 || /\d/.test(word)) return word;
  let key = word;
  if (key.endsWith('s') && !key.endsWith('ss')) key = key.slice(0, -1);
  if (key.endsWith('e')) key = key.slice(0, -1);
  if (key.endsWith('c')) key = `${key.slice(0, -1)}z`;
  return key;
}

export const es: LanguageRules = {
  language: 'es',
  singularize,
  separators: ['y', 'e', 'con', 'o', 'u', 'mas', 'pero', 'sino', 'entonces', 'si'],
  stopwords: [
    'comi', 'como', 'comer', 'comido', 'comiendo', 'comimos', 'tome', 'tomo', 'tomar', 'tomado', 'bebi',
    'bebo', 'beber', 'bebido', 'desayune', 'almorce', 'cene', 'merende', 'desayunar', 'almorzar', 'cenar',
    'merendar', 'desayunamos', 'almorzamos', 'cenamos', 'merendamos', 'picar', 'pique', 'probe', 'yo', 'me',
    'hoy', 'ayer',
    'manana', 'tarde', 'noche', 'desayuno', 'almuerzo', 'comida', 'cena', 'merienda', 'postre', 'el', 'la',
    'los', 'las', 'lo', 'unos', 'unas', 'de', 'del', 'al', 'a', 'en', 'para', 'por', 'poco', 'poquito',
    'mucho', 'mucha', 'muchos', 'muy', 'bastante', 'solo', 'tambien', 'mi', 'mis', 'algo', 'que',
    'despues', 'luego', 'antes', 'sin', 'mediodia',
  ],
  stopPhrases: [
    'en su lugar', 'en vez de eso', 'en lugar de eso', 'medio dia', 'media noche', 'media manana', 'media hora',
  ],
  numberWords: {
    un: '1', una: '1', uno: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7',
    ocho: '8', nueve: '9', diez: '10', once: '11', doce: '12', trece: '13', catorce: '14', quince: '15',
    veinte: '20', medio: '', media: '',
  },
  units: [
    'capsula', 'capsulas', 'comprimido', 'comprimidos', 'pastilla', 'pastillas',
    ...withPlurals(['docena', 'kilo',
      'unidad', 'rebanada', 'taza', 'tacita', 'vaso', 'plato', 'cuchara', 'cucharada',
      'cucharadita', 'lata', 'botella', 'trozo', 'pedazo', 'punado', 'tazon', 'loncha', 'lonja', 'feta',
      'bola', 'barra', 'paquete', 'gramo', 'litro', 'porcion', 'copa', 'copita', 'jarra', 'pinta', 'cucharon'], (w) => (/[aeiou]$/.test(w) ? `${w}s` : `${w}es`)),
    'porciones', 'bol', 'boles', 'g', 'gr', 'kg', 'ml', 'l',
  ],
  withoutWords: ['sin', 'ni'],
  negation: {
    words: (
      'no|nunca|jamas|nada|ningun|ninguno|ninguna|tampoco|me salte|salte|evite|deje|rechace|olvide'
    ).split('|'),
    nothing: ['nada'],
    exceptions: (
      'casi nada|casi no|casi ningun|casi ninguna|nada mas que|nada menos que|nada aparte de|' +
      'no mas que|no mas de|a no ser|si no me equivoco|no deje|no olvide|no me salte|no evite'
    ).split('|'),
    partial: (
      'mucho|mucha|muchos|muchas|tanto|tanta|todo|toda|todos|todas|entero|entera|mitad|resto|resisti|' +
      'resistir|gusto|gustaron|repeti|termine|acabe|terminar|acabar|anotar|anote|registrar|registre|' +
      'apuntar|apunte'
    ).split('|'),
    only: 'solo|solamente|unicamente|nomas'.split('|'),
    but: 'pero|sino|entonces|si'.split('|'),
    or: 'o|u|ni'.split('|'),
    ate: (
      'comi|comimos|comido|tome|tomamos|tomado|bebi|bebimos|bebido|probe|pique|pedi|pedimos|elegi|' +
      'preferi|opte|cogi|hice'
    ).split('|'),
    meals: 'desayune|desayunado|almorce|almorzado|cene|cenado|merende|merendado'.split('|'),
    otherVerbs: (
      'comer|comiendo|tomar|tomando|beber|bebiendo|desayunar|almorzar|cenar|merendar|he|hemos|habia|' +
      'hubo|hay|quise|queria|quiero|tuve|tenia|tengo|use|puse|eche|encontre|compre|pude|puedo|' +
      'consegui|creo|porque|estoy|estaba|esta|era|fue'
    ).split('|'),
    within: 'en|del'.split('|'),
    insteadOf: withOf('en vez|en lugar'.split('|'), 'de del'),
    except: 'excepto|todo menos|todos menos|menos el|menos la'.split('|'),
    swaps: {
      verbs: (
        'cambie|cambiado|cambiada|sustitui|sustituido|sustituida|' +
        'reemplace|reemplazado|reemplazada'
      ).split('|'),
      to: ['por'],
    },
  },
  fractions: {
    halves: ['mitad'],
    parts: { mitades: 2, cuarto: 4, cuartos: 4, tercio: 3, tercios: 3 },
    andHalf: 'y media|y medio'.split('|'),
    pairs: ['par'],
    halfAndHalf: ['mitad y mitad', 'mitad mitad'],
  },
  labelClaims: [
    'sin azucar anadido', 'sin azucares anadidos', 'sin azucar agregada', 'sin azucar anadida',
    'cero azucar', 'zero azucar', 'bajo en azucar', 'baja en azucar', 'bajo en sal', 'baja en sal',
  ],
  sounds: [
    [/tz/g, 's'], [/ll/g, 'y'], [/v/g, 'b'], [/z|c(?=[ei])/g, 's'], [/g(?=[ei])/g, 'j'], [/([gq])u(?=[ei])/g, '$1'],
    [/[cq](?!h)/g, 'k'], [/([^cs]|^)h/g, '$1'], [/m(?=[bp])/g, 'n'],
  ],
  notTypos: (
    'parte partes otros otras cosas cosa mismo mismos menos mayor mayores millones argentina juego ' +
    'juegos pasar pasan pasado hijo hijos puesto puestos especial especiales fuerte fuertes manos ' +
    'mano principal plata fondo puerto fuente entrada entradas chica chicas chico casa casas canal ' +
    'marcha gratis flores tercera tercer planes plan pobre abogado grave comite moral martes salon ' +
    'altas alta bajos bajo pista zapatos ministro extrana cerrado cerrada caminos camino silla ' +
    'caras cara americana patio japones locos loco pensado bolsillo ancho grito gritos cadena ' +
    'salida salir vimos penas pena canta costado contado pesado pesada pasaje perra perro truco ' +
    'banos bano sexta sobra sobras parto tabaco martin tomas mateo fidel charlie carla carlos ' +
    'ramon julia lucas cocina trabajo oficina escuela amigo amiga amigos madre padre hermana ' +
    'hermano novia novio noche fiesta mesa sala cuarto ' +
    'pesca sepas creas trata mente natal rabia bonos quiso quedo principio chifa'
  ).split(' '),
  ofWords: ['de', 'del'],
  absorbs: 'after',
  qualifiers: 'after',
  adjectives: ['dulce', 'dulces', 'completo', 'completos', 'mixto', 'mixtos', 'maduro', 'maduros', 'americano',
    'asado', 'asados', 'tostada', 'tostadas'],
};
