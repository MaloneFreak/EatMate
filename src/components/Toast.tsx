import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

type Tone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
  action?: ToastAction;
}

/** Botão dentro do aviso, por exemplo "Desfazer". */
interface ToastAction {
  label: string;
  onClick: () => void;
}

type ShowToast = (message: string, tone?: Tone, action?: ToastAction) => void;

const ToastContext = createContext<ShowToast>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback(
    (id: number) => setToasts((list) => list.filter((t) => t.id !== id)),
    [],
  );
  const show = useCallback<ShowToast>(
    (message, tone = 'success', action) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, message, tone, action }]);
      // Com um botão, o aviso fica mais tempo: é preciso ler e decidir.
      window.setTimeout(() => dismiss(id), action ? 8000 : 3200);
    },
    [dismiss],
  );

  const value = useMemo(() => show, [show]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((toast) => {
          const Icon =
            toast.tone === 'error' ? CircleAlert : toast.tone === 'info' ? Info : CircleCheck;
          return (
            <div key={toast.id} className={`toast${toast.tone === 'error' ? ' toast-error' : ''}`}>
              <Icon className="toast-icon" size={20} aria-hidden="true" />
              <span className="grow">{toast.message}</span>
              {toast.action && (
                <button
                  type="button"
                  className="toast-action"
                  onClick={() => {
                    dismiss(toast.id);
                    toast.action?.onClick();
                  }}
                >
                  {toast.action.label}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
