import type { Swap, SwapPlan } from '../domain/swaps';
import { useI18n } from '../i18n/I18nProvider';
import { GradeBadge } from './GradeBadge';
import { Rich } from './Rich';

/** "Trocas que ajudam", no relatório. */
export function SwapsCard({ plan }: { plan: SwapPlan }) {
  const { t } = useI18n();
  const { swaps, score, scoreWithAll } = plan;
  return (
    <section id="trocas" className="card stack swaps-card" aria-labelledby="swaps-title">
      <div>
        <h2 id="swaps-title">{t.swaps.title}</h2>
        <p className="muted small">{t.swaps.text}</p>
      </div>
      <ul className="swap-list">
        {swaps.map((swap) => (
          <li key={swap.from.id}>
            <SwapItem swap={swap} />
          </li>
        ))}
      </ul>
      <p className="small">
        <Rich text={t.swaps.all(score, scoreWithAll)} />
      </p>
    </section>
  );
}

/** Um alimento que se repetiu, quanto a troca rende e as alternativas com as notas. */
export function SwapItem({ swap }: { swap: Swap }) {
  const { t } = useI18n();
  const { from, times, options, gain } = swap;
  return (
    <div className="swap">
      <div className="row">
        <GradeBadge grade={from.grade} />
        <span className="grow">
          <strong>{from.name}</strong>
          <span className="muted small swap-times"> · {t.swaps.times(times)}</span>
        </span>
        <span className="badge badge-success">{t.swaps.gain(gain)}</span>
      </div>
      <div className="swap-options">
        <span className="muted small">{t.swaps.swapFor}</span>
        <ul>
          {options.map((option) => (
            <li key={option.id}>
              <GradeBadge grade={option.grade} /> {option.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
