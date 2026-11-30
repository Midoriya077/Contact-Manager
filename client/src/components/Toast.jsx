import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [message, setMessage] = useState(null);

  const toast = useCallback((text, isError = false) => {
    setMessage({ text, isError });
    setTimeout(() => setMessage(null), 2800);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {message && (
        <div
          role="status"
          aria-live="polite"
          className={
            "fixed bottom-5 right-5 z-50 animate-fade-in rounded-md px-4 py-3 text-sm font-medium shadow-lg motion-reduce:animate-none " +
            (message.isError ? "bg-red-600 text-white" : "bg-navy-900 text-white")
          }
        >
          {message.text}
        </div>
      )}
    </ToastContext.Provider>
  );
}
