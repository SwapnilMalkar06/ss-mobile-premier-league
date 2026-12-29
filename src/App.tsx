import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronRight, Plus, Trophy, Users } from 'lucide-react';
import { AdminLogin } from './components/AdminLogin';
import { HeaderAndTicker } from './components/HeaderAndTicker';
import { LiveMatchDashboard } from './components/LiveMatchDashboard';
import { PointsTableView } from './components/PointsTableView';
import { ScheduleView } from './components/ScheduleView';
import { ScorerConsole } from './components/ScorerConsole';
import { TeamCrest } from './components/TeamCrest';
import { TeamsView } from './components/TeamsView';
import { TOURNAMENT_INFO } from './data/tournamentData';
import { useTournamentStore } from './services/matchStore';
import { AppRoute } from './types/cricket';
import { isAdminAuthenticated, logoutAdmin } from './utils/adminAuth';
import { computeStandings } from './utils/cricketMath';

export const App: React.FC = () => {
  const {
    teams,
    matches,
    createTeam,
    deleteTeam,
    addPlayer,
    removePlayer,
    updateTeam,
    updatePlayer,
    createMatch,
    updateMatch,
    deleteMatch,
    moveMatch,
    generateRoundRobinFixtures,
    recordBall,
    undoBall,
    swapStrike,
    setBowler,
    beginNextInnings,
    startUpcomingMatch,
    clearAllData,
  } = useTournamentStore();

  const [route, setRoute] = useState<AppRoute>(() =>
    window.location.pathname.replace(/\/+$/, '') === '/admin' ? 'scorer' : 'home'
  );
  const [selectedMatchId, setSelectedMatchId] = useState<string>('');
  const [selectedTeamId, setSelectedTeamId] = useState<string | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean>(isAdminAuthenticated);

  // Sync route when browser back/forward changes between / and /admin
  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname.replace(/\/+$/, '');
      setRoute(path === '/admin' ? 'scorer' : 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ssmpl-theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('ssmpl-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const featuredMatch = useMemo(() => {
    return (
      matches.find((m) => m.id === selectedMatchId) ??
      matches.find((m) => m.status === 'live') ??
      matches[0]
    );
  }, [matches, selectedMatchId]);

  const handleNavigate = (nextRoute: AppRoute, id?: string) => {
    if (nextRoute === 'match' && id) {
      setSelectedMatchId(id);
    } else if (nextRoute === 'home') {
      const live = matches.find((m) => m.status === 'live');
      if (live) setSelectedMatchId(live.id);
    } else if (nextRoute === 'teams') {
      setSelectedTeamId(id);
    }
    const targetPath = nextRoute === 'scorer' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    logoutAdmin();
    setIsAdmin(false);
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setRoute('home');
  };

  const grpA = useMemo(() => computeStandings(matches, teams, 'A'), [matches, teams]);
  const grpB = useMemo(() => computeStandings(matches, teams, 'B'), [matches, teams]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
      <HeaderAndTicker
        route={route}
        onNavigate={handleNavigate}
        matches={matches}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        isAdmin={isAdmin}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-5 sm:py-6">
        {(route === 'home' || route === 'match') && (
          featuredMatch ? (
            <div className="space-y-6">
              <LiveMatchDashboard
                match={featuredMatch}
                teams={teams}
                onNavigate={handleNavigate}
              />

              {route === 'home' && teams.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-extrabold tracking-wide text-ink">
                      Points Table
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleNavigate('points')}
                      className="text-xs font-bold text-[#0E2A47] dark:text-[#F7DC88] hover:underline flex items-center cursor-pointer"
                    >
                      Full Table <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { title: 'Group A', rows: grpA, hdr: 'bg-[#081B2E]' },
                      { title: 'Group B', rows: grpB, hdr: 'bg-[#2D1B4E]' },
                    ].map((g) => (
                      <div key={g.title} className="surface-card rounded-2xl overflow-hidden">
                        <div className={`px-4 py-2 text-white flex items-center justify-between text-xs font-bold ${g.hdr}`}>
                          <span>{g.title}</span>
                          <span className="text-[10px] text-[#F7DC88] font-medium">Top 2 → Semi-Finals</span>
                        </div>
                        {g.rows.length === 0 ? (
                          <div className="px-4 py-6 text-center text-xs text-ink-muted">No teams in {g.title} yet.</div>
                        ) : (
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="text-[10px] font-bold uppercase text-ink-muted border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]">
                                <th className="text-left px-3 py-2">Team</th>
                                <th className="text-center px-1.5 py-2">M</th>
                                <th className="text-center px-1.5 py-2">W</th>
                                <th className="text-center px-1.5 py-2">L</th>
                                <th className="text-right px-2 py-2">NRR</th>
                                <th className="text-right px-3 py-2">Pts</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-subtle)]">
                              {g.rows.map((s) => (
                                <tr
                                  key={s.team.id}
                                  onClick={() => handleNavigate('teams', s.team.id)}
                                  className="hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                                >
                                  <td className="px-3 py-2 flex items-center gap-2">
                                    <span className={`w-1 h-4 rounded-full ${s.qualified ? 'bg-emerald-500' : 'bg-transparent'}`} />
                                    <TeamCrest team={s.team} size="xs" />
                                    <span className="font-bold text-ink truncate">{s.team.name}</span>
                                  </td>
                                  <td className="text-center px-1.5 py-2 tabular-nums text-ink-secondary">{s.played}</td>
                                  <td className="text-center px-1.5 py-2 tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">{s.won}</td>
                                  <td className="text-center px-1.5 py-2 tabular-nums text-ink-secondary">{s.lost}</td>
                                  <td className="text-right px-2 py-2 tabular-nums text-ink-secondary">
                                    {s.nrr >= 0 ? `+${s.nrr.toFixed(2)}` : s.nrr.toFixed(2)}
                                  </td>
                                  <td className="text-right px-3 py-2 tabular-nums font-extrabold text-ink">{s.points}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : (
            /* Clean Empty Welcome Screen */
            <div className="surface-card rounded-2xl p-8 sm:p-12 text-center space-y-5 max-w-2xl mx-auto mt-4">
              <img
                src="/logo.jpeg"
                alt="SS Mobile Premier League 2026"
                className="w-20 h-20 rounded-2xl object-cover mx-auto shadow-md ring-2 ring-[#D49E2A]"
              />
              <div className="space-y-1.5">
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-ink">
                  {TOURNAMENT_INFO.name} {TOURNAMENT_INFO.season}
                </h1>
                <p className="text-sm text-ink-secondary max-w-md mx-auto">
                  Live scores, scorecards, and Group A &amp; B points table will appear here as soon as the tournament begins.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
                <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] space-y-1">
                  <Trophy className="w-5 h-5 text-[#D49E2A] mx-auto" />
                  <div className="font-bold text-ink">Live Scores</div>
                  <div className="text-ink-muted">Ball-by-ball updates &amp; scorecards</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] space-y-1">
                  <Calendar className="w-5 h-5 text-[#D49E2A] mx-auto" />
                  <div className="font-bold text-ink">Match Schedule</div>
                  <div className="text-ink-muted">Group A, Group B &amp; Knockouts</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] space-y-1">
                  <Users className="w-5 h-5 text-[#D49E2A] mx-auto" />
                  <div className="font-bold text-ink">Teams &amp; Points</div>
                  <div className="text-ink-muted">Standings, NRR &amp; player squads</div>
                </div>
              </div>

              {isAdmin && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleNavigate('scorer')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D49E2A] hover:bg-[#ECC356] text-[#081B2E] text-sm font-extrabold shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Open Admin Setup
                  </button>
                </div>
              )}
            </div>
          )
        )}

        {route === 'matches' && (
          <ScheduleView
            matches={matches}
            teams={teams}
            onOpenMatch={(id) => handleNavigate('match', id)}
          />
        )}

        {route === 'points' && (
          <PointsTableView
            matches={matches}
            teams={teams}
            onOpenTeam={(id) => handleNavigate('teams', id)}
          />
        )}

        {route === 'teams' && (
          <TeamsView
            teams={teams}
            matches={matches}
            selectedTeamId={selectedTeamId}
            onSelectTeam={setSelectedTeamId}
            onOpenMatch={(id) => handleNavigate('match', id)}
          />
        )}

        {route === 'scorer' && !isAdmin && (
          <AdminLogin
            onSuccess={() => setIsAdmin(true)}
            onCancel={() => handleNavigate('home')}
          />
        )}

        {route === 'scorer' && isAdmin && (
          <ScorerConsole
            matches={matches}
            teams={teams}
            onCreateTeam={createTeam}
            onUpdateTeam={updateTeam}
            onDeleteTeam={deleteTeam}
            onAddPlayer={addPlayer}
            onUpdatePlayer={updatePlayer}
            onRemovePlayer={removePlayer}
            onCreateMatch={createMatch}
            onUpdateMatch={updateMatch}
            onDeleteMatch={deleteMatch}
            onMoveMatch={moveMatch}
            onGenerateRoundRobin={generateRoundRobinFixtures}
            onRecordBall={recordBall}
            onUndoBall={undoBall}
            onSwapStrike={swapStrike}
            onSetBowler={setBowler}
            onBeginNextInnings={beginNextInnings}
            onStartUpcoming={startUpcomingMatch}
            onClearAll={clearAllData}
            onOpenMatch={(id) => handleNavigate('match', id)}
            onLogout={handleLogout}
          />
        )}
      </main>

      <footer className="mt-8 bg-[#081B2E] text-slate-300 border-t border-[#D49E2A]/30">
        <div className="max-w-5xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpeg"
              alt="SS Mobile Premier League 2026"
              className="w-8 h-8 rounded-md object-cover ring-1 ring-[#D49E2A]/60"
            />
            <span className="font-semibold text-white">
              {TOURNAMENT_INFO.name} {TOURNAMENT_INFO.season}
            </span>
          </div>
          <div className="text-slate-400 text-center sm:text-right">
            © 2026 {TOURNAMENT_INFO.organizer}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
