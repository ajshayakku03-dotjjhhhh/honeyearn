import { APP_LOGO_SRC } from '../types/app';

interface TokenCoinProps {
  size?: 14 | 15 | 16 | 18 | 20 | 22 | 24 | 26 | 28;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<TokenCoinProps['size']>, string> = {
  14: 'w-3.5 h-3.5',
  15: 'w-[15px] h-[15px]',
  16: 'w-4 h-4',
  18: 'w-[18px] h-[18px]',
  20: 'w-5 h-5',
  22: 'w-[22px] h-[22px]',
  24: 'w-6 h-6',
  26: 'w-[26px] h-[26px]',
  28: 'w-7 h-7',
};

export function TokenCoin({ size = 20, className = '' }: TokenCoinProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ring-1 ring-amber-500/35 shadow-xs ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={APP_LOGO_SRC}
        alt=""
        className="w-full h-full object-cover scale-[1.19]"
      />
    </span>
  );
}
