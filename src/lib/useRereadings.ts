import { useEffect, useMemo, useState } from 'react';
import { useData } from '../data/DataProvider';
import type { FoodIndex } from '../domain/foodIndex';
import {
  readName,
  rereadings,
  unknownNames,
  type Reading,
  type Rereading,
  type UnknownName,
} from '../domain/reread';

/** Tempo de leitura por vez, para a tela responder enquanto os nomes são lidos. */
const SLICE_MS = 8;

/** Leituras já feitas nesta sessão: a base de alimentos só muda com o idioma ou uma classificação. */
const cache = new WeakMap<FoodIndex, Map<string, Reading | undefined>>();

/** Alimentos do histórico que estavam sem classificação e o app reconhece agora. */
export function useRereadings(): Rereading[] {
  const { meals, index, settings, loading } = useData();
  const names = useMemo(() => (loading ? [] : unknownNames(meals, index)), [loading, meals, index]);
  const [read, setRead] = useState<{ names: UnknownName[]; index: FoodIndex }>();

  useEffect(() => {
    if (!names.length) return;
    const readings = cache.get(index) ?? new Map<string, Reading | undefined>();
    cache.set(index, readings);
    let next = 0;
    const work = () => {
      const until = performance.now() + SLICE_MS;
      while (next < names.length && performance.now() < until) {
        const { written } = names[next++]!;
        if (!readings.has(written)) readings.set(written, readName(written, index));
      }
      if (next < names.length) timer = window.setTimeout(work);
      else setRead({ names, index });
    };
    let timer = window.setTimeout(work);
    return () => window.clearTimeout(timer);
  }, [names, index]);

  return useMemo(() => {
    // Espera ler tudo: a lista não cresce debaixo do dedo.
    if (!settings || !names.length || read?.names !== names || read.index !== index) return [];
    return rereadings(names, (name) => cache.get(index)?.get(name), settings.leftUnknown);
  }, [settings, names, index, read]);
}
