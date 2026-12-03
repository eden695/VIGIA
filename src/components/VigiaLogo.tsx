import React from 'react';

interface VigiaLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const VigiaLogo: React.FC<VigiaLogoProps> = ({ size = 'md', showText = true }) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-8 h-8',
    lg: 'w-11 h-11',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
  };

  return (
    <div className="flex items-center gap-2.5 select-none shrink-0">
      <div className={`relative ${iconSizes[size]} shrink-0 flex items-center justify-center`}>
        <svg viewBox="0 0 100 100" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="vigiaEditionCrest" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#C2410C" />
              <stop offset="100%" stopColor="#9A3412" />
            </linearGradient>
          </defs>
          <path
            d="M50 6 L88 26 L88 74 L50 94 L12 74 L12 26 Z"
            fill="#18181B"
            stroke="url(#vigiaEditionCrest)"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M27 36 C36 33 45 35 50 40 C55 35 64 33 73 36 L73 66 C64 63 55 65 50 70 C45 65 36 63 27 66 Z"
            fill="#FAF9F6"
            stroke="#FDBA74"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M50 40 L50 70" stroke="#C2410C" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>

      {showText && (
        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className={`${textSizes[size]} font-serif-display font-bold tracking-tight text-[#141414] dark:text-[#F4F3EE] leading-none`}>
            VIGIA
          </span>
          <span className="text-xs font-medium tracking-wide text-[#C2410C] dark:text-[#FB923C] leading-none">
            Édition
          </span>
        </div>
      )}
    </div>
  );
};
