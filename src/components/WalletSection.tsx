import { FormEvent, useState } from 'react';
import {
  MIN_WITHDRAWAL_TOKENS,
  TOKEN_TO_USD_RATE,
  UserProfile,
  WithdrawalMethod,
  WithdrawalRecord,
} from '../types/app';
import { TokenCoin } from './TokenCoin';

interface WalletSectionProps {
  profile: UserProfile;
  balance: number;
  pendingTokens: number;
  totalEarned: number;
  totalWithdrawn: number;
  withdrawalHistory: WithdrawalRecord[];
  onWithdraw: (
    method: WithdrawalMethod,
    destination: string,
    tokens: number
  ) => Promise<string | null> | string | null;
  onBackToDashboard: () => void;
  onSignOut?: () => void;
  onSecretHeaderTap?: () => void;
}

const METHOD_META: Record<
  WithdrawalMethod,
  { label: string; placeholder: string; fieldLabel: string; icon: string }
> = {
  paypal: {
    label: 'PayPal',
    fieldLabel: 'PayPal Email',
    placeholder: 'you@example.com',
    icon: 'account_balance_wallet',
  },
  upi: {
    label: 'UPI',
    fieldLabel: 'UPI ID',
    placeholder: 'name@upi',
    icon: 'qr_code_2',
  },
  bank: {
    label: 'Bank Transfer',
    fieldLabel: 'Account / IBAN',
    placeholder: 'ACCT-0049-8821',
    icon: 'account_balance',
  },
  giftcard: {
    label: 'Gift Card',
    fieldLabel: 'Delivery Email',
    placeholder: 'gifts@example.com',
    icon: 'redeem',
  },
};

export function WalletSection({
  profile,
  balance,
  pendingTokens,
  totalEarned,
  totalWithdrawn,
  withdrawalHistory,
  onWithdraw,
  onBackToDashboard,
  onSignOut,
  onSecretHeaderTap,
}: WalletSectionProps) {
  const [method, setMethod] = useState<WithdrawalMethod>('paypal');
  const [destination, setDestination] = useState('');
  const [amountInput, setAmountInput] = useState(String(MIN_WITHDRAWAL_TOKENS));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [insufficientModal, setInsufficientModal] = useState<{
    required: number;
  } | null>(null);

  const parsedAmount = Number(amountInput);
  const usdEstimate =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? (parsedAmount * TOKEN_TO_USD_RATE).toFixed(2)
      : '0.00';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setFormSuccess(null);

    const targetAmount =
      Number.isInteger(parsedAmount) && parsedAmount >= MIN_WITHDRAWAL_TOKENS
        ? parsedAmount
        : MIN_WITHDRAWAL_TOKENS;

    if (balance < MIN_WITHDRAWAL_TOKENS || balance < targetAmount) {
      setInsufficientModal({ required: targetAmount });
      return;
    }

    if (!Number.isInteger(parsedAmount) || parsedAmount < MIN_WITHDRAWAL_TOKENS) {
      setFormError(`Minimum withdrawal is ${MIN_WITHDRAWAL_TOKENS} Tokens.`);
      return;
    }

    const trimmedDest = destination.trim();
    if (trimmedDest.length < 2) {
      setFormError(`Please enter your ${METHOD_META[method].fieldLabel}.`);
      return;
    }

    setSubmitting(true);
    try {
      const err = await onWithdraw(method, trimmedDest, parsedAmount);
      if (err) {
        setFormError(err);
        return;
      }
      setFormSuccess(
        `Withdrawal request submitted: ${parsedAmount.toLocaleString()} Tokens moved from your wallet to Pending.`
      );
      setDestination('');
      setAmountInput(String(MIN_WITHDRAWAL_TOKENS));
    } finally {
      setSubmitting(false);
    }
  };

  const applyPreset = (val: number) => {
    setFormError(null);
    setFormSuccess(null);
    setAmountInput(String(val));
  };

  const pendingCount = withdrawalHistory.filter((w) => w.status === 'Pending').length;

  return (
    <div className="max-w-6xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-md md:py-gutter-lg pb-12 flex flex-col gap-gutter-lg">
      {/* Wallet & Profile Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col gap-1">
          <h1
            onClick={onSecretHeaderTap}
            className="font-headline text-[24px] sm:text-[28px] leading-[1.2] font-bold text-light-on-surface dark:text-dark-on-surface select-none"
          >
            Token Wallet
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {profile.name} · {profile.email} · ID: {profile.id}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary-container dark:hover:border-dark-primary font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Watch Ads</span>
          </button>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Metric Summary Row */}
      <section aria-label="Wallet summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-gutter-md">
        <div className="rounded border border-light-primary-container dark:border-dark-primary-container bg-light-surface-container-low dark:bg-dark-surface-container p-3.5 sm:p-gutter-md flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Available Balance
          </span>
          <div className="flex items-center gap-2">
            <TokenCoin size={28} />
            <span className="font-mono text-title-lg sm:text-headline-md font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {balance.toLocaleString()} Tokens
            </span>
          </div>
          <span className="font-mono text-xs text-light-primary dark:text-dark-primary tabular-nums">
            Est. ${(balance * TOKEN_TO_USD_RATE).toFixed(2)} USD
          </span>
        </div>

        <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-3.5 sm:p-gutter-md flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Pending Withdrawals
          </span>
          <span className="font-mono text-title-lg sm:text-headline-md font-bold text-warning dark:text-dark-primary tabular-nums">
            {pendingTokens.toLocaleString()} Tokens
          </span>
          <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {pendingCount} request{pendingCount === 1 ? '' : 's'} in review
          </span>
        </div>

        <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-3.5 sm:p-gutter-md flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Total Earned
          </span>
          <span className="font-mono text-title-lg sm:text-headline-md font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {totalEarned.toLocaleString()} Tokens
          </span>
          <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Lifetime ad earnings
          </span>
        </div>

        <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-3.5 sm:p-gutter-md flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Withdrawal Done
          </span>
          <span className="font-mono text-title-lg sm:text-headline-md font-bold text-success dark:text-emerald-400 tabular-nums">
            {totalWithdrawn.toLocaleString()} Tokens
          </span>
          <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            ${(totalWithdrawn * TOKEN_TO_USD_RATE).toFixed(2)} USD paid
          </span>
        </div>
      </section>

      {/* Withdrawal System + Withdrawal History Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start pb-gutter-md">
        {/* Withdrawal System (5 cols) */}
        <section
          aria-labelledby="withdraw-heading"
          className="lg:col-span-5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-1">
            <h2
              id="withdraw-heading"
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Request Withdrawal
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Min {MIN_WITHDRAWAL_TOKENS} Tokens · 1 Token = ${TOKEN_TO_USD_RATE.toFixed(2)} USD · Processed via Admin
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            {/* Payout Method Selector */}
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Payout Method
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(METHOD_META) as WithdrawalMethod[]).map((key) => {
                  const active = method === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setMethod(key);
                        setFormError(null);
                      }}
                      className={`min-h-[44px] inline-flex items-center gap-2 px-3 py-2 rounded border text-left font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary border-light-primary-container dark:border-dark-primary'
                          : 'bg-light-surface dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {METHOD_META[key].icon}
                      </span>
                      <span>{METHOD_META[key].label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Destination Field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="withdraw-destination"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                {METHOD_META[method].fieldLabel}
              </label>
              <input
                id="withdraw-destination"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={METHOD_META[method].placeholder}
                className="w-full min-h-[44px] px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />
            </div>

            {/* Token Amount */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="withdraw-amount"
                  className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
                >
                  Amount (Tokens)
                </label>
                <span className="font-mono text-xs text-light-primary dark:text-dark-primary tabular-nums">
                  ≈ ${usdEstimate} USD
                </span>
              </div>

              <input
                id="withdraw-amount"
                type="number"
                min={MIN_WITHDRAWAL_TOKENS}
                step={1}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder={String(MIN_WITHDRAWAL_TOKENS)}
                className="w-full min-h-[44px] px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-mono text-title-md tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />

              {/* Quick Presets */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {[500, 1000, 2500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="min-h-[36px] px-3 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-variant dark:bg-dark-surface font-mono text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary-container cursor-pointer tabular-nums"
                  >
                    {preset.toLocaleString()}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => applyPreset(Math.max(balance, MIN_WITHDRAWAL_TOKENS))}
                  className="min-h-[36px] px-3 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-variant dark:bg-dark-surface font-label text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary-container cursor-pointer"
                >
                  Max ({balance.toLocaleString()})
                </button>
              </div>
            </div>

            {formError && (
              <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">
                {formError}
              </p>
            )}

            {formSuccess && (
              <p role="status" className="font-body text-body-md text-warning dark:text-dark-primary">
                {formSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded font-label text-label-lg transition-colors duration-100 whitespace-nowrap bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary hover:bg-light-surface-container-highest dark:hover:bg-dark-secondary cursor-pointer disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                payments
              </span>
              <span>{submitting ? 'Submitting...' : 'Withdraw Tokens'}</span>
            </button>
          </form>
        </section>

        {/* Withdrawal History (7 cols) */}
        <section
          aria-labelledby="history-heading"
          className="lg:col-span-7 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-4">
            <h2
              id="history-heading"
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Withdrawal History
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {withdrawalHistory.length} total
            </span>
          </div>

          {withdrawalHistory.length === 0 ? (
            <div className="py-10 px-gutter-md text-center border-t border-light-outline-variant dark:border-dark-outline-variant">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No withdrawal orders yet. When you submit a request, tokens move to Pending until approved or returned by Admin.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border-t border-light-outline-variant dark:border-dark-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-xs font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th className="py-3 pr-4 font-semibold">Reference</th>
                    <th className="py-3 pr-4 font-semibold">Method &amp; Account</th>
                    <th className="py-3 pr-4 font-semibold text-right">Amount</th>
                    <th className="py-3 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {withdrawalHistory.map((row) => (
                    <tr key={row.id} className="text-body-md">
                      <td className="py-3 pr-4 align-top">
                        <div className="font-mono text-xs font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {row.reference}
                        </div>
                        <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {row.timestamp}
                        </div>
                      </td>
                      <td className="py-3 pr-4 align-top">
                        <div className="font-medium text-light-on-surface dark:text-dark-on-surface">
                          {METHOD_META[row.method].label}
                        </div>
                        <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate max-w-[160px]">
                          {row.destination}
                        </div>
                      </td>
                      <td className="py-3 pr-4 align-top text-right whitespace-nowrap">
                        <div className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {row.status === 'Returned' ? '+' : '-'}
                          {row.tokens.toLocaleString()} Tokens
                        </div>
                        <div className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          ${row.usdValue} USD
                        </div>
                      </td>
                      <td className="py-3 align-top text-right whitespace-nowrap">
                        {row.status === 'Pending' && (
                          <span className="inline-flex items-center gap-1 font-label text-xs text-warning dark:text-dark-primary">
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              schedule
                            </span>
                            <span>Pending</span>
                          </span>
                        )}
                        {row.status === 'Completed' && (
                          <span className="inline-flex items-center gap-1 font-label text-xs text-success dark:text-emerald-400">
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              check_circle
                            </span>
                            <span>Withdrawal Done</span>
                          </span>
                        )}
                        {row.status === 'Returned' && (
                          <span className="inline-flex items-center gap-1 font-label text-xs text-light-error dark:text-dark-error">
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              undo
                            </span>
                            <span>Payment Returned</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Insufficient Balance Popup Modal */}
      {insufficientModal && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="insufficient-title"
          aria-describedby="insufficient-desc"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-gutter-md"
        >
          <div className="w-full max-w-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-error dark:text-dark-error flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    account_balance_wallet
                  </span>
                </span>
                <h3
                  id="insufficient-title"
                  className="font-headline text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface"
                >
                  Insufficient Balance
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setInsufficientModal(null)}
                aria-label="Close popup"
                className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <p
              id="insufficient-desc"
              className="font-body text-body-md leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              You do not have enough tokens in your wallet to withdraw{' '}
              <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {insufficientModal.required.toLocaleString()} Tokens
              </span>
              . Watch ads to earn more tokens directly into your wallet.
            </p>

            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-variant/70 dark:bg-dark-surface p-3 flex flex-col gap-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Current Balance
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums">
                  <TokenCoin size={16} />
                  <span>{balance.toLocaleString()} Tokens</span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tokens Needed
                </span>
                <span className="font-mono font-semibold text-light-error dark:text-dark-error tabular-nums">
                  {Math.max(0, insufficientModal.required - balance).toLocaleString()} more
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setInsufficientModal(null);
                  onBackToDashboard();
                }}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary hover:bg-light-surface-container-highest dark:hover:bg-dark-secondary font-label text-label-md cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  play_circle
                </span>
                <span>Watch Ads</span>
              </button>
              <button
                type="button"
                onClick={() => setInsufficientModal(null)}
                className="min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary-container cursor-pointer whitespace-nowrap"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
