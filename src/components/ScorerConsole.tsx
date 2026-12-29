import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarPlus,
  Check,
  ExternalLink,
  KeyRound,
  LogOut,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Undo2,
  Users,
} from 'lucide-react';
import { CreateMatchInput, RoundRobinOptions, ScoreBallInput } from '../services/matchStore';
import { Match, Player, Team, WicketType } from '../types/cricket';
import { getAdminSessionUser, updateAdminCredentials } from '../utils/adminAuth';
import { computeInnings, getPlayerById, getTeamById } from '../utils/cricketMath';
import { MatchDesignerPanel } from './MatchDesignerPanel';
import { BallPill, TeamCrest } from './TeamCrest';
import { TeamManagerPanel } from './TeamManagerPanel';

interface ScorerConsoleProps {
  matches: Match[];
  teams: Team[];
  autoSimulate: boolean;
  onToggleSimulate: () => void;
  onUpdateTeam: (teamId: string, patch: Partial<Omit<Team, 'id'>>) => void;
  onUpdatePlayer: (teamId: string, playerId: string, patch: Partial<Omit<Player, 'id'>>) => void;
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
  onResetDemo: () => void;
  onOpenMatch: (matchId: string) => void;
  onLogout: () => void;
}

type AdminTab = 'scorer' | 'teams' | 'fixtures';

export const ScorerConsole: React.FC<ScorerConsoleProps> = ({
  matches,
  teams,
  autoSimulate,
  onToggleSimulate,
  onUpdateTeam,
  onUpdatePlayer,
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
  onResetDemo,
  onOpenMatch,
  onLogout,
}) => {
  const [adminTab, setAdminTab] = useState<AdminTab>('scorer');
  const [showSecurity, setShowSecurity] = useState(false);
  const [currPass, setCurrPass] = useState('');
  const [newUser, setNewUser] = useState(getAdminSessionUser() ?? 'admin');
  const [newPass, setNewPass] = useState('');
  const [secMsg, setSecMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const defaultMatch = matches.find((m) => m.status === 'live') ?? matches.find((m) => m.status === 'upcoming') ?? matches[0];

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
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B82A25] dark:text-amber-300 mb-0.5">
            <Radio className="w-3.5 h-3.5" /> Tournament Admin &amp; Scorer Desk
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-ink">
            {adminTab === 'scorer'
              ? 'Ball-by-Ball Live Scorer'
              : adminTab === 'teams'
                ? 'Manage Teams, Names & Logos'
                : 'Match Designer & Fixture Arrangement'}
          </h1>
          <p className="text-xs text-ink-secondary">
            {adminTab === 'scorer'
              ? 'Every tap instantly updates the public dashboard, scorecard, commentary, NRR & stats across open tabs.'
              : adminTab === 'teams'
                ? 'Rename any team, upload custom team logos, change brand colors, move teams between Group A & B, and edit squads.'
                : 'Create custom matchups between any teams, rearrange fixture order, edit dates/venues, or auto-generate a balanced round-robin.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSimulate}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
              autoSimulate
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-[var(--bg-surface)] text-ink border-[var(--border-subtle)] hover:bg-[var(--bg-surface-hover)]'
            }`}
          >
            {autoSimulate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {autoSimulate ? 'Pause Auto-Sim' : 'Auto-Sim Demo'}
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink-secondary hover:text-ink cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Data
          </button>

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

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#B82A25] text-white hover:bg-[#9E201D] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Log Out
          </button>
        </div>
      </div>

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
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#081B2E] text-white text-xs font-bold cursor-pointer">
              Update Login Credentials
            </button>
          </div>
        </form>
      )}

      {/* Admin Sub-Navigation Tabs */}
      <div className="surface-card rounded-2xl p-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'scorer', label: 'Live Scorer', icon: Radio },
            { id: 'teams', label: 'Teams & Logos (10)', icon: Users },
            { id: 'fixtures', label: 'Match Designer', icon: CalendarPlus },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = adminTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setAdminTab(item.id)}
              className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-[#081B2E] text-[#F7DC88] shadow-xs dark:bg-[#D49E2A] dark:text-[#081B2E]'
                  : 'bg-transparent text-ink-secondary hover:text-ink hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {adminTab === 'teams' && (
        <TeamManagerPanel
          teams={teams}
          onUpdateTeam={onUpdateTeam}
          onUpdatePlayer={onUpdatePlayer}
        />
      )}

      {adminTab === 'fixtures' && (
        <MatchDesignerPanel
          teams={teams}
          matches={matches}
          onCreateMatch={onCreateMatch}
          onUpdateMatch={onUpdateMatch}
          onDeleteMatch={onDeleteMatch}
          onMoveMatch={onMoveMatch}
          onGenerateRoundRobin={onGenerateRoundRobin}
        />
      )}

      {adminTab === 'scorer' && (
      <>
      {/* Match Picker */}
      <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <label htmlFor="scorer-match-select" className="text-xs font-bold text-ink-muted shrink-0">
            Select Match:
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
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#081B2E] text-white text-xs font-bold hover:bg-[#163A5F] cursor-pointer shrink-0"
          >
            View Audience Dashboard <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Upcoming Match Starter */}
      {match && match.status === 'upcoming' && (
        <div className="surface-card rounded-2xl p-6 max-w-lg mx-auto text-center space-y-4">
          <h3 className="text-base font-bold text-ink">Start Live Scoring</h3>
          <p className="text-xs text-ink-secondary">
            Record the toss result to begin the 1st innings immediately.
          </p>
          <div className="grid grid-cols-2 gap-3 text-left">
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Toss Winner</label>
              <select
                value={tossWinner || match.tossWinnerId || match.teamAId}
                onChange={(e) => setTossWinner(e.target.value)}
                className="w-full text-xs font-bold px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
              >
                <option value={match.teamAId}>{getTeamById(teams, match.teamAId)?.name}</option>
                <option value={match.teamBId}>{getTeamById(teams, match.teamBId)?.name}</option>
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
        </div>
      )}

      {/* Active Scorer Keypad */}
      {match && currentInn && comp && match.status === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Score & Buttons */}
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
                  className="px-6 py-2.5 rounded-xl bg-[#D49E2A] text-[#081B2E] text-sm font-extrabold hover:bg-[#ECC356] cursor-pointer"
                >
                  Start 2nd Innings ({bowlTeam?.name} Chase)
                </button>
              </div>
            ) : (
              <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Record Delivery Runs
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {[0, 1, 2, 3].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onRecordBall(match.id, { runsOffBat: r })}
                      className="h-14 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:bg-[var(--bg-surface-hover)] text-xl font-extrabold text-ink tabular-nums cursor-pointer active:scale-95 transition-transform"
                    >
                      {r}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onRecordBall(match.id, { runsOffBat: 4 })}
                    className="h-14 rounded-xl bg-[#0E6B46] hover:bg-[#0A5437] text-white text-xl font-extrabold cursor-pointer active:scale-95 transition-transform"
                  >
                    4
                  </button>
                  <button
                    type="button"
                    onClick={() => onRecordBall(match.id, { runsOffBat: 6 })}
                    className="h-14 rounded-xl bg-[#D49E2A] hover:bg-[#B3811C] text-[#081B2E] text-xl font-extrabold cursor-pointer active:scale-95 transition-transform"
                  >
                    6
                  </button>
                </div>

                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted pt-1">
                  Extras &amp; Wicket
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onRecordBall(match.id, { runsOffBat: 0, extraRuns: 1, extraType: 'wide' })}
                    className="h-12 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-sm font-extrabold cursor-pointer active:scale-95"
                  >
                    Wide (+1)
                  </button>
                  <button
                    type="button"
                    onClick={() => onRecordBall(match.id, { runsOffBat: 0, extraRuns: 1, extraType: 'noball' })}
                    className="h-12 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-sm font-extrabold cursor-pointer active:scale-95"
                  >
                    No Ball
                  </button>
                  <button
                    type="button"
                    onClick={() => onRecordBall(match.id, { runsOffBat: 0, extraRuns: 1, extraType: 'legbye' })}
                    className="h-12 rounded-xl border border-sky-300 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200 text-sm font-extrabold cursor-pointer active:scale-95"
                  >
                    Leg Bye
                  </button>
                  <button
                    type="button"
                    onClick={() => onRecordBall(match.id, { runsOffBat: 0, extraRuns: 1, extraType: 'bye' })}
                    className="h-12 rounded-xl border border-sky-300 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200 text-sm font-extrabold cursor-pointer active:scale-95"
                  >
                    Bye
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowWicketModal(true)}
                    className="col-span-2 sm:col-span-1 h-12 rounded-xl bg-[#B82A25] hover:bg-[#9E201D] text-white text-sm font-extrabold cursor-pointer active:scale-95"
                  >
                    WICKET!
                  </button>
                </div>

                {/* Inline Wicket Confirmation */}
                {showWicketModal && (
                  <div className="mt-3 p-4 rounded-xl border-2 border-[#B82A25] bg-red-50/70 dark:bg-red-950/30 space-y-3">
                    <div className="text-xs font-extrabold text-[#B82A25] dark:text-red-300 uppercase tracking-wider">
                      Confirm Dismissal — {striker?.name}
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
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setShowWicketModal(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-ink-secondary cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmWicket}
                        className="px-4 py-1.5 rounded-lg bg-[#B82A25] text-white text-xs font-extrabold cursor-pointer"
                      >
                        Record Wicket
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Panel: On-Field Controls & Recent Balls */}
          <div className="space-y-4">
            <div className="surface-card rounded-2xl p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-ink">On-Field Players</h4>
                <button
                  type="button"
                  onClick={() => onSwapStrike(match.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] font-semibold text-ink hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  <ArrowLeftRight className="w-3 h-3" /> Swap Strike
                </button>
              </div>
              <div className="space-y-2">
                <div className="p-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                  <div className="text-[10px] font-bold uppercase text-[#B3811C] dark:text-[#F7DC88]">Striker *</div>
                  <div className="font-bold text-ink mt-0.5">{striker?.name ?? '—'}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                  <div className="text-[10px] font-bold uppercase text-ink-muted">Non-Striker</div>
                  <div className="font-bold text-ink mt-0.5">{nonStriker?.name ?? '—'}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                  <label className="block text-[10px] font-bold uppercase text-ink-muted mb-1">
                    Current Bowler
                  </label>
                  <select
                    value={bowler?.id ?? ''}
                    onChange={(e) => onSetBowler(match.id, e.target.value)}
                    className="w-full text-xs font-bold px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                  >
                    {bowlTeam?.players.map((pl) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.name} ({pl.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="surface-card rounded-2xl p-4 space-y-2.5">
              <h4 className="text-xs font-bold text-ink">Last 12 Balls</h4>
              <div className="flex flex-wrap gap-1.5">
                {recentBalls.map((ev) => (
                  <BallPill key={ev.id} label={ev.label} isWicket={ev.isWicket} extraType={ev.extraType} />
                ))}
              </div>
            </div>

            <div className="rounded-xl p-3.5 bg-blue-50 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-800/60 text-[11px] text-blue-900 dark:text-sky-200 leading-relaxed">
              <strong>Live Sync Tip:</strong> Updates sync instantly in this browser and across open tabs via BroadcastChannel. To broadcast globally from one scorer&apos;s phone to thousands of fans, connect this store to Supabase Realtime or Firebase.
            </div>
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
      </>
      )}
    </div>
  );
};
