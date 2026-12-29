import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, ChevronRight, MapPin, Shield, User } from 'lucide-react';
import { Match, Team } from '../types/cricket';
import { computeStandings, computeTournamentStats, getTeamById } from '../utils/cricketMath';
import { TeamCrest } from './TeamCrest';

interface TeamsViewProps {
  teams: Team[];
  matches: Match[];
  selectedTeamId?: string;
  onSelectTeam: (teamId?: string) => void;
  onOpenMatch: (matchId: string) => void;
}

export const TeamsView: React.FC<TeamsViewProps> = ({
  teams,
  matches,
  selectedTeamId,
  onSelectTeam,
  onOpenMatch,
}) => {
  const [groupTab, setGroupTab] = useState<'all' | 'A' | 'B'>('all');

  const standingsA = useMemo(() => computeStandings(matches, teams, 'A'), [matches, teams]);
  const standingsB = useMemo(() => computeStandings(matches, teams, 'B'), [matches, teams]);
  const allStandings = useMemo(() => [...standingsA, ...standingsB], [standingsA, standingsB]);
  const playerStats = useMemo(() => computeTournamentStats(matches, teams), [matches, teams]);

  const activeTeam = selectedTeamId ? getTeamById(teams, selectedTeamId) : undefined;

  if (activeTeam) {
    const teamStanding = allStandings.find((s) => s.team.id === activeTeam.id);
    const teamMatches = matches.filter((m) => m.teamAId === activeTeam.id || m.teamBId === activeTeam.id);
    const teamPlayers = playerStats.filter((p) => p.team.id === activeTeam.id);
    const captain = activeTeam.players.find((p) => p.isCaptain);

    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onSelectTeam(undefined)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-secondary hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to All 10 Teams
        </button>

        {/* Team Profile Hero */}
        <div
          className="rounded-2xl p-5 sm:p-7 text-white shadow-sm relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${activeTeam.primaryColor} 0%, #051322 100%)`,
          }}
        >
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <TeamCrest team={activeTeam} size="xl" />
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
                    Group {activeTeam.group}
                  </span>
                  {teamStanding?.qualified && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/90 text-[10px] font-bold uppercase">
                      Rank #{teamStanding.position} · SF Spot
                    </span>
                  )}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide">{activeTeam.name}</h1>
                <p className="text-xs sm:text-sm text-white/80 italic mt-0.5">{activeTeam.tagline}</p>
                <div className="flex flex-wrap items-center gap-4 mt-2.5 text-xs text-white/90">
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-[#F7DC88]" /> {activeTeam.zone}</span>
                  <span className="flex items-center gap-1"><Award className="w-3.5 h-3.5 text-[#F7DC88]" /> Capt: {captain?.name}</span>
                  <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-[#F7DC88]" /> Coach: {activeTeam.coach}</span>
                </div>
              </div>
            </div>

            {teamStanding && (
              <div className="grid grid-cols-4 gap-2 sm:gap-3 bg-white/10 backdrop-blur-xs rounded-xl p-3 text-center shrink-0">
                <div>
                  <div className="font-display text-2xl font-extrabold tabular-nums">{teamStanding.played}</div>
                  <div className="text-[10px] uppercase text-white/75">Played</div>
                </div>
                <div>
                  <div className="font-display text-2xl font-extrabold tabular-nums text-emerald-300">{teamStanding.won}</div>
                  <div className="text-[10px] uppercase text-white/75">Won</div>
                </div>
                <div>
                  <div className="font-display text-2xl font-extrabold tabular-nums text-[#F7DC88]">{teamStanding.points}</div>
                  <div className="text-[10px] uppercase text-white/75">Pts</div>
                </div>
                <div>
                  <div className="font-display text-2xl font-extrabold tabular-nums">
                    {teamStanding.nrr >= 0 ? `+${teamStanding.nrr.toFixed(2)}` : teamStanding.nrr.toFixed(2)}
                  </div>
                  <div className="text-[10px] uppercase text-white/75">NRR</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Squad Table */}
        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Squad &amp; Tournament Stats ({activeTeam.players.length} Players)</h2>
            <Shield className="w-4 h-4 text-[#D49E2A]" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[11px] font-bold uppercase text-ink-muted border-b border-[var(--border-subtle)]">
                  <th className="text-left px-4 py-2.5">Player</th>
                  <th className="text-left px-2 py-2.5">Role</th>
                  <th className="text-right px-2 py-2.5">M</th>
                  <th className="text-right px-2 py-2.5">Runs</th>
                  <th className="text-right px-2 py-2.5">SR</th>
                  <th className="text-right px-2 py-2.5">Wkts</th>
                  <th className="text-right px-4 py-2.5">Eco</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {teamPlayers.map((st) => (
                  <tr key={st.player.id} className="hover:bg-[var(--bg-surface-hover)]">
                    <td className="px-4 py-2.5">
                      <div className="font-bold text-ink">
                        <span className="text-ink-muted font-medium mr-1.5 tabular-nums">#{st.player.jerseyNumber}</span>
                        {st.player.name}
                        {st.player.isCaptain && (
                          <span className="ml-1.5 px-1 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 text-[9px] font-extrabold">C</span>
                        )}
                        {st.player.isWicketKeeper && (
                          <span className="ml-1 px-1 rounded bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200 text-[9px] font-extrabold">WK</span>
                        )}
                      </div>
                      <div className="text-[10px] text-ink-muted">
                        {st.player.battingStyle} · {st.player.bowlingStyle}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-ink-secondary">{st.player.role}</td>
                    <td className="text-right px-2 py-2.5 tabular-nums text-ink-secondary">{st.matches}</td>
                    <td className="text-right px-2 py-2.5 tabular-nums font-bold text-ink">{st.runs}</td>
                    <td className="text-right px-2 py-2.5 tabular-nums text-ink-secondary">
                      {st.ballsFaced > 0 ? st.strikeRate.toFixed(1) : '—'}
                    </td>
                    <td className="text-right px-2 py-2.5 tabular-nums font-bold text-[#B82A25] dark:text-red-400">
                      {st.wickets}
                    </td>
                    <td className="text-right px-4 py-2.5 tabular-nums text-ink-secondary">
                      {st.ballsBowled > 0 ? st.economy.toFixed(2) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Team Fixtures */}
        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)]">
            <h2 className="text-sm font-bold text-ink">Group Matches ({teamMatches.length})</h2>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {teamMatches.map((m) => {
              const oppId = m.teamAId === activeTeam.id ? m.teamBId : m.teamAId;
              const opp = getTeamById(teams, oppId);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMatch(m.id)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface-hover)] text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[11px] font-bold text-ink-muted w-8">M{m.matchNumber}</span>
                    <TeamCrest team={opp} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-ink truncate">vs {opp?.name}</div>
                      <div className="text-[11px] text-ink-muted">{m.date} · {m.timeLabel}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        m.status === 'live'
                          ? 'bg-[#B82A25] text-white'
                          : m.status === 'completed'
                            ? m.winnerId === activeTeam.id
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-sky-900/50 dark:text-sky-300'
                      }`}
                    >
                      {m.status === 'live' ? 'Live' : m.status === 'completed' ? (m.winnerId === activeTeam.id ? 'Won' : 'Lost') : 'Upcoming'}
                    </span>
                    <ChevronRight className="w-4 h-4 text-ink-muted" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const visibleTeams = groupTab === 'all' ? teams : teams.filter((t) => t.group === groupTab);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-ink">
            Teams &amp; Squads
          </h1>
          <p className="text-xs sm:text-sm text-ink-secondary">
            {teams.length === 0
              ? 'No teams added yet. Sign in to Admin to create teams and add members.'
              : `${teams.length} ${teams.length === 1 ? 'team' : 'teams'} across Group A and Group B`}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'A', 'B'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroupTab(g)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                groupTab === g
                  ? 'bg-[#081B2E] text-white border-[#081B2E] dark:bg-[#D49E2A] dark:text-[#081B2E] dark:border-[#D49E2A]'
                  : 'bg-[var(--bg-surface)] text-ink-secondary border-[var(--border-subtle)]'
              }`}
            >
              {g === 'all' ? `All (${teams.length})` : `Group ${g} (${teams.filter((t) => t.group === g).length})`}
            </button>
          ))}
        </div>
      </div>

      {visibleTeams.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center text-sm text-ink-muted">
          No teams added here yet.
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleTeams.map((team) => {
          const standing = allStandings.find((s) => s.team.id === team.id);
          const captain = team.players.find((p) => p.isCaptain);
          return (
            <button
              key={team.id}
              type="button"
              onClick={() => onSelectTeam(team.id)}
              className="surface-card rounded-2xl overflow-hidden text-left hover:shadow-md transition-all group cursor-pointer flex flex-col"
            >
              <div
                className="p-4 text-white flex items-center justify-between gap-3"
                style={{
                  background: `linear-gradient(135deg, ${team.primaryColor} 0%, ${team.primaryColor}CC 100%)`,
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <TeamCrest team={team} size="lg" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/20">
                      Group {team.group}
                    </span>
                    <h3 className="font-display text-xl font-extrabold tracking-wide truncate mt-0.5">
                      {team.name}
                    </h3>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-white/75 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="text-xs text-ink-secondary space-y-1">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Captain</span>
                    <span className="font-bold text-ink">{captain?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Zone</span>
                    <span className="font-semibold text-ink">{team.zone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Squad Size</span>
                    <span className="font-semibold text-ink">{team.players.length} Players</span>
                  </div>
                </div>

                {standing && (
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink-muted">
                      Rank <strong className="text-ink">#{standing.position}</strong> · {standing.won}W {standing.lost}L
                    </span>
                    <span className="font-extrabold text-ink tabular-nums">{standing.points} pts</span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
      )}
    </div>
  );
};
