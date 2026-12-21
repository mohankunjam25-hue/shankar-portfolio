import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';

const NotFound = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#080D18] px-5 text-center text-[#F8FAFC]">
      <BrandLogo className="h-16 w-auto" />
      <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-[#60A5FA]">
        404 — Page Not Found
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        This scene isn&apos;t in the final cut.
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#CBD5E1]">
        The page you are looking for doesn&apos;t exist or may have been moved.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Portfolio
      </Link>
    </div>
  );
};

export default NotFound;
