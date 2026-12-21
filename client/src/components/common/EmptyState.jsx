import { Film } from 'lucide-react';

const EmptyState = ({ icon: Icon = Film, title, description, action = null }) => {
  return (
    <div className="rounded-xl border border-[#263449] bg-[#101827]/70 px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#263449] bg-[#151F30] text-[#60A5FA]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-lg font-semibold text-[#F8FAFC]">{title}</h3>
      {description && (
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#CBD5E1]">
          {description}
        </p>
      )}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
};

export default EmptyState;
