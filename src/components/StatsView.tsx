import React, { useMemo, useState } from 'react';
import { Award, Flame, Target, TrendingUp, Zap } from 'lucide-react';
import { Match, Team } from '../types/cricket';
import { computeTournamentStats, formatOvers } from '../utils/cricketMath';
import { TeamCrest } from './TeamCrest';

interface StatsViewProps {
  matches: Match[];
  teams: Team[];
  onOpenTeam: (teamId: string) => void;
}

type StatTab = 'runs' | 'wickets' | 'sixes' | 'strikeRate' | 'economy' | 'fours';

export const StatsView: React.FC<StatsViewProps> = ({ matches, teams, onOpenTeam }) => {
  const [tab, setTab] = useState<StatTab>('runs');

  const allStats = useMemo(() => computeTournamentStats(matches, teams), [matches, teams]);

  const orangeCap = useMemo(
    () => [...allStats].sort((a, b) => b.runs - a.runs || b.strikeRate - a.strikeRate)[0],
    [allStats]
  );
  const purpleCap = useMemo(
    () => [...allStats].sort((a, b) => b.wickets - a.wickets || a.economy - b.economy)[0],
    [allStats]
  );
  const sixesKing = useMemo(
    () => [...allStats].sort((a, b) => b.sixes - a.sixes || b.runs - a.runs)[0],
    [allStats]
  );
  const bestEcon = useMemo(
    () => [...allStats].filter((p) => p.ballsBowled >= 18).sort((a, b) => a.economy - b.economy)[0],
    [allStats]
  );

  const ranked = useMemo(() => {
    switch (tab) {
      case 'runs':
        return [...allStats].filter((p) => p.inningsBatted > 0).sort((a, b) => b.runs - a.runs || b.strikeRate - a.strikeRate).slice(0, 12);
      case 'wickets':
        return [...allStats].filter((p) => p.inningsBowled > 0).sort((a, b) => b.wickets - a.wickets || a.economy - b.economy).slice(0, 12);
      case 'sixes':
        return [...allStats].filter((p) => p.sixes > 0).sort((a, b) => b.sixes - a.sixes || b.runs - a.runs).slice(0, 12);
      case 'fours':
        return [...allStats].filter((p) => p.fours > 0).sort((a, b) => b.fours - a.fours || b.runs - a.runs).slice(0, 12);
      case 'strikeRate':
        return [...allStats].filter((p) => p.ballsFaced >= 15).sort((a, b) => b.strikeRate - a.strikeRate).slice(0, 12);
      case 'economy':
        return [...allStats].filter((p) => p.ballsBowled >= 18).sort((a, b) => a.economy - b.economy).slice(0, 12);
    }
  }, [allStats, tab]);

  const totalSixes = useMemo(() => allStats.reduce((s, p) => s + p.sixes, 0), [allStats]);
  const totalFours = useMemo(() => allStats.reduce((s, p) => s + p.fours, 0), [allStats]);
  const totalRuns = useMemo(() => allStats.reduce((s, p) => s + p.runs, 0), [allStats]);
  const totalWkts = useMemo(() => allStats.reduce((s, p) => s + p.wickets, 0), [allStats]);

  const isBowling = tab === 'wickets' || tab === 'economy';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-ink">
          Tournament Stats &amp; Leaderboards
        </h1>
        <p className="text-xs sm:text-sm text-ink-secondary">
          Live Orange Cap, Purple Cap &amp; boundary trackers compiled from every ball bowled
        </p>
      </div>

      {/* Tournament Pulse Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Runs', value: totalRuns.toLocaleString(), icon: TrendingUp, color: 'text-[#0E2A47] dark:text-[#F7DC88]' },
          { label: 'Total Wickets', value: totalWkts.toLocaleString(), icon: Target, color: 'text-[#B82A25] dark:text-red-400' },
          { label: 'Total Sixes (6s)', value: totalSixes.toLocaleString(), icon: Flame, color: 'text-amber-600 dark:text-amber-400' },
          { label: 'Total Fours (4s)', value: totalFours.toLocaleString(), icon: Zap, color: 'text-emerald-700 dark:text-emerald-400' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="surface-card rounded-2xl p-4 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">{item.label}</div>
                <div className={`font-display text-3xl font-extrabold tabular-nums mt-0.5 ${item.color}`}>
                  {item.value}
                </div>
              </div>
              <Icon className={`w-6 h-6 opacity-70 ${item.color}`} />
            </div>
          );
        })}
      </div>

      {/* Cap Leaders Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {orangeCap && (
          <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-orange-500 to-amber-700 shadow-xs">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider opacity-90 mb-2">
              <span>Orange Cap · Most Runs</span>
              <Award className="w-4 h-4" />
            </div>
            <div className="font-display text-4xl font-extrabold tabular-nums leading-none">
              {orangeCap.runs} <span className="text-base font-semibold opacity-85">runs</span>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <TeamCrest team={orangeCap.team} size="xs" />
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{orangeCap.player.name}</div>
                <div className="text-[11px] opacity-85">
                  {orangeCap.team.shortName} · SR {orangeCap.strikeRate.toFixed(1)} · {orangeCap.fifties}×50
                </div>
              </div>
            </div>
          </div>
        )}

        {purpleCap && (
          <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-purple-700 to-indigo-900 shadow-xs">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider opacity-90 mb-2">
              <span>Purple Cap · Most Wickets</span>
              <Target className="w-4 h-4" />
            </div>
            <div className="font-display text-4xl font-extrabold tabular-nums leading-none">
              {purpleCap.wickets} <span className="text-base font-semibold opacity-85">wkts</span>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <TeamCrest team={purpleCap.team} size="xs" />
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{purpleCap.player.name}</div>
                <div className="text-[11px] opacity-85">
                  {purpleCap.team.shortName} · Eco {purpleCap.economy.toFixed(2)} · BB {purpleCap.bestFiguresW}/{purpleCap.bestFiguresR}
                </div>
              </div>
            </div>
          </div>
        )}

        {sixesKing && (
          <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#081B2E] to-[#163A5F] shadow-xs">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#F7DC88] mb-2">
              <span>Maximum Sixes</span>
              <Flame className="w-4 h-4" />
            </div>
            <div className="font-display text-4xl font-extrabold tabular-nums leading-none text-[#F7DC88]">
              {sixesKing.sixes} <span className="text-base font-semibold text-white/80">sixes</span>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <TeamCrest team={sixesKing.team} size="xs" />
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{sixesKing.player.name}</div>
                <div className="text-[11px] text-white/75">
                  {sixesKing.team.shortName} · {sixesKing.runs} runs · {sixesKing.fours} fours
                </div>
              </div>
            </div>
          </div>
        )}

        {bestEcon && (
          <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-emerald-700 to-teal-900 shadow-xs">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider opacity-90 mb-2">
              <span>Best Economy (3+ Ov)</span>
              <Zap className="w-4 h-4" />
            </div>
            <div className="font-display text-4xl font-extrabold tabular-nums leading-none">
              {bestEcon.economy.toFixed(2)} <span className="text-base font-semibold opacity-85">eco</span>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <TeamCrest team={bestEcon.team} size="xs" />
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{bestEcon.player.name}</div>
                <div className="text-[11px] opacity-85">
                  {bestEcon.team.shortName} · {formatOvers(bestEcon.ballsBowled)} ov · {bestEcon.wickets} wkts
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Detailed Leaderboard Table */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-3 sm:px-4 py-3 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              ['runs', 'Most Runs'],
              ['wickets', 'Most Wickets'],
              ['sixes', 'Most Sixes'],
              ['fours', 'Most Fours'],
              ['strikeRate', 'Best Strike Rate'],
              ['economy', 'Best Economy'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                tab === id
                  ? 'bg-[#D49E2A] text-[#081B2E] border-[#D49E2A]'
                  : 'bg-[var(--bg-surface)] text-ink-secondary border-[var(--border-subtle)] hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[11px] font-bold uppercase text-ink-muted border-b border-[var(--border-subtle)]">
                <th className="text-left px-4 py-3"># · Player</th>
                <th className="text-center px-2 py-3">Mat</th>
                {!isBowling ? (
                  <>
                    <th className="text-right px-2 py-3">Runs</th>
                    <th className="text-right px-2 py-3">HS</th>
                    <th className="text-right px-2 py-3">Avg</th>
                    <th className="text-right px-2 py-3">SR</th>
                    <th className="text-right px-2 py-3">4s</th>
                    <th className="text-right px-4 py-3">6s</th>
                  </>
                ) : (
                  <>
                    <th className="text-right px-2 py-3">Wkts</th>
                    <th className="text-right px-2 py-3">Ov</th>
                    <th className="text-right px-2 py-3">Runs</th>
                    <th className="text-right px-2 py-3">BB</th>
                    <th className="text-right px-4 py-3">Eco</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {ranked.map((st, idx) => (
                <tr key={st.player.id} className="hover:bg-[var(--bg-surface-hover)]">
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenTeam(st.team.id)}
                      className="flex items-center gap-2.5 text-left cursor-pointer group"
                    >
                      <span className={`w-5 text-center font-extrabold tabular-nums ${idx < 3 ? 'text-[#B3811C] dark:text-[#F7DC88]' : 'text-ink-muted'}`}>
                        {idx + 1}
                      </span>
                      <TeamCrest team={st.team} size="xs" />
                      <div>
                        <div className="font-bold text-ink group-hover:underline">{st.player.name}</div>
                        <div className="text-[10px] text-ink-muted">{st.team.name} · Grp {st.team.group}</div>
                      </div>
                    </button>
                  </td>
                  <td className="text-center px-2 py-2.5 tabular-nums text-ink-secondary">{st.matches}</td>
                  {!isBowling ? (
                    <>
                      <td className={`text-right px-2 py-2.5 tabular-nums font-extrabold text-sm ${tab === 'runs' ? 'text-orange-600 dark:text-amber-300' : 'text-ink'}`}>
                        {st.runs}
                      </td>
                      <td className="text-right px-2 py-2.5 tabular-nums text-ink-secondary">
                        {st.highestScore}{st.highestNotOut ? '*' : ''}
                      </td>
                      <td className="text-right px-2 py-2.5 tabular-nums text-ink-secondary">{st.average.toFixed(1)}</td>
                      <td className={`text-right px-2 py-2.5 tabular-nums ${tab === 'strikeRate' ? 'font-extrabold text-ink text-sm' : 'text-ink-secondary'}`}>
                        {st.strikeRate.toFixed(1)}
                      </td>
                      <td className={`text-right px-2 py-2.5 tabular-nums ${tab === 'fours' ? 'font-extrabold text-emerald-700 dark:text-emerald-400 text-sm' : 'text-ink-secondary'}`}>
                        {st.fours}
                      </td>
                      <td className={`text-right px-4 py-2.5 tabular-nums ${tab === 'sixes' ? 'font-extrabold text-[#B3811C] dark:text-[#F7DC88] text-sm' : 'text-ink-secondary'}`}>
                        {st.sixes}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className={`text-right px-2 py-2.5 tabular-nums font-extrabold text-sm ${tab === 'wickets' ? 'text-purple-700 dark:text-purple-300' : 'text-ink'}`}>
                        {st.wickets}
                      </td>
                      <td className="text-right px-2 py-2.5 tabular-nums text-ink-secondary">{formatOvers(st.ballsBowled)}</td>
                      <td className="text-right px-2 py-2.5 tabular-nums text-ink-secondary">{st.runsConceded}</td>
                      <td className="text-right px-2 py-2.5 tabular-nums text-ink-secondary">
                        {st.bestFiguresW}/{st.bestFiguresR}
                      </td>
                      <td className={`text-right px-4 py-2.5 tabular-nums ${tab === 'economy' ? 'font-extrabold text-emerald-700 dark:text-emerald-400 text-sm' : 'text-ink-secondary'}`}>
                        {st.economy.toFixed(2)}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
