import React from 'react';

export type LogoState = 'idle' | 'working' | 'approved' | 'warning';

interface TeenTigadaLogoProps {
  state?: LogoState;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

export const TeenTigadaLogo: React.FC<TeenTigadaLogoProps> = ({
  state = 'idle',
  size = 'md',
  showWordmark = true,
  showTagline = true,
  className = '',
}) => {
  const isWorking = state === 'working';
  const isApproved = state === 'approved' || state === 'idle';

  const dim = size === 'sm' ? 38 : size === 'lg' ? 68 : 46;

  // Triangle coordinates inside 64x64 viewBox
  // When working, circles spread slightly outward and orbit; when snapped/approved, they overlap tightly around (32, 33)
  const spread = isWorking ? 4.5 : 0;

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="TeenTigada logo: Mastermind, Workhorse, and Devil's Advocate"
        className="shrink-0 overflow-visible"
      >
        <g
          className={isWorking ? 'animate-teen-orbit' : ''}
          style={{
            transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Mastermind - Deep Indigo */}
          <circle
            cx={32}
            cy={21 - spread}
            r={16}
            fill="#3B2FBF"
            fillOpacity={0.9}
            style={{ transition: 'all 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          {/* Workhorse - Amber */}
          <circle
            cx={21 - spread * 0.85}
            cy={41 + spread * 0.6}
            r={16}
            fill="#F5A623"
            fillOpacity={0.9}
            style={{ transition: 'all 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          {/* Devil's Advocate - Crimson */}
          <circle
            cx={43 + spread * 0.85}
            cy={41 + spread * 0.6}
            r={16}
            fill="#E5384F"
            fillOpacity={0.9}
            style={{ transition: 'all 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </g>

        {/* Bold white checkmark in center overlap when snapped */}
        <path
          d="M25.5 34.5L30.2 39.2L39.5 28.5"
          stroke="#FFFFFF"
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            opacity: isApproved ? 1 : 0.25,
            transform: isApproved ? 'scale(1)' : 'scale(0.8)',
            transformOrigin: '32px 34px',
            transition: 'all 280ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div className="flex items-baseline gap-2">
            <span
              className={`font-display font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap ${
                size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-lg' : 'text-xl'
              }`}
            >
              TeenTigada
            </span>
            <span className="font-devanagari text-xs font-semibold text-[#3B2FBF] dark:text-indigo-300 whitespace-nowrap">
              तीन तिगाडा
            </span>
          </div>
          {showTagline && (
            <span className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Teen tigada, kaam banaya.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
