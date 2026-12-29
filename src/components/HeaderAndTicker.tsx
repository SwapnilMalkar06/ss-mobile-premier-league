import React from 'react';
import { Lock, Moon, Sun, Unlock } from 'lucide-react';
import { AppRoute, Match } from '../types/cricket';

interface HeaderAndTickerProps {
  route: AppRoute;
  onNavigate: (route: AppRoute, matchId?: string) => void;
  matches: Match[];
  darkMode: boolean;
  onToggleDark: () => void;
  isAdmin: boolean;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string }> = [
  { id: 'home', label: 'Live' },
  { id: 'matches', label: 'Matches' },
  { id: 'points', label: 'Points' },
  { id: 'teams', label: 'Teams' },
];

export const HeaderAndTicker: React.FC<HeaderAndTickerProps> = ({
  route,
  onNavigate,
  matches,
  darkMode,
  onToggleDark,
  isAdmin,
}) => {
  const hasLive = matches.some((m) => m.status === 'live');

  return (
    <header className="sticky top-0 z-40 bg-[#081B2E] text-white border-b border-[#D49E2A]/35 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 shrink-0 text-left cursor-pointer"
        >
          <img
            src="/logo.jpeg"
            alt="SS Mobile Premier League 2026"
            className="w-9 h-9 rounded-lg object-cover ring-1 ring-[#D49E2A]/60"
          />
          <div className="leading-tight">
            <div className="font-display text-lg font-extrabold tracking-wide text-white">
              SS MOBILE
            </div>
            <div className="text-[10px] font-medium text-slate-300 uppercase tracking-wider">
              Premier League 2026
            </div>
          </div>
        </button>

        {/* Simple 4-tab Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = route === item.id || (item.id === 'home' && route === 'match');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#D49E2A] text-[#081B2E]'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.id === 'home' && hasLive && !isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-live-dot" />
                )}
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Minimal Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('scorer')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              route === 'scorer'
                ? 'bg-[#D49E2A] text-[#081B2E] border-[#D49E2A]'
                : isAdmin
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                  : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
            }`}
          >
            {isAdmin ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{isAdmin ? 'Admin' : 'Admin Login'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label="Toggle light/dark theme"
            className="p-2 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#F7DC88]" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Simple 4-tab Mobile Nav */}
      <div className="md:hidden border-t border-white/10 bg-[#051322]/90">
        <div className="max-w-5xl mx-auto px-3 grid grid-cols-4 gap-1 py-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive = route === item.id || (item.id === 'home' && route === 'match');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#D49E2A] text-[#081B2E]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.id === 'home' && hasLive && !isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-live-dot" />
                )}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
