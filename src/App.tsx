import { useCallback, useEffect, useRef, useState } from 'react';
import { AdExperienceModal } from './components/AdExperienceModal';
import { AdminPanel } from './components/AdminPanel';
import { AdminPasscodeModal } from './components/AdminPasscodeModal';
import { BottomNav } from './components/BottomNav';
import { EntranceLoader } from './components/EntranceLoader';
import { MainDashboard } from './components/MainDashboard';
import { TopNav } from './components/TopNav';
import { WalletSection } from './components/WalletSection';
import {
  initializeNativeAdMob,
  isNativeAndroidApp,
  showNativeInterstitialAd,
  showNativeRewardedAd,
} from './services/admob';
import {
  AdFormat,
  AppView,
  DEFAULT_USER_PROFILE,
  MIN_WITHDRAWAL_TOKENS,
  TOKEN_TO_USD_RATE,
  UserProfile,
  UserWalletRecord,
  WithdrawalMethod,
  WithdrawalRecord,
  WithdrawalStatus,
} from './types/app';

const THEME_KEY = 'honeyearn_theme_v1';
const LEGACY_THEME_KEY = 'lumenearn_theme_v2';
const STORAGE_KEY = 'honeyearn_state_v1';
const ADMIN_SECRET_TAPS = 11;
const ADMIN_PASSCODE = 'nitya';

interface PersistedAppState {
  profile: UserProfile;
  balance: number;
  totalEarned: number;
  totalWithdrawn: number;
  adCursor: Record<AdFormat, number>;
  withdrawalHistory: WithdrawalRecord[];
}

function createInitialState(): PersistedAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
      if (parsed && typeof parsed === 'object') {
        return {
          profile:
            parsed.profile &&
            typeof parsed.profile.name === 'string' &&
            typeof parsed.profile.email === 'string'
              ? {
                  id: String(parsed.profile.id || DEFAULT_USER_PROFILE.id),
                  name: parsed.profile.name,
                  email: parsed.profile.email,
                }
              : DEFAULT_USER_PROFILE,
          balance: typeof parsed.balance === 'number' && parsed.balance >= 0 ? parsed.balance : 0,
          totalEarned:
            typeof parsed.totalEarned === 'number' && parsed.totalEarned >= 0
              ? parsed.totalEarned
              : 0,
          totalWithdrawn:
            typeof parsed.totalWithdrawn === 'number' && parsed.totalWithdrawn >= 0
              ? parsed.totalWithdrawn
              : 0,
          adCursor: {
            rewarded:
              typeof parsed.adCursor?.rewarded === 'number' ? parsed.adCursor.rewarded : 0,
            interstitial:
              typeof parsed.adCursor?.interstitial === 'number'
                ? parsed.adCursor.interstitial
                : 0,
          },
          withdrawalHistory: Array.isArray(parsed.withdrawalHistory)
            ? parsed.withdrawalHistory
            : [],
        };
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    profile: DEFAULT_USER_PROFILE,
    balance: 0,
    totalEarned: 0,
    totalWithdrawn: 0,
    adCursor: { rewarded: 0, interstitial: 0 },
    withdrawalHistory: [],
  };
}

function sanitizeText(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export default function App() {
  const [loaderDone, setLoaderDone] = useState(false);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [activeAdFormat, setActiveAdFormat] = useState<AdFormat | null>(null);
  const [isLoadingNativeAd, setIsLoadingNativeAd] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    type: 'success' | 'info';
    message: string;
  } | null>(null);

  // Secret Admin access state (hidden from normal navigation)
  const [isPasscodeOpen, setIsPasscodeOpen] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const walletTapCountRef = useRef(0);
  const walletTapResetTimerRef = useRef<number | null>(null);

  const [initialState] = useState<PersistedAppState>(() => createInitialState());
  const [profile, setProfile] = useState<UserProfile>(initialState.profile);
  const [balance, setBalance] = useState<number>(initialState.balance);
  const [totalEarned, setTotalEarned] = useState<number>(initialState.totalEarned);
  const [totalWithdrawn, setTotalWithdrawn] = useState<number>(
    initialState.totalWithdrawn
  );
  const [adCursor, setAdCursor] = useState<Record<AdFormat, number>>(
    initialState.adCursor
  );
  const [withdrawalHistory, setWithdrawalHistory] = useState<WithdrawalRecord[]>(
    initialState.withdrawalHistory
  );

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const storedTheme =
        localStorage.getItem(THEME_KEY) ?? localStorage.getItem(LEGACY_THEME_KEY);
      return storedTheme === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      const payload: PersistedAppState = {
        profile,
        balance,
        totalEarned,
        totalWithdrawn,
        adCursor,
        withdrawalHistory,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [profile, balance, totalEarned, totalWithdrawn, adCursor, withdrawalHistory]);

  useEffect(() => {
    void initializeNativeAdMob();
    return () => {
      if (walletTapResetTimerRef.current !== null) {
        window.clearTimeout(walletTapResetTimerRef.current);
      }
    };
  }, []);

  const resetSecretTapCounter = useCallback(() => {
    walletTapCountRef.current = 0;
    if (walletTapResetTimerRef.current !== null) {
      window.clearTimeout(walletTapResetTimerRef.current);
      walletTapResetTimerRef.current = null;
    }
  }, []);

  const registerWalletTap = useCallback(() => {
    if (activeView !== 'wallet') {
      setActiveView('wallet');
      setIsAdminUnlocked(false);
    }

    if (walletTapResetTimerRef.current !== null) {
      window.clearTimeout(walletTapResetTimerRef.current);
    }

    walletTapCountRef.current += 1;

    if (walletTapCountRef.current >= ADMIN_SECRET_TAPS) {
      resetSecretTapCounter();
      setIsPasscodeOpen(true);
      return;
    }

    walletTapResetTimerRef.current = window.setTimeout(() => {
      walletTapCountRef.current = 0;
      walletTapResetTimerRef.current = null;
    }, 3000);
  }, [activeView, resetSecretTapCounter]);

  const handleSelectDashboard = () => {
    resetSecretTapCounter();
    setIsAdminUnlocked(false);
    setActiveView('dashboard');
  };

  const handleUnlockAdmin = (enteredPassword: string): boolean => {
    if (enteredPassword.trim() === ADMIN_PASSCODE) {
      setIsPasscodeOpen(false);
      setIsAdminUnlocked(true);
      setActiveView('admin');
      return true;
    }
    return false;
  };

  const handleExitAdmin = () => {
    resetSecretTapCounter();
    setIsAdminUnlocked(false);
    setActiveView('wallet');
  };

  const handleLoadingComplete = useCallback(() => {
    setLoaderDone(true);
  }, []);

  const handleDirectCredit = useCallback(
    (format: AdFormat, _tokens: number, detailLabel: string) => {
      const validTokens = format === 'rewarded' ? 5 : 2;
      const safeLabel = sanitizeText(detailLabel || `${format} Ad`, 120);

      setBalance((prev) => prev + validTokens);
      setTotalEarned((prev) => prev + validTokens);
      setAdCursor((prev) => ({
        ...prev,
        [format]: prev[format] + 1,
      }));

      setLastFeedback({
        type: 'success',
        message: `+${validTokens} Tokens added directly to your Wallet (${safeLabel}).`,
      });
    },
    []
  );

  const handleCloseAdEarly = () => {
    setActiveAdFormat(null);
    setLastFeedback({
      type: 'info',
      message: 'Ad closed early. Complete the full ad timer to credit your Wallet.',
    });
  };

  const handleDismissCompleted = () => {
    setActiveAdFormat(null);
  };

  const handleSelectAd = useCallback(
    async (format: AdFormat) => {
      if (!isNativeAndroidApp()) {
        setActiveAdFormat(format);
        return;
      }

      if (isLoadingNativeAd) return;
      setIsLoadingNativeAd(true);

      try {
        if (format === 'rewarded') {
          const res = await showNativeRewardedAd();
          if (res.rewarded) {
            handleDirectCredit('rewarded', 5, 'Rewarded Video Ad');
          } else {
            setLastFeedback({
              type: 'info',
              message:
                res.error ||
                'Ad closed early. Watch the full ad to credit your Wallet.',
            });
          }
        } else {
          const res = await showNativeInterstitialAd();
          if (res.completed) {
            handleDirectCredit('interstitial', 2, 'Interstitial Ad');
          } else {
            setLastFeedback({
              type: 'info',
              message: res.error || 'Interstitial ad could not be shown.',
            });
          }
        }
      } finally {
        setIsLoadingNativeAd(false);
      }
    },
    [handleDirectCredit, isLoadingNativeAd]
  );

  const handleWithdraw = async (
    method: WithdrawalMethod,
    destination: string,
    tokens: number
  ): Promise<string | null> => {
    const cleanTokens = Math.floor(tokens);
    if (cleanTokens < MIN_WITHDRAWAL_TOKENS) {
      return `Minimum withdrawal is ${MIN_WITHDRAWAL_TOKENS} Tokens.`;
    }
    const cleanDest = sanitizeText(destination, 160);
    if (cleanDest.length < 2) {
      return 'Please enter a valid payout destination.';
    }
    if (balance < cleanTokens) {
      return 'Insufficient balance for this withdrawal.';
    }

    const now = new Date();
    const refNumber = `WD-${Math.floor(100000 + Math.random() * 900000)}`;
    const withdrawalId = `wd_${now.getTime()}_${Math.floor(Math.random() * 10000)}`;
    const newRecord: WithdrawalRecord = {
      id: withdrawalId,
      userId: profile.id,
      reference: refNumber,
      userName: sanitizeText(profile.name || 'Honey User', 80),
      userEmail: sanitizeText(profile.email || '', 160),
      method,
      destination: cleanDest,
      tokens: cleanTokens,
      usdValue: (cleanTokens * TOKEN_TO_USD_RATE).toFixed(2),
      status: 'Pending',
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAtMs: now.getTime(),
    };

    setBalance((prev) => prev - cleanTokens);
    setWithdrawalHistory((prev) => [newRecord, ...prev]);
    return null;
  };

  const handleAdminOrderAction = async (
    orderId: string,
    nextStatus: WithdrawalStatus
  ): Promise<string | null> => {
    const targetOrder = withdrawalHistory.find((o) => o.id === orderId);
    if (!targetOrder) {
      return 'Withdrawal order not found.';
    }
    if (targetOrder.status === nextStatus) {
      return null;
    }

    const prevStatus = targetOrder.status;
    let nextBal = balance;
    let nextWithdrawn = totalWithdrawn;

    if (prevStatus === 'Returned') {
      if (nextBal < targetOrder.tokens) {
        return `Cannot update ${targetOrder.reference} because wallet only has ${nextBal.toLocaleString()} Tokens.`;
      }
      nextBal -= targetOrder.tokens;
    } else if (prevStatus === 'Completed') {
      nextWithdrawn = Math.max(0, nextWithdrawn - targetOrder.tokens);
    }

    if (nextStatus === 'Returned') {
      nextBal += targetOrder.tokens;
    } else if (nextStatus === 'Completed') {
      nextWithdrawn += targetOrder.tokens;
    }

    const updatedLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    setBalance(nextBal);
    setTotalWithdrawn(nextWithdrawn);
    setWithdrawalHistory((prev) =>
      prev.map((row) =>
        row.id === orderId ? { ...row, status: nextStatus, updatedAt: updatedLabel } : row
      )
    );
    return null;
  };

  const handleAdminUpdateProfile = async (
    _targetUid: string,
    name: string,
    email: string
  ): Promise<string | null> => {
    const safeName = sanitizeText(name, 80);
    const safeEmail = sanitizeText(email, 160);
    if (!safeName || safeEmail.length < 3) {
      return 'Valid name and email are required.';
    }
    setProfile((prev) => ({
      ...prev,
      name: safeName,
      email: safeEmail,
    }));
    return null;
  };

  const handleAdminAdjustWallet = async (
    _targetUid: string,
    deltaTokens: number
  ): Promise<string | null> => {
    const delta = Math.trunc(deltaTokens);
    setBalance((prev) => Math.max(0, prev + delta));
    if (delta > 0) {
      setTotalEarned((prev) => prev + delta);
    }
    return null;
  };

  const pendingTokens = withdrawalHistory
    .filter((o) => o.status === 'Pending')
    .reduce((sum, o) => sum + o.tokens, 0);

  const currentAdminUserRecord: UserWalletRecord = {
    uid: profile.id,
    name: profile.name,
    email: profile.email,
    balance,
    totalEarned,
    totalWithdrawn,
    adCursorRewarded: adCursor.rewarded,
    adCursorInterstitial: adCursor.interstitial,
  };

  return (
    <div className="min-h-[100dvh] w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-150 flex flex-col">
      {!loaderDone && <EntranceLoader onComplete={handleLoadingComplete} />}

      <TopNav
        balance={balance}
        isDark={isDark}
        onLogoClick={handleSelectDashboard}
        onOpenWallet={registerWalletTap}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <main className="flex-1 w-full">
        {activeView === 'dashboard' && (
          <MainDashboard
            balance={balance}
            totalEarned={totalEarned}
            adCursor={adCursor}
            lastFeedback={lastFeedback}
            onSelectAd={(format) => void handleSelectAd(format)}
            onOpenWallet={registerWalletTap}
          />
        )}

        {activeView === 'wallet' && (
          <WalletSection
            profile={profile}
            balance={balance}
            pendingTokens={pendingTokens}
            totalEarned={totalEarned}
            totalWithdrawn={totalWithdrawn}
            withdrawalHistory={withdrawalHistory}
            onWithdraw={handleWithdraw}
            onBackToDashboard={handleSelectDashboard}
            onSecretHeaderTap={registerWalletTap}
          />
        )}

        {activeView === 'admin' && isAdminUnlocked && (
          <AdminPanel
            users={[currentAdminUserRecord]}
            orders={withdrawalHistory}
            onOrderAction={handleAdminOrderAction}
            onUpdateProfile={handleAdminUpdateProfile}
            onAdjustWallet={handleAdminAdjustWallet}
            onExitAdmin={handleExitAdmin}
          />
        )}
      </main>

      <BottomNav
        activeView={activeView === 'admin' ? 'wallet' : activeView}
        balance={balance}
        onSelectDashboard={handleSelectDashboard}
        onSelectWallet={registerWalletTap}
      />

      <AdExperienceModal
        format={activeAdFormat}
        adIndex={activeAdFormat ? adCursor[activeAdFormat] : 0}
        onCloseEarly={handleCloseAdEarly}
        onDirectCredit={(format, tokens, label) => {
          handleDirectCredit(format, tokens, label);
        }}
        onDismissCompleted={handleDismissCompleted}
      />

      <AdminPasscodeModal
        isOpen={isPasscodeOpen}
        onClose={() => setIsPasscodeOpen(false)}
        onUnlock={handleUnlockAdmin}
      />

      {isLoadingNativeAd && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-gutter-md"
        >
          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low px-6 py-4 text-center">
            <p className="font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface">
              Loading ad...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
