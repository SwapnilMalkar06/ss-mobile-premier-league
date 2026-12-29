import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  ImagePlus,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CreatePlayerInput, CreateTeamInput } from '../services/matchStore';
import { GroupId, Player, PlayerRole, Team } from '../types/cricket';
import { compressLogoImage } from '../utils/imageUtils';
import { TeamCrest } from './TeamCrest';

interface TeamManagerPanelProps {
  teams: Team[];
  onCreateTeam: (input: CreateTeamInput) => Team;
  onUpdateTeam: (teamId: string, patch: Partial<Omit<Team, 'id'>>) => void;
  onDeleteTeam: (teamId: string) => void;
  onAddPlayer: (teamId: string, input: CreatePlayerInput) => void;
  onUpdatePlayer: (teamId: string, playerId: string, patch: Partial<Omit<Player, 'id'>>) => void;
  onRemovePlayer: (teamId: string, playerId: string) => void;
}

const COLOR_PRESETS = [
  ['#0E2A47', '#D49E2A'],
  ['#9E201D', '#F4C95D'],
  ['#0F6B4E', '#F2C14E'],
  ['#4C2A85', '#EAB308'],
  ['#1D4ED8', '#06B6D4'],
  ['#C2410C', '#FDBA74'],
  ['#0F5C6E', '#E89B3C'],
  ['#7F1D1D', '#D49E2A'],
];

const suggestShortCode = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words.map((w) => w[0]).join('').slice(0, 4).toUpperCase();
};

export const TeamManagerPanel: React.FC<TeamManagerPanelProps> = ({
  teams,
  onCreateTeam,
  onUpdateTeam,
  onDeleteTeam,
  onAddPlayer,
  onUpdatePlayer,
  onRemovePlayer,
}) => {
  const [groupFilter, setGroupFilter] = useState<'all' | GroupId>('all');
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  // Team Form Modal State
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [tName, setTName] = useState('');
  const [tShort, setTShort] = useState('');
  const [tShortTouched, setTShortTouched] = useState(false);
  const [tGroup, setTGroup] = useState<GroupId>('A');
  const [tPrimary, setTPrimary] = useState('#0E2A47');
  const [tSecondary, setTSecondary] = useState('#D49E2A');
  const [tZone, setTZone] = useState('');
  const [tCoach, setTCoach] = useState('');
  const [tLogo, setTLogo] = useState<string | undefined>(undefined);
  const [logoError, setLogoError] = useState('');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  // Member Form Modal State
  const [memberModalTeamId, setMemberModalTeamId] = useState<string | null>(null);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pRole, setPRole] = useState<PlayerRole>('Batter');
  const [pBat, setPBat] = useState<'RHB' | 'LHB'>('RHB');
  const [pBowl, setPBowl] = useState('');
  const [pJersey, setPJersey] = useState('');
  const [pCaptain, setPCaptain] = useState(false);
  const [pWK, setPWK] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2500);
  };

  const groupACount = teams.filter((t) => t.group === 'A').length;
  const groupBCount = teams.filter((t) => t.group === 'B').length;
  const visibleTeams = groupFilter === 'all' ? teams : teams.filter((t) => t.group === groupFilter);

  const openAddTeam = () => {
    setEditingTeamId(null);
    setTName('');
    setTShort('');
    setTShortTouched(false);
    setTGroup(groupACount <= groupBCount ? 'A' : 'B');
    const preset = COLOR_PRESETS[teams.length % COLOR_PRESETS.length];
    setTPrimary(preset[0]);
    setTSecondary(preset[1]);
    setTZone('');
    setTCoach('');
    setTLogo(undefined);
    setLogoError('');
    setTeamModalOpen(true);
  };

  const openEditTeam = (team: Team) => {
    setEditingTeamId(team.id);
    setTName(team.name);
    setTShort(team.shortName);
    setTShortTouched(true);
    setTGroup(team.group);
    setTPrimary(team.primaryColor);
    setTSecondary(team.secondaryColor);
    setTZone(team.zone);
    setTCoach(team.coach);
    setTLogo(team.logoUrl);
    setLogoError('');
    setTeamModalOpen(true);
  };

  const handleLogoFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setLogoError('Please choose a valid image (PNG, JPG, WEBP, or SVG).');
      return;
    }
    try {
      const compressed = await compressLogoImage(file, 200);
      setTLogo(compressed);
      setLogoError('');
    } catch {
      setLogoError('Could not load that image. Try another file.');
    }
  };

  const handleSaveTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim()) return;
    const cleanShort = (tShort.trim() || suggestShortCode(tName)).toUpperCase().slice(0, 4);
    if (editingTeamId) {
      onUpdateTeam(editingTeamId, {
        name: tName.trim(),
        shortName: cleanShort,
        group: tGroup,
        primaryColor: tPrimary,
        secondaryColor: tSecondary,
        zone: tZone.trim() || `Group ${tGroup}`,
        coach: tCoach.trim(),
        logoUrl: tLogo,
      });
      flash(`Updated ${tName.trim()}!`);
    } else {
      const created = onCreateTeam({
        name: tName.trim(),
        shortName: cleanShort,
        group: tGroup,
        primaryColor: tPrimary,
        secondaryColor: tSecondary,
        zone: tZone.trim(),
        coach: tCoach.trim(),
        logoUrl: tLogo,
      });
      setExpandedTeamId(created.id);
      flash(`Created ${created.name} in Group ${created.group}!`);
    }
    setTeamModalOpen(false);
  };

  const openAddMember = (teamId: string) => {
    setMemberModalTeamId(teamId);
    setEditingPlayerId(null);
    setPName('');
    setPRole('Batter');
    setPBat('RHB');
    setPBowl('');
    setPJersey('');
    setPCaptain(false);
    setPWK(false);
  };

  const openEditMember = (teamId: string, pl: Player) => {
    setMemberModalTeamId(teamId);
    setEditingPlayerId(pl.id);
    setPName(pl.name);
    setPRole(pl.role);
    setPBat(pl.battingStyle);
    setPBowl(pl.bowlingStyle === '—' ? '' : pl.bowlingStyle);
    setPJersey(pl.jerseyNumber ? String(pl.jerseyNumber) : '');
    setPCaptain(Boolean(pl.isCaptain));
    setPWK(Boolean(pl.isWicketKeeper));
  };

  const saveMember = (addAnother: boolean) => {
    if (!memberModalTeamId || !pName.trim()) return;
    const team = teams.find((t) => t.id === memberModalTeamId);
    if (!team) return;

    if (editingPlayerId) {
      if (pCaptain) {
        onUpdateTeam(team.id, {
          players: team.players.map((p) =>
            p.id === editingPlayerId
              ? {
                  ...p,
                  name: pName.trim(),
                  role: pRole,
                  battingStyle: pBat,
                  bowlingStyle: pBowl.trim() || '—',
                  jerseyNumber: Number(pJersey) || 0,
                  isCaptain: true,
                  isWicketKeeper: pWK,
                }
              : { ...p, isCaptain: false }
          ),
        });
      } else {
        onUpdatePlayer(team.id, editingPlayerId, {
          name: pName.trim(),
          role: pRole,
          battingStyle: pBat,
          bowlingStyle: pBowl.trim() || '—',
          jerseyNumber: Number(pJersey) || 0,
          isCaptain: false,
          isWicketKeeper: pWK,
        });
      }
      flash(`Updated ${pName.trim()}.`);
      setMemberModalTeamId(null);
    } else {
      onAddPlayer(team.id, {
        name: pName.trim(),
        role: pRole,
        battingStyle: pBat,
        bowlingStyle: pBowl.trim() || undefined,
        jerseyNumber: Number(pJersey) || 0,
        isCaptain: pCaptain,
        isWicketKeeper: pWK,
      });
      setExpandedTeamId(team.id);
      flash(`Added ${pName.trim()} to ${team.shortName}!`);
      if (addAnother) {
        setPName('');
        setPBowl('');
        setPJersey('');
        setPCaptain(false);
        setPWK(false);
      } else {
        setMemberModalTeamId(null);
      }
    }
  };

  const memberModalTeam = memberModalTeamId ? teams.find((t) => t.id === memberModalTeamId) : undefined;

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-sky-300">
            Group A: {groupACount}/5
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
            Group B: {groupBCount}/5
          </span>
          {teams.length > 0 && (
            <div className="flex items-center gap-1 ml-1">
              {(['all', 'A', 'B'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupFilter(g)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                    groupFilter === g
                      ? 'bg-[#081B2E] text-white border-[#081B2E] dark:bg-[#D49E2A] dark:text-[#081B2E]'
                      : 'bg-[var(--bg-surface-muted)] text-ink-secondary border-[var(--border-subtle)]'
                  }`}
                >
                  {g === 'all' ? 'All' : `Grp ${g}`}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={openAddTeam}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D49E2A] hover:bg-[#ECC356] text-[#081B2E] text-xs sm:text-sm font-extrabold cursor-pointer shadow-xs"
        >
          <Plus className="w-4 h-4" /> Add Team
        </button>
      </div>

      {toast && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* Empty State */}
      {teams.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-[#D49E2A]/15 text-[#B3811C] dark:text-[#F7DC88] flex items-center justify-center mx-auto">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-base font-extrabold text-ink">No teams created yet</h3>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-sm mx-auto">
            Start by adding your association teams (5 for Group A and 5 for Group B). Then click <strong>Add Member</strong> on each team to enter players.
          </p>
          <button
            type="button"
            onClick={openAddTeam}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#081B2E] text-white text-sm font-bold hover:bg-[#163A5F] cursor-pointer mt-1"
          >
            <Plus className="w-4 h-4" /> Create First Team
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleTeams.map((team) => {
            const isOpen = expandedTeamId === team.id;
            return (
              <div key={team.id} className="surface-card rounded-2xl overflow-hidden">
                <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <TeamCrest team={team} size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm sm:text-base font-extrabold text-ink truncate">{team.name}</h4>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-ink-secondary">
                          {team.shortName}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            team.group === 'A'
                              ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-sky-300'
                              : 'bg-purple-50 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                          }`}
                        >
                          Group {team.group}
                        </span>
                      </div>
                      <p className="text-[11px] text-ink-muted mt-0.5">
                        {team.players.length} {team.players.length === 1 ? 'member' : 'members'}
                        {team.coach ? ` · Coach: ${team.coach}` : ''}
                        {team.zone && team.zone !== `Group ${team.group}` ? ` · ${team.zone}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Clean Action Buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => openAddMember(team.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#081B2E] text-white text-xs font-bold hover:bg-[#163A5F] cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Add Member
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditTeam(team)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-ink hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Info
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedTeamId(isOpen ? null : team.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-ink-secondary hover:text-ink cursor-pointer"
                    >
                      Members ({team.players.length})
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {confirmDeleteId === team.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteTeam(team.id);
                            setConfirmDeleteId(null);
                            flash(`Deleted ${team.name}.`);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#B82A25] text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-ink-muted cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(team.id)}
                        title="Delete team"
                        className="p-1.5 rounded-lg border border-red-200 dark:border-red-900 text-[#B82A25] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Members List */}
                {isOpen && (
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60">
                    {team.players.length === 0 ? (
                      <div className="px-4 py-5 text-center text-xs text-ink-muted">
                        No players added yet.{' '}
                        <button
                          type="button"
                          onClick={() => openAddMember(team.id)}
                          className="font-bold text-[#081B2E] dark:text-[#F7DC88] underline cursor-pointer"
                        >
                          + Add first member
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--border-subtle)]">
                        {team.players.map((pl) => (
                          <div key={pl.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-7 text-center font-bold text-ink-muted tabular-nums">
                                {pl.jerseyNumber ? `#${pl.jerseyNumber}` : '—'}
                              </span>
                              <div className="min-w-0">
                                <div className="font-bold text-ink truncate">
                                  {pl.name}{' '}
                                  {pl.isCaptain && (
                                    <span className="ml-1 px-1 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 text-[9px] font-extrabold">
                                      C
                                    </span>
                                  )}
                                  {pl.isWicketKeeper && (
                                    <span className="ml-1 px-1 py-0.2 rounded bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200 text-[9px] font-extrabold">
                                      WK
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-ink-muted">
                                  {pl.role} · {pl.battingStyle}
                                  {pl.bowlingStyle && pl.bowlingStyle !== '—' ? ` · ${pl.bowlingStyle}` : ''}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditMember(team.id, pl)}
                                className="p-1.5 rounded hover:bg-[var(--bg-surface)] text-ink-secondary cursor-pointer"
                                title="Edit member"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemovePlayer(team.id, pl.id)}
                                className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/30 text-[#B82A25] dark:text-red-400 cursor-pointer"
                                title="Remove member"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT TEAM MODAL */}
      {teamModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="surface-card rounded-2xl w-full max-w-lg shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto">
            <div className="px-5 py-3.5 bg-[#081B2E] text-white flex items-center justify-between">
              <h3 className="text-sm font-extrabold">
                {editingTeamId ? 'Edit Team Information' : 'Create New Team'}
              </h3>
              <button type="button" onClick={() => setTeamModalOpen(false)} className="p-1 text-slate-300 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTeam} className="p-5 space-y-4 text-xs">
              {/* Live Crest / Logo Preview */}
              <div className="flex items-center gap-4 p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                <TeamCrest
                  team={{
                    id: 'preview',
                    name: tName || 'Team',
                    shortName: (tShort || suggestShortCode(tName) || 'TM').toUpperCase(),
                    group: tGroup,
                    primaryColor: tPrimary,
                    secondaryColor: tSecondary,
                    accentColor: '#F7DC88',
                    zone: tZone,
                    tagline: '',
                    coach: tCoach,
                    logoUrl: tLogo,
                    players: [],
                  }}
                  size="xl"
                />
                <div className="space-y-1.5">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleLogoFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#081B2E] text-white font-bold cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" /> {tLogo ? 'Change Logo' : 'Upload Logo'}
                    </button>
                    {tLogo && (
                      <button
                        type="button"
                        onClick={() => setTLogo(undefined)}
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-[#B82A25] font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-ink-muted">Optional · PNG, JPG, WEBP or SVG</p>
                  {logoError && <p className="text-[11px] text-[#B82A25] font-semibold">{logoError}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-ink-secondary mb-1">Team Name *</label>
                  <input
                    type="text"
                    required
                    value={tName}
                    onChange={(e) => {
                      setTName(e.target.value);
                      if (!tShortTouched) setTShort(suggestShortCode(e.target.value));
                    }}
                    placeholder="e.g. Royal Strikers"
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Short Code</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={tShort}
                    onChange={(e) => {
                      setTShortTouched(true);
                      setTShort(e.target.value.toUpperCase());
                    }}
                    placeholder="RST"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-bold uppercase"
                  />
                </div>

                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Group *</label>
                  <select
                    value={tGroup}
                    onChange={(e) => setTGroup(e.target.value as GroupId)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-bold cursor-pointer"
                  >
                    <option value="A">Group A</option>
                    <option value="B">Group B</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Area / Zone</label>
                  <input
                    type="text"
                    value={tZone}
                    onChange={(e) => setTZone(e.target.value)}
                    placeholder="e.g. North Zone"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>

                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Coach / Manager</label>
                  <input
                    type="text"
                    value={tCoach}
                    onChange={(e) => setTCoach(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-ink-secondary mb-1.5">Team Colors</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {COLOR_PRESETS.map(([p, s], idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setTPrimary(p);
                        setTSecondary(s);
                      }}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        tPrimary === p && tSecondary === s ? 'ring-2 ring-offset-2 ring-[#D49E2A]' : ''
                      }`}
                      style={{ backgroundColor: p, borderColor: s }}
                      title="Select color preset"
                    />
                  ))}
                  <input
                    type="color"
                    value={tPrimary}
                    onChange={(e) => setTPrimary(e.target.value)}
                    className="w-8 h-7 rounded border border-[var(--border-subtle)] cursor-pointer"
                    title="Custom primary color"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setTeamModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-ink-secondary hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#D49E2A] hover:bg-[#ECC356] text-[#081B2E] text-xs font-extrabold cursor-pointer"
                >
                  {editingTeamId ? 'Save Changes' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT TEAM MEMBER MODAL */}
      {memberModalTeam && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="surface-card rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#081B2E] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <TeamCrest team={memberModalTeam} size="xs" />
                <h3 className="text-sm font-extrabold">
                  {editingPlayerId ? 'Edit Member' : 'Add Member'} — {memberModalTeam.shortName}
                </h3>
              </div>
              <button type="button" onClick={() => setMemberModalTeamId(null)} className="p-1 text-slate-300 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMember(false);
              }}
              className="p-5 space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-bold text-ink-secondary mb-1">Player Full Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink text-sm font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Role</label>
                  <select
                    value={pRole}
                    onChange={(e) => setPRole(e.target.value as PlayerRole)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-semibold"
                  >
                    <option value="Batter">Batter</option>
                    <option value="Bowler">Bowler</option>
                    <option value="All-rounder">All-rounder</option>
                    <option value="WK-Batter">WK-Batter</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Jersey #</label>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={pJersey}
                    onChange={(e) => setPJersey(e.target.value)}
                    placeholder="7"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Batting Style</label>
                  <select
                    value={pBat}
                    onChange={(e) => setPBat(e.target.value as 'RHB' | 'LHB')}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  >
                    <option value="RHB">Right-hand (RHB)</option>
                    <option value="LHB">Left-hand (LHB)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-ink-secondary mb-1">Bowling Style</label>
                  <input
                    type="text"
                    value={pBowl}
                    onChange={(e) => setPBowl(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                  />
                </div>
              </div>

              <div className="flex items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 font-bold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pCaptain}
                    onChange={(e) => setPCaptain(e.target.checked)}
                    className="accent-[#D49E2A] w-4 h-4"
                  />
                  Captain (C)
                </label>
                <label className="inline-flex items-center gap-2 font-bold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pWK}
                    onChange={(e) => setPWK(e.target.checked)}
                    className="accent-sky-600 w-4 h-4"
                  />
                  Wicket-Keeper (WK)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)] flex-wrap">
                <button
                  type="button"
                  onClick={() => setMemberModalTeamId(null)}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-ink-secondary cursor-pointer"
                >
                  Cancel
                </button>
                {!editingPlayerId && (
                  <button
                    type="button"
                    disabled={!pName.trim()}
                    onClick={() => saveMember(true)}
                    className="px-3.5 py-2 rounded-xl border border-[#081B2E] dark:border-[#D49E2A] text-ink text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    Save &amp; Add Another
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D49E2A] hover:bg-[#ECC356] text-[#081B2E] text-xs font-extrabold cursor-pointer"
                >
                  {editingPlayerId ? 'Save Member' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
