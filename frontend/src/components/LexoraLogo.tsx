import React from 'react';

interface LexoraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export const LexoraLogo: React.FC<LexoraLogoProps> = ({
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="11"
          className="fill-navy-900 dark:fill-navy-800"
        />
        <rect
          x="0.5"
          y="0.5"
          width="39"
          height="39"
          rx="10.5"
          className="stroke-brand-500/30"
        />
        {/* Abstract L + subtle feather curve */}
        <path
          d="M13 11.2c0-.4.3-.7.7-.7h3.8c.4 0 .7.3.7.7V25h8.6c.4 0 .7.3.7.7v3.6c0 .4-.3.7-.7.7H13.7c-.4 0-.7-.3-.7-.7V11.2z"
          fill="url(#lexora-mark-gradient)"
        />
        {/* Subtle AI sparkle */}
        <path
          d="M26.5 9.2l1.15 3.1 3.1 1.15-3.1 1.15-1.15 3.1-1.15-3.1-3.1-1.15 3.1-1.15 1.15-3.1z"
          fill="#DDD6FE"
        />
        <defs>
          <linearGradient
            id="lexora-mark-gradient"
            x1="13"
            y1="10.5"
            x2="27.5"
            y2="30"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#C4B5FD" />
            <stop offset="0.55" stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
      </svg>

      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-bold tracking-tight text-navy-900 dark:text-white`}>
          Lexora <span className="text-brand-600 dark:text-brand-400">AI</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Every word. Better.
          </span>
        )}
      </div>
    </div>
  );
};
