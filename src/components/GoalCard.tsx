import { Check, Target } from 'lucide-react';
import { useState } from 'react';
import { useData } from '../data/DataProvider';
import { updateSettings } from '../data/repo';
import { goalWeek, isAvoidGoal, previousGoalWeek, type GoalWeek } from '../domain/goal';
import { addDays } from '../domain/dates';
import type { WeeklyGoal } from '../domain/types';
import { useI18n } from '../i18n/I18nProvider';
import type { Format } from '../i18n/format';
import type { Messages } from '../i18n/messages/pt';
import { goalTitle } from '../lib/goalTitle';
import { GoalIcon } from './GoalIcon';
import { GoalSheet } from './GoalSheet';
import { useToast } from './Toast';

/** Com menos dias que isto, a pessoa ainda está conhecendo o app: o convite espera. */
const INVITE_AFTER_DAYS = 3;

/** A meta da semana na tela inicial ou, sem meta, um convite que dá para dispensar. */
export function GoalCard({ today }: { today: string }) {
  const { settings, dates } = useData();
  const { t } = useI18n();
  const g = t.goal;
  const toast = useToast();
  const [choosing, setChoosing] = useState(false);
  if (!settings) return null;
  const { goal, goalInviteDismissed } = settings;
  if (!goal && (goalInviteDismissed || dates.length < INVITE_AFTER_DAYS)) return null;

  const dismiss = async () => {
    try {
      await updateSettings({ goalInviteDismissed: true });
      toast(g.laterNote, 'info');
    } catch (error) {
      console.error(error);
      toast(t.mealForm.saveError, 'error');
    }
  };

  return (
    <section className="card goal-card" aria-labelledby="goal-title">
      {goal ? (
        <GoalProgress goal={goal} today={today} onChange={() => setChoosing(true)} />
      ) : (
        <>
          <div className="row">
            <Target size={20} aria-hidden="true" />
            <h2 id="goal-title">{g.title}</h2>
          </div>
          <p>{g.invite}</p>
          <div className="backup-actions">
            <button type="button" className="btn btn-primary" onClick={() => setChoosing(true)}>
              {g.choose}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => void dismiss()}>
              {g.later}
            </button>
          </div>
        </>
      )}
      {choosing && <GoalSheet onClose={() => setChoosing(false)} />}
    </section>
  );
}

interface GoalProgressProps {
  goal: WeeklyGoal;
  today: string;
  onChange: () => void;
}

function GoalProgress({ goal, today, onChange }: GoalProgressProps) {
  const { meals, index } = useData();
  const { t, f } = useI18n();
  const g = t.goal;
  const week = goalWeek(goal, meals, index, today);
  const previous = previousGoalWeek(goal, meals, index, today);
  return (
    <>
      <div className="card-title">
        <h2 id="goal-title">{g.title}</h2>
        <span className="badge">{f.period(week.start, week.end)}</span>
      </div>
      <div className="row">
        <GoalIcon goal={goal.key} />
        <strong>{goalTitle(goal, t)}</strong>
      </div>
      <ol className="goal-days">
        {week.days.map(({ date, status }) => (
          <li key={date} className={date === today ? 'today' : undefined}>
            <span className={`goal-dot ${status}`} aria-hidden="true">
              {status === 'feito' ? <Check size={18} strokeWidth={3} /> : status === 'nao' && '–'}
            </span>
            <span className="goal-weekday">{f.weekdayShort(date)}</span>
            <span className="visually-hidden">: {g.dayStatus[status]}</span>
          </li>
        ))}
      </ol>
      <div>
        <p>
          <strong className={week.reached ? 'goal-reached' : undefined}>
            {week.reached ? g.reached(week.done) : g.progress(week.done, goal.days)}
          </strong>
          <span className="muted"> · {todayText(goal, week, today, t, f)}</span>
        </p>
        {!week.possible && (
          <p className="muted small">{g.outOfReach(f.dayMonth(addDays(week.end, 1)))}</p>
        )}
        {!!previous?.done && (
          <p className="muted small">{g.previous(previous.done, previous.reached)}</p>
        )}
      </div>
      <button type="button" className="link-btn small" onClick={onChange}>
        {g.change}
      </button>
    </>
  );
}

function todayText(
  goal: WeeklyGoal,
  week: GoalWeek,
  today: string,
  { goal: g }: Messages,
  f: Format,
): string {
  const day = week.days.find((d) => d.date === today)!;
  if (goal.servings) return g.todayServings(day.servings, goal.servings, f);
  if (day.status === 'feito') return g.todayDone;
  if (day.status === 'nao') return g.todayMissed;
  if (!isAvoidGoal(goal.key)) return g.todayOpen;
  return day.registered ? g.todayAvoiding : g.todayEmpty;
}
