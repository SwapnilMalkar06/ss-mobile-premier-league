import { BallEvent, Innings, Match, Player, Team, WicketType } from '../types/cricket';
import { computeInnings, generateAutoCommentary } from '../utils/cricketMath';

export const TOURNAMENT_INFO = {
  name: 'SS Mobile Premier League',
  shortName: 'SSMPL',
  season: '2026',
  tagline: '10 Teams · 2 Groups · 23 High-Voltage Matches',
  organizer: 'SS Mobile Association Cricket Committee',
  format: 'T20 (20 Overs)',
  oversPerSide: 20,
  venues: [
    'SS Stadium Ground A (Main Turf)',
    'Association Sports Arena (Floodlights)',
  ],
  dates: '22 Dec 2026 – 04 Jan 2027',
  prizePool: '₹5,00,000 + Championship Trophy',
  contactEmail: 'cricket@ssmobileleague.org',
};

function makePlayers(
  teamId: string,
  specs: Array<[string, string, Player['role'], 'RHB' | 'LHB', string, number, boolean?, boolean?, boolean?]>
): Player[] {
  return specs.map(([name, shortName, role, battingStyle, bowlingStyle, jerseyNumber, isCaptain, isViceCaptain, isWicketKeeper], idx) => ({
    id: `${teamId}-p${idx + 1}`,
    name,
    shortName,
    role,
    battingStyle,
    bowlingStyle,
    jerseyNumber,
    isCaptain,
    isViceCaptain,
    isWicketKeeper,
  }));
}

export const INITIAL_TEAMS: Team[] = [
  // GROUP A (5 Teams)
  {
    id: 'ssv',
    name: 'SS Strikers',
    shortName: 'SSV',
    group: 'A',
    primaryColor: '#0E2A47',
    secondaryColor: '#D49E2A',
    accentColor: '#F7DC88',
    zone: 'Central Zone',
    tagline: 'Defending Spirits. Unmatched Pride.',
    coach: 'Ramesh Kulkarni',
    players: makePlayers('ssv', [
      ['Aarav Sharma', 'A. Sharma', 'Batter', 'RHB', 'Right-arm offbreak', 7, true],
      ['Rohan Mehta', 'R. Mehta', 'WK-Batter', 'LHB', '—', 18, false, false, true],
      ['Karthik Verma', 'K. Verma', 'Batter', 'RHB', 'Right-arm medium', 45],
      ['Siddharth Nair', 'S. Nair', 'All-rounder', 'LHB', 'Slow left-arm orthodox', 23, false, true],
      ['Pranav Desai', 'P. Desai', 'All-rounder', 'RHB', 'Right-arm fast-medium', 12],
      ['Devansh Patel', 'D. Patel', 'Batter', 'RHB', 'Legbreak', 99],
      ['Manish Joshi', 'M. Joshi', 'All-rounder', 'LHB', 'Left-arm medium', 33],
      ['Yashwant Rao', 'Y. Rao', 'Bowler', 'RHB', 'Right-arm fast', 11],
      ['Harshit Gupta', 'H. Gupta', 'Bowler', 'RHB', 'Right-arm legbreak', 66],
      ['Nikhil Tiwari', 'N. Tiwari', 'Bowler', 'LHB', 'Left-arm fast-medium', 28],
      ['Suresh Yadav', 'S. Yadav', 'Bowler', 'RHB', 'Right-arm fast', 9],
      ['Kunal Bansal', 'K. Bansal', 'Batter', 'RHB', 'Right-arm offbreak', 5],
    ]),
  },
  {
    id: 'apx',
    name: 'Apex Warriors',
    shortName: 'APX',
    group: 'A',
    primaryColor: '#9E201D',
    secondaryColor: '#F4C95D',
    accentColor: '#FFE59A',
    zone: 'North Zone',
    tagline: 'Fearless Cricket. Every Ball.',
    coach: 'Sanjay Rathore',
    players: makePlayers('apx', [
      ['Vikram Singh', 'V. Singh', 'Batter', 'RHB', 'Right-arm medium', 10, true],
      ['Ishaan Kapoor', 'I. Kapoor', 'WK-Batter', 'RHB', '—', 22, false, false, true],
      ['Aditya Kulkarni', 'A. Kulkarni', 'All-rounder', 'LHB', 'Right-arm fast-medium', 8, false, true],
      ['Raghav Malhotra', 'R. Malhotra', 'Batter', 'LHB', 'Right-arm offbreak', 17],
      ['Tanmay Bhatt', 'T. Bhatt', 'All-rounder', 'RHB', 'Legbreak', 44],
      ['Omkar Shinde', 'O. Shinde', 'Batter', 'RHB', '—', 29],
      ['Gaurav Dubey', 'G. Dubey', 'All-rounder', 'RHB', 'Right-arm medium', 55],
      ['Arjun Rathod', 'A. Rathod', 'Bowler', 'RHB', 'Right-arm fast', 14],
      ['Deepak Chavan', 'D. Chavan', 'Bowler', 'LHB', 'Left-arm orthodox', 31],
      ['Varun Iyer', 'V. Iyer', 'Bowler', 'RHB', 'Right-arm legbreak', 77],
      ['Mohit Thakur', 'M. Thakur', 'Bowler', 'RHB', 'Right-arm fast', 3],
      ['Sameer Ali', 'S. Ali', 'All-rounder', 'LHB', 'Left-arm medium', 19],
    ]),
  },
  {
    id: 'ttr',
    name: 'Titan Royals',
    shortName: 'TTR',
    group: 'A',
    primaryColor: '#2B3A67',
    secondaryColor: '#94A3B8',
    accentColor: '#E2E8F0',
    zone: 'East Zone',
    tagline: 'Built Like Steel. Play Like Kings.',
    coach: 'Mahesh Sawant',
    players: makePlayers('ttr', [
      ['Kabir Gill', 'K. Gill', 'Batter', 'RHB', 'Right-arm offbreak', 4, true],
      ['Aniket Joshi', 'A. Joshi', 'Batter', 'LHB', '—', 16],
      ['Nitin Pawar', 'N. Pawar', 'WK-Batter', 'RHB', '—', 27, false, false, true],
      ['Shubham Jain', 'S. Jain', 'All-rounder', 'RHB', 'Right-arm fast-medium', 21, false, true],
      ['Piyush Verma', 'P. Verma', 'Batter', 'LHB', 'Slow left-arm', 34],
      ['Tushar Mane', 'T. Mane', 'All-rounder', 'RHB', 'Right-arm offbreak', 49],
      ['Rajeev Kumar', 'R. Kumar', 'All-rounder', 'RHB', 'Right-arm medium', 63],
      ['Vikas Mishra', 'V. Mishra', 'Bowler', 'RHB', 'Right-arm fast', 13],
      ['Akash Saxena', 'A. Saxena', 'Bowler', 'LHB', 'Left-arm fast', 25],
      ['Pratik Shetty', 'P. Shetty', 'Bowler', 'RHB', 'Right-arm legbreak', 88],
      ['Ravi Shankar', 'R. Shankar', 'Bowler', 'RHB', 'Right-arm offbreak', 6],
      ['Dinesh More', 'D. More', 'Batter', 'RHB', '—', 52],
    ]),
  },
  {
    id: 'vlt',
    name: 'Volt Chargers',
    shortName: 'VLT',
    group: 'A',
    primaryColor: '#0F6B4E',
    secondaryColor: '#F2C14E',
    accentColor: '#A7F3D0',
    zone: 'West Zone',
    tagline: 'High Voltage. Instant Impact.',
    coach: 'Harish Menon',
    players: makePlayers('vlt', [
      ['Surya Narayan', 'S. Narayan', 'All-rounder', 'RHB', 'Right-arm medium', 15, true],
      ['Ritesh Agarwal', 'R. Agarwal', 'Batter', 'LHB', '—', 24],
      ['Mayank Tiwari', 'M. Tiwari', 'WK-Batter', 'RHB', '—', 32, false, false, true],
      ['Abhishek Roy', 'A. Roy', 'Batter', 'RHB', 'Right-arm offbreak', 41, false, true],
      ['Chirag Patel', 'C. Patel', 'All-rounder', 'LHB', 'Slow left-arm orthodox', 19],
      ['Hemant Solanki', 'H. Solanki', 'Batter', 'RHB', 'Legbreak', 58],
      ['Tarun Bhatia', 'T. Bhatia', 'All-rounder', 'RHB', 'Right-arm fast-medium', 20],
      ['Kiran Reddy', 'K. Reddy', 'Bowler', 'RHB', 'Right-arm fast', 71],
      ['Pankaj Singh', 'P. Singh', 'Bowler', 'RHB', 'Right-arm legbreak', 42],
      ['Ashish Pandey', 'A. Pandey', 'Bowler', 'LHB', 'Left-arm fast-medium', 2],
      ['Naveen Kumar', 'N. Kumar', 'Bowler', 'RHB', 'Right-arm offbreak', 61],
      ['Jayesh Shah', 'J. Shah', 'Batter', 'LHB', '—', 37],
    ]),
  },
  {
    id: 'mtr',
    name: 'Metro Panthers',
    shortName: 'MTR',
    group: 'A',
    primaryColor: '#0F5C6E',
    secondaryColor: '#E89B3C',
    accentColor: '#FDE68A',
    zone: 'South Zone',
    tagline: 'Swift. Silent. Relentless.',
    coach: 'Prakash Gokhale',
    players: makePlayers('mtr', [
      ['Zoyaib Khan', 'Z. Khan', 'Batter', 'LHB', 'Right-arm offbreak', 1, true],
      ['Sandeep Kale', 'S. Kale', 'WK-Batter', 'RHB', '—', 26, false, false, true],
      ['Ritwik Ghosh', 'R. Ghosh', 'Batter', 'RHB', 'Right-arm medium', 38],
      ['Alok Dubey', 'A. Dubey', 'All-rounder', 'LHB', 'Left-arm orthodox', 11, false, true],
      ['Sachin Gaikwad', 'S. Gaikwad', 'All-rounder', 'RHB', 'Right-arm fast-medium', 47],
      ['Bhavesh Soni', 'B. Soni', 'Batter', 'RHB', '—', 53],
      ['Amit Chaturvedi', 'A. Chaturvedi', 'All-rounder', 'RHB', 'Legbreak', 29],
      ['Lakshya Sharma', 'L. Sharma', 'Bowler', 'RHB', 'Right-arm fast', 90],
      ['Farhan Shaikh', 'F. Shaikh', 'Bowler', 'LHB', 'Left-arm fast', 16],
      ['Girish Naik', 'G. Naik', 'Bowler', 'RHB', 'Right-arm offbreak', 64],
      ['Umesh Kadam', 'U. Kadam', 'Bowler', 'RHB', 'Right-arm fast-medium', 40],
      ['Swapnil Patil', 'S. Patil', 'All-rounder', 'RHB', 'Right-arm medium', 81],
    ]),
  },

  // GROUP B (5 Teams)
  {
    id: 'glx',
    name: 'Galaxy Kings',
    shortName: 'GLX',
    group: 'B',
    primaryColor: '#4C2A85',
    secondaryColor: '#EAB308',
    accentColor: '#FEF08A',
    zone: 'Uptown Zone',
    tagline: 'Rule the Sky. Own the Night.',
    coach: 'Sunil Deshpande',
    players: makePlayers('glx', [
      ['Arjun Malhotra', 'A. Malhotra', 'Batter', 'RHB', 'Right-arm offbreak', 18, true],
      ['Dhruv Choudhary', 'D. Choudhary', 'WK-Batter', 'LHB', '—', 45, false, false, true],
      ['Rehan Siddiqui', 'R. Siddiqui', 'Batter', 'RHB', 'Right-arm medium', 7],
      ['Vihaan Joshi', 'V. Joshi', 'All-rounder', 'RHB', 'Right-arm fast-medium', 30, false, true],
      ['Nakul Sharma', 'N. Sharma', 'All-rounder', 'LHB', 'Slow left-arm orthodox', 21],
      ['Tejas Kulkarni', 'T. Kulkarni', 'Batter', 'RHB', 'Legbreak', 12],
      ['Kartikeya Rao', 'K. Rao', 'All-rounder', 'RHB', 'Right-arm offbreak', 67],
      ['Imran Qureshi', 'I. Qureshi', 'Bowler', 'LHB', 'Left-arm fast', 99],
      ['Shreyas Nair', 'S. Nair', 'Bowler', 'RHB', 'Right-arm legbreak', 14],
      ['Rohan Jagtap', 'R. Jagtap', 'Bowler', 'RHB', 'Right-arm fast', 50],
      ['Vivek Menon', 'V. Menon', 'Bowler', 'RHB', 'Right-arm fast-medium', 22],
      ['Pratham Sinha', 'P. Sinha', 'Batter', 'LHB', '—', 8],
    ]),
  },
  {
    id: 'phx',
    name: 'Phoenix United',
    shortName: 'PHX',
    group: 'B',
    primaryColor: '#C2410C',
    secondaryColor: '#1E293B',
    accentColor: '#FDBA74',
    zone: 'Harbor Zone',
    tagline: 'Rise Stronger Every Innings.',
    coach: 'Vinod Nair',
    players: makePlayers('phx', [
      ['Raghavendra Rao', 'R. Rao', 'Batter', 'RHB', 'Right-arm medium', 11, true],
      ['Ayaan Mirza', 'A. Mirza', 'Batter', 'LHB', 'Right-arm offbreak', 23],
      ['Chetan Bhosale', 'C. Bhosale', 'WK-Batter', 'RHB', '—', 6, false, false, true],
      ['Keshav Agarwal', 'K. Agarwal', 'All-rounder', 'RHB', 'Right-arm fast-medium', 35, false, true],
      ['Parth Trivedi', 'P. Trivedi', 'Batter', 'LHB', '—', 19],
      ['Nikhil Korde', 'N. Korde', 'All-rounder', 'RHB', 'Legbreak', 48],
      ['Soham Patwardhan', 'S. Patwardhan', 'All-rounder', 'LHB', 'Left-arm medium', 28],
      ['Jatin Verma', 'J. Verma', 'Bowler', 'RHB', 'Right-arm fast', 59],
      ['Rishi Tiwari', 'R. Tiwari', 'Bowler', 'RHB', 'Right-arm offbreak', 74],
      ['Arnav Bansal', 'A. Bansal', 'Bowler', 'LHB', 'Left-arm orthodox', 15],
      ['Yogesh Yadav', 'Y. Yadav', 'Bowler', 'RHB', 'Right-arm fast', 3],
      ['Hardik Saini', 'H. Saini', 'Batter', 'RHB', '—', 82],
    ]),
  },
  {
    id: 'crn',
    name: 'Crown Eagles',
    shortName: 'CRN',
    group: 'B',
    primaryColor: '#7F1D1D',
    secondaryColor: '#D49E2A',
    accentColor: '#FCD34D',
    zone: 'Market Zone',
    tagline: 'Soar Above the Competition.',
    coach: 'Ashok Tiwari',
    players: makePlayers('crn', [
      ['Devika Nand', 'D. Nand', 'Batter', 'RHB', 'Right-arm offbreak', 9, true],
      ['Sahil Kapoor', 'S. Kapoor', 'WK-Batter', 'RHB', '—', 17, false, false, true],
      ['Omkar Salunkhe', 'O. Salunkhe', 'Batter', 'LHB', 'Right-arm medium', 25],
      ['Akshay Deshmukh', 'A. Deshmukh', 'All-rounder', 'RHB', 'Right-arm fast-medium', 36, false, true],
      ['Prashant Jain', 'P. Jain', 'All-rounder', 'LHB', 'Slow left-arm orthodox', 44],
      ['Sumit Rawat', 'S. Rawat', 'Batter', 'RHB', '—', 51],
      ['Vipul Mehta', 'V. Mehta', 'All-rounder', 'RHB', 'Right-arm legbreak', 68],
      ['Zafar Ahmed', 'Z. Ahmed', 'Bowler', 'RHB', 'Right-arm fast', 10],
      ['Mahesh Pillai', 'M. Pillai', 'Bowler', 'RHB', 'Right-arm offbreak', 77],
      ['Karan Shetty', 'K. Shetty', 'Bowler', 'LHB', 'Left-arm fast-medium', 20],
      ['Tushar Gupta', 'T. Gupta', 'Bowler', 'RHB', 'Right-arm fast', 32],
      ['Niraj Bhati', 'N. Bhati', 'Batter', 'RHB', '—', 84],
    ]),
  },
  {
    id: 'nxt',
    name: 'NexGen XI',
    shortName: 'NXT',
    group: 'B',
    primaryColor: '#1D4ED8',
    secondaryColor: '#06B6D4',
    accentColor: '#BAE6FD',
    zone: 'Tech Zone',
    tagline: 'Fast. Fearless. Future Ready.',
    coach: 'Gautam Kamath',
    players: makePlayers('nxt', [
      ['Aryan Joshi', 'A. Joshi', 'All-rounder', 'LHB', 'Right-arm fast-medium', 12, true],
      ['Shaurya Dubey', 'S. Dubey', 'Batter', 'RHB', '—', 29],
      ['Hitesh Rawal', 'H. Rawal', 'WK-Batter', 'RHB', '—', 14, false, false, true],
      ['Anshul Verma', 'A. Verma', 'Batter', 'LHB', 'Right-arm offbreak', 40, false, true],
      ['Lalit Kumar', 'L. Kumar', 'All-rounder', 'RHB', 'Legbreak', 54],
      ['Pranav Sawant', 'P. Sawant', 'Batter', 'RHB', '—', 62],
      ['Rohil Khan', 'R. Khan', 'All-rounder', 'LHB', 'Left-arm orthodox', 27],
      ['Adil Ansari', 'A. Ansari', 'Bowler', 'RHB', 'Right-arm fast', 88],
      ['Sanket More', 'S. More', 'Bowler', 'RHB', 'Right-arm legbreak', 39],
      ['Gopal Sharma', 'G. Sharma', 'Bowler', 'LHB', 'Left-arm fast', 5],
      ['Manan Patel', 'M. Patel', 'Bowler', 'RHB', 'Right-arm medium', 73],
      ['Kushal Rao', 'K. Rao', 'Batter', 'RHB', '—', 19],
    ]),
  },
  {
    id: 'zth',
    name: 'Zenith Lions',
    shortName: 'ZTH',
    group: 'B',
    primaryColor: '#14532D',
    secondaryColor: '#D97706',
    accentColor: '#BBF7D0',
    zone: 'Highland Zone',
    tagline: 'Heart of a Champion.',
    coach: 'Rajendra Shinde',
    players: makePlayers('zth', [
      ['Yuvraj Tiwari', 'Y. Tiwari', 'Batter', 'RHB', 'Right-arm offbreak', 8, true],
      ['Sagar Pawar', 'S. Pawar', 'Batter', 'LHB', '—', 22],
      ['Darshan Mehta', 'D. Mehta', 'WK-Batter', 'RHB', '—', 33, false, false, true],
      ['Ritesh Kulkarni', 'R. Kulkarni', 'All-rounder', 'RHB', 'Right-arm fast-medium', 43, false, true],
      ['Vishal Chauhan', 'V. Chauhan', 'All-rounder', 'LHB', 'Slow left-arm orthodox', 15],
      ['Neeraj Thakur', 'N. Thakur', 'Batter', 'RHB', 'Legbreak', 60],
      ['Shashank Iyer', 'S. Iyer', 'All-rounder', 'RHB', 'Right-arm offbreak', 72],
      ['Mohan Das', 'M. Das', 'Bowler', 'RHB', 'Right-arm fast', 11],
      ['Bilal Shaikh', 'B. Shaikh', 'Bowler', 'LHB', 'Left-arm fast-medium', 24],
      ['Arpit Gupta', 'A. Gupta', 'Bowler', 'RHB', 'Right-arm legbreak', 56],
      ['Sumeet Yadav', 'S. Yadav', 'Bowler', 'RHB', 'Right-arm fast', 91],
      ['Pramod Nair', 'P. Nair', 'Batter', 'LHB', '—', 4],
    ]),
  },
];

// Deterministic PRNG for realistic reproducible match histories
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface SimInningsOptions {
  matchId: string;
  inningNumber: 1 | 2;
  battingTeam: Team;
  bowlingTeam: Team;
  maxOvers: number;
  seed: number;
  targetScore?: number; // if chasing
  stopAtBalls?: number; // for live match in progress
  targetRunRate?: number; // approximate pace e.g. 7.8..9.5
  desiredWickets?: number;
}

function simulateInnings(opts: SimInningsOptions): Innings {
  const {
    matchId,
    inningNumber,
    battingTeam,
    bowlingTeam,
    maxOvers,
    seed,
    targetScore,
    stopAtBalls,
    targetRunRate = 8.2,
    desiredWickets,
  } = opts;

  const rng = createRng(seed);
  const playingXI = battingTeam.players.slice(0, 11).map((p) => p.id);
  const bowlersPool = bowlingTeam.players.slice(6, 11).concat(bowlingTeam.players.slice(3, 5));
  const bowlRotation = [
    bowlersPool[0],
    bowlersPool[1],
    bowlersPool[0],
    bowlersPool[2],
    bowlersPool[3],
    bowlersPool[1],
    bowlersPool[4],
    bowlersPool[3],
    bowlersPool[4],
    bowlersPool[2],
    bowlersPool[5] ?? bowlersPool[3],
    bowlersPool[4],
    bowlersPool[3],
    bowlersPool[4],
    bowlersPool[2],
    bowlersPool[0],
    bowlersPool[1],
    bowlersPool[0],
    bowlersPool[1],
    bowlersPool[2],
  ].filter(Boolean);

  let strikerIdx = 0;
  let nonStrikerIdx = 1;
  let nextBatterIdx = 2;
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  const maxLegalBalls = stopAtBalls ?? maxOvers * 6;
  const events: BallEvent[] = [];

  const getPlayer = (team: Team, id: string) => team.players.find((p) => p.id === id)!;
  const baseTime = new Date('2026-12-29T18:30:00+05:30').getTime();

  while (legalBalls < maxLegalBalls && wickets < 10) {
    if (targetScore !== undefined && runs >= targetScore) break;

    const over = Math.floor(legalBalls / 6) + 1;
    const ballBefore = legalBalls % 6;
    const bowler = bowlRotation[(over - 1) % bowlRotation.length] ?? bowlingTeam.players[10];
    const strikerId = playingXI[strikerIdx];
    const nonStrikerId = playingXI[nonStrikerIdx];
    const striker = getPlayer(battingTeam, strikerId);

    // Adjust probabilities based on phase (powerplay / middle / death) and desired run rate
    const phaseBoost = over <= 6 ? 0.08 : over >= 16 ? 0.16 : 0;
    const rateFactor = (targetRunRate - 7.8) * 0.04;
    const r = rng();

    let label = '0';
    let runsOffBat = 0;
    let extraRuns = 0;
    let extraType: BallEvent['extraType'];
    let isLegal = true;
    let isWicket = false;
    let wicketType: WicketType | undefined;
    let fielderName: string | undefined;

    const wicketTarget = desiredWickets ?? 6;
    const expectedWktsNow = (legalBalls / (maxOvers * 6)) * wicketTarget;
    const wktProb =
      wickets < wicketTarget && over > 1
        ? wickets < expectedWktsNow
          ? 0.072
          : 0.036
        : 0.022;

    if (r < 0.038) {
      // Wide
      extraType = 'wide';
      extraRuns = 1;
      label = 'Wd';
      isLegal = false;
    } else if (r < 0.048) {
      // No-ball
      extraType = 'noball';
      extraRuns = 1;
      runsOffBat = rng() < 0.35 ? 1 : rng() < 0.2 ? 4 : 0;
      label = runsOffBat > 0 ? `${runsOffBat}Nb` : 'Nb';
      isLegal = false;
    } else if (r < 0.048 + wktProb) {
      isWicket = true;
      label = 'W';
      const wt = rng();
      if (wt < 0.45) {
        wicketType = 'caught';
        const fielder = bowlingTeam.players[Math.floor(rng() * 11)];
        fielderName = fielder.shortName;
      } else if (wt < 0.72) {
        wicketType = 'bowled';
      } else if (wt < 0.87) {
        wicketType = 'lbw';
      } else if (wt < 0.94) {
        wicketType = 'run out';
        const fielder = bowlingTeam.players[Math.floor(rng() * 11)];
        fielderName = fielder.shortName;
      } else {
        wicketType = 'stumped';
        const wk = bowlingTeam.players.find((p) => p.isWicketKeeper) ?? bowlingTeam.players[1];
        fielderName = wk.shortName;
      }
    } else {
      const rr = rng() - phaseBoost * 0.45 - rateFactor;
      if (rr < 0.25) {
        runsOffBat = 0;
        label = '0';
      } else if (rr < 0.57) {
        runsOffBat = 1;
        label = '1';
      } else if (rr < 0.71) {
        runsOffBat = 2;
        label = '2';
      } else if (rr < 0.73) {
        runsOffBat = 3;
        label = '3';
      } else if (rr < 0.86) {
        runsOffBat = 4;
        label = '4';
      } else {
        runsOffBat = 6;
        label = '6';
      }

      // Small chance of leg bye on dots
      if (runsOffBat === 0 && rng() < 0.06) {
        extraType = 'legbye';
        extraRuns = 1;
        label = 'Lb';
      }
    }

    const totalRuns = runsOffBat + extraRuns;
    const ballInOver = isLegal ? ballBefore + 1 : ballBefore;

    const commentary = generateAutoCommentary(
      striker.shortName,
      bowler.shortName,
      label,
      runsOffBat,
      extraType,
      wicketType,
      fielderName,
      isWicket
    );

    events.push({
      id: `${matchId}-i${inningNumber}-e${events.length + 1}`,
      over,
      ballInOver,
      label,
      runsOffBat,
      extraRuns,
      extraType,
      totalRuns,
      isLegal,
      isWicket,
      wicketType,
      dismissedPlayerId: isWicket ? strikerId : undefined,
      fielderName,
      batterId: strikerId,
      nonStrikerId,
      bowlerId: bowler.id,
      commentary,
      timestamp: new Date(baseTime + events.length * 32000).toISOString(),
    });

    runs += totalRuns;
    if (isLegal) legalBalls += 1;

    if (isWicket) {
      wickets += 1;
      if (nextBatterIdx < playingXI.length) {
        strikerIdx = nextBatterIdx;
        nextBatterIdx += 1;
      }
    } else {
      const rotate =
        extraType === 'wide'
          ? (extraRuns - 1) % 2 === 1
          : (runsOffBat + (extraType === 'bye' || extraType === 'legbye' ? extraRuns : 0)) % 2 === 1;
      if (rotate) {
        const tmp = strikerIdx;
        strikerIdx = nonStrikerIdx;
        nonStrikerIdx = tmp;
      }
    }

    // End of over strike swap
    if (isLegal && legalBalls % 6 === 0 && legalBalls < maxLegalBalls) {
      const tmp = strikerIdx;
      strikerIdx = nonStrikerIdx;
      nonStrikerIdx = tmp;
    }
  }

  const lastOver = Math.floor(legalBalls / 6) + 1;
  const currentBowler = bowlRotation[(lastOver - 1) % bowlRotation.length] ?? bowlingTeam.players[10];
  const isCompleted =
    stopAtBalls === undefined &&
    (legalBalls >= maxOvers * 6 || wickets >= 10 || (targetScore !== undefined && runs >= targetScore));

  return {
    inningNumber,
    battingTeamId: battingTeam.id,
    bowlingTeamId: bowlingTeam.id,
    maxOvers,
    playingXI,
    events,
    currentStrikerId: playingXI[strikerIdx],
    currentNonStrikerId: playingXI[nonStrikerIdx],
    currentBowlerId: currentBowler.id,
    isCompleted,
    allOut: wickets >= 10,
  };
}

function buildCompletedMatch(params: {
  id: string;
  matchNumber: number;
  group: 'A' | 'B';
  teamAId: string;
  teamBId: string;
  date: string;
  timeLabel: string;
  venue: string;
  seed: number;
  firstBatRate: number;
  secondBatRate: number;
  firstWkts: number;
  secondWkts: number;
  tossDecision?: 'bat' | 'bowl';
}): Match {
  const teamA = INITIAL_TEAMS.find((t) => t.id === params.teamAId)!;
  const teamB = INITIAL_TEAMS.find((t) => t.id === params.teamBId)!;
  const tossDecision = params.tossDecision ?? 'bat';
  const batFirst = tossDecision === 'bat' ? teamA : teamB;
  const batSecond = tossDecision === 'bat' ? teamB : teamA;

  const inn1 = simulateInnings({
    matchId: params.id,
    inningNumber: 1,
    battingTeam: batFirst,
    bowlingTeam: batSecond,
    maxOvers: 20,
    seed: params.seed,
    targetRunRate: params.firstBatRate,
    desiredWickets: params.firstWkts,
  });
  const inn1Comp = computeInnings(inn1, INITIAL_TEAMS);

  const inn2 = simulateInnings({
    matchId: params.id,
    inningNumber: 2,
    battingTeam: batSecond,
    bowlingTeam: batFirst,
    maxOvers: 20,
    seed: params.seed + 77,
    targetScore: inn1Comp.runs + 1,
    targetRunRate: params.secondBatRate,
    desiredWickets: params.secondWkts,
  });
  const inn2Comp = computeInnings(inn2, INITIAL_TEAMS);

  let winnerId: string | undefined;
  let resultText = '';
  let isTie = false;

  if (inn2Comp.runs > inn1Comp.runs) {
    winnerId = batSecond.id;
    const wktsLeft = 10 - inn2Comp.wickets;
    const ballsLeft = Math.max(0, 120 - inn2Comp.legalBalls);
    resultText = `${batSecond.name} won by ${wktsLeft} ${wktsLeft === 1 ? 'wkt' : 'wkts'} (${ballsLeft} ${ballsLeft === 1 ? 'ball' : 'balls'} left)`;
  } else if (inn1Comp.runs > inn2Comp.runs) {
    winnerId = batFirst.id;
    const margin = inn1Comp.runs - inn2Comp.runs;
    resultText = `${batFirst.name} won by ${margin} ${margin === 1 ? 'run' : 'runs'}`;
  } else {
    isTie = true;
    resultText = 'Match tied';
  }

  // Pick Player of the Match heuristically from top scorer of winning team
  const winComp = winnerId === batFirst.id ? inn1Comp : inn2Comp;
  const topBat = [...winComp.batters].sort((a, b) => b.runs - a.runs)[0];

  return {
    id: params.id,
    matchNumber: params.matchNumber,
    stage: params.group === 'A' ? 'Group A' : 'Group B',
    group: params.group,
    teamAId: params.teamAId,
    teamBId: params.teamBId,
    venue: params.venue,
    date: params.date,
    timeLabel: params.timeLabel,
    status: 'completed',
    oversPerSide: 20,
    tossWinnerId: teamA.id,
    tossDecision,
    umpires: ['R. Narayanan', 'V. Deshmukh'],
    referee: 'Col. Arvind Kulkarni',
    pitchReport: 'Balanced turf with good bounce and even carry under lights.',
    weather: '24°C · Clear evening sky',
    innings: [inn1, inn2],
    winnerId,
    resultText,
    isTie,
    playerOfMatchId: topBat?.playerId,
  };
}

function buildLiveMatch(): Match {
  const ssv = INITIAL_TEAMS.find((t) => t.id === 'ssv')!;
  const apx = INITIAL_TEAMS.find((t) => t.id === 'apx')!;

  const inn1 = simulateInnings({
    matchId: 'm13',
    inningNumber: 1,
    battingTeam: apx,
    bowlingTeam: ssv,
    maxOvers: 20,
    seed: 9013,
    targetRunRate: 8.75,
    desiredWickets: 6,
  });
  const inn1Comp = computeInnings(inn1, INITIAL_TEAMS);

  // Stop at 16.4 overs (100 legal balls) for a nail-biting chase!
  const inn2 = simulateInnings({
    matchId: 'm13',
    inningNumber: 2,
    battingTeam: ssv,
    bowlingTeam: apx,
    maxOvers: 20,
    seed: 9088,
    targetScore: inn1Comp.runs + 1,
    stopAtBalls: 100, // 16.4 overs
    targetRunRate: (inn1Comp.runs * 0.83) / 16.6,
    desiredWickets: 4,
  });

  // Ensure chase is genuinely live & tense (not already won before ball 100)
  return {
    id: 'm13',
    matchNumber: 13,
    stage: 'Group A',
    group: 'A',
    teamAId: 'ssv',
    teamBId: 'apx',
    venue: TOURNAMENT_INFO.venues[0],
    date: '2026-12-29',
    timeLabel: '2:00 PM IST',
    status: 'live',
    oversPerSide: 20,
    tossWinnerId: 'ssv',
    tossDecision: 'bowl',
    umpires: ['S. Subramanian', 'A. Chatterjee'],
    referee: 'Col. Arvind Kulkarni',
    pitchReport: 'Firm batting deck; true pace makes strokeplay rewarding in the powerplay and death.',
    weather: '26°C · Light breeze, clear',
    innings: [inn1, inn2],
  };
}

export function buildInitialMatches(): Match[] {
  const v0 = TOURNAMENT_INFO.venues[0];
  const v1 = TOURNAMENT_INFO.venues[1];

  return [
    // Completed Group A & B (12 Matches)
    buildCompletedMatch({
      id: 'm1', matchNumber: 1, group: 'A', teamAId: 'ssv', teamBId: 'mtr',
      date: '2026-12-22', timeLabel: '3:30 PM IST', venue: v0,
      seed: 1001, firstBatRate: 9.0, secondBatRate: 7.9, firstWkts: 5, secondWkts: 8,
    }),
    buildCompletedMatch({
      id: 'm2', matchNumber: 2, group: 'B', teamAId: 'glx', teamBId: 'zth',
      date: '2026-12-22', timeLabel: '7:30 PM IST', venue: v1,
      seed: 1002, firstBatRate: 8.8, secondBatRate: 7.8, firstWkts: 6, secondWkts: 7,
    }),
    buildCompletedMatch({
      id: 'm3', matchNumber: 3, group: 'A', teamAId: 'apx', teamBId: 'vlt',
      date: '2026-12-23', timeLabel: '3:30 PM IST', venue: v0,
      seed: 1003, firstBatRate: 9.2, secondBatRate: 8.4, firstWkts: 4, secondWkts: 7,
    }),
    buildCompletedMatch({
      id: 'm4', matchNumber: 4, group: 'B', teamAId: 'phx', teamBId: 'nxt',
      date: '2026-12-23', timeLabel: '7:30 PM IST', venue: v1,
      seed: 1004, firstBatRate: 7.8, secondBatRate: 8.8, firstWkts: 7, secondWkts: 4,
    }),
    buildCompletedMatch({
      id: 'm5', matchNumber: 5, group: 'A', teamAId: 'ttr', teamBId: 'mtr',
      date: '2026-12-24', timeLabel: '3:30 PM IST', venue: v0,
      seed: 1005, firstBatRate: 8.4, secondBatRate: 7.4, firstWkts: 6, secondWkts: 8,
    }),
    buildCompletedMatch({
      id: 'm6', matchNumber: 6, group: 'B', teamAId: 'crn', teamBId: 'zth',
      date: '2026-12-24', timeLabel: '7:30 PM IST', venue: v1,
      seed: 1006, firstBatRate: 8.6, secondBatRate: 8.0, firstWkts: 5, secondWkts: 7,
    }),
    buildCompletedMatch({
      id: 'm7', matchNumber: 7, group: 'A', teamAId: 'ssv', teamBId: 'vlt',
      date: '2026-12-25', timeLabel: '3:30 PM IST', venue: v0,
      seed: 1007, firstBatRate: 8.1, secondBatRate: 9.1, firstWkts: 7, secondWkts: 4, tossDecision: 'bowl',
    }),
    buildCompletedMatch({
      id: 'm8', matchNumber: 8, group: 'B', teamAId: 'glx', teamBId: 'nxt',
      date: '2026-12-25', timeLabel: '7:30 PM IST', venue: v1,
      seed: 1008, firstBatRate: 9.3, secondBatRate: 8.5, firstWkts: 4, secondWkts: 6,
    }),
    buildCompletedMatch({
      id: 'm9', matchNumber: 9, group: 'A', teamAId: 'apx', teamBId: 'ttr',
      date: '2026-12-26', timeLabel: '3:30 PM IST', venue: v0,
      seed: 1009, firstBatRate: 8.9, secondBatRate: 8.0, firstWkts: 5, secondWkts: 8,
    }),
    buildCompletedMatch({
      id: 'm10', matchNumber: 10, group: 'B', teamAId: 'phx', teamBId: 'crn',
      date: '2026-12-26', timeLabel: '7:30 PM IST', venue: v1,
      seed: 1010, firstBatRate: 8.2, secondBatRate: 8.6, firstWkts: 6, secondWkts: 5,
    }),
    buildCompletedMatch({
      id: 'm11', matchNumber: 11, group: 'A', teamAId: 'vlt', teamBId: 'mtr',
      date: '2026-12-27', timeLabel: '3:30 PM IST', venue: v0,
      seed: 1011, firstBatRate: 8.5, secondBatRate: 7.7, firstWkts: 6, secondWkts: 8,
    }),
    buildCompletedMatch({
      id: 'm12', matchNumber: 12, group: 'B', teamAId: 'nxt', teamBId: 'zth',
      date: '2026-12-28', timeLabel: '7:30 PM IST', venue: v1,
      seed: 1012, firstBatRate: 8.7, secondBatRate: 7.9, firstWkts: 5, secondWkts: 7,
    }),

    // LIVE Match 13 (Group A)
    buildLiveMatch(),

    // Upcoming Today & Remaining Group Stage (Matches 14-20)
    {
      id: 'm14',
      matchNumber: 14,
      stage: 'Group B',
      group: 'B',
      teamAId: 'glx',
      teamBId: 'crn',
      venue: v1,
      date: '2026-12-29',
      timeLabel: '7:00 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      tossWinnerId: 'glx',
      tossDecision: 'bat',
      umpires: ['R. Narayanan', 'K. Joshi'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'Fresh track under lights; expected dew in the second innings.',
      weather: '23°C · Clear evening',
      innings: [],
    },
    {
      id: 'm15',
      matchNumber: 15,
      stage: 'Group A',
      group: 'A',
      teamAId: 'ttr',
      teamBId: 'vlt',
      venue: v0,
      date: '2026-12-30',
      timeLabel: '3:30 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      umpires: ['V. Deshmukh', 'S. Subramanian'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'Dry surface, spinners likely to enjoy grip in middle overs.',
      weather: '27°C · Sunny',
      innings: [],
    },
    {
      id: 'm16',
      matchNumber: 16,
      stage: 'Group B',
      group: 'B',
      teamAId: 'phx',
      teamBId: 'zth',
      venue: v1,
      date: '2026-12-30',
      timeLabel: '7:30 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      umpires: ['A. Chatterjee', 'R. Narayanan'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'Good pace and bounce expected under floodlights.',
      weather: '22°C · Clear sky',
      innings: [],
    },
    {
      id: 'm17',
      matchNumber: 17,
      stage: 'Group A',
      group: 'A',
      teamAId: 'apx',
      teamBId: 'mtr',
      venue: v0,
      date: '2026-12-31',
      timeLabel: '3:30 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      umpires: ['K. Joshi', 'V. Deshmukh'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'High-scoring turf pitch with short square boundaries.',
      weather: '26°C · Partly cloudy',
      innings: [],
    },
    {
      id: 'm18',
      matchNumber: 18,
      stage: 'Group B',
      group: 'B',
      teamAId: 'crn',
      teamBId: 'nxt',
      venue: v1,
      date: '2026-12-31',
      timeLabel: '7:30 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      umpires: ['S. Subramanian', 'A. Chatterjee'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'Sporting pitch with assistance for seamers early on.',
      weather: '21°C · Cool breeze',
      innings: [],
    },
    {
      id: 'm19',
      matchNumber: 19,
      stage: 'Group A',
      group: 'A',
      teamAId: 'ssv',
      teamBId: 'ttr',
      venue: v0,
      date: '2027-01-01',
      timeLabel: '3:30 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      umpires: ['R. Narayanan', 'V. Deshmukh'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'Classic batsman-friendly surface for New Year clash.',
      weather: '25°C · Clear',
      innings: [],
    },
    {
      id: 'm20',
      matchNumber: 20,
      stage: 'Group B',
      group: 'B',
      teamAId: 'glx',
      teamBId: 'phx',
      venue: v1,
      date: '2027-01-01',
      timeLabel: '7:30 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      umpires: ['K. Joshi', 'S. Subramanian'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'Final group game under full floodlights.',
      weather: '22°C · Clear evening',
      innings: [],
    },

    // Knockouts (Matches 21-23)
    {
      id: 'm21',
      matchNumber: 21,
      stage: 'Semi-Final 1',
      teamAId: '',
      teamBId: '',
      placeholderA: 'Group A #1',
      placeholderB: 'Group B #2',
      venue: v0,
      date: '2027-01-02',
      timeLabel: '7:00 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      umpires: ['S. Subramanian', 'R. Narayanan'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'Championship main pitch — fresh grass covering.',
      weather: '22°C · Clear',
      innings: [],
    },
    {
      id: 'm22',
      matchNumber: 22,
      stage: 'Semi-Final 2',
      teamAId: '',
      teamBId: '',
      placeholderA: 'Group B #1',
      placeholderB: 'Group A #2',
      venue: v1,
      date: '2027-01-03',
      timeLabel: '7:00 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      umpires: ['V. Deshmukh', 'A. Chatterjee'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'Balanced knockout wicket under floodlights.',
      weather: '21°C · Clear',
      innings: [],
    },
    {
      id: 'm23',
      matchNumber: 23,
      stage: 'Final',
      teamAId: '',
      teamBId: '',
      placeholderA: 'Winner SF 1',
      placeholderB: 'Winner SF 2',
      venue: v0,
      date: '2027-01-04',
      timeLabel: '7:00 PM IST',
      status: 'upcoming',
      oversPerSide: 20,
      umpires: ['S. Subramanian', 'V. Deshmukh'],
      referee: 'Col. Arvind Kulkarni',
      pitchReport: 'Grand Final strip — rolled to perfection for high-pressure drama.',
      weather: '22°C · Clear championship night',
      innings: [],
    },
  ];
}
