import { isScored } from '../domain/groups';
import type { Food, Grade } from '../domain/types';
import { useI18n } from '../i18n/I18nProvider';

interface GradeBadgeProps {
  grade?: Grade | null;
  size?: 'sm' | 'md' | 'lg';
  /** Texto para leitores de tela; por padrão "Nota B — Boa". */
  label?: string;
  /** Texto do selo quando não há nota; por padrão "?". */
  empty?: string;
}

/** Quadradinho colorido com a nota (A–E). Sem nota, mostra "?". */
export function GradeBadge({ grade, size = 'sm', label, empty = '?' }: GradeBadgeProps) {
  const { t } = useI18n();
  const sizeClass = size === 'sm' ? '' : ` grade-${size}`;
  const text =
    label ?? (grade ? t.grades.badge(grade, t.grades.labels[grade]) : t.grades.unclassified);
  return (
    <span
      className={`grade${sizeClass}`}
      data-grade={grade ?? undefined}
      role="img"
      aria-label={text}
      title={text}
    >
      {grade ?? empty}
    </span>
  );
}

/** Nota de um alimento: a letra, "–" para suplementos (sem nota) ou "?" se não foi reconhecido. */
export function FoodBadge({ food }: { food?: Food | undefined }) {
  const { t } = useI18n();
  if (food && !isScored(food)) return <GradeBadge empty="–" label={t.grades.unscored} />;
  return <GradeBadge grade={food?.grade} />;
}
