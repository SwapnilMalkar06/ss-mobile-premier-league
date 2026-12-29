import React, { useMemo, useState } from 'react';
import { Calendar, ChevronRight, Clock, Filter, MapPin } from 'lucide-react';
import { Match, Team } from '../types/cricket';
import { computeInnings, getMatchEquationText, getTeamById } from '../utils/cricketMath';
import { TeamCrest } from './TeamCrest';

interface ScheduleViewProps {
  matches: Match[];
  teams: Team[];
  onOpenMatch: (matchId: string) => void;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({ matches, teams, onOpenMatch }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'completed' | 'upcoming' | 'knockouts'>('all');
  const [groupFilter, setGroupFilter] = useState<'all' | 'A' | 'B'>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return matches.filter((m) => {
      if (statusFilter === 'knockouts') {
        if (m.group) return false;
      } else if (statusFilter !== 'all' && m.status !== statusFilter) {
        return false;
      }
      if (groupFilter !== 'all' && m.group !== groupFilter) return false;
      if (teamFilter !== 'all' && m.teamAId !== teamFilter && m.teamBId !== teamFilter) return false;
      return true;
    });
  }, [matches, statusFilter, groupFilter, teamFilter]);

  const counts = {
    all: matches.length,
    live: matches.filter((m) => m.status === 'live').length,
    completed: matches.filter((m) => m.status === 'completed').length,
    upcoming: matches.filter((m) => m.status === 'upcoming').length,
    knockouts: matches.filter((m) => !m.group).length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-ink">
            Fixtures &amp; Results
          </h1>
          <p className="text-xs sm:text-sm text-ink-secondary">
            {matches.length === 0
              ? 'No matches scheduled yet. Sign in to Admin to create matches.'
              : `${matches.length} ${matches.length === 1 ? 'match' : 'matches'} scheduled across Group A, Group B & Knockouts`}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <Calendar className="w-4 h-4 text-[#D49E2A]" />
          SS Mobile Premier League 2026
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="surface-card rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              ['all', 'All'],
              ['live', 'Live'],
              ['completed', 'Results'],
              ['upcoming', 'Upcoming'],
              ['knockouts', 'Knockouts'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors flex items-center gap-1.5 ${
                statusFilter === id
                  ? 'bg-[#081B2E] text-white border-[#081B2E] dark:bg-[#D49E2A] dark:text-[#081B2E] dark:border-[#D49E2A]'
                  : 'bg-[var(--bg-surface-muted)] text-ink-secondary border-[var(--border-subtle)] hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              {id === 'live' && counts.live > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-live-dot" />
              )}
              {label}
              <span className="opacity-70 text-[10px]">({counts[id]})</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-3.5 h-3.5 text-ink-muted hidden sm:block" />
          <select
            aria-label="Filter by group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as 'all' | 'A' | 'B')}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink cursor-pointer"
          >
            <option value="all">All Groups</option>
            <option value="A">Group A</option>
            <option value="B">Group B</option>
          </select>

          <select
            aria-label="Filter by team"
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink cursor-pointer"
          >
            <option value="all">All 10 Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (Grp {t.group})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Match Grid */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center text-sm text-ink-muted">
          No matches found for the selected filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((m) => {
            const teamA = getTeamById(teams, m.teamAId);
            const teamB = getTeamById(teams, m.teamBId);
            const inn1 = m.innings[0] ? computeInnings(m.innings[0], teams) : null;
            const inn2 = m.innings[1] ? computeInnings(m.innings[1], teams) : null;

            const scoreText = (tid: string) => {
              if (inn1 && inn1.innings.battingTeamId === tid)
                return { main: `${inn1.runs}/${inn1.wickets}`, ov: `(${inn1.oversDisplay})` };
              if (inn2 && inn2.innings.battingTeamId === tid)
                return { main: `${inn2.runs}/${inn2.wickets}`, ov: `(${inn2.oversDisplay})` };
              return null;
            };

            const sA = scoreText(m.teamAId);
            const sB = scoreText(m.teamBId);
            const eq = getMatchEquationText(m, teams);

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onOpenMatch(m.id)}
                className={`surface-card rounded-2xl p-4 text-left hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between ${
                  m.status === 'live' ? 'ring-1 ring-[#B82A25]/50 border-[#B82A25]/60' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <span className="text-ink-muted">M{m.matchNumber}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          !m.group
                            ? 'bg-[#D49E2A]/20 text-[#9A6B11] dark:text-[#F7DC88]'
                            : m.group === 'A'
                              ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-sky-300'
                              : 'bg-purple-50 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                        }`}
                      >
                        {m.stage}
                      </span>
                    </div>
                    {m.status === 'live' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#B82A25] text-white text-[10px] font-extrabold uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-live-dot" /> Live
                      </span>
                    ) : m.status === 'completed' ? (
                      <span className="text-[10px] font-bold uppercase text-ink-muted">Result</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-sky-400">
                        <Clock className="w-3 h-3" /> {m.date} · {m.timeLabel}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamCrest team={teamA} fallbackCode={m.placeholderA} size="sm" />
                        <span className={`text-sm font-bold truncate ${m.winnerId === m.teamAId ? 'text-ink' : 'text-ink-secondary'}`}>
                          {teamA?.name ?? m.placeholderA}
                        </span>
                      </div>
                      {sA ? (
                        <div className="tabular-nums text-right">
                          <span className={`font-display text-lg font-extrabold ${m.winnerId === m.teamAId ? 'text-ink' : 'text-ink-secondary'}`}>
                            {sA.main}
                          </span>
                          <span className="text-[11px] text-ink-muted ml-1">{sA.ov}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamCrest team={teamB} fallbackCode={m.placeholderB} size="sm" />
                        <span className={`text-sm font-bold truncate ${m.winnerId === m.teamBId ? 'text-ink' : 'text-ink-secondary'}`}>
                          {teamB?.name ?? m.placeholderB}
                        </span>
                      </div>
                      {sB ? (
                        <div className="tabular-nums text-right">
                          <span className={`font-display text-lg font-extrabold ${m.winnerId === m.teamBId ? 'text-ink' : 'text-ink-secondary'}`}>
                            {sB.main}
                          </span>
                          <span className="text-[11px] text-ink-muted ml-1">{sB.ov}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold truncate ${m.status === 'live' ? 'text-[#B82A25] dark:text-amber-300' : 'text-ink-secondary'}`}>
                      {eq}
                    </p>
                    <p className="text-[10px] text-ink-muted flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-2.5 h-2.5 shrink-0" /> {m.venue}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
