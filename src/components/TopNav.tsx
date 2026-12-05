import { APP_LOGO_SRC, APP_NAME } from '../types/app';
import { TokenCoin } from './TokenCoin';

interface TopNavProps {
  balance: number;
  isDark: boolean;
  onLogoClick: () => void;
  onOpenWallet: () => void;
  onToggleTheme: () => void;
}

export function TopNav({
  balance,
  isDark,
  onLogoClick,
  onOpenWallet,
  onToggleTheme,
}: TopNavProps) {
  return (
    <header className="sticky top-0 w-full h-[48px] border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md z-30">
      <div className="max-w-6xl mx-auto h-full px-gutter-md md:px-page-margin flex items-center justify-between gap-4">
        {/* Small App Logo on Top Left + Brand Name */}
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded"
        >
          <span className="w-7 h-7 rounded-full overflow-hidden inline-flex items-center justify-center shrink-0">
            <img
              src={APP_LOGO_SRC}
              alt={`${APP_NAME} logo`}
              className="w-full h-full object-cover scale-[1.19]"
            />
          </span>
          <span className="font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface tracking-tight">
            {APP_NAME}
          </span>
        </button>

        {/* Right: Live Wallet Token Balance + Theme Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenWallet}
            title="Open Wallet"
            className="inline-flex items-center gap-1.5 px-3 h-9 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-primary-container dark:border-dark-primary-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <TokenCoin size={20} />
            <span className="font-mono text-mono-sm tabular-nums">
              {balance.toLocaleString()} Tokens
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary-container dark:hover:border-dark-primary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-100 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
