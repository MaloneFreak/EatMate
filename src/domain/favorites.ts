import type { FoodIndex } from './foodIndex';
import { normalize } from './text';
import type { Favorite, Meal, MealItem, MealType } from './types';

/*
 * Favoritos: os alimentos que a pessoa marcou com a estrela, para adicionar com um toque.
 * Um favorito é o nome do item ("Bolo de cenoura"), e não o alimento da base ("Bolo"): quem
 * marca um sabor quer aquele sabor.
 */

/** Dois nomes que só mudam em maiúsculas, acentos ou pontuação são o mesmo favorito. */
export const favoriteKey = (name: string) => normalize(name) || name.trim().toLowerCase();

/** A lista com (ou sem) um favorito. Quem já está nela não muda de lugar. */
export function withFavorite(favorites: Favorite[], item: Favorite, on: boolean): Favorite[] {
  const key = favoriteKey(item.name);
  const has = favorites.some((f) => favoriteKey(f.name) === key);
  if (!on) return favorites.filter((f) => favoriteKey(f.name) !== key);
  if (has || !key) return favorites;
  return [...favorites, { name: item.name, ...(item.foodId ? { foodId: item.foodId } : {}) }];
}

/** Um favorito pronto para adicionar, com a quantidade da última vez. */
export interface FavoriteOption extends Omit<MealItem, 'id'> {
  key: string;
}

/**
 * Favoritos na ordem em que devem aparecer para uma refeição: primeiro os que a pessoa mais
 * come nela, depois os que mais come no dia todo. `meals` em ordem de data (`sortMeals`).
 */
export function favoriteOptions(
  favorites: Favorite[],
  meals: Meal[],
  type: MealType,
  index: FoodIndex,
): FavoriteOption[] {
  const history = new Map(
    favorites.map((f) => [
      favoriteKey(f.name),
      { here: 0, total: 0, last: undefined as string | undefined },
    ]),
  );
  if (!history.size) return [];
  for (const meal of meals) {
    for (const item of meal.items) {
      const entry = history.get(favoriteKey(item.name));
      if (!entry) continue;
      entry.total++;
      if (meal.type === type) entry.here++;
      entry.last = item.quantity;
    }
  }
  return favorites
    .map(({ name, foodId }) => ({ key: favoriteKey(name), name, foodId }))
    .sort((a, b) => {
      const [x, y] = [history.get(a.key)!, history.get(b.key)!];
      return y.here - x.here || y.total - x.total;
    })
    .map(({ key, name, foodId }) => ({
      key,
      name,
      quantity: history.get(key)!.last,
      foodId: index.resolveId(name, foodId),
    }));
}
