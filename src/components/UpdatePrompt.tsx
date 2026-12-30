import { RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../i18n/I18nProvider';
import { downloadLatestVersion } from '../lib/appUpdate';

/** De quanto em quanto tempo procurar uma versão nova, no máximo. */
const CHECK_EVERY_MS = 60 * 60 * 1000;

/** Se a versão nova não recarregar o app sozinha nesse tempo, recarrega por ela. */
const RELOAD_AFTER_MS = 3000;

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

  const [updating, setUpdating] = useState(false);
  const hiddenRef = useRef(hidden);
  useEffect(() => {
    hiddenRef.current = hidden;
  }, [hidden]);

  const update = async () => {
    setUpdating(true);
    if (registration) await downloadLatestVersion(registration);
    // Começou um registro enquanto baixava: o aviso volta quando ele terminar.
    if (hiddenRef.current) {
      setUpdating(false);
      return;
    }
    await updateServiceWorker(true);
    // Numa página aberta sem service worker (ex.: a primeira visita), nada recarrega sozinho.
    window.setTimeout(() => window.location.reload(), RELOAD_AFTER_MS);
  };

  if (!needRefresh || hidden) return null;
  return (
    <div className="toasts" role="status">
      <div className="toast">
        <RefreshCw className="toast-icon" size={20} aria-hidden="true" />
        <span className="grow">{t.update.available}</span>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          disabled={updating}
          onClick={update}
        >
          {updating ? t.update.updating : t.update.update}
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={updating}
          onClick={() => setNeedRefresh(false)}
          style={{ color: 'inherit' }}
        >
          {t.update.later}
        </button>
      </div>
    </div>
  );
}
