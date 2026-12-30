/** Quanto esperar, no máximo, para baixar a versão mais nova antes de atualizar. */
const DOWNLOAD_TIMEOUT_MS = 10_000;

const downloaded = (worker: ServiceWorker) =>
  new Promise<void>((resolve) => {
    const check = () => {
      if (worker.state !== 'installing') resolve();
    };
    worker.addEventListener('statechange', check);
    check();
  });

/**
 * Procura e baixa a versão mais nova do app antes de atualizar. A que está esperando pode ter
 * sido baixada há dias: sem isto, a pessoa atualizava para ela e logo via o mesmo aviso de novo,
 * por causa das versões publicadas depois. Sem internet ou com a rede lenta, vale a que já está
 * no aparelho.
 */
export async function downloadLatestVersion(registration: ServiceWorkerRegistration) {
  const download = async () => {
    await registration.update();
    if (registration.installing) await downloaded(registration.installing);
  };
  await Promise.race([
    download().catch(() => undefined),
    new Promise((resolve) => window.setTimeout(resolve, DOWNLOAD_TIMEOUT_MS)),
  ]);
}
