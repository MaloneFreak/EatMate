import { useMemo, useRef, useState } from 'react';
import { useData } from '../data/DataProvider';
import { updateSettings } from '../data/repo';
import { addDays } from '../domain/dates';
import {
  GOALS,
  GOAL_DAYS,
  GOAL_SERVINGS,
  goalBaseline,
  isAvoidGoal,
  suggestGoal,
} from '../domain/goal';
import { weekOf } from '../domain/periods';
import type { WeeklyGoal } from '../domain/types';
import { useI18n } from '../i18n/I18nProvider';
import { goalTitle } from '../lib/goalTitle';
import { useNow } from '../lib/useNow';
import { GoalIcon } from './GoalIcon';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

/** Escolhe a meta da semana em dois passos: o objetivo e, depois, em quantos dias. */
export function GoalSheet({ onClose }: { onClose: () => void }) {
  const { settings } = useData();
  const { t } = useI18n();
  const g = t.goal;
  const toast = useToast();
  const current = settings?.goal;
  const [draft, setDraft] = useState(current);
  const bodyRef = useRef<HTMLDivElement>(null);

  // O botão tocado some na troca de passo: o foco fica no painel, e não perdido na página.
  const go = (next: WeeklyGoal | undefined) => {
    bodyRef.current?.focus();
    setDraft(next);
  };
  const store = async (goal: WeeklyGoal | undefined) => {
    try {
      // Quem removeu a meta não precisa ver o convite de novo.
      await updateSettings({ goal, goalInviteDismissed: !goal });
      toast(goal ? g.saved : g.removed);
      onClose();
    } catch (error) {
      console.error(error);
      toast(t.mealForm.saveError, 'error');
    }
  };

  const avoided = draft && isAvoidGoal(draft.key) ? g.examples[draft.key] : undefined;
  return (
    <Sheet
      open
      onClose={onClose}
      title={draft ? goalTitle(draft, t) : g.pickTitle}
      description={draft ? avoided : g.pickText}
    >
      <div ref={bodyRef} tabIndex={-1} className="goal-sheet">
        {draft ? (
          <>
            <GoalOptions goal={draft} onChange={setDraft} />
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => void store(draft)}
            >
              {g.save}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-block"
              onClick={() => go(undefined)}
            >
              {g.other}
            </button>
            {current?.key === draft.key && (
              <button
                type="button"
                className="btn btn-ghost btn-block"
                onClick={() => void store(undefined)}
              >
                {g.remove}
              </button>
            )}
          </>
        ) : (
          <GoalList current={current} onPick={go} />
        )}
      </div>
    </Sheet>
  );
}

/** Os objetivos, com o que a pessoa já faz hoje para ela escolher algo possível. */
function GoalList({
  current,
  onPick,
}: {
  current?: WeeklyGoal;
  onPick: (goal: WeeklyGoal) => void;
}) {
  const { meals, index } = useData();
  const { today } = useNow();
  const { t, f } = useI18n();
  const options = useMemo(
    () =>
      GOALS.map(({ key }) => {
        // A meta atual volta como estava, sem recomeçar a semana.
        const goal = current?.key === key ? current : suggestGoal(key, meals, index, today);
        return { goal, baseline: goalBaseline(goal, meals, index, today) };
      }),
    [current, meals, index, today],
  );
  return (
    <>
      {options.some((o) => o.baseline) && <p className="muted small">{t.goal.pickBaseline}</p>}
      <ul className="option-list">
        {options.map(({ goal, baseline }) => (
          <li key={goal.key}>
            <button type="button" className="option" onClick={() => onPick(goal)}>
              <span className="goal-icon">
                <GoalIcon goal={goal.key} />
              </span>
              <span className="grow">
                <span className="option-title">{t.goal.names[goal.key]}</span>
                {baseline && (
                  <span className="option-subtitle">
                    {goal.servings
                      ? t.goal.baselineServings(baseline.servings, f)
                      : t.goal.baseline(baseline.done, baseline.registered)}
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function GoalOptions({
  goal,
  onChange,
}: {
  goal: WeeklyGoal;
  onChange: (goal: WeeklyGoal) => void;
}) {
  const { today } = useNow();
  const { t, f } = useI18n();
  const g = t.goal;
  const { start } = weekOf(goal.since, today);
  return (
    <>
      {goal.servings && (
        <NumberChoice
          label={g.servings}
          hint={g.servingHint}
          options={GOAL_SERVINGS}
          value={goal.servings}
          onChange={(servings) => onChange({ ...goal, servings })}
        />
      )}
      <NumberChoice
        label={g.days}
        options={GOAL_DAYS}
        value={goal.days}
        onChange={(days) => onChange({ ...goal, days })}
      />
      <p className="muted small">
        {isAvoidGoal(goal.key) && `${g.avoidNote} `}
        {g.week(f.short(start), f.short(addDays(start, 6)))}
      </p>
    </>
  );
}

interface NumberChoiceProps {
  label: string;
  hint?: string;
  options: number[];
  value: number;
  onChange: (value: number) => void;
}

function NumberChoice({ label, hint, options, value, onChange }: NumberChoiceProps) {
  return (
    <div className="stack-sm">
      <p className="field-label">{label}</p>
      <div className="number-choice" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={option === value}
            className={`chip${option === value ? ' selected' : ''}`}
            onClick={() => onChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
      {hint && <p className="muted small">{hint}</p>}
    </div>
  );
}
