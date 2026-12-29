import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  CalendarPlus,
  Check,
  Edit3,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import { TOURNAMENT_INFO } from '../data/tournamentData';
import { CreateMatchInput, RoundRobinOptions } from '../services/matchStore';
import { Match, MatchStage, Team } from '../types/cricket';
import { getTeamById } from '../utils/cricketMath';
import { TeamCrest } from './TeamCrest';

interface MatchDesignerPanelProps {
  teams: Team[];
  matches: Match[];
  onCreateMatch: (input: CreateMatchInput) => void;
  onUpdateMatch: (matchId: string, patch: Partial<Match>) => void;
  onDeleteMatch: (matchId: string) => void;
  onMoveMatch: (matchId: string, direction: 'up' | 'down') => void;
  onGenerateRoundRobin: (options: RoundRobinOptions) => void;
  onGoToTeams?: () => void;
  onScoreMatch?: (matchId: string) => void;
}

const STAGES: MatchStage[] = ['Group A', 'Group B', 'Semi-Final 1', 'Semi-Final 2', 'Final'];

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const MatchDesignerPanel: React.FC<MatchDesignerPanelProps> = ({
  teams,
  matches,
  onCreateMatch,
  onUpdateMatch,
  onDeleteMatch,
  onMoveMatch,
  onGenerateRoundRobin,
  onGoToTeams,
  onScoreMatch,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [teamAId, setTeamAId] = useState('');
  const [teamBId, setTeamBId] = useState('');
  const [stage, setStage] = useState<MatchStage>('Group A');
  const [date, setDate] = useState(todayISO());
  const [timeLabel, setTimeLabel] = useState('7:00 PM IST');
  const [venue, setVenue] = useState(TOURNAMENT_INFO.venues[0]);
  const [oversPerSide, setOversPerSide] = useState(20);
  const [toast, setToast] = useState('');

  // Auto round-robin modal
  const [rrOpen, setRrOpen] = useState(false);
  const [rrStartDate, setRrStartDate] = useState(todayISO());
  const [rrOvers, setRrOvers] = useState(20);
  const [rrAfternoon, setRrAfternoon] = useState('3:30 PM IST');
  const [rrEvening, setRrEvening] = useState('7:30 PM IST');
  const [rrVenueA, setRrVenueA] = useState(TOURNAMENT_INFO.venues[0]);
  const [rrVenueB, setRrVenueB] = useState(TOURNAMENT_INFO.venues[1]);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2500);
  };

  const openNewMatch = () => {
    setEditingMatch(null);
    setTeamAId(teams[0]?.id ?? '');
    setTeamBId(teams[1]?.id ?? '');
    setStage(teams[0]?.group === 'B' ? 'Group B' : 'Group A');
    setDate(todayISO());
    setTimeLabel('7:00 PM IST');
    setVenue(TOURNAMENT_INFO.venues[0]);
    setOversPerSide(20);
    setModalOpen(true);
  };

  const openEditMatch = (m: Match) => {
    setEditingMatch(m);
    setTeamAId(m.teamAId);
    setTeamBId(m.teamBId);
    setStage(m.stage);
    setDate(m.date);
    setTimeLabel(m.timeLabel);
    setVenue(m.venue);
    setOversPerSide(m.oversPerSide);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (teamAId && teamBId && teamAId === teamBId) return;
    if (editingMatch) {
      onUpdateMatch(editingMatch.id, {
        teamAId,
        teamBId,
        stage,
        date,
        timeLabel,
        venue,
        oversPerSide,
      });
      flash(`Updated Match ${editingMatch.matchNumber}!`);
    } else {
      if (!teamAId || !teamBId) return;
      onCreateMatch({
        teamAId,
        teamBId,
        stage,
        group: stage === 'Group A' ? 'A' : stage === 'Group B' ? 'B' : undefined,
        date,
        timeLabel,
        venue,
        oversPerSide,
      });
      const a = getTeamById(teams, teamAId);
      const b = getTeamById(teams, teamBId);
      flash(`Scheduled ${a?.shortName} vs ${b?.shortName}!`);
    }
    setModalOpen(false);
  };

  const teamCounts = useMemo(() => {
    const map = new Map<string, number>();
    teams.forEach((t) => map.set(t.id, 0));
    matches.forEach((m) => {
      if (m.group && m.teamAId) map.set(m.teamAId, (map.get(m.teamAId) ?? 0) + 1);
      if (m.group && m.teamBId) map.set(m.teamBId, (map.get(m.teamBId) ?? 0) + 1);
    });
    return map;
  }, [teams, matches]);

  const canAutoGenerate =
    teams.filter((t) => t.group === 'A').length >= 2 ||
    teams.filter((t) => t.group === 'B').length >= 2;

  const teamAPreview = getTeamById(teams, teamAId);
  const teamBPreview = getTeamById(teams, teamBId);

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-ink">Match Schedule ({matches.length})</h3>
          <p className="text-xs text-ink-muted">Decide which team plays whom, date, time &amp; overs.</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {canAutoGenerate && (
            <button
              type="button"
              onClick={() => setRrOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:bg-[var(--bg-surface-hover)] text-xs font-bold text-ink cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#D49E2A]" /> Auto-Arrange Groups
            </button>
          )}
          <button
            type="button"
            disabled={teams.length < 2}
            onClick={openNewMatch}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D49E2A] hover:bg-[#ECC356] text-[#081B2E] text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-4 h-4" /> Create Match
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* Not enough teams yet */}
      {teams.length < 2 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <CalendarPlus className="w-10 h-10 text-[#D49E2A] mx-auto" />
          <h3 className="text-base font-extrabold text-ink">Add at least 2 teams first</h3>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-sm mx-auto">
            Create your teams in the <strong>Teams</strong> tab, then come back here to decide matches between them.
          </p>
          {onGoToTeams && (
            <button
              type="button"
              onClick={onGoToTeams}
              className="px-5 py-2.5 rounded-xl bg-[#081B2E] text-white text-sm font-bold cursor-pointer"
            >
              Go to Teams &amp; Add Teams
            </button>
          )}
        </div>
      ) : matches.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <CalendarPlus className="w-10 h-10 text-[#D49E2A] mx-auto" />
          <h3 className="text-base font-extrabold text-ink">No matches scheduled yet</h3>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-md mx-auto">
            Click <strong>Create Match</strong> to manually pick any two teams, or use <strong>Auto-Arrange Groups</strong> to build a balanced round-robin schedule automatically.
          </p>
          <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={openNewMatch}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#D49E2A] text-[#081B2E] text-sm font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create First Match
            </button>
            {canAutoGenerate && (
              <button
                type="button"
                onClick={() => setRrOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#081B2E] text-white text-sm font-bold cursor-pointer"
              >
                <Shuffle className="w-4 h-4" /> Auto-Arrange Groups
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Compact Team Match Counts */}
          <div className="flex flex-wrap gap-1.5">
            {teams.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full surface-card text-[11px]"
              >
                <TeamCrest team={t} size="xs" />
                <strong className="text-ink">{t.shortName}</strong>
                <span className="text-ink-muted tabular-nums">{teamCounts.get(t.id) ?? 0} games</span>
              </span>
            ))}
          </div>

          {/* Match List */}
          <div className="surface-card rounded-2xl overflow-hidden divide-y divide-[var(--border-subtle)]">
            {matches.map((m, idx) => {
              const a = getTeamById(teams, m.teamAId);
              const b = getTeamById(teams, m.teamBId);
              return (
                <div key={m.id} className="p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 text-center text-[11px] font-extrabold text-ink-muted tabular-nums">
                      M{m.matchNumber}
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <TeamCrest team={a} fallbackCode={m.placeholderA} size="sm" />
                      <span className="text-xs sm:text-sm font-bold text-ink truncate">
                        {a?.name ?? m.placeholderA ?? 'TBD'}
                      </span>
                      <span className="text-[10px] font-bold text-ink-muted px-1">vs</span>
                      <TeamCrest team={b} fallbackCode={m.placeholderB} size="sm" />
                      <span className="text-xs sm:text-sm font-bold text-ink truncate">
                        {b?.name ?? m.placeholderB ?? 'TBD'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 ml-auto flex-wrap">
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      {m.stage} · {m.date} · {m.timeLabel} · {m.oversPerSide}ov
                    </span>
                    {onScoreMatch && m.teamAId && m.teamBId && m.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => onScoreMatch(m.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#081B2E] text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Play className="w-3 h-3" /> {m.status === 'live' ? 'Score' : 'Start'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onMoveMatch(m.id, 'up')}
                      disabled={idx === 0}
                      className="p-1 rounded border border-[var(--border-subtle)] text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                      title="Move earlier"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveMatch(m.id, 'down')}
                      disabled={idx === matches.length - 1}
                      className="p-1 rounded border border-[var(--border-subtle)] text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                      title="Move later"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditMatch(m)}
                      className="p-1.5 rounded border border-[var(--border-subtle)] text-ink hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                      title="Edit match"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {m.status === 'upcoming' && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMatch(m.id);
                          flash('Match removed.');
                        }}
                        className="p-1.5 rounded border border-red-200 dark:border-red-900 text-[#B82A25] dark:text-red-400 cursor-pointer"
                        title="Delete match"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* CREATE / EDIT MATCH MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="surface-card rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#081B2E] text-white flex items-center justify-between">
              <h3 className="text-sm font-extrabold">
                {editingMatch ? `Edit Match ${editingMatch.matchNumber}` : 'Create New Match'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-300 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
              {/* Matchup picker */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2.5">
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Team A</label>
                  <div className="flex flex-col items-center gap-2 p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                    <TeamCrest team={teamAPreview} fallbackCode={editingMatch?.placeholderA} size="md" />
                    <select
                      disabled={editingMatch ? editingMatch.status !== 'upcoming' : false}
                      value={teamAId}
                      onChange={(e) => setTeamAId(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-bold text-xs"
                    >
                      {editingMatch && <option value="">TBD ({editingMatch.placeholderA ?? 'Placeholder'})</option>}
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} (G{t.group})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTeamAId(teamBId);
                    setTeamBId(teamAId);
                  }}
                  className="mb-4 p-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink-secondary cursor-pointer"
                  title="Swap teams"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>

                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Team B</label>
                  <div className="flex flex-col items-center gap-2 p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                    <TeamCrest team={teamBPreview} fallbackCode={editingMatch?.placeholderB} size="md" />
                    <select
                      disabled={editingMatch ? editingMatch.status !== 'upcoming' : false}
                      value={teamBId}
                      onChange={(e) => setTeamBId(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-bold text-xs"
                    >
                      {editingMatch && <option value="">TBD ({editingMatch.placeholderB ?? 'Placeholder'})</option>}
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} (G{t.group})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {teamAId && teamBId && teamAId === teamBId && (
                <p className="text-[#B82A25] font-bold">Please pick two different teams.</p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Stage / Group</label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as MatchStage)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-bold"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Overs / Side</label>
                  <select
                    value={oversPerSide}
                    onChange={(e) => setOversPerSide(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-bold"
                  >
                    {[6, 8, 10, 12, 15, 20].map((ov) => (
                      <option key={ov} value={ov}>{ov} Overs</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Time</label>
                  <input
                    type="text"
                    value={timeLabel}
                    onChange={(e) => setTimeLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-bold text-ink-secondary mb-1">Venue / Ground</label>
                  <input
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-bold text-ink-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(teamAId && teamBId && teamAId === teamBId)}
                  className="px-5 py-2 rounded-xl bg-[#D49E2A] hover:bg-[#ECC356] text-[#081B2E] font-extrabold cursor-pointer disabled:opacity-40"
                >
                  {editingMatch ? 'Save Match' : 'Create Match'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AUTO-ARRANGE ROUND-ROBIN MODAL */}
      {rrOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="surface-card rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#081B2E] text-white flex items-center justify-between">
              <h3 className="text-sm font-extrabold">Auto-Arrange Group Matches</h3>
              <button type="button" onClick={() => setRrOpen(false)} className="p-1 text-slate-300 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <p className="text-ink-secondary">
                Automatically creates round-robin matches for every team inside Group A and Group B, plus Semi-Final 1, Semi-Final 2, and Final.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Start Date</label>
                  <input
                    type="date"
                    value={rrStartDate}
                    onChange={(e) => setRrStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Overs / Side</label>
                  <select
                    value={rrOvers}
                    onChange={(e) => setRrOvers(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-bold"
                  >
                    {[6, 8, 10, 12, 15, 20].map((ov) => (
                      <option key={ov} value={ov}>{ov} Overs</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Match 1 Time</label>
                  <input
                    type="text"
                    value={rrAfternoon}
                    onChange={(e) => setRrAfternoon(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Match 2 Time</label>
                  <input
                    type="text"
                    value={rrEvening}
                    onChange={(e) => setRrEvening(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-bold text-ink-secondary mb-1">Ground A</label>
                  <input
                    type="text"
                    value={rrVenueA}
                    onChange={(e) => setRrVenueA(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-bold text-ink-secondary mb-1">Ground B</label>
                  <input
                    type="text"
                    value={rrVenueB}
                    onChange={(e) => setRrVenueB(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button type="button" onClick={() => setRrOpen(false)} className="px-4 py-2 font-bold text-ink-secondary cursor-pointer">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onGenerateRoundRobin({
                      startDate: rrStartDate,
                      oversPerSide: rrOvers,
                      afternoonTime: rrAfternoon,
                      eveningTime: rrEvening,
                      venueA: rrVenueA,
                      venueB: rrVenueB,
                    });
                    setRrOpen(false);
                    flash('Generated balanced tournament schedule!');
                  }}
                  className="px-5 py-2 rounded-xl bg-[#D49E2A] text-[#081B2E] font-extrabold cursor-pointer"
                >
                  Generate Matches
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
