import React, { useMemo, useState } from 'react';
import { Award, Check, ChevronDown, ChevronUp, Clock, MapPin, Share2 } from 'lucide-react';
import { AppRoute, Match, Team } from '../types/cricket';
import {
  computeInnings,
  computeWinProbability,
  getMatchEquationText,
  getPlayerById,
  getTeamById,
} from '../utils/cricketMath';
import { WormChart } from './MatchCharts';
import { BallPill, TeamCrest } from './TeamCrest';

interface LiveMatchDashboardProps {
  match: Match;
  teams: Team[];
  onNavigate: (route: AppRoute, id?: string) => void;
}

type SimpleTab = 'summary' | 'scorecard' | 'overs';

export const LiveMatchDashboard: React.FC<LiveMatchDashboardProps> = ({
  match,
  teams,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<SimpleTab>(match.status === 'completed' ? 'scorecard' : 'summary');
  const [commentaryFilter, setCommentaryFilter] = useState<'all' | 'wickets' | 'boundaries'>('all');
  const [commentaryInnings, setCommentaryInnings] = useState<number>(Math.max(1, match.innings.length));
  const [openInnings, setOpenInnings] = useState<Record<number, boolean>>({ 1: true, 2: true });
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    setActiveTab(match.status === 'completed' ? 'scorecard' : 'summary');
    setCommentaryInnings(Math.max(1, match.innings.length));
  }, [match.id, match.status, match.innings.length]);

  const teamA = getTeamById(teams, match.teamAId);
  const teamB = getTeamById(teams, match.teamBId);

  const inn1 = useMemo(
    () => (match.innings[0] ? computeInnings(match.innings[0], teams) : undefined),
    [match.innings, teams]
  );
  const inn2 = useMemo(
    () => (match.innings[1] ? computeInnings(match.innings[1], teams) : undefined),
    [match.innings, teams]
  );
  const activeInn = inn2 ?? inn1;
  const inn1Team = inn1 ? getTeamById(teams, inn1.innings.battingTeamId) : undefined;
  const inn2Team = inn2 ? getTeamById(teams, inn2.innings.battingTeamId) : undefined;

  const winProb = useMemo(() => computeWinProbability(match, teams), [match, teams]);
  const equation = getMatchEquationText(match, teams);
  const pom = getPlayerById(teams, match.playerOfMatchId);

  const scoreFor = (teamId: string) => {
    if (inn1 && inn1.innings.battingTeamId === teamId) {
      return { main: `${inn1.runs}/${inn1.wickets}`, sub: `(${inn1.oversDisplay})`, active: !inn2 && match.status === 'live' };
    }
    if (inn2 && inn2.innings.battingTeamId === teamId) {
      return { main: `${inn2.runs}/${inn2.wickets}`, sub: `(${inn2.oversDisplay})`, active: match.status === 'live' };
    }
    return match.status === 'upcoming'
      ? { main: '—', sub: match.timeLabel, active: false }
      : { main: 'Yet to bat', sub: '', active: false };
  };

  const scoreA = scoreFor(match.teamAId);
  const scoreB = scoreFor(match.teamBId);
  const recentOvers = activeInn ? activeInn.overSummaries.slice(-2) : [];
  const lastBallId = activeInn?.innings.events[activeInn.innings.events.length - 1]?.id;

  const striker = activeInn?.batters.find((b) => b.isOnStrike) ?? activeInn?.batters.find((b) => b.isActive);
  const nonStriker = activeInn?.batters.find((b) => b.isActive && b.playerId !== striker?.playerId);
  const activeBowler = activeInn?.bowlers.find((b) => b.isCurrent) ?? activeInn?.bowlers[activeInn.bowlers.length - 1];

  const crr = activeInn?.runRate ?? 0;
  const rrr =
    match.status === 'live' && inn1 && inn2
      ? Math.max(0, ((inn1.runs + 1 - inn2.runs) / Math.max(1, match.oversPerSide * 6 - inn2.legalBalls)) * 6)
      : null;

  const handleShare = async () => {
    const text = `${teamA?.shortName ?? match.placeholderA} ${scoreA.main} vs ${teamB?.shortName ?? match.placeholderB} ${scoreB.main} — ${equation}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const commInn = commentaryInnings === 1 ? inn1 : inn2 ?? inn1;
  const filteredOvers = useMemo(() => {
    if (!commInn) return [];
    return [...commInn.overSummaries]
      .reverse()
      .map((ov) => ({
        ...ov,
        events: [...ov.events].reverse().filter((ev) => {
          if (commentaryFilter === 'wickets') return ev.isWicket;
          if (commentaryFilter === 'boundaries') return ev.runsOffBat === 4 || ev.runsOffBat === 6;
          return true;
        }),
      }))
      .filter((ov) => ov.events.length > 0);
  }, [commInn, commentaryFilter]);

  return (
    <div className="space-y-4">
      {/* Clean Google-Style Live Score Card */}
      <section className="surface-card rounded-2xl overflow-hidden shadow-xs">
        {/* Top bar */}
        <div className="px-4 sm:px-6 py-3 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            {match.status === 'live' ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#B82A25] text-white font-bold text-[10px] uppercase tracking-wider shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-live-dot" /> Live
              </span>
            ) : match.status === 'completed' ? (
              <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-ink font-bold text-[10px] uppercase shrink-0">
                Final
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 dark:bg-sky-900/60 text-blue-800 dark:text-sky-200 font-bold text-[10px] uppercase shrink-0">
                <Clock className="w-3 h-3" /> Upcoming
              </span>
            )}
            <span className="font-bold text-ink truncate">
              Match {match.matchNumber} · {match.stage}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-ink-muted truncate">
              <MapPin className="w-3 h-3 shrink-0" /> {match.venue}
            </span>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--border-subtle)] text-xs font-semibold text-ink-secondary hover:text-ink cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Share'}
          </button>
        </div>

        {/* Scores */}
        <div className="px-4 sm:px-6 pt-5 pb-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
            {/* Team A */}
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left min-w-0">
              <TeamCrest team={teamA} fallbackCode={match.placeholderA} size="xl" />
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => teamA && onNavigate('teams', teamA.id)}
                  className="text-sm sm:text-lg font-extrabold text-ink hover:underline cursor-pointer truncate block max-w-full"
                >
                  {teamA?.name ?? match.placeholderA ?? 'TBD'}
                </button>
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2 mt-0.5">
                  <span className={`font-display text-3xl sm:text-4xl font-extrabold tabular-nums leading-none ${scoreA.active ? 'text-[#081B2E] dark:text-[#F7DC88]' : 'text-ink'}`}>
                    {scoreA.main}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-ink-muted tabular-nums">{scoreA.sub}</span>
                </div>
              </div>
            </div>

            <div className="text-center px-1">
              <div className="text-[11px] font-bold uppercase tracking-widest text-ink-muted">
                {match.status === 'upcoming' ? 'VS' : `${match.oversPerSide} OV`}
              </div>
              <div className="text-[10px] text-ink-muted mt-0.5">{match.date}</div>
            </div>

            {/* Team B */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 sm:gap-4 text-center sm:text-right min-w-0">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => teamB && onNavigate('teams', teamB.id)}
                  className="text-sm sm:text-lg font-extrabold text-ink hover:underline cursor-pointer truncate block max-w-full sm:ml-auto"
                >
                  {teamB?.name ?? match.placeholderB ?? 'TBD'}
                </button>
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-end sm:gap-2 mt-0.5">
                  <span className="hidden sm:inline text-xs sm:text-sm font-semibold text-ink-muted tabular-nums">{scoreB.sub}</span>
                  <span className={`font-display text-3xl sm:text-4xl font-extrabold tabular-nums leading-none ${scoreB.active ? 'text-[#081B2E] dark:text-[#F7DC88]' : 'text-ink'}`}>
                    {scoreB.main}
                  </span>
                  <span className="sm:hidden text-xs font-semibold text-ink-muted tabular-nums">{scoreB.sub}</span>
                </div>
              </div>
              <TeamCrest team={teamB} fallbackCode={match.placeholderB} size="xl" />
            </div>
          </div>

          {/* Equation & Rate */}
          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className={`text-sm font-bold ${match.status === 'live' ? 'text-[#B82A25] dark:text-amber-300' : 'text-ink'}`}>
              {equation}
            </p>
            {match.status === 'live' && activeInn && (
              <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                <span className="text-ink-secondary">CRR <strong className="text-ink">{crr.toFixed(2)}</strong></span>
                {rrr !== null && (
                  <span className="text-ink-secondary">· RRR <strong className="text-ink">{rrr.toFixed(2)}</strong></span>
                )}
              </div>
            )}
          </div>

          {/* Compact Win Probability Bar */}
          {match.status !== 'completed' && teamA && teamB && (
            <div className="mt-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className="flex items-center gap-1.5 text-ink">
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: teamA.primaryColor }} />
                  {teamA.shortName} <span className="tabular-nums font-extrabold">{winProb.teamA}%</span>
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Win %</span>
                <span className="flex items-center gap-1.5 text-ink">
                  <span className="tabular-nums font-extrabold">{winProb.teamB}%</span> {teamB.shortName}
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: teamB.primaryColor }} />
                </span>
              </div>
              <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
                <div className="h-full transition-all duration-700" style={{ width: `${winProb.teamA}%`, backgroundColor: teamA.primaryColor }} />
                <div className="h-full transition-all duration-700" style={{ width: `${winProb.teamB}%`, backgroundColor: teamB.primaryColor }} />
              </div>
            </div>
          )}

          {/* Player of the Match */}
          {match.status === 'completed' && pom && (
            <div className="mt-3 text-xs text-ink-secondary flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#D49E2A]" />
              Player of the Match: <strong className="text-ink">{pom.name}</strong>
            </div>
          )}

          {/* Recent Balls */}
          {activeInn && recentOvers.length > 0 && match.status === 'live' && (
            <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-x-4 gap-y-2">
              {[...recentOvers].reverse().map((ov, idx) => (
                <div
                  key={ov.overNumber}
                  className={`flex items-center gap-1.5 ${idx > 0 ? 'sm:pl-4 sm:border-l sm:border-[var(--border-subtle)]' : ''}`}
                >
                  <span className="text-[11px] font-bold text-ink-muted mr-0.5 whitespace-nowrap">
                    {ov.isComplete ? `Ov ${ov.overNumber}` : 'This Over'}
                  </span>
                  {ov.events.map((ev) => (
                    <BallPill
                      key={ev.id}
                      label={ev.label}
                      isWicket={ev.isWicket}
                      extraType={ev.extraType}
                      highlight={ev.id === lastBallId}
                    />
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Simple 3-Tab Switcher */}
        <div className="border-t border-[var(--border-subtle)] grid grid-cols-3 text-center">
          {(
            [
              ['summary', 'Summary'],
              ['scorecard', 'Scorecard'],
              ['overs', 'Overs'],
            ] as const
          ).map(([id, label]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative py-3 text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  active ? 'text-[#081B2E] dark:text-[#F7DC88]' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {label}
                {active && <span className="absolute bottom-0 left-6 right-6 h-0.5 rounded-full bg-[#D49E2A]" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* SUMMARY TAB */}
      {activeTab === 'summary' && (
        <div className="space-y-4">
          {activeInn && match.status !== 'upcoming' ? (
            <div className="surface-card rounded-2xl overflow-hidden">
              <div className="px-4 py-2.5 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] flex items-center justify-between text-xs">
                <span className="font-bold text-ink">{match.status === 'live' ? 'Current Players' : 'Key Performers'}</span>
                {activeInn.currentPartnership && (
                  <span className="text-ink-secondary tabular-nums">
                    Partnership: <strong className="text-ink">{activeInn.currentPartnership.runs} ({activeInn.currentPartnership.balls})</strong>
                  </span>
                )}
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-[11px] font-semibold text-ink-muted border-b border-[var(--border-subtle)]">
                    <th className="text-left px-4 py-2">Batter</th>
                    <th className="text-right px-2 py-2">R</th>
                    <th className="text-right px-2 py-2">B</th>
                    <th className="text-right px-2 py-2">4s</th>
                    <th className="text-right px-2 py-2">6s</th>
                    <th className="text-right px-4 py-2">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {[striker, nonStriker].filter(Boolean).map((b) => {
                    if (!b) return null;
                    return (
                      <tr key={b.playerId}>
                        <td className="px-4 py-2.5 font-bold text-ink">
                          {getPlayerById(teams, b.playerId)?.name}
                          {b.isOnStrike && <span className="ml-1 text-[#D49E2A] font-extrabold">*</span>}
                        </td>
                        <td className="text-right px-2 py-2.5 font-extrabold text-sm text-ink tabular-nums">{b.runs}</td>
                        <td className="text-right px-2 py-2.5 text-ink-secondary tabular-nums">{b.balls}</td>
                        <td className="text-right px-2 py-2.5 text-ink-secondary tabular-nums">{b.fours}</td>
                        <td className="text-right px-2 py-2.5 text-ink-secondary tabular-nums">{b.sixes}</td>
                        <td className="text-right px-4 py-2.5 text-ink-secondary tabular-nums">{b.strikeRate.toFixed(1)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {activeBowler && (
                <table className="w-full text-xs border-t border-[var(--border-subtle)]">
                  <thead>
                    <tr className="text-[11px] font-semibold text-ink-muted border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]">
                      <th className="text-left px-4 py-2">Bowler</th>
                      <th className="text-right px-2 py-2">O</th>
                      <th className="text-right px-2 py-2">M</th>
                      <th className="text-right px-2 py-2">R</th>
                      <th className="text-right px-2 py-2">W</th>
                      <th className="text-right px-4 py-2">ECO</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-ink">{getPlayerById(teams, activeBowler.playerId)?.name}</td>
                      <td className="text-right px-2 py-2.5 text-ink-secondary tabular-nums">{activeBowler.oversDisplay}</td>
                      <td className="text-right px-2 py-2.5 text-ink-secondary tabular-nums">{activeBowler.maidens}</td>
                      <td className="text-right px-2 py-2.5 text-ink-secondary tabular-nums">{activeBowler.runsConceded}</td>
                      <td className="text-right px-2 py-2.5 font-extrabold text-sm text-[#B82A25] dark:text-red-400 tabular-nums">{activeBowler.wickets}</td>
                      <td className="text-right px-4 py-2.5 text-ink-secondary tabular-nums">{activeBowler.economy.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-6 text-center text-sm text-ink-secondary">
              Match starts {match.date} at {match.timeLabel} · {match.venue}.
            </div>
          )}

          {inn1 && (
            <div className="surface-card rounded-2xl p-4 sm:p-5">
              <WormChart inn1={inn1} inn2={inn2} team1={inn1Team} team2={inn2Team} maxOvers={match.oversPerSide} />
            </div>
          )}
        </div>
      )}

      {/* SCORECARD TAB */}
      {activeTab === 'scorecard' && (
        <div className="space-y-4">
          {!inn1 ? (
            <div className="surface-card rounded-2xl p-8 text-center text-sm text-ink-muted">
              Scorecard appears once play begins.
            </div>
          ) : (
            [inn1, inn2].filter(Boolean).map((comp) => {
              if (!comp) return null;
              const batTeam = getTeamById(teams, comp.innings.battingTeamId);
              const isOpen = openInnings[comp.innings.inningNumber] ?? true;

              return (
                <div key={comp.innings.inningNumber} className="surface-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenInnings((prev) => ({ ...prev, [comp.innings.inningNumber]: !isOpen }))}
                    className="w-full px-4 py-3 bg-[#081B2E] text-white flex items-center justify-between cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <TeamCrest team={batTeam} size="sm" />
                      <span className="text-sm font-bold">{batTeam?.name} Innings</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-2xl font-extrabold tabular-nums text-[#F7DC88]">
                        {comp.runs}/{comp.wickets}
                      </span>
                      <span className="text-xs text-slate-300 tabular-nums">({comp.oversDisplay})</span>
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </button>

                  {isOpen && (
                    <div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase text-ink-muted">
                              <th className="text-left px-4 py-2 min-w-[180px]">Batter</th>
                              <th className="text-right px-2 py-2">R</th>
                              <th className="text-right px-2 py-2">B</th>
                              <th className="text-right px-2 py-2">4s</th>
                              <th className="text-right px-2 py-2">6s</th>
                              <th className="text-right px-4 py-2">SR</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)]">
                            {comp.batters.map((b) => {
                              const pl = getPlayerById(teams, b.playerId);
                              return (
                                <tr key={b.playerId}>
                                  <td className="px-4 py-2">
                                    <div className="font-bold text-ink">
                                      {pl?.name}
                                      {b.isOnStrike && <span className="ml-1 text-[#D49E2A]">*</span>}
                                    </div>
                                    <div className="text-[10px] text-ink-muted">
                                      {b.isOut ? b.dismissalText : b.isActive ? 'batting' : 'not out'}
                                    </div>
                                  </td>
                                  <td className="text-right px-2 py-2 font-extrabold text-ink tabular-nums">{b.runs}</td>
                                  <td className="text-right px-2 py-2 text-ink-secondary tabular-nums">{b.balls}</td>
                                  <td className="text-right px-2 py-2 text-ink-secondary tabular-nums">{b.fours}</td>
                                  <td className="text-right px-2 py-2 text-ink-secondary tabular-nums">{b.sixes}</td>
                                  <td className="text-right px-4 py-2 text-ink-secondary tabular-nums">{b.strikeRate.toFixed(1)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="px-4 py-2 bg-[var(--bg-surface-muted)] border-t border-[var(--border-subtle)] flex flex-wrap justify-between text-xs">
                        <span className="text-ink-secondary">
                          Extras: <strong className="text-ink tabular-nums">{comp.extras.total}</strong>{' '}
                          (w {comp.extras.wides}, nb {comp.extras.noBalls}, lb {comp.extras.legByes}, b {comp.extras.byes})
                        </span>
                        <span className="font-extrabold text-ink tabular-nums">
                          Total: {comp.runs}/{comp.wickets} ({comp.oversDisplay} Ov)
                        </span>
                      </div>

                      {comp.fallOfWickets.length > 0 && (
                        <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] text-[11px] text-ink-secondary">
                          <strong className="text-ink mr-1.5">Fall of wickets:</strong>
                          {comp.fallOfWickets
                            .map((f) => `${f.wicketNumber}-${f.score} (${getPlayerById(teams, f.playerId)?.shortName}, ${f.oversDisplay})`)
                            .join(' · ')}
                        </div>
                      )}

                      <div className="overflow-x-auto border-t border-[var(--border-subtle)]">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase text-ink-muted">
                              <th className="text-left px-4 py-2 min-w-[160px]">Bowler</th>
                              <th className="text-right px-2 py-2">O</th>
                              <th className="text-right px-2 py-2">M</th>
                              <th className="text-right px-2 py-2">R</th>
                              <th className="text-right px-2 py-2">W</th>
                              <th className="text-right px-4 py-2">ECO</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)]">
                            {comp.bowlers.map((bw) => (
                              <tr key={bw.playerId}>
                                <td className="px-4 py-2 font-bold text-ink">{getPlayerById(teams, bw.playerId)?.name}</td>
                                <td className="text-right px-2 py-2 text-ink-secondary tabular-nums">{bw.oversDisplay}</td>
                                <td className="text-right px-2 py-2 text-ink-secondary tabular-nums">{bw.maidens}</td>
                                <td className="text-right px-2 py-2 text-ink-secondary tabular-nums">{bw.runsConceded}</td>
                                <td className="text-right px-2 py-2 font-extrabold text-[#B82A25] dark:text-red-400 tabular-nums">{bw.wickets}</td>
                                <td className="text-right px-4 py-2 text-ink-secondary tabular-nums">{bw.economy.toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* OVERS TAB */}
      {activeTab === 'overs' && (
        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="p-3 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {inn1 && (
                <button
                  type="button"
                  onClick={() => setCommentaryInnings(1)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    commentaryInnings === 1 ? 'bg-[#081B2E] text-white' : 'bg-[var(--bg-surface)] text-ink-secondary border border-[var(--border-subtle)]'
                  }`}
                >
                  {inn1Team?.shortName} Innings
                </button>
              )}
              {inn2 && (
                <button
                  type="button"
                  onClick={() => setCommentaryInnings(2)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    commentaryInnings === 2 ? 'bg-[#081B2E] text-white' : 'bg-[var(--bg-surface)] text-ink-secondary border border-[var(--border-subtle)]'
                  }`}
                >
                  {inn2Team?.shortName} Innings
                </button>
              )}
            </div>
            <div className="flex items-center gap-1">
              {(['all', 'wickets', 'boundaries'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setCommentaryFilter(f)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize cursor-pointer border ${
                    commentaryFilter === f ? 'bg-[#D49E2A] text-[#081B2E] border-[#D49E2A]' : 'bg-[var(--bg-surface)] text-ink-secondary border-[var(--border-subtle)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredOvers.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">No deliveries yet.</div>
          ) : (
            filteredOvers.map((ov) => (
              <div key={ov.overNumber}>
                <div className="px-4 py-2 bg-slate-100 dark:bg-slate-800/80 border-y border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <span className="font-bold text-ink">
                    {ov.isComplete ? `Over ${ov.overNumber}` : `Over ${ov.overNumber} (Live)`} · {ov.runs} runs
                    <span className="text-ink-secondary font-normal ml-1">({getPlayerById(teams, ov.bowlerId)?.shortName})</span>
                  </span>
                  <span className="font-extrabold text-ink tabular-nums">{ov.totalScoreAfter}/{ov.totalWicketsAfter}</span>
                </div>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {ov.events.map((ev) => (
                    <div key={ev.id} className="px-4 py-2.5 flex items-start gap-3 text-xs">
                      <div className="flex flex-col items-center gap-1 w-9 shrink-0">
                        <span className="text-[10px] font-bold text-ink-muted tabular-nums">{ev.over - 1}.{ev.ballInOver}</span>
                        <BallPill label={ev.label} isWicket={ev.isWicket} extraType={ev.extraType} size="sm" />
                      </div>
                      <p className="text-ink leading-relaxed">{ev.commentary}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
