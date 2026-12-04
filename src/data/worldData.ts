import { Club, Country, League } from '../types/game';
import { CLUBS, LEGACY_CLUB_ID_MAP } from './clubs';
import { CONTINENTS, COUNTRIES, POSITIONS } from './countries';
import { LEAGUES } from './leagues';

export { CONTINENTS, POSITIONS, COUNTRIES, LEAGUES, CLUBS, LEGACY_CLUB_ID_MAP };

export function resolveClubId(id: string): string {
  if (CLUBS.some((c) => c.id === id)) return id;
  if (LEGACY_CLUB_ID_MAP[id]) return LEGACY_CLUB_ID_MAP[id];
  return id;
}

export function getCountryByCode(code: string): Country {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];
}

export function getLeagueById(id: string): League {
  return LEAGUES.find((l) => l.id === id) || LEAGUES[0];
}

export function getClubById(id: string): Club {
  const resolved = resolveClubId(id);
  return CLUBS.find((c) => c.id === resolved) || CLUBS[0];
}

export function getClubsInLeague(leagueId: string): Club[] {
  const seen = new Set<string>();
  const unique: Club[] = [];
  for (const club of CLUBS) {
    if (club.leagueId === leagueId && !seen.has(club.id)) {
      seen.add(club.id);
      unique.push(club);
    }
  }
  return unique;
}
