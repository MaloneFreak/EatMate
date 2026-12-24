import { useEffect, useMemo, useState } from 'react';
import { nowTime, todayISO, type Clock } from '../domain/dates';

const read = () => `${todayISO()} ${nowTime()}`;

/**
 * Data e hora de agora, atualizadas a cada minuto e quando o app volta a aparecer. O app
 * instalado pode ficar dias aberto na mesma tela, e "hoje" não pode continuar sendo ontem.
 */
export function useNow(): Clock {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const update = () => setValue(read());
    const timer = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return useMemo(() => {
    const [today = '', now = ''] = value.split(' ');
    return { today, now };
  }, [value]);
}
