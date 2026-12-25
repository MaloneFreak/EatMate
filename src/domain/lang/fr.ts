import { withOf, withPlurals, type LanguageRules } from './types';

/** "pommes" → "pomme", "gâteaux" → "gateau". */
function singularize(word: string): string {
  if (word.length <= 3 || /\d/.test(word)) return word;
  if ((word.endsWith('s') && !word.endsWith('ss')) || word.endsWith('x')) return word.slice(0, -1);
  return word;
}

export const fr: LanguageRules = {
  language: 'fr',
  singularize,
  separators: ['et', 'avec', 'ou', 'plus', 'alors', 'donc', 'oui'],
  stopwords: [
    // verbos, pronomes e marcadores de tempo
    'j', 'je', 'ai', 'as', 'avons', 'mange', 'manges', 'mangee', 'manger', 'mangeons', 'bu', 'bois', 'boire',
    'pris', 'prendre', 'prends', 'avale', 'grignote', 'goute', 'deguste', 'dejeune', 'dine', 'commande',
    'fait', 'eu', 'est', 'etait', 'suis', 'c', 'il', 'elle', 'on', 'nous', 'me', 'm', 'moi', 'chez',
    'aujourd', 'hui', 'hier', 'matin', 'midi', 'soir', 'heure', 'apres', 'avant', 'vers', 'pendant',
    'petit', 'dejeuner', 'dej', 'diner', 'gouter', 'souper', 'brunch', 'lunch', 'dessert', 'collation',
    'encas', 'repas', 'menu', 'entree', 'apero', 'aperitif', 'restaurant', 'resto', 'cantine', 'h',
    // começam nomes de alimentos ("barre de céréales", "plat du jour"), então não podem ser unidades
    'barre', 'plat',
    // artigos, preposições e afins
    'le', 'la', 'les', 'l', 'des', 'du', 'de', 'd', 'au', 'aux', 'a', 'en', 'pour', 'ce', 'cet', 'cette',
    'mon', 'ma', 'mes', 'comme', 'sans', 'y', 'un', 'une', 'quelques', 'plusieurs',
    // intensidade e tamanho
    'puis', 'ensuite', 'enfin', 'aussi', 'encore', 'peu', 'beaucoup', 'tres', 'trop', 'juste', 'seulement',
    'environ', 'moitie', 'petite', 'grand', 'grande', 'gros', 'grosse',
  ],
  stopPhrases: [
    'p tit dej', 'p tit dejeuner', 'ptit dej', 'ptit dejeuner', 'a la place', 'demi heure',
    // "mais" (conjunção) vira "maïs" sem acento: "des pâtes mais pas de fromage"
    ...['pas', 'plus', 'sans', 'aussi', 'seulement', 'juste', 'j', 'je', 'on', 'il', 'elle', 'c', 'pour',
      'avec', 'que', 'un', 'une', 'des', 'du', 'de', 'd', 'le', 'la', 'les'].map((w) => `mais ${w}`),
  ],
  numberWords: {
    un: '1', une: '1', deux: '2', trois: '3', quatre: '4', cinq: '5', six: '6', sept: '7', huit: '8',
    neuf: '9', dix: '10', onze: '11', douze: '12', quinze: '15', vingt: '20', demi: '', demie: '',
  },
  units: [
    'gelule', 'gelules', 'capsule', 'capsules', 'comprime', 'comprimes',
    ...withPlurals(['tranche', 'tasse', 'verre', 'bol', 'mug', 'assiette', 'cuillere', 'cuilleree',
      'canette', 'bouteille', 'brique', 'boite', 'pot', 'barquette', 'portion', 'poignee', 'pincee', 'part',
      'boule', 'tablette', 'carre', 'rondelle', 'quartier', 'feuille', 'grappe', 'sachet', 'paquet',
      'louche', 'gorgee', 'pinte', 'chope', 'flute', 'douzaine', 'bout', 'gramme', 'kilo', 'litre']),
    'morceau', 'morceaux', 'g', 'gr', 'kg', 'ml', 'cl', 'dl', 'l',
  ],
  withoutWords: ['sans', 'ni'],
  negation: {
    words: (
      'pas|non|jamais|rien|aucun|aucune|n ai plus|ai saute|avons saute|evite|refuse|oublie|laisse'
    ).split('|'),
    nothing: ['rien'],
    exceptions: (
      'pas mal|pas que|pas seulement|pas plus que|pas plus de|pas loin de|rien que|rien d autre que|' +
      'rien de plus que|presque pas|presque rien|presque aucun|presque aucune|sauf erreur|pas oublie|' +
      'pas saute|pas evite'
    ).split('|'),
    partial: (
      'beaucoup|tout|toute|tous|toutes|entier|entiere|moitie|reste|resiste|resister|fini|termine|trop|' +
      'tant|assez|aime|finir|terminer|note|noter|enregistre|enregistrer'
    ).split('|'),
    only: 'seulement|uniquement|juste|que'.split('|'),
    but: 'mais|sinon|donc|alors|si|oui'.split('|'),
    or: 'ou|ni'.split('|'),
    ate: 'mange|manges|mangee|mangeons|bu|pris|goute|grignote|avale|commande|choisi'.split('|'),
    meals: 'dejeune|dine'.split('|'),
    otherVerbs: (
      'ai|as|a|avons|avait|avais|y|eu|etait|n|ne|manger|boire|prendre|voulu|voulais|veux|pu|trouve|' +
      'mis|ajoute|achete|touche|envie|car|parce|crois|pense'
    ).split('|'),
    within: 'dans|sur'.split('|'),
    insteadOf: [
      ...withOf('au lieu|en lieu|a la place'.split('|'), 'de du des d'),
      ...'plutot que|plutot qu'.split('|'),
    ],
    except: 'sauf|excepte|tout sauf|tous sauf'.split('|'),
    swaps: { verbs: 'remplace|remplacee|echange|troque'.split('|'), to: 'par|contre|pour'.split('|') },
  },
  fractions: {
    halves: ['moitie'],
    parts: { moities: 2, quart: 4, quarts: 4, tiers: 3 },
    andHalf: 'et demie|et demi'.split('|'),
    pairs: ['paire'],
    halfAndHalf: ['moitie moitie', 'moitie et moitie'],
  },
  labelClaims: [
    'sans sucre ajoute', 'sans sucres ajoutes', 'zero sucre', 'zero sucres', 'allege en sucre', 'allegee en sucre', 'allege en sucres',
    'allegee en sucres',
  ],
  sounds: [
    [/tz/g, 's'],
    [/eau|au/g, 'o'], [/ph/g, 'f'], [/ai|ei/g, 'e'], [/qu/g, 'k'], [/c(?=[eiy])|z/g, 's'], [/c(?!h)/g, 'k'],
    [/g(?=[eiy])/g, 'j'], [/([^cs]|^)h/g, '$1'], [/y/g, 'i'], [/[ae][nm](?=[^aeiounm])/g, 'an'],
    [/([aeiourn])[tsdpx]$/, '$1'], [/e$/, ''],
  ],
  notTypos: (
    'temps fois annee annees chaque pense penser tant celle celles raison raisons donner donne ' +
    'vient viens tour tours tard nouvelle nouvelles match marche marches peine date dates seconde ' +
    'secondes terrain contrat groupe groupes radio table tables poids crise vote partie parties ' +
    'enquete seuls seule seul lutte souhaite boulot pages page courage sexe figure bizarre chateau ' +
    'liens monter tente cerveau series serie vieille vieilles biens bien crime termine canal ' +
    'portee pauvre pauvres richard limites quelle quelles courte courtes dette plainte course ' +
    'courses faire financiere jack foot oiseaux bureau bureaux tonnes manche folie pure galerie ' +
    'maurice marre paire free gris citer colline colonne pologne maillot plastique caisse caisses ' +
    'bateau bateaux plage touristes monstre panne camille marchand colombie thomas martin charles ' +
    'francoise francais tante oncle mere pere soeur frere copain copine enfant enfants maison ' +
    'cuisine travail ecole amis amie femme mari grand vacances fete samedi dimanche vivant quoique ' +
    'solde pires lyon nantes calais triple express expression coucou hello poussee semaine ' +
    'douleur bete betes baisser brise bleue frapper stable tome pieds'
  ).split(' '),
  ofWords: ['de', 'd', 'du', 'des', 'au', 'aux', 'a', 'la', 'l'],
  unitComplements: {
    units: ['cuillere', 'cuilleres', 'cuilleree', 'cuillerees'],
    joiners: ['a'],
    kinds: ['soupe', 'cafe', 'the', 'dessert'],
  },
  absorbs: 'after',
  qualifiers: 'after',
};
