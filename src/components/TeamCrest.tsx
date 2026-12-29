import React from 'react';
import { Team } from '../types/cricket';

interface TeamCrestProps {
  team?: Team;
  fallbackCode?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-6 h-6', text: 'text-[9px]' },
  sm: { box: 'w-8 h-8', text: 'text-[10px]' },
  md: { box: 'w-10 h-10', text: 'text-xs' },
  lg: { box: 'w-12 h-12', text: 'text-sm' },
  xl: { box: 'w-16 h-16', text: 'text-lg' },
};

const formatFallbackCode = (raw: string): string => {
  const lower = raw.toLowerCase();
  if (lower.includes('group a #1')) return 'A1';
  if (lower.includes('group a #2')) return 'A2';
  if (lower.includes('group b #1')) return 'B1';
  if (lower.includes('group b #2')) return 'B2';
  if (lower.includes('sf 1') || lower.includes('semi-final 1')) return 'SF1';
  if (lower.includes('sf 2') || lower.includes('semi-final 2')) return 'SF2';
  return raw.slice(0, 3).toUpperCase();
};

export const TeamCrest: React.FC<TeamCrestProps> = ({
  team,
  fallbackCode = 'TBD',
  size = 'md',
  className = '',
}) => {
  const s = SIZE_MAP[size];
  const primary = team?.primaryColor ?? '#475569';
  const secondary = team?.secondaryColor ?? '#CBD5E1';
  const code = team?.shortName ?? formatFallbackCode(fallbackCode);

  if (team?.logoUrl) {
    return (
      <div
        className={`relative shrink-0 inline-flex items-center justify-center rounded-full overflow-hidden bg-white select-none shadow-xs ${s.box} ${className}`}
        style={{ border: `2px solid ${secondary}` }}
        title={team.name}
      >
        <img
          src={team.logoUrl}
          alt={team.name}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center select-none ${s.box} ${className}`}
      title={team?.name ?? fallbackCode}
    >
      <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs" aria-hidden="true">
        <defs>
          <linearGradient id={`grad-${code}-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primary} />
            <stop offset="100%" stopColor={primary} stopOpacity="0.88" />
          </linearGradient>
        </defs>
        {/* Crisp heraldic shield */}
        <path
          d="M24 3 L41 9.5 V22.5 C41 33.2 33.6 41.3 24 45 C14.4 41.3 7 33.2 7 22.5 V9.5 L24 3 Z"
          fill={`url(#grad-${code}-${size})`}
          stroke={secondary}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Diagonal inner sheen */}
        <path
          d="M24 6.2 L38 11.6 V22.4 C38 25 37.5 27.4 36.6 29.6 L11.4 13.8 V11.6 L24 6.2 Z"
          fill="#FFFFFF"
          fillOpacity="0.09"
        />
        {/* Bottom gold/accent chevron */}
        <path
          d="M15 35 L24 40 L33 35"
          fill="none"
          stroke={secondary}
          strokeWidth="1.6"
          strokeOpacity="0.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center font-display font-extrabold tracking-wide text-white -mt-0.5 ${s.text}`}
        style={{ textShadow: '0 1px 2px rgba(0,0,0,0.45)' }}
      >
        {code.slice(0, 3)}
      </span>
    </div>
  );
};

interface BallPillProps {
  label: string;
  isWicket?: boolean;
  extraType?: string;
  size?: 'sm' | 'md';
  highlight?: boolean;
}

export const BallPill: React.FC<BallPillProps> = ({
  label,
  isWicket,
  extraType,
  size = 'md',
  highlight = false,
}) => {
  let colors =
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';

  if (isWicket || label === 'W') {
    colors = 'bg-[#B82A25] text-white border-[#9E201D] shadow-xs';
  } else if (label === '6') {
    colors = 'bg-[#D49E2A] text-[#081B2E] border-[#B3811C] shadow-xs';
  } else if (label === '4') {
    colors = 'bg-[#0E6B46] text-white border-[#0A5437] shadow-xs';
  } else if (extraType === 'wide' || extraType === 'noball' || label.includes('Wd') || label.includes('Nb')) {
    colors = 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-700';
  } else if (extraType === 'legbye' || extraType === 'bye' || label.includes('Lb') || label.endsWith('B')) {
    colors = 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-200 dark:border-sky-700';
  } else if (label === '0') {
    colors = 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700';
  } else if (label === '2' || label === '3') {
    colors = 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-200 dark:border-blue-700';
  }

  const dims = size === 'sm' ? 'h-6 min-w-6 px-1 text-[10px]' : 'h-7 min-w-7 px-1.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border font-bold tabular-nums shrink-0 ${dims} ${colors} ${
        highlight ? 'animate-pop-in ring-2 ring-amber-400/70' : ''
      }`}
    >
      {label === '0' ? '•' : label}
    </span>
  );
};
