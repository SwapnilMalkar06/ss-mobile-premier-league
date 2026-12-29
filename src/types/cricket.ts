export type GroupId = 'A' | 'B';

export type PlayerRole = 'Batter' | 'Bowler' | 'All-rounder' | 'WK-Batter';

export interface Player {
  id: string;
  name: string;
  shortName: string;
  role: PlayerRole;
  battingStyle: 'RHB' | 'LHB';
  bowlingStyle: string;
  jerseyNumber: number;
  isCaptain?: boolean;
  isViceCaptain?: boolean;
  isWicketKeeper?: boolean;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  group: GroupId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  zone: string;
  tagline: string;
  coach: string;
  logoUrl?: string; // Custom uploaded data URL (PNG/JPG/WEBP/SVG)
  players: Player[];
}

export type ExtraType = 'wide' | 'noball' | 'bye' | 'legbye' | 'penalty';
export type WicketType = 'bowled' | 'caught' | 'lbw' | 'run out' | 'stumped' | 'hit wicket';

export interface BallEvent {
  id: string;
  over: number; // 1-indexed over number (e.g., 1..20)
  ballInOver: number; // legal ball number within over (1..6, or 0 for extra before ball 1)
  label: string; // pill text: '0','1','2','3','4','6','W','Wd','Nb','Lb','B'
  runsOffBat: number;
  extraRuns: number;
  extraType?: ExtraType;
  totalRuns: number;
  isLegal: boolean;
  isWicket: boolean;
  wicketType?: WicketType;
  dismissedPlayerId?: string;
  fielderName?: string;
  batterId: string;
  nonStrikerId: string;
  bowlerId: string;
  commentary: string;
  timestamp: string;
}

export interface Innings {
  inningNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  maxOvers: number;
  playingXI: string[];
  events: BallEvent[];
  currentStrikerId?: string;
  currentNonStrikerId?: string;
  currentBowlerId?: string;
  isCompleted: boolean;
  allOut?: boolean;
}

export type MatchStage = 'Group A' | 'Group B' | 'Semi-Final 1' | 'Semi-Final 2' | 'Final';
export type MatchStatus = 'live' | 'completed' | 'upcoming';

export interface Match {
  id: string;
  matchNumber: number;
  stage: MatchStage;
  group?: GroupId;
  teamAId: string;
  teamBId: string;
  venue: string;
  date: string; // YYYY-MM-DD
  timeLabel: string;
  status: MatchStatus;
  oversPerSide: number;
  tossWinnerId?: string;
  tossDecision?: 'bat' | 'bowl';
  umpires: [string, string];
  referee: string;
  pitchReport: string;
  weather: string;
  innings: Innings[];
  winnerId?: string;
  resultText?: string;
  isTie?: boolean;
  isNoResult?: boolean;
  playerOfMatchId?: string;
  placeholderA?: string;
  placeholderB?: string;
}

export interface BatterStats {
  playerId: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissalText: string;
  isOnStrike?: boolean;
  isActive?: boolean;
  battingOrder: number;
}

export interface BowlerStats {
  playerId: string;
  legalBalls: number;
  oversDisplay: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
  economy: number;
  dots: number;
  isCurrent?: boolean;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  oversDisplay: string;
  playerId: string;
  dismissalText: string;
}

export interface OverSummary {
  overNumber: number;
  bowlerId: string;
  runs: number;
  wickets: number;
  totalScoreAfter: number;
  totalWicketsAfter: number;
  events: BallEvent[];
  isComplete: boolean;
}

export interface Partnership {
  batter1Id: string;
  batter2Id: string;
  runs: number;
  balls: number;
  batter1Runs: number;
  batter1Balls: number;
  batter2Runs: number;
  batter2Balls: number;
  fours: number;
  sixes: number;
  isCurrent: boolean;
  wicketIndex: number;
}

export interface ComputedInnings {
  innings: Innings;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversDisplay: string;
  runRate: number;
  extras: {
    total: number;
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalties: number;
  };
  batters: BatterStats[];
  yetToBat: string[];
  bowlers: BowlerStats[];
  fallOfWickets: FallOfWicket[];
  overSummaries: OverSummary[];
  partnerships: Partnership[];
  currentPartnership: Partnership | null;
  wormPoints: { over: number; legalBalls: number; runs: number; wickets: number }[];
}

export interface TeamStanding {
  team: Team;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  runsScored: number;
  oversFaced: number;
  runsConceded: number;
  oversBowled: number;
  nrr: number;
  form: ('W' | 'L' | 'T' | 'NR')[];
  position: number;
  qualified: boolean;
}

export interface TournamentPlayerStat {
  player: Player;
  team: Team;
  matches: number;
  inningsBatted: number;
  runs: number;
  ballsFaced: number;
  highestScore: number;
  highestNotOut: boolean;
  fours: number;
  sixes: number;
  fifties: number;
  strikeRate: number;
  average: number;
  inningsBowled: number;
  wickets: number;
  runsConceded: number;
  ballsBowled: number;
  economy: number;
  bestFiguresW: number;
  bestFiguresR: number;
  maidens: number;
  dots: number;
}

export type AppRoute = 'home' | 'match' | 'matches' | 'points' | 'teams' | 'stats' | 'bracket' | 'scorer';
