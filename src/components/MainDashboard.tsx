import {
  AD_FORMATS,
  AdFormat,
  INTERSTITIAL_TEST_ADS,
  REWARDED_TEST_ADS,
} from '../types/app';
import { TokenCoin } from './TokenCoin';

interface MainDashboardProps {
  balance: number;
  totalEarned: number;
  adCursor: Record<AdFormat, number>;
  lastFeedback: { type: 'success' | 'info'; message: string } | null;
  onSelectAd: (format: AdFormat) => void;
  onOpenWallet: () => void;
}

export function MainDashboard({
  balance,
  totalEarned,
  adCursor,
  lastFeedback,
  onSelectAd,
  onOpenWallet,
}: MainDashboardProps) {
  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-page-margin py-6 sm:py-10 pb-12 flex flex-col gap-7 sm:gap-10">
      {/* Upper Area: Slogan & Wallet Summary */}
      <div className="flex flex-col gap-5">
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 sm:pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-2 max-w-xl">
            <h1 className="font-headline text-[24px] sm:text-[36px] leading-[1.2] tracking-[-0.4px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              Watch Ads &amp; Earn Tokens
            </h1>
            <p className="font-body text-body-md sm:text-body-lg leading-[1.55] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Earned tokens go directly into your Wallet. Choose an ad format below to start earning.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-3 shrink-0">
            <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-0.5">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Wallet Balance
              </span>
              <div className="flex items-center gap-2">
                <TokenCoin size={26} />
                <span className="font-mono text-title-md sm:text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {balance.toLocaleString()} Tokens
                </span>
              </div>
            </div>

            <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low flex flex-col gap-0.5">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Total Earned
              </span>
              <span className="font-mono text-title-md sm:text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {totalEarned.toLocaleString()} Tokens
              </span>
            </div>
          </div>
        </section>

        {/* Feedback Banner */}
        {lastFeedback && (
          <div
            role="status"
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded border ${
              lastFeedback.type === 'success'
                ? 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-primary-container dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                : 'bg-light-surface-variant dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 ${
                  lastFeedback.type === 'success'
                    ? 'text-success dark:text-emerald-400'
                    : 'text-light-primary dark:text-dark-primary'
                }`}
                aria-hidden="true"
              >
                {lastFeedback.type === 'success' ? 'check_circle' : 'info'}
              </span>
              <span className="font-body text-body-md font-medium truncate">
                {lastFeedback.message}
              </span>
            </div>

            {lastFeedback.type === 'success' && (
              <button
                type="button"
                onClick={onOpenWallet}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer self-start sm:self-auto shrink-0 whitespace-nowrap"
              >
                Open Wallet
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Side: Watch Ads Options (Both Rewarded and Interstitial always clearly visible) */}
      <section
        aria-labelledby="ad-options-heading"
        className="shrink-0 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id="ad-options-heading"
            className="font-headline text-title-md sm:text-title-lg tracking-[-0.1px] text-light-on-surface dark:text-dark-on-surface"
          >
            Watch Ads
          </h2>
          <span className="font-body text-xs sm:text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Auto-refreshes after each watch
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-5">
          {AD_FORMATS.map((ad) => {
            const isPrimary = ad.format === 'rewarded';
            const nextAdName =
              ad.format === 'rewarded'
                ? REWARDED_TEST_ADS[adCursor.rewarded % REWARDED_TEST_ADS.length].name
                : INTERSTITIAL_TEST_ADS[
                    adCursor.interstitial % INTERSTITIAL_TEST_ADS.length
                  ].name;

            return (
              <article
                key={ad.format}
                className={`rounded-lg border p-3.5 sm:p-5 flex flex-row md:flex-col items-center md:items-stretch justify-between gap-3 sm:gap-5 ${
                  isPrimary
                    ? 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-primary-container dark:border-dark-primary-container'
                    : 'bg-light-surface dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex items-center md:flex-col md:items-stretch gap-3 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center justify-center w-10 h-10 rounded shrink-0 ${
                        isPrimary
                          ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary'
                          : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                        {ad.icon}
                      </span>
                    </span>

                    <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-title-md font-bold text-light-primary dark:text-dark-primary tabular-nums whitespace-nowrap">
                      <TokenCoin size={20} />
                      <span>+{ad.rewardTokens} Tokens</span>
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5 sm:gap-1.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-headline text-title-md sm:text-title-lg tracking-[-0.1px] text-light-on-surface dark:text-dark-on-surface truncate">
                        {ad.title}
                      </h3>
                      <span className="md:hidden inline-flex items-center gap-1 font-mono text-xs font-bold text-light-primary dark:text-dark-primary tabular-nums whitespace-nowrap">
                        <TokenCoin size={16} />
                        <span>+{ad.rewardTokens}</span>
                      </span>
                    </div>
                    <p className="font-body text-xs sm:text-body-md leading-[1.45] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate sm:whitespace-normal">
                      {nextAdName} · {ad.durationHint}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectAd(ad.format)}
                  className={`min-h-[44px] sm:min-h-[46px] px-3.5 sm:px-4 py-2 sm:py-2.5 rounded font-label text-label-md sm:text-label-lg transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0 md:w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 ${
                    isPrimary
                      ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary hover:bg-light-surface-container-highest dark:hover:bg-dark-secondary border border-light-primary-container dark:border-dark-primary'
                      : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-primary-container dark:hover:bg-dark-primary hover:border-light-primary-container dark:hover:text-dark-on-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px] sm:text-[20px]" aria-hidden="true">
                    {ad.icon}
                  </span>
                  <span>Watch Ad</span>
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Token Value & Payout Guide (provides natural below-the-fold scroll depth & clarity) */}
      <section
        aria-labelledby="how-it-works-heading"
        className="pt-6 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-5"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="how-it-works-heading"
            className="font-headline text-title-md sm:text-title-lg tracking-[-0.1px] text-light-on-surface dark:text-dark-on-surface"
          >
            How Honey Earn Works
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Simple rewards with transparent token value and direct wallet payouts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-2">
            <span className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
              01. Watch Full Ads
            </span>
            <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Fresh Rotating Ads
            </h3>
            <p className="font-body text-body-md leading-[1.6] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Pick Rewarded (+5 Tokens) or Interstitial (+2 Tokens). Every finished ad automatically rotates to a new ad next.
            </p>
          </div>

          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-2">
            <span className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
              02. Instant Wallet Credit
            </span>
            <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              1 Token = $0.10 USD
            </h3>
            <p className="font-body text-body-md leading-[1.6] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Completed ads credit tokens directly into your Wallet immediately when the timer finishes.
            </p>
          </div>

          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-2">
            <span className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
              03. Request Withdrawal
            </span>
            <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Minimum 500 Tokens
            </h3>
            <p className="font-body text-body-md leading-[1.6] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Once you reach 500 Tokens ($50.00 USD), request a withdrawal via PayPal, UPI, Bank Transfer, or Gift Card.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
