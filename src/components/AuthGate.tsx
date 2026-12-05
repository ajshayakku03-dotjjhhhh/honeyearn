import { FormEvent, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { isNativeAndroidApp } from '../services/admob';
import {
  APP_LOGO_SRC,
  APP_NAME,
  MIN_WITHDRAWAL_TOKENS,
  TOKEN_TO_USD_RATE,
} from '../types/app';
import { TokenCoin } from './TokenCoin';

interface AuthGateProps {
  unverifiedUser?: User | null;
  onVerificationConfirmed?: () => Promise<void>;
}

type AuthMode = 'signin' | 'signup';

function mapAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('popup-closed-by-user')) {
    return 'Google sign-in was canceled. Please try again.';
  }
  if (raw.includes('disallowed_useragent') || raw.includes('auth/operation-not-supported-in-this-environment')) {
    return 'Google popup login is blocked inside the Android app WebView. Please use Email & Password above.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In instead.';
  }
  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return 'Incorrect email or password. Please check and try again.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return raw;
}

export function AuthGate({
  unverifiedUser = null,
  onVerificationConfirmed,
}: AuthGateProps) {
  const nativeAndroid = isNativeAndroidApp();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const cleanName = name.trim() || cleanEmail.split('@')[0] || 'Honey User';
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName.slice(0, 80) });
        await sendEmailVerification(cred.user);
        setInfo('Account created! Check your inbox for the verification link.');
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setError(null);
    setInfo(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Enter your email address above first to receive a password reset link.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfo(`Password reset link sent to ${cleanEmail}.`);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedUser) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await sendEmailVerification(unverifiedUser);
      setInfo(`Verification email resent to ${unverifiedUser.email ?? 'your inbox'}.`);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    if (!unverifiedUser) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await unverifiedUser.reload();
      const refreshed = auth.currentUser;
      if (refreshed?.emailVerified) {
        await refreshed.getIdToken(true);
        if (onVerificationConfirmed) {
          await onVerificationConfirmed();
        }
      } else {
        setError('Email is not verified yet. Open the link we sent to your inbox, then tap again.');
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOutUnverified = async () => {
    setError(null);
    setInfo(null);
    await signOut(auth);
  };

  if (unverifiedUser) {
    return (
      <div className="min-h-[100dvh] w-full flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface px-4 py-8">
        <div className="w-full max-w-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6 sm:p-8 flex flex-col items-center text-center gap-5">
          <div className="w-16 h-16 rounded-full overflow-hidden shadow-sm shrink-0">
            <img
              src={APP_LOGO_SRC}
              alt={`${APP_NAME} logo`}
              className="w-full h-full object-cover scale-[1.19]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-[24px] leading-[30px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Verify Your Email
            </h1>
            <p className="font-body text-body-md leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              We sent a verification link to{' '}
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {unverifiedUser.email}
              </span>
              . Click the link in your inbox (check Spam if needed), then continue.
            </p>
          </div>

          {info && (
            <p role="status" className="font-body text-sm text-success dark:text-emerald-400">
              {info}
            </p>
          )}
          {error && (
            <p role="alert" className="font-body text-sm text-light-error dark:text-dark-error">
              {error}
            </p>
          )}

          <div className="w-full flex flex-col gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCheckVerified()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                verified
              </span>
              <span>{busy ? 'Checking...' : "I've Verified — Continue"}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleResendVerification()}
              className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer disabled:opacity-60"
            >
              Resend Verification Email
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignOutUnverified()}
              className="w-full min-h-[40px] px-4 py-1.5 font-label text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline cursor-pointer"
            >
              Use Another Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface px-4 py-8">
      <div className="w-full max-w-md rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6 sm:p-8 flex flex-col items-center text-center gap-5">
        <div className="w-20 h-20 rounded-full overflow-hidden shadow-sm shrink-0">
          <img
            src={APP_LOGO_SRC}
            alt={`${APP_NAME} logo`}
            className="w-full h-full object-cover scale-[1.19]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <h1 className="font-headline text-[28px] leading-[34px] font-bold text-light-on-surface dark:text-dark-on-surface">
            {APP_NAME}
          </h1>
          <p className="font-body text-body-md leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Sign in to save your earned tokens in the cloud and submit withdrawal requests.
          </p>
        </div>

        <div className="w-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3.5 flex items-center justify-between gap-3 text-left">
          <div className="flex items-center gap-2.5">
            <TokenCoin size={24} />
            <div className="flex flex-col">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                1 Token = ${TOKEN_TO_USD_RATE.toFixed(2)} USD
              </span>
              <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Minimum withdrawal: {MIN_WITHDRAWAL_TOKENS} Tokens
              </span>
            </div>
          </div>
        </div>

        {/* Sign In / Create Account Switcher */}
        <div
          role="group"
          aria-label="Account mode"
          className="w-full grid grid-cols-2 gap-1 p-1 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant"
        >
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
              setInfo(null);
            }}
            className={`min-h-[40px] rounded-md font-label text-label-md cursor-pointer transition-colors ${
              mode === 'signin'
                ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
              setInfo(null);
            }}
            className={`min-h-[40px] rounded-md font-label text-label-md cursor-pointer transition-colors ${
              mode === 'signup'
                ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Email & Password Form (Works in Android APK & Web) */}
        <form
          onSubmit={(e) => void handleEmailSubmit(e)}
          className="w-full flex flex-col gap-3 text-left"
        >
          {mode === 'signup' && (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="auth-name"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="auth-email"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="auth-password"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Password
              </label>
              {mode === 'signin' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePasswordReset()}
                  className="font-label text-xs text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
          </div>

          {info && (
            <p role="status" className="font-body text-sm text-success dark:text-emerald-400">
              {info}
            </p>
          )}
          {error && (
            <p role="alert" className="font-body text-sm text-light-error dark:text-dark-error">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary hover:bg-light-surface-container-highest dark:hover:bg-dark-secondary font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {mode === 'signup' ? 'person_add' : 'login'}
            </span>
            <span>
              {busy
                ? 'Please wait...'
                : mode === 'signup'
                ? 'Create Account'
                : 'Sign In with Email'}
            </span>
          </button>
        </form>

        {!nativeAndroid && (
          <>
            <div className="w-full flex items-center gap-3">
              <span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
              <span className="font-label text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                OR
              </span>
              <span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-container font-label text-label-md transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                account_circle
              </span>
              <span>Continue with Google</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
