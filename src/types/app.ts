export type AdFormat = 'rewarded' | 'interstitial';

export type AppView = 'dashboard' | 'wallet' | 'admin';

export type WithdrawalMethod = 'paypal' | 'upi' | 'bank' | 'giftcard';

export type WithdrawalStatus = 'Pending' | 'Completed' | 'Returned';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
}

export interface UserWalletRecord {
  uid: string;
  name: string;
  email: string;
  balance: number;
  totalEarned: number;
  totalWithdrawn: number;
  adCursorRewarded: number;
  adCursorInterstitial: number;
}

export interface EarnRecord {
  id: string;
  adFormat: AdFormat;
  label: string;
  tokens: number;
  timestamp: string;
}

export interface WithdrawalRecord {
  id: string;
  userId: string;
  reference: string;
  userName: string;
  userEmail: string;
  method: WithdrawalMethod;
  destination: string;
  tokens: number;
  usdValue: string;
  status: WithdrawalStatus;
  timestamp: string;
  updatedAt?: string;
  createdAtMs?: number;
}

export interface AdOptionConfig {
  format: AdFormat;
  title: string;
  rewardTokens: number;
  tagline: string;
  durationHint: string;
  buttonLabel: string;
  icon: string;
}

export interface RewardedTestAd {
  id: string;
  name: string;
  headline: string;
  description: string;
  videoUrl: string;
  icon: string;
  duration: number;
  tokens: number;
}

export interface InterstitialTestAd {
  id: string;
  name: string;
  headline: string;
  description: string;
  icon: string;
  duration: number;
  tokens: number;
}

export const APP_NAME = 'Honey Earn';
export const APP_LOGO_SRC = '/assets/aistudio/Radiant_dollar_logo_2x_6b9db460.png';

export const DEFAULT_USER_PROFILE: UserProfile = {
  id: 'USR-1042',
  name: 'Alex Morgan',
  email: 'alex.morgan@honeyearn.app',
};

export const AD_FORMATS: AdOptionConfig[] = [
  {
    format: 'rewarded',
    title: 'Rewarded Ad',
    rewardTokens: 5,
    tagline: 'Watch the full test video ad to unlock 5 tokens.',
    durationHint: '6s video · Full watch required',
    buttonLabel: 'Watch Rewarded Ad',
    icon: 'play_circle',
  },
  {
    format: 'interstitial',
    title: 'Interstitial Ad',
    rewardTokens: 2,
    tagline: 'Watch the full-screen test interstitial ad to earn 2 tokens.',
    durationHint: '4s display · Full watch required',
    buttonLabel: 'Watch Interstitial Ad',
    icon: 'web_asset',
  },
];

export const REWARDED_TEST_ADS: RewardedTestAd[] = [
  {
    id: 'rew-1',
    name: 'Video Spot · Streaming HD',
    headline: 'For Bigger Blazes',
    description: 'High-contrast cinema streaming test reel',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    icon: 'movie',
    duration: 6,
    tokens: 5,
  },
  {
    id: 'rew-2',
    name: 'Video Spot · Motion Studio',
    headline: 'Creative Motion Reel',
    description: 'Studio motion graphics test advertisement',
    videoUrl: 'https://storage.googleapis.com/gvabox/media/samples/stock.mp4',
    icon: 'smart_display',
    duration: 6,
    tokens: 5,
  },
  {
    id: 'rew-3',
    name: 'Video Spot · Escape Travel',
    headline: 'For Bigger Escapes',
    description: 'Outdoor destination & travel test video',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    icon: 'flight_takeoff',
    duration: 6,
    tokens: 5,
  },
  {
    id: 'rew-4',
    name: 'Video Spot · Family Fun',
    headline: 'For Bigger Fun',
    description: 'Interactive living room entertainment clip',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    icon: 'sports_esports',
    duration: 6,
    tokens: 5,
  },
  {
    id: 'rew-5',
    name: 'Video Spot · Daily Joy',
    headline: 'For Bigger Joy',
    description: 'Mobile lifestyle & music test showcase',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
    icon: 'music_note',
    duration: 6,
    tokens: 5,
  },
  {
    id: 'rew-6',
    name: 'Video Spot · Auto Drive',
    headline: 'All-Terrain Drive',
    description: 'Automotive endurance test spot',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
    icon: 'directions_car',
    duration: 6,
    tokens: 5,
  },
];

export const INTERSTITIAL_TEST_ADS: InterstitialTestAd[] = [
  {
    id: 'int-1',
    name: 'Interstitial · Cloud Sync',
    headline: 'Cloud Drive Mobile Sync',
    description:
      'Back up photos and documents seamlessly across every device. Keep this screen open until the timer completes.',
    icon: 'cloud_done',
    duration: 4,
    tokens: 2,
  },
  {
    id: 'int-2',
    name: 'Interstitial · Transit Pass',
    headline: 'Transit Wallet Express',
    description:
      'Tap to ride across metro and bus lines with automatic weekly fare caps. Keep watching to receive your tokens.',
    icon: 'directions_subway',
    duration: 4,
    tokens: 2,
  },
  {
    id: 'int-3',
    name: 'Interstitial · SoundWave',
    headline: 'SoundWave Studio App',
    description:
      'Lossless audio presets engineered for daily focus and travel. Wait for the full ad timer to credit your wallet.',
    icon: 'headphones',
    duration: 4,
    tokens: 2,
  },
  {
    id: 'int-4',
    name: 'Interstitial · SolarGrid',
    headline: 'SolarGrid Home Monitor',
    description:
      'Track rooftop solar generation and battery reserve in real time. Full view credits tokens directly to your wallet.',
    icon: 'solar_power',
    duration: 4,
    tokens: 2,
  },
  {
    id: 'int-5',
    name: 'Interstitial · Nordic Roast',
    headline: 'Nordic Roast Espresso',
    description:
      'Small-batch single-origin coffee delivered weekly with compostable pods. Watch until completion to earn tokens.',
    icon: 'local_cafe',
    duration: 4,
    tokens: 2,
  },
  {
    id: 'int-6',
    name: 'Interstitial · Lumina Desk',
    headline: 'Lumina Circadian Lamp',
    description:
      'Glare-free adaptive workspace illumination for day and night focus. Complete the timer to credit your wallet.',
    icon: 'light_mode',
    duration: 4,
    tokens: 2,
  },
];

export const MIN_WITHDRAWAL_TOKENS = 500;
export const TOKEN_TO_USD_RATE = 0.1; // 1 Token = $0.10 USD
