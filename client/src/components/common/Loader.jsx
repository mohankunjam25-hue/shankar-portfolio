import { Loader2 } from 'lucide-react';

const Loader = ({ label = 'Loading...', fullScreen = false }) => {
  const wrapperClass = fullScreen
    ? 'min-h-screen bg-[#080D18] flex flex-col items-center justify-center gap-3 text-[#CBD5E1]'
    : 'py-16 flex flex-col items-center justify-center gap-3 text-[#CBD5E1]';

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <Loader2 className="w-6 h-6 animate-spin text-[#3B82F6]" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
};

export default Loader;
