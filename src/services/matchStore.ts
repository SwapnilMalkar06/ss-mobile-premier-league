import { useCallback, useEffect, useState } from 'react';
import { INITIAL_TEAMS, TOURNAMENT_INFO, buildInitialMatches } from '../data/tournamentData';
import { BallEvent, ExtraType, GroupId, Innings, Match, MatchStage, Player, Team, WicketType } from '../types/cricket';
import { computeInnings, generateAutoCommentary, getPlayerById, getTeamById } from '../utils/cricketMath';

const STORAGE_KEY = 'ssmpl-2026-matches-v2';
const TEAMS_STORAGE_KEY = 'ssmpl-2026-teams-v2';
const CHANNEL_NAME = 'ssmpl-2026-live-sync';

export interface CreateTeamInput {
  name: string;
  shortName: string;
  group: GroupId;
  primaryColor: string;
  secondaryColor: string;
  zone?: string;
  coach?: string;
  tagline?: string;
  logoUrl?: string;
}

export interface CreatePlayerInput {
  name: string;
  shortName?: string;
  role: Player['role'];
  battingStyle: 'RHB' | 'LHB';
  bowlingStyle?: string;
  jerseyNumber?: number;
  isCaptain?: boolean;
  isWicketKeeper?: boolean;
}

export interface CreateMatchInput {
  teamAId: string;
  teamBId: string;
  stage: MatchStage;
  group?: GroupId;
  date: string;
  timeLabel: string;
  venue: string;
  oversPerSide: number;
  placeholderA?: string;
  placeholderB?: string;
}

export interface RoundRobinOptions {
  startDate: string; // YYYY-MM-DD
  oversPerSide: number;
  afternoonTime: string;
  eveningTime: string;
  venueA: string;
  venueB: string;
}

export interface ScoreBallInput {
  runsOffBat: number;
  extraRuns?: number;
  extraType?: ExtraType;
  isWicket?: boolean;
  wicketType?: WicketType;
  dismissedPlayerId?: string;
  fielderName?: string;
  nextBatterId?: string;
  nextBowlerId?: string;
  customCommentary?: string;
}

function loadStoredMatches(): Match[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialMatches();
    const parsed = JSON.parse(raw) as Match[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore storage errors
  }
  return buildInitialMatches();
}

function saveMatches(matches: Match[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(matches));
  } catch {
    // ignore quota errors
  }
}

export function applyBallToMatch(match: Match, teams: Team[], input: ScoreBallInput): Match {
  if (match.status === 'completed' || match.innings.length === 0) return match;

  const innIdx = match.innings.length - 1;
  const currentInn: Innings = {
    ...match.innings[innIdx],
    events: [...match.innings[innIdx].events],
  };

  if (currentInn.isCompleted) return match;

  const battingTeam = getTeamById(teams, currentInn.battingTeamId);
  const bowlingTeam = getTeamById(teams, currentInn.bowlingTeamId);
  if (!battingTeam || !bowlingTeam) return match;

  const compBefore = computeInnings(currentInn, teams);
  const strikerId = currentInn.currentStrikerId ?? currentInn.playingXI[0];
  const nonStrikerId = currentInn.currentNonStrikerId ?? currentInn.playingXI[1];
  const bowlerId =
    currentInn.currentBowlerId ??
    bowlingTeam.players[bowlingTeam.players.length - 1]?.id ??
    bowlingTeam.players[0]?.id ??
    '';

  const batterName = getPlayerById(teams, strikerId)?.shortName ?? 'Batter';
  const bowlerName = getPlayerById(teams, bowlerId)?.shortName ?? 'Bowler';

  const isWide = input.extraType === 'wide';
  const isNoBall = input.extraType === 'noball';
  const isLegal = !isWide && !isNoBall;
  const extraRuns = input.extraRuns ?? 0;
  const runsOffBat = input.runsOffBat ?? 0;
  const totalRuns = runsOffBat + extraRuns;
  const isWicket = Boolean(input.isWicket);

  let label = String(runsOffBat);
  if (isWicket) label = 'W';
  else if (isWide) label = extraRuns > 1 ? `${extraRuns}Wd` : 'Wd';
  else if (isNoBall) label = runsOffBat > 0 ? `${runsOffBat}Nb` : 'Nb';
  else if (input.extraType === 'legbye') label = extraRuns > 1 ? `${extraRuns}Lb` : 'Lb';
  else if (input.extraType === 'bye') label = extraRuns > 1 ? `${extraRuns}B` : 'B';

  const over = Math.floor(compBefore.legalBalls / 6) + 1;
  const ballBefore = compBefore.legalBalls % 6;
  const ballInOver = isLegal ? ballBefore + 1 : ballBefore;

  const commentary =
    input.customCommentary?.trim() ||
    generateAutoCommentary(
      batterName,
      bowlerName,
      label,
      runsOffBat,
      input.extraType,
      input.wicketType,
      input.fielderName,
      isWicket
    );

  const newEvent: BallEvent = {
    id: `${match.id}-i${currentInn.inningNumber}-e${currentInn.events.length + 1}-${Date.now()}`,
    over,
    ballInOver,
    label,
    runsOffBat,
    extraRuns,
    extraType: input.extraType,
    totalRuns,
    isLegal,
    isWicket,
    wicketType: input.wicketType,
    dismissedPlayerId: isWicket ? input.dismissedPlayerId ?? strikerId : undefined,
    fielderName: input.fielderName,
    batterId: strikerId,
    nonStrikerId,
    bowlerId,
    commentary,
    timestamp: new Date().toISOString(),
  };

  currentInn.events.push(newEvent);

  let nextStriker = strikerId;
  let nextNonStriker = nonStrikerId;
  const afterLegalBalls = compBefore.legalBalls + (isLegal ? 1 : 0);
  const afterRuns = compBefore.runs + totalRuns;
  const afterWickets = compBefore.wickets + (isWicket ? 1 : 0);

  if (isWicket) {
    const outId = input.dismissedPlayerId ?? strikerId;
    const usedIds = new Set(currentInn.events.map((e) => e.batterId));
    currentInn.events.forEach((e) => usedIds.add(e.nonStrikerId));
    const fallbackNext = currentInn.playingXI.find((id) => !usedIds.has(id));
    const incoming = input.nextBatterId ?? fallbackNext;
    if (incoming) {
      if (outId === strikerId) nextStriker = incoming;
      else nextNonStriker = incoming;
    }
  } else {
    const shouldRotate = isWide
      ? (extraRuns - 1) % 2 === 1
      : (runsOffBat + (input.extraType === 'bye' || input.extraType === 'legbye' ? extraRuns : 0)) % 2 === 1;
    if (shouldRotate) {
      nextStriker = nonStrikerId;
      nextNonStriker = strikerId;
    }
  }

  // End of over swap
  if (isLegal && afterLegalBalls % 6 === 0) {
    const tmp = nextStriker;
    nextStriker = nextNonStriker;
    nextNonStriker = tmp;

    if (input.nextBowlerId) {
      currentInn.currentBowlerId = input.nextBowlerId;
    } else {
      // Automatically rotate to another bowler from bowling team
      const candidates = bowlingTeam.players.slice(6, 11).filter((p) => p.id !== bowlerId);
      if (candidates.length > 0) {
        currentInn.currentBowlerId = candidates[(over) % candidates.length].id;
      }
    }
  }

  currentInn.currentStrikerId = nextStriker;
  currentInn.currentNonStrikerId = nextNonStriker;

  const updatedMatch: Match = {
    ...match,
    innings: match.innings.map((inn, i) => (i === innIdx ? currentInn : inn)),
  };

  // Check completion conditions
  const target =
    innIdx === 1 ? computeInnings(match.innings[0], teams).runs + 1 : undefined;
  const maxLegalBalls = currentInn.maxOvers * 6;

  if (target !== undefined && afterRuns >= target) {
    currentInn.isCompleted = true;
    updatedMatch.status = 'completed';
    updatedMatch.winnerId = battingTeam.id;
    const wktsLeft = 10 - afterWickets;
    const ballsLeft = Math.max(0, maxLegalBalls - afterLegalBalls);
    updatedMatch.resultText = `${battingTeam.name} won by ${wktsLeft} ${wktsLeft === 1 ? 'wkt' : 'wkts'} (${ballsLeft} ${ballsLeft === 1 ? 'ball' : 'balls'} left)`;
    const comp = computeInnings(currentInn, teams);
    updatedMatch.playerOfMatchId = [...comp.batters].sort((a, b) => b.runs - a.runs)[0]?.playerId;
  } else if (afterLegalBalls >= maxLegalBalls || afterWickets >= 10) {
    currentInn.isCompleted = true;
    currentInn.allOut = afterWickets >= 10;
    if (innIdx === 1 && target !== undefined) {
      updatedMatch.status = 'completed';
      const inn1Runs = target - 1;
      if (afterRuns < inn1Runs) {
        updatedMatch.winnerId = bowlingTeam.id;
        updatedMatch.resultText = `${bowlingTeam.name} won by ${inn1Runs - afterRuns} runs`;
        const comp1 = computeInnings(match.innings[0], teams);
        updatedMatch.playerOfMatchId = [...comp1.batters].sort((a, b) => b.runs - a.runs)[0]?.playerId;
      } else {
        updatedMatch.isTie = true;
        updatedMatch.resultText = 'Match tied';
      }
    }
  }

  return updatedMatch;
}

export function undoLastBallInMatch(match: Match): Match {
  if (match.innings.length === 0) return match;
  const innIdx = match.innings.length - 1;
  const currentInn = match.innings[innIdx];
  if (currentInn.events.length === 0) return match;

  const trimmedEvents = currentInn.events.slice(0, -1);
  const last = trimmedEvents[trimmedEvents.length - 1];
  const updatedInn: Innings = {
    ...currentInn,
    events: trimmedEvents,
    isCompleted: false,
    allOut: false,
    currentStrikerId: last?.batterId ?? currentInn.playingXI[0],
    currentNonStrikerId: last?.nonStrikerId ?? currentInn.playingXI[1],
    currentBowlerId: last?.bowlerId ?? currentInn.currentBowlerId,
  };

  return {
    ...match,
    status: 'live',
    winnerId: undefined,
    resultText: undefined,
    isTie: false,
    innings: match.innings.map((inn, i) => (i === innIdx ? updatedInn : inn)),
  };
}

export function startNextInnings(match: Match, teams: Team[]): Match {
  if (match.innings.length !== 1) return match;
  const inn1 = match.innings[0];
  const batTeam = getTeamById(teams, inn1.bowlingTeamId);
  const bowlTeam = getTeamById(teams, inn1.battingTeamId);
  if (!batTeam || !bowlTeam) return match;

  const inn1Updated: Innings = { ...inn1, isCompleted: true };
  const playingXI = batTeam.players.slice(0, 11).map((p) => p.id);
  const inn2: Innings = {
    inningNumber: 2,
    battingTeamId: batTeam.id,
    bowlingTeamId: bowlTeam.id,
    maxOvers: match.oversPerSide,
    playingXI,
    events: [],
    currentStrikerId: playingXI[0],
    currentNonStrikerId: playingXI[1],
    currentBowlerId: bowlTeam.players[7]?.id ?? bowlTeam.players[bowlTeam.players.length - 1]?.id ?? bowlTeam.players[0]?.id,
    isCompleted: false,
  };

  return {
    ...match,
    status: 'live',
    innings: [inn1Updated, inn2],
  };
}

export function startMatchLive(match: Match, teams: Team[], tossWinnerId: string, tossDecision: 'bat' | 'bowl'): Match {
  const batTeamId =
    tossDecision === 'bat'
      ? tossWinnerId
      : tossWinnerId === match.teamAId
        ? match.teamBId
        : match.teamAId;
  const bowlTeamId = batTeamId === match.teamAId ? match.teamBId : match.teamAId;
  const batTeam = getTeamById(teams, batTeamId);
  const bowlTeam = getTeamById(teams, bowlTeamId);
  if (!batTeam || !bowlTeam) return match;

  const playingXI = batTeam.players.slice(0, 11).map((p) => p.id);
  const inn1: Innings = {
    inningNumber: 1,
    battingTeamId: batTeam.id,
    bowlingTeamId: bowlTeam.id,
    maxOvers: match.oversPerSide,
    playingXI,
    events: [],
    currentStrikerId: playingXI[0],
    currentNonStrikerId: playingXI[1],
    currentBowlerId: bowlTeam.players[7]?.id ?? bowlTeam.players[bowlTeam.players.length - 1]?.id ?? bowlTeam.players[0]?.id,
    isCompleted: false,
  };

  return {
    ...match,
    status: 'live',
    tossWinnerId,
    tossDecision,
    innings: [inn1],
  };
}

function loadStoredTeams(): Team[] {
  try {
    const raw = localStorage.getItem(TEAMS_STORAGE_KEY);
    if (!raw) return INITIAL_TEAMS;
    const parsed = JSON.parse(raw) as Team[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore storage errors
  }
  return INITIAL_TEAMS;
}

function saveTeams(teams: Team[]) {
  try {
    localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(teams));
  } catch {
    // ignore quota errors
  }
}

function broadcast(payload: { type: 'SYNC_MATCHES'; matches: Match[] } | { type: 'SYNC_TEAMS'; teams: Team[] }) {
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage(payload);
    ch.close();
  } catch {
    // BroadcastChannel unavailable
  }
}

function renumberMatches(matches: Match[]): Match[] {
  return matches.map((m, i) => ({ ...m, matchNumber: i + 1 }));
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

/**
 * Generates circle-method balanced round-robin pairs for a group of teams.
 */
function buildRoundRobinPairs(teamIds: string[]): Array<[string, string]> {
  const arr = [...teamIds];
  const hasBye = arr.length % 2 === 1;
  if (hasBye) arr.push('__BYE__');
  const n = arr.length;
  const rounds = n - 1;
  const pairs: Array<[string, string]> = [];

  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a !== '__BYE__' && b !== '__BYE__') {
        pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
      }
    }
    // Rotate all except index 0
    const last = arr.pop()!;
    arr.splice(1, 0, last);
  }
  return pairs;
}

export function useTournamentStore() {
  const [teams, setTeams] = useState<Team[]>(loadStoredTeams);
  const [matches, setMatches] = useState<Match[]>(loadStoredMatches);
  const [autoSimulate, setAutoSimulate] = useState(false);

  const commitMatches = useCallback((next: Match[]) => {
    setMatches(next);
    saveMatches(next);
    broadcast({ type: 'SYNC_MATCHES', matches: next });
  }, []);

  const commitTeams = useCallback((next: Team[]) => {
    setTeams(next);
    saveTeams(next);
    broadcast({ type: 'SYNC_TEAMS', teams: next });
  }, []);

  // Cross-tab real-time sync (simulates live broadcast across open windows!)
  useEffect(() => {
    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = (ev) => {
        if (ev.data?.type === 'SYNC_MATCHES' && Array.isArray(ev.data.matches)) {
          setMatches(ev.data.matches);
        } else if (ev.data?.type === 'SYNC_TEAMS' && Array.isArray(ev.data.teams)) {
          setTeams(ev.data.teams);
        }
      };
    } catch {
      // fallback to storage event
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setMatches(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      } else if (e.key === TEAMS_STORAGE_KEY && e.newValue) {
        try {
          setTeams(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      ch?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const createTeam = useCallback((input: CreateTeamInput): Team => {
    const id = `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const cleanShort =
      input.shortName.trim().toUpperCase().slice(0, 4) ||
      input.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 3) ||
      'TM';
    const newTeam: Team = {
      id,
      name: input.name.trim(),
      shortName: cleanShort,
      group: input.group,
      primaryColor: input.primaryColor || '#0E2A47',
      secondaryColor: input.secondaryColor || '#D49E2A',
      accentColor: '#F7DC88',
      zone: input.zone?.trim() || '',
      tagline: input.tagline?.trim() || '',
      coach: input.coach?.trim() || '',
      logoUrl: input.logoUrl,
      players: [],
    };
    setTeams((prev) => {
      const next = [...prev, newTeam];
      saveTeams(next);
      broadcast({ type: 'SYNC_TEAMS', teams: next });
      return next;
    });
    return newTeam;
  }, []);

  const deleteTeam = useCallback((teamId: string) => {
    setTeams((prev) => {
      const next = prev.filter((t) => t.id !== teamId);
      saveTeams(next);
      broadcast({ type: 'SYNC_TEAMS', teams: next });
      return next;
    });
    setMatches((prev) => {
      const next = renumberMatches(
        prev.filter((m) => m.status !== 'upcoming' || (m.teamAId !== teamId && m.teamBId !== teamId))
      );
      saveMatches(next);
      broadcast({ type: 'SYNC_MATCHES', matches: next });
      return next;
    });
  }, []);

  const addPlayer = useCallback((teamId: string, input: CreatePlayerInput) => {
    const cleanName = input.name.trim();
    if (!cleanName) return;
    const parts = cleanName.split(/\s+/);
    const autoShort =
      parts.length > 1 ? `${parts[0][0].toUpperCase()}. ${parts[parts.length - 1]}` : cleanName;
    const newPlayer: Player = {
      id: `${teamId}-p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: cleanName,
      shortName: input.shortName?.trim() || autoShort,
      role: input.role,
      battingStyle: input.battingStyle,
      bowlingStyle: input.bowlingStyle?.trim() || '—',
      jerseyNumber: input.jerseyNumber ?? 0,
      isCaptain: Boolean(input.isCaptain),
      isWicketKeeper: Boolean(input.isWicketKeeper),
    };
    setTeams((prev) => {
      const next = prev.map((t) => {
        if (t.id !== teamId) return t;
        const players = input.isCaptain
          ? t.players.map((p) => ({ ...p, isCaptain: false }))
          : [...t.players];
        return { ...t, players: [...players, newPlayer] };
      });
      saveTeams(next);
      broadcast({ type: 'SYNC_TEAMS', teams: next });
      return next;
    });
  }, []);

  const removePlayer = useCallback((teamId: string, playerId: string) => {
    setTeams((prev) => {
      const next = prev.map((t) =>
        t.id === teamId ? { ...t, players: t.players.filter((p) => p.id !== playerId) } : t
      );
      saveTeams(next);
      broadcast({ type: 'SYNC_TEAMS', teams: next });
      return next;
    });
  }, []);

  const updateTeam = useCallback(
    (teamId: string, patch: Partial<Omit<Team, 'id'>>) => {
      setTeams((prev) => {
        const next = prev.map((t) => (t.id === teamId ? { ...t, ...patch } : t));
        saveTeams(next);
        broadcast({ type: 'SYNC_TEAMS', teams: next });
        return next;
      });
    },
    []
  );

  const updatePlayer = useCallback(
    (teamId: string, playerId: string, patch: Partial<Omit<Player, 'id'>>) => {
      setTeams((prev) => {
        const next = prev.map((t) => {
          if (t.id !== teamId) return t;
          return {
            ...t,
            players: t.players.map((p) => (p.id === playerId ? { ...p, ...patch } : p)),
          };
        });
        saveTeams(next);
        broadcast({ type: 'SYNC_TEAMS', teams: next });
        return next;
      });
    },
    []
  );

  const createMatch = useCallback(
    (input: CreateMatchInput) => {
      setMatches((prev) => {
        const newMatch: Match = {
          id: `m-custom-${Date.now()}`,
          matchNumber: prev.length + 1,
          stage: input.stage,
          group: input.stage === 'Group A' ? 'A' : input.stage === 'Group B' ? 'B' : input.group,
          teamAId: input.teamAId,
          teamBId: input.teamBId,
          placeholderA: input.placeholderA,
          placeholderB: input.placeholderB,
          venue: input.venue || TOURNAMENT_INFO.venues[0],
          date: input.date,
          timeLabel: input.timeLabel,
          status: 'upcoming',
          oversPerSide: input.oversPerSide || 20,
          umpires: ['R. Narayanan', 'V. Deshmukh'],
          referee: 'Col. Arvind Kulkarni',
          pitchReport: 'Scheduled fixture — pitch report updated prior to toss.',
          weather: 'Clear sky',
          innings: [],
        };
        const next = renumberMatches([...prev, newMatch]);
        saveMatches(next);
        broadcast({ type: 'SYNC_MATCHES', matches: next });
        return next;
      });
    },
    []
  );

  const updateMatch = useCallback(
    (matchId: string, patch: Partial<Match>) => {
      setMatches((prev) => {
        const next = prev.map((m) => {
          if (m.id !== matchId) return m;
          const stage = patch.stage ?? m.stage;
          const group =
            stage === 'Group A' ? 'A' : stage === 'Group B' ? 'B' : stage.startsWith('Semi') || stage === 'Final' ? undefined : patch.group ?? m.group;
          return { ...m, ...patch, stage, group };
        });
        saveMatches(next);
        broadcast({ type: 'SYNC_MATCHES', matches: next });
        return next;
      });
    },
    []
  );

  const deleteMatch = useCallback((matchId: string) => {
    setMatches((prev) => {
      const next = renumberMatches(prev.filter((m) => m.id !== matchId));
      saveMatches(next);
      broadcast({ type: 'SYNC_MATCHES', matches: next });
      return next;
    });
  }, []);

  const moveMatch = useCallback((matchId: string, direction: 'up' | 'down') => {
    setMatches((prev) => {
      const idx = prev.findIndex((m) => m.id === matchId);
      if (idx === -1) return prev;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      const next = renumberMatches(copy);
      saveMatches(next);
      broadcast({ type: 'SYNC_MATCHES', matches: next });
      return next;
    });
  }, []);

  const generateRoundRobinFixtures = useCallback(
    (opts: RoundRobinOptions) => {
      setAutoSimulate(false);
      const grpATeams = teams.filter((t) => t.group === 'A').map((t) => t.id);
      const grpBTeams = teams.filter((t) => t.group === 'B').map((t) => t.id);
      const pairsA = buildRoundRobinPairs(grpATeams);
      const pairsB = buildRoundRobinPairs(grpBTeams);

      const generated: Match[] = [];
      const maxLen = Math.max(pairsA.length, pairsB.length);
      let dayOffset = 0;

      for (let i = 0; i < maxLen; i++) {
        if (pairsA[i]) {
          generated.push({
            id: `rr-a-${i + 1}-${Date.now()}`,
            matchNumber: generated.length + 1,
            stage: 'Group A',
            group: 'A',
            teamAId: pairsA[i][0],
            teamBId: pairsA[i][1],
            venue: opts.venueA,
            date: addDays(opts.startDate, dayOffset),
            timeLabel: opts.afternoonTime,
            status: 'upcoming',
            oversPerSide: opts.oversPerSide,
            umpires: ['R. Narayanan', 'V. Deshmukh'],
            referee: 'Col. Arvind Kulkarni',
            pitchReport: 'Balanced turf track ready for league play.',
            weather: 'Clear sky',
            innings: [],
          });
        }
        if (pairsB[i]) {
          generated.push({
            id: `rr-b-${i + 1}-${Date.now()}`,
            matchNumber: generated.length + 1,
            stage: 'Group B',
            group: 'B',
            teamAId: pairsB[i][0],
            teamBId: pairsB[i][1],
            venue: opts.venueB,
            date: addDays(opts.startDate, dayOffset),
            timeLabel: opts.eveningTime,
            status: 'upcoming',
            oversPerSide: opts.oversPerSide,
            umpires: ['S. Subramanian', 'A. Chatterjee'],
            referee: 'Col. Arvind Kulkarni',
            pitchReport: 'Evening floodlight surface.',
            weather: 'Clear evening',
            innings: [],
          });
        }
        dayOffset += 1;
      }

      // Add Knockouts (SF1, SF2, Final)
      generated.push(
        {
          id: `rr-sf1-${Date.now()}`,
          matchNumber: generated.length + 1,
          stage: 'Semi-Final 1',
          teamAId: '',
          teamBId: '',
          placeholderA: 'Group A #1',
          placeholderB: 'Group B #2',
          venue: opts.venueA,
          date: addDays(opts.startDate, dayOffset),
          timeLabel: opts.eveningTime,
          status: 'upcoming',
          oversPerSide: opts.oversPerSide,
          umpires: ['S. Subramanian', 'R. Narayanan'],
          referee: 'Col. Arvind Kulkarni',
          pitchReport: 'Semi-Final main pitch.',
          weather: 'Clear evening',
          innings: [],
        },
        {
          id: `rr-sf2-${Date.now()}`,
          matchNumber: generated.length + 1,
          stage: 'Semi-Final 2',
          teamAId: '',
          teamBId: '',
          placeholderA: 'Group B #1',
          placeholderB: 'Group A #2',
          venue: opts.venueB,
          date: addDays(opts.startDate, dayOffset + 1),
          timeLabel: opts.eveningTime,
          status: 'upcoming',
          oversPerSide: opts.oversPerSide,
          umpires: ['V. Deshmukh', 'A. Chatterjee'],
          referee: 'Col. Arvind Kulkarni',
          pitchReport: 'Semi-Final floodlight pitch.',
          weather: 'Clear evening',
          innings: [],
        },
        {
          id: `rr-final-${Date.now()}`,
          matchNumber: generated.length + 1,
          stage: 'Final',
          teamAId: '',
          teamBId: '',
          placeholderA: 'Winner SF 1',
          placeholderB: 'Winner SF 2',
          venue: opts.venueA,
          date: addDays(opts.startDate, dayOffset + 2),
          timeLabel: opts.eveningTime,
          status: 'upcoming',
          oversPerSide: opts.oversPerSide,
          umpires: ['S. Subramanian', 'V. Deshmukh'],
          referee: 'Col. Arvind Kulkarni',
          pitchReport: 'Grand Final championship strip.',
          weather: 'Clear championship night',
          innings: [],
        }
      );

      commitMatches(generated);
    },
    [teams, commitMatches]
  );

  const recordBall = useCallback(
    (matchId: string, input: ScoreBallInput) => {
      setMatches((prev) => {
        const next = prev.map((m) => (m.id === matchId ? applyBallToMatch(m, teams, input) : m));
        saveMatches(next);
        try {
          const ch = new BroadcastChannel(CHANNEL_NAME);
          ch.postMessage({ type: 'SYNC_MATCHES', matches: next });
          ch.close();
        } catch {
          // ignore
        }
        return next;
      });
    },
    [teams]
  );

  const undoBall = useCallback((matchId: string) => {
    setMatches((prev) => {
      const next = prev.map((m) => (m.id === matchId ? undoLastBallInMatch(m) : m));
      saveMatches(next);
      return next;
    });
  }, []);

  const swapStrike = useCallback((matchId: string) => {
    setMatches((prev) => {
      const next = prev.map((m) => {
        if (m.id !== matchId || m.innings.length === 0) return m;
        const idx = m.innings.length - 1;
        const inn = m.innings[idx];
        return {
          ...m,
          innings: m.innings.map((item, i) =>
            i === idx
              ? {
                  ...item,
                  currentStrikerId: inn.currentNonStrikerId,
                  currentNonStrikerId: inn.currentStrikerId,
                }
              : item
          ),
        };
      });
      saveMatches(next);
      return next;
    });
  }, []);

  const setBowler = useCallback((matchId: string, bowlerId: string) => {
    setMatches((prev) => {
      const next = prev.map((m) => {
        if (m.id !== matchId || m.innings.length === 0) return m;
        const idx = m.innings.length - 1;
        return {
          ...m,
          innings: m.innings.map((item, i) => (i === idx ? { ...item, currentBowlerId: bowlerId } : item)),
        };
      });
      saveMatches(next);
      return next;
    });
  }, []);

  const beginNextInnings = useCallback(
    (matchId: string) => {
      setMatches((prev) => {
        const next = prev.map((m) => (m.id === matchId ? startNextInnings(m, teams) : m));
        saveMatches(next);
        return next;
      });
    },
    [teams]
  );

  const startUpcomingMatch = useCallback(
    (matchId: string, tossWinnerId: string, tossDecision: 'bat' | 'bowl') => {
      setMatches((prev) => {
        const next = prev.map((m) =>
          m.id === matchId ? startMatchLive(m, teams, tossWinnerId, tossDecision) : m
        );
        saveMatches(next);
        return next;
      });
    },
    [teams]
  );

  const clearAllData = useCallback(() => {
    setAutoSimulate(false);
    commitTeams([]);
    commitMatches([]);
  }, [commitMatches, commitTeams]);

  const resetDemoData = clearAllData;

  // Optional live ball-by-ball auto-simulator for previewing the Google live experience
  useEffect(() => {
    if (!autoSimulate) return;
    const timer = window.setInterval(() => {
      const liveMatch = matches.find((m) => m.status === 'live');
      if (!liveMatch) {
        setAutoSimulate(false);
        return;
      }
      const r = Math.random();
      let input: ScoreBallInput;
      if (r < 0.24) input = { runsOffBat: 0 };
      else if (r < 0.56) input = { runsOffBat: 1 };
      else if (r < 0.70) input = { runsOffBat: 2 };
      else if (r < 0.83) input = { runsOffBat: 4 };
      else if (r < 0.91) input = { runsOffBat: 6 };
      else if (r < 0.95) input = { runsOffBat: 0, extraRuns: 1, extraType: 'wide' };
      else input = { runsOffBat: 0, isWicket: true, wicketType: Math.random() < 0.5 ? 'caught' : 'bowled' };
      recordBall(liveMatch.id, input);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [autoSimulate, matches, recordBall]);

  return {
    teams,
    matches,
    autoSimulate,
    setAutoSimulate,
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
    resetDemoData,
    clearAllData,
  };
}
