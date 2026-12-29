import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  CalendarPlus,
  Check,
  Edit3,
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
}

const STAGES: MatchStage[] = ['Group A', 'Group B', 'Semi-Final 1', 'Semi-Final 2', 'Final'];

export const MatchDesignerPanel: React.FC<MatchDesignerPanelProps> = ({
  teams,
  matches,
  onCreateMatch,
  onUpdateMatch,
  onDeleteMatch,
  onMoveMatch,
  onGenerateRoundRobin,
}) => {
  // New match builder state
  const groupATeams = teams.filter((t) => t.group === 'A');
  const groupBTeams = teams.filter((t) => t.group === 'B');
  const [stage, setStage] = useState<MatchStage>('Group A');
  const [teamAId, setTeamAId] = useState(groupATeams[0]?.id ?? teams[0]?.id ?? '');
  const [teamBId, setTeamBId] = useState(groupATeams[1]?.id ?? teams[1]?.id ?? '');
  const [date, setDate] = useState('2027-01-05');
  const [timeLabel, setTimeLabel] = useState('7:00 PM IST');
  const [venue, setVenue] = useState(TOURNAMENT_INFO.venues[0]);
  const [oversPerSide, setOversPerSide] = useState(20);
  const [feedback, setFeedback] = useState('');

  // Auto Round-Robin generator state
  const [showGenerator, setShowGenerator] = useState(false);
  const [confirmGen, setConfirmGen] = useState(false);
  const [rrStartDate, setRrStartDate] = useState('2027-01-01');
  const [rrOvers, setRrOvers] = useState(20);
  const [rrAfternoon, setRrAfternoon] = useState('3:30 PM IST');
  const [rrEvening, setRrEvening] = useState('7:30 PM IST');
  const [rrVenueA, setRrVenueA] = useState(TOURNAMENT_INFO.venues[0]);
  const [rrVenueB, setRrVenueB] = useState(TOURNAMENT_INFO.venues[1]);

  // Inline match editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<Match>>({});
  const [listFilter, setListFilter] = useState<'all' | 'upcoming' | 'A' | 'B' | 'knockouts'>('all');

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 2600);
  };

  const handleStageChange = (nextStage: MatchStage) => {
    setStage(nextStage);
    if (nextStage === 'Group A' && groupATeams.length >= 2) {
      setTeamAId(groupATeams[0].id);
      setTeamBId(groupATeams[1].id);
    } else if (nextStage === 'Group B' && groupBTeams.length >= 2) {
      setTeamAId(groupBTeams[0].id);
      setTeamBId(groupBTeams[1].id);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamAId || !teamBId || teamAId === teamBId) return;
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
    flash(`Scheduled: ${a?.shortName} vs ${b?.shortName} (${stage}) on ${date}!`);
  };

  const startEdit = (m: Match) => {
    setEditingId(m.id);
    setEditDraft({
      teamAId: m.teamAId,
      teamBId: m.teamBId,
      stage: m.stage,
      date: m.date,
      timeLabel: m.timeLabel,
      venue: m.venue,
      oversPerSide: m.oversPerSide,
      placeholderA: m.placeholderA,
      placeholderB: m.placeholderB,
    });
  };

  const saveEdit = () => {
    if (!editingId) return;
    if (editDraft.teamAId && editDraft.teamBId && editDraft.teamAId === editDraft.teamBId) return;
    onUpdateMatch(editingId, editDraft);
    setEditingId(null);
    flash('Match fixture updated!');
  };

  const teamMatchCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of teams) counts.set(t.id, 0);
    for (const m of matches) {
      if (m.group && m.teamAId) counts.set(m.teamAId, (counts.get(m.teamAId) ?? 0) + 1);
      if (m.group && m.teamBId) counts.set(m.teamBId, (counts.get(m.teamBId) ?? 0) + 1);
    }
    return counts;
  }, [teams, matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (listFilter === 'upcoming') return m.status === 'upcoming';
      if (listFilter === 'A') return m.group === 'A';
      if (listFilter === 'B') return m.group === 'B';
      if (listFilter === 'knockouts') return !m.group;
      return true;
    });
  }, [matches, listFilter]);

  const teamAPreview = getTeamById(teams, teamAId);
  const teamBPreview = getTeamById(teams, teamBId);
  const isCrossGroup =
    (stage === 'Group A' || stage === 'Group B') &&
    teamAPreview &&
    teamBPreview &&
    teamAPreview.group !== teamBPreview.group;

  return (
    <div className="space-y-5">
      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4" /> {feedback}
        </div>
      )}

      {/* Design a New Match Card */}
      <form onSubmit={handleCreate} className="surface-card rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3 bg-[#081B2E] text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarPlus className="w-4 h-4 text-[#F7DC88]" />
            <h3 className="text-sm font-extrabold tracking-wide">Design New Match</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowGenerator((s) => !s);
              setConfirmGen(false);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#D49E2A]/20 border border-[#D49E2A]/50 text-[#F7DC88] text-[11px] font-bold hover:bg-[#D49E2A]/30 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" /> Auto-Arrange Full Round-Robin
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Visual Matchup Selector */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-3">
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Team A</label>
              <div className="flex items-center gap-2">
                <TeamCrest team={teamAPreview} size="md" />
                <select
                  value={teamAId}
                  onChange={(e) => setTeamAId(e.target.value)}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <optgroup label="Group A">
                    {groupATeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortName})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Group B">
                    {groupBTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortName})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setTeamAId(teamBId);
                setTeamBId(teamAId);
              }}
              title="Swap Team A & Team B"
              className="mx-auto md:mb-1 p-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] hover:bg-[var(--bg-surface-hover)] text-ink-secondary cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Team B</label>
              <div className="flex items-center gap-2">
                <select
                  value={teamBId}
                  onChange={(e) => setTeamBId(e.target.value)}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <optgroup label="Group A">
                    {groupATeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortName})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Group B">
                    {groupBTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortName})
                      </option>
                    ))}
                  </optgroup>
                </select>
                <TeamCrest team={teamBPreview} size="md" />
              </div>
            </div>
          </div>

          {teamAId === teamBId && (
            <p className="text-xs font-bold text-[#B82A25] dark:text-red-400">
              Please select two different teams for the match.
            </p>
          )}
          {isCrossGroup && (
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              Note: {teamAPreview.shortName} (Group {teamAPreview.group}) and {teamBPreview.shortName} (Group {teamBPreview.group}) are in different groups — you can still schedule it as a special match or switch stage to Knockouts.
            </p>
          )}

          {/* Stage, Date, Time, Venue, Overs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Stage / Group</label>
              <select
                value={stage}
                onChange={(e) => handleStageChange(e.target.value as MatchStage)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-bold cursor-pointer"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Start Time</label>
              <input
                type="text"
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
                placeholder="7:00 PM IST"
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Overs / Side</label>
              <select
                value={oversPerSide}
                onChange={(e) => setOversPerSide(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-bold cursor-pointer"
              >
                {[6, 8, 10, 12, 15, 20].map((ov) => (
                  <option key={ov} value={ov}>{ov} Overs</option>
                ))}
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Venue</label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={teamAId === teamBId}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#D49E2A] text-[#081B2E] text-xs font-extrabold hover:bg-[#ECC356] disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Match to Schedule
            </button>
          </div>
        </div>
      </form>

      {/* Auto Round-Robin Generator Card */}
      {showGenerator && (
        <div className="surface-card rounded-2xl p-4 sm:p-5 border-2 border-[#D49E2A]/60 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold text-ink flex items-center gap-1.5">
                <Shuffle className="w-4 h-4 text-[#D49E2A]" />
                Auto-Arrange Balanced 23-Match Schedule
              </h4>
              <p className="text-xs text-ink-secondary mt-0.5">
                Uses your current Group A ({groupATeams.length} teams) &amp; Group B ({groupBTeams.length} teams) assignments to build a fresh round-robin (every team plays every other team in its group once) plus Semi-Finals &amp; Final.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGenerator(false)}
              className="p-1 text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Start Date</label>
              <input
                type="date"
                value={rrStartDate}
                onChange={(e) => setRrStartDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Overs / Side</label>
              <select
                value={rrOvers}
                onChange={(e) => setRrOvers(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-bold"
              >
                {[6, 8, 10, 12, 15, 20].map((ov) => (
                  <option key={ov} value={ov}>{ov} Overs</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Match 1 Time</label>
              <input
                type="text"
                value={rrAfternoon}
                onChange={(e) => setRrAfternoon(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Match 2 Time</label>
              <input
                type="text"
                value={rrEvening}
                onChange={(e) => setRrEvening(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Venue A (Group A / Final)</label>
              <input
                type="text"
                value={rrVenueA}
                onChange={(e) => setRrVenueA(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-ink-muted mb-1">Venue B (Group B / SF2)</label>
              <input
                type="text"
                value={rrVenueB}
                onChange={(e) => setRrVenueB(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {!confirmGen ? (
              <button
                type="button"
                onClick={() => setConfirmGen(true)}
                className="px-4 py-2 rounded-xl bg-[#081B2E] text-white text-xs font-bold hover:bg-[#163A5F] cursor-pointer"
              >
                Generate Fresh Tournament Schedule
              </button>
            ) : (
              <>
                <span className="text-xs font-semibold text-[#B82A25] dark:text-amber-300">
                  Replaces current match list with fresh upcoming fixtures. Sure?
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmGen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-ink-secondary cursor-pointer"
                >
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
                    setConfirmGen(false);
                    setShowGenerator(false);
                    flash('Generated fresh balanced round-robin schedule + knockouts!');
                  }}
                  className="px-4 py-1.5 rounded-lg bg-[#B82A25] text-white text-xs font-extrabold cursor-pointer"
                >
                  Yes, Replace Schedule
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Team Match Balance Strip */}
      <div className="surface-card rounded-2xl p-4 space-y-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Group Stage Matches Scheduled per Team
        </div>
        <div className="flex flex-wrap gap-2">
          {teams.map((t) => {
            const count = teamMatchCounts.get(t.id) ?? 0;
            return (
              <div
                key={t.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-[11px]"
              >
                <TeamCrest team={t} size="xs" />
                <span className="font-bold text-ink">{t.shortName}</span>
                <span className="text-ink-muted">(G{t.group})</span>
                <span
                  className={`font-extrabold tabular-nums ${
                    count === 4 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Existing Fixtures Editor List */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-ink">
            Arrange &amp; Edit Matches ({filteredMatches.length})
          </h3>
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                ['all', 'All'],
                ['upcoming', 'Upcoming'],
                ['A', 'Group A'],
                ['B', 'Group B'],
                ['knockouts', 'Knockouts'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setListFilter(id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                  listFilter === id
                    ? 'bg-[#081B2E] text-white border-[#081B2E] dark:bg-[#D49E2A] dark:text-[#081B2E] dark:border-[#D49E2A]'
                    : 'bg-[var(--bg-surface)] text-ink-secondary border-[var(--border-subtle)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {filteredMatches.map((m) => {
            const a = getTeamById(teams, m.teamAId);
            const b = getTeamById(teams, m.teamBId);
            const isEditing = editingId === m.id;
            const globalIdx = matches.findIndex((x) => x.id === m.id);

            return (
              <div key={m.id} className="p-3 sm:px-4 hover:bg-[var(--bg-surface-hover)]/60">
                {!isEditing ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 text-center text-[11px] font-extrabold text-ink-muted tabular-nums shrink-0">
                        M{m.matchNumber}
                      </span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <TeamCrest team={a} fallbackCode={m.placeholderA} size="xs" />
                        <span className="text-xs font-bold text-ink truncate">
                          {a?.shortName ?? m.placeholderA ?? 'TBD'}
                        </span>
                        <span className="text-[10px] font-bold text-ink-muted px-0.5">vs</span>
                        <TeamCrest team={b} fallbackCode={m.placeholderB} size="xs" />
                        <span className="text-xs font-bold text-ink truncate">
                          {b?.shortName ?? m.placeholderB ?? 'TBD'}
                        </span>
                      </div>
                      <span
                        className={`hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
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

                    <div className="flex items-center gap-2 ml-auto">
                      <span className="text-[11px] text-ink-muted hidden md:inline tabular-nums">
                        {m.date} · {m.timeLabel} · {m.oversPerSide}ov
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                          m.status === 'live'
                            ? 'bg-[#B82A25] text-white'
                            : m.status === 'completed'
                              ? 'bg-slate-200 dark:bg-slate-700 text-ink-secondary'
                              : 'bg-blue-100 text-blue-800 dark:bg-sky-900/50 dark:text-sky-300'
                        }`}
                      >
                        {m.status}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onMoveMatch(m.id, 'up')}
                          disabled={globalIdx === 0}
                          title="Move earlier in schedule"
                          className="p-1 rounded border border-[var(--border-subtle)] text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveMatch(m.id, 'down')}
                          disabled={globalIdx === matches.length - 1}
                          title="Move later in schedule"
                          className="p-1 rounded border border-[var(--border-subtle)] text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(m)}
                          title="Edit teams, date, venue or stage"
                          className="p-1.5 rounded border border-[var(--border-subtle)] text-ink hover:bg-[var(--bg-surface)] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {m.status === 'upcoming' && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteMatch(m.id);
                              flash(`Removed Match ${m.matchNumber}`);
                            }}
                            title="Delete upcoming match"
                            className="p-1.5 rounded border border-red-200 dark:border-red-900 text-[#B82A25] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[#D49E2A]/60 space-y-3 text-xs">
                    <div className="font-bold text-ink">
                      Editing Match {m.matchNumber} ({m.status})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-ink-muted mb-0.5">Team A</label>
                        <select
                          disabled={m.status !== 'upcoming'}
                          value={editDraft.teamAId ?? ''}
                          onChange={(e) => setEditDraft((d) => ({ ...d, teamAId: e.target.value }))}
                          className="w-full px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-bold disabled:opacity-60"
                        >
                          <option value="">— Placeholder ({m.placeholderA ?? 'TBD'}) —</option>
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>{t.name} (Grp {t.group})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-ink-muted mb-0.5">Team B</label>
                        <select
                          disabled={m.status !== 'upcoming'}
                          value={editDraft.teamBId ?? ''}
                          onChange={(e) => setEditDraft((d) => ({ ...d, teamBId: e.target.value }))}
                          className="w-full px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-bold disabled:opacity-60"
                        >
                          <option value="">— Placeholder ({m.placeholderB ?? 'TBD'}) —</option>
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>{t.name} (Grp {t.group})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-ink-muted mb-0.5">Stage</label>
                        <select
                          value={editDraft.stage ?? m.stage}
                          onChange={(e) => setEditDraft((d) => ({ ...d, stage: e.target.value as MatchStage }))}
                          className="w-full px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-bold"
                        >
                          {STAGES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-ink-muted mb-0.5">Date</label>
                        <input
                          type="date"
                          value={editDraft.date ?? ''}
                          onChange={(e) => setEditDraft((d) => ({ ...d, date: e.target.value }))}
                          className="w-full px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-ink-muted mb-0.5">Time</label>
                        <input
                          type="text"
                          value={editDraft.timeLabel ?? ''}
                          onChange={(e) => setEditDraft((d) => ({ ...d, timeLabel: e.target.value }))}
                          className="w-full px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-ink-muted mb-0.5">Venue</label>
                        <input
                          type="text"
                          value={editDraft.venue ?? ''}
                          onChange={(e) => setEditDraft((d) => ({ ...d, venue: e.target.value }))}
                          className="w-full px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-ink-secondary cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="px-4 py-1.5 rounded-lg bg-[#D49E2A] text-[#081B2E] text-xs font-extrabold cursor-pointer"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
