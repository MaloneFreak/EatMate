import type { GoalChoice } from '../domain/goal';
import type { Messages } from '../i18n/messages/pt';

/** "4 porções de frutas e verduras por dia", "Sem doces"… */
export function goalTitle({ key, servings }: GoalChoice, t: Messages): string {
  return servings ? t.goal.servingsPerDay(servings) : t.goal.names[key];
}
