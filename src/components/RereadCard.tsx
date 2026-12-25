import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useData } from '../data/DataProvider';
import { applyRereadings } from '../data/repo';
import type { Rereading } from '../domain/reread';
import { useI18n } from '../i18n/I18nProvider';
import { useRereadings } from '../lib/useRereadings';
import { FoodBadge } from './GradeBadge';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

/** Avisa que o app reconhece agora alimentos do histórico que estavam sem classificação. */
export function RereadCard() {
  const { index } = useData();
  const { t } = useI18n();
  const r = t.reread;
  const toast = useToast();
  const found = useRereadings();
  const [reviewing, setReviewing] = useState(false);
  if (!found.length) return null;

  const undo = async (revert: () => Promise<void>) => {
    try {
      await revert();
      toast(r.undone, 'info');
    } catch (error) {
      console.error(error);
      toast(t.mealForm.saveError, 'error');
    }
  };
  const apply = async (accepted: Rereading[]) => {
    const refused = found.filter((reading) => !accepted.some(({ id }) => id === reading.id));
    try {
      const revert = await applyRereadings(accepted, refused, index);
      setReviewing(false);
      toast(
        accepted.length ? r.done(accepted.length) : r.left,
        accepted.length ? 'success' : 'info',
        { label: t.common.undo, onClick: () => void undo(revert) },
      );
    } catch (error) {
      console.error(error);
      toast(t.mealForm.saveError, 'error');
    }
  };

  return (
    <section className="card backup-card" aria-labelledby="reread-title">
      <div className="row">
        <Sparkles size={20} className="backup-icon" aria-hidden="true" />
        <h2 id="reread-title">{r.title}</h2>
      </div>
      <p>{r.text(found.length)}</p>
      <div className="backup-actions">
        <button type="button" className="btn btn-primary" onClick={() => setReviewing(true)}>
          {r.review}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => void apply([])}>
          {r.leave}
        </button>
      </div>
      {reviewing && (
        <RereadSheet found={found} onClose={() => setReviewing(false)} onApply={apply} />
      )}
    </section>
  );
}

interface RereadSheetProps {
  found: Rereading[];
  onClose: () => void;
  onApply: (accepted: Rereading[]) => Promise<void>;
}

/** A lista para conferir: tudo vem marcado, e a pessoa tira o que não estiver certo. */
function RereadSheet({ found, onClose, onApply }: RereadSheetProps) {
  const { index } = useData();
  const { t } = useI18n();
  const r = t.reread;
  const [refused, setRefused] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const accepted = found.filter(({ id }) => !refused.has(id));

  const toggle = (id: string) =>
    setRefused((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const apply = async () => {
    setSaving(true);
    await onApply(accepted);
    setSaving(false);
  };

  return (
    <Sheet open onClose={onClose} title={r.sheetTitle} description={r.sheetText}>
      <ul className="item-list">
        {found.map(({ id, name, written, foodId, count }) => {
          const food = index.get(foodId);
          return (
            <li key={id}>
              <label className="item-row reread-row">
                <input type="checkbox" checked={!refused.has(id)} onChange={() => toggle(id)} />
                <FoodBadge food={food} />
                <span className="item-row-main">
                  <span className="item-name">{name}</span>
                  {food && (
                    <span className="item-meta">
                      {food.name.toLowerCase() !== name.toLowerCase() ? `${food.name} · ` : ''}
                      {t.groups[food.group]} · {r.times(count)}
                    </span>
                  )}
                  {name !== written && (
                    <span className="item-typed">{t.mealForm.typed(written)}</span>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="sheet-actions reread-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={saving}
          onClick={() => void apply()}
        >
          {accepted.length ? r.apply(accepted.length) : r.leave}
        </button>
      </div>
    </Sheet>
  );
}
