import { useEffect, useRef, useState } from 'react';
import {
  AdFormat,
  INTERSTITIAL_TEST_ADS,
  InterstitialTestAd,
  REWARDED_TEST_ADS,
  RewardedTestAd,
} from '../types/app';
import { TokenCoin } from './TokenCoin';

interface AdExperienceModalProps {
  format: AdFormat | null;
  adIndex: number;
  onCloseEarly: () => void;
  onDirectCredit: (format: AdFormat, tokens: number, detailLabel: string) => void;
  onDismissCompleted: () => void;
}

export function AdExperienceModal({
  format,
  adIndex,
  onCloseEarly,
  onDirectCredit,
  onDismissCompleted,
}: AdExperienceModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [credited, setCredited] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [showForfeitPrompt, setShowForfeitPrompt] = useState(false);

  const [lockedAd, setLockedAd] = useState<{
    format: AdFormat;
    rewarded: RewardedTestAd;
    interstitial: InterstitialTestAd;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasCreditedRef = useRef(false);

  useEffect(() => {
    if (!format) {
      hasCreditedRef.current = false;
      setLockedAd(null);
      return;
    }

    const rew = REWARDED_TEST_ADS[adIndex % REWARDED_TEST_ADS.length];
    const intl = INTERSTITIAL_TEST_ADS[adIndex % INTERSTITIAL_TEST_ADS.length];
    const duration = format === 'rewarded' ? rew.duration : intl.duration;

    hasCreditedRef.current = false;
    setLockedAd({ format, rewarded: rew, interstitial: intl });
    setTotalDuration(duration);
    setSecondsLeft(duration);
    setIsPaused(false);
    setIsMuted(true);
    setCredited(false);
    setVideoFailed(false);
    setShowForfeitPrompt(false);
    // Snapshot adIndex only when opening format
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format]);

  // Keep HTML5 video playback synced
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !lockedAd || lockedAd.format !== 'rewarded' || videoFailed) return;
    video.muted = isMuted;
    if (isPaused || credited) {
      video.pause();
    } else {
      video.play().catch(() => {
        // Autoplay fallback handled silently
      });
    }
  }, [lockedAd, isPaused, isMuted, credited, videoFailed]);

  // Countdown tick
  useEffect(() => {
    if (!lockedAd || isPaused || secondsLeft <= 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [lockedAd, isPaused, secondsLeft]);

  // Credit directly to Wallet when full ad finishes (0s)
  useEffect(() => {
    if (!lockedAd || totalDuration === 0 || secondsLeft !== 0 || hasCreditedRef.current) {
      return;
    }
    hasCreditedRef.current = true;
    setCredited(true);
    const meta =
      lockedAd.format === 'rewarded' ? lockedAd.rewarded : lockedAd.interstitial;
    onDirectCredit(lockedAd.format, meta.tokens, meta.name);
  }, [lockedAd, totalDuration, secondsLeft, onDirectCredit]);

  if (!format || !lockedAd) return null;

  const currentAd =
    lockedAd.format === 'rewarded' ? lockedAd.rewarded : lockedAd.interstitial;
  const elapsed = totalDuration - secondsLeft;
  const progressPct = totalDuration > 0 ? Math.round((elapsed / totalDuration) * 100) : 0;

  const handleRequestClose = () => {
    if (credited) {
      onDismissCompleted();
      return;
    }
    setIsPaused(true);
    setShowForfeitPrompt(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-3 sm:p-gutter-md"
    >
      <div className="w-full max-w-xl max-h-[92dvh] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface flex flex-col overflow-hidden">
        {/* Modal Header */}
        <header className="shrink-0 px-gutter-md sm:px-gutter-lg py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary font-mono text-[11px] font-bold uppercase tracking-wide shrink-0">
              Test Ad
            </span>
            <h2 id="ad-modal-title" className="font-headline text-title-md truncate">
              {currentAd.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Close ad"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        {/* Ad Viewport */}
        <div className="flex-1 min-h-0 overflow-y-auto p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md">
          {lockedAd.format === 'rewarded' ? (
            <div className="relative rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-black aspect-video flex flex-col items-center justify-center">
              {!videoFailed ? (
                <video
                  key={lockedAd.rewarded.id}
                  ref={videoRef}
                  src={lockedAd.rewarded.videoUrl}
                  autoPlay
                  muted={isMuted}
                  playsInline
                  loop
                  onError={() => setVideoFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-light-inverse-surface text-light-inverse-on-surface flex flex-col items-center justify-center p-6 text-center gap-3">
                  <span className="w-12 h-12 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                    <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                      {lockedAd.rewarded.icon}
                    </span>
                  </span>
                  <div className="flex flex-col gap-1">
                    <span className="font-headline text-title-lg text-light-primary-container">
                      {lockedAd.rewarded.headline}
                    </span>
                    <span className="font-body text-body-md text-stone-300">
                      {lockedAd.rewarded.description} · +{lockedAd.rewarded.tokens} Tokens
                    </span>
                  </div>
                </div>
              )}

              {/* Overlay Video Controls */}
              <div className="absolute inset-x-0 top-0 p-3 bg-gradient-to-b from-black/70 to-transparent flex items-center justify-between text-xs text-white">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <TokenCoin size={15} />
                  <span>
                    {lockedAd.rewarded.headline} · +{lockedAd.rewarded.tokens} Tokens
                  </span>
                </span>
                <span className="font-mono tabular-nums">
                  {credited ? 'Completed' : `${secondsLeft}s`}
                </span>
              </div>

              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 to-transparent flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={credited}
                    onClick={() => setIsPaused((p) => !p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-xs font-label text-white cursor-pointer disabled:opacity-40"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {isPaused ? 'play_arrow' : 'pause'}
                    </span>
                    <span>{isPaused ? 'Resume' : 'Pause'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-xs font-label text-white cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {isMuted ? 'volume_off' : 'volume_up'}
                    </span>
                    <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                  </button>
                </div>

                <span className="font-mono text-xs text-white/90 tabular-nums">
                  {progressPct}%
                </span>
              </div>
            </div>
          ) : (
            /* Rich Full-Card Interstitial Test Ad Creative */
            <div
              key={lockedAd.interstitial.id}
              className="rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-inverse-surface text-light-inverse-on-surface flex flex-col"
            >
              {/* Top Interstitial Banner Visual */}
              <div className="relative px-6 py-8 bg-gradient-to-br from-[#292520] via-[#1C1917] to-[#0C0A08] flex flex-col items-center text-center gap-4 border-b border-white/10">
                <div className="w-full flex items-center justify-between text-xs text-stone-300">
                  <span className="font-mono uppercase tracking-wider text-light-primary-container">
                    Interstitial Display
                  </span>
                  <span className="font-mono tabular-nums">
                    {credited ? 'Completed' : `${secondsLeft}s remaining`}
                  </span>
                </div>

                <div className="w-16 h-16 rounded-2xl bg-light-primary-container text-light-on-primary-container flex items-center justify-center mt-1">
                  <span className="material-symbols-outlined text-[34px]" aria-hidden="true">
                    {lockedAd.interstitial.icon}
                  </span>
                </div>

                <div className="flex flex-col gap-2 max-w-sm">
                  <h3 className="font-headline text-[22px] leading-[28px] font-bold text-white">
                    {lockedAd.interstitial.headline}
                  </h3>
                  <p className="font-body text-body-md text-stone-300 leading-relaxed">
                    {lockedAd.interstitial.description}
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded border border-light-primary-container/40 bg-light-primary-container/15 text-light-primary-container font-mono text-xs font-semibold tabular-nums">
                  <TokenCoin size={18} />
                  <span>Reward: +{lockedAd.interstitial.tokens} Tokens</span>
                </div>
              </div>
            </div>
          )}

          {/* Early Exit Warning */}
          {showForfeitPrompt && !credited && (
            <div className="p-3 rounded border border-warning/40 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                Exiting before the ad finishes gives 0 Tokens.
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowForfeitPrompt(false);
                    setIsPaused(false);
                  }}
                  className="px-3 py-1.5 rounded bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
                >
                  Keep Watching
                </button>
                <button
                  type="button"
                  onClick={onCloseEarly}
                  className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer whitespace-nowrap"
                >
                  Exit (0 Tokens)
                </button>
              </div>
            </div>
          )}

          {/* Full Watch Progress Bar */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span
                className={`font-label ${
                  credited
                    ? 'text-success dark:text-emerald-400 font-semibold'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {credited
                  ? `+${currentAd.tokens} Tokens added to Wallet! Next ad is now ready.`
                  : `Watch full ad (${secondsLeft}s left) to earn +${currentAd.tokens} Tokens`}
              </span>
              <span className="font-mono text-light-primary dark:text-dark-primary tabular-nums">
                {progressPct}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-light-surface-variant dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ease-out ${
                  credited
                    ? 'bg-success dark:bg-emerald-500'
                    : 'bg-light-primary-container dark:bg-dark-primary'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="shrink-0 px-gutter-md sm:px-gutter-lg py-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
          {credited ? (
            <button
              type="button"
              onClick={onDismissCompleted}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary hover:bg-light-surface-container-highest dark:hover:bg-dark-secondary font-label text-label-lg cursor-pointer whitespace-nowrap"
            >
              <TokenCoin size={20} />
              <span>Done (+{currentAd.tokens} Tokens in Wallet)</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleRequestClose}
                className="min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer whitespace-nowrap"
              >
                Close Ad
              </button>

              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Reward in {secondsLeft}s
              </span>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
