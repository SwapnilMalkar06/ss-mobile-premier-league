import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { GroupId, Player, PlayerRole, Team } from '../types/cricket';
import { compressLogoImage } from '../utils/imageUtils';
import { TeamCrest } from './TeamCrest';

interface TeamManagerPanelProps {
  teams: Team[];
  onUpdateTeam: (teamId: string, patch: Partial<Omit<Team, 'id'>>) => void;
  onUpdatePlayer: (teamId: string, playerId: string, patch: Partial<Omit<Player, 'id'>>) => void;
}

export const TeamManagerPanel: React.FC<TeamManagerPanelProps> = ({
  teams,
  onUpdateTeam,
  onUpdatePlayer,
}) => {
  const [groupFilter, setGroupFilter] = useState<'all' | GroupId>('all');
  const [expandedTeamId, setExpandedTeamId] = useState<string>(teams[0]?.id ?? '');
  const [showSquadFor, setShowSquadFor] = useState<Record<string, boolean>>({});
  const [savedBanner, setSavedBanner] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const flashSaved = (msg: string) => {
    setSavedBanner(msg);
    setUploadError('');
    window.setTimeout(() => setSavedBanner(''), 2200);
  };

  const handleLogoUpload = async (team: Team, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, WEBP, or SVG).');
      return;
    }
    try {
      const dataUrl = await compressLogoImage(file, 200);
      onUpdateTeam(team.id, { logoUrl: dataUrl });
      flashSaved(`${team.name} logo updated!`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to process image.');
    }
  };

  const groupACount = teams.filter((t) => t.group === 'A').length;
  const groupBCount = teams.filter((t) => t.group === 'B').length;
  const visibleTeams = groupFilter === 'all' ? teams : teams.filter((t) => t.group === groupFilter);

  return (
    <div className="space-y-4">
      {/* Header Summary & Filter */}
      <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-ink flex items-center gap-2">
            <Users className="w-4 h-4 text-[#D49E2A]" />
            Edit Teams, Names, Logos &amp; Groups
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Changes save automatically and update the Live Dashboard, Ticker, Points Table &amp; Bracket instantly.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              groupACount === 5
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300'
            }`}
          >
            Group A: {groupACount}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              groupBCount === 5
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300'
            }`}
          >
            Group B: {groupBCount}
          </span>

          <div className="flex items-center gap-1 ml-1">
            {(['all', 'A', 'B'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroupFilter(g)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer border ${
                  groupFilter === g
                    ? 'bg-[#081B2E] text-white border-[#081B2E] dark:bg-[#D49E2A] dark:text-[#081B2E] dark:border-[#D49E2A]'
                    : 'bg-[var(--bg-surface-muted)] text-ink-secondary border-[var(--border-subtle)]'
                }`}
              >
                {g === 'all' ? 'All' : `Grp ${g}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {savedBanner && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4" /> {savedBanner}
        </div>
      )}
      {uploadError && (
        <div className="px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[#B82A25] dark:text-red-300 text-xs font-bold">
          {uploadError}
        </div>
      )}

      {/* Team Accordion Cards */}
      <div className="space-y-3">
        {visibleTeams.map((team) => {
          const isOpen = expandedTeamId === team.id;
          const squadOpen = showSquadFor[team.id] ?? false;

          return (
            <div key={team.id} className="surface-card rounded-2xl overflow-hidden">
              {/* Row Header */}
              <button
                type="button"
                onClick={() => setExpandedTeamId(isOpen ? '' : team.id)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface-hover)] text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <TeamCrest team={team} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-ink truncate">{team.name}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-ink-secondary">
                        {team.shortName}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          team.group === 'A'
                            ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-sky-300'
                            : 'bg-purple-50 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                        }`}
                      >
                        Group {team.group}
                      </span>
                      {team.logoUrl && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                          Custom Logo
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-ink-muted truncate">
                      {team.zone} · Coach: {team.coach} · {team.players.length} Players
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline text-xs font-semibold text-ink-muted">
                    {isOpen ? 'Close' : 'Edit'}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-ink-muted" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink-muted" />
                  )}
                </div>
              </button>

              {/* Editor Body */}
              {isOpen && (
                <div className="p-4 sm:p-5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5">
                    {/* Logo Uploader */}
                    <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-center space-y-3">
                      <TeamCrest team={team} size="xl" />
                      <div className="text-[11px] text-ink-muted leading-tight">
                        PNG, JPG, WEBP or SVG<br />Auto-resized for fast sync
                      </div>
                      <input
                        ref={(el) => {
                          fileInputs.current[team.id] = el;
                        }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handleLogoUpload(team, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                      <div className="flex flex-col w-full gap-1.5">
                        <button
                          type="button"
                          onClick={() => fileInputs.current[team.id]?.click()}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#081B2E] text-white text-xs font-bold hover:bg-[#163A5F] cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5" /> Upload Logo
                        </button>
                        {team.logoUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTeam(team.id, { logoUrl: undefined });
                              flashSaved(`${team.name} reset to shield crest.`);
                            }}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[#B82A25] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Remove Logo
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Team Metadata Form */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-ink-muted mb-1">
                          Team Full Name
                        </label>
                        <input
                          type="text"
                          value={team.name}
                          onChange={(e) => onUpdateTeam(team.id, { name: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-bold text-sm"
                          placeholder="e.g. Royal Challengers"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-ink-muted mb-1">
                          Short Code (2–4 letters)
                        </label>
                        <input
                          type="text"
                          maxLength={4}
                          value={team.shortName}
                          onChange={(e) =>
                            onUpdateTeam(team.id, { shortName: e.target.value.toUpperCase() })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-bold uppercase"
                          placeholder="SSV"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-ink-muted mb-1">
                          Assigned Group
                        </label>
                        <select
                          value={team.group}
                          onChange={(e) => {
                            onUpdateTeam(team.id, { group: e.target.value as GroupId });
                            flashSaved(`${team.name} moved to Group ${e.target.value}.`);
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-bold cursor-pointer"
                        >
                          <option value="A">Group A</option>
                          <option value="B">Group B</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-ink-muted mb-1">
                          Primary Brand Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={team.primaryColor}
                            onChange={(e) => onUpdateTeam(team.id, { primaryColor: e.target.value })}
                            className="w-10 h-9 rounded border border-[var(--border-subtle)] cursor-pointer bg-transparent p-0.5"
                          />
                          <input
                            type="text"
                            value={team.primaryColor}
                            onChange={(e) => onUpdateTeam(team.id, { primaryColor: e.target.value })}
                            className="flex-1 px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-mono text-[11px]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-ink-muted mb-1">
                          Secondary / Border Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={team.secondaryColor}
                            onChange={(e) => onUpdateTeam(team.id, { secondaryColor: e.target.value })}
                            className="w-10 h-9 rounded border border-[var(--border-subtle)] cursor-pointer bg-transparent p-0.5"
                          />
                          <input
                            type="text"
                            value={team.secondaryColor}
                            onChange={(e) => onUpdateTeam(team.id, { secondaryColor: e.target.value })}
                            className="flex-1 px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink font-mono text-[11px]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-ink-muted mb-1">Zone / Area</label>
                        <input
                          type="text"
                          value={team.zone}
                          onChange={(e) => onUpdateTeam(team.id, { zone: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-ink-muted mb-1">Coach / Manager</label>
                        <input
                          type="text"
                          value={team.coach}
                          onChange={(e) => onUpdateTeam(team.id, { coach: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-ink-muted mb-1">Team Tagline</label>
                        <input
                          type="text"
                          value={team.tagline}
                          onChange={(e) => onUpdateTeam(team.id, { tagline: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-ink"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Expandable Squad Player Editor */}
                  <div className="border-t border-[var(--border-subtle)] pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setShowSquadFor((prev) => ({ ...prev, [team.id]: !squadOpen }))
                      }
                      className="text-xs font-bold text-[#0E2A47] dark:text-[#F7DC88] hover:underline flex items-center gap-1.5 cursor-pointer"
                    >
                      {squadOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      {squadOpen ? 'Hide' : 'Edit'} Squad Player Names ({team.players.length} Players)
                    </button>

                    {squadOpen && (
                      <div className="mt-3 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase text-ink-muted">
                              <th className="text-left px-3 py-2">#</th>
                              <th className="text-left px-2 py-2 min-w-[160px]">Full Name</th>
                              <th className="text-left px-2 py-2 min-w-[115px]">Short Name</th>
                              <th className="text-left px-2 py-2">Role</th>
                              <th className="text-center px-2 py-2">C</th>
                              <th className="text-center px-3 py-2">WK</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)]">
                            {team.players.map((pl) => (
                              <tr key={pl.id}>
                                <td className="px-3 py-1.5">
                                  <input
                                    type="number"
                                    min={0}
                                    max={99}
                                    value={pl.jerseyNumber}
                                    onChange={(e) =>
                                      onUpdatePlayer(team.id, pl.id, {
                                        jerseyNumber: Number(e.target.value) || 0,
                                      })
                                    }
                                    className="w-12 px-1.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink text-center tabular-nums"
                                  />
                                </td>
                                <td className="px-2 py-1.5">
                                  <input
                                    type="text"
                                    value={pl.name}
                                    onChange={(e) =>
                                      onUpdatePlayer(team.id, pl.id, { name: e.target.value })
                                    }
                                    className="w-full px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink font-semibold"
                                  />
                                </td>
                                <td className="px-2 py-1.5">
                                  <input
                                    type="text"
                                    value={pl.shortName}
                                    onChange={(e) =>
                                      onUpdatePlayer(team.id, pl.id, { shortName: e.target.value })
                                    }
                                    className="w-full px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                                  />
                                </td>
                                <td className="px-2 py-1.5">
                                  <select
                                    value={pl.role}
                                    onChange={(e) =>
                                      onUpdatePlayer(team.id, pl.id, {
                                        role: e.target.value as PlayerRole,
                                      })
                                    }
                                    className="px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-ink"
                                  >
                                    <option value="Batter">Batter</option>
                                    <option value="Bowler">Bowler</option>
                                    <option value="All-rounder">All-rounder</option>
                                    <option value="WK-Batter">WK-Batter</option>
                                  </select>
                                </td>
                                <td className="px-2 py-1.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(pl.isCaptain)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        const updatedPlayers = team.players.map((x) => ({
                                          ...x,
                                          isCaptain: x.id === pl.id,
                                        }));
                                        onUpdateTeam(team.id, { players: updatedPlayers });
                                      } else {
                                        onUpdatePlayer(team.id, pl.id, { isCaptain: false });
                                      }
                                    }}
                                    className="cursor-pointer accent-[#D49E2A]"
                                  />
                                </td>
                                <td className="px-3 py-1.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(pl.isWicketKeeper)}
                                    onChange={(e) =>
                                      onUpdatePlayer(team.id, pl.id, {
                                        isWicketKeeper: e.target.checked,
                                      })
                                    }
                                    className="cursor-pointer accent-sky-600"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-xl p-3.5 bg-blue-50 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-800/60 text-[11px] text-blue-900 dark:text-sky-200 flex items-start gap-2">
        <RotateCcw className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Tip:</strong> All custom team names, uploaded logos, colors, and squad edits are saved instantly in your browser and synced live to other open tabs. Use <strong>Reset Data</strong> in the top bar anytime to restore the original sample league.
        </span>
      </div>
    </div>
  );
};
