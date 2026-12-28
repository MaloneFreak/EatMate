import { Info, NotebookPen, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ClassifySheet } from '../components/ClassifySheet';
import { useConfirm } from '../components/Confirm';
import { EmptyState } from '../components/EmptyState';
import { FavoriteChips, FavoriteStar } from '../components/Favorites';
import { FoodGrade } from '../components/FoodGrade';
import { FoodInput, type FoodInputHandle } from '../components/FoodInput';
import { GradeBadge } from '../components/GradeBadge';
import { MealIcon } from '../components/MealIcon';
import { PageHeader } from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { useData } from '../data/DataProvider';
import { uid } from '../data/db';
import { NEW_MEAL, readDraft, writeDraft, type MealDraft } from '../data/drafts';
import { classifyFood, deleteMeal, leaveUnknown, saveMeal } from '../data/repo';
import { addDays, isValidISODate, nowTime, todayISO } from '../domain/dates';
import { favoriteOptions, type FavoriteOption } from '../domain/favorites';
import { SWEETENER_IDS, isScored, type ClassifyOption } from '../domain/groups';
import { MEAL_TYPES, isMealType, suggestMealType } from '../domain/meals';
import { parseFoodText, type ParsedItem } from '../domain/parser';
import { describeItems, repeatItems, repeatOptions, repeatTime } from '../domain/repeat';
import { refusalOf } from '../domain/reread';
import { mealQuality } from '../domain/scoring';
import { nameKey } from '../domain/text';
import type { Meal, MealType } from '../domain/types';
import { useI18n } from '../i18n/I18nProvider';
import { dayTitle } from '../lib/days';
import { useGoBack } from '../lib/navigation';
import { useUndoDelete } from '../lib/useUndoDelete';

interface DraftItem {
  key: string;
  id?: string;
  name: string;
  quantity: string;
  foodId?: string;
  /** O que foi digitado, quando o app corrigiu a escrita. Só para desfazer: não é salvo. */
  typed?: string;
}

interface Draft {
  id?: string;
  date: string;
  time: string;
  type: MealType;
  items: DraftItem[];
  notes: string;
}

/** A partir de quantos registros um alimento é de costume. */
const FREQUENT_USES = 3;

export function MealFormScreen() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { meals, index, loading } = useData();
  const { t } = useI18n();

  if (id) {
    const meal = meals.find((m) => m.id === id);
    if (!meal) {
      if (loading) return null;
      return (
        <>
          <PageHeader title={t.mealForm.editTitle} back="/historico" />
          <EmptyState icon={<Info size={30} />} title={t.mealForm.notFound}>
            {t.mealForm.notFoundText}
          </EmptyState>
        </>
      );
    }
    return <MealForm key={meal.id} initial={fromMeal(meal)} original={meal} />;
  }

  const today = todayISO();
  const dateParam = params.get('data');
  const date = dateParam && isValidISODate(dateParam) && dateParam <= today ? dateParam : today;
  const typeParam = params.get('refeicao');
  const repeatId = params.get('repetir');
  if (repeatId && loading) return null;
  const repeated = meals.find((m) => m.id === repeatId);
  const now = nowTime();
  const time = date !== today ? '' : repeated ? repeatTime(repeated, now) : now;
  const initial: Draft = {
    date,
    time,
    type: repeated?.type ?? (isMealType(typeParam) ? typeParam : suggestMealType(time || now)),
    items: repeated ? toDraftItems(repeatItems(repeated, index)) : [],
    notes: '',
  };
  // A chave muda só quando a URL muda (ex.: outro dia ou outra refeição), nunca no meio da digitação.
  return <MealForm key={params.toString()} initial={initial} />;
}

const toDraftItems = (items: ParsedItem[]): DraftItem[] =>
  items.map(({ name, quantity = '', foodId, typed }) => ({
    key: uid(),
    name,
    quantity,
    foodId,
    typed,
  }));

function fromMeal(meal: Meal): Draft {
  return {
    id: meal.id,
    date: meal.date,
    time: meal.time ?? '',
    type: meal.type,
    items: meal.items.map((i) => ({
      key: i.id,
      id: i.id,
      name: i.name,
      quantity: i.quantity ?? '',
      foodId: i.foodId,
    })),
    notes: meal.notes ?? '',
  };
}

/** O que vale guardar de um registro em andamento. */
const toMealDraft = ({ date, time, type, items, notes }: Draft, text: string): MealDraft => ({
  date,
  time,
  type,
  items: items.map(({ id, name, quantity, foodId }) => ({ id, name, quantity, foodId })),
  notes,
  text,
});

/** Só mudar o dia ou a refeição de um registro novo ainda não é ter escrito algo. */
const contentOf = (draft: MealDraft, editing: boolean) =>
  JSON.stringify(
    editing ? { ...draft, text: draft.text.trim() } : [draft.items, draft.notes, draft.text.trim()],
  );

/**
 * Guarda o que a pessoa escreve até ela salvar. `offered` é o que ficou da última vez; ele
 * só é trocado quando ela começa a escrever outra coisa.
 */
function useMealDraft(initial: Draft, draft: Draft, text: string, original?: Meal) {
  const toast = useToast();
  const { t } = useI18n();
  const slot = original?.id ?? NEW_MEAL;
  const [base] = useState(original?.updatedAt);
  const [first] = useState(() => contentOf(toMealDraft(initial, ''), !!original));
  const [offered, setOffered] = useState(() => readDraft(slot, base));
  const current = toMealDraft(draft, text);
  const changed = contentOf(current, !!original) !== first;
  const finished = useRef(false);

  const latest = useRef<string>(undefined);
  useEffect(() => {
    latest.current = changed ? t.mealForm.draftKept : undefined;
    if (!finished.current) writeDraft(slot, changed ? current : offered, base);
  });
  // Ao sair sem salvar, avisa que nada se perdeu.
  useEffect(
    () => () => {
      if (latest.current && !finished.current) toast(latest.current, 'info');
    },
    [toast],
  );

  return {
    offered: changed ? undefined : offered,
    forget: () => setOffered(undefined),
    /** Salvou ou excluiu: o rascunho desta refeição acabou, mas o anterior continua à espera. */
    finish: () => {
      finished.current = true;
      writeDraft(slot, offered, base);
    },
  };
}

function MealForm({ initial, original }: { initial: Draft; original?: Meal }) {
  const editing = !!original;
  const { meals, index, usage, settings } = useData();
  const toast = useToast();
  const confirm = useConfirm();
  const i18n = useI18n();
  const { t, f } = i18n;
  const m = t.mealForm;
  const goBack = useGoBack('/');
  const [draft, setDraft] = useState<Draft>(initial);
  const [classifying, setClassifying] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const foodInput = useRef<FoodInputHandle>(null);
  // Texto no campo que ainda não virou item: "Salvar" também o registra.
  const [text, setText] = useState('');
  const pendingText = !!text.trim();
  const [restoredText, setRestoredText] = useState<string>();
  const { offered, forget, finish } = useMealDraft(initial, draft, text, original);
  const deletedToast = useUndoDelete();
  const today = todayISO();
  const futureDate = draft.date > today;
  const canSave = (draft.items.length > 0 || pendingText) && !futureDate && !saving;

  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const addItems = (items: ParsedItem[]) =>
    setDraft((d) => ({ ...d, items: [...d.items, ...toDraftItems(items)] }));

  /** Volta ao que a pessoa escreveu, para ela mesma classificar. */
  const undoTypo = ({ key, typed, quantity }: DraftItem) => {
    if (!typed) return;
    const items = parseFoodText(typed, index, { fixTypos: false });
    const original: DraftItem[] = (items.length ? items : [{ name: typed }]).map(
      (item: ParsedItem, i) => ({
        key: i ? uid() : key,
        name: item.name,
        quantity,
        foodId: item.foodId,
      }),
    );
    setDraft((d) => ({
      ...d,
      items: d.items.flatMap((item) => (item.key === key ? original : [item])),
    }));
    // A tela inicial não deve oferecer de novo a correção que a pessoa acabou de recusar.
    const refused = original.flatMap((item) =>
      item.foodId ? [] : (refusalOf(item.name, index) ?? []),
    );
    leaveUnknown(refused, true).catch((error) => console.error(error));
  };

  const continueDraft = ({ text: written, items, ...saved }: MealDraft) => {
    setDraft((d) => ({
      ...d,
      ...saved,
      items: items.map((item) => ({ ...item, quantity: item.quantity ?? '', key: uid() })),
    }));
    setText(written);
    setRestoredText(written);
    forget();
  };

  const updateItem = (key: string, patch: Partial<DraftItem>) =>
    setDraft((d) => ({
      ...d,
      items: d.items.map((i) => (i.key === key ? { ...i, ...patch } : i)),
    }));

  const removeItem = (key: string) =>
    setDraft((d) => ({ ...d, items: d.items.filter((i) => i.key !== key) }));

  const sameTypeMeal = meals.find(
    (m) => m.date === draft.date && m.type === draft.type && m.id !== draft.id,
  );

  const inMeal = useMemo(() => new Set(draft.items.map((i) => nameKey(i.name))), [draft.items]);
  // O que a pessoa marca com a estrela aqui já está na refeição e só vira botão na próxima:
  // um botão novo acima da lista empurraria os itens, e o toque seguinte erraria o alvo.
  const [known, setKnown] = useState<Set<string>>();
  if (!known && settings) {
    setKnown(new Set(settings.favorites?.map((f) => nameKey(f.name))));
  }
  const favorites = useMemo(
    () =>
      favoriteOptions(settings?.favorites ?? [], meals, draft.type, index).filter(
        ({ key }) => known?.has(key) || !inMeal.has(key),
      ),
    [settings?.favorites, meals, draft.type, index, known, inMeal],
  );
  const toggleFavorite = ({ key, ...item }: FavoriteOption, on: boolean) => {
    if (on) addItems([item]);
    else {
      setDraft((d) => ({ ...d, items: d.items.filter((i) => nameKey(i.name) !== key) }));
    }
  };
  // Quem ainda não tem favoritos descobre a estrela quando repete um alimento.
  const suggestStar =
    !!settings &&
    !settings.favorites?.length &&
    draft.items.some((i) => i.foodId && (usage.get(i.foodId) ?? 0) >= FREQUENT_USES);

  // Alimentos que a pessoa costuma registrar nesta refeição, fora os favoritos.
  const frequent = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const meal of meals) {
      if (meal.type !== draft.type) continue;
      for (const item of meal.items) {
        if (!item.foodId) continue;
        const current = counts.get(item.foodId);
        counts.set(item.foodId, {
          name: current?.name ?? item.name,
          count: (current?.count ?? 0) + 1,
        });
      }
    }
    const shown = new Set([...draft.items, ...favorites].map((i) => i.foodId));
    return [...counts.entries()]
      .filter(([foodId]) => !shown.has(foodId) && index.get(foodId))
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 8)
      .map(([foodId, { name }]) => ({ foodId, name }));
  }, [meals, draft.type, draft.items, favorites, index]);

  // Com a lista ainda vazia, oferece repetir uma refeição inteira.
  const repeatable = useMemo(
    () => (draft.items.length ? [] : repeatOptions(meals, draft.type, draft.date)),
    [meals, draft.items.length, draft.type, draft.date],
  );

  const quality = useMemo(
    () =>
      mealQuality(draft.items.map((i) => ({ food: index.get(i.foodId), quantity: i.quantity }))),
    [draft.items, index],
  );

  const onClassify = async (option: ClassifyOption) => {
    if (!classifying) return;
    const name = classifying;
    try {
      const food = await classifyFood(name, option);
      setDraft((d) => ({
        ...d,
        items: d.items.map((i) =>
          !i.foodId && i.name.toLowerCase() === name.toLowerCase() ? { ...i, foodId: food.id } : i,
        ),
      }));
    } catch (error) {
      console.error(error);
      toast(m.saveError, 'error');
      return;
    }
    setClassifying(null);
    toast(t.classify.done(name, t.classify.options[option.key].label));
  };

  // Só sai do formulário com a gravação garantida: `saveMeal` grava antes na cópia de
  // segurança local e não espera o banco por mais que alguns segundos (ver repo.ts).
  const save = async () => {
    if (!canSave) return;
    // O que foi escrito e não virou item (sem Enter nem "+") também foi comido.
    const written = foodInput.current?.take();
    if (!written) return;
    const added = toDraftItems(written);
    if (added.length) setDraft((d) => ({ ...d, items: [...d.items, ...added] }));
    setSaving(true);
    try {
      await saveMeal({
        id: draft.id,
        date: draft.date,
        type: draft.type,
        time: draft.time || undefined,
        notes: draft.notes,
        items: [...draft.items, ...added].map((i) => ({
          id: i.id,
          name: i.name,
          quantity: i.quantity,
          foodId: i.foodId,
        })),
      });
      finish();
      toast(editing ? m.changesSaved : m.saved(t.mealTypes[draft.type]));
      goBack();
    } catch (error) {
      console.error(error);
      toast(m.saveError, 'error');
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!original) return;
    const ok = await confirm({
      title: m.deleteTitle,
      message: m.deleteMessage(t.mealTypes[draft.type], f.full(draft.date)),
      confirmLabel: t.common.delete,
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteMeal(original.id);
      finish();
      deletedToast([original], m.deleted, m.restored);
      goBack();
    } catch (error) {
      console.error(error);
      toast(m.deleteError, 'error');
    }
  };

  return (
    <div className="stack meal-form">
      <PageHeader
        title={editing ? m.editTitle : m.newTitle}
        back="/"
        actions={
          editing && (
            <button
              type="button"
              className="icon-btn danger"
              onClick={remove}
              aria-label={m.deleteLabel}
            >
              <Trash2 size={21} aria-hidden="true" />
            </button>
          )
        }
      />

      {offered && (
        <section className="card stack-sm" aria-labelledby="draft-title">
          <div className="row">
            <NotebookPen size={20} aria-hidden="true" />
            <h2 id="draft-title">{m.draftTitle}</h2>
          </div>
          <p>
            <span className="muted">
              {t.mealTypes[offered.type]} · {dayTitle(offered.date, i18n)}
            </span>
            <br />
            {[describeItems(offered), offered.text.trim(), offered.notes.trim()]
              .filter(Boolean)
              .join(', ')}
          </p>
          <div className="backup-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => continueDraft(offered)}
            >
              {m.draftContinue}
            </button>
            <button type="button" className="btn btn-ghost" onClick={forget}>
              {m.draftDiscard}
            </button>
          </div>
        </section>
      )}

      <section className="card stack-sm" aria-labelledby="when-title">
        <h2 id="when-title" className="field-label">
          {m.when}
        </h2>
        <div className="chips">
          <button
            type="button"
            className="chip chip-sm"
            aria-pressed={draft.date === today}
            onClick={() => update({ date: today })}
          >
            {t.common.today}
          </button>
          <button
            type="button"
            className="chip chip-sm"
            aria-pressed={draft.date === addDays(today, -1)}
            onClick={() => update({ date: addDays(today, -1) })}
          >
            {t.common.yesterday}
          </button>
        </div>
        <div className="when-row">
          <label className="field grow">
            <span className="visually-hidden">{m.date}</span>
            <input
              className="input"
              type="date"
              value={draft.date}
              max={today}
              required
              onChange={(e) => e.target.value && update({ date: e.target.value })}
            />
          </label>
          <label className="field when-time">
            <span className="visually-hidden">{m.time}</span>
            <input
              className="input"
              type="time"
              value={draft.time}
              onChange={(e) => update({ time: e.target.value })}
            />
          </label>
        </div>
        {futureDate && <p className="field-hint">{m.future}</p>}
      </section>

      <section className="card stack-sm" aria-labelledby="type-title">
        <h2 id="type-title" className="field-label">
          {m.which}
        </h2>
        <div className="meal-type-grid">
          {MEAL_TYPES.map(({ type }) => (
            <button
              key={type}
              type="button"
              className="meal-type-option"
              aria-pressed={draft.type === type}
              onClick={() => update({ type })}
            >
              <MealIcon type={type} size={22} />
              {t.mealTypes[type]}
            </button>
          ))}
        </div>
        {sameTypeMeal && (
          <div className="notice notice-info">
            <Info size={18} aria-hidden="true" />
            <span>
              {m.alreadyBefore(t.mealTypes[draft.type])}{' '}
              <Link to={`/registrar/${sameTypeMeal.id}`} replace>
                {m.editExisting}
              </Link>{' '}
              {m.alreadyAfter}
            </span>
          </div>
        )}
      </section>

      <section className="card stack" aria-labelledby="food-title">
        <div className="stack-sm">
          <h2 id="food-title" className="field-label">
            {m.what}
          </h2>
          <FoodInput
            ref={foodInput}
            index={index}
            usage={usage}
            onAdd={addItems}
            key={restoredText === undefined ? 'empty' : 'restored'}
            initialText={restoredText}
            onTextChange={setText}
          />
          <p className="field-hint">{m.hint}</p>
        </div>

        <FavoriteChips options={favorites} selected={inMeal} onToggle={toggleFavorite} />

        {draft.items.length > 0 ? (
          <ul className="item-list" aria-label={m.items}>
            {draft.items.map((item) => {
              const food = index.get(item.foodId);
              return (
                <li key={item.key} className="item-row">
                  <FoodGrade food={food} name={item.name} />
                  <div className="item-row-main">
                    <span className="item-name">{item.name}</span>
                    {food ? (
                      <span className="item-meta">
                        {food.name.toLowerCase() !== item.name.toLowerCase()
                          ? `${food.name} · `
                          : ''}
                        {t.groups[food.group]}
                        {isScored(food) ? '' : ` · ${t.grades.unscored}`}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="classify-btn"
                        onClick={() => setClassifying(item.name)}
                      >
                        {m.notRecognized}
                      </button>
                    )}
                    {food && SWEETENER_IDS.has(food.id) && (
                      <span className="item-meta">{t.grades.sweetener}</span>
                    )}
                    {item.typed && (
                      <span className="item-typed">
                        <span>{m.typed(item.typed)}</span>
                        <button
                          type="button"
                          className="link-btn"
                          aria-label={m.undoTypoOf(item.typed)}
                          onClick={() => undoTypo(item)}
                        >
                          {m.undoTypo}
                        </button>
                      </span>
                    )}
                    <input
                      className="input input-sm item-quantity"
                      placeholder={m.quantityPlaceholder}
                      aria-label={m.quantityOf(item.name)}
                      value={item.quantity}
                      maxLength={40}
                      onChange={(e) => updateItem(item.key, { quantity: e.target.value })}
                    />
                  </div>
                  <FavoriteStar item={item} />
                  <button
                    type="button"
                    className="icon-btn small"
                    onClick={() => removeItem(item.key)}
                    aria-label={m.removeItem(item.name)}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted small">{m.empty}</p>
        )}
        {draft.items.some((item) => index.get(item.foodId)?.grade) && (
          <p className="muted small">{t.why.hint}</p>
        )}
        {suggestStar && <p className="muted small">{t.favorites.hint}</p>}

        {quality && (
          <p className="meal-quality">
            <GradeBadge grade={quality} /> {m.quality}
          </p>
        )}

        {repeatable.length > 0 && (
          <div className="stack-sm">
            <span className="small muted">{m.repeat}</span>
            {repeatable.map((meal) => (
              <button
                key={meal.id}
                type="button"
                className="repeat-option"
                onClick={() => addItems(repeatItems(meal, index))}
              >
                <span className="grow">
                  <span className="repeat-option-date">{dayTitle(meal.date, i18n)}</span>
                  <span className="repeat-option-items">{describeItems(meal)}</span>
                </span>
                <Plus size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}

        {frequent.length > 0 && (
          <div className="stack-sm">
            <span className="small muted">{m.frequent}</span>
            <div className="chips">
              {frequent.map((f) => (
                <button
                  key={f.foodId}
                  type="button"
                  className="chip chip-sm"
                  onClick={() => addItems([{ name: f.name, foodId: f.foodId }])}
                >
                  + {f.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <label className="field">
          <span className="field-label">{m.notes}</span>
          <textarea
            className="textarea"
            placeholder={m.notesPlaceholder}
            value={draft.notes}
            maxLength={500}
            onChange={(e) => update({ notes: e.target.value })}
          />
        </label>
      </section>

      <div className="sticky-actions">
        <button
          type="button"
          className="btn btn-primary btn-block"
          onClick={save}
          disabled={!canSave}
        >
          {editing ? m.saveChanges : m.save}
        </button>
      </div>

      <ClassifySheet
        name={classifying}
        onClose={() => setClassifying(null)}
        onSelect={onClassify}
      />
    </div>
  );
}
