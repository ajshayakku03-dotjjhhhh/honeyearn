import { AppView } from '../types/app';

interface BottomNavProps {
  activeView: AppView;
  balance: number;
  onSelectDashboard: () => void;
  onSelectWallet: () => void;
}

export function BottomNav({
  activeView,
  balance,
  onSelectDashboard,
  onSelectWallet,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Bottom navigation"
      className="sticky bottom-0 w-full h-[52px] border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md z-30 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-md mx-auto h-full grid grid-cols-2">
        <button
          type="button"
          onClick={onSelectDashboard}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors duration-100 cursor-pointer ${
            activeView === 'dashboard'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[22px] ${
              activeView === 'dashboard' ? 'material-symbols-filled' : ''
            }`}
            aria-hidden="true"
          >
            dashboard
          </span>
          <span className="font-label text-[11px] leading-[14px] font-semibold tracking-tight whitespace-nowrap">
            Dashboard
          </span>
        </button>

        <button
          type="button"
          onClick={onSelectWallet}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors duration-100 cursor-pointer ${
            activeView === 'wallet'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[22px] ${
              activeView === 'wallet' ? 'material-symbols-filled' : ''
            }`}
            aria-hidden="true"
          >
            account_balance_wallet
          </span>
          <span className="font-label text-[11px] leading-[14px] font-semibold tracking-tight whitespace-nowrap tabular-nums">
            Wallet ({balance.toLocaleString()})
          </span>
        </button>
      </div>
    </nav>
  );
}
