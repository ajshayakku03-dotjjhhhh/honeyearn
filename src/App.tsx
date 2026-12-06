import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AdExperienceModal } from './components/AdExperienceModal';
import { AdminPanel } from './components/AdminPanel';
import { AdminPasscodeModal } from './components/AdminPasscodeModal';
import { AuthGate } from './components/AuthGate';
import { BottomNav } from './components/BottomNav';
import { EntranceLoader } from './components/EntranceLoader';
import { MainDashboard } from './components/MainDashboard';
import { TopNav } from './components/TopNav';
import { WalletSection } from './components/WalletSection';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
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
const ADMIN_SECRET_TAPS = 11;
const ADMIN_PASSCODE = 'nitya';
const BOOTSTRAP_ADMIN_EMAIL = 'ajshayakku03@gmail.com';

function formatTimestamp(ts: unknown): { label: string; ms: number } {
  if (ts instanceof Timestamp) {
    const d = ts.toDate();
    return {
      label: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ms: d.getTime(),
    };
  }
  return {
    label: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ms: Date.now(),
  };
}

function sanitizeText(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export default function App() {
  const [loaderDone, setLoaderDone] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState(false);
  const [authBootstrapError, setAuthBootstrapError] = useState<string | null>(null);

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

  // Live user wallet & withdrawal state from Firestore
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [balance, setBalance] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);
  const [adCursor, setAdCursor] = useState<Record<AdFormat, number>>({
    rewarded: 0,
    interstitial: 0,
  });
  const [withdrawalHistory, setWithdrawalHistory] = useState<WithdrawalRecord[]>([]);

  // Live multi-user admin datasets (only subscribed when admin is unlocked & authorized)
  const [adminUsers, setAdminUsers] = useState<UserWalletRecord[]>([]);
  const [adminOrders, setAdminOrders] = useState<WithdrawalRecord[]>([]);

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
    void initializeNativeAdMob();
    return () => {
      if (walletTapResetTimerRef.current !== null) {
        window.clearTimeout(walletTapResetTimerRef.current);
      }
    };
  }, []);

  const syncVerifiedUser = useCallback(async (user: User) => {
    const emailLower = (user.email ?? '').toLowerCase();
    let adminAllowed =
      emailLower === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified;

    if (!adminAllowed) {
      try {
        const adminDoc = await getDoc(doc(db, 'admins', user.uid));
        adminAllowed = adminDoc.exists();
      } catch {
        adminAllowed = false;
      }
    }
    setIsAdminAuthorized(adminAllowed);

    const userPath = `users/${user.uid}`;
    try {
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const safeName = sanitizeText(
          user.displayName || user.email?.split('@')[0] || 'Honey User',
          80
        );
        const safeEmail = sanitizeText(
          user.email || `${user.uid}@honeyearn.app`,
          160
        );
        await setDoc(userRef, {
          uid: user.uid,
          name: safeName,
          email: safeEmail,
          balance: 0,
          totalEarned: 0,
          totalWithdrawn: 0,
          adCursorRewarded: 0,
          adCursorInterstitial: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    }

    setIsEmailVerified(true);
  }, []);

  // Auth state listener & initial wallet document provisioning (with failsafe so UI never hangs)
  useEffect(() => {
    const authFailsafe = window.setTimeout(() => {
      setAuthReady(true);
    }, 2000);

    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthBootstrapError(null);
      setFirebaseUser(user);
      if (!user) {
        setIsEmailVerified(false);
        setIsAdminAuthorized(false);
        setProfile(DEFAULT_USER_PROFILE);
        setBalance(0);
        setTotalEarned(0);
        setTotalWithdrawn(0);
        setAdCursor({ rewarded: 0, interstitial: 0 });
        setWithdrawalHistory([]);
        setAdminUsers([]);
        setAdminOrders([]);
        setIsAdminUnlocked(false);
        setActiveView('dashboard');
        window.clearTimeout(authFailsafe);
        setAuthReady(true);
        return;
      }

      if (!user.emailVerified) {
        setIsEmailVerified(false);
        setIsAdminAuthorized(false);
        window.clearTimeout(authFailsafe);
        setAuthReady(true);
        return;
      }

      try {
        await syncVerifiedUser(user);
      } catch (err) {
        setIsEmailVerified(false);
        setAuthBootstrapError(
          err instanceof Error
            ? err.message
            : 'Unable to connect to your account right now.'
        );
      } finally {
        window.clearTimeout(authFailsafe);
        setAuthReady(true);
      }
    });

    return () => {
      window.clearTimeout(authFailsafe);
      unsub();
    };
  }, [syncVerifiedUser]);

  // Live subscription to the authenticated user's own wallet & withdrawals
  const uid = firebaseUser?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !isEmailVerified) return;

    const userDocPath = `users/${uid}`;
    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        setProfile({
          id: String(d.uid ?? uid),
          name: String(d.name ?? 'Honey User'),
          email: String(d.email ?? ''),
        });
        setBalance(typeof d.balance === 'number' ? d.balance : 0);
        setTotalEarned(typeof d.totalEarned === 'number' ? d.totalEarned : 0);
        setTotalWithdrawn(
          typeof d.totalWithdrawn === 'number' ? d.totalWithdrawn : 0
        );
        setAdCursor({
          rewarded:
            typeof d.adCursorRewarded === 'number' ? d.adCursorRewarded : 0,
          interstitial:
            typeof d.adCursorInterstitial === 'number'
              ? d.adCursorInterstitial
              : 0,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, userDocPath);
      }
    );

    const withdrawalsPath = 'withdrawals';
    const userWithdrawalsQuery = query(
      collection(db, withdrawalsPath),
      where('userId', '==', uid),
      limit(50)
    );
    const unsubWithdrawals = onSnapshot(
      userWithdrawalsQuery,
      (snapshot) => {
        const items: WithdrawalRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const created = formatTimestamp(d.createdAt);
          const updated = d.updatedAt ? formatTimestamp(d.updatedAt).label : undefined;
          return {
            id: docSnap.id,
            userId: String(d.userId ?? uid),
            reference: String(d.reference ?? docSnap.id),
            userName: String(d.userName ?? ''),
            userEmail: String(d.userEmail ?? ''),
            method: (d.method as WithdrawalMethod) ?? 'paypal',
            destination: String(d.destination ?? ''),
            tokens: typeof d.tokens === 'number' ? d.tokens : 0,
            usdValue: String(d.usdValue ?? '0.00'),
            status: (d.status as WithdrawalStatus) ?? 'Pending',
            timestamp: created.label,
            updatedAt: updated,
            createdAtMs: created.ms,
          };
        });
        items.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
        setWithdrawalHistory(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, withdrawalsPath);
      }
    );

    return () => {
      unsubUser();
      unsubWithdrawals();
    };
  }, [authReady, uid, isEmailVerified]);

  // Live subscription to ALL users & ALL withdrawals when Admin Panel is unlocked
  useEffect(() => {
    if (
      !authReady ||
      !uid ||
      !isEmailVerified ||
      activeView !== 'admin' ||
      !isAdminUnlocked ||
      !isAdminAuthorized
    ) {
      return;
    }

    const usersQuery = query(collection(db, 'users'), limit(100));
    const unsubUsers = onSnapshot(
      usersQuery,
      (snapshot) => {
        const list: UserWalletRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: String(d.uid ?? docSnap.id),
            name: String(d.name ?? 'Honey User'),
            email: String(d.email ?? ''),
            balance: typeof d.balance === 'number' ? d.balance : 0,
            totalEarned: typeof d.totalEarned === 'number' ? d.totalEarned : 0,
            totalWithdrawn:
              typeof d.totalWithdrawn === 'number' ? d.totalWithdrawn : 0,
            adCursorRewarded:
              typeof d.adCursorRewarded === 'number' ? d.adCursorRewarded : 0,
            adCursorInterstitial:
              typeof d.adCursorInterstitial === 'number'
                ? d.adCursorInterstitial
                : 0,
          };
        });
        setAdminUsers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    );

    const allWithdrawalsQuery = query(collection(db, 'withdrawals'), limit(100));
    const unsubOrders = onSnapshot(
      allWithdrawalsQuery,
      (snapshot) => {
        const list: WithdrawalRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const created = formatTimestamp(d.createdAt);
          const updated = d.updatedAt ? formatTimestamp(d.updatedAt).label : undefined;
          return {
            id: docSnap.id,
            userId: String(d.userId ?? ''),
            reference: String(d.reference ?? docSnap.id),
            userName: String(d.userName ?? ''),
            userEmail: String(d.userEmail ?? ''),
            method: (d.method as WithdrawalMethod) ?? 'paypal',
            destination: String(d.destination ?? ''),
            tokens: typeof d.tokens === 'number' ? d.tokens : 0,
            usdValue: String(d.usdValue ?? '0.00'),
            status: (d.status as WithdrawalStatus) ?? 'Pending',
            timestamp: created.label,
            updatedAt: updated,
            createdAtMs: created.ms,
          };
        });
        list.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
        setAdminOrders(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'withdrawals');
      }
    );

    return () => {
      unsubUsers();
      unsubOrders();
    };
  }, [authReady, uid, isEmailVerified, activeView, isAdminUnlocked, isAdminAuthorized]);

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
    async (format: AdFormat, tokens: number, detailLabel: string) => {
      if (!uid) return;
      const validTokens = format === 'rewarded' ? 5 : 2;
      const safeLabel = sanitizeText(detailLabel || `${format} Ad`, 120);
      const userPath = `users/${uid}`;
      const eventId = `earn_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

      try {
        const batch = writeBatch(db);
        const userRef = doc(db, 'users', uid);
        batch.update(userRef, {
          balance: increment(validTokens),
          totalEarned: increment(validTokens),
          ...(format === 'rewarded'
            ? { adCursorRewarded: increment(1) }
            : { adCursorInterstitial: increment(1) }),
          updatedAt: serverTimestamp(),
        });

        const eventRef = doc(db, 'users', uid, 'earnEvents', eventId);
        batch.set(eventRef, {
          userId: uid,
          adFormat: format,
          label: safeLabel,
          tokens: validTokens,
          createdAt: serverTimestamp(),
        });

        await batch.commit();

        setLastFeedback({
          type: 'success',
          message: `+${validTokens} Tokens added directly to your Wallet (${safeLabel}).`,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, userPath);
      }
    },
    [uid]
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
            await handleDirectCredit('rewarded', 5, 'Rewarded Video Ad');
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
            await handleDirectCredit('interstitial', 2, 'Interstitial Ad');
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
    if (!uid) return 'Please sign in first.';
    const cleanTokens = Math.floor(tokens);
    if (cleanTokens < MIN_WITHDRAWAL_TOKENS) {
      return `Minimum withdrawal is ${MIN_WITHDRAWAL_TOKENS} Tokens.`;
    }
    const cleanDest = sanitizeText(destination, 160);
    if (cleanDest.length < 2) {
      return 'Please enter a valid payout destination.';
    }

    const refNumber = `WD-${Math.floor(100000 + Math.random() * 900000)}`;
    const withdrawalId = `wd_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const userRef = doc(db, 'users', uid);
    const withdrawalRef = doc(db, 'withdrawals', withdrawalId);

    try {
      await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists()) {
          throw new Error('Wallet account not found.');
        }
        const currentBal = Number(userSnap.data().balance ?? 0);
        if (currentBal < cleanTokens) {
          throw new Error('Insufficient balance for this withdrawal.');
        }

        tx.update(userRef, {
          balance: currentBal - cleanTokens,
          updatedAt: serverTimestamp(),
        });

        tx.set(withdrawalRef, {
          userId: uid,
          reference: refNumber,
          userName: sanitizeText(profile.name || 'Honey User', 80),
          userEmail: sanitizeText(profile.email || '', 160),
          method,
          destination: cleanDest,
          tokens: cleanTokens,
          usdValue: (cleanTokens * TOKEN_TO_USD_RATE).toFixed(2),
          status: 'Pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      return null;
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message.includes('Insufficient balance') ||
          err.message.includes('Wallet account not found'))
      ) {
        return err.message;
      }
      handleFirestoreError(err, OperationType.WRITE, `withdrawals/${withdrawalId}`);
    }
  };

  const handleAdminOrderAction = async (
    orderId: string,
    nextStatus: WithdrawalStatus
  ): Promise<string | null> => {
    const orderRef = doc(db, 'withdrawals', orderId);
    try {
      let validationMessage: string | null = null;
      await runTransaction(db, async (tx) => {
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists()) {
          validationMessage = 'Withdrawal order not found.';
          return;
        }
        const orderData = orderSnap.data();
        const prevStatus = orderData.status as WithdrawalStatus;
        if (prevStatus === nextStatus) return;

        const targetUid = String(orderData.userId ?? '');
        const orderTokens = Number(orderData.tokens ?? 0);
        const targetUserRef = doc(db, 'users', targetUid);
        const userSnap = await tx.get(targetUserRef);
        if (!userSnap.exists()) {
          validationMessage = 'Target user wallet not found.';
          return;
        }

        const userData = userSnap.data();
        let nextBalance = Number(userData.balance ?? 0);
        let nextWithdrawn = Number(userData.totalWithdrawn ?? 0);

        if (prevStatus === 'Returned') {
          if (nextBalance < orderTokens) {
            validationMessage = `Cannot update ${String(orderData.reference)} because user wallet only has ${nextBalance.toLocaleString()} Tokens.`;
            return;
          }
          nextBalance -= orderTokens;
        } else if (prevStatus === 'Completed') {
          nextWithdrawn = Math.max(0, nextWithdrawn - orderTokens);
        }

        if (nextStatus === 'Returned') {
          nextBalance += orderTokens;
        } else if (nextStatus === 'Completed') {
          nextWithdrawn += orderTokens;
        }

        tx.update(targetUserRef, {
          balance: nextBalance,
          totalWithdrawn: nextWithdrawn,
          updatedAt: serverTimestamp(),
        });

        tx.update(orderRef, {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      });

      return validationMessage;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `withdrawals/${orderId}`);
    }
  };

  const handleAdminUpdateProfile = async (
    targetUid: string,
    name: string,
    email: string
  ): Promise<string | null> => {
    const safeName = sanitizeText(name, 80);
    const safeEmail = sanitizeText(email, 160);
    if (!safeName || safeEmail.length < 3) {
      return 'Valid name and email are required.';
    }
    const targetPath = `users/${targetUid}`;
    try {
      await updateDoc(doc(db, 'users', targetUid), {
        name: safeName,
        email: safeEmail,
        updatedAt: serverTimestamp(),
      });
      return null;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, targetPath);
    }
  };

  const handleAdminAdjustWallet = async (
    targetUid: string,
    deltaTokens: number
  ): Promise<string | null> => {
    const targetPath = `users/${targetUid}`;
    const targetRef = doc(db, 'users', targetUid);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(targetRef);
        if (!snap.exists()) {
          throw new Error('User wallet not found.');
        }
        const curBal = Number(snap.data().balance ?? 0);
        const curEarned = Number(snap.data().totalEarned ?? 0);
        const nextBal = Math.max(0, curBal + Math.trunc(deltaTokens));
        const nextEarned =
          deltaTokens > 0 ? curEarned + Math.trunc(deltaTokens) : curEarned;

        tx.update(targetRef, {
          balance: nextBal,
          totalEarned: nextEarned,
          updatedAt: serverTimestamp(),
        });
      });
      return null;
    } catch (err) {
      if (err instanceof Error && err.message.includes('User wallet not found')) {
        return err.message;
      }
      handleFirestoreError(err, OperationType.UPDATE, targetPath);
    }
  };

  const handleSignOut = async () => {
    resetSecretTapCounter();
    setIsAdminUnlocked(false);
    setActiveView('dashboard');
    await signOut(auth);
  };

  const handleVerificationConfirmed = useCallback(async () => {
    const current = auth.currentUser;
    if (current && current.emailVerified) {
      setFirebaseUser(current);
      await syncVerifiedUser(current);
    }
  }, [syncVerifiedUser]);

  const handleSwitchAccount = async () => {
    await handleSignOut();
  };

  const pendingTokens = withdrawalHistory
    .filter((o) => o.status === 'Pending')
    .reduce((sum, o) => sum + o.tokens, 0);

  const showEntrance = !loaderDone || !authReady;

  if (!showEntrance && (!firebaseUser || !isEmailVerified)) {
    return (
      <AuthGate
        unverifiedUser={firebaseUser}
        externalError={authBootstrapError}
        onVerificationConfirmed={handleVerificationConfirmed}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-150 flex flex-col">
      {showEntrance && <EntranceLoader onComplete={handleLoadingComplete} />}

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
            onSignOut={() => void handleSignOut()}
            onSecretHeaderTap={registerWalletTap}
          />
        )}

        {activeView === 'admin' && isAdminUnlocked && (
          <AdminPanel
            isAdminAuthorized={isAdminAuthorized}
            signedInEmail={firebaseUser?.email ?? null}
            users={adminUsers}
            orders={adminOrders}
            onOrderAction={handleAdminOrderAction}
            onUpdateProfile={handleAdminUpdateProfile}
            onAdjustWallet={handleAdminAdjustWallet}
            onSwitchAccount={handleSwitchAccount}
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
          void handleDirectCredit(format, tokens, label);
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
