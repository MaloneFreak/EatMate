import { useEffect, useState } from 'react';
import { Navigate, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useData } from '../data/DataProvider';
import { ensureWeeklyReports } from '../data/repo';
import { todayISO } from '../domain/dates';
import { useI18n } from '../i18n/I18nProvider';
import { ErrorMessage } from '../screens/NotFound';
import { BottomNav } from './BottomNav';
import { Logo } from './Logo';
import { UpdatePrompt } from './UpdatePrompt';

/** Se o banco do aparelho não abrir nesse tempo, a tela de abertura dá lugar a um aviso. */
const SLOW_LOADING_MS = 8000;

export function RootLayout() {
  const { profile, dates, loading } = useData();
  const { pathname } = useLocation();
  const today = todayISO();
  const lastDate = dates[dates.length - 1] ?? '';

  // Cria os relatórios das semanas que já terminaram (Semana 1, Semana 2…).
  useEffect(() => {
    if (loading || !profile) return;
    ensureWeeklyReports(today).catch((error) =>
      console.error('Erro ao gerar relatórios semanais', error),
    );
  }, [loading, profile, dates.length, lastDate, today]);

  // Espera tudo: sem as refeições, as telas diriam por um instante que não há registros.
  if (loading) return <Splash />;

  const onboarding = pathname === '/boas-vindas';
  if (!profile && !onboarding) return <Navigate to="/boas-vindas" replace />;
  if (profile && onboarding) return <Navigate to="/" replace />;

  const registering = pathname.startsWith('/registrar');
  const hideNav = onboarding || registering;
  return (
    <div className="app">
      <main className={`app-main${hideNav ? '' : ' has-nav'}`}>
        <Outlet />
      </main>
      {!hideNav && <BottomNav />}
      {/* Atualizar recarrega o app: no meio de um registro, a pessoa perderia o que escreveu. */}
      <UpdatePrompt hidden={registering} />
      <ScrollRestoration />
    </div>
  );
}

function Splash() {
  const { t } = useI18n();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_LOADING_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (slow) return <ErrorMessage />;
  return (
    <div className="splash" aria-busy="true" aria-label={t.common.loading}>
      <Logo size={64} className="splash-logo" />
    </div>
  );
}
