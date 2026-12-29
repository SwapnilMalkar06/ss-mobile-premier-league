import React, { useMemo } from 'react';
import { Info, ShieldCheck, Trophy } from 'lucide-react';
import { Match, Team, TeamStanding } from '../types/cricket';
import { computeStandings } from '../utils/cricketMath';
import { TeamCrest } from './TeamCrest';

interface PointsTableViewProps {
  matches: Match[];
  teams: Team[];
  onOpenTeam: (teamId: string) => void;
}

const GroupTableCard: React.FC<{
  title: string;
  subtitle: string;
  accentClass: string;
  standings: TeamStanding[];
  onOpenTeam: (teamId: string) => void;
}> = ({ title, subtitle, accentClass, standings, onOpenTeam }) => {
  return (
    <div className="surface-card rounded-2xl overflow-hidden shadow-xs">
      <div className={`px-4 sm:px-5 py-3.5 text-white flex items-center justify-between ${accentClass}`}>
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-wide">{title}</h2>
          <p className="text-[11px] opacity-85">{subtitle}</p>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
          <ShieldCheck className="w-3 h-3" /> Top 2 Qualify
        </span>
      </div>

      <div className="overflow-x-auto">
        {standings.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-ink-muted">
            No teams added to this group yet.
          </div>
        ) : (
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase text-ink-muted">
              <th className="text-left px-4 py-3 min-w-[190px]">Pos · Team</th>
              <th className="text-center px-2 py-3">M</th>
              <th className="text-center px-2 py-3">W</th>
              <th className="text-center px-2 py-3">L</th>
              <th className="text-center px-2 py-3 hidden sm:table-cell">T</th>
              <th className="text-center px-2 py-3 hidden sm:table-cell">NR</th>
              <th className="text-right px-2 py-3">Pts</th>
              <th className="text-right px-2 py-3">NRR</th>
              <th className="text-right px-4 py-3 hidden md:table-cell">Form</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {standings.map((s, idx) => (
              <tr
                key={s.team.id}
                className={`hover:bg-[var(--bg-surface-hover)] transition-colors ${
                  idx === 1 ? 'border-b-2 border-dashed border-emerald-500/60' : ''
                }`}
              >
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onOpenTeam(s.team.id)}
                    className="flex items-center gap-2.5 text-left cursor-pointer group"
                  >
                    <span
                      className={`w-5 h-5 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center shrink-0 tabular-nums ${
                        s.qualified
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-ink-secondary'
                      }`}
                    >
                      {s.position}
                    </span>
                    <TeamCrest team={s.team} size="sm" />
                    <div className="min-w-0">
                      <div className="font-bold text-ink group-hover:underline truncate flex items-center gap-1.5">
                        {s.team.name}
                        {s.qualified && (
                          <span
                            title="Currently in Top 2 Semi-Final spot"
                            className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 text-[9px] font-extrabold"
                          >
                            SF
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-ink-muted">{s.team.zone}</div>
                    </div>
                  </button>
                </td>
                <td className="text-center px-2 py-3 tabular-nums font-medium text-ink-secondary">{s.played}</td>
                <td className="text-center px-2 py-3 tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                  {s.won}
                </td>
                <td className="text-center px-2 py-3 tabular-nums text-ink-secondary">{s.lost}</td>
                <td className="text-center px-2 py-3 tabular-nums text-ink-muted hidden sm:table-cell">{s.tied}</td>
                <td className="text-center px-2 py-3 tabular-nums text-ink-muted hidden sm:table-cell">{s.noResult}</td>
                <td className="text-right px-2 py-3 tabular-nums font-extrabold text-sm text-ink">{s.points}</td>
                <td
                  className={`text-right px-2 py-3 tabular-nums font-semibold ${
                    s.nrr > 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : s.nrr < 0
                        ? 'text-[#B82A25] dark:text-red-400'
                        : 'text-ink-muted'
                  }`}
                >
                  {s.nrr >= 0 ? `+${s.nrr.toFixed(3)}` : s.nrr.toFixed(3)}
                </td>
                <td className="px-4 py-3 hidden md:table-cell">
                  <div className="flex items-center justify-end gap-1">
                    {s.form.length === 0 ? (
                      <span className="text-ink-muted text-[10px]">—</span>
                    ) : (
                      s.form.map((f, i) => (
                        <span
                          key={i}
                          className={`w-5 h-5 rounded-full text-[9px] font-extrabold inline-flex items-center justify-center ${
                            f === 'W'
                              ? 'bg-emerald-600 text-white'
                              : f === 'L'
                                ? 'bg-[#B82A25] text-white'
                                : 'bg-slate-400 text-white'
                          }`}
                        >
                          {f}
                        </span>
                      ))
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </div>
    </div>
  );
};

export const PointsTableView: React.FC<PointsTableViewProps> = ({ matches, teams, onOpenTeam }) => {
  const groupA = useMemo(() => computeStandings(matches, teams, 'A'), [matches, teams]);
  const groupB = useMemo(() => computeStandings(matches, teams, 'B'), [matches, teams]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-ink">
            Points Table
          </h1>
          <p className="text-xs sm:text-sm text-ink-secondary">
            Live standings automatically calculated from completed match results &amp; ICC Net Run Rate
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
          <Trophy className="w-4 h-4 text-[#D49E2A]" />
          2 Groups × 5 Teams · Top 2 advance to Semi-Finals
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5">
        <GroupTableCard
          title="GROUP A"
          subtitle="5 Teams · Single Round-Robin (10 Group Matches)"
          accentClass="bg-gradient-to-r from-[#081B2E] to-[#163A5F]"
          standings={groupA}
          onOpenTeam={onOpenTeam}
        />

        <GroupTableCard
          title="GROUP B"
          subtitle="5 Teams · Single Round-Robin (10 Group Matches)"
          accentClass="bg-gradient-to-r from-[#2D1B4E] to-[#4C2A85]"
          standings={groupB}
          onOpenTeam={onOpenTeam}
        />
      </div>

      {/* Qualification & Rules Footer Card */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#D49E2A] shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-ink mb-1">Points System</h4>
            <p className="text-ink-secondary leading-relaxed">
              Win = <strong>2 pts</strong>, Tie / No Result = <strong>1 pt</strong>, Loss = <strong>0 pts</strong>. Each team plays the other 4 teams in its group once.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-ink mb-1">Knockout Qualification</h4>
            <p className="text-ink-secondary leading-relaxed">
              Top 2 teams (dashed cutoff line) qualify for Semi-Finals: <strong>SF1 (A1 vs B2)</strong> and <strong>SF2 (B1 vs A2)</strong>.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Trophy className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-ink mb-1">NRR Tie-Breaker</h4>
            <p className="text-ink-secondary leading-relaxed">
              NRR = (Runs Scored ÷ Overs Faced) − (Runs Conceded ÷ Overs Bowled). Full 20 overs apply if a side is bowled out.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
