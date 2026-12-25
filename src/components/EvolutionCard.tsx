import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useData } from '../data/DataProvider';
import { evolutionDays, scoreEvolution, type EvolutionPoint } from '../domain/evolution';
import { GRADE_THRESHOLDS } from '../domain/grades';
import { periodEndingOn } from '../domain/periods';
import type { Grade } from '../domain/types';
import { useI18n } from '../i18n/I18nProvider';
import { useNow } from '../lib/useNow';
import { GradeBadge } from './GradeBadge';

const gradeColors = (grade: Grade) => ({
  background: `var(--grade-${grade.toLowerCase()})`,
  color: `var(--on-grade-${grade.toLowerCase()})`,
});

const MONTH = 30;
const QUARTER = 90;

/** "Evolução da nota": como o termômetro mudou com o tempo. */
export function EvolutionCard() {
  const { meals, index, dates } = useData();
  const clock = useNow();
  const { t } = useI18n();
  const e = t.evolution;
  const total = evolutionDays(dates);
  const [chosen, setChosen] = useState<number | null>(null);
  const range = chosen ?? (total > QUARTER ? QUARTER : Infinity);
  const points = useMemo(
    () => scoreEvolution(meals, index, range, clock),
    [meals, index, range, clock],
  );
  // Um ponto só não mostra evolução.
  if (points.length < 2) return null;

  const ranges = [
    { days: MONTH, label: e.month },
    ...(total > QUARTER ? [{ days: QUARTER, label: e.quarter }] : []),
    { days: Infinity, label: e.all },
  ];
  return (
    <section className="card stack-sm" aria-labelledby="evolution-title">
      <h2 id="evolution-title">{e.title}</h2>
      {total > MONTH && (
        <div className="chips" role="group" aria-label={e.range}>
          {ranges.map(({ days, label }) => (
            <button
              key={label}
              type="button"
              className="chip chip-sm"
              aria-pressed={range === days}
              onClick={() => setChosen(days)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {/* Outro período, outros pontos: a escolha do dia recomeça. */}
      <EvolutionChart key={range} points={points} />
      <p className="muted small">{e.explain}</p>
    </section>
  );
}

function EvolutionChart({ points }: { points: EvolutionPoint[] }) {
  const { t, f } = useI18n();
  const e = t.evolution;
  const lastIndex = points.length - 1;
  const [picked, setPicked] = useState<number | null>(null);
  const current = Math.min(picked ?? lastIndex, lastIndex);
  const point = points[current]!;

  // O eixo mostra sempre as faixas A, B e C, e desce até a menor nota do período.
  const scores = points.flatMap((p) => (p.score === null ? [] : [p.score]));
  const lowest = Math.min(...scores);
  const floor = Math.min(55, GRADE_THRESHOLDS.find(({ min }) => lowest >= min)?.min ?? 0);
  const bands = GRADE_THRESHOLDS.filter(({ min }) => min >= floor);
  const x = (i: number) => (i / lastIndex) * 100;
  const y = (score: number) => ((100 - score) / (100 - floor)) * 100;

  const first = points.find((p) => p.score !== null);
  const latest = points[lastIndex]!;
  const period = periodEndingOn(point.date);

  const pick = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    setPicked(Math.round(share * lastIndex));
  };
  const move = (event: KeyboardEvent) => {
    const target = {
      ArrowLeft: current - 1,
      ArrowDown: current - 1,
      ArrowRight: current + 1,
      ArrowUp: current + 1,
      PageDown: current - 7,
      PageUp: current + 7,
      Home: 0,
      End: lastIndex,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setPicked(Math.max(0, Math.min(lastIndex, target)));
  };

  return (
    <div className="evolution">
      <div className="evolution-readout">
        <GradeBadge grade={point.grade} size="md" />
        <div>
          <p>
            <strong>{point.score === null ? t.day.noGrade : `${point.score}/100`}</strong>
            <span className="muted"> · {f.period(period.start, period.end)}</span>
          </p>
          {/* Do começo do gráfico até o dia escolhido; a linha não some, para nada pular. */}
          <p className="muted small">
            {point.score !== null && first && point !== first
              ? e.change(point.score - first.score!, f.dayMonth(first.date))
              : '\u00a0'}
          </p>
        </div>
      </div>
      <div className="evolution-chart">
        <div className="evolution-axis" aria-hidden="true">
          {bands.map(({ grade, min }, i) => (
            <span
              key={grade}
              className="evolution-band"
              style={{
                ...gradeColors(grade),
                top: `${(y(min) + y(bands[i - 1]?.min ?? 100)) / 2}%`,
              }}
            >
              {grade}
            </span>
          ))}
        </div>
        <div
          className="evolution-plot"
          role="slider"
          tabIndex={0}
          aria-label={e.pick}
          aria-valuemin={0}
          aria-valuemax={lastIndex}
          aria-valuenow={current}
          aria-valuetext={`${f.dayMonth(point.date)}: ${
            point.score === null
              ? t.day.noGrade
              : `${point.score}/100, ${t.grades.badge(point.grade!, t.grades.labels[point.grade!])}`
          }`}
          onPointerDown={pick}
          onPointerMove={pick}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setPicked(null)}
          onKeyDown={move}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {[100, ...bands.map(({ min }) => min)].map((score) => (
              <line
                key={score}
                className="evolution-grid"
                x1="0"
                x2="100"
                y1={y(score)}
                y2={y(score)}
              />
            ))}
            <path className="evolution-line" d={linePath(points, x, y)} />
          </svg>
          {picked !== null && (
            <span className="evolution-cursor" style={{ left: `${x(current)}%` }} />
          )}
          {point.score !== null && (
            <span
              className="evolution-dot"
              style={{
                ...gradeColors(point.grade!),
                left: `${x(current)}%`,
                top: `${y(point.score)}%`,
              }}
            />
          )}
        </div>
        <div className="evolution-dates muted" aria-hidden="true">
          <span>{f.short(points[0]!.date)}</span>
          <span>{f.short(latest.date)}</span>
        </div>
      </div>
    </div>
  );
}

/** A linha para onde não há nota e recomeça depois. */
function linePath(
  points: EvolutionPoint[],
  x: (i: number) => number,
  y: (score: number) => number,
): string {
  let drawing = false;
  return points
    .map(({ score }, i) => {
      if (score === null) {
        drawing = false;
        return '';
      }
      const command = drawing ? 'L' : 'M';
      const at = `${x(i).toFixed(2)} ${y(score).toFixed(2)}`;
      // O "h0" faz um dia sozinho, entre dois vazios, aparecer como um ponto.
      const dot = drawing ? '' : 'h0';
      drawing = true;
      return `${command}${at}${dot}`;
    })
    .join('');
}
