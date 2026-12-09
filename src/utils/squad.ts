import {
  CREATED_PLAYER_DEFAULT_NAMES,
  REAL_PLAYERS_DB,
  RealPlayerEntry,
} from '../data/realPlayersDatabase';
import { getClubById, getLeagueById } from '../data/worldData';
import {
  Club,
  FormationType,
  MatchRosterPlayer,
  MatchTeamRoster,
  PlayerProfile,
  Position,
  SquadRole,
  SquadTeammate,
  TeamChemistrySummary,
  TeammateBondRole,
} from '../types/game';

const BANNED_NPC_NAMES = new Set<string>(['peeradon ratree']);

function createSeededRng(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeNatCode(code?: string): string {
  const upper = (code || 'ENG').trim().toUpperCase();
  if (upper === 'KSA') return 'SAU';
  return upper;
}

function normalizeNameStr(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, ' ');
}

export function extractNameTokens(fullName: string): {
  full: string;
  first: string;
  last: string;
} {
  const full = normalizeNameStr(fullName);
  const parts = full.split(' ').filter(Boolean);
  if (parts.length === 0) return { full: '', first: '', last: '' };
  if (parts.length === 1) return { full, first: parts[0], last: parts[0] };
  return {
    full,
    first: parts[0],
    last: parts[parts.length - 1],
  };
}

const REAL_PLAYER_BY_NAME = new Map<string, RealPlayerEntry>(
  REAL_PLAYERS_DB.map((p) => [normalizeNameStr(p.name), p])
);

class NameUniquenessTracker {
  private usedFull = new Set<string>(BANNED_NPC_NAMES);
  private usedFirst = new Set<string>();
  private usedLast = new Set<string>();
  private siblingGroupByLast = new Map<string, string>();

  constructor(seedNames: string[] = []) {
    for (const n of seedNames) {
      this.blockNameAndTokens(n);
    }
  }

  blockFullOnly(fullName?: string) {
    if (!fullName) return;
    const { full } = extractNameTokens(fullName);
    if (full) this.usedFull.add(full);
  }

  blockNameAndTokens(fullName?: string, siblingGroup?: string) {
    if (!fullName) return;
    const { full, first, last } = extractNameTokens(fullName);
    if (!full) return;
    this.usedFull.add(full);
    if (first) this.usedFirst.add(first);
    if (last) {
      this.usedLast.add(last);
      if (siblingGroup) {
        this.siblingGroupByLast.set(last, siblingGroup);
      }
    }
  }

  canUse(
    entry: Pick<RealPlayerEntry, 'name' | 'siblingGroup'>,
    allowSameLastFallback = false
  ): boolean {
    const { full, first, last } = extractNameTokens(entry.name);
    if (!full) return false;
    if (BANNED_NPC_NAMES.has(full)) return false;
    if (this.usedFull.has(full)) return false;
    if (first && this.usedFirst.has(first)) return false;

    if (last && this.usedLast.has(last)) {
      const existingSiblingGroup = this.siblingGroupByLast.get(last);
      const isValidSiblingPair =
        Boolean(entry.siblingGroup) &&
        Boolean(existingSiblingGroup) &&
        entry.siblingGroup === existingSiblingGroup;
      if (!isValidSiblingPair && !allowSameLastFallback) {
        return false;
      }
    }
    return true;
  }

  claim(entry: Pick<RealPlayerEntry, 'name' | 'siblingGroup'>) {
    this.blockNameAndTokens(entry.name, entry.siblingGroup);
  }
}

const INTERNATIONAL_FILLERS: Record<string, string[]> = {
  Europe: ['ESP', 'FRA', 'BRA', 'ARG', 'POR', 'NED', 'ENG', 'GER', 'ITA', 'BEL', 'CRO'],
  'South America': ['BRA', 'ARG', 'COL', 'URU', 'CHI', 'ECU'],
  'North & Central America': ['USA', 'MEX', 'CAN', 'COL', 'ARG', 'CRC', 'JAM'],
  Asia: ['BRA', 'KOR', 'JPN', 'AUS', 'THA', 'IDN', 'MAS', 'SGP', 'VNM'],
  Africa: ['NGA', 'SEN', 'MAR', 'CIV', 'EGY', 'RSA'],
  Oceania: ['AUS', 'NZL', 'ENG', 'FIJ'],
};

type BlueprintOvrRole = 'marquee' | 'core' | 'regular' | 'rot' | 'youth';

const SQUAD_BLUEPRINT: {
  position: Position;
  tier: 'starter' | 'rot' | 'youth';
  ovrRole: BlueprintOvrRole;
  preferredNum: number[];
}[] = [
  { position: 'GK', tier: 'starter', ovrRole: 'core', preferredNum: [1, 13] },
  { position: 'GK', tier: 'rot', ovrRole: 'rot', preferredNum: [12, 23, 30] },
  { position: 'LB', tier: 'starter', ovrRole: 'regular', preferredNum: [3, 21, 19] },
  { position: 'CB', tier: 'starter', ovrRole: 'core', preferredNum: [4, 5, 6] },
  { position: 'CB', tier: 'starter', ovrRole: 'regular', preferredNum: [5, 6, 15] },
  { position: 'RB', tier: 'starter', ovrRole: 'core', preferredNum: [2, 12, 22] },
  { position: 'CB', tier: 'rot', ovrRole: 'rot', preferredNum: [14, 16, 24] },
  { position: 'LB', tier: 'youth', ovrRole: 'youth', preferredNum: [25, 27, 29] },
  { position: 'CDM', tier: 'starter', ovrRole: 'core', preferredNum: [6, 8, 16] },
  { position: 'CM', tier: 'starter', ovrRole: 'marquee', preferredNum: [8, 10, 14] },
  { position: 'CM', tier: 'starter', ovrRole: 'regular', preferredNum: [18, 20, 17] },
  { position: 'CAM', tier: 'rot', ovrRole: 'rot', preferredNum: [10, 21, 20] },
  { position: 'CDM', tier: 'rot', ovrRole: 'rot', preferredNum: [15, 22, 28] },
  { position: 'CM', tier: 'youth', ovrRole: 'youth', preferredNum: [26, 31, 33] },
  { position: 'LW', tier: 'starter', ovrRole: 'marquee', preferredNum: [11, 7, 17] },
  { position: 'RW', tier: 'starter', ovrRole: 'core', preferredNum: [7, 11, 20] },
  { position: 'ST', tier: 'starter', ovrRole: 'marquee', preferredNum: [9, 19, 10] },
  { position: 'ST', tier: 'rot', ovrRole: 'rot', preferredNum: [18, 19, 29] },
  { position: 'ST', tier: 'youth', ovrRole: 'youth', preferredNum: [28, 32, 34] },
];

const POS_COMPATIBILITY: Record<Position, Position[]> = {
  GK: ['GK'],
  LB: ['LB', 'CB', 'RB', 'LW'],
  CB: ['CB', 'CDM', 'LB', 'RB'],
  RB: ['RB', 'CB', 'LB', 'RW'],
  CDM: ['CDM', 'CM', 'CB'],
  CM: ['CM', 'CDM', 'CAM'],
  CAM: ['CAM', 'CM', 'LW', 'RW', 'ST'],
  LW: ['LW', 'RW', 'CAM', 'ST', 'LB'],
  RW: ['RW', 'LW', 'CAM', 'ST', 'RB'],
  ST: ['ST', 'LW', 'RW', 'CAM'],
};

const SLOT_POSITIONS: Record<FormationType, Position[]> = {
  '4-3-3': ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CM', 'LW', 'ST', 'RW'],
  '4-2-3-1': ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CDM', 'LW', 'CAM', 'RW', 'ST'],
  '3-5-2': ['GK', 'CB', 'CB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RB', 'ST', 'ST'],
  '4-4-2': ['GK', 'LB', 'CB', 'CB', 'RB', 'LW', 'CM', 'CM', 'RW', 'ST', 'ST'],
};

function clampVal(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

/**
 * Maps club prestige (44..95) to a realistic average starter OVR anchor so
 * elite clubs average ~85-87 (with 1-3 stars at 88-91) instead of eleven 94s.
 */
export function getClubBaselineStarterOvr(prestige: number): number {
  return prestige <= 76 ? prestige : 76 + (prestige - 76) * 0.56;
}

function computeRealisticSlotOvr(params: {
  club: Pick<Club, 'prestige' | 'attack' | 'defense'>;
  ovrRole: BlueprintOvrRole;
  position: Position;
  rng: () => number;
  realEntryOvr?: number;
  isExactClubMember?: boolean;
}): number {
  const { club, ovrRole, position, rng, realEntryOvr, isExactClubMember } = params;
  const baseline = getClubBaselineStarterOvr(club.prestige);

  const posBias =
    ['ST', 'LW', 'RW', 'CAM'].includes(position)
      ? (club.attack - club.prestige) * 0.3
      : ['CB', 'LB', 'RB', 'GK', 'CDM'].includes(position)
      ? (club.defense - club.prestige) * 0.3
      : 0;

  let tierDelta = 0;
  if (ovrRole === 'marquee') {
    tierDelta = 2.4 + rng() * 2.4; // +2.4 to +4.8 above baseline (e.g. 88..91 for Real Madrid)
  } else if (ovrRole === 'core') {
    tierDelta = -0.6 + rng() * 2.2; // -0.6 to +1.6 (e.g. 85..88)
  } else if (ovrRole === 'regular') {
    tierDelta = -4.2 + rng() * 2.6; // -4.2 to -1.6 (e.g. 81..84)
  } else if (ovrRole === 'rot') {
    tierDelta = -8.4 + rng() * 3.8; // -8.4 to -4.6 (e.g. 77..81)
  } else {
    tierDelta = -14.5 + rng() * 4.2; // -14.5 to -10.3 (e.g. 71..75)
  }

  const tierTarget = baseline + tierDelta + posBias;
  const blended =
    isExactClubMember && typeof realEntryOvr === 'number'
      ? realEntryOvr * 0.72 + tierTarget * 0.28
      : tierTarget;

  return clampVal(blended, 45, 92);
}

const COUNTRY_CODES_WITH_POOLS = new Set(
  REAL_PLAYERS_DB.map((p) => normalizeNatCode(p.nationalityCode))
);

function resolvePoolCountry(code?: string): string {
  const norm = normalizeNatCode(code);
  return COUNTRY_CODES_WITH_POOLS.has(norm) ? norm : 'ENG';
}

function isReservedForSameLeagueRival(
  entry: RealPlayerEntry,
  targetClubId: string,
  targetLeagueId: string
): boolean {
  if (!entry.clubIds || entry.clubIds.length === 0) return false;
  if (entry.clubIds.includes(targetClubId)) return false;
  return entry.clubIds.some((cid) => getClubById(cid).leagueId === targetLeagueId);
}

function pickDatabasePlayerForSlot(params: {
  club: Pick<Club, 'id' | 'leagueId'>;
  position: Position;
  tier: 'starter' | 'rot' | 'youth';
  preferredNatCode: string;
  fillerCountries: string[];
  allowForeign: boolean;
  isNational: boolean;
  tracker: NameUniquenessTracker;
  rng: () => number;
}): RealPlayerEntry {
  const {
    club,
    position,
    tier,
    preferredNatCode,
    fillerCountries,
    allowForeign,
    isNational,
    tracker,
    rng,
  } = params;

  const compatPositions = POS_COMPATIBILITY[position] || [position];
  const pickFromCandidates = (
    pool: RealPlayerEntry[],
    opts?: { preferHighestOvr?: boolean; preferUnclubbed?: boolean }
  ): RealPlayerEntry | null => {
    if (pool.length === 0) return null;
    const preferHighestOvr = opts?.preferHighestOvr ?? false;
    const preferUnclubbed = opts?.preferUnclubbed ?? !isNational;

    const unclubbed =
      preferUnclubbed && !preferHighestOvr
        ? pool.filter((p) => !p.clubIds || p.clubIds.length === 0)
        : pool;
    const basePool = unclubbed.length > 0 ? unclubbed : pool;

    const tierPreferred =
      tier === 'starter'
        ? basePool.filter((p) => p.tier === 'star' || p.tier === 'core')
        : tier === 'youth'
        ? basePool.filter((p) => p.tier === 'youth' || (p.age ?? 25) <= 22)
        : basePool.filter((p) => p.tier === 'rot');
    const step1 = tierPreferred.length > 0 ? tierPreferred : basePool;

    const agePreferred =
      tier === 'youth'
        ? step1.filter((p) => (p.age ?? 25) <= 23)
        : tier === 'starter'
        ? step1.filter((p) => (p.age ?? 25) >= 18)
        : step1;
    const finalPool = agePreferred.length > 0 ? agePreferred : step1;
    if (preferHighestOvr) {
      const sorted = [...finalPool].sort((a, b) => (b.ovr ?? 75) - (a.ovr ?? 75));
      return sorted[0];
    }
    const idx = Math.floor(rng() * finalPool.length);
    return finalPool[idx];
  };

  // 1. Exact club roster star match (real players who play for this club!)
  if (!isNational) {
    const clubExact = REAL_PLAYERS_DB.filter(
      (p) =>
        p.clubIds?.includes(club.id) &&
        p.primaryPos === position &&
        tracker.canUse(p)
    );
    const pickedClubExact = pickFromCandidates(clubExact, {
      preferHighestOvr: tier === 'starter',
      preferUnclubbed: false,
    });
    if (pickedClubExact) return pickedClubExact;

    const clubSecondary = REAL_PLAYERS_DB.filter(
      (p) =>
        p.clubIds?.includes(club.id) &&
        p.secondaryPos === position &&
        tracker.canUse(p)
    );
    const pickedClubSec = pickFromCandidates(clubSecondary, {
      preferHighestOvr: tier === 'starter',
      preferUnclubbed: false,
    });
    if (pickedClubSec) return pickedClubSec;
  }

  // 2. Target nationality + exact primary position (excluding rival club stars in same league)
  const natExactClean = REAL_PLAYERS_DB.filter(
    (p) =>
      normalizeNatCode(p.nationalityCode) === preferredNatCode &&
      p.primaryPos === position &&
      !isReservedForSameLeagueRival(p, club.id, club.leagueId) &&
      tracker.canUse(p)
  );
  const pickedNatExact = pickFromCandidates(natExactClean, {
    preferHighestOvr: isNational && tier === 'starter',
    preferUnclubbed: !isNational,
  });
  if (pickedNatExact) return pickedNatExact;

  // 3. Target nationality + secondary position match
  const natSecondary = REAL_PLAYERS_DB.filter(
    (p) =>
      normalizeNatCode(p.nationalityCode) === preferredNatCode &&
      p.secondaryPos === position &&
      !isReservedForSameLeagueRival(p, club.id, club.leagueId) &&
      tracker.canUse(p)
  );
  const pickedNatSec = pickFromCandidates(natSecondary);
  if (pickedNatSec) return pickedNatSec;

  // 4. Target nationality + compatible position (never mix GK/outfield)
  for (const compatPos of compatPositions) {
    const natCompat = REAL_PLAYERS_DB.filter(
      (p) =>
        normalizeNatCode(p.nationalityCode) === preferredNatCode &&
        (p.primaryPos === compatPos || p.secondaryPos === compatPos) &&
        !isReservedForSameLeagueRival(p, club.id, club.leagueId) &&
        tracker.canUse(p)
    );
    const picked = pickFromCandidates(natCompat);
    if (picked) return picked;
  }

  // 5. Foreign filler pool (only for clubs allowed foreign players, matching exact/compatible pos)
  if (!isNational && allowForeign) {
    for (const fCode of fillerCountries) {
      const fNorm = resolvePoolCountry(fCode);
      const foreignExact = REAL_PLAYERS_DB.filter(
        (p) =>
          normalizeNatCode(p.nationalityCode) === fNorm &&
          (p.primaryPos === position || p.secondaryPos === position) &&
          !isReservedForSameLeagueRival(p, club.id, club.leagueId) &&
          tracker.canUse(p)
      );
      const picked = pickFromCandidates(foreignExact);
      if (picked) return picked;
    }

    const anyForeignCompat = REAL_PLAYERS_DB.filter(
      (p) =>
        fillerCountries.includes(normalizeNatCode(p.nationalityCode)) &&
        compatPositions.includes(p.primaryPos) &&
        !isReservedForSameLeagueRival(p, club.id, club.leagueId) &&
        tracker.canUse(p)
    );
    const pickedAnyForeign = pickFromCandidates(anyForeignCompat);
    if (pickedAnyForeign) return pickedAnyForeign;
  }

  // 6. Any remaining unused player of target nationality (outfield-to-outfield / gk-to-gk)
  const natRemaining = REAL_PLAYERS_DB.filter(
    (p) =>
      normalizeNatCode(p.nationalityCode) === preferredNatCode &&
      (position === 'GK' ? p.primaryPos === 'GK' : p.primaryPos !== 'GK') &&
      tracker.canUse(p)
  );
  const pickedNatRem = pickFromCandidates(natRemaining);
  if (pickedNatRem) return pickedNatRem;

  // 7. Relax same-league exclusion for target nationality if pool ran tight
  const natRelaxLeague = REAL_PLAYERS_DB.filter(
    (p) =>
      normalizeNatCode(p.nationalityCode) === preferredNatCode &&
      compatPositions.includes(p.primaryPos) &&
      tracker.canUse(p)
  );
  const pickedRelaxLeague = pickFromCandidates(natRelaxLeague);
  if (pickedRelaxLeague) return pickedRelaxLeague;

  // 8. Global position-matched fallback (strictly no duplicate first/last/full names)
  const globalExact = REAL_PLAYERS_DB.filter(
    (p) =>
      (p.primaryPos === position || compatPositions.includes(p.primaryPos)) &&
      tracker.canUse(p)
  );
  const pickedGlobal = pickFromCandidates(globalExact);
  if (pickedGlobal) return pickedGlobal;

  // 9. Last-resort fallback allowing shared surname only (still unique full & first name)
  const lastResort = REAL_PLAYERS_DB.filter(
    (p) =>
      (position === 'GK' ? p.primaryPos === 'GK' : p.primaryPos !== 'GK') &&
      tracker.canUse(p, true)
  );
  return (
    pickFromCandidates(lastResort) ?? {
      name: 'Liam Ashford',
      nationalityCode: preferredNatCode,
      primaryPos: position,
    }
  );
}

export function generateClubSquad(
  clubId: string,
  player: Pick<PlayerProfile, 'name' | 'primaryPos' | 'ovr' | 'avatar' | 'teammateRelation'>,
  startingChance = 68
): SquadTeammate[] {
  if (clubId === 'free_agent') return [];
  const club = getClubById(clubId);
  const league = getLeagueById(club.leagueId);
  const rng = createSeededRng(`${club.id}_${league.id}_v2`);

  const tracker = new NameUniquenessTracker([player.name]);
  const usedNums = new Set<number>([player.avatar.squadNumber]);

  const domesticCountry = resolvePoolCountry(league.countryCode);
  const fillerCountries = (INTERNATIONAL_FILLERS[league.continent] || ['BRA', 'ESP', 'FRA']).filter(
    (c) => c !== domesticCountry
  );
  const foreignRatio =
    club.foreignSlotsUsed <= 0
      ? 0
      : Math.min(0.45, Math.max(0.12, club.foreignSlotsUsed / Math.max(8, league.foreignQuotaMax || 12)));

  // Ensure the club blueprint always includes at least one direct rival at player.primaryPos
  const blueprint = SQUAD_BLUEPRINT.map((b) => ({ ...b }));
  const hasDirectPos = blueprint.some((b) => b.position === player.primaryPos);
  if (!hasDirectPos) {
    const swapIdx = blueprint.findIndex((b) => b.tier === 'rot');
    if (swapIdx >= 0) {
      blueprint[swapIdx] = { ...blueprint[swapIdx], position: player.primaryPos };
    }
  }

  // Pick one starter/top teammate matching player.primaryPos to be the direct position rival
  const rivalCandidateIndices = blueprint
    .map((b, i) => ({ b, i }))
    .filter((entry) => entry.b.position === player.primaryPos);
  const rivalIndex = rivalCandidateIndices.length > 0 ? rivalCandidateIndices[0].i : -1;

  // Assign slot order so real club stars ('marquee' and 'core') claim priority first,
  // then 'regular', then 'rot', then 'youth'.
  const orderedSlotIndices = blueprint
    .map((b, i) => ({
      i,
      priority:
        b.ovrRole === 'marquee'
          ? 0
          : b.ovrRole === 'core'
          ? 1
          : b.ovrRole === 'regular'
          ? 2
          : b.ovrRole === 'rot'
          ? 3
          : 4,
    }))
    .sort((a, b) => a.priority - b.priority || a.i - b.i)
    .map((x) => x.i);

  const baselineStrength = getClubBaselineStarterOvr(club.prestige);
  const generated: SquadTeammate[] = new Array(blueprint.length);
  let foreignCount = 0;
  const maxForeignInSquad = Math.max(
    0,
    Math.min(Math.max(0, league.foreignQuotaMax), Math.round(blueprint.length * foreignRatio))
  );

  for (const idx of orderedSlotIndices) {
    const slot = blueprint[idx];
    const canPickForeign =
      slot.tier !== 'youth' &&
      foreignCount < maxForeignInSquad &&
      fillerCountries.length > 0 &&
      rng() < foreignRatio;

    const targetNat = canPickForeign
      ? fillerCountries[Math.floor(rng() * fillerCountries.length)]
      : domesticCountry;

    const picked = pickDatabasePlayerForSlot({
      club,
      position: slot.position,
      tier: slot.tier,
      preferredNatCode: targetNat,
      fillerCountries,
      allowForeign: foreignCount < maxForeignInSquad,
      isNational: false,
      tracker,
      rng,
    });

    tracker.claim(picked);
    const actualNat = normalizeNatCode(picked.nationalityCode);
    if (actualNat !== domesticCountry) {
      foreignCount++;
    }

    // Jersey number
    let squadNumber = slot.preferredNum.find((n) => !usedNums.has(n)) ?? -1;
    if (squadNumber < 0) {
      for (let n = 2; n <= 45; n++) {
        if (!usedNums.has(n)) {
          squadNumber = n;
          break;
        }
      }
    }
    if (squadNumber < 1) squadNumber = 40 + idx;
    usedNums.add(squadNumber);

    // Age aligned with real entry when realistic for slot tier
    const fallbackAge =
      slot.tier === 'youth'
        ? 17 + Math.floor(rng() * 4)
        : slot.tier === 'starter'
        ? 22 + Math.floor(rng() * 9)
        : 20 + Math.floor(rng() * 11);
    const age =
      typeof picked.age === 'number'
        ? slot.tier === 'youth'
          ? Math.min(22, picked.age)
          : picked.age
        : fallbackAge;

    const isExactClubMember = Boolean(picked.clubIds?.includes(club.id));
    let ovr = computeRealisticSlotOvr({
      club,
      ovrRole: slot.ovrRole,
      position: slot.position,
      rng,
      realEntryOvr: picked.ovr,
      isExactClubMember,
    });

    // Keep direct rival realistic for the club while gently reflecting startingChance
    if (idx === rivalIndex) {
      const targetDiff = startingChance >= 65 ? -2 : 2;
      const desired = Math.round(player.ovr + targetDiff);
      const regularFloor = clampVal(baselineStrength - 4, 46, 86);
      const marqueeCeiling = clampVal(baselineStrength + 5, 52, 91);
      // Blend toward desired only within realistic club starter bounds
      ovr = clampVal(Math.round(ovr * 0.55 + clampVal(desired, regularFloor, marqueeCeiling) * 0.45), regularFloor, marqueeCeiling);
    }

    const recentForm = Number((6.25 + (ovr - baselineStrength) * 0.05 + rng() * 1.25).toFixed(1));
    const baseRel = player.teammateRelation ?? 40;
    const isZoneMate =
      (POS_COMPATIBILITY[player.primaryPos] || []).includes(slot.position) && idx !== rivalIndex;
    const initialBond =
      idx === rivalIndex
        ? clampVal(baseRel - 10 + Math.floor(rng() * 8), 10, 75)
        : isZoneMate
        ? clampVal(baseRel + 2 + Math.floor(rng() * 7), 15, 86)
        : clampVal(baseRel - 3 + Math.floor(rng() * 8), 12, 82);

    generated[idx] = {
      id: `tm_${club.id}_${idx}_${squadNumber}`,
      name: picked.name,
      age,
      nationalityCode: actualNat,
      position: slot.position,
      ovr,
      recentForm: Math.max(5.5, Math.min(8.9, recentForm)),
      squadNumber,
      isStarter: slot.tier === 'starter',
      bond: initialBond,
      bondRole: idx === rivalIndex ? 'rival' : isZoneMate ? 'zone_partner' : 'squad',
    };
  }

  // Designate senior starter as captain if not already rival
  let captainIdx = -1;
  let bestCapScore = -1;
  generated.forEach((tm, i) => {
    if (tm.isStarter && tm.bondRole !== 'rival') {
      const score = tm.age * 1.4 + tm.ovr;
      if (score > bestCapScore) {
        bestCapScore = score;
        captainIdx = i;
      }
    }
  });
  if (captainIdx >= 0) {
    generated[captainIdx] = {
      ...generated[captainIdx],
      bondRole: 'captain',
      bond: clampVal((generated[captainIdx].bond ?? (player.teammateRelation ?? 40)) + 3, 15, 92),
    };
  }

  return generated;
}

export interface StartingXISlotAssignment {
  slotIndex: number;
  slotPos: Position;
  isUser: boolean;
  name: string;
  squadNumber: number;
  ovr: number;
  position: Position;
  recentForm: number;
  nationalityCode: string;
}

export function findDirectPositionRival(
  player: Pick<PlayerProfile, 'primaryPos' | 'secondaryPos' | 'ovr'>,
  teammates: SquadTeammate[]
): SquadTeammate | null {
  if (!teammates || teammates.length === 0) return null;
  const exact = teammates
    .filter((t) => t.position === player.primaryPos)
    .sort((a, b) => b.ovr - a.ovr);
  if (exact.length > 0) return exact[0];

  const compat = POS_COMPATIBILITY[player.primaryPos] || [player.primaryPos];
  for (const pos of compat) {
    const match = teammates
      .filter((t) => t.position === pos)
      .sort((a, b) => b.ovr - a.ovr);
    if (match.length > 0) return match[0];
  }
  return [...teammates].sort((a, b) => b.ovr - a.ovr)[0] || null;
}

export function solveStartingXI(
  player: PlayerProfile,
  teammates: SquadTeammate[],
  formation: FormationType,
  role: SquadRole = 'Rotation',
  managerRelation = 75,
  clubPrestige = 70
): {
  assignments: StartingXISlotAssignment[];
  starterTeammateIds: Set<string>;
  userIsStarter: boolean;
  userSlotIndex: number;
  rival: SquadTeammate | null;
} {
  const slots = SLOT_POSITIONS[formation] || SLOT_POSITIONS['4-3-3'];
  const rival = findDirectPositionRival(player, teammates);

  // Determine which slot best fits the user player
  let userSlotIndex = slots.findIndex((p) => p === player.primaryPos);
  if (userSlotIndex < 0 && player.secondaryPos) {
    userSlotIndex = slots.findIndex((p) => p === player.secondaryPos);
  }
  if (userSlotIndex < 0) {
    const compat = POS_COMPATIBILITY[player.primaryPos] || ['CM'];
    for (const c of compat) {
      const idx = slots.findIndex((p) => p === c);
      if (idx >= 0) {
        userSlotIndex = idx;
        break;
      }
    }
  }
  if (userSlotIndex < 0) userSlotIndex = slots.length - 1;

  const rivalOvr = rival ? rival.ovr : Math.round(getClubBaselineStarterOvr(clubPrestige));
  const veteranAdaptationEdge =
    player.age >= 31 && player.lateCareerAdaptation
      ? Math.round(player.lateCareerAdaptation.startingChanceBonus * 0.45)
      : 0;
  const roleEdge =
    role === 'Key Player'
      ? 6
      : role === 'Starter'
      ? 3
      : role === 'Rotation'
      ? 0
      : -5;
  const userEffectiveScore =
    player.ovr +
    roleEdge +
    (managerRelation - 65) * 0.12 +
    veteranAdaptationEdge -
    (player.injuryWeeks > 0 ? 40 : 0);

  const userIsStarter = userEffectiveScore >= rivalOvr - 1 && player.injuryWeeks === 0;

  const usedIds = new Set<string>();
  const assignments: StartingXISlotAssignment[] = new Array(slots.length);

  if (userIsStarter) {
    const avgUserForm =
      player.seasonRatings.length > 0
        ? Number(
            (
              player.seasonRatings.slice(-5).reduce((a, b) => a + b, 0) /
              Math.min(5, player.seasonRatings.length)
            ).toFixed(1)
          )
        : 7.0;

    assignments[userSlotIndex] = {
      slotIndex: userSlotIndex,
      slotPos: slots[userSlotIndex],
      isUser: true,
      name: player.name,
      squadNumber: player.avatar.squadNumber,
      ovr: player.ovr,
      position: player.primaryPos,
      recentForm: avgUserForm,
      nationalityCode: player.nationalityCode,
    };
  }

  // Pass 1: exact position matches (highest OVR first)
  for (let i = 0; i < slots.length; i++) {
    if (assignments[i]) continue;
    const wanted = slots[i];
    const match = teammates
      .filter((t) => !usedIds.has(t.id) && t.position === wanted)
      .sort((a, b) => b.ovr - a.ovr)[0];
    if (match) {
      usedIds.add(match.id);
      assignments[i] = {
        slotIndex: i,
        slotPos: wanted,
        isUser: false,
        name: match.name,
        squadNumber: match.squadNumber,
        ovr: match.ovr,
        position: match.position,
        recentForm: match.recentForm,
        nationalityCode: match.nationalityCode,
      };
    }
  }

  // Pass 2: compatible / best available fallback
  for (let i = 0; i < slots.length; i++) {
    if (assignments[i]) continue;
    const wanted = slots[i];
    const compat = POS_COMPATIBILITY[wanted] || [wanted];
    let picked: SquadTeammate | undefined;

    for (const candPos of compat) {
      picked = teammates
        .filter((t) => !usedIds.has(t.id) && t.position === candPos)
        .sort((a, b) => b.ovr - a.ovr)[0];
      if (picked) break;
    }

    if (!picked) {
      picked = teammates
        .filter((t) => !usedIds.has(t.id) && (wanted === 'GK' || t.position !== 'GK'))
        .sort((a, b) => b.ovr - a.ovr)[0];
    }

    if (picked) {
      usedIds.add(picked.id);
      assignments[i] = {
        slotIndex: i,
        slotPos: wanted,
        isUser: false,
        name: picked.name,
        squadNumber: picked.squadNumber,
        ovr: picked.ovr,
        position: picked.position,
        recentForm: picked.recentForm,
        nationalityCode: picked.nationalityCode,
      };
    }
  }

  return {
    assignments,
    starterTeammateIds: usedIds,
    userIsStarter,
    userSlotIndex,
    rival,
  };
}

export function ensureSquadBonds(
  player: Pick<PlayerProfile, 'primaryPos' | 'secondaryPos' | 'ovr' | 'teammateRelation' | 'isClubCaptain'>,
  teammates: SquadTeammate[]
): SquadTeammate[] {
  if (!teammates || teammates.length === 0) return teammates;
  const rival = findDirectPositionRival(player, teammates);
  const compat = POS_COMPATIBILITY[player.primaryPos] || [player.primaryPos];
  const baseRel = player.teammateRelation ?? 75;
  const userIsCaptain = Boolean(player.isClubCaptain);

  const hasCaptain = !userIsCaptain && teammates.some((t) => t.bondRole === 'captain');
  let captainId: string | null = null;
  if (!userIsCaptain && !hasCaptain) {
    const cap = [...teammates]
      .filter((t) => t.isStarter && t.id !== rival?.id)
      .sort((a, b) => b.age * 1.4 + b.ovr - (a.age * 1.4 + a.ovr))[0];
    captainId = cap?.id ?? null;
  }

  return teammates.map((t, idx) => {
    const rawRole: TeammateBondRole | undefined =
      userIsCaptain && t.bondRole === 'captain'
        ? rival && t.id === rival.id
          ? 'rival'
          : compat.includes(t.position)
          ? 'zone_partner'
          : 'squad'
        : t.bondRole;

    const resolvedRole: TeammateBondRole =
      rawRole ??
      (rival && t.id === rival.id
        ? 'rival'
        : captainId && t.id === captainId
        ? 'captain'
        : compat.includes(t.position)
        ? 'zone_partner'
        : 'squad');

    const defaultBond =
      resolvedRole === 'rival'
        ? clampVal(baseRel - 10 + (idx % 5), 10, 82)
        : resolvedRole === 'captain'
        ? clampVal(baseRel + 3, 15, 92)
        : resolvedRole === 'zone_partner'
        ? clampVal(baseRel + 2 + ((idx % 4) - 1), 15, 92)
        : clampVal(baseRel - 3 + (idx % 6), 12, 88);

    return {
      ...t,
      bondRole: resolvedRole,
      bond: typeof t.bond === 'number' ? clampVal(t.bond, 0, 100) : defaultBond,
    };
  });
}

export function getTeamChemistrySummary(
  player: Pick<
    PlayerProfile,
    'primaryPos' | 'secondaryPos' | 'ovr' | 'teammateRelation' | 'unlockedTraitIds' | 'isClubCaptain'
  >,
  teammates: SquadTeammate[]
): TeamChemistrySummary {
  const bonded = ensureSquadBonds(player, teammates);
  const startersAndKey = bonded.filter(
    (t) => t.isStarter || t.bondRole === 'captain' || t.bondRole === 'zone_partner' || t.bondRole === 'rival'
  );
  const sample = startersAndKey.length > 0 ? startersAndKey : bonded;
  const baseRel = player.teammateRelation ?? 75;
  const isUserCaptain = Boolean(player.isClubCaptain);
  const effectiveTeammateRelation = isUserCaptain
    ? clampVal(Math.round(baseRel * 1.1), 0, 100)
    : baseRel;

  const rawSquadAvg =
    sample.length > 0
      ? sample.reduce((sum, t) => sum + (t.bond ?? 70), 0) / sample.length
      : effectiveTeammateRelation;

  const rawAverageBond = rawSquadAvg * 0.65 + effectiveTeammateRelation * 0.35;
  const averageBond = clampVal(
    Math.round(isUserCaptain ? rawAverageBond * 1.1 : rawAverageBond),
    0,
    100
  );
  const hasTeamLeader =
    Boolean(player.unlockedTraitIds?.includes('team_leader')) || baseRel >= 95;

  const chemistryLabel = isUserCaptain
    ? 'กัปตันทีมนำทัพ · เคมีแน่นแฟ้น'
    : hasTeamLeader
    ? 'ผู้นำห้องแต่งตัว · เคมีเต็มเปี่ยม'
    : averageBond >= 84
    ? 'รู้ใจยอดเยี่ยม'
    : averageBond >= 72
    ? 'กลมเกลียวดี'
    : averageBond >= 56
    ? 'ปกติ'
    : 'ห้องแต่งตัวตึงเครียด';

  const baseDecisionBonus =
    averageBond >= 84 ? 0.035 : averageBond >= 72 ? 0.018 : averageBond >= 56 ? 0 : -0.025;
  const captainChemistryBonus = isUserCaptain ? 0.05 : 0;
  const decisionSuccessBonus =
    baseDecisionBonus + (hasTeamLeader ? 0.05 : 0) + captainChemistryBonus;
  const moraleMatchBonus =
    (averageBond >= 82 ? 2 : averageBond >= 70 ? 1 : averageBond < 48 ? -2 : 0) +
    (hasTeamLeader ? 1 : 0) +
    (isUserCaptain ? 1 : 0);

  const captain = bonded.find((t) => t.bondRole === 'captain');
  const zoneBuddy = bonded
    .filter((t) => t.bondRole === 'zone_partner' && t.id !== captain?.id)
    .sort((a, b) => (b.bond ?? 70) - (a.bond ?? 70))[0];
  const rival = bonded.find((t) => t.bondRole === 'rival');

  const keyAllies: SquadTeammate[] = [];
  const seen = new Set<string>();
  [captain, zoneBuddy, rival].forEach((m) => {
    if (m && !seen.has(m.id)) {
      seen.add(m.id);
      keyAllies.push(m);
    }
  });
  for (const m of bonded) {
    if (keyAllies.length >= 3) break;
    if (!seen.has(m.id)) {
      seen.add(m.id);
      keyAllies.push(m);
    }
  }

  return {
    averageBond,
    chemistryLabel,
    decisionSuccessBonus,
    moraleMatchBonus,
    keyAllies,
    isUserCaptain,
    captainChemistryBonusPct: isUserCaptain ? 5 : 0,
    captainTeammateBonusPct: isUserCaptain ? 10 : 0,
    effectiveTeammateRelation,
  };
}

export function updateSquadFormAfterMatch(
  teammates: SquadTeammate[],
  teamScore: number,
  opponentScore: number,
  starterIds?: Set<string>,
  bonusBondDelta = 0
): SquadTeammate[] {
  const winBoost = teamScore > opponentScore ? 0.35 : teamScore === opponentScore ? 0.05 : -0.35;
  const matchBondShift = (teamScore > opponentScore ? 1 : 0) + (bonusBondDelta > 0 ? 1 : 0) + (teamScore < opponentScore ? -1 : 0);
  return teammates.map((t) => {
    const isStarter = starterIds ? starterIds.has(t.id) : t.isStarter;
    const jitter = (Math.random() - 0.48) * 0.7;
    const nextForm = isStarter
      ? Math.max(5.4, Math.min(9.2, Number((t.recentForm * 0.65 + (6.8 + winBoost + jitter) * 0.35).toFixed(1))))
      : t.recentForm;
    const baseBond = t.bond ?? 40;
    const nextBond = isStarter
      ? clampVal(baseBond + matchBondShift, 5, 100)
      : clampVal(baseBond + (matchBondShift > 1 ? 1 : 0), 5, 100);
    return {
      ...t,
      isStarter,
      recentForm: nextForm,
      bond: nextBond,
    };
  });
}

/**
 * Picks a complete authentic real-world footballer (never mixing first/last names)
 * matching league/continent and optional position & anti-duplicate constraints.
 */
export function pickLocalizedPlayerName(
  leagueCountryCode: string,
  continent: string,
  seedStr: string,
  options?: {
    position?: Position;
    avoidNames?: string[] | Set<string>;
    avoidExactTokensOf?: string[];
    clubId?: string;
  }
): { name: string; nationalityCode: string } {
  const rng = createSeededRng(seedStr);
  const fillers = INTERNATIONAL_FILLERS[continent] || INTERNATIONAL_FILLERS.Europe;
  const useForeign = rng() < 0.28;
  const targetNat = useForeign
    ? resolvePoolCountry(fillers[Math.floor(rng() * fillers.length)])
    : resolvePoolCountry(leagueCountryCode);

  const avoidList = options?.avoidNames
    ? Array.isArray(options.avoidNames)
      ? options.avoidNames
      : Array.from(options.avoidNames)
    : [];
  const tokenAvoidList = options?.avoidExactTokensOf ?? [];
  const tracker = new NameUniquenessTracker(tokenAvoidList);
  for (const fullN of avoidList) {
    if (tokenAvoidList.length > 0) {
      tracker.blockFullOnly(fullN);
    } else {
      tracker.blockNameAndTokens(fullN);
    }
  }

  const wantedPos = options?.position;
  const targetClubId = options?.clubId;
  const targetLeagueId = targetClubId ? getClubById(targetClubId).leagueId : null;

  const filterPool = (
    natFilter: string | null,
    posMatch: 'exact' | 'compat' | 'any',
    respectClubLeague: boolean
  ) =>
    REAL_PLAYERS_DB.filter((p) => {
      if (natFilter && normalizeNatCode(p.nationalityCode) !== natFilter) return false;
      if (
        respectClubLeague &&
        targetClubId &&
        targetLeagueId &&
        isReservedForSameLeagueRival(p, targetClubId, targetLeagueId)
      ) {
        return false;
      }
      if (wantedPos && posMatch === 'exact') {
        if (p.primaryPos !== wantedPos && p.secondaryPos !== wantedPos) return false;
      } else if (wantedPos && posMatch === 'compat') {
        const compat = POS_COMPATIBILITY[wantedPos] || [wantedPos];
        if (!compat.includes(p.primaryPos)) return false;
      }
      return tracker.canUse(p);
    });

  const pools = [
    filterPool(targetNat, 'exact', true),
    filterPool(targetNat, 'compat', true),
    filterPool(targetNat, 'any', true),
    filterPool(null, 'exact', false),
    filterPool(null, 'compat', false),
    filterPool(null, 'any', false),
  ];

  for (const pool of pools) {
    if (pool.length > 0) {
      const picked = pool[Math.floor(rng() * pool.length)];
      return {
        name: picked.name,
        nationalityCode: normalizeNatCode(picked.nationalityCode),
      };
    }
  }

  return {
    name: 'Callum Hargreaves',
    nationalityCode: targetNat,
  };
}

/**
 * Picks an authentic complete footballer name for the Player Creator without
 * ever mixing unrelated first/last names or generating banned names.
 */
export function generateRandomNameByNationality(
  nationalityCode: string,
  avoidName?: string
): string {
  const normNat = resolvePoolCountry(nationalityCode);
  const avoidLower = normalizeNameStr(avoidName ?? '');

  const customList = CREATED_PLAYER_DEFAULT_NAMES[normNat];
  const dbList = REAL_PLAYERS_DB.filter(
    (p) => normalizeNatCode(p.nationalityCode) === normNat
  ).map((p) => p.name);

  const candidates = (customList && customList.length > 0 ? customList : dbList).filter(
    (n) => {
      const norm = normalizeNameStr(n);
      return norm !== avoidLower && !BANNED_NPC_NAMES.has(norm);
    }
  );

  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  const fallbackPool = CREATED_PLAYER_DEFAULT_NAMES.THA;
  return fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
}

function toPitchRole(pos: Position): 'gk' | 'def' | 'mid' | 'att' {
  if (pos === 'GK') return 'gk';
  if (['CB', 'LB', 'RB'].includes(pos)) return 'def';
  if (['CDM', 'CM'].includes(pos)) return 'mid';
  return 'att';
}

function generateDeterministicRosterPool(
  club: Pick<Club, 'id' | 'leagueId' | 'prestige' | 'attack' | 'defense' | 'foreignSlotsUsed'>,
  countryCodeOverride?: string,
  avoidNames: string[] = [],
  avoidJerseys: number[] = []
): SquadTeammate[] {
  const league = getLeagueById(club.leagueId);
  const rng = createSeededRng(`${club.id}_${countryCodeOverride ?? league.countryCode}_roster_v2`);
  const tracker = new NameUniquenessTracker(avoidNames);
  const usedNums = new Set<number>(avoidJerseys);
  const isNational = club.id.startsWith('nt_');
  const baseNatCode = resolvePoolCountry(countryCodeOverride ?? league.countryCode);
  const fillerCountries = (INTERNATIONAL_FILLERS[league.continent] || ['BRA', 'ESP', 'FRA']).filter(
    (c) => c !== baseNatCode
  );
  const foreignRatio =
    isNational || (club.foreignSlotsUsed ?? 0) <= 0
      ? 0
      : Math.min(0.42, Math.max(0.12, (club.foreignSlotsUsed ?? 3) / Math.max(8, league.foreignQuotaMax || 12)));
  const maxForeign = isNational ? 0 : Math.min(league.foreignQuotaMax ?? 8, Math.round(SQUAD_BLUEPRINT.length * foreignRatio));

  const orderedIndices = SQUAD_BLUEPRINT.map((b, i) => ({
    i,
    priority:
      b.ovrRole === 'marquee'
        ? 0
        : b.ovrRole === 'core'
        ? 1
        : b.ovrRole === 'regular'
        ? 2
        : b.ovrRole === 'rot'
        ? 3
        : 4,
  }))
    .sort((a, b) => a.priority - b.priority || a.i - b.i)
    .map((x) => x.i);

  const generated: SquadTeammate[] = new Array(SQUAD_BLUEPRINT.length);
  let foreignCount = 0;

  for (const idx of orderedIndices) {
    const slot = SQUAD_BLUEPRINT[idx];
    const isForeign =
      !isNational &&
      slot.tier !== 'youth' &&
      foreignCount < maxForeign &&
      fillerCountries.length > 0 &&
      rng() < foreignRatio;
    const natCode = isForeign
      ? fillerCountries[Math.floor(rng() * fillerCountries.length)]
      : baseNatCode;

    const picked = pickDatabasePlayerForSlot({
      club,
      position: slot.position,
      tier: slot.tier,
      preferredNatCode: natCode,
      fillerCountries,
      allowForeign: !isNational && foreignCount < maxForeign,
      isNational,
      tracker,
      rng,
    });
    tracker.claim(picked);

    const actualNat = normalizeNatCode(picked.nationalityCode);
    if (!isNational && actualNat !== baseNatCode) {
      foreignCount++;
    }

    let squadNumber = slot.preferredNum.find((n) => !usedNums.has(n)) ?? -1;
    if (squadNumber < 0) {
      for (let n = 2; n <= 45; n++) {
        if (!usedNums.has(n)) {
          squadNumber = n;
          break;
        }
      }
    }
    if (squadNumber < 1) squadNumber = 40 + idx;
    usedNums.add(squadNumber);

    const isExactClubMember = !isNational && Boolean(picked.clubIds?.includes(club.id));
    const ovr = computeRealisticSlotOvr({
      club,
      ovrRole: slot.ovrRole,
      position: slot.position,
      rng,
      realEntryOvr: picked.ovr,
      isExactClubMember,
    });

    generated[idx] = {
      id: `tm_${club.id}_${idx}_${squadNumber}`,
      name: picked.name,
      age: picked.age ?? 21 + (idx % 9),
      nationalityCode: actualNat,
      position: slot.position,
      ovr,
      recentForm: Number((6.3 + rng() * 1.2).toFixed(1)),
      squadNumber,
      isStarter: slot.tier === 'starter',
    };
  }

  return generated;
}

export function buildMatchTeamRoster(params: {
  club: Club;
  slots: { pos: Position; role: 'gk' | 'def' | 'mid' | 'att' }[];
  isUserTeam: boolean;
  userSlotIndex?: number;
  startsOnBench?: boolean;
  player?: Pick<PlayerProfile, 'name' | 'primaryPos' | 'ovr' | 'avatar' | 'teammateRelation'>;
  clubSquad?: SquadTeammate[];
  countryCodeOverride?: string;
  avoidNames?: string[];
}): MatchTeamRoster {
  const {
    club,
    slots,
    isUserTeam,
    userSlotIndex = 0,
    startsOnBench = false,
    player,
    clubSquad,
    countryCodeOverride,
    avoidNames = [],
  } = params;

  const isClubSquadUsable =
    isUserTeam &&
    !club.id.startsWith('nt_') &&
    club.id !== 'free_agent' &&
    Array.isArray(clubSquad) &&
    clubSquad.length > 0;

  const poolAvoidNames = [
    ...avoidNames,
    ...(isUserTeam && player ? [player.name] : []),
  ];

  const pool: SquadTeammate[] = isClubSquadUsable
    ? clubSquad!
    : isUserTeam && !club.id.startsWith('nt_') && club.id !== 'free_agent' && player
    ? generateClubSquad(club.id, player, 68)
    : generateDeterministicRosterPool(
        club,
        countryCodeOverride,
        poolAvoidNames,
        isUserTeam && player ? [player.avatar.squadNumber] : []
      );

  const usedIds = new Set<string>();
  const usedNums = new Set<number>(isUserTeam && player ? [player.avatar.squadNumber] : []);
  const rosterTracker = new NameUniquenessTracker(
    isUserTeam && player ? [player.name, ...avoidNames] : avoidNames
  );
  const starters: (MatchRosterPlayer | null)[] = new Array(slots.length).fill(null);

  const claimUniqueJersey = (preferred: number) => {
    if (!usedNums.has(preferred)) {
      usedNums.add(preferred);
      return preferred;
    }
    for (let n = 1; n <= 99; n++) {
      if (!usedNums.has(n)) {
        usedNums.add(n);
        return n;
      }
    }
    return preferred;
  };

  if (isUserTeam && player && !startsOnBench && userSlotIndex >= 0 && userSlotIndex < slots.length) {
    starters[userSlotIndex] = {
      id: player.name,
      name: player.name,
      jerseyNumber: player.avatar.squadNumber,
      position: player.primaryPos,
      role: slots[userSlotIndex].role,
      isUserPlayer: true,
    };
  }

  for (let i = 0; i < slots.length; i++) {
    if (starters[i]) continue;
    const wanted = slots[i].pos;
    const match = pool
      .filter((t) => !usedIds.has(t.id) && t.position === wanted && rosterTracker.canUse({ name: t.name }))
      .sort((a, b) => b.ovr - a.ovr)[0];
    if (match) {
      usedIds.add(match.id);
      rosterTracker.claim({ name: match.name });
      starters[i] = {
        id: match.id,
        name: match.name,
        jerseyNumber: claimUniqueJersey(match.squadNumber),
        position: match.position,
        role: slots[i].role,
        isUserPlayer: false,
      };
    }
  }

  for (let i = 0; i < slots.length; i++) {
    if (starters[i]) continue;
    const wanted = slots[i].pos;
    const compat = POS_COMPATIBILITY[wanted] || [wanted];
    let picked: SquadTeammate | undefined;
    for (const cand of compat) {
      picked = pool
        .filter((t) => !usedIds.has(t.id) && t.position === cand && rosterTracker.canUse({ name: t.name }))
        .sort((a, b) => b.ovr - a.ovr)[0];
      if (picked) break;
    }
    if (!picked) {
      picked = pool
        .filter(
          (t) =>
            !usedIds.has(t.id) &&
            (wanted === 'GK' || t.position !== 'GK') &&
            rosterTracker.canUse({ name: t.name }, true)
        )
        .sort((a, b) => b.ovr - a.ovr)[0];
    }
    if (picked) {
      usedIds.add(picked.id);
      rosterTracker.claim({ name: picked.name });
      starters[i] = {
        id: picked.id,
        name: picked.name,
        jerseyNumber: claimUniqueJersey(picked.squadNumber),
        position: picked.position,
        role: slots[i].role,
        isUserPlayer: false,
      };
    } else {
      const alreadyClaimedNames = starters
        .filter((s): s is MatchRosterPlayer => Boolean(s))
        .map((s) => s.name);
      const fb = pickLocalizedPlayerName(
        countryCodeOverride ?? getLeagueById(club.leagueId).countryCode,
        getLeagueById(club.leagueId).continent,
        `${club.id}_match_fb_${i}`,
        {
          position: wanted,
          avoidNames: [...poolAvoidNames, ...alreadyClaimedNames],
          avoidExactTokensOf:
            isUserTeam && player ? [player.name, ...alreadyClaimedNames] : [...avoidNames, ...alreadyClaimedNames],
        }
      );
      const fallbackNum = claimUniqueJersey(i + 2);
      rosterTracker.claim({ name: fb.name });
      starters[i] = {
        id: `${club.shortCode}_#${fallbackNum}`,
        name: fb.name,
        jerseyNumber: fallbackNum,
        position: wanted,
        role: slots[i].role,
        isUserPlayer: false,
      };
    }
  }

  const bench: MatchRosterPlayer[] = [];
  if (isUserTeam && player && startsOnBench) {
    bench.push({
      id: player.name,
      name: player.name,
      jerseyNumber: player.avatar.squadNumber,
      position: player.primaryPos,
      role: toPitchRole(player.primaryPos),
      isUserPlayer: true,
    });
  }
  for (const tm of pool) {
    if (usedIds.has(tm.id) || tm.position === 'GK') continue;
    if (!rosterTracker.canUse({ name: tm.name }, true)) continue;
    usedIds.add(tm.id);
    rosterTracker.claim({ name: tm.name });
    bench.push({
      id: tm.id,
      name: tm.name,
      jerseyNumber: claimUniqueJersey(tm.squadNumber),
      position: tm.position,
      role: toPitchRole(tm.position),
      isUserPlayer: false,
    });
  }

  return {
    starters: starters as MatchRosterPlayer[],
    bench,
  };
}

/**
 * Checks whether a legacy saved clubSquad has duplicate names/surnames, collides
 * with the user player / banned hybrid names, or has unrealistic >91 starter inflation.
 */
export function doesLegacySquadNeedRefresh(
  squad: SquadTeammate[] | undefined,
  userPlayerName: string,
  clubPrestige: number
): boolean {
  if (!squad || squad.length < 15) return true;
  const userTokens = extractNameTokens(userPlayerName);
  const seenFull = new Set<string>();
  const seenFirst = new Set<string>();
  const seenLastSibling = new Map<string, string>();

  for (const tm of squad) {
    const t = extractNameTokens(tm.name);
    if (!t.full || BANNED_NPC_NAMES.has(t.full)) return true;
    const dbEntry = REAL_PLAYER_BY_NAME.get(t.full);
    if (!dbEntry) return true; // Legacy hybrid or non-database mixed name
    if (t.full === userTokens.full) return true;
    if (t.first && (t.first === userTokens.first || seenFirst.has(t.first))) return true;
    if (t.last && t.last === userTokens.last) return true;
    if (t.last && seenLastSibling.has(t.last)) {
      const prevGroup = seenLastSibling.get(t.last);
      const isSibling = Boolean(dbEntry.siblingGroup) && prevGroup === dbEntry.siblingGroup;
      if (!isSibling) return true;
    }
    if (seenFull.has(t.full)) return true;
    seenFull.add(t.full);
    if (t.first) seenFirst.add(t.first);
    if (t.last) seenLastSibling.set(t.last, dbEntry.siblingGroup ?? '');
  }

  // Detect old inflated 92-94 walls on high-prestige clubs
  const baseline = getClubBaselineStarterOvr(clubPrestige);
  const starters = squad.filter((s) => s.isStarter);
  if (starters.length >= 8) {
    const avgStarterOvr = starters.reduce((acc, s) => acc + s.ovr, 0) / starters.length;
    const ultraHighCount = starters.filter((s) => s.ovr >= 92).length;
    if (ultraHighCount >= 4 || avgStarterOvr > baseline + 4.8) {
      return true;
    }
  }

  return false;
}
