import {
  CalendarDays,
  Check,
  ChevronRight,
  CloudUpload,
  Flame,
  Lightbulb,
  Plus,
  Repeat2,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { GoalCard } from '../components/GoalCard';
import { GradeBadge } from '../components/GradeBadge';
import { LockedThermometer } from '../components/LockedThermometer';
import { MealIcon } from '../components/MealIcon';
import { RereadCard } from '../components/RereadCard';
import { ScoreDelta } from '../components/ScoreDelta';
import { ScoreScale } from '../components/ScoreScale';
import { SwapItem } from '../components/Swaps';
import { Thermometer } from '../components/Thermometer';
import { Rich } from '../components/Rich';
import { useToast } from '../components/Toast';
import { useData } from '../data/DataProvider';
import { deleteMeal, saveMeal, updateSettings } from '../data/repo';
import { daysSinceBackup, isBackupReminderDue } from '../domain/backupReminder';
import type { Clock } from '../domain/dates';
import { MEAL_TYPES, suggestMealType } from '../domain/meals';
import { describeItems, repeatForNow, repeatItems, repeatTime } from '../domain/repeat';
import { FV_TARGET_PER_DAY } from '../domain/scoring';
import { swapOfTheDay } from '../domain/swaps';
import { useI18n } from '../i18n/I18nProvider';
import { dayTitle, summarizeDay } from '../lib/days';
import { useNow } from '../lib/useNow';
import { saveBackup } from '../lib/saveBackup';
import { canShareFiles } from '../lib/share';
import { currentStreak, mealsInLastDays } from '../lib/stats';
import { tipOfTheDay } from '../lib/tips';
import { useCurrentReport } from '../lib/useCurrentReport';
import { useSwaps } from '../lib/useSwaps';

export function DashboardScreen() {
  const { profile, meals, dates } = useData();
  const { t, f } = useI18n();
  const d = t.dashboard;
  const clock = useNow();
  const { today, now } = clock;
  const firstName = profile?.name.split(' ')[0] ?? '';

  return (
    <div className="stack">
      <header className="greeting">
        <h1>{d.hello(firstName)}</h1>
        <p className="muted">{f.long(today)}</p>
      </header>

      <Link to="/registrar" className="cta">
        <span className="cta-icon">
          <Plus size={32} strokeWidth={2.6} aria-hidden="true" />
        </span>
        <span>
          <span className="cta-title">{d.ctaTitle}</span>
          <span className="cta-subtitle">{d.ctaSubtitle}</span>
        </span>
      </Link>

      <RepeatCard today={today} now={now} />

      <ThermometerCard />

      <GoalCard today={today} />

      <TodayCard clock={clock} />

      <RereadCard />

      <BackupReminderCard />

      <div className="kpis">
        <div className="kpi">
          <Flame className="kpi-icon" size={20} aria-hidden="true" />
          <div className="kpi-value">{currentStreak(dates, today)}</div>
          <div className="kpi-label">{d.streak}</div>
        </div>
        <div className="kpi">
          <CalendarDays className="kpi-icon" size={20} aria-hidden="true" />
          <div className="kpi-value">{dates.length}</div>
          <div className="kpi-label">{d.registeredDays}</div>
        </div>
        <div className="kpi">
          <Utensils className="kpi-icon" size={20} aria-hidden="true" />
          <div className="kpi-value">{mealsInLastDays(meals, today)}</div>
          <div className="kpi-label">{d.meals7}</div>
        </div>
      </div>

      <TipCard today={today} />
    </div>
  );
}

/** "Café da manhã: o mesmo de novo?" Registra com um toque, e o aviso permite desfazer. */
function RepeatCard({ today, now }: Clock) {
  const { meals, index } = useData();
  const i18n = useI18n();
  const { t } = i18n;
  const toast = useToast();
  // Depois de repetir, o cartão some até o horário da próxima refeição (ou até a pessoa voltar
  // a esta tela): se já mostrasse outra, um toque duplo registraria as duas.
  const [usedIn, setUsedIn] = useState('');
  const d = t.dashboard;
  const slot = `${today} ${suggestMealType(now)}`;
  const meal = usedIn === slot ? undefined : repeatForNow(meals, today, now);
  if (!meal) return null;

  const undo = async (id: string) => {
    try {
      await deleteMeal(id);
      setUsedIn('');
      toast(d.repeatUndone, 'info');
    } catch (error) {
      console.error(error);
      toast(t.mealForm.deleteError, 'error');
    }
  };
  const repeat = async () => {
    setUsedIn(slot);
    try {
      const saved = await saveMeal({
        date: today,
        time: repeatTime(meal, now),
        type: meal.type,
        items: repeatItems(meal, index),
      });
      toast(t.mealForm.saved(t.mealTypes[meal.type]), 'success', {
        label: t.common.undo,
        onClick: () => void undo(saved.id),
      });
    } catch (error) {
      console.error(error);
      setUsedIn('');
      toast(t.mealForm.saveError, 'error');
    }
  };

  return (
    <section className="card repeat-card" aria-labelledby="repeat-title">
      <div className="row">
        <MealIcon type={meal.type} size={20} />
        <h2 id="repeat-title">{d.repeatTitle(t.mealTypes[meal.type])}</h2>
      </div>
      <p className="repeat-card-items">
        <span className="muted">{dayTitle(meal.date, i18n)} · </span>
        {describeItems(meal)}
      </p>
      <div className="backup-actions">
        <button type="button" className="btn btn-primary" onClick={() => void repeat()}>
          <Repeat2 size={18} aria-hidden="true" /> {d.repeat}
        </button>
        <Link to={`/registrar?repetir=${meal.id}`} className="btn btn-ghost">
          {d.repeatEdit}
        </Link>
      </div>
    </section>
  );
}

function ThermometerCard() {
  const { unlocked, registeredDays, period, report } = useCurrentReport();
  const { t, f } = useI18n();

  if (!unlocked) return <LockedThermometer registeredDays={registeredDays} />;

  const score = report?.score;
  return (
    <Link to="/relatorio" className="card card-link thermo-card" aria-label={t.dashboard.seeReport}>
      <div className="card-title">
        <h2>{t.dashboard.thermoTitle}</h2>
        {period && <span className="badge">{f.period(period.start, period.end)}</span>}
      </div>
      {score ? (
        <div className="thermo-body">
          <Thermometer score={score.total} grade={score.grade} height={150} />
          <div className="thermo-info">
            <p className="hero-score">
              <span className="hero-number">{score.total}</span>
              <span className="hero-of">/100</span>
            </p>
            <ScoreScale grade={score.grade} />
            <p className="thermo-label">
              <strong>{t.grades.labels[score.grade]}</strong> · {t.grades.messages[score.grade]}
            </p>
            {report?.previous && (
              <ScoreDelta current={score.total} previous={report.previous.score} />
            )}
          </div>
        </div>
      ) : (
        <p className="muted">{t.dashboard.noScore}</p>
      )}
      <span className="link-btn">
        {t.dashboard.seeReport} <ChevronRight size={18} aria-hidden="true" />
      </span>
    </Link>
  );
}

function TodayCard({ clock }: { clock: Clock }) {
  const { today } = clock;
  const { meals: allMeals, index } = useData();
  const { t, f } = useI18n();
  const meals = allMeals.filter((m) => m.date === today);
  const { score, inProgress, fruitsAndVegetables } = summarizeDay(today, meals, index, clock);
  const grade = inProgress ? t.day.gradeSoFar : t.day.grade;
  return (
    <section className="card" aria-labelledby="today-title">
      <div className="card-title">
        <h2 id="today-title">{t.dashboard.today}</h2>
        <Link to={`/historico/${today}`} className="link-btn small">
          {t.dashboard.seeDay} <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
      {score && (
        <div className="today-score">
          <GradeBadge grade={score.grade} size="lg" />
          <div>
            <p>
              <strong>{grade(t.grades.labels[score.grade])}</strong>
              <span className="muted"> · {score.total}/100</span>
            </p>
            <p className="muted small">
              {t.day.fruitsAndVegetablesGoal(fruitsAndVegetables, FV_TARGET_PER_DAY, f)}
            </p>
          </div>
        </div>
      )}
      <ul className="today-grid">
        {MEAL_TYPES.map(({ type }) => {
          const ofType = meals.filter((m) => m.type === type);
          const items = ofType.flatMap((m) => m.items);
          const done = ofType.length > 0;
          const to = !done
            ? `/registrar?refeicao=${type}`
            : ofType.length === 1
              ? `/registrar/${ofType[0]!.id}`
              : `/historico/${today}`;
          return (
            <li key={type}>
              <Link to={to} className={`today-slot${done ? ' done' : ''}`}>
                <span className="today-slot-icon">
                  <MealIcon type={type} size={18} />
                </span>
                <span className="today-slot-text">
                  <span className="today-slot-label">{t.mealTypes[type]}</span>
                  <span className="today-slot-meta">
                    {done ? items.map((i) => i.name).join(', ') : t.dashboard.add}
                  </span>
                </span>
                {done ? (
                  <Check
                    size={18}
                    className="today-slot-status"
                    aria-label={t.dashboard.registered}
                  />
                ) : (
                  <Plus size={18} className="today-slot-status" aria-hidden="true" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Uma dica por dia; dia sim, dia não, uma troca tirada do que a pessoa repetiu na semana. */
function TipCard({ today }: { today: string }) {
  const { t } = useI18n();
  const swap = swapOfTheDay(useSwaps(), today);
  return (
    <section className="card tip-card" aria-labelledby="tip-title">
      <div className="row">
        <Lightbulb size={20} className="tip-icon" aria-hidden="true" />
        <h2 id="tip-title">{swap ? t.swaps.today : t.dashboard.tip}</h2>
      </div>
      {swap ? (
        <>
          <SwapItem swap={swap} />
          <p className="muted small">{t.swaps.todayText}</p>
          <Link to="/relatorio#trocas" className="link-btn small">
            {t.swaps.seeAll} <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </>
      ) : (
        <p>{tipOfTheDay(t.tips, today)}</p>
      )}
    </section>
  );
}

/** Lembra de fazer backup quando há registros novos fora de qualquer backup (ver `isBackupReminderDue`). */
function BackupReminderCard() {
  const { profile, settings, meals, customFoods, reports } = useData();
  const { t } = useI18n();
  const toast = useToast();
  const d = t.dashboard;
  if (!settings) return null;
  const due = isBackupReminderDue({
    reminder: settings.backupReminder,
    lastBackupAt: settings.lastBackupAt,
    snoozedAt: settings.backupReminderSnoozedAt,
    meals,
  });
  if (!due) return null;

  const days = daysSinceBackup(settings.lastBackupAt);
  const saveFailed = (error: unknown) => {
    console.error(error);
    toast(t.mealForm.saveError, 'error');
  };
  const save = async () => {
    const via = canShareFiles() ? 'share' : 'download';
    try {
      const saved = await saveBackup({ profile, settings, meals, customFoods, reports }, via);
      if (saved) toast(via === 'share' ? t.profile.shared : t.profile.exported);
    } catch (error) {
      saveFailed(error);
    }
  };
  const later = () => {
    updateSettings({ backupReminderSnoozedAt: Date.now() }).catch(saveFailed);
  };

  return (
    <section className="card backup-card" aria-labelledby="backup-title">
      <div className="row">
        <CloudUpload size={20} className="backup-icon" aria-hidden="true" />
        <h2 id="backup-title">{d.backupTitle}</h2>
      </div>
      <p>{days === undefined ? d.backupNever : d.backupSince(days)}</p>
      <div className="backup-actions">
        <button type="button" className="btn btn-primary" onClick={() => void save()}>
          {d.backupSave}
        </button>
        <button type="button" className="btn btn-ghost" onClick={later}>
          {d.backupLater}
        </button>
      </div>
      <p className="muted small">
        <Rich text={d.backupSettings} />
      </p>
    </section>
  );
}
