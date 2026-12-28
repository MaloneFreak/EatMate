import { useToast } from '../components/Toast';
import { restoreMeals } from '../data/repo';
import type { Meal } from '../domain/types';
import { useI18n } from '../i18n/I18nProvider';

/** Avisa que as refeições foram excluídas, com o botão "Desfazer". */
export function useUndoDelete() {
  const toast = useToast();
  const { t } = useI18n();
  return (meals: Meal[], deleted: string, restored: string) => {
    const undo = async () => {
      try {
        await restoreMeals(meals);
        toast(restored, 'info');
      } catch (error) {
        console.error(error);
        toast(t.mealForm.saveError, 'error');
      }
    };
    toast(deleted, 'success', { label: t.common.undo, onClick: () => void undo() });
  };
}
