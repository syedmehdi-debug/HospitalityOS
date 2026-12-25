import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ASSET_IMAGES } from '../data/liveOperationsData';

interface WelcomeTransitionProps {
  userName: string;
  onComplete: () => void;
}

export const WelcomeTransition: React.FC<WelcomeTransitionProps> = ({
  userName,
  onComplete,
}) => {
  const [exiting, setExiting] = useState(false);

  const finish = () => {
    setExiting(true);
    setTimeout(onComplete, 420);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setExiting(true);
      const inner = setTimeout(onComplete, 420);
      return () => clearTimeout(inner);
    }, 2800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-white via-blue-50/70 to-sky-100/70 dark:from-slate-950 dark:via-slate-900 dark:to-blue-950/60 transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="dialog"
      aria-label="Welcome to Hospitality OS"
    >
      {/* Subtle drifting frosted blue shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-blue-300/35 dark:bg-blue-600/20 blur-3xl animate-drift-slow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-20 h-[28rem] w-[28rem] rounded-full bg-sky-200/45 dark:bg-sky-500/15 blur-3xl animate-drift-reverse"
      />

      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-2xl">
        <p
          className="text-xs font-medium tracking-wide text-blue-700 dark:text-blue-400 animate-fade-up"
          style={{ animationDelay: '60ms' }}
        >
          Signed in as {userName}
        </p>

        <h1
          className="mt-4 font-display text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance animate-blur-reveal"
          style={{ animationDelay: '140ms' }}
        >
          Welcome to{' '}
          <span className="bg-gradient-to-r from-blue-700 to-sky-500 dark:from-blue-400 dark:to-sky-300 bg-clip-text text-transparent">
            Hospitality OS
          </span>
        </h1>

        <p
          className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed animate-fade-up"
          style={{ animationDelay: '360ms' }}
        >
          Preparing your multi-property command center across New York, Miami Beach, and Aspen.
        </p>

        {/* Property Thumbnail Trio */}
        <div
          className="mt-8 grid grid-cols-3 gap-3 w-full max-w-md animate-fade-up"
          style={{ animationDelay: '520ms' }}
        >
          {[
            { src: ASSET_IMAGES.cityHotel, label: 'Meridian City' },
            { src: ASSET_IMAGES.beachResort, label: 'Azure Cove' },
            { src: ASSET_IMAGES.mountainLodge, label: 'Alpencrest' },
          ].map((item) => (
            <div
              key={item.label}
              className="relative overflow-hidden rounded-xl border border-white/80 dark:border-slate-700/80 shadow-sm aspect-[16/10] bg-slate-200 dark:bg-slate-800"
            >
              <img
                src={item.src}
                alt={item.label}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent"
              />
              <span className="absolute bottom-1.5 left-2 text-[11px] font-medium text-white truncate right-2 text-left">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        {/* Hairline Loading Sweep */}
        <div
          className="mt-8 w-56 h-1 rounded-full bg-blue-100 dark:bg-slate-800 overflow-hidden animate-fade-up"
          style={{ animationDelay: '640ms' }}
        >
          <div className="h-full w-full bg-gradient-to-r from-blue-600 to-sky-400 animate-welcome-progress" />
        </div>

        <button
          type="button"
          onClick={finish}
          className="mt-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800/80 transition-colors animate-fade-up focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          style={{ animationDelay: '720ms' }}
        >
          <span>Enter Workspace</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
