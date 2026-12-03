import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";

const ToastContext = createContext(null);

const TONES = {
  success: { icon: CheckCircle2, className: "bg-mint text-white dark:text-night" },
  error: { icon: XCircle, className: "bg-coral text-white dark:text-night" },
  info: { icon: Info, className: "bg-night text-white" },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((type, message) => {
    const id = crypto.randomUUID();
    setToasts((current) => [...current.slice(-2), { id, type, message }]);
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4500);
  }, []);

  const toast = useMemo(
    () => ({
      success: (message) => show("success", message),
      error: (message) => show("error", message),
      info: (message) => show("info", message),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map(({ id, type, message }) => {
          const { icon: Icon, className } = TONES[type];
          return (
            <div key={id} className={`flex items-start gap-3 rounded-lg px-4 py-3 text-sm font-medium shadow-lg ${className}`}>
              <Icon size={18} className="mt-0.5 shrink-0" />
              <span>{message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
