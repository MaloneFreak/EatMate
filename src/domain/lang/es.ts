import { withPlurals, type LanguageRules } from './types';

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
  separators: ['y', 'e', 'con', 'o', 'u', 'mas'],
  stopwords: [
    'comi', 'como', 'comer', 'comido', 'comiendo', 'comimos', 'tome', 'tomo', 'tomar', 'tomado', 'bebi',
    'bebo', 'beber', 'bebido', 'desayune', 'almorce', 'cene', 'merende', 'desayunar', 'almorzar', 'cenar',
    'merendar', 'desayunamos', 'almorzamos', 'cenamos', 'merendamos', 'picar', 'pique', 'probe', 'yo', 'me', 'hoy', 'ayer',
    'manana', 'tarde', 'noche', 'desayuno', 'almuerzo', 'comida', 'cena', 'merienda', 'postre', 'el', 'la',
    'los', 'las', 'lo', 'unos', 'unas', 'de', 'del', 'al', 'a', 'en', 'para', 'por', 'poco', 'poquito',
    'mucho', 'mucha', 'muchos', 'muy', 'bastante', 'solo', 'tambien', 'mi', 'mis', 'algo', 'que',
    'despues', 'luego', 'antes', 'sin',
  ],
  stopPhrases: [],
  numberWords: {
    un: '1', una: '1', uno: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7',
    ocho: '8', nueve: '9', diez: '10', medio: '', media: '',
  },
  units: [
    'capsula', 'capsulas', 'comprimido', 'comprimidos', 'pastilla', 'pastillas',
    ...withPlurals(['unidad', 'rebanada', 'taza', 'tacita', 'vaso', 'plato', 'cuchara', 'cucharada',
      'cucharadita', 'lata', 'botella', 'trozo', 'pedazo', 'punado', 'tazon', 'loncha', 'lonja', 'feta',
      'bola', 'barra', 'paquete', 'gramo', 'litro', 'porcion', 'copa', 'copita', 'jarra', 'pinta', 'cucharon'], (w) => (/[aeiou]$/.test(w) ? `${w}s` : `${w}es`)),
    'porciones', 'bol', 'boles', 'g', 'gr', 'kg', 'ml', 'l',
  ],
  withoutWords: ['sin', 'ni'],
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
