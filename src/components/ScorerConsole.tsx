import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarPlus,
  Check,
  ExternalLink,
  KeyRound,
  LogOut,
  Radio,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react';
import {
  CreateMatchInput,
  CreatePlayerInput,
  CreateTeamInput,
  RoundRobinOptions,
  ScoreBallInput,
} from '../services/matchStore';
import { Match, Player, Team, WicketType } from '../types/cricket';
import { getAdminSessionUser, updateAdminCredentials } from '../utils/adminAuth';
import { computeInnings, getPlayerById, getTeamById } from '../utils/cricketMath';
import { MatchDesignerPanel } from './MatchDesignerPanel';
import { BallPill, TeamCrest } from './TeamCrest';
import { TeamManagerPanel } from './TeamManagerPanel';

interface ScorerConsoleProps {
  matches: Match[];
  teams: Team[];
  onCreateTeam: (input: CreateTeamInput) => Team;
  onUpdateTeam: (teamId: string, patch: Partial<Omit<Team, 'id'>>) => void;
  onDeleteTeam: (teamId: string) => void;
  onAddPlayer: (teamId: string, input: CreatePlayerInput) => void;
  onUpdatePlayer: (teamId: string, playerId: string, patch: Partial<Omit<Player, 'id'>>) => void;
  onRemovePlayer: (teamId: string, playerId: string) => void;
  onCreateMatch: (input: CreateMatchInput) => void;
  onUpdateMatch: (matchId: string, patch: Partial<Match>) => void;
  onDeleteMatch: (matchId: string) => void;
  onMoveMatch: (matchId: string, direction: 'up' | 'down') => void;
  onGenerateRoundRobin: (options: RoundRobinOptions) => void;
  onRecordBall: (matchId: string, input: ScoreBallInput) => void;
  onUndoBall: (matchId: string) => void;
  onSwapStrike: (matchId: string) => void;
  onSetBowler: (matchId: string, bowlerId: string) => void;
  onBeginNextInnings: (matchId: string) => void;
  onStartUpcoming: (matchId: string, tossWinnerId: string, decision: 'bat' | 'bowl') => void;
  onClearAll: () => void;
  onOpenMatch: (matchId: string) => void;
  onLogout: () => void;
}

type AdminTab = 'teams' | 'fixtures' | 'scorer';

export const ScorerConsole: React.FC<ScorerConsoleProps> = ({
  matches,
  teams,
  onCreateTeam,
  onUpdateTeam,
  onDeleteTeam,
  onAddPlayer,
  onUpdatePlayer,
  onRemovePlayer,
  onCreateMatch,
  onUpdateMatch,
  onDeleteMatch,
  onMoveMatch,
  onGenerateRoundRobin,
  onRecordBall,
  onUndoBall,
  onSwapStrike,
  onSetBowler,
  onBeginNextInnings,
  onStartUpcoming,
  onClearAll,
  onOpenMatch,
  onLogout,
}) => {
  const initialTab: AdminTab = teams.length < 2 ? 'teams' : matches.length === 0 ? 'fixtures' : 'scorer';
  const [adminTab, setAdminTab] = useState<AdminTab>(initialTab);
  const [showSecurity, setShowSecurity] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [currPass, setCurrPass] = useState('');
  const [newUser, setNewUser] = useState(getAdminSessionUser() ?? 'admin');
  const [newPass, setNewPass] = useState('');
  const [secMsg, setSecMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const defaultMatch = matches.find((m) => m.status === 'live') ?? matches.find((m) => m.status === 'upcoming') ?? matches[0];
  const [selectedId, setSelectedId] = useState(defaultMatch?.id ?? '');
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [wicketType, setWicketType] = useState<WicketType>('caught');
  const [fielderName, setFielderName] = useState('');
  const [tossWinner, setTossWinner] = useState('');
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl'>('bat');

  const match = matches.find((m) => m.id === selectedId) ?? defaultMatch;
  const currentInn = match?.innings[match.innings.length - 1];
  const comp = useMemo(() => (currentInn ? computeInnings(currentInn, teams) : undefined), [currentInn, teams]);

  const batTeam = currentInn ? getTeamById(teams, currentInn.battingTeamId) : undefined;
  const bowlTeam = currentInn ? getTeamById(teams, currentInn.bowlingTeamId) : undefined;
  const striker = currentInn ? getPlayerById(teams, currentInn.currentStrikerId) : undefined;
  const nonStriker = currentInn ? getPlayerById(teams, currentInn.currentNonStrikerId) : undefined;
  const bowler = currentInn ? getPlayerById(teams, currentInn.currentBowlerId) : undefined;
  const recentBalls = currentInn ? [...currentInn.events].slice(-12).reverse() : [];

  const handleSaveCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateAdminCredentials(currPass, newUser, newPass);
    if (res.ok) {
      setSecMsg({ type: 'ok', text: 'Admin login updated successfully.' });
      setCurrPass('');
      setNewPass('');
    } else {
      setSecMsg({ type: 'err', text: res.error ?? 'Could not update credentials.' });
    }
  };

  const handleConfirmWicket = () => {
    if (!match) return;
    onRecordBall(match.id, {
      runsOffBat: 0,
      isWicket: true,
      wicketType,
      fielderName: fielderName.trim() || undefined,
    });
    setFielderName('');
    setShowWicketModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-ink">
            Admin Panel
          </h1>
          <p className="text-xs text-ink-secondary">
            Step 1: Add Teams &amp; Members · Step 2: Create Matches · Step 3: Update Live Score
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowSecurity((s) => !s);
              setSecMsg(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink-secondary hover:text-ink cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" /> Password
          </button>

          {(teams.length > 0 || matches.length > 0) &&
            (confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                    setAdminTab('teams');
                  }}
                  className="px-3 py-2 rounded-lg bg-[#B82A25] text-white text-xs font-bold cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-2 text-xs text-ink-muted cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-red-200 dark:border-red-900 text-[#B82A25] dark:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear All
              </button>
            ))}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#081B2E] text-white hover:bg-[#163A5F] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Log Out
          </button>
        </div>
      </div>

      {/* Password Settings */}
      {showSecurity && (
        <form onSubmit={handleSaveCreds} className="surface-card rounded-2xl p-4 sm:p-5 space-y-3 border border-[#D49E2A]/60">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#D49E2A]" /> Change Admin Login
            </h3>
            <button type="button" onClick={() => setShowSecurity(false)} className="text-xs font-bold text-ink-muted cursor-pointer">
              Close
            </button>
          </div>
          {secMsg && (
            <div className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${secMsg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-red-50 text-[#B82A25] dark:bg-red-950/40 dark:text-red-300'}`}>
              {secMsg.type === 'ok' && <Check className="w-3.5 h-3.5" />}
              {secMsg.text}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <input
              type="password"
              required
              placeholder="Current password"
              value={currPass}
              onChange={(e) => setCurrPass(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
            />
            <input
              type="text"
              required
              placeholder="New username"
              value={newUser}
              onChange={(e) => setNewUser(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New password (6+ chars)"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#D49E2A] text-[#081B2E] text-xs font-extrabold cursor-pointer">
              Save New Login
            </button>
          </div>
        </form>
      )}

      {/* 3 Simple Tabs: Teams -> Matches -> Live Score */}
      <div className="surface-card rounded-2xl p-1.5 grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'teams', label: `Teams (${teams.length})`, icon: Users },
            { id: 'fixtures', label: `Matches (${matches.length})`, icon: CalendarPlus },
            { id: 'scorer', label: 'Live Score', icon: Radio },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = adminTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setAdminTab(item.id)}
              className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-[#081B2E] text-[#F7DC88] shadow-xs dark:bg-[#D49E2A] dark:text-[#081B2E]'
                  : 'bg-transparent text-ink-secondary hover:text-ink hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TEAMS TAB */}
      {adminTab === 'teams' && (
        <TeamManagerPanel
          teams={teams}
          onCreateTeam={onCreateTeam}
          onUpdateTeam={onUpdateTeam}
          onDeleteTeam={onDeleteTeam}
          onAddPlayer={onAddPlayer}
          onUpdatePlayer={onUpdatePlayer}
          onRemovePlayer={onRemovePlayer}
        />
      )}

      {/* MATCHES TAB */}
      {adminTab === 'fixtures' && (
        <MatchDesignerPanel
          teams={teams}
          matches={matches}
          onCreateMatch={onCreateMatch}
          onUpdateMatch={onUpdateMatch}
          onDeleteMatch={onDeleteMatch}
          onMoveMatch={onMoveMatch}
          onGenerateRoundRobin={onGenerateRoundRobin}
          onGoToTeams={() => setAdminTab('teams')}
          onScoreMatch={(id) => {
            setSelectedId(id);
            setAdminTab('scorer');
          }}
        />
      )}

      {/* LIVE SCORER TAB */}
      {adminTab === 'scorer' && (
        <>
          {matches.filter((m) => m.teamAId && m.teamBId).length === 0 ? (
            <div className="surface-card rounded-2xl p-10 text-center space-y-3">
              <Radio className="w-9 h-9 text-[#D49E2A] mx-auto" />
              <h3 className="text-base font-extrabold text-ink">No matches ready to score</h3>
              <p className="text-xs sm:text-sm text-ink-secondary max-w-sm mx-auto">
                Add teams and schedule a match first, then return here to start ball-by-ball live scoring.
              </p>
              <button
                type="button"
                onClick={() => setAdminTab(teams.length < 2 ? 'teams' : 'fixtures')}
                className="px-5 py-2.5 rounded-xl bg-[#D49E2A] text-[#081B2E] text-sm font-extrabold cursor-pointer"
              >
                {teams.length < 2 ? 'Add Teams First' : 'Create a Match'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <label htmlFor="scorer-match-select" className="text-xs font-bold text-ink-muted shrink-0">
                    Match:
                  </label>
                  <select
                    id="scorer-match-select"
                    value={match?.id ?? ''}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="flex-1 text-xs sm:text-sm font-bold px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink cursor-pointer"
                  >
                    {matches
                      .filter((m) => m.teamAId && m.teamBId)
                      .map((m) => {
                        const a = getTeamById(teams, m.teamAId);
                        const b = getTeamById(teams, m.teamBId);
                        return (
                          <option key={m.id} value={m.id}>
                            [{m.status.toUpperCase()}] M{m.matchNumber}: {a?.shortName} vs {b?.shortName} ({m.stage})
                          </option>
                        );
                      })}
                  </select>
                </div>

                {match && (
                  <button
                    type="button"
                    onClick={() => onOpenMatch(match.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#081B2E] text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    View Live Score <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {match && match.status === 'upcoming' && (
                <div className="surface-card rounded-2xl p-6 max-w-lg mx-auto text-center space-y-4">
                  <h3 className="text-base font-extrabold text-ink">Start Live Scoring</h3>
                  {(() => {
                    const ta = getTeamById(teams, match.teamAId);
                    const tb = getTeamById(teams, match.teamBId);
                    const needsPlayers = (ta?.players.length ?? 0) < 2 || (tb?.players.length ?? 0) < 2;
                    if (needsPlayers) {
                      return (
                        <div className="space-y-3">
                          <p className="text-xs text-amber-800 dark:text-amber-300 font-semibold">
                            Each team needs at least 2 members added before scoring starts ({ta?.shortName}: {ta?.players.length ?? 0}, {tb?.shortName}: {tb?.players.length ?? 0}).
                          </p>
                          <button
                            type="button"
                            onClick={() => setAdminTab('teams')}
                            className="px-4 py-2 rounded-xl bg-[#081B2E] text-white text-xs font-bold cursor-pointer"
                          >
                            Add Team Members
                          </button>
                        </div>
                      );
                    }
                    return (
                      <>
                        <p className="text-xs text-ink-secondary">
                          Record the toss result to begin the 1st innings.
                        </p>
                        <div className="grid grid-cols-2 gap-3 text-left">
                          <div>
                            <label className="block text-[11px] font-bold text-ink-muted mb-1">Toss Winner</label>
                            <select
                              value={tossWinner || match.tossWinnerId || match.teamAId}
                              onChange={(e) => setTossWinner(e.target.value)}
                              className="w-full text-xs font-bold px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                            >
                              <option value={match.teamAId}>{ta?.name}</option>
                              <option value={match.teamBId}>{tb?.name}</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-ink-muted mb-1">Decision</label>
                            <select
                              value={tossDecision}
                              onChange={(e) => setTossDecision(e.target.value as 'bat' | 'bowl')}
                              className="w-full text-xs font-bold px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                            >
                              <option value="bat">Bat First</option>
                              <option value="bowl">Bowl First</option>
                            </select>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onStartUpcoming(match.id, tossWinner || match.tossWinnerId || match.teamAId, tossDecision)
                          }
                          className="w-full py-2.5 rounded-xl bg-[#D49E2A] text-[#081B2E] text-sm font-extrabold hover:bg-[#ECC356] cursor-pointer"
                        >
                          Go Live &amp; Start Innings 1
                        </button>
                      </>
                    );
                  })()}
                </div>
              )}

              {match && currentInn && comp && match.status === 'live' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 space-y-4">
                    <div className="rounded-2xl bg-[#081B2E] text-white p-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <TeamCrest team={batTeam} size="lg" />
                        <div>
                          <div className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
                            {batTeam?.name} · {currentInn.inningNumber === 1 ? '1st Innings' : '2nd Innings'}
                          </div>
                          <div className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums text-[#F7DC88] leading-none mt-0.5">
                            {comp.runs}/{comp.wickets}{' '}
                            <span className="text-xl text-white/85 font-bold">({comp.oversDisplay})</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right text-xs space-y-1">
                        <div>CRR: <strong className="tabular-nums text-white">{comp.runRate.toFixed(2)}</strong></div>
                        {currentInn.inningNumber === 2 && match.innings[0] && (
                          <div className="text-amber-300 font-bold">
                            Target: {computeInnings(match.innings[0], teams).runs + 1}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => onUndoBall(match.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer mt-1"
                        >
                          <Undo2 className="w-3 h-3" /> Undo Last Ball
                        </button>
                      </div>
                    </div>

                    {currentInn.isCompleted && currentInn.inningNumber === 1 ? (
                      <div className="surface-card rounded-2xl p-6 text-center space-y-3">
                        <h3 className="text-base font-bold text-ink">1st Innings Complete!</h3>
                        <button
                          type="button"
                          onClick={() => onBeginNextInnings(match.id)}
                          className="px-6 py-2.5 rounded-xl bg-[#D49E2A] text-[#081B2E] text-sm font-extrabold cursor-pointer"
                        >
                          Start 2nd Innings ({bowlTeam?.name} Chase)
                        </button>
                      </div>
                    ) : (
                      <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-4">
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                          {[0, 1, 2, 3].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => onRecordBall(match.id, { runsOffBat: r })}
                              className="h-14 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:bg-[var(--bg-surface-hover)] text-xl font-extrabold text-ink tabular-nums cursor-pointer active:scale-95"
                            >
                              {r}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => onRecordBall(match.id, { runsOffBat: 4 })}
                            className="h-14 rounded-xl bg-[#0E6B46] text-white text-xl font-extrabold cursor-pointer active:scale-95"
                          >
                            4
                          </button>
                          <button
                            type="button"
                            onClick={() => onRecordBall(match.id, { runsOffBat: 6 })}
                            className="h-14 rounded-xl bg-[#D49E2A] text-[#081B2E] text-xl font-extrabold cursor-pointer active:scale-95"
                          >
                            6
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                          <button
                            type="button"
                            onClick={() => onRecordBall(match.id, { runsOffBat: 0, extraRuns: 1, extraType: 'wide' })}
                            className="h-12 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-sm font-extrabold cursor-pointer"
                          >
                            Wide (+1)
                          </button>
                          <button
                            type="button"
                            onClick={() => onRecordBall(match.id, { runsOffBat: 0, extraRuns: 1, extraType: 'noball' })}
                            className="h-12 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-sm font-extrabold cursor-pointer"
                          >
                            No Ball
                          </button>
                          <button
                            type="button"
                            onClick={() => onRecordBall(match.id, { runsOffBat: 0, extraRuns: 1, extraType: 'legbye' })}
                            className="h-12 rounded-xl border border-sky-300 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200 text-sm font-extrabold cursor-pointer"
                          >
                            Leg Bye
                          </button>
                          <button
                            type="button"
                            onClick={() => onRecordBall(match.id, { runsOffBat: 0, extraRuns: 1, extraType: 'bye' })}
                            className="h-12 rounded-xl border border-sky-300 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200 text-sm font-extrabold cursor-pointer"
                          >
                            Bye
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowWicketModal(true)}
                            className="col-span-2 sm:col-span-1 h-12 rounded-xl bg-[#B82A25] text-white text-sm font-extrabold cursor-pointer"
                          >
                            WICKET
                          </button>
                        </div>

                        {showWicketModal && (
                          <div className="p-4 rounded-xl border-2 border-[#B82A25] bg-red-50/70 dark:bg-red-950/30 space-y-3">
                            <div className="text-xs font-extrabold text-[#B82A25] dark:text-red-300">
                              Dismissal — {striker?.name}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <select
                                value={wicketType}
                                onChange={(e) => setWicketType(e.target.value as WicketType)}
                                className="text-xs font-bold px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                              >
                                <option value="caught">Caught</option>
                                <option value="bowled">Bowled</option>
                                <option value="lbw">LBW</option>
                                <option value="run out">Run Out</option>
                                <option value="stumped">Stumped</option>
                              </select>
                              <input
                                type="text"
                                placeholder="Fielder name (optional)"
                                value={fielderName}
                                onChange={(e) => setFielderName(e.target.value)}
                                className="text-xs px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                              />
                            </div>
                            <div className="flex justify-end gap-2">
                              <button type="button" onClick={() => setShowWicketModal(false)} className="px-3 py-1.5 text-xs font-bold text-ink-secondary cursor-pointer">
                                Cancel
                              </button>
                              <button type="button" onClick={handleConfirmWicket} className="px-4 py-1.5 rounded-lg bg-[#B82A25] text-white text-xs font-extrabold cursor-pointer">
                                Record Wicket
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="surface-card rounded-2xl p-4 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-ink">On Field</h4>
                        <button
                          type="button"
                          onClick={() => onSwapStrike(match.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] font-semibold text-ink cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3 h-3" /> Swap
                        </button>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[var(--bg-surface-muted)]">
                        <div className="text-[10px] font-bold uppercase text-[#B3811C] dark:text-[#F7DC88]">Striker *</div>
                        <div className="font-bold text-ink">{striker?.name ?? '—'}</div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[var(--bg-surface-muted)]">
                        <div className="text-[10px] font-bold uppercase text-ink-muted">Non-Striker</div>
                        <div className="font-bold text-ink">{nonStriker?.name ?? '—'}</div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[var(--bg-surface-muted)]">
                        <label className="block text-[10px] font-bold uppercase text-ink-muted mb-1">Bowler</label>
                        <select
                          value={bowler?.id ?? ''}
                          onChange={(e) => onSetBowler(match.id, e.target.value)}
                          className="w-full text-xs font-bold px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                        >
                          {bowlTeam?.players.map((pl) => (
                            <option key={pl.id} value={pl.id}>{pl.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {recentBalls.length > 0 && (
                      <div className="surface-card rounded-2xl p-4 space-y-2">
                        <h4 className="text-xs font-bold text-ink">Recent Balls</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {recentBalls.map((ev) => (
                            <BallPill key={ev.id} label={ev.label} isWicket={ev.isWicket} extraType={ev.extraType} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {match && match.status === 'completed' && (
                <div className="surface-card rounded-2xl p-6 text-center space-y-2">
                  <h3 className="text-base font-bold text-ink">Match Completed</h3>
                  <p className="text-sm text-ink-secondary">{match.resultText}</p>
                  <button
                    type="button"
                    onClick={() => onOpenMatch(match.id)}
                    className="mt-2 px-4 py-2 rounded-lg bg-[#081B2E] text-white text-xs font-bold cursor-pointer"
                  >
                    View Final Scorecard
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
