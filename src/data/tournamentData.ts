import { Match, Team } from '../types/cricket';

export const TOURNAMENT_INFO = {
  name: 'SS Mobile Premier League',
  shortName: 'SSMPL',
  season: '2026',
  tagline: 'Official Association Cricket Tournament',
  organizer: 'SS Mobile Association Cricket Committee',
  format: 'T20 (20 Overs)',
  oversPerSide: 20,
  venues: ['Main Turf Ground', 'Association Sports Arena'],
  dates: 'Season 2026',
  prizePool: '',
  contactEmail: '',
};

// Starts completely empty — admins add real teams, players, and matches from the Admin panel.
export const INITIAL_TEAMS: Team[] = [];

export function buildInitialMatches(): Match[] {
  return [];
}
