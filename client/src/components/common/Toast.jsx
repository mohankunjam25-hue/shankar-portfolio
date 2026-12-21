import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

const Toast = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 4200);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md"
      style={{
        backgroundColor: '#101827',
        borderColor: isError ? 'rgba(239, 68, 68, 0.4)' : 'rgba(59, 130, 246, 0.4)',
      }}
      role="status"
      aria-live="polite"
    >
      {isError ? (
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#60A5FA]" />
      )}
      <p className="text-sm leading-snug text-[#F8FAFC]">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        className="ml-1 rounded p-0.5 text-[#CBD5E1] hover:text-[#F8FAFC]"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

export default Toast;
