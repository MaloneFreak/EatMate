import { useMemo } from 'react';
import { useData } from '../data/DataProvider';
import { UNLOCK_DAYS, currentPeriod } from '../domain/periods';
import { findSwaps, type SwapPlan } from '../domain/swaps';
import { useNow } from './useNow';

/** Trocas dos 7 dias do relatório atual; `null` antes do termômetro ou sem nada a sugerir. */
export function useSwaps(): SwapPlan | null {
  const { meals, index, dates } = useData();
  const clock = useNow();
  return useMemo(() => {
    const period = dates.length >= UNLOCK_DAYS ? currentPeriod(dates) : null;
    return period ? findSwaps(meals, index, period, clock) : null;
  }, [meals, index, dates, clock]);
}
