import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { inquiriesApi } from '../services/portfolioService';
import { getErrorMessage } from '../services/apiClient';
import { emitLiveSync } from '../utils/liveSync';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const email = (searchParams.get('email') || '').trim().toLowerCase();
  const token = (searchParams.get('token') || '').trim();

  const [state, setState] = useState({ status: 'verifying', message: '' });

  useEffect(() => {
    document.title = 'Verify Email — Shankar Kashyap Portfolio';
    let cancelled = false;

    if (!email || !token) {
      setState({
        status: 'error',
        message: 'Verification link is invalid or incomplete.',
      });
      return undefined;
    }

    inquiriesApi
      .verifyLink(email, token)
      .then((res) => {
        if (cancelled) return;
        const verificationToken = res?.data?.verificationToken || '';
        emitLiveSync('quick-connect-verified', {
          email: res?.data?.email || email,
          verificationToken,
        });
        setState({
          status: 'success',
          message:
            res?.message ||
            'Email verified! You can return to the Quick Connect form — it is already unlocked.',
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({
          status: 'error',
          message: getErrorMessage(err, 'This verification link is invalid or has expired.'),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [email, token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080D18] px-5 text-[#F8FAFC]">
      <div className="w-full max-w-md rounded-2xl border border-[#263449] bg-[#101827] p-8 text-center shadow-2xl shadow-black/40">
        {state.status === 'verifying' && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#60A5FA]" />
            <h1 className="mt-5 font-display text-xl font-bold">Verifying your email...</h1>
            <p className="mt-2 text-sm text-[#CBD5E1]">Just a moment while we confirm {email}.</p>
          </>
        )}

        {state.status === 'success' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold">Email Verified!</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{state.message}</p>
            <p className="mt-3 text-xs text-[#CBD5E1]">
              Verified address: <strong className="text-[#F8FAFC]">{email}</strong>
            </p>
            <p className="mt-4 rounded-xl border border-[#263449] bg-[#080D18] px-4 py-3 text-xs text-[#CBD5E1]">
              You can close this tab now and click <strong className="text-[#F8FAFC]">Send Message</strong> on the original tab.
            </p>
            <Link
              to="/#contact"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Contact Form
            </Link>
          </>
        )}

        {state.status === 'error' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/35 bg-red-500/15 text-red-400">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold">Verification Failed</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{state.message}</p>
            <Link
              to="/#contact"
              className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#151F30] px-5 py-2.5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6]"
            >
              <ArrowLeft className="h-4 w-4" />
              Request a New Code
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
