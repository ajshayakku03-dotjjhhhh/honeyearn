import { FormEvent, useEffect, useRef, useState } from 'react';

interface AdminPasscodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: (password: string) => boolean;
}

export function AdminPasscodeModal({
  isOpen,
  onClose,
  onUnlock,
}: AdminPasscodeModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPassword('');
      setShowPassword(false);
      setError(null);
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const ok = onUnlock(password);
    if (!ok) {
      setError('Incorrect password. Access denied.');
      setPassword('');
      inputRef.current?.focus();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-gutter-md"
    >
      <div className="w-full max-w-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                lock
              </span>
            </span>
            <div className="flex flex-col">
              <h2
                id="admin-auth-title"
                className="font-headline text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface"
              >
                Admin Access
              </h2>
              <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Enter password to open panel
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-password-input"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <input
                ref={inputRef}
                id="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoComplete="off"
                className="w-full min-h-[44px] pl-3 pr-11 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary hover:bg-light-surface-container-highest dark:hover:bg-dark-secondary font-label text-label-md cursor-pointer whitespace-nowrap"
            >
              <span>Unlock Panel</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary-container cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
