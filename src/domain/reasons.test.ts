import { describe, expect, it } from 'vitest';
import { FoodIndex } from './foodIndex';
import { CLASSIFY_OPTIONS, isScored } from './groups';
import { classifiedAs, foodReasons, isGoodReason } from './reasons';
import { swapOptions } from './swaps';
import type { ScoredFood } from './types';

const index = new FoodIndex();
const scored = index.foods.filter(isScored);
const get = (id: string) => index.get(id) as ScoredFood;

describe('motivos da nota', () => {
  it('todo alimento com nota tem motivo, e o motivo combina com a letra', () => {
    for (const food of scored) {
      const reasons = foodReasons(food);
      const bad = reasons.filter((r) => !isGoodReason(r));
      expect(reasons.length, food.id).toBeGreaterThan(0);
      expect(new Set(reasons).size, food.id).toBe(reasons.length);
      if (food.grade === 'A') expect(bad, food.id).toEqual([]);
      if (['C', 'D', 'E'].includes(food.grade)) expect(bad.length, food.id).toBeGreaterThan(0);
    }
  });

  it('mostra primeiro o que ajuda, e o ultraprocessado sai da NOVA', () => {
    expect(foodReasons(get('iogurte'))).toEqual(['calcium', 'ultra', 'sugar']);
    expect(foodReasons(get('mel'))).toEqual(['almost_sugar']);
    expect(foodReasons(get('arroz_integral'))).toEqual(['whole']);
  });

  it('sugere só opções com nota melhor, e nenhuma para adoçar', () => {
    expect(swapOptions(get('mel'), index)).toEqual([]);
    for (const food of scored) {
      for (const option of swapOptions(food, index)) {
        expect(option.grade < food.grade, `${food.id} → ${option.id}`).toBe(true);
      }
    }
  });

  it('acha a categoria que a pessoa escolheu ao classificar', () => {
    for (const { key, group, grade, nova } of CLASSIFY_OPTIONS) {
      const food = { id: 'x', name: 'X', group, ...(grade && { grade }), ...(nova && { nova }) };
      expect(classifiedAs(food)).toBe(key);
    }
  });
});
