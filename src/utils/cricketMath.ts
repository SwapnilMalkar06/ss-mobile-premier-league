import {
  BallEvent,
  BatterStats,
  BowlerStats,
  ComputedInnings,
  FallOfWicket,
  Innings,
  Match,
  OverSummary,
  Partnership,
  Player,
  Team,
  TeamStanding,
  TournamentPlayerStat,
} from '../types/cricket';

export function formatOvers(legalBalls: number): string {
  const completedOvers = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completedOvers}.${rem}`;
}

export function ballsToOversDecimal(legalBalls: number): number {
  return legalBalls / 6;
}

export function getPlayerById(teams: Team[], playerId?: string): Player | undefined {
  if (!playerId) return undefined;
  for (const team of teams) {
    const found = team.players.find((p) => p.id === playerId);
    if (found) return found;
  }
  return undefined;
}

export function getTeamById(teams: Team[], teamId?: string): Team | undefined {
  if (!teamId) return undefined;
  return teams.find((t) => t.id === teamId);
}

export function buildDismissalText(event: BallEvent, teams: Team[]): string {
  const bowler = getPlayerById(teams, event.bowlerId);
  const bowlerName = bowler?.shortName ?? 'Bowler';
  const fielder = event.fielderName;
  switch (event.wicketType) {
    case 'bowled':
      return `b ${bowlerName}`;
    case 'lbw':
      return `lbw b ${bowlerName}`;
    case 'caught':
      if (fielder && fielder === bowlerName) return `c & b ${bowlerName}`;
      return fielder ? `c ${fielder} b ${bowlerName}` : `c sub b ${bowlerName}`;
    case 'stumped':
      return fielder ? `st ${fielder} b ${bowlerName}` : `st wk b ${bowlerName}`;
    case 'run out':
      return fielder ? `run out (${fielder})` : 'run out';
    case 'hit wicket':
      return `hit wicket b ${bowlerName}`;
    default:
      return `b ${bowlerName}`;
  }
}

export function computeInnings(innings: Innings, teams: Team[]): ComputedInnings {
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  const extras = {
    total: 0,
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
    penalties: 0,
  };

  const batterMap = new Map<string, BatterStats>();
  const ensureBatter = (playerId: string): BatterStats => {
    let b = batterMap.get(playerId);
    if (!b) {
      b = {
        playerId,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        dismissalText: 'not out',
        battingOrder: batterMap.size + 1,
      };
      batterMap.set(playerId, b);
    }
    return b;
  };

  // Seed openers if available
  if (innings.events.length > 0) {
    ensureBatter(innings.events[0].batterId);
    ensureBatter(innings.events[0].nonStrikerId);
  } else if (innings.currentStrikerId && innings.currentNonStrikerId) {
    ensureBatter(innings.currentStrikerId);
    ensureBatter(innings.currentNonStrikerId);
  }

  const bowlerMap = new Map<
    string,
    {
      legalBalls: number;
      runsConceded: number;
      wickets: number;
      wides: number;
      noBalls: number;
      dots: number;
      overRuns: Map<number, number>;
      overLegalBalls: Map<number, number>;
    }
  >();
  const ensureBowler = (playerId: string) => {
    let bw = bowlerMap.get(playerId);
    if (!bw) {
      bw = {
        legalBalls: 0,
        runsConceded: 0,
        wickets: 0,
        wides: 0,
        noBalls: 0,
        dots: 0,
        overRuns: new Map(),
        overLegalBalls: new Map(),
      };
      bowlerMap.set(playerId, bw);
    }
    return bw;
  };

  const fallOfWickets: FallOfWicket[] = [];
  const overMap = new Map<number, OverSummary>();
  const partnerships: Partnership[] = [];
  let activePair: Partnership | null = null;
  const wormPoints: { over: number; legalBalls: number; runs: number; wickets: number }[] = [
    { over: 0, legalBalls: 0, runs: 0, wickets: 0 },
  ];

  let lastOverRecorded = 0;

  for (const ev of innings.events) {
    runs += ev.totalRuns;
    if (ev.isLegal) legalBalls += 1;

    // Extras
    if (ev.extraRuns > 0) {
      extras.total += ev.extraRuns;
      if (ev.extraType === 'wide') extras.wides += ev.extraRuns;
      else if (ev.extraType === 'noball') extras.noBalls += ev.extraRuns;
      else if (ev.extraType === 'bye') extras.byes += ev.extraRuns;
      else if (ev.extraType === 'legbye') extras.legByes += ev.extraRuns;
      else if (ev.extraType === 'penalty') extras.penalties += ev.extraRuns;
    }

    // Batter
    const striker = ensureBatter(ev.batterId);
    ensureBatter(ev.nonStrikerId);
    if (ev.extraType !== 'wide') {
      striker.balls += 1;
    }
    striker.runs += ev.runsOffBat;
    if (ev.runsOffBat === 4) striker.fours += 1;
    if (ev.runsOffBat === 6) striker.sixes += 1;

    // Partnership
    const pairKey = [ev.batterId, ev.nonStrikerId].sort().join('|');
    const activeKey = activePair ? [activePair.batter1Id, activePair.batter2Id].sort().join('|') : '';
    if (!activePair || pairKey !== activeKey) {
      activePair = {
        batter1Id: ev.batterId,
        batter2Id: ev.nonStrikerId,
        runs: 0,
        balls: 0,
        batter1Runs: 0,
        batter1Balls: 0,
        batter2Runs: 0,
        batter2Balls: 0,
        fours: 0,
        sixes: 0,
        isCurrent: true,
        wicketIndex: fallOfWickets.length + 1,
      };
      partnerships.push(activePair);
    }
    activePair.runs += ev.totalRuns;
    if (ev.isLegal) activePair.balls += 1;
    if (ev.batterId === activePair.batter1Id) {
      activePair.batter1Runs += ev.runsOffBat;
      if (ev.extraType !== 'wide') activePair.batter1Balls += 1;
    } else {
      activePair.batter2Runs += ev.runsOffBat;
      if (ev.extraType !== 'wide') activePair.batter2Balls += 1;
    }
    if (ev.runsOffBat === 4) activePair.fours += 1;
    if (ev.runsOffBat === 6) activePair.sixes += 1;

    // Bowler
    const bw = ensureBowler(ev.bowlerId);
    if (ev.isLegal) bw.legalBalls += 1;
    const chargedToBowler =
      ev.extraType === 'bye' || ev.extraType === 'legbye' || ev.extraType === 'penalty'
        ? 0
        : ev.totalRuns;
    bw.runsConceded += chargedToBowler;
    bw.overRuns.set(ev.over, (bw.overRuns.get(ev.over) ?? 0) + chargedToBowler);
    if (ev.isLegal) {
      bw.overLegalBalls.set(ev.over, (bw.overLegalBalls.get(ev.over) ?? 0) + 1);
    }
    if (ev.extraType === 'wide') bw.wides += ev.extraRuns;
    if (ev.extraType === 'noball') bw.noBalls += 1;
    if (ev.isLegal && chargedToBowler === 0) bw.dots += 1;

    // Over summary
    let ov = overMap.get(ev.over);
    if (!ov) {
      ov = {
        overNumber: ev.over,
        bowlerId: ev.bowlerId,
        runs: 0,
        wickets: 0,
        totalScoreAfter: runs,
        totalWicketsAfter: wickets,
        events: [],
        isComplete: false,
      };
      overMap.set(ev.over, ov);
    }
    ov.runs += ev.totalRuns;
    ov.events.push(ev);

    // Wicket
    if (ev.isWicket) {
      wickets += 1;
      ov.wickets += 1;
      const dismissedId = ev.dismissedPlayerId ?? ev.batterId;
      const dismissed = ensureBatter(dismissedId);
      dismissed.isOut = true;
      dismissed.dismissalText = buildDismissalText(ev, teams);
      if (ev.wicketType !== 'run out') {
        bw.wickets += 1;
      }
      fallOfWickets.push({
        wicketNumber: wickets,
        score: runs,
        oversDisplay: formatOvers(legalBalls),
        playerId: dismissedId,
        dismissalText: dismissed.dismissalText,
      });
      if (activePair) {
        activePair.isCurrent = false;
        activePair = null;
      }
    }

    ov.totalScoreAfter = runs;
    ov.totalWicketsAfter = wickets;
    const ovLegalCount = ov.events.filter((e) => e.isLegal).length;
    ov.isComplete = ovLegalCount >= 6;

    // Record worm point at end of each over or end of innings
    if (ov.isComplete && ev.over > lastOverRecorded) {
      wormPoints.push({
        over: ev.over,
        legalBalls,
        runs,
        wickets,
      });
      lastOverRecorded = ev.over;
    }
  }

  // Push partial last over point if exists
  if (legalBalls > 0 && legalBalls % 6 !== 0) {
    wormPoints.push({
      over: Number((legalBalls / 6).toFixed(2)),
      legalBalls,
      runs,
      wickets,
    });
  }

  const batters: BatterStats[] = Array.from(batterMap.values())
    .sort((a, b) => a.battingOrder - b.battingOrder)
    .map((b) => ({
      ...b,
      strikeRate: b.balls > 0 ? Number(((b.runs / b.balls) * 100).toFixed(1)) : 0,
      isActive:
        !innings.isCompleted &&
        !b.isOut &&
        (b.playerId === innings.currentStrikerId || b.playerId === innings.currentNonStrikerId),
      isOnStrike: !innings.isCompleted && b.playerId === innings.currentStrikerId,
    }));

  const battedIds = new Set(batters.map((b) => b.playerId));
  const yetToBat = innings.playingXI.filter((id) => !battedIds.has(id));

  const bowlers: BowlerStats[] = Array.from(bowlerMap.entries()).map(([playerId, bw]) => {
    let maidens = 0;
    bw.overLegalBalls.forEach((lBalls, ovNum) => {
      if (lBalls >= 6 && (bw.overRuns.get(ovNum) ?? 0) === 0) maidens += 1;
    });
    const ovDec = bw.legalBalls / 6;
    return {
      playerId,
      legalBalls: bw.legalBalls,
      oversDisplay: formatOvers(bw.legalBalls),
      maidens,
      runsConceded: bw.runsConceded,
      wickets: bw.wickets,
      wides: bw.wides,
      noBalls: bw.noBalls,
      dots: bw.dots,
      economy: ovDec > 0 ? Number((bw.runsConceded / ovDec).toFixed(2)) : 0,
      isCurrent: !innings.isCompleted && playerId === innings.currentBowlerId,
    };
  });

  const overSummaries = Array.from(overMap.values()).sort((a, b) => a.overNumber - b.overNumber);
  const runRate = legalBalls > 0 ? Number(((runs / legalBalls) * 6).toFixed(2)) : 0;
  const lastPartnership = partnerships[partnerships.length - 1] ?? null;

  return {
    innings,
    runs,
    wickets,
    legalBalls,
    oversDisplay: formatOvers(legalBalls),
    runRate,
    extras,
    batters,
    yetToBat,
    bowlers,
    fallOfWickets,
    overSummaries,
    partnerships,
    currentPartnership: lastPartnership && lastPartnership.isCurrent ? lastPartnership : null,
    wormPoints,
  };
}

export function computeWinProbability(match: Match, teams: Team[]): { teamA: number; teamB: number } {
  if (match.status === 'completed') {
    if (match.winnerId === match.teamAId) return { teamA: 100, teamB: 0 };
    if (match.winnerId === match.teamBId) return { teamA: 0, teamB: 100 };
    return { teamA: 50, teamB: 50 };
  }
  if (match.status === 'upcoming' || match.innings.length === 0) {
    return { teamA: 50, teamB: 50 };
  }

  const maxBalls = match.oversPerSide * 6;
  if (match.innings.length === 1) {
    const inn1 = computeInnings(match.innings[0], teams);
    const battingIsA = inn1.innings.battingTeamId === match.teamAId;
    const projectedScore =
      inn1.legalBalls > 12 ? (inn1.runs / inn1.legalBalls) * maxBalls : inn1.runs + 140;
    const wicketsPenalty = inn1.wickets * 7;
    const eff = projectedScore - wicketsPenalty * 0.45;
    let batProb = 50 + (eff - 155) * 0.45;
    batProb = Math.max(18, Math.min(82, Math.round(batProb)));
    return battingIsA ? { teamA: batProb, teamB: 100 - batProb } : { teamA: 100 - batProb, teamB: batProb };
  }

  const inn1 = computeInnings(match.innings[0], teams);
  const inn2 = computeInnings(match.innings[1], teams);
  const target = inn1.runs + 1;
  const runsNeeded = target - inn2.runs;
  const ballsLeft = Math.max(0, maxBalls - inn2.legalBalls);
  const wicketsLeft = 10 - inn2.wickets;
  const chasingIsA = inn2.innings.battingTeamId === match.teamAId;

  if (runsNeeded <= 0) {
    return chasingIsA ? { teamA: 100, teamB: 0 } : { teamA: 0, teamB: 100 };
  }
  if (ballsLeft === 0 || wicketsLeft === 0) {
    return chasingIsA ? { teamA: 0, teamB: 100 } : { teamA: 100, teamB: 0 };
  }

  const rrr = (runsNeeded / ballsLeft) * 6;
  const resourceFactor = (wicketsLeft / 10) * 1.15;
  const difficulty = rrr - 8.4 * resourceFactor;
  let chaseProb = 52 - difficulty * 10.5;
  // Boost slightly if very close to target
  if (runsNeeded <= 12 && wicketsLeft >= 3) chaseProb += 10;
  chaseProb = Math.max(3, Math.min(97, Math.round(chaseProb)));
  return chasingIsA
    ? { teamA: chaseProb, teamB: 100 - chaseProb }
    : { teamA: 100 - chaseProb, teamB: chaseProb };
}

export function getMatchEquationText(match: Match, teams: Team[]): string {
  if (match.status === 'completed') {
    return match.resultText ?? 'Match completed';
  }
  if (match.status === 'upcoming') {
    if (match.tossWinnerId) {
      const winner = getTeamById(teams, match.tossWinnerId);
      return `${winner?.shortName} won the toss and elected to ${match.tossDecision}`;
    }
    return `Starts at ${match.timeLabel} · ${match.venue}`;
  }

  if (match.innings.length === 1) {
    const inn1 = computeInnings(match.innings[0], teams);
    const batting = getTeamById(teams, inn1.innings.battingTeamId);
    const projected = inn1.legalBalls > 0 ? Math.round((inn1.runs / inn1.legalBalls) * match.oversPerSide * 6) : 0;
    return `${batting?.name} batting · Projected score: ${projected} (${match.oversPerSide} ov)`;
  }

  const inn1 = computeInnings(match.innings[0], teams);
  const inn2 = computeInnings(match.innings[1], teams);
  const chasing = getTeamById(teams, inn2.innings.battingTeamId);
  const target = inn1.runs + 1;
  const runsNeeded = Math.max(0, target - inn2.runs);
  const ballsLeft = Math.max(0, match.oversPerSide * 6 - inn2.legalBalls);

  if (runsNeeded === 0) return `${chasing?.name} won by ${10 - inn2.wickets} wickets`;
  if (ballsLeft === 0 || inn2.wickets >= 10) {
    const defending = getTeamById(teams, inn1.innings.battingTeamId);
    return `${defending?.name} won by ${inn1.runs - inn2.runs} runs`;
  }
  const rrr = ((runsNeeded / ballsLeft) * 6).toFixed(2);
  return `${chasing?.name} need ${runsNeeded} runs in ${ballsLeft} balls · RRR ${rrr}`;
}

export function computeStandings(matches: Match[], teams: Team[], group: 'A' | 'B'): TeamStanding[] {
  const groupTeams = teams.filter((t) => t.group === group);
  const map = new Map<string, TeamStanding>();

  for (const team of groupTeams) {
    map.set(team.id, {
      team,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      noResult: 0,
      points: 0,
      runsScored: 0,
      oversFaced: 0,
      runsConceded: 0,
      oversBowled: 0,
      nrr: 0,
      form: [],
      position: 0,
      qualified: false,
    });
  }

  const groupMatches = matches
    .filter((m) => m.group === group && m.status === 'completed')
    .sort((a, b) => a.matchNumber - b.matchNumber);

  for (const m of groupMatches) {
    const sA = map.get(m.teamAId);
    const sB = map.get(m.teamBId);
    if (!sA || !sB) continue;

    sA.played += 1;
    sB.played += 1;

    if (m.isNoResult) {
      sA.noResult += 1;
      sB.noResult += 1;
      sA.points += 1;
      sB.points += 1;
      sA.form.push('NR');
      sB.form.push('NR');
      continue;
    }

    if (m.isTie) {
      sA.tied += 1;
      sB.tied += 1;
      sA.points += 1;
      sB.points += 1;
      sA.form.push('T');
      sB.form.push('T');
    } else if (m.winnerId === m.teamAId) {
      sA.won += 1;
      sA.points += 2;
      sB.lost += 1;
      sA.form.push('W');
      sB.form.push('L');
    } else if (m.winnerId === m.teamBId) {
      sB.won += 1;
      sB.points += 2;
      sA.lost += 1;
      sB.form.push('W');
      sA.form.push('L');
    }

    // NRR using ICC rule: if all out, full quota of overs applies
    if (m.innings.length === 2) {
      const inn1 = computeInnings(m.innings[0], teams);
      const inn2 = computeInnings(m.innings[1], teams);

      const ov1 = inn1.wickets >= 10 || inn1.innings.allOut ? m.oversPerSide : inn1.legalBalls / 6;
      const ov2 = inn2.wickets >= 10 || inn2.innings.allOut ? m.oversPerSide : inn2.legalBalls / 6;

      const bat1Standing = map.get(inn1.innings.battingTeamId);
      const bat2Standing = map.get(inn2.innings.battingTeamId);
      if (bat1Standing && bat2Standing) {
        bat1Standing.runsScored += inn1.runs;
        bat1Standing.oversFaced += ov1;
        bat1Standing.runsConceded += inn2.runs;
        bat1Standing.oversBowled += ov2;

        bat2Standing.runsScored += inn2.runs;
        bat2Standing.oversFaced += ov2;
        bat2Standing.runsConceded += inn1.runs;
        bat2Standing.oversBowled += ov1;
      }
    }
  }

  const standings = Array.from(map.values()).map((s) => {
    const forRate = s.oversFaced > 0 ? s.runsScored / s.oversFaced : 0;
    const againstRate = s.oversBowled > 0 ? s.runsConceded / s.oversBowled : 0;
    return {
      ...s,
      nrr: Number((forRate - againstRate).toFixed(3)),
      form: s.form.slice(-5),
    };
  });

  standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.nrr !== a.nrr) return b.nrr - a.nrr;
    return b.won - a.won;
  });

  return standings.map((s, idx) => ({
    ...s,
    position: idx + 1,
    qualified: idx < 2,
  }));
}

export function computeTournamentStats(matches: Match[], teams: Team[]): TournamentPlayerStat[] {
  const map = new Map<string, TournamentPlayerStat>();

  for (const team of teams) {
    for (const player of team.players) {
      map.set(player.id, {
        player,
        team,
        matches: 0,
        inningsBatted: 0,
        runs: 0,
        ballsFaced: 0,
        highestScore: 0,
        highestNotOut: false,
        fours: 0,
        sixes: 0,
        fifties: 0,
        strikeRate: 0,
        average: 0,
        inningsBowled: 0,
        wickets: 0,
        runsConceded: 0,
        ballsBowled: 0,
        economy: 0,
        bestFiguresW: 0,
        bestFiguresR: 999,
        maidens: 0,
        dots: 0,
      });
    }
  }

  const dismissals = new Map<string, number>();

  for (const m of matches) {
    if (m.status === 'upcoming') continue;
    const playedInMatch = new Set<string>();

    for (const inn of m.innings) {
      inn.playingXI.forEach((pid) => playedInMatch.add(pid));
      const comp = computeInnings(inn, teams);

      for (const b of comp.batters) {
        const st = map.get(b.playerId);
        if (!st) continue;
        if (b.balls > 0 || b.isOut || b.runs > 0) {
          st.inningsBatted += 1;
          st.runs += b.runs;
          st.ballsFaced += b.balls;
          st.fours += b.fours;
          st.sixes += b.sixes;
          if (b.runs >= 50) st.fifties += 1;
          if (b.runs > st.highestScore || (b.runs === st.highestScore && !b.isOut)) {
            st.highestScore = b.runs;
            st.highestNotOut = !b.isOut;
          }
          if (b.isOut) {
            dismissals.set(b.playerId, (dismissals.get(b.playerId) ?? 0) + 1);
          }
        }
      }

      for (const bw of comp.bowlers) {
        const st = map.get(bw.playerId);
        if (!st) continue;
        if (bw.legalBalls > 0) {
          st.inningsBowled += 1;
          st.wickets += bw.wickets;
          st.runsConceded += bw.runsConceded;
          st.ballsBowled += bw.legalBalls;
          st.maidens += bw.maidens;
          st.dots += bw.dots;
          if (
            bw.wickets > st.bestFiguresW ||
            (bw.wickets === st.bestFiguresW && bw.runsConceded < st.bestFiguresR)
          ) {
            st.bestFiguresW = bw.wickets;
            st.bestFiguresR = bw.runsConceded;
          }
        }
      }
    }

    playedInMatch.forEach((pid) => {
      const st = map.get(pid);
      if (st) st.matches += 1;
    });
  }

  return Array.from(map.values()).map((st) => {
    const outCount = dismissals.get(st.player.id) ?? 0;
    return {
      ...st,
      strikeRate: st.ballsFaced > 0 ? Number(((st.runs / st.ballsFaced) * 100).toFixed(1)) : 0,
      average: outCount > 0 ? Number((st.runs / outCount).toFixed(1)) : st.runs,
      economy:
        st.ballsBowled > 0 ? Number(((st.runsConceded / st.ballsBowled) * 6).toFixed(2)) : 0,
      bestFiguresR: st.bestFiguresW === 0 && st.bestFiguresR === 999 ? 0 : st.bestFiguresR,
    };
  });
}

export function getTeamDisplayName(match: Match, side: 'A' | 'B', teams: Team[]): string {
  const id = side === 'A' ? match.teamAId : match.teamBId;
  const team = getTeamById(teams, id);
  if (team) return team.name;
  return side === 'A' ? match.placeholderA ?? 'TBD' : match.placeholderB ?? 'TBD';
}

export function generateAutoCommentary(
  batterName: string,
  bowlerName: string,
  label: string,
  runsOffBat: number,
  extraType?: BallEvent['extraType'],
  wicketType?: BallEvent['wicketType'],
  fielderName?: string,
  isWicket?: boolean
): string {
  if (isWicket) {
    if (wicketType === 'bowled') {
      return `OUT! Cleans him up! ${bowlerName} beats ${batterName} on the inside edge and rattles the timber! Huge moment in the match.`;
    }
    if (wicketType === 'lbw') {
      return `OUT! Trapped in front! ${bowlerName} spears it onto the pad, umpire raises the finger immediately. ${batterName} has to walk back.`;
    }
    if (wicketType === 'caught') {
      return `OUT! Taken! ${batterName} tries to clear the infield off ${bowlerName} but picks out ${fielderName ?? 'the fielder'} cleanly. Massive breakthrough!`;
    }
    if (wicketType === 'stumped') {
      return `OUT! Sharp glovework! ${batterName} dances down, misses, and ${fielderName ?? 'the keeper'} whips the bails off in a flash!`;
    }
    if (wicketType === 'run out') {
      return `OUT! Direct hit / sharp relay by ${fielderName ?? 'the fielder'}! ${batterName} is caught well short of the crease. Dramatic stuff!`;
    }
    return `OUT! ${batterName} dismissed off ${bowlerName}!`;
  }
  if (extraType === 'wide') {
    return `${bowlerName} strays down the leg side, called wide by the umpire. Extra run gifted.`;
  }
  if (extraType === 'noball') {
    return `NO BALL! Overstepped by ${bowlerName}. Free hit coming up! ${runsOffBat > 0 ? `${batterName} adds ${runsOffBat} off the bat.` : ''}`.trim();
  }
  if (extraType === 'legbye') {
    return `Tucked off the pad by ${batterName} for ${label}, umpire signals leg bye.`;
  }
  if (extraType === 'bye') {
    return `Beats the batter and the keeper dives late — they pinch a quick bye.`;
  }
  if (runsOffBat === 6) {
    const sixLines = [
      `MASSIVE SIX! ${batterName} launches ${bowlerName} deep into the stands over long-on! The crowd erupts!`,
      `BOOM! Clean strike from ${batterName} — flat-batted six over deep mid-wicket!`,
      `STAND AND DELIVER! ${batterName} gets right under it and dispatches ${bowlerName} for a towering maximum!`,
    ];
    return sixLines[(batterName.length + bowlerName.length) % sixLines.length];
  }
  if (runsOffBat === 4) {
    const fourLines = [
      `FOUR! Cracked through the covers by ${batterName}! Pure timing, races across the turf.`,
      `FOUR! Short and punished — ${batterName} pulls ${bowlerName} firmly to the square-leg fence.`,
      `FOUR! Clever late cut behind point, splits the gap with surgical precision!`,
    ];
    return fourLines[(batterName.length + bowlerName.length) % fourLines.length];
  }
  if (runsOffBat === 3) {
    return `Timed nicely into the deep pocket — great running between the wickets by ${batterName} for 3.`;
  }
  if (runsOffBat === 2) {
    return `Worked into the gap on the on-side, comfortable brace taken by ${batterName}.`;
  }
  if (runsOffBat === 1) {
    return `Soft hands from ${batterName}, taps it into space and rotates the strike cleanly.`;
  }
  return `Dot ball. Good tight line from ${bowlerName}, ${batterName} defends solidly back down the pitch.`;
}
