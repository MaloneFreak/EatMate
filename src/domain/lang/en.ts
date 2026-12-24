import { withPlurals, type LanguageRules } from './types';

/** "berries" → "berry", "potatoes" → "potato", "sandwiches" → "sandwich", "eggs" → "egg". */
function singularize(word: string): string {
  if (word.length <= 3 || /\d/.test(word)) return word;
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('oes')) return word.slice(0, -2);
  if (/(ch|sh|ss|x|z)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

export const en: LanguageRules = {
  language: 'en',
  singularize,
  separators: ['and', 'with', 'or', 'plus'],
  stopwords: [
    'i', 'we', 'ate', 'eat', 'eats', 'eaten', 'eating', 'had', 'has', 'have', 'having', 'drank', 'drink',
    'drinks', 'drinking', 'drunk', 'grabbed', 'snacked', 'tried', 'got', 'the', 'some', 'any', 'my', 'our',
    'of', 'for', 'at', 'in', 'on', 'to', 'from', 'then', 'also', 'just', 'only', 'little', 'bit', 'lot',
    'lots', 'much', 'many', 'very', 'really', 'few', 'couple', 'today', 'yesterday', 'morning', 'afternoon',
    'evening', 'night', 'tonight', 'breakfast', 'brunch', 'lunch', 'dinner', 'supper', 'meal', 'dessert',
    'as', 'like', 'about', 'around', 'after', 'before', 'while', 'was', 'were', 'it', 'that', 'this',
    'these', 'those', 'too', 'extra', 'without',
  ],
  stopPhrases: ['afternoon tea', 'high tea', 'tea time'],
  numberWords: {
    a: '1', an: '1', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7',
    eight: '8', nine: '9', ten: '10', half: '',
  },
  units: [
    'capsule', 'capsules', 'tablet', 'tablets', 'pill', 'pills', 'softgel', 'softgels',
    ...withPlurals(['piece', 'slice', 'cup', 'mug', 'bowl', 'plate', 'plateful', 'spoon', 'spoonful',
      'tablespoon', 'teaspoon', 'can', 'bottle', 'portion', 'serving', 'helping', 'handful', 'scoop', 'bar',
      'packet', 'pack', 'bag', 'pot', 'gram', 'liter', 'litre', 'ounce', 'pound', 'tbsp', 'tsp', 'stick']),
    'glass', 'glasses', 'g', 'gr', 'kg', 'ml', 'l', 'oz', 'lb', 'lbs',
  ],
  withoutWords: ['without', 'no', 'nor'],
  labelClaims: [
    'sugar free', 'zero sugar', 'no added sugar', 'no sugar added', 'low sugar', 'less sugar',
    'reduced sugar', 'fat free', 'low fat', 'egg free', 'nut free', 'salt free', 'low salt',
    'no added salt', 'reduced salt', 'dairy free', 'milk free', 'meat free',
  ],
  sounds: [
    [/yog[aeou]+r?t/, 'yogurt'], [/ower/, 'our'], [/tz/g, 's'], [/ph/g, 'f'], [/ck/g, 'k'], [/c(?=[eiy])/g, 's'], [/[cq](?!h)/g, 'k'], [/z/g, 's'], [/y/g, 'i'],
    [/ee|ea/g, 'i'], [/wh/g, 'w'], [/e$/, ''],
  ],
  notTypos: (
    'been great call called later makes comes come late minutes meet meets takes take role lives ' +
    'live match model james china code sales speed teams team lines line putting rise cards card ' +
    'matters cheap wins chair creating chain mayor pages page creative latter matt chances barely ' +
    'chart choices choice duke minds mind winners winner studying smooth ross walter ministers ' +
    'brave brand brands mouse stopping barry lover lovers stays stay burns carries beats winds ' +
    'mines stake bride bridges chile rides ride shout shot streak friend friends school office ' +
    'party home house kitchen place mother father brother sister wife husband kids child children ' +
    'sharing share shared store close better break breaking space same time table martin oliver ' +
    'charlie chris linda peter cook cooked cooking works working walk walking weekend holiday ' +
    'before leftover leftovers spare ' +
    'bitter sweat raising leak crime chaos reserve'
  ).split(' '),
  ofWords: ['of'],
  absorbs: 'before',
  qualifiers: 'before',
  adjectives: ['sweet', 'salt'],
};
