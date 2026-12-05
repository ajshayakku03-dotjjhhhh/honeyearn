import { useEffect, useRef, useState } from 'react';
import { APP_LOGO_SRC, APP_NAME } from '../types/app';

interface EntranceLoaderProps {
  onComplete: () => void;
}

export function EntranceLoader({ onComplete }: EntranceLoaderProps) {
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    const startTime = Date.now();
    const duration = 900;
    let exitTimer: number | undefined;

    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      setProgress(100);
      setIsExiting(true);
      exitTimer = window.setTimeout(() => {
        onComplete();
      }, 240);
    };

    const intervalId = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const raw = Math.min(Math.max(elapsed / duration, 0), 1);
      const eased = 1 - Math.pow(1 - raw, 2);
      setProgress(Math.round(eased * 100));

      if (raw >= 1) {
        window.clearInterval(intervalId);
        finish();
      }
    }, 30);

    // Hard failsafe so loader can never hang
    const failsafeTimer = window.setTimeout(() => {
      window.clearInterval(intervalId);
      finish();
    }, 1200);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(failsafeTimer);
      if (exitTimer !== undefined) {
        window.clearTimeout(exitTimer);
      }
    };
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading ${APP_NAME}`}
      onClick={onComplete}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-light-surface dark:bg-dark-surface px-gutter-md select-none transition-opacity duration-200 ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-gutter-lg w-full max-w-xs text-center">
        {/* App Logo */}
        <div className="w-20 h-20 rounded-full overflow-hidden shadow-sm shrink-0">
          <img
            src={APP_LOGO_SRC}
            alt={`${APP_NAME} logo`}
            className="w-full h-full object-cover scale-[1.19]"
          />
        </div>

        {/* App Name & Slogan */}
        <div className="flex flex-col items-center gap-1.5">
          <h1 className="font-headline text-[30px] leading-[36px] tracking-[-0.5px] font-bold text-light-on-surface dark:text-dark-on-surface">
            {APP_NAME}
          </h1>
          <p className="font-body text-body-md font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Watch Ads &amp; Earn
          </p>
        </div>

        {/* Loading Progress Indicator */}
        <div className="w-full flex flex-col gap-gutter-xs pt-gutter-sm">
          <div className="w-full h-1.5 rounded-full bg-light-surface-variant dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            <div
              className="h-full bg-light-primary-container dark:bg-dark-primary rounded-full transition-all duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-end">
            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
