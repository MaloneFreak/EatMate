import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { useData } from '../data/DataProvider';
import { isScored } from '../domain/groups';
import { classifiedAs, foodReasons, isCustomFood, isGoodReason } from '../domain/reasons';
import { swapOptions } from '../domain/swaps';
import type { Food, ScoredFood } from '../domain/types';
import { useI18n } from '../i18n/I18nProvider';
import { FoodBadge, GradeBadge } from './GradeBadge';
import { Sheet } from './Sheet';

interface FoodGradeProps {
  food?: Food | undefined;
  /** Como a pessoa escreveu, ex.: "Coca-cola". */
  name: string;
}

/** A nota de um alimento; tocar nela explica o motivo. Sem nota, é só o selo. */
export function FoodGrade({ food, name }: FoodGradeProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (!food || !isScored(food)) return <FoodBadge food={food} />;
  return (
    <>
      <button
        type="button"
        className="grade-btn"
        aria-label={`${t.grades.badge(food.grade, t.grades.labels[food.grade])}. ${t.why.open(name)}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <GradeBadge grade={food.grade} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t.why.title(food.grade)}
        description={
          food.name.toLowerCase() === name.toLowerCase() || isCustomFood(food)
            ? name
            : t.why.ratedAs(name, food.name)
        }
      >
        <Why food={food} />
      </Sheet>
    </>
  );
}

function Why({ food }: { food: ScoredFood }) {
  const { t } = useI18n();
  const { index } = useData();
  const w = t.why;
  const category = classifiedAs(food);
  const reasons = isCustomFood(food) ? [] : foodReasons(food);
  const options = swapOptions(food, index);
  // Com álcool, o recado é outro: quanto menos, melhor.
  const low = 'DE'.includes(food.grade) && food.group !== 'alcool';
  return (
    <div className="stack-sm">
      {isCustomFood(food) && (
        <p>{w.custom(category ? t.classify.options[category].label : t.groups[food.group])}</p>
      )}
      {reasons.length > 0 && (
        <ul className="why-reasons">
          {reasons.map((reason) => {
            const good = isGoodReason(reason);
            const Icon = good ? Plus : Minus;
            return (
              <li key={reason} data-good={good}>
                <Icon size={16} role="img" aria-label={good ? w.good : w.bad} />
                {w.reasons[reason]}
              </li>
            );
          })}
        </ul>
      )}
      <p className="small">
        <strong>{w.processing}:</strong> {t.nova[food.nova]}
      </p>
      {options.length > 0 && (
        <div className="swap-options why-options">
          <span className="muted small">{w.tryInstead}</span>
          <ul>
            {options.map((option) => (
              <li key={option.id}>
                <GradeBadge grade={option.grade} /> {option.name}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="muted small">
        {w.note}
        {low && ` ${w.noteLow}`}
      </p>
    </div>
  );
}
