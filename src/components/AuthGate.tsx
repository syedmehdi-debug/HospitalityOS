import React, { useState } from 'react';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import { ASSET_IMAGES } from '../data/liveOperationsData';
import { signInWithGoogle } from '../lib/firebase';

interface AuthGateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignedIn: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  theme,
  onToggleTheme,
  onSignedIn,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [imageFailed, setImageFailed] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      onSignedIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      setError(msg.includes('popup-closed') ? 'Sign-in window was closed before completing.' : msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-gradient-to-br from-white via-blue-50/40 to-sky-50/70 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 text-slate-900 dark:text-slate-100">
      {/* Left Architectural Resort Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between overflow-hidden bg-blue-950 p-10">
        {!imageFailed ? (
          <img
            src={ASSET_IMAGES.beachResort}
            alt="Hospitality OS coastal resort infinity pool"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-blue-950 to-slate-950" aria-hidden="true" />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-blue-950/90 via-blue-950/35 to-blue-950/30"
          aria-hidden="true"
        />

        <div className="relative z-10 animate-fade-up">
          <span className="font-display text-xl font-semibold tracking-tight text-white">
            Hospitality OS
          </span>
        </div>

        <div className="relative z-10 space-y-4 max-w-lg animate-fade-up" style={{ animationDelay: '100ms' }}>
          <p className="text-xs font-medium tracking-wide text-sky-200">
            Enterprise Multi-Property Hotel & Resort Platform
          </p>
          <h1 className="font-display text-4xl font-semibold leading-tight text-white text-balance">
            Every property, guest, folio, and shift in one calm workspace.
          </h1>
          <p className="text-sm leading-relaxed text-blue-100/90">
            Connected to PostgreSQL with 10,000+ realistic records across Meridian Grand City
            Hotel, Azure Cove Beach Resort, and Alpencrest Mountain Lodge.
          </p>
          <div className="pt-4 border-t border-white/20 flex items-center gap-4 text-xs text-blue-100 tabular-nums">
            <span>3 Properties</span>
            <span aria-hidden="true">·</span>
            <span>300 Rooms</span>
            <span aria-hidden="true">·</span>
            <span>10 Enterprise Modules</span>
            <span aria-hidden="true">·</span>
            <span>11 Roles</span>
          </div>
        </div>
      </div>

      {/* Right White & Blue Sign-In Panel */}
      <div className="relative lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-blue-200/45 dark:bg-blue-700/15 blur-3xl animate-drift-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-sky-200/45 dark:bg-sky-700/15 blur-3xl animate-drift-reverse"
        />

        <div className="relative z-10 flex items-center justify-between">
          <span className="lg:hidden font-display text-base font-semibold tracking-tight text-blue-950 dark:text-white">
            Hospitality OS
          </span>
          <div className="ml-auto">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-blue-200/80 dark:border-slate-800 hos-glass text-slate-700 dark:text-slate-300 hover:border-blue-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 w-full max-w-md mx-auto py-8 animate-fade-up">
          <div className="rounded-2xl border border-blue-100 dark:border-slate-800 hos-glass p-8 shadow-sm space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Super Admin & Staff Access</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Sign in to Hospitality OS
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Authenticate securely with Google Sign-In. Access permissions are enforced
                server-side across all 11 enterprise RBAC roles.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs font-medium text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting}
              className="w-full h-12 px-5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-medium transition-all shadow-sm flex items-center justify-center gap-3 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#FFFFFF" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z" />
              </svg>
              <span>{submitting ? 'Signing In...' : 'Continue with Google'}</span>
            </button>

            <div className="pt-4 border-t border-blue-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed space-y-1">
              <p>Protected with Firebase ID token verification, PostgreSQL row storage, and AES-256-GCM encryption for sensitive guest IDs.</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 border-t border-blue-100 dark:border-slate-800 pt-4">
          <span>Hospitality OS</span>
          <span>PostgreSQL · Drizzle · React · Express</span>
        </div>
      </div>
    </div>
  );
};
