import { Plus } from 'lucide-react';
import {
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from 'react';
import type { FoodIndex, FoodSuggestion } from '../domain/foodIndex';
import { parseFoodText, readNegation, splitTyping, type ParsedItem } from '../domain/parser';
import { useI18n } from '../i18n/I18nProvider';
import { FoodBadge } from './GradeBadge';

export interface FoodInputHandle {
  /**
   * Esvazia o campo e devolve o que estava escrito nele. `undefined` se não deu para entender
   * nenhum alimento: o texto continua no campo, com um aviso.
   */
  take: () => ParsedItem[] | undefined;
}

interface FoodInputProps {
  ref?: Ref<FoodInputHandle>;
  index: FoodIndex;
  usage: Map<string, number>;
  onAdd: (items: ParsedItem[]) => void;
  initialText?: string;
  /** Avisa o que está escrito e ainda não virou item. */
  onTextChange?: (text: string) => void;
}

/**
 * Campo "O que você comeu?": sugere alimentos enquanto a pessoa digita e
 * também entende frases inteiras ("café com leite e 2 torradas").
 */
export function FoodInput({
  ref,
  index,
  usage,
  onAdd,
  initialText = '',
  onTextChange,
}: FoodInputProps) {
  const { t } = useI18n();
  const [text, setText] = useState(initialText);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Enter só escolhe uma sugestão marcada pelas setas: a lista pode abrir embaixo do
  // ponteiro do mouse parado, e aí o "hover" não foi uma escolha da pessoa.
  const [byKeyboard, setByKeyboard] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const hintId = useId();

  const typing = useMemo(() => splitTyping(text, index.language), [text, index.language]);
  // Tocar numa sugestão adiciona o alimento: não faz sentido em "não comi arr…".
  const notEaten = useMemo(() => readNegation(text, index), [text, index]);
  const suggestions = useMemo(
    () =>
      typing.query.trim() && !notEaten.open ? index.search(typing.query, { limit: 6, usage }) : [],
    [typing.query, notEaten.open, index, usage],
  );
  const showList = open && suggestions.length > 0;

  const changeText = (value: string) => {
    setText(value);
    onTextChange?.(value);
  };

  const reset = () => {
    changeText('');
    setOpen(false);
    setActive(-1);
    setByKeyboard(false);
    setHint(null);
  };

  /** O que está escrito, em itens. Sem nenhum, mostra o motivo e deixa o texto como está. */
  const readText = () => {
    const items = parseFoodText(text, index);
    if (items.length) return items;
    setHint(notEaten.negated ? t.foodInput.notEaten : t.foodInput.nothingFound);
    return undefined;
  };

  const commitText = () => {
    const items = text.trim() ? readText() : undefined;
    if (!items) return;
    onAdd(items);
    reset();
    inputRef.current?.focus();
  };

  useImperativeHandle(ref, () => ({
    take: () => {
      if (!text.trim()) return [];
      const items = readText();
      if (items) reset();
      else inputRef.current?.focus();
      return items;
    },
  }));

  const choose = (suggestion: FoodSuggestion) => {
    const before = typing.done.trim() ? parseFoodText(typing.done, index) : [];
    // Mantém a quantidade digitada antes do alimento ("2 fatias de …").
    const quantity = typing.leading
      ? parseFoodText(`${typing.leading} ${suggestion.text}`, index)[0]?.quantity
      : undefined;
    onAdd([
      ...before,
      { name: suggestion.text, foodId: suggestion.food.id, ...(quantity ? { quantity } : {}) },
    ]);
    reset();
    inputRef.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && suggestions.length) {
      event.preventDefault();
      setOpen(true);
      setByKeyboard(true);
      setActive((i) => (i + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp' && suggestions.length) {
      event.preventDefault();
      setOpen(true);
      setByKeyboard(true);
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const selected = showList && byKeyboard && active >= 0 ? suggestions[active] : undefined;
      if (selected) choose(selected);
      else commitText();
    } else if (event.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <div className="food-input">
      <div className="food-input-row">
        <input
          ref={inputRef}
          className="input"
          type="text"
          role="combobox"
          aria-label={t.foodInput.label}
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          aria-describedby={hint ? hintId : undefined}
          placeholder={t.foodInput.placeholder}
          autoComplete="off"
          enterKeyHint="done"
          value={text}
          onChange={(e) => {
            changeText(e.target.value);
            setOpen(true);
            setActive(-1);
            setHint(null);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          className="btn btn-primary"
          onClick={commitText}
          disabled={!text.trim()}
          aria-label={t.foodInput.add}
        >
          <Plus size={22} aria-hidden="true" />
        </button>
      </div>
      {showList && (
        <ul className="suggestions" id={listId} role="listbox" aria-label={t.foodInput.suggestions}>
          {suggestions.map((s, i) => (
            <li
              key={s.food.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className="suggestion"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(s)}
              onMouseEnter={() => {
                setActive(i);
                setByKeyboard(false);
              }}
            >
              <FoodBadge food={s.food} />
              <span className="suggestion-text">
                <span className="suggestion-name">{s.text}</span>
                <span className="suggestion-meta">
                  {s.text.toLowerCase() !== s.food.name.toLowerCase() ? `${s.food.name} · ` : ''}
                  {t.groups[s.food.group]}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {hint && (
        <p id={hintId} className="field-hint" role="alert">
          {hint}
        </p>
      )}
    </div>
  );
}
