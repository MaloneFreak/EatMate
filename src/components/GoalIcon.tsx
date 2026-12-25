import { Apple, Bean, Candy, Coffee, CupSoda, Ham, Popcorn, type LucideIcon } from 'lucide-react';
import type { GoalKey } from '../domain/types';

const ICONS: Record<GoalKey, LucideIcon> = {
  frutas_verduras: Apple,
  feijao: Bean,
  cafe_manha: Coffee,
  adocadas: CupSoda,
  doces: Candy,
  embutidos: Ham,
  salgadinhos: Popcorn,
};

export function GoalIcon({ goal, size = 20 }: { goal: GoalKey; size?: number }) {
  const Icon = ICONS[goal];
  return <Icon size={size} aria-hidden="true" />;
}
