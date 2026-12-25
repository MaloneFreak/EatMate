import { Check, Plus, Star } from 'lucide-react';
import { useRef, useState } from 'react';
import { useData } from '../data/DataProvider';
import { setFavorite } from '../data/repo';
import type { FavoriteOption } from '../domain/favorites';
import { nameKey } from '../domain/text';
import type { Favorite } from '../domain/types';
import { useI18n } from '../i18n/I18nProvider';
import { FoodBadge } from './GradeBadge';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

/** Quantos favoritos aparecem antes de "Ver todos". */
const FIRST = 8;

/** Estrela que põe o alimento nos favoritos ou tira dele. */
export function FavoriteStar({ item }: { item: Favorite }) {
  const { settings } = useData();
  const { t } = useI18n();
  const toast = useToast();
  const key = nameKey(item.name);
  const favorites = settings?.favorites ?? [];
  const on = favorites.some((f) => nameKey(f.name) === key);

  const toggle = async () => {
    try {
      await setFavorite(item, !on);
      // No primeiro, explica onde ele vai aparecer; depois, a estrela já diz tudo.
      if (!favorites.length) toast(t.favorites.added(item.name));
    } catch (error) {
      console.error(error);
      toast(t.mealForm.saveError, 'error');
    }
  };

  return (
    <button
      type="button"
      className="icon-btn small favorite-star"
      aria-pressed={on}
      aria-label={t.favorites.star(item.name)}
      onClick={() => void toggle()}
    >
      <Star size={18} aria-hidden="true" />
    </button>
  );
}

interface FavoriteChipsProps {
  options: FavoriteOption[];
  /** Favoritos que já estão na refeição. */
  selected: Set<string>;
  onToggle: (option: FavoriteOption, on: boolean) => void;
}

/** Os favoritos, para adicionar à refeição com um toque (e tirar com outro). */
export function FavoriteChips({ options, selected, onToggle }: FavoriteChipsProps) {
  const { t } = useI18n();
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const visible = showAll ? options : options.slice(0, FIRST);
  // O painel continua aberto quando a pessoa tira o último favorito, para ela poder voltar atrás.
  if (!options.length && !editing) return null;
  return (
    <div className="stack-sm">
      <div className="row-between">
        <span className="small muted">{t.favorites.title}</span>
        <button
          type="button"
          className="link-btn small"
          aria-label={t.favorites.editLabel}
          onClick={() => setEditing(true)}
        >
          {t.favorites.edit}
        </button>
      </div>
      <div
        ref={listRef}
        tabIndex={-1}
        className="chips favorite-chips"
        role="group"
        aria-label={t.favorites.sheetTitle}
      >
        {visible.map((option) => {
          const on = selected.has(option.key);
          const Icon = on ? Check : Plus;
          return (
            <button
              key={option.key}
              type="button"
              className="chip chip-sm favorite-chip"
              aria-pressed={on}
              onClick={() => onToggle(option, !on)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>
                {option.name}
                {option.quantity && ` (${option.quantity})`}
              </span>
            </button>
          );
        })}
        {options.length > visible.length && (
          <button
            type="button"
            className="link-btn small"
            onClick={() => {
              // O botão some: o foco fica na lista, e não perdido na página.
              listRef.current?.focus();
              setShowAll(true);
            }}
          >
            {t.favorites.showAll(options.length)}
          </button>
        )}
      </div>
      {editing && <FavoritesSheet onClose={() => setEditing(false)} />}
    </div>
  );
}

function FavoritesSheet({ onClose }: { onClose: () => void }) {
  const { settings, index } = useData();
  const { t, language } = useI18n();
  // A lista não muda com o painel aberto: quem tira um favorito por engano toca de novo.
  const [favorites] = useState(() =>
    [...(settings?.favorites ?? [])].sort((a, b) => a.name.localeCompare(b.name, language)),
  );
  return (
    <Sheet
      open
      onClose={onClose}
      title={t.favorites.sheetTitle}
      description={t.favorites.sheetText}
    >
      <ul className="item-list">
        {favorites.map((favorite) => {
          const food = index.get(index.resolveId(favorite.name, favorite.foodId));
          return (
            <li key={nameKey(favorite.name)} className="item-row">
              <FoodBadge food={food} />
              <span className="item-row-main">
                <span className="item-name">{favorite.name}</span>
                {food && <span className="item-meta">{t.groups[food.group]}</span>}
              </span>
              <FavoriteStar item={favorite} />
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
