import { isValidISODate } from '../domain/dates';
import { isMealType } from '../domain/meals';
import type { MealItem, MealType } from '../domain/types';

/*
 * Rascunhos do registro de refeição: o que a pessoa escreveu e ainda não salvou. Ficam no
 * localStorage, gravados a cada mudança, então resistem também a um app fechado de repente.
 * Há um para a refeição nova e um para cada refeição em edição. Não entram no backup.
 */
export interface MealDraft {
  date: string;
  time: string;
  type: MealType;
  items: (Omit<MealItem, 'id'> & { id?: string })[];
  notes: string;
  /** O que estava no campo de texto e ainda não tinha virado item. */
  text: string;
}

interface StoredDraft {
  draft: MealDraft;
  savedAt: number;
  /** `updatedAt` da refeição em edição: se ela mudou depois, o rascunho não vale mais. */
  base?: number;
}

const KEY = 'eatmate:drafts';
/** Depois disso, a refeição já foi registrada de outro jeito ou esquecida. */
export const DRAFT_DAYS = 7;
const DRAFT_MS = DRAFT_DAYS * 24 * 60 * 60 * 1000;

/** O rascunho da refeição nova; os outros usam o id da refeição. */
export const NEW_MEAL = 'new';

const isDraft = (value: unknown): value is MealDraft => {
  const d = value as Partial<MealDraft> | null | undefined;
  return (
    typeof d?.date === 'string' &&
    isValidISODate(d.date) &&
    isMealType(d.type) &&
    [d.time, d.notes, d.text].every((text) => typeof text === 'string') &&
    Array.isArray(d.items) &&
    d.items.every((item) => typeof item?.name === 'string')
  );
};

function readAll(): Record<string, StoredDraft> {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, StoredDraft>;
    const since = Date.now() - DRAFT_MS;
    return Object.fromEntries(
      Object.entries(data).filter(([, s]) => s?.savedAt >= since && isDraft(s.draft)),
    );
  } catch {
    return {};
  }
}

export function readDraft(slot: string, base?: number): MealDraft | undefined {
  const stored = readAll()[slot];
  return stored && stored.base === base ? stored.draft : undefined;
}

/** Guarda o rascunho; sem `draft`, apaga. */
export function writeDraft(slot: string, draft: MealDraft | undefined, base?: number): void {
  const drafts = readAll();
  if (!draft && !drafts[slot]) return;
  if (draft) drafts[slot] = { draft, savedAt: Date.now(), ...(base ? { base } : {}) };
  else delete drafts[slot];
  try {
    localStorage.setItem(KEY, JSON.stringify(drafts));
  } catch {
    // Sem espaço ou sem localStorage: o registro continua funcionando, só sem rascunho.
  }
}

export function clearDrafts(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Sem localStorage: nada a apagar.
  }
}
