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
  separators: ['and', 'with', 'or', 'plus', 'but', 'instead'],
  stopwords: [
    'i', 'we', 'ate', 'eat', 'eats', 'eaten', 'eating', 'had', 'has', 'have', 'having', 'drank', 'drink',
    'drinks', 'drinking', 'drunk', 'grabbed', 'snacked', 'tried', 'got', 'the', 'some', 'any', 'my', 'our',
    'of', 'for', 'at', 'in', 'on', 'to', 'from', 'then', 'also', 'just', 'only', 'little', 'bit', 'lot',
    'lots', 'much', 'many', 'very', 'really', 'few', 'couple', 'today', 'yesterday', 'morning', 'afternoon',
    'evening', 'night', 'tonight', 'breakfast', 'brunch', 'lunch', 'dinner', 'supper', 'meal', 'dessert',
    'as', 'like', 'about', 'around', 'after', 'before', 'while', 'was', 'were', 'it', 'that', 'this',
    'these', 'those', 'too', 'extra', 'without',
  ],
  stopPhrases: ['afternoon tea', 'high tea', 'tea time', 'half an hour', 'half hour'],
  numberWords: {
    a: '1', an: '1', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7',
    eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12', fifteen: '15', twenty: '20', half: '',
  },
  units: [
    'capsule', 'capsules', 'tablet', 'tablets', 'pill', 'pills', 'softgel', 'softgels',
    ...withPlurals(['piece', 'slice', 'cup', 'mug', 'bowl', 'plate', 'plateful', 'spoon', 'spoonful',
      'tablespoon', 'teaspoon', 'can', 'bottle', 'portion', 'serving', 'helping', 'handful', 'scoop', 'bar',
      'packet', 'pack', 'bag', 'pot', 'gram', 'liter', 'litre', 'ounce', 'pound', 'tbsp', 'tsp', 'stick']),
    'dozen', 'dozens', 'kilo', 'kilos', 'glass', 'glasses', 'g', 'gr', 'kg', 'ml', 'l', 'oz', 'lb', 'lbs',
  ],
  withoutWords: ['without', 'no', 'nor'],
  negation: {
    words: (
      'not|cannot|never|nothing|none|neither|didn t|didnt|don t|dont|haven t|havent|hadn t|hadnt|' +
      'hasn t|hasnt|wasn t|wasnt|weren t|werent|couldn t|couldnt|wouldn t|wouldnt|can t|cant|skipped|' +
      'avoided|refused|forgot|left out|passed on'
    ).split('|'),
    nothing: ['nothing', 'none'],
    exceptions: (
      'nothing but|nothing except|nothing other than|nothing more than|not more than|no more than|' +
      'almost no|almost none|almost nothing|hardly any|hardly ate any|barely any|didn t like|' +
      'didnt like|did not like|if i m not mistaken|didn t skip|didn t forget|didn t avoid'
    ).split('|'),
    partial: (
      'much|many|all|whole|entire|enough|half|rest|finish|finished|resist|help|enjoy|enjoyed|love|' +
      'loved|everything|lot|lots|log|logged|write|wrote|record|track|note'
    ).split('|'),
    only: 'only|just|solely|simply'.split('|'),
    but: 'but|instead|so'.split('|'),
    or: 'or|nor'.split('|'),
    ate: 'ate|eaten|had|drank|drunk|grabbed|got|tried|snacked|ordered|chose|picked|went'.split('|'),
    meals: [],
    otherVerbs: (
      'did|do|does|have|has|having|eat|eating|drink|drinking|want|wanted|feel|get|take|use|used|find|' +
      'touch|order|make|made|be|been|was|were|could|would|can|add|because|think|guess|am|is|are|m|' +
      'later|them|it'
    ).split('|'),
    within: 'in|on|from'.split('|'),
    insteadOf: 'instead of|rather than|in place of'.split('|'),
    except: 'except|except for|everything but|everything except|all but'.split('|'),
    swaps: { verbs: 'swapped|replaced|traded|switched'.split('|'), to: 'for|with'.split('|') },
  },
  fractions: {
    halves: [],
    parts: { halves: 2, quarter: 4, quarters: 4, third: 3, thirds: 3 },
    andHalf: ['and a half'],
    pairs: 'couple|pair'.split('|'),
    halfAndHalf: ['half and half', 'half half'],
  },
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
