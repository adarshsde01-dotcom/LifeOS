import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  LogOut,
  MailCheck,
  Moon,
  RefreshCw,
  Send,
  Sun,
} from 'lucide-react';
import { reloadCurrentUser, resendVerificationEmail } from '../lib/firebase.js';
import { ROUTES } from '../lib/routes.js';
import { useColorMode } from '../lib/themeContext.tsx';

export function VerifyEmailView({ user, onVerifiedComplete, onLogout }) {
  const { colorMode, toggleColorMode } = useColorMode();
  const location = useLocation();
  const navigate = useNavigate();

  const initialWarning = location.state?.verificationError || null;
  const fromLocation = location.state?.from;
  const destination =
    fromLocation &&
    typeof fromLocation.pathname === 'string' &&
    fromLocation.pathname !== ROUTES.LOGIN &&
    fromLocation.pathname !== ROUTES.VERIFY_EMAIL
      ? `${fromLocation.pathname}${fromLocation.search || ''}${fromLocation.hash || ''}`
      : ROUTES.DASHBOARD;

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [verifiedSuccess, setVerifiedSuccess] = useState(Boolean(user?.emailVerified));
  const [statusMessage, setStatusMessage] = useState(null);
  const [warningMessage, setWarningMessage] = useState(initialWarning);
  const [errorMessage, setErrorMessage] = useState(null);
  const redirectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const enterWorkspace = useCallback(
    (reloadedUser) => {
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
      onVerifiedComplete(reloadedUser);
      navigate(destination, { replace: true });
    },
    [destination, navigate, onVerifiedComplete]
  );

  const finalizeVerification = useCallback(
    (reloadedUser) => {
      setVerifiedSuccess(true);
      setWarningMessage(null);
      setErrorMessage(null);
      setStatusMessage(
        'Email verified successfully! Entering your LIFEOS workspace...'
      );
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
      }
      redirectTimerRef.current = window.setTimeout(() => {
        enterWorkspace(reloadedUser);
      }, 1100);
    },
    [enterWorkspace]
  );

  const handleCheckStatus = useCallback(
    async ({ silentIfUnverified = false } = {}) => {
      if (verifiedSuccess) return;
      setChecking(true);
      if (!silentIfUnverified) {
        setErrorMessage(null);
        setWarningMessage(null);
        setStatusMessage(null);
      }
      try {
        const reloaded = await reloadCurrentUser();
        if (reloaded?.emailVerified) {
          finalizeVerification(reloaded);
        } else if (!silentIfUnverified) {
          setWarningMessage(
            'Your email is not verified yet. Please click the verification link sent to your inbox (and check Spam/Junk), then click Refresh Verification Status.'
          );
        }
      } catch (err) {
        if (!silentIfUnverified) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to check verification status right now. Please try again.'
          );
        }
      } finally {
        setChecking(false);
      }
    },
    [finalizeVerification, verifiedSuccess]
  );

  // Automatically re-check when user returns to this browser tab after clicking link in inbox
  useEffect(() => {
    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && !verifiedSuccess) {
        handleCheckStatus({ silentIfUnverified: true });
      }
    };
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
    };
  }, [handleCheckStatus, verifiedSuccess]);

  const handleResendEmail = async () => {
    if (cooldownSec > 0 || resending || verifiedSuccess) return;
    setResending(true);
    setErrorMessage(null);
    setWarningMessage(null);
    setStatusMessage(null);
    try {
      await resendVerificationEmail();
      setStatusMessage(
        `Verification email sent to ${user?.email || 'your email address'}. Please check your inbox and spam folder.`
      );
      setCooldownSec(30);
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/too-many-requests') {
        setErrorMessage(
          'Too many verification emails requested. Please wait a minute and check your inbox or spam folder.'
        );
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Failed to send verification email.'
        );
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-8 z-10">
      <button
        type="button"
        onClick={toggleColorMode}
        aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/90 dark:bg-[#11182E]/90 border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:border-violet-500/40 transition-colors"
      >
        {colorMode === 'dark' ? (
          <>
            <Sun className="w-4 h-4 text-amber-400" />
            <span>Light Mode</span>
          </>
        ) : (
          <>
            <Moon className="w-4 h-4 text-violet-600" />
            <span>Dark Mode</span>
          </>
        )}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="w-full max-w-lg rounded-3xl bg-white/95 dark:bg-[#11182E]/92 border border-slate-200 dark:border-white/10 p-8 sm:p-10 shadow-xl dark:shadow-2xl"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-white font-display font-bold text-lg shadow-lg shadow-violet-500/20">
              L
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              LIFEOS
            </span>
          </div>
          <div
            className={`p-2.5 rounded-xl border ${
              verifiedSuccess
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-violet-500/15 border-violet-500/30 text-violet-600 dark:text-violet-300'
            }`}
          >
            {verifiedSuccess ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <MailCheck className="w-5 h-5" />
            )}
          </div>
        </div>

        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-2">
          {verifiedSuccess ? 'Email Verified!' : 'Verify Your Email Address'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
          {verifiedSuccess
            ? 'Your email address has been confirmed. Your LIFEOS dashboard and personal trackers are now unlocked.'
            : 'For your account security, please verify your email address before accessing your LIFEOS dashboard. Open the verification link we sent to your registered email.'}
        </p>

        {/* Registered Email Display */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 px-4 py-3.5 mb-5">
          <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium mb-1">
            Registered Email
          </p>
          <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white break-all">
            {user?.email || 'No email available'}
          </p>
        </div>

        {statusMessage && (
          <div className="mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-200 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        {warningMessage && (
          <div className="mb-4 rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            {warningMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
            {errorMessage}
          </div>
        )}

        {verifiedSuccess ? (
          <button
            type="button"
            onClick={() => enterWorkspace(user)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-medium text-sm transition-all"
          >
            <span>Continue to Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handleCheckStatus({ silentIfUnverified: false })}
              disabled={checking}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white font-medium text-sm transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking status...' : 'Refresh Verification Status'}</span>
            </button>

            <button
              type="button"
              onClick={handleResendEmail}
              disabled={resending || cooldownSec > 0}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-900/90 dark:hover:bg-slate-800 border border-slate-300 dark:border-white/10 text-slate-800 dark:text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>
                {resending
                  ? 'Sending verification email...'
                  : cooldownSec > 0
                  ? `Resend Verification Email (${cooldownSec}s)`
                  : 'Resend Verification Email'}
              </span>
            </button>

            <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Wrong email or want to switch accounts?</span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 font-medium text-rose-600 dark:text-rose-300 hover:underline"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
