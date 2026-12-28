import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../i18n/I18nProvider';

/** De quanto em quanto tempo procurar uma versão nova, no máximo. */
const CHECK_EVERY_MS = 60 * 60 * 1000;

/** Avisa quando há uma versão nova do app (sem recarregar sozinho no meio de um registro). */
export function UpdatePrompt({ hidden }: { hidden: boolean }) {
  const { t } = useI18n();
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, registered) => setRegistration(registered) });

  // O navegador só procura uma versão nova quando o app é aberto do zero, e o app instalado
  // pode passar dias sem isso: procura também quando ele volta a aparecer na tela.
  useEffect(() => {
    if (!registration) return;
    let checkedAt = Date.now();
    const check = () => {
      if (document.visibilityState !== 'visible' || Date.now() - checkedAt < CHECK_EVERY_MS) return;
      checkedAt = Date.now();
      registration.update().catch(() => {
        // Sem internet: procura na próxima vez.
      });
    };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [registration]);

  if (!needRefresh || hidden) return null;
  return (
    <div className="toasts" role="status">
      <div className="toast">
        <RefreshCw className="toast-icon" size={20} aria-hidden="true" />
        <span className="grow">{t.update.available}</span>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => updateServiceWorker(true)}
        >
          {t.update.update}
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => setNeedRefresh(false)}
          style={{ color: 'inherit' }}
        >
          {t.update.later}
        </button>
      </div>
    </div>
  );
}
