import { Club, Country, League } from '../types/game';
import { CLUBS, LEGACY_CLUB_ID_MAP } from './clubs';
import { CONTINENTS, COUNTRIES, INTL_ONLY_COUNTRIES, POSITIONS } from './countries';
import { LEAGUES } from './leagues';

export { CONTINENTS, POSITIONS, COUNTRIES, INTL_ONLY_COUNTRIES, LEAGUES, CLUBS, LEGACY_CLUB_ID_MAP };

export function resolveClubId(id: string): string {
  if (CLUBS.some((c) => c.id === id)) return id;
  if (LEGACY_CLUB_ID_MAP[id]) return LEGACY_CLUB_ID_MAP[id];
  return id;
}

export function getCountryByCode(code: string): Country {
  if (!code) return COUNTRIES[0];
  const upper = code.toUpperCase();
  const found =
    COUNTRIES.find((c) => c.code === code || c.code === upper) ??
    INTL_ONLY_COUNTRIES.find((c) => c.code === code || c.code === upper);
  if (found) return found;
  return {
    code: upper,
    nameTh: upper,
    nameEn: upper,
    flag: '🏳️',
    continent: 'Asia',
    isEU: false,
    isASEAN: false,
    footballRank: 65,
  };
}

export const FREE_AGENT_LEAGUE: League = {
  id: 'free_agent',
  name: 'ปรีซีซั่นนักเตะไร้สังกัด (Pre-Season)',
  countryCode: 'THA',
  continent: 'Asia',
  tier: 2,
  prestige: 52,
  difficulty: 55,
  foreignQuotaMax: 99,
  foreignQuotaNote: 'นักเตะไร้สังกัด — กำลังทดสอบฝีเท้าช่วงปรีซีซั่นเพื่อหาสโมสรอาชีพ',
  workPermitStrictness: 'None',
  euExempt: true,
  aseanBonus: true,
  avgWeeklyWage: 0,
};

export const FREE_AGENT_CLUB: Club = {
  id: 'free_agent',
  name: 'ไร้สังกัด (Free Agent)',
  shortCode: 'FA',
  leagueId: 'free_agent',
  prestige: 56,
  attack: 56,
  defense: 56,
  wageBudgetTier: 0,
  primaryColor: '#334155',
  secondaryColor: '#94A3B8',
  kitPattern: 'solid',
  foreignSlotsUsed: 0,
};

export function getLeagueById(id: string): League {
  if (id === 'free_agent') return FREE_AGENT_LEAGUE;
  return LEAGUES.find((l) => l.id === id) || LEAGUES[0];
}

const VIRTUAL_NT_COLORS: Record<string, { primary: string; secondary: string }> = {
  THA: { primary: '#1D4ED8', secondary: '#DC2626' },
  JPN: { primary: '#1E3A8A', secondary: '#FFFFFF' },
  KOR: { primary: '#DC2626', secondary: '#1E293B' },
  VNM: { primary: '#DC2626', secondary: '#FACC15' },
  IDN: { primary: '#B91C1C', secondary: '#FFFFFF' },
  MAS: { primary: '#FACC15', secondary: '#0F172A' },
  SGP: { primary: '#EF4444', secondary: '#FFFFFF' },
  PHI: { primary: '#1D4ED8', secondary: '#FACC15' },
  AUS: { primary: '#FACC15', secondary: '#15803D' },
  SAU: { primary: '#15803D', secondary: '#FFFFFF' },
  KSA: { primary: '#15803D', secondary: '#FFFFFF' },
  IRN: { primary: '#F8FAFC', secondary: '#16A34A' },
  IRQ: { primary: '#15803D', secondary: '#111827' },
  QAT: { primary: '#7F1D1D', secondary: '#FFFFFF' },
  UZB: { primary: '#0284C7', secondary: '#FFFFFF' },
  BRA: { primary: '#FACC15', secondary: '#16A34A' },
  ARG: { primary: '#38BDF8', secondary: '#FFFFFF' },
  COL: { primary: '#FACC15', secondary: '#1D4ED8' },
  URU: { primary: '#38BDF8', secondary: '#111827' },
  CHI: { primary: '#DC2626', secondary: '#1D4ED8' },
  ECU: { primary: '#FACC15', secondary: '#1E3A8A' },
  FRA: { primary: '#1E40AF', secondary: '#EF4444' },
  ESP: { primary: '#DC2626', secondary: '#FACC15' },
  ENG: { primary: '#F8FAFC', secondary: '#1E3A8A' },
  GER: { primary: '#F8FAFC', secondary: '#0F172A' },
  POR: { primary: '#B91C1C', secondary: '#15803D' },
  NED: { primary: '#F97316', secondary: '#1E293B' },
  ITA: { primary: '#2563EB', secondary: '#FFFFFF' },
  BEL: { primary: '#DC2626', secondary: '#FACC15' },
  CRO: { primary: '#F8FAFC', secondary: '#DC2626' },
  USA: { primary: '#1E3A8A', secondary: '#DC2626' },
  MEX: { primary: '#15803D', secondary: '#DC2626' },
  CAN: { primary: '#DC2626', secondary: '#FFFFFF' },
  CRC: { primary: '#DC2626', secondary: '#1D4ED8' },
  PAN: { primary: '#DC2626', secondary: '#1E3A8A' },
  JAM: { primary: '#FACC15', secondary: '#15803D' },
  MAR: { primary: '#C1272D', secondary: '#006233' },
  SEN: { primary: '#F8FAFC', secondary: '#00853F' },
  NGA: { primary: '#008751', secondary: '#FFFFFF' },
  EGY: { primary: '#CE1126', secondary: '#111827' },
  CIV: { primary: '#F97316', secondary: '#15803D' },
  RSA: { primary: '#FACC15', secondary: '#007A4D' },
  NZL: { primary: '#111827', secondary: '#FFFFFF' },
  FIJ: { primary: '#38BDF8', secondary: '#111827' },
  PNG: { primary: '#DC2626', secondary: '#FACC15' },
};

export function getClubById(id: string): Club {
  if (id === 'free_agent') return FREE_AGENT_CLUB;
  if (id.startsWith('nt_')) {
    const code = id.slice(3);
    const country = getCountryByCode(code);
    const colors = VIRTUAL_NT_COLORS[code] ?? { primary: '#0F766E', secondary: '#FACC15' };
    return {
      id,
      name: `ทีมชาติ${country.nameTh}`,
      shortCode: country.code,
      leagueId: 'intl',
      prestige: country.footballRank,
      attack: country.footballRank,
      defense: country.footballRank,
      wageBudgetTier: 1,
      primaryColor: colors.primary,
      secondaryColor: colors.secondary,
      kitPattern: 'solid',
      foreignSlotsUsed: 0,
    };
  }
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

export function getLeagueTotalMatches(leagueId: string): number {
  const count = getClubsInLeague(leagueId).length;
  return Math.max(2, (count - 1) * 2);
}

export type LeagueZoneKind =
  | 'champion'
  | 'promotion'
  | 'continental'
  | 'playoff'
  | 'relegation'
  | 'midtable';

export interface LeagueStandingsZones {
  totalTeams: number;
  totalMatches: number;
  championEndRank: number;
  topZoneEndRank: number;
  playoffStartRank: number | null;
  playoffEndRank: number | null;
  relegationStartRank: number;
  topZoneLabel: string;
  playoffLabel: string | null;
  relegationLabel: string;
}

export function getLeagueStandingsZones(
  league: League,
  teamCountOverride?: number
): LeagueStandingsZones {
  const totalTeams = teamCountOverride ?? getClubsInLeague(league.id).length;
  const totalMatches = Math.max(2, (totalTeams - 1) * 2);

  if (league.tier === 2) {
    const relegationSlots = totalTeams >= 18 ? 3 : 2;
    return {
      totalTeams,
      totalMatches,
      championEndRank: 1,
      topZoneEndRank: 2,
      playoffStartRank: 3,
      playoffEndRank: Math.min(6, Math.max(3, totalTeams - relegationSlots)),
      relegationStartRank: Math.max(7, totalTeams - relegationSlots + 1),
      topZoneLabel: 'เลื่อนชั้นอัตโนมัติ (อันดับ 1–2)',
      playoffLabel: 'เพลย์ออฟเลื่อนชั้น (อันดับ 3–6)',
      relegationLabel: `โซนตกชั้น (อันดับ ${Math.max(7, totalTeams - relegationSlots + 1)}–${totalTeams})`,
    };
  }

  // Tier 1 leagues
  const fourContinentalLeagues = new Set([
    'eng_t1',
    'esp_t1',
    'ger_t1',
    'ita_t1',
    'fra_t1',
    'bra_t1',
    'arg_t1',
    'col_t1',
    'jpn_t1',
  ]);
  const topZoneEndRank = fourContinentalLeagues.has(league.id) ? 4 : 3;
  const relegationSlots =
    league.id === 'tha_t1' || totalTeams >= 18 ? 3 : 2;
  const relegationStartRank = Math.max(topZoneEndRank + 2, totalTeams - relegationSlots + 1);

  const topZoneLabel =
    league.continent === 'Europe'
      ? `โควตาถ้วยยุโรป (อันดับ 2–${topZoneEndRank})`
      : league.continent === 'Asia'
      ? `โควตา ACL / ถ้วยเอเชีย (อันดับ 2–${topZoneEndRank})`
      : `โควตาชิงแชมป์ทวีป (อันดับ 2–${topZoneEndRank})`;

  return {
    totalTeams,
    totalMatches,
    championEndRank: 1,
    topZoneEndRank,
    playoffStartRank: null,
    playoffEndRank: null,
    relegationStartRank,
    topZoneLabel,
    playoffLabel: null,
    relegationLabel: `โซนตกชั้น (อันดับ ${relegationStartRank}–${totalTeams})`,
  };
}

export function getRankZone(rank: number, zones: LeagueStandingsZones): LeagueZoneKind {
  if (rank <= zones.championEndRank) return 'champion';
  if (rank <= zones.topZoneEndRank) {
    return zones.playoffStartRank !== null ? 'promotion' : 'continental';
  }
  if (
    zones.playoffStartRank !== null &&
    zones.playoffEndRank !== null &&
    rank >= zones.playoffStartRank &&
    rank <= zones.playoffEndRank
  ) {
    return 'playoff';
  }
  if (rank >= zones.relegationStartRank) return 'relegation';
  return 'midtable';
}

