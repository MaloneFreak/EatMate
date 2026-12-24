import { describe, expect, it } from 'vitest';
import { mainMealsSoFar } from './meals';

describe('refeições principais que já passaram', () => {
  it('seguem o relógio', () => {
    expect(mainMealsSoFar([], '08:00')).toEqual([]);
    expect(mainMealsSoFar([], '11:00')).toEqual(['cafe_manha']);
    expect(mainMealsSoFar([], '18:30')).toEqual(['cafe_manha', 'almoco']);
    // O jantar só entra quando é registrado: dá para jantar tarde.
    expect(mainMealsSoFar([], '23:50')).toEqual(['cafe_manha', 'almoco']);
  });

  it('e o que já foi registrado', () => {
    expect(mainMealsSoFar(['cafe_manha'], '08:00')).toEqual(['cafe_manha']);
    expect(mainMealsSoFar(['cafe_tarde'], '10:00')).toEqual(['cafe_manha', 'almoco']);
    expect(mainMealsSoFar(['jantar'], '18:00')).toEqual(['cafe_manha', 'almoco', 'jantar']);
  });

  it('a ceia da madrugada não encerra o dia', () => {
    expect(mainMealsSoFar(['ceia'], '01:00')).toEqual([]);
    expect(mainMealsSoFar(['ceia', 'cafe_manha'], '08:00')).toEqual(['cafe_manha']);
    expect(mainMealsSoFar(['ceia'], '22:30')).toEqual(['cafe_manha', 'almoco', 'jantar']);
  });
});
