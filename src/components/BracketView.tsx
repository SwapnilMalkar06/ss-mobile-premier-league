import React, { useMemo } from 'react';
import { Calendar, ChevronRight, Trophy } from 'lucide-react';
import { Match, Team } from '../types/cricket';
import { computeStandings } from '../utils/cricketMath';
import { TeamCrest } from './TeamCrest';

interface BracketViewProps {
  matches: Match[];
  teams: Team[];
  onOpenMatch: (matchId: string) => void;
}

export const BracketView: React.FC<BracketViewProps> = ({ matches, teams, onOpenMatch }) => {
  const grpA = useMemo(() => computeStandings(matches, teams, 'A'), [matches, teams]);
  const grpB = useMemo(() => computeStandings(matches, teams, 'B'), [matches, teams]);

  const sf1 = matches.find((m) => m.stage === 'Semi-Final 1');
  const sf2 = matches.find((m) => m.stage === 'Semi-Final 2');
  const final = matches.find((m) => m.stage === 'Final');

  const a1 = grpA[0];
  const a2 = grpA[1];
  const b1 = grpB[0];
  const b2 = grpB[1];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-ink">
          Road to the Championship Final
        </h1>
        <p className="text-xs sm:text-sm text-ink-secondary">
          Projected knockout bracket auto-seeded from current Group A &amp; Group B Top 2 standings
        </p>
      </div>

      {/* Visual Bracket Flowchart */}
      <div className="surface-card rounded-2xl p-5 sm:p-8 overflow-x-auto">
        <div className="min-w-[820px] grid grid-cols-[minmax(270px,1.2fr)_36px_minmax(230px,1fr)_36px_minmax(190px,0.85fr)] items-center gap-0">
          {/* Column 1: Semi-Finals */}
          <div className="space-y-8">
            {/* SF 1 */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] overflow-hidden">
              <div className="px-3.5 py-2 bg-[#081B2E] text-white flex items-center justify-between gap-2 text-[11px] whitespace-nowrap">
                <span className="font-bold uppercase tracking-wider text-[#F7DC88]">Semi-Final 1 · M21</span>
                <span className="opacity-85 flex items-center gap-1 shrink-0"><Calendar className="w-3 h-3" /> {sf1?.date}</span>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {[
                  { seed: 'A1', s: a1 },
                  { seed: 'B2', s: b2 },
                ].map(({ seed, s }) => (
                  <div key={seed} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 text-center text-[10px] font-extrabold rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 py-0.5 shrink-0">
                        {seed}
                      </span>
                      <TeamCrest team={s?.team} size="sm" />
                      <span className="font-bold text-ink truncate">{s?.team.name ?? 'TBD'}</span>
                    </div>
                    <span className="font-extrabold tabular-nums text-ink-secondary whitespace-nowrap shrink-0">{s?.points ?? 0} pts</span>
                  </div>
                ))}
              </div>
              {sf1 && (
                <button
                  type="button"
                  onClick={() => onOpenMatch(sf1.id)}
                  className="w-full px-3.5 py-1.5 text-[11px] font-semibold text-ink-secondary hover:text-ink border-t border-[var(--border-subtle)] flex items-center justify-between cursor-pointer hover:bg-[var(--bg-surface-hover)]"
                >
                  <span>{sf1.timeLabel} · Main Turf</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* SF 2 */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] overflow-hidden">
              <div className="px-3.5 py-2 bg-[#2D1B4E] text-white flex items-center justify-between gap-2 text-[11px] whitespace-nowrap">
                <span className="font-bold uppercase tracking-wider text-[#F7DC88]">Semi-Final 2 · M22</span>
                <span className="opacity-85 flex items-center gap-1 shrink-0"><Calendar className="w-3 h-3" /> {sf2?.date}</span>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {[
                  { seed: 'B1', s: b1 },
                  { seed: 'A2', s: a2 },
                ].map(({ seed, s }) => (
                  <div key={seed} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 text-center text-[10px] font-extrabold rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 py-0.5 shrink-0">
                        {seed}
                      </span>
                      <TeamCrest team={s?.team} size="sm" />
                      <span className="font-bold text-ink truncate">{s?.team.name ?? 'TBD'}</span>
                    </div>
                    <span className="font-extrabold tabular-nums text-ink-secondary whitespace-nowrap shrink-0">{s?.points ?? 0} pts</span>
                  </div>
                ))}
              </div>
              {sf2 && (
                <button
                  type="button"
                  onClick={() => onOpenMatch(sf2.id)}
                  className="w-full px-3.5 py-1.5 text-[11px] font-semibold text-ink-secondary hover:text-ink border-t border-[var(--border-subtle)] flex items-center justify-between cursor-pointer hover:bg-[var(--bg-surface-hover)]"
                >
                  <span>{sf2.timeLabel} · Floodlights</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Connector Lines SF -> Final */}
          <svg viewBox="0 0 40 240" className="w-10 h-60 text-slate-300 dark:text-slate-600" aria-hidden="true">
            <path d="M 0 50 H 20 V 120 H 40" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <path d="M 0 190 H 20 V 120 H 40" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>

          {/* Column 2: Grand Final */}
          <div className="rounded-2xl border-2 border-[#D49E2A] bg-gradient-to-b from-[#081B2E] to-[#0E2A47] text-white overflow-hidden shadow-md">
            <div className="px-4 py-3 border-b border-[#D49E2A]/40 text-center">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-[#F7DC88]">
                <Trophy className="w-4 h-4" /> Grand Final 2026
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Match 23 · {final?.date} · {final?.timeLabel}
              </div>
            </div>
            <div className="p-4 space-y-2.5 text-xs">
              <div className="rounded-lg bg-white/10 px-3 py-2.5 font-bold flex items-center justify-between">
                <span>Winner of Semi-Final 1</span>
                <span className="text-[#F7DC88] text-[10px] uppercase">SF1</span>
              </div>
              <div className="text-center text-[10px] font-extrabold text-slate-400 tracking-widest">VS</div>
              <div className="rounded-lg bg-white/10 px-3 py-2.5 font-bold flex items-center justify-between">
                <span>Winner of Semi-Final 2</span>
                <span className="text-[#F7DC88] text-[10px] uppercase">SF2</span>
              </div>
            </div>
            {final && (
              <button
                type="button"
                onClick={() => onOpenMatch(final.id)}
                className="w-full py-2.5 bg-[#D49E2A] text-[#081B2E] text-xs font-extrabold uppercase tracking-wider hover:bg-[#ECC356] transition-colors cursor-pointer"
              >
                Open Final Match Center
              </button>
            )}
          </div>

          {/* Connector Line Final -> Trophy */}
          <svg viewBox="0 0 40 80" className="w-10 h-20 text-[#D49E2A]" aria-hidden="true">
            <path d="M 0 40 H 40" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>

          {/* Column 3: Champion Showcase */}
          <div className="rounded-2xl border border-[#D49E2A]/60 bg-gradient-to-br from-[#F7DC88]/20 via-[var(--bg-surface)] to-[#D49E2A]/10 p-5 text-center">
            <img
              src="/logo.jpeg"
              alt="SS Mobile Premier League Trophy"
              className="w-20 h-20 mx-auto rounded-xl object-cover shadow-md ring-2 ring-[#D49E2A]"
            />
            <div className="mt-3 font-display text-xl font-extrabold text-ink tracking-wide">
              SSMPL 2026
            </div>
            <div className="text-xs font-bold text-[#B3811C] dark:text-[#F7DC88] uppercase tracking-widest">
              Champions
            </div>
            <p className="text-[11px] text-ink-muted mt-1.5">
              Prize Pool: ₹5,00,000 + Association Trophy
            </p>
          </div>
        </div>
      </div>

      {/* Group Leaders Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { label: 'Group A Qualifying Zone', rows: grpA },
          { label: 'Group B Qualifying Zone', rows: grpB },
        ].map((grp) => (
          <div key={grp.label} className="surface-card rounded-2xl overflow-hidden">
            <div className="px-4 py-2.5 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] text-xs font-bold text-ink">
              {grp.label}
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {grp.rows.map((s) => (
                <div key={s.team.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-5 h-5 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center ${s.qualified ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-ink-secondary'}`}>
                      {s.position}
                    </span>
                    <TeamCrest team={s.team} size="xs" />
                    <span className="font-bold text-ink">{s.team.name}</span>
                  </div>
                  <div className="tabular-nums text-ink-secondary">
                    <strong className="text-ink">{s.points} pts</strong> · NRR {s.nrr >= 0 ? `+${s.nrr.toFixed(2)}` : s.nrr.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
