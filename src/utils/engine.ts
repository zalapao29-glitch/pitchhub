import {
  CLUBS,
  LEAGUES,
  getClubById,
  getClubsInLeague,
  getCountryByCode,
  getLeagueById,
  resolveClubId,
} from '../data/worldData';
import {
  AmbientMatchEvent,
  CareerLogEntry,
  CareerSave,
  Club,
  Contract,
  FormationType,
  InjuryChoiceOption,
  InjuryChoiceOutcome,
  InjuryTreatmentId,
  InteractiveMatchSummary,
  League,
  LeagueStandingRow,
  LifestyleShopItem,
  LiveMatchPlan,
  MatchDecisionCategory,
  MatchDecisionOutcome,
  MatchDecisionPrompt,
  MatchEvent,
  MatchResult,
  MatchSpotlight,
  MiniObjective,
  MiniObjectiveReward,
  MiniObjectiveType,
  NegotiationProposal,
  OffPitchEventCategory,
  OffPitchOption,
  OffPitchOutcome,
  PendingInjuryEvent,
  PlayerProfile,
  PlayerStats,
  Position,
  PostMatchInterview,
  PostMatchInterviewOption,
  PostMatchInterviewOutcome,
  ShopPurchaseResult,
  SmartTrainingRecommendation,
  SquadRole,
  SquadTeammate,
  TacticalStyle,
  TrainingFocus,
  TrainingIntensity,
  TrainingOutcome,
  TransferOffer,
  TransferReason,
  WeeklyOffPitchEvent,
  WorkPermitCheck,
} from '../types/game';
import {
  ensureSquadBonds,
  findDirectPositionRival,
  generateClubSquad,
  getTeamChemistrySummary,
  solveStartingXI,
  updateSquadFormAfterMatch,
} from './squad';

export {
  ensureSquadBonds,
  findDirectPositionRival,
  generateClubSquad,
  getTeamChemistrySummary,
  solveStartingXI,
};

export const SAVE_STORAGE_KEY = 'pitchpro_career_save_v1';
export const SEASON_TOTAL_WEEKS = 24;

export interface FormationSlot {
  pos: Position;
  x: number;
  y: number;
  role: 'gk' | 'def' | 'mid' | 'att';
  defaultNum: number;
  roleTitleTh: string;
}

export const FORMATION_SLOTS: Record<FormationType, FormationSlot[]> = {
  '4-3-3': [
    { pos: 'GK', x: 0.06, y: 0.5, role: 'gk', defaultNum: 1, roleTitleTh: 'ผู้รักษาประตู (GK)' },
    { pos: 'LB', x: 0.22, y: 0.15, role: 'def', defaultNum: 3, roleTitleTh: 'แบ็กซ้ายเติมเกม (LB)' },
    { pos: 'CB', x: 0.19, y: 0.38, role: 'def', defaultNum: 4, roleTitleTh: 'เซ็นเตอร์แบ็กซ้าย (CB)' },
    { pos: 'CB', x: 0.19, y: 0.62, role: 'def', defaultNum: 5, roleTitleTh: 'เซ็นเตอร์แบ็กขวา (CB)' },
    { pos: 'RB', x: 0.22, y: 0.85, role: 'def', defaultNum: 2, roleTitleTh: 'แบ็กขวาเติมเกม (RB)' },
    { pos: 'CDM', x: 0.36, y: 0.5, role: 'mid', defaultNum: 6, roleTitleTh: 'กองกลางตัวรับ (CDM)' },
    { pos: 'CM', x: 0.47, y: 0.28, role: 'mid', defaultNum: 8, roleTitleTh: 'มิดฟิลด์ Box-to-Box (CM)' },
    { pos: 'CAM', x: 0.49, y: 0.72, role: 'mid', defaultNum: 10, roleTitleTh: 'กองกลางสร้างเกม (CM/CAM)' },
    { pos: 'LW', x: 0.68, y: 0.18, role: 'att', defaultNum: 11, roleTitleTh: 'ปีกซ้ายตัดเข้าใน (LW)' },
    { pos: 'ST', x: 0.75, y: 0.5, role: 'att', defaultNum: 9, roleTitleTh: 'กองหน้าตัวเป้า (ST)' },
    { pos: 'RW', x: 0.68, y: 0.82, role: 'att', defaultNum: 7, roleTitleTh: 'ปีกขวาตัดเข้าใน (RW)' },
  ],
  '4-2-3-1': [
    { pos: 'GK', x: 0.06, y: 0.5, role: 'gk', defaultNum: 1, roleTitleTh: 'ผู้รักษาประตู (GK)' },
    { pos: 'LB', x: 0.22, y: 0.15, role: 'def', defaultNum: 3, roleTitleTh: 'แบ็กซ้าย (LB)' },
    { pos: 'CB', x: 0.19, y: 0.38, role: 'def', defaultNum: 4, roleTitleTh: 'เซ็นเตอร์แบ็ก (CB)' },
    { pos: 'CB', x: 0.19, y: 0.62, role: 'def', defaultNum: 5, roleTitleTh: 'เซ็นเตอร์แบ็ก (CB)' },
    { pos: 'RB', x: 0.22, y: 0.85, role: 'def', defaultNum: 2, roleTitleTh: 'แบ็กขวา (RB)' },
    { pos: 'CDM', x: 0.35, y: 0.36, role: 'mid', defaultNum: 6, roleTitleTh: 'ดับเบิลพิวอตซ้าย (CDM)' },
    { pos: 'CM', x: 0.35, y: 0.64, role: 'mid', defaultNum: 8, roleTitleTh: 'ดับเบิลพิวอตขวา (CDM/CM)' },
    { pos: 'LW', x: 0.56, y: 0.18, role: 'att', defaultNum: 11, roleTitleTh: 'แนวรุกฝั่งซ้าย (LW)' },
    { pos: 'CAM', x: 0.57, y: 0.5, role: 'att', defaultNum: 10, roleTitleTh: 'เพลย์เมกเกอร์หมายเลข 10 (CAM)' },
    { pos: 'RW', x: 0.56, y: 0.82, role: 'att', defaultNum: 7, roleTitleTh: 'แนวรุกฝั่งขวา (RW)' },
    { pos: 'ST', x: 0.76, y: 0.5, role: 'att', defaultNum: 9, roleTitleTh: 'กองหน้าตัวเป้า (ST)' },
  ],
  '3-5-2': [
    { pos: 'GK', x: 0.06, y: 0.5, role: 'gk', defaultNum: 1, roleTitleTh: 'ผู้รักษาประตู (GK)' },
    { pos: 'CB', x: 0.19, y: 0.24, role: 'def', defaultNum: 5, roleTitleTh: 'เซ็นเตอร์ฝั่งซ้าย (CB)' },
    { pos: 'CB', x: 0.18, y: 0.5, role: 'def', defaultNum: 4, roleTitleTh: 'ตัวกลางคุมแนวรับ (CB)' },
    { pos: 'CB', x: 0.19, y: 0.76, role: 'def', defaultNum: 6, roleTitleTh: 'เซ็นเตอร์ฝั่งขวา (CB)' },
    { pos: 'LB', x: 0.42, y: 0.12, role: 'mid', defaultNum: 3, roleTitleTh: 'วิงแบ็กซ้าย (LWB/LW)' },
    { pos: 'CDM', x: 0.37, y: 0.37, role: 'mid', defaultNum: 8, roleTitleTh: 'มิดฟิลด์คุมจังหวะ (CM/CDM)' },
    { pos: 'CAM', x: 0.5, y: 0.5, role: 'mid', defaultNum: 10, roleTitleTh: 'กลางรุกเชื่อมเกม (CAM/CM)' },
    { pos: 'CM', x: 0.37, y: 0.63, role: 'mid', defaultNum: 14, roleTitleTh: 'มิดฟิลด์ Box-to-Box (CM)' },
    { pos: 'RB', x: 0.42, y: 0.88, role: 'mid', defaultNum: 2, roleTitleTh: 'วิงแบ็กขวา (RWB/RW)' },
    { pos: 'ST', x: 0.72, y: 0.37, role: 'att', defaultNum: 9, roleTitleTh: 'กองหน้าคู่ซ้าย (ST)' },
    { pos: 'ST', x: 0.72, y: 0.63, role: 'att', defaultNum: 11, roleTitleTh: 'กองหน้าคู่ขวา (ST)' },
  ],
  '4-4-2': [
    { pos: 'GK', x: 0.06, y: 0.5, role: 'gk', defaultNum: 1, roleTitleTh: 'ผู้รักษาประตู (GK)' },
    { pos: 'LB', x: 0.22, y: 0.15, role: 'def', defaultNum: 3, roleTitleTh: 'แบ็กซ้าย (LB)' },
    { pos: 'CB', x: 0.19, y: 0.38, role: 'def', defaultNum: 4, roleTitleTh: 'เซ็นเตอร์แบ็ก (CB)' },
    { pos: 'CB', x: 0.19, y: 0.62, role: 'def', defaultNum: 5, roleTitleTh: 'เซ็นเตอร์แบ็ก (CB)' },
    { pos: 'RB', x: 0.22, y: 0.85, role: 'def', defaultNum: 2, roleTitleTh: 'แบ็กขวา (RB)' },
    { pos: 'LW', x: 0.48, y: 0.15, role: 'mid', defaultNum: 11, roleTitleTh: 'มิดฟิลด์ริมเส้นซ้าย (LM/LW)' },
    { pos: 'CDM', x: 0.45, y: 0.39, role: 'mid', defaultNum: 6, roleTitleTh: 'กองกลางตัวกลาง (CM/CDM)' },
    { pos: 'CM', x: 0.45, y: 0.61, role: 'mid', defaultNum: 8, roleTitleTh: 'กองกลางตัวรุก/กลาง (CM)' },
    { pos: 'RW', x: 0.48, y: 0.85, role: 'mid', defaultNum: 7, roleTitleTh: 'มิดฟิลด์ริมเส้นขวา (RM/RW)' },
    { pos: 'ST', x: 0.73, y: 0.37, role: 'att', defaultNum: 9, roleTitleTh: 'กองหน้าคู่ซ้าย (ST)' },
    { pos: 'ST', x: 0.73, y: 0.63, role: 'att', defaultNum: 10, roleTitleTh: 'กองหน้าคู่ขวา (ST)' },
  ],
};

export const TACTICS_META: Record<
  TacticalStyle,
  {
    id: TacticalStyle;
    label: string;
    shortLabel: string;
    summary: string;
    fatigueDelta: number;
    lineHeight: number;
    pressIntensity: number;
  }
> = {
  high_press: {
    id: 'high_press',
    label: 'เกมรุกเพรสซิ่งสูง',
    shortLabel: 'เพรสซิ่งสูง',
    summary: 'ดันไลน์บีบสูงแดนบน · โอกาสบุก/ยิงเพิ่ม · ล้า +4%',
    fatigueDelta: 4,
    lineHeight: 0.08,
    pressIntensity: 1.0,
  },
  possession: {
    id: 'possession',
    label: 'ครองบอลต่อบอลสั้น',
    shortLabel: 'ต่อบอลสั้น',
    summary: 'ขยับสามเหลี่ยมครองบอล · จ่ายทะลุช่องแม่นขึ้น · ล้าปกติ',
    fatigueDelta: 0,
    lineHeight: 0.02,
    pressIntensity: 0.62,
  },
  counter: {
    id: 'counter',
    label: 'รับแน่นรอสวนกลับ',
    shortLabel: 'รับรอสวน',
    summary: 'คุมโซนแนวรับเหนียวแน่น · สปีดโต้กลับคม · ล้า -3%',
    fatigueDelta: -3,
    lineHeight: -0.07,
    pressIntensity: 0.32,
  },
};

export function getOpponentClubTactics(club: Club): { formation: FormationType; tactic: TacticalStyle } {
  const hash = club.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const formations: FormationType[] = ['4-3-3', '4-2-3-1', '3-5-2', '4-4-2'];
  const formation =
    club.attack >= club.defense + 3
      ? formations[hash % 2] // 4-3-3 or 4-2-3-1
      : formations[(hash + club.prestige) % formations.length];

  const tactic: TacticalStyle =
    club.prestige >= 76 && club.attack >= 74
      ? hash % 2 === 0
        ? 'high_press'
        : 'possession'
      : club.defense > club.attack
      ? 'counter'
      : (['possession', 'counter', 'high_press'] as TacticalStyle[])[hash % 3];

  return { formation, tactic };
}

export function resolvePlayerSlotInFormation(
  formation: FormationType,
  primaryPos: Position,
  secondaryPos: Position | null
): { slotIndex: number; slot: FormationSlot; isExactFit: boolean } {
  const slots = FORMATION_SLOTS[formation];
  let idx = slots.findIndex((s) => s.pos === primaryPos);
  if (idx !== -1) {
    return { slotIndex: idx, slot: slots[idx], isExactFit: true };
  }
  if (secondaryPos) {
    idx = slots.findIndex((s) => s.pos === secondaryPos);
    if (idx !== -1) {
      return { slotIndex: idx, slot: slots[idx], isExactFit: true };
    }
  }
  // Role fallback
  const fallbackMap: Record<Position, Position[]> = {
    GK: ['GK'],
    CB: ['CB', 'CDM'],
    LB: ['LB', 'LW', 'CB'],
    RB: ['RB', 'RW', 'CB'],
    CDM: ['CDM', 'CM', 'CB'],
    CM: ['CM', 'CDM', 'CAM'],
    CAM: ['CAM', 'CM', 'ST', 'LW'],
    LW: ['LW', 'LB', 'CAM', 'ST'],
    RW: ['RW', 'RB', 'CAM', 'ST'],
    ST: ['ST', 'CAM', 'LW', 'RW'],
  };
  for (const cand of fallbackMap[primaryPos]) {
    idx = slots.findIndex((s) => s.pos === cand);
    if (idx !== -1) return { slotIndex: idx, slot: slots[idx], isExactFit: false };
  }
  return { slotIndex: 9, slot: slots[9], isExactFit: false };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function getClubReputationLabel(prestige: number): string {
  if (prestige >= 86) return 'สโมสรระดับโลก';
  if (prestige >= 77) return 'ทีมลุ้นแชมป์ / เวทีทวีป';
  if (prestige >= 66) return 'ทีมแกร่งระดับลีกสูงสุด';
  if (prestige >= 56) return 'ทีมพัฒนาฝีเท้า / ลีกรอง';
  return 'สโมสรปั้นดาวรุ่ง';
}

export function calculateStartingChance(
  playerOvr: number,
  clubPrestige: number,
  role: SquadRole = 'Rotation',
  managerRelation: number = 75
): number {
  const gap = playerOvr - clubPrestige;
  const roleBase = role === 'Key Player' ? 84 : role === 'Rotation' ? 62 : 38;
  const relationShift = (managerRelation - 65) * 0.25;
  return clamp(roleBase + gap * 2.2 + relationShift, 12, 98);
}

export const POSITION_OVR_WEIGHTS: Record<Position, Record<keyof PlayerStats, number>> = {
  ST: { pace: 0.2, shooting: 0.36, passing: 0.1, dribbling: 0.2, defending: 0.02, physical: 0.12 },
  LW: { pace: 0.28, shooting: 0.24, passing: 0.16, dribbling: 0.25, defending: 0.02, physical: 0.05 },
  RW: { pace: 0.28, shooting: 0.24, passing: 0.16, dribbling: 0.25, defending: 0.02, physical: 0.05 },
  CAM: { pace: 0.14, shooting: 0.22, passing: 0.29, dribbling: 0.27, defending: 0.03, physical: 0.05 },
  CM: { pace: 0.12, shooting: 0.14, passing: 0.28, dribbling: 0.22, defending: 0.14, physical: 0.1 },
  CDM: { pace: 0.1, shooting: 0.08, passing: 0.22, dribbling: 0.14, defending: 0.28, physical: 0.18 },
  LB: { pace: 0.24, shooting: 0.05, passing: 0.16, dribbling: 0.16, defending: 0.26, physical: 0.13 },
  RB: { pace: 0.24, shooting: 0.05, passing: 0.16, dribbling: 0.16, defending: 0.26, physical: 0.13 },
  CB: { pace: 0.12, shooting: 0.03, passing: 0.1, dribbling: 0.07, defending: 0.4, physical: 0.28 },
  GK: { pace: 0.12, shooting: 0.04, passing: 0.18, dribbling: 0.08, defending: 0.34, physical: 0.24 },
};

export function calculateOvr(stats: PlayerStats, pos: Position): number {
  const w = POSITION_OVR_WEIGHTS[pos];
  const score =
    stats.pace * w.pace +
    stats.shooting * w.shooting +
    stats.passing * w.passing +
    stats.dribbling * w.dribbling +
    stats.defending * w.defending +
    stats.physical * w.physical;
  return clamp(score, 40, 99);
}

export function generateBaseStats(pos: Position, age: number): PlayerStats {
  const ageOffset = age <= 18 ? -2 : age <= 21 ? 0 : 2;
  const templates: Record<Position, PlayerStats> = {
    ST: { pace: 71, shooting: 72, passing: 58, dribbling: 68, defending: 34, physical: 66 },
    LW: { pace: 76, shooting: 66, passing: 63, dribbling: 74, defending: 36, physical: 58 },
    RW: { pace: 76, shooting: 66, passing: 63, dribbling: 74, defending: 36, physical: 58 },
    CAM: { pace: 67, shooting: 66, passing: 73, dribbling: 73, defending: 42, physical: 57 },
    CM: { pace: 65, shooting: 61, passing: 72, dribbling: 69, defending: 60, physical: 65 },
    CDM: { pace: 61, shooting: 53, passing: 68, dribbling: 62, defending: 72, physical: 71 },
    LB: { pace: 73, shooting: 49, passing: 63, dribbling: 64, defending: 68, physical: 66 },
    RB: { pace: 73, shooting: 49, passing: 63, dribbling: 64, defending: 68, physical: 66 },
    CB: { pace: 61, shooting: 41, passing: 56, dribbling: 52, defending: 74, physical: 75 },
    GK: { pace: 56, shooting: 40, passing: 62, dribbling: 52, defending: 73, physical: 72 },
  };
  const base = templates[pos];
  return {
    pace: clamp(base.pace + ageOffset, 40, 90),
    shooting: clamp(base.shooting + ageOffset, 40, 90),
    passing: clamp(base.passing + ageOffset, 40, 90),
    dribbling: clamp(base.dribbling + ageOffset, 40, 90),
    defending: clamp(base.defending + ageOffset, 30, 90),
    physical: clamp(base.physical + ageOffset, 40, 90),
  };
}

export function evaluateWorkPermit(
  nationalityCode: string,
  playerOvr: number,
  currentLeagueId: string,
  targetLeague: League,
  clubForeignUsed: number
): WorkPermitCheck {
  const country = getCountryByCode(nationalityCode);
  const currentLeague = getLeagueById(currentLeagueId);

  if (country.code === targetLeague.countryCode) {
    return {
      eligible: true,
      statusLabel: 'นักเตะในประเทศ (Homegrown)',
      reason: 'ไม่ติดโควตาต่างชาติและไม่ต้องขอใบอนุญาตทำงาน',
    };
  }

  if (targetLeague.euExempt && country.isEU) {
    return {
      eligible: true,
      statusLabel: 'สิทธิ์พลเมือง EU',
      reason: 'ไม่นับรวมในโควตาต่างชาตินอกสหภาพยุโรป',
    };
  }

  if (targetLeague.aseanBonus && country.isASEAN) {
    return {
      eligible: true,
      statusLabel: 'โควตาพิเศษอาเซียน',
      reason: 'เข้าข่ายโควตาพันธมิตรอาเซียน ลดข้อจำกัดลงทะเบียน',
    };
  }

  if (targetLeague.id === 'aus_t1' && (country.code === 'AUS' || country.code === 'NZL')) {
    return {
      eligible: true,
      statusLabel: 'โควตาโอเชียเนีย',
      reason: 'สโมสร A-League ลงทะเบียนนักเตะ NZ/AUS ได้อิสระ',
    };
  }

  if (clubForeignUsed >= targetLeague.foreignQuotaMax && targetLeague.foreignQuotaMax <= 5) {
    return {
      eligible: false,
      statusLabel: 'โควตาต่างชาติเต็ม',
      reason: `สโมสรใช้โควตาต่างชาติเต็ม ${targetLeague.foreignQuotaMax}/${targetLeague.foreignQuotaMax} แล้ว`,
    };
  }

  if (targetLeague.workPermitStrictness === 'Strict') {
    const points =
      (playerOvr >= 74 ? 12 : playerOvr >= 68 ? 7 : 3) +
      (country.footballRank >= 80 ? 8 : country.footballRank >= 65 ? 5 : 2) +
      (currentLeague.tier === 1 && currentLeague.prestige >= 75 ? 6 : 2);
    if (points < 15) {
      return {
        eligible: false,
        statusLabel: 'ไม่ผ่านเกณฑ์ Work Permit (GBE)',
        reason: `คะแนน GBE (${points}/15) ไม่ถึงเกณฑ์ ต้องมี OVR 72+ หรือเล่นลีก Tier 1 ระดับสูงก่อน`,
      };
    }
    return {
      eligible: true,
      statusLabel: 'ผ่านเกณฑ์ Work Permit',
      reason: `คะแนน GBE (${points}/15) ผ่านเกณฑ์ลงทะเบียน`,
    };
  }

  if (targetLeague.workPermitStrictness === 'Moderate') {
    if (playerOvr < 62 && country.footballRank < 60) {
      return {
        eligible: false,
        statusLabel: 'รอการอนุมัติวีซ่านักกีฬา',
        reason: 'ค่าพลัง OVR ยังไม่ถึงเกณฑ์ขั้นต่ำสำหรับผู้เล่นต่างชาติในลีกนี้ (62+)',
      };
    }
    return {
      eligible: true,
      statusLabel: 'ผ่านเกณฑ์วีซ่า/ต่างชาติ',
      reason: `เหลือโควตาต่างชาติในทีม (${clubForeignUsed}/${targetLeague.foreignQuotaMax})`,
    };
  }

  return {
    eligible: true,
    statusLabel: 'พร้อมลงทะเบียนต่างชาติ',
    reason: `ใช้โควตาต่างชาติ (${clubForeignUsed}/${targetLeague.foreignQuotaMax})`,
  };
}

export function createInitialStandings(): Record<string, LeagueStandingRow[]> {
  const map: Record<string, LeagueStandingRow[]> = {};
  for (const league of LEAGUES) {
    const clubs = getClubsInLeague(league.id);
    map[league.id] = clubs.map((c) => ({
      clubId: c.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
    }));
  }
  return map;
}

export function pickStarterClub(nationalityCode: string, ovr: number): { club: Club; league: League } {
  const country = getCountryByCode(nationalityCode);
  let candidateLeagues = LEAGUES.filter((l) => l.continent === country.continent && l.tier === 2);
  if (candidateLeagues.length === 0) {
    candidateLeagues = LEAGUES.filter((l) => l.continent === country.continent);
  }
  if (candidateLeagues.length === 0) {
    candidateLeagues = [getLeagueById('tha_t2')];
  }

  const homeLeague = candidateLeagues.find((l) => l.countryCode === country.code) || candidateLeagues[0];
  const clubs = getClubsInLeague(homeLeague.id);
  const midClub = clubs[Math.min(clubs.length - 1, Math.floor(clubs.length * 0.45))];
  void ovr;
  return { club: midClub, league: homeLeague };
}

export function createNewCareer(
  profileInput: Omit<
    PlayerProfile,
    | 'ovr'
    | 'potential'
    | 'fatigue'
    | 'morale'
    | 'injuryWeeks'
    | 'careerApps'
    | 'careerGoals'
    | 'careerAssists'
    | 'careerTrophies'
    | 'seasonApps'
    | 'seasonGoals'
    | 'seasonAssists'
    | 'seasonRatings'
    | 'trainedThisWeek'
  >
): CareerSave {
  const ovr = calculateOvr(profileInput.stats, profileInput.primaryPos);
  const potential = clamp(ovr + (25 - Math.min(24, profileInput.age)) * 2 + 8, ovr + 6, 96);
  const { club, league } = pickStarterClub(profileInput.nationalityCode, ovr);
  const wageWeekly = Math.max(850, Math.round((league.avgWeeklyWage * club.wageBudgetTier * 0.75) / 50) * 50);

  const player: PlayerProfile = {
    ...profileInput,
    ovr,
    potential,
    fatigue: 12,
    morale: 82,
    injuryWeeks: 0,
    careerApps: 0,
    careerGoals: 0,
    careerAssists: 0,
    careerTrophies: 0,
    seasonApps: 0,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonRatings: [],
    trainedThisWeek: false,
    teammateRelation: 76,
    reputation: clamp(ovr - 12, 22, 85),
  };

  const contract: Contract = {
    clubId: club.id,
    leagueId: league.id,
    wageWeekly,
    appearanceBonus: Math.round((wageWeekly * 0.12) / 50) * 50,
    goalBonus: Math.round((wageWeekly * 0.18) / 50) * 50,
    yearsLeft: 2,
    role: ovr >= club.prestige + 6 ? 'Key Player' : ovr >= club.prestige - 2 ? 'Rotation' : 'Prospect',
    releaseClause: Math.round((wageWeekly * 52 * 4.5) / 1000) * 1000,
    transferListed: false,
    transferRequested: false,
    managerRelation: 76,
    boardRelation: 76,
  };

  const starterChance = calculateStartingChance(ovr, club.prestige, contract.role, 76);
  const initialSquad = generateClubSquad(club.id, player, starterChance);

  const initialSave: CareerSave = {
    version: 2,
    season: 1,
    week: 1,
    totalWeeksInSeason: SEASON_TOTAL_WEEKS,
    transferWindowOpen: true,
    player,
    contract,
    standingsByLeague: createInitialStandings(),
    pendingOffers: [],
    lastMatch: null,
    careerLogs: [
      {
        id: 'init_1',
        season: 1,
        week: 1,
        type: 'TRANSFER',
        text: `เซ็นสัญญาอาชีพฉบับแรกกับ ${club.name} (${league.name}) ค่าเหนื่อย €${wageWeekly.toLocaleString()}/สัปดาห์`,
      },
    ],
    bankBalance: 15000,
    teamFormation: '4-3-3',
    teamTactic: 'possession',
    clubSquad: initialSquad,
    autoTrainingEnabled: false,
    completedObjectivesCount: 0,
    lastCompletedObjective: null,
    pendingInterview: null,
    pendingInjuryEvent: null,
    weeklyBondUsed: false,
  };

  return {
    ...initialSave,
    weeklyEvents: generateWeeklyOffPitchEvents(initialSave),
    miniObjective: generateMiniObjective(initialSave),
  };
}

export function simulateClubMatch(home: Club, away: Club): { homeGoals: number; awayGoals: number } {
  const homePower = home.prestige * 0.65 + (home.attack + home.defense) * 0.175 + 2.4;
  const awayPower = away.prestige * 0.65 + (away.attack + away.defense) * 0.175;
  const diff = homePower - awayPower;

  const drawProb = Math.max(0.13, 0.27 - Math.abs(diff) * 0.0055);
  const homeWinShare = 1 / (1 + Math.exp(-diff / 5.6));
  const homeWinProb = (1 - drawProb) * homeWinShare;

  const roll = Math.random();
  if (roll >= 1 - drawProb) {
    const rDraw = Math.random();
    const g = rDraw < 0.26 ? 0 : rDraw < 0.74 ? 1 : rDraw < 0.94 ? 2 : 3;
    return { homeGoals: g, awayGoals: g };
  }

  const homeWon = roll < homeWinProb;
  const winner = homeWon ? home : away;
  const loser = homeWon ? away : home;
  const edge = Math.max(0, homeWon ? diff : -diff);

  const rMargin = Math.random() + Math.min(0.45, edge * 0.018);
  const margin = rMargin < 0.68 ? 1 : rMargin < 1.06 ? 2 : rMargin < 1.32 ? 3 : 4;

  const loserAttackEdge = (loser.attack - winner.defense) * 0.012;
  const rLoser = Math.random() + loserAttackEdge;
  const loserGoals = rLoser < 0.56 ? 0 : rLoser < 0.9 ? 1 : 2;
  const winnerGoals = loserGoals + margin;

  return homeWon
    ? { homeGoals: winnerGoals, awayGoals: loserGoals }
    : { homeGoals: loserGoals, awayGoals: winnerGoals };
}

export function getRoundFixtures(
  clubs: Club[],
  season: number,
  week: number
): { home: Club; away: Club }[] {
  const n = clubs.length;
  if (n < 2) return [];
  const roundsCount = n - 1;
  const round = ((season - 1) * 5 + (week - 1)) % roundsCount;
  const fixed = clubs[0];
  const rotating = clubs.slice(1);
  const shifted = [...rotating.slice(round), ...rotating.slice(0, round)];
  const order = [fixed, ...shifted];

  const fixtures: { home: Club; away: Club }[] = [];
  for (let i = 0; i < Math.floor(n / 2); i++) {
    const a = order[i];
    const b = order[n - 1 - i];
    if ((round + i) % 2 === 0) {
      fixtures.push({ home: a, away: b });
    } else {
      fixtures.push({ home: b, away: a });
    }
  }
  return fixtures;
}

export function getScheduledMatchForClub(
  leagueId: string,
  clubId: string,
  season: number,
  week: number
): { opponent: Club; isHome: boolean } {
  const resolvedClubId = resolveClubId(clubId);
  const clubs = getClubsInLeague(leagueId);
  const fixtures = getRoundFixtures(clubs, season, week);
  for (const fx of fixtures) {
    if (fx.home.id === resolvedClubId) {
      return { opponent: fx.away, isHome: true };
    }
    if (fx.away.id === resolvedClubId) {
      return { opponent: fx.home, isHome: false };
    }
  }
  const others = clubs.filter((c) => c.id !== resolvedClubId);
  return { opponent: others[0] || clubs[0], isHome: week % 2 === 1 };
}

export function sortStandingsRows(rows: LeagueStandingRow[]): LeagueStandingRow[] {
  return [...rows].sort(
    (x, y) =>
      y.points - x.points ||
      y.gf - y.ga - (x.gf - x.ga) ||
      y.gf - x.gf ||
      getClubById(x.clubId).name.localeCompare(getClubById(y.clubId).name)
  );
}

export function normalizeLeagueStandings(
  leagueId: string,
  rows?: LeagueStandingRow[]
): LeagueStandingRow[] {
  const clubs = getClubsInLeague(leagueId);
  const validIds = new Set(clubs.map((c) => c.id));
  const byClubId = new Map<string, LeagueStandingRow>();

  for (const rawRow of rows || []) {
    if (!rawRow || !rawRow.clubId) continue;
    const resolvedId = resolveClubId(rawRow.clubId);
    if (!validIds.has(resolvedId)) continue;

    const won = Math.max(0, Math.round(rawRow.won || 0));
    const drawn = Math.max(0, Math.round(rawRow.drawn || 0));
    const lost = Math.max(0, Math.round(rawRow.lost || 0));
    const played = won + drawn + lost;
    const gf = Math.max(0, Math.round(rawRow.gf || 0));
    const ga = Math.max(0, Math.round(rawRow.ga || 0));
    const points = won * 3 + drawn;

    const existing = byClubId.get(resolvedId);
    if (!existing || played > existing.played) {
      byClubId.set(resolvedId, {
        clubId: resolvedId,
        played,
        won,
        drawn,
        lost,
        gf,
        ga,
        points,
      });
    }
  }

  for (const club of clubs) {
    if (!byClubId.has(club.id)) {
      byClubId.set(club.id, {
        clubId: club.id,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        gf: 0,
        ga: 0,
        points: 0,
      });
    }
  }

  return sortStandingsRows(Array.from(byClubId.values()));
}

function recordFixtureResult(
  rowMap: Map<string, LeagueStandingRow>,
  homeId: string,
  awayId: string,
  homeGoals: number,
  awayGoals: number
) {
  const rowA = rowMap.get(homeId);
  const rowB = rowMap.get(awayId);
  if (!rowA || !rowB) return;
  rowA.played += 1;
  rowB.played += 1;
  rowA.gf += homeGoals;
  rowA.ga += awayGoals;
  rowB.gf += awayGoals;
  rowB.ga += homeGoals;
  if (homeGoals > awayGoals) {
    rowA.won += 1;
    rowA.points += 3;
    rowB.lost += 1;
  } else if (awayGoals > homeGoals) {
    rowB.won += 1;
    rowB.points += 3;
    rowA.lost += 1;
  } else {
    rowA.drawn += 1;
    rowB.drawn += 1;
    rowA.points += 1;
    rowB.points += 1;
  }
}

export function migrateSave(raw: CareerSave): CareerSave {
  const resolvedContractClub = getClubById(resolveClubId(raw.contract.clubId));

  const mergedStandings: Record<string, LeagueStandingRow[]> = {};
  for (const league of LEAGUES) {
    const normalized = normalizeLeagueStandings(league.id, raw.standingsByLeague?.[league.id]).map((r) => ({
      ...r,
    }));
    const maxPlayed = Math.max(0, ...normalized.map((r) => r.played));
    if (maxPlayed > 0) {
      const zeroClubs = normalized
        .filter((r) => r.played === 0)
        .map((r) => getClubById(r.clubId));
      if (zeroClubs.length >= 2 && zeroClubs.length % 2 === 0) {
        const rowMap = new Map(normalized.map((r) => [r.clubId, r]));
        for (let w = 1; w <= maxPlayed; w++) {
          const fixtures = getRoundFixtures(zeroClubs, raw.season || 1, w);
          for (const fx of fixtures) {
            const res = simulateClubMatch(fx.home, fx.away);
            recordFixtureResult(rowMap, fx.home.id, fx.away.id, res.homeGoals, res.awayGoals);
          }
        }
      }
    }
    mergedStandings[league.id] = sortStandingsRows(normalized);
  }

  const migratedContract: Contract = {
    ...raw.contract,
    clubId: resolvedContractClub.id,
    leagueId: resolvedContractClub.leagueId,
    appearanceBonus:
      raw.contract.appearanceBonus ?? Math.round((raw.contract.wageWeekly * 0.12) / 50) * 50,
    goalBonus: raw.contract.goalBonus ?? Math.round((raw.contract.wageWeekly * 0.18) / 50) * 50,
    managerRelation: raw.contract.managerRelation ?? 75,
    boardRelation: raw.contract.boardRelation ?? 75,
  };

  const seenOfferClubs = new Set<string>();
  const migratedOffers: TransferOffer[] = [];
  for (const o of raw.pendingOffers || []) {
    const offerClub = getClubById(resolveClubId(o.clubId));
    if (seenOfferClubs.has(offerClub.id) || offerClub.id === resolvedContractClub.id) {
      continue;
    }
    seenOfferClubs.add(offerClub.id);
    migratedOffers.push({
      ...o,
      clubId: offerClub.id,
      leagueId: offerClub.leagueId,
      appearanceBonus: o.appearanceBonus ?? Math.round((o.wageWeekly * 0.12) / 50) * 50,
      goalBonus: o.goalBonus ?? Math.round((o.wageWeekly * 0.2) / 50) * 50,
      negotiationStatus: o.negotiationStatus ?? 'initial',
      negotiationRound: o.negotiationRound ?? 1,
      clubPatience: o.clubPatience ?? 85,
      maxWageCeiling: o.maxWageCeiling ?? Math.round((o.wageWeekly * 1.28) / 50) * 50,
    });
  }

  const migratedLastMatch = raw.lastMatch
    ? (() => {
        const matchClub = getClubById(resolveClubId(raw.lastMatch.clubId));
        const oppClub = getClubById(resolveClubId(raw.lastMatch.opponentId));
        return {
          ...raw.lastMatch,
          clubId: matchClub.id,
          opponentId: oppClub.id,
          opponentName: oppClub.name,
        };
      })()
    : null;

  const migratedPlayer: PlayerProfile = {
    ...raw.player,
    teammateRelation: raw.player.teammateRelation ?? 75,
    reputation: raw.player.reputation ?? clamp((raw.player.ovr || 65) - 10, 20, 90),
    trainingBoostActive: Boolean(raw.player.trainingBoostActive),
    injuryShieldActive: Boolean(raw.player.injuryShieldActive),
  };

  const baseSquad =
    raw.clubSquad && raw.clubSquad.length >= 15
      ? raw.clubSquad
      : generateClubSquad(
          resolvedContractClub.id,
          migratedPlayer,
          calculateStartingChance(
            migratedPlayer.ovr,
            resolvedContractClub.prestige,
            migratedContract.role,
            migratedContract.managerRelation ?? 75
          )
        );
  const migratedSquad = ensureSquadBonds(migratedPlayer, baseSquad);

  const migratedSave: CareerSave = {
    ...raw,
    version: 2,
    player: migratedPlayer,
    contract: migratedContract,
    standingsByLeague: mergedStandings,
    pendingOffers: migratedOffers,
    lastMatch: migratedLastMatch,
    teamFormation: raw.teamFormation ?? '4-3-3',
    teamTactic: raw.teamTactic ?? 'possession',
    clubSquad: migratedSquad,
    autoTrainingEnabled: raw.autoTrainingEnabled ?? false,
    completedObjectivesCount: raw.completedObjectivesCount ?? 0,
    lastCompletedObjective: raw.lastCompletedObjective ?? null,
    pendingInterview: raw.pendingInterview ?? null,
    pendingInjuryEvent: raw.pendingInjuryEvent ?? null,
    weeklyBondUsed: Boolean(raw.weeklyBondUsed),
    weeklyEvents:
      raw.weeklyEvents && raw.weeklyEvents.length >= 4
        ? raw.weeklyEvents
        : undefined,
  };

  return {
    ...migratedSave,
    weeklyEvents: migratedSave.weeklyEvents ?? generateWeeklyOffPitchEvents(migratedSave),
    miniObjective: raw.miniObjective ?? generateMiniObjective(migratedSave),
  };
}

const STAT_LABELS_TH: Record<keyof PlayerStats, string> = {
  pace: 'สปีด',
  shooting: 'ยิงประตู',
  passing: 'จ่ายบอล',
  dribbling: 'เลี้ยงบอล',
  defending: 'เกมรับ',
  physical: 'กายภาพ',
};

export function getTrainingProjection(
  fatigue: number,
  focus: TrainingFocus,
  intensity: TrainingIntensity,
  options?: { injuryShieldActive?: boolean; trainingBoostActive?: boolean }
): { fatigueDelta: number; injuryRisk: number } {
  if (focus === 'recovery') {
    const fatigueDrop = intensity === 'light' ? 24 : intensity === 'normal' ? 32 : 40;
    return {
      fatigueDelta: -fatigueDrop,
      injuryRisk: 0,
    };
  }
  const baseGain = intensity === 'light' ? 8 : intensity === 'normal' ? 15 : 25;
  const fatigueGain = options?.trainingBoostActive ? Math.max(4, baseGain - 4) : baseGain;
  const projectedFatigue = fatigue + fatigueGain;
  const rawRisk =
    intensity === 'intense'
      ? projectedFatigue > 78
        ? 42
        : projectedFatigue > 60
        ? 18
        : 6
      : projectedFatigue > 88
      ? 22
      : 2;

  const injuryRisk = options?.injuryShieldActive
    ? Math.max(0, Math.round(rawRisk * 0.25))
    : rawRisk;

  return {
    fatigueDelta: fatigueGain,
    injuryRisk,
  };
}

function selectRecommendedSkillForPlayer(player: PlayerProfile): keyof PlayerStats {
  const weights = POSITION_OVR_WEIGHTS[player.primaryPos];
  const statKeys = Object.keys(weights) as (keyof PlayerStats)[];
  // Prioritize key positional skills (weight >= 0.12) while favoring lagging stats that boost OVR most
  const sorted = [...statKeys].sort((a, b) => {
    const wA = weights[a];
    const wB = weights[b];
    const capA = player.stats[a] >= player.potential ? 0.35 : 1;
    const capB = player.stats[b] >= player.potential ? 0.35 : 1;
    const keyBoostA = wA >= 0.12 ? 1.25 : 0.7;
    const keyBoostB = wB >= 0.12 ? 1.25 : 0.7;
    const scoreA = wA * Math.max(4, 99 - player.stats[a]) * capA * keyBoostA;
    const scoreB = wB * Math.max(4, 99 - player.stats[b]) * capB * keyBoostB;
    return scoreB - scoreA;
  });
  return sorted[0] ?? 'passing';
}

export function calculateSmartAutoTraining(player: PlayerProfile): SmartTrainingRecommendation {
  const { fatigue, morale } = player;
  const buffOpts = {
    injuryShieldActive: player.injuryShieldActive,
    trainingBoostActive: player.trainingBoostActive,
  };
  const lightCheck = getTrainingProjection(fatigue, 'pace', 'light', buffOpts);
  const normalCheck = getTrainingProjection(fatigue, 'pace', 'normal', buffOpts);

  // Condition 1: High fatigue (>= 60%), very low morale (<= 35%), or high injury risk
  if (fatigue >= 60 || morale <= 35 || lightCheck.injuryRisk >= 18 || normalCheck.injuryRisk >= 18) {
    const reason =
      fatigue >= 60 && morale <= 35
        ? `ความล้าสูง (${fatigue}%) ขวัญกำลังใจต่ำ (${morale}%) และเสี่ยงบาดเจ็บ`
        : fatigue >= 60 || lightCheck.injuryRisk >= 18 || normalCheck.injuryRisk >= 18
        ? `ความล้าสูง (${fatigue}%) และเสี่ยงบาดเจ็บ`
        : `ขวัญกำลังใจต่ำ (${morale}%) ควรพักฟื้นก่อนซ้อมหนัก`;

    return {
      focus: 'recovery',
      intensity: 'light',
      projectedFatigueDelta: -Math.min(fatigue, 24),
      projectedInjuryRisk: 0,
      mode: 'recovery',
      coachMessage: `โค้ชจัดให้: ฟื้นฟูร่างกาย (เบา) เนื่องจาก${reason}`,
    };
  }

  const targetSkill = selectRecommendedSkillForPlayer(player);
  const skillLabel = STAT_LABELS_TH[targetSkill];

  // Condition 3: Peak fitness (fatigue < 35% and morale > 60%) -> Push OVR growth
  if (fatigue < 35 && morale > 60) {
    const intensity: TrainingIntensity = fatigue < 22 && morale >= 75 ? 'intense' : 'normal';
    const projection = getTrainingProjection(fatigue, targetSkill, intensity, buffOpts);
    const intensityLabel = intensity === 'intense' ? 'หนัก' : 'ปกติ';
    return {
      focus: targetSkill,
      intensity,
      projectedFatigueDelta: projection.fatigueDelta,
      projectedInjuryRisk: projection.injuryRisk,
      mode: 'push',
      coachMessage:
        intensity === 'intense'
          ? `โค้ชจัดให้: ฝึก${skillLabel} (${intensityLabel}) ร่างกายฟิตเต็มที่ พร้อมเร่งค่า OVR`
          : `โค้ชจัดให้: ฝึก${skillLabel} (${intensityLabel}) ร่างกายพร้อมพัฒนาค่า OVR ต่อเนื่อง`,
    };
  }

  // Condition 2: Moderate fatigue (35% - 59%) or moderate morale (36% - 60%) -> Safe position-fit training
  const intensity: TrainingIntensity = fatigue >= 48 || morale <= 45 ? 'light' : 'normal';
  const projection = getTrainingProjection(fatigue, targetSkill, intensity, buffOpts);
  const intensityLabel = intensity === 'light' ? 'เบา' : 'ปกติ';

  return {
    focus: targetSkill,
    intensity,
    projectedFatigueDelta: projection.fatigueDelta,
    projectedInjuryRisk: projection.injuryRisk,
    mode: 'balanced',
    coachMessage: `โค้ชจัดให้: ฝึก${skillLabel} (${intensityLabel}) เหมาะกับตำแหน่ง ${player.primaryPos} ในระดับปลอดภัย`,
  };
}

export function performTraining(
  player: PlayerProfile,
  focus: TrainingFocus,
  intensity: TrainingIntensity
): { updatedPlayer: PlayerProfile; outcome: TrainingOutcome } {
  if (focus === 'recovery') {
    const fatigueDrop = intensity === 'light' ? 24 : intensity === 'normal' ? 32 : 40;
    const nextFatigue = clamp(player.fatigue - fatigueDrop, 0, 100);
    const nextMorale = clamp(player.morale + 6, 0, 100);
    return {
      updatedPlayer: {
        ...player,
        fatigue: nextFatigue,
        morale: nextMorale,
        trainedThisWeek: true,
      },
      outcome: {
        focus,
        intensity,
        statDelta: {},
        fatigueDelta: nextFatigue - player.fatigue,
        moraleDelta: nextMorale - player.morale,
        injured: false,
        injuryWeeks: 0,
        message: 'ฟื้นฟูร่างกายและกายภาพบำบัดสำเร็จ ความล้าลดลงอย่างชัดเจน',
      },
    };
  }

  const hasBoost = Boolean(player.trainingBoostActive);
  const hasShield = Boolean(player.injuryShieldActive);
  const projection = getTrainingProjection(player.fatigue, focus, intensity, {
    injuryShieldActive: hasShield,
    trainingBoostActive: hasBoost,
  });
  const fatigueGain = projection.fatigueDelta;
  const projectedFatigue = player.fatigue + fatigueGain;
  const injuryChance = projection.injuryRisk / 100;

  const injured = Math.random() < injuryChance;
  if (injured) {
    const injuryWeeks =
      intensity === 'intense' ? 2 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2);
    return {
      updatedPlayer: {
        ...player,
        fatigue: clamp(projectedFatigue, 0, 100),
        morale: clamp(player.morale - 12, 10, 100),
        injuryWeeks,
        trainedThisWeek: true,
        trainingBoostActive: false,
        injuryShieldActive: false,
      },
      outcome: {
        focus,
        intensity,
        statDelta: {},
        fatigueDelta: fatigueGain,
        moraleDelta: -12,
        injured: true,
        injuryWeeks,
        message: `ซ้อมหนักเกินพิกัด! กล้ามเนื้อตึงบาดเจ็บ ต้องพักรักษาตัว ${injuryWeeks} สัปดาห์`,
      },
    };
  }

  const growthCapFactor = player.stats[focus] >= player.potential ? 0.25 : 1;
  const baseGain =
    intensity === 'light'
      ? 1
      : intensity === 'normal'
      ? Math.random() < 0.45
        ? 2
        : 1
      : Math.random() < 0.75
      ? 2
      : 3;
  const boostBonus = hasBoost ? 1 : 0;
  const actualGain = Math.max(1, Math.round(baseGain * growthCapFactor)) + boostBonus;
  const nextStats: PlayerStats = {
    ...player.stats,
    [focus]: clamp(player.stats[focus] + actualGain, 30, 99),
  };
  const nextOvr = calculateOvr(nextStats, player.primaryPos);

  const buffNote =
    hasBoost && hasShield
      ? ' (โบนัสโภชนาการ +1 & เกราะป้องกันบาดเจ็บทำงาน)'
      : hasBoost
      ? ' (โบนัสโภชนาการเสริมพลังซ้อม +1)'
      : hasShield
      ? ' (โปรแกรม Prehab ลดเสี่ยงบาดเจ็บทำงาน)'
      : '';

  return {
    updatedPlayer: {
      ...player,
      stats: nextStats,
      ovr: nextOvr,
      fatigue: clamp(projectedFatigue, 0, 100),
      morale: clamp(player.morale + (intensity === 'intense' ? 1 : 3), 0, 100),
      trainedThisWeek: true,
      trainingBoostActive: false,
      injuryShieldActive: false,
    },
    outcome: {
      focus,
      intensity,
      statDelta: { [focus]: actualGain },
      fatigueDelta: fatigueGain,
      moraleDelta: intensity === 'intense' ? 1 : 3,
      injured: false,
      injuryWeeks: 0,
      message: `ฝึกซ้อมสำเร็จ! ค่าพลัง ${focus.toUpperCase()} เพิ่มขึ้น +${actualGain}${buffNote}`,
    },
  };
}

function formatObjectiveRewardLabel(reward: MiniObjectiveReward): string {
  const parts: string[] = [];
  if (reward.money) parts.push(`+€${reward.money.toLocaleString()}`);
  if (reward.morale) parts.push(`+${reward.morale} ขวัญ`);
  if (reward.reputation) parts.push(`+${reward.reputation} ชื่อเสียง`);
  if (reward.managerRelation) parts.push(`+${reward.managerRelation} ผจก.`);
  return parts.join(' · ');
}

export function generateMiniObjective(
  save: CareerSave,
  excludeType?: MiniObjectiveType
): MiniObjective {
  const pos = save.player.primaryPos;
  const isAttacker = ['ST', 'LW', 'RW', 'CAM'].includes(pos);
  const isMid = ['CM'].includes(pos);
  const isWingBack = ['LB', 'RB'].includes(pos);

  const pool: MiniObjectiveType[] = isAttacker
    ? ['SCORE_GOALS', 'ASSIST_GOALS', 'AVG_RATING', 'MATCH_WIN_STREAK', 'KEEP_MORALE', 'TRAIN_CONSISTENT']
    : isMid || isWingBack
    ? ['ASSIST_GOALS', 'AVG_RATING', 'MATCH_WIN_STREAK', 'KEEP_MORALE', 'TRAIN_CONSISTENT']
    : ['AVG_RATING', 'MATCH_WIN_STREAK', 'KEEP_MORALE', 'TRAIN_CONSISTENT'];

  const filtered = pool.length > 1 && excludeType ? pool.filter((t) => t !== excludeType) : pool;
  const picked = filtered[Math.floor(Math.random() * filtered.length)] ?? 'AVG_RATING';

  const baseMoney = clamp(Math.round((save.contract.wageWeekly * 0.65) / 250) * 250, 1500, 20000);
  const id = `obj_${save.season}_${save.week}_${Date.now()}_${Math.floor(Math.random() * 999)}`;

  switch (picked) {
    case 'SCORE_GOALS': {
      const target = save.player.ovr >= 78 ? 3 : 2;
      const matchesWindow = 5;
      const reward: MiniObjectiveReward = {
        money: Math.round((baseMoney * 1.2) / 250) * 250,
        morale: 6,
        reputation: 3,
      };
      return {
        id,
        type: 'SCORE_GOALS',
        title: `ล่าตาข่าย ${target} ประตู`,
        description: `ยิงประตูให้ได้ ${target} ลูกภายใน ${matchesWindow} นัดถัดไป`,
        progress: 0,
        target,
        matchesElapsed: 0,
        matchesWindow,
        reward,
        rewardLabel: formatObjectiveRewardLabel(reward),
      };
    }
    case 'ASSIST_GOALS': {
      const target = 2;
      const matchesWindow = 5;
      const reward: MiniObjectiveReward = {
        money: baseMoney,
        morale: 6,
        reputation: 3,
      };
      return {
        id,
        type: 'ASSIST_GOALS',
        title: `จอมแอสซิสต์ ${target} ครั้ง`,
        description: `ทำแอสซิสต์ให้เพื่อนยิง ${target} ครั้งใน ${matchesWindow} นัดถัดไป`,
        progress: 0,
        target,
        matchesElapsed: 0,
        matchesWindow,
        reward,
        rewardLabel: formatObjectiveRewardLabel(reward),
      };
    }
    case 'AVG_RATING': {
      const targetRating = save.player.ovr >= 80 ? 7.4 : 7.1;
      const matchesWindow = 3;
      const reward: MiniObjectiveReward = {
        money: baseMoney,
        reputation: 4,
        managerRelation: 4,
      };
      return {
        id,
        type: 'AVG_RATING',
        title: `ฟอร์มสม่ำเสมอ ≥ ${targetRating.toFixed(1)}`,
        description: `ทำเรตติ้งเฉลี่ย ≥ ${targetRating.toFixed(1)} ตลอด ${matchesWindow} นัดถัดไป`,
        progress: 0,
        target: Math.round(targetRating * 10),
        targetRating,
        matchesElapsed: 0,
        matchesWindow,
        ratingSum: 0,
        reward,
        rewardLabel: formatObjectiveRewardLabel(reward),
      };
    }
    case 'KEEP_MORALE': {
      const targetMorale = 75;
      const target = 3;
      const matchesWindow = 5;
      const reward: MiniObjectiveReward = {
        money: Math.round((baseMoney * 0.85) / 250) * 250,
        morale: 5,
        managerRelation: 3,
      };
      return {
        id,
        type: 'KEEP_MORALE',
        title: `รักษากำลังใจ ≥ ${targetMorale}%`,
        description: `จบแมตช์ด้วยขวัญกำลังใจ ≥ ${targetMorale}% รวม ${target} นัด (ใน ${matchesWindow} นัด)`,
        progress: 0,
        target,
        targetMorale,
        matchesElapsed: 0,
        matchesWindow,
        reward,
        rewardLabel: formatObjectiveRewardLabel(reward),
      };
    }
    case 'MATCH_WIN_STREAK': {
      const target = 2;
      const matchesWindow = 4;
      const reward: MiniObjectiveReward = {
        money: Math.round((baseMoney * 1.1) / 250) * 250,
        morale: 7,
        reputation: 3,
      };
      return {
        id,
        type: 'MATCH_WIN_STREAK',
        title: `พาทีมคว้าชัย ${target} นัด`,
        description: `ช่วยสโมสรชนะให้ได้ ${target} นัดภายใน ${matchesWindow} นัดถัดไป`,
        progress: 0,
        target,
        matchesElapsed: 0,
        matchesWindow,
        reward,
        rewardLabel: formatObjectiveRewardLabel(reward),
      };
    }
    case 'TRAIN_CONSISTENT':
    default: {
      const target = 3;
      const matchesWindow = 4;
      const reward: MiniObjectiveReward = {
        money: Math.round((baseMoney * 0.8) / 250) * 250,
        morale: 6,
        reputation: 2,
        managerRelation: 3,
      };
      return {
        id,
        type: 'TRAIN_CONSISTENT',
        title: `วินัยการซ้อม ${target} สัปดาห์`,
        description: `ฝึกซ้อมประจำสัปดาห์สำเร็จโดยไม่บาดเจ็บครบ ${target} ครั้ง`,
        progress: 0,
        target,
        matchesElapsed: 0,
        matchesWindow,
        reward,
        rewardLabel: formatObjectiveRewardLabel(reward),
      };
    }
  }
}

export function evaluateObjectiveProgress(
  save: CareerSave,
  action:
    | { kind: 'MATCH'; match: MatchResult }
    | { kind: 'TRAINING'; injured: boolean }
    | { kind: 'OFF_PITCH' }
): CareerSave {
  const current = save.miniObjective ?? generateMiniObjective(save);
  let nextObj: MiniObjective = { ...current };
  let completed = false;
  let expired = false;

  if (action.kind === 'MATCH') {
    const m = action.match;
    if (m.rating > 0) {
      nextObj.matchesElapsed = current.matchesElapsed + 1;

      if (current.type === 'SCORE_GOALS') {
        nextObj.progress = current.progress + m.playerGoals;
        completed = nextObj.progress >= current.target;
      } else if (current.type === 'ASSIST_GOALS') {
        nextObj.progress = current.progress + m.playerAssists;
        completed = nextObj.progress >= current.target;
      } else if (current.type === 'MATCH_WIN_STREAK') {
        nextObj.progress = current.progress + (m.teamScore > m.opponentScore ? 1 : 0);
        completed = nextObj.progress >= current.target;
      } else if (current.type === 'AVG_RATING') {
        const nextSum = Number(((current.ratingSum ?? 0) + m.rating).toFixed(2));
        const avg = nextSum / nextObj.matchesElapsed;
        nextObj.ratingSum = nextSum;
        nextObj.progress = Math.round(avg * 10);
        completed =
          nextObj.matchesElapsed >= current.matchesWindow &&
          avg >= (current.targetRating ?? 7.2);
      } else if (current.type === 'KEEP_MORALE') {
        const threshold = current.targetMorale ?? 75;
        nextObj.progress = save.player.morale >= threshold ? current.progress + 1 : 0;
        completed = nextObj.progress >= current.target;
      } else if (current.type === 'TRAIN_CONSISTENT') {
        // Only expire if matches window runs out without finishing training
        completed = nextObj.progress >= current.target;
      }

      if (!completed && nextObj.matchesElapsed >= current.matchesWindow) {
        expired = true;
      }
    }
  } else if (action.kind === 'TRAINING') {
    if (current.type === 'TRAIN_CONSISTENT' && !action.injured) {
      nextObj.progress = current.progress + 1;
      completed = nextObj.progress >= current.target;
    }
  }

  if (completed) {
    const reward = current.reward;
    const nextMorale = clamp(save.player.morale + (reward.morale ?? 0), 10, 100);
    const nextRep = clamp((save.player.reputation ?? 40) + (reward.reputation ?? 0), 0, 100);
    const nextManagerRel = clamp(
      (save.contract.managerRelation ?? 75) + (reward.managerRelation ?? 0),
      0,
      100
    );
    const nextBank = save.bankBalance + (reward.money ?? 0);
    const completedSummary = {
      id: `${current.id}_done_${Date.now()}`,
      title: current.title,
      rewardLabel: current.rewardLabel,
      reward,
    };

    const rewardedSave: CareerSave = {
      ...save,
      player: {
        ...save.player,
        morale: nextMorale,
        reputation: nextRep,
      },
      contract: {
        ...save.contract,
        managerRelation: nextManagerRel,
      },
      bankBalance: nextBank,
      completedObjectivesCount: (save.completedObjectivesCount ?? 0) + 1,
      lastCompletedObjective: completedSummary,
      careerLogs: [
        {
          id: `obj_done_${save.season}_${save.week}_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'OBJECTIVE' as const,
          text: `ภารกิจสำเร็จ: ${current.title} (รับ ${current.rewardLabel})`,
        },
        ...save.careerLogs,
      ].slice(0, 60),
    };

    return {
      ...rewardedSave,
      miniObjective: generateMiniObjective(rewardedSave, current.type),
    };
  }

  if (expired) {
    return {
      ...save,
      miniObjective: generateMiniObjective(save, current.type),
    };
  }

  return {
    ...save,
    miniObjective: nextObj,
  };
}

export function applyTrainingToSave(
  save: CareerSave,
  focus: TrainingFocus,
  intensity: TrainingIntensity
): { nextSave: CareerSave; outcome: TrainingOutcome; ovrBefore: number } {
  const ovrBefore = save.player.ovr;
  const { updatedPlayer, outcome } = performTraining(save.player, focus, intensity);

  const pendingInjuryEvent = outcome.injured
    ? createPendingInjuryEvent(save, 'training', outcome.injuryWeeks)
    : save.pendingInjuryEvent ?? null;

  const withTrainingSave: CareerSave = {
    ...save,
    player: updatedPlayer,
    pendingInjuryEvent,
    careerLogs: outcome.injured
      ? [
          {
            id: `inj_${Date.now()}`,
            season: save.season,
            week: save.week,
            type: 'INJURY' as const,
            text: outcome.message,
          },
          ...save.careerLogs,
        ].slice(0, 60)
      : save.careerLogs,
  };

  const nextSave = evaluateObjectiveProgress(withTrainingSave, {
    kind: 'TRAINING',
    injured: outcome.injured,
  });

  return { nextSave, outcome, ovrBefore };
}

function advanceAllLeagueStandings(
  standings: Record<string, LeagueStandingRow[]>,
  playerClubId: string,
  playerLeagueId: string,
  season: number,
  week: number,
  playerMatchScore?: { opponentId: string; teamScore: number; opponentScore: number }
): Record<string, LeagueStandingRow[]> {
  const next: Record<string, LeagueStandingRow[]> = {};
  const resolvedPlayerId = resolveClubId(playerClubId);

  for (const league of LEAGUES) {
    const rows = normalizeLeagueStandings(league.id, standings[league.id]).map((r) => ({ ...r }));
    const rowMap = new Map<string, LeagueStandingRow>(rows.map((r) => [r.clubId, r]));
    const clubs = getClubsInLeague(league.id);
    const fixtures = getRoundFixtures(clubs, season, week);

    for (const fx of fixtures) {
      if (league.id === playerLeagueId && playerMatchScore) {
        const resolvedOppId = resolveClubId(playerMatchScore.opponentId);
        if (fx.home.id === resolvedPlayerId && fx.away.id === resolvedOppId) {
          recordFixtureResult(
            rowMap,
            fx.home.id,
            fx.away.id,
            playerMatchScore.teamScore,
            playerMatchScore.opponentScore
          );
          continue;
        }
        if (fx.away.id === resolvedPlayerId && fx.home.id === resolvedOppId) {
          recordFixtureResult(
            rowMap,
            fx.home.id,
            fx.away.id,
            playerMatchScore.opponentScore,
            playerMatchScore.teamScore
          );
          continue;
        }
      }

      const result = simulateClubMatch(fx.home, fx.away);
      recordFixtureResult(rowMap, fx.home.id, fx.away.id, result.homeGoals, result.awayGoals);
    }

    next[league.id] = sortStandingsRows(rows);
  }

  return next;
}

export function simulateMatchWeek(save: CareerSave): CareerSave {
  const { player, contract, season, week } = save;
  const club = getClubById(contract.clubId);
  const league = getLeagueById(contract.leagueId);
  const { opponent, isHome } = getScheduledMatchForClub(league.id, club.id, season, week);

  if (player.injuryWeeks > 0) {
    const sim = simulateClubMatch(isHome ? club : opponent, isHome ? opponent : club);
    const teamBase = isHome ? sim.homeGoals : sim.awayGoals;
    const oppBase = isHome ? sim.awayGoals : sim.homeGoals;
    const nextStandings = advanceAllLeagueStandings(
      save.standingsByLeague,
      club.id,
      league.id,
      season,
      week,
      {
        opponentId: opponent.id,
        teamScore: teamBase,
        opponentScore: oppBase,
      }
    );
    const nextInjury = Math.max(0, player.injuryWeeks - 1);
    const nextPlayer: PlayerProfile = {
      ...player,
      injuryWeeks: nextInjury,
      fatigue: clamp(player.fatigue - 28, 0, 100),
      morale: clamp(player.morale + 2, 0, 100),
      trainedThisWeek: false,
    };

    const injuryMatch: MatchResult = {
      week,
      season,
      clubId: club.id,
      opponentId: opponent.id,
      opponentName: opponent.name,
      isHome,
      teamScore: teamBase,
      opponentScore: oppBase,
      playerGoals: 0,
      playerAssists: 0,
      rating: 0,
      motm: false,
      events: [
        {
          minute: 1,
          type: 'KICKOFF',
          text: `พักรักษาอาการบาดเจ็บ (เหลือ ${nextInjury} สัปดาห์) ชมเกมข้างสนาม: ${club.name} พบ ${opponent.name}`,
          isPlayerHighlight: false,
        },
        {
          minute: 90,
          type: 'FULLTIME',
          text: `จบเกม ${isHome ? club.name : opponent.name} ${isHome ? teamBase : oppBase} - ${
            isHome ? oppBase : teamBase
          } ${isHome ? opponent.name : club.name}`,
          isPlayerHighlight: false,
        },
      ],
      statGrowth: {},
      ovrBefore: player.ovr,
      ovrAfter: player.ovr,
      fatigueAfter: nextPlayer.fatigue,
      moraleAfter: nextPlayer.morale,
    };

    const pendingInterview = generatePostMatchInterview(save, injuryMatch);

    return evaluateObjectiveProgress(
      advanceCalendar({
        ...save,
        player: nextPlayer,
        standingsByLeague: nextStandings,
        lastMatch: injuryMatch,
        bankBalance: save.bankBalance + contract.wageWeekly,
        pendingInterview,
      }),
      { kind: 'MATCH', match: injuryMatch }
    );
  }

  // Factor in manager relationship & transfer tension for starting opportunity
  const startingChance = calculateStartingChance(
    player.ovr,
    club.prestige,
    contract.role,
    contract.managerRelation ?? 75
  );
  const benchedByFallout =
    (contract.managerRelation ?? 75) < 35 && Math.random() < 0.45;

  if (benchedByFallout) {
    const sim = simulateClubMatch(isHome ? club : opponent, isHome ? opponent : club);
    const teamBase = isHome ? sim.homeGoals : sim.awayGoals;
    const oppBase = isHome ? sim.awayGoals : sim.homeGoals;
    const nextStandings = advanceAllLeagueStandings(
      save.standingsByLeague,
      club.id,
      league.id,
      season,
      week,
      {
        opponentId: opponent.id,
        teamScore: teamBase,
        opponentScore: oppBase,
      }
    );
    const nextPlayer: PlayerProfile = {
      ...player,
      fatigue: clamp(player.fatigue - 10, 0, 100),
      morale: clamp(player.morale - 4, 10, 100),
      trainedThisWeek: false,
    };
    const benchedMatch: MatchResult = {
      week,
      season,
      clubId: club.id,
      opponentId: opponent.id,
      opponentName: opponent.name,
      isHome,
      teamScore: teamBase,
      opponentScore: oppBase,
      playerGoals: 0,
      playerAssists: 0,
      rating: 0,
      motm: false,
      events: [
        {
          minute: 1,
          type: 'KICKOFF',
          text: `ความสัมพันธ์กับผู้จัดการทีมตึงเครียด (${contract.managerRelation}/100) คุณถูกดรอปเป็นตัวสำรองไม่ได้ลงสนาม`,
          isPlayerHighlight: true,
        },
        {
          minute: 90,
          type: 'FULLTIME',
          text: `จบเกม ${club.name} ${teamBase} - ${oppBase} ${opponent.name} (โอกาสลงตัวจริงปัจจุบัน ${startingChance}%)`,
          isPlayerHighlight: false,
        },
      ],
      statGrowth: {},
      ovrBefore: player.ovr,
      ovrAfter: player.ovr,
      fatigueAfter: nextPlayer.fatigue,
      moraleAfter: nextPlayer.morale,
    };

    const pendingInterview = generatePostMatchInterview(save, benchedMatch);

    return evaluateObjectiveProgress(
      advanceCalendar({
        ...save,
        player: nextPlayer,
        contract: {
          ...contract,
          managerRelation: clamp((contract.managerRelation ?? 75) + 2, 0, 100),
        },
        standingsByLeague: nextStandings,
        lastMatch: benchedMatch,
        bankBalance: save.bankBalance + contract.wageWeekly,
        pendingInterview,
      }),
      { kind: 'MATCH', match: benchedMatch }
    );
  }

  const fatiguePenalty = player.fatigue > 75 ? -0.14 : player.fatigue > 55 ? -0.05 : 0.04;
  const moraleBonus = (player.morale - 65) * 0.003;
  const roleMinutesFactor =
    (contract.role === 'Key Player' ? 1 : contract.role === 'Rotation' ? 0.8 : 0.65) *
    (startingChance >= 70 ? 1 : startingChance >= 45 ? 0.85 : 0.72);
  const ovrEdge = (player.ovr - league.difficulty * 0.85) * 0.014;
  const perfScore = clamp(
    66 +
      (player.ovr - opponent.prestige) * 0.55 +
      (fatiguePenalty + moraleBonus + ovrEdge) * 35 +
      (Math.random() * 22 - 11),
    42,
    98
  );

  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(player.primaryPos);
  const isMid = ['CM', 'CDM'].includes(player.primaryPos);
  const isGk = player.primaryPos === 'GK';

  let playerGoals = 0;
  let playerAssists = 0;

  if (isAtk) {
    if (perfScore >= 72 && Math.random() < 0.62 * roleMinutesFactor) playerGoals += 1;
    if (perfScore >= 86 && Math.random() < 0.45) playerGoals += 1;
    if (perfScore >= 94 && Math.random() < 0.25) playerGoals += 1;
    if (perfScore >= 68 && Math.random() < 0.36 * roleMinutesFactor) playerAssists += 1;
  } else if (isMid) {
    if (perfScore >= 78 && Math.random() < 0.32 * roleMinutesFactor) playerGoals += 1;
    if (perfScore >= 70 && Math.random() < 0.48 * roleMinutesFactor) playerAssists += 1;
    if (perfScore >= 88 && Math.random() < 0.3) playerAssists += 1;
  } else if (!isGk) {
    if (perfScore >= 84 && Math.random() < 0.16) playerGoals += 1;
    if (perfScore >= 75 && Math.random() < 0.24) playerAssists += 1;
  }

  const baseMatch = simulateClubMatch(isHome ? club : opponent, isHome ? opponent : club);
  const baseTeamGoals = isHome ? baseMatch.homeGoals : baseMatch.awayGoals;
  const baseOppGoals = isHome ? baseMatch.awayGoals : baseMatch.homeGoals;
  const teamBoost = playerAssists > 0 && perfScore >= 76 ? 1 : 0;
  const teamScore = Math.max(playerGoals, baseTeamGoals + (playerGoals > 0 ? Math.min(1, playerGoals) : teamBoost));
  const gkSaveReduction = isGk && perfScore >= 78 && baseOppGoals > 0 ? 1 : 0;
  const opponentScore = Math.max(0, baseOppGoals - gkSaveReduction);

  const rawRating =
    6.1 +
    (perfScore - 60) * 0.035 +
    playerGoals * 0.85 +
    playerAssists * 0.55 +
    (teamScore > opponentScore ? 0.35 : teamScore < opponentScore ? -0.25 : 0) +
    (isGk && opponentScore === 0 ? 0.9 : 0);
  const rating = Number(Math.max(5.0, Math.min(10.0, rawRating)).toFixed(1));
  const motm = rating >= 8.4 || (playerGoals >= 2 && teamScore >= opponentScore);

  const events: MatchEvent[] = [
    {
      minute: 1,
      type: 'KICKOFF',
      text: `เริ่มเกม! ${isHome ? club.name : opponent.name} เปิดบ้านรับการมาเยือนของ ${
        isHome ? opponent.name : club.name
      }`,
      isPlayerHighlight: false,
    },
  ];

  const usedMinutes = new Set<number>([1, 90]);
  const pickMin = (minA: number, minB: number) => {
    let m = minA + Math.floor(Math.random() * (minB - minA));
    while (usedMinutes.has(m)) m = ((m + 3) % 88) + 2;
    usedMinutes.add(m);
    return m;
  };

  for (let g = 0; g < playerGoals; g++) {
    events.push({
      minute: pickMin(10, 86),
      type: 'GOAL',
      text: `GOOOAL! ${player.name} ซัดประตูสุดคมให้ ${club.name} เฮลั่นสนาม!`,
      isPlayerHighlight: true,
    });
  }

  for (let a = 0; a < playerAssists; a++) {
    events.push({
      minute: pickMin(12, 84),
      type: 'ASSIST',
      text: `แอสซิสต์สุดสวย! ${player.name} จ่ายทะลุช่องให้เพื่อนร่วมทีมยิงเข้าไปไม่เหลือ`,
      isPlayerHighlight: true,
    });
  }

  if (isGk) {
    events.push({
      minute: pickMin(18, 78),
      type: 'SAVE',
      text: `ซูเปอร์เซฟ! ${player.name} พุ่งปัดลูกยิงจ่อๆ ช่วยเซฟให้ ${club.name} รอดพ้นการเสียประตู`,
      isPlayerHighlight: true,
    });
  } else if (['CB', 'LB', 'RB', 'CDM'].includes(player.primaryPos)) {
    events.push({
      minute: pickMin(22, 80),
      type: 'TACKLE',
      text: `จังหวะสำคัญ! ${player.name} อ่านเกมขาด เข้าสกัดบอลแม่นยำหยุดเกมรุกคู่แข่ง`,
      isPlayerHighlight: true,
    });
  } else {
    events.push({
      minute: pickMin(20, 75),
      type: 'KEY_PASS',
      text: `${player.name} สร้างโอกาสทอง จ่ายคิลเลอร์พาสทะลุแนวรับ ${opponent.name}`,
      isPlayerHighlight: true,
    });
  }

  if (rating < 6.4 && Math.random() < 0.35) {
    events.push({
      minute: pickMin(35, 82),
      type: 'YELLOW',
      text: `ผู้ตัดสินควักใบเหลืองเตือน ${player.name} จากจังหวะเข้าปะทะหนัก`,
      isPlayerHighlight: true,
    });
  }

  if (opponentScore > 0) {
    events.push({
      minute: pickMin(15, 85),
      type: 'CHANCE',
      text: `${opponent.name} โต้กลับเร็วและเจาะแนวรับทำประตูได้สำเร็จ`,
      isPlayerHighlight: false,
    });
  }

  events.push({
    minute: 90,
    type: 'FULLTIME',
    text: `หมดเวลาการแข่งขัน! ${club.name} ${teamScore} - ${opponentScore} ${opponent.name} (เรตติ้งของคุณ: ${rating})`,
    isPlayerHighlight: false,
  });

  const sortedEvents = [...events].sort((a, b) => a.minute - b.minute);

  return finalizePlayedMatch(save, {
    club,
    opponent,
    league,
    isHome,
    teamScore,
    opponentScore,
    playerGoals,
    playerAssists,
    rating,
    events: sortedEvents,
  });
}

function finalizePlayedMatch(
  save: CareerSave,
  params: {
    club: Club;
    opponent: Club;
    league: League;
    isHome: boolean;
    teamScore: number;
    opponentScore: number;
    playerGoals: number;
    playerAssists: number;
    rating: number;
    events: MatchEvent[];
  }
): CareerSave {
  const { player, contract, season, week } = save;
  const {
    club,
    opponent,
    league,
    isHome,
    teamScore,
    opponentScore,
    playerGoals,
    playerAssists,
    rating: rawRating,
    events,
  } = params;

  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(player.primaryPos);
  const isMid = ['CM', 'CDM'].includes(player.primaryPos);
  const rating = Number(Math.max(5.0, Math.min(10.0, rawRating)).toFixed(1));
  const motm = rating >= 8.4 || (playerGoals >= 2 && teamScore >= opponentScore);

  const statGrowth: Partial<PlayerStats> = {};
  const nextStats: PlayerStats = { ...player.stats };
  if (rating >= 7.3 || player.age <= 22) {
    const focusKeys: (keyof PlayerStats)[] = isAtk
      ? ['shooting', 'dribbling', 'pace']
      : isMid
      ? ['passing', 'dribbling', 'physical']
      : ['defending', 'physical', 'passing'];
    const picked = focusKeys[Math.floor(Math.random() * focusKeys.length)];
    if (nextStats[picked] < player.potential && (rating >= 7.6 || Math.random() < 0.55)) {
      nextStats[picked] = clamp(nextStats[picked] + 1, 30, 99);
      statGrowth[picked] = 1;
    }
  }

  const spotlight = detectMatchSpotlight(save, club, opponent);
  const currentSquad = ensureSquadBonds(
    player,
    save.clubSquad && save.clubSquad.length >= 15
      ? save.clubSquad
      : generateClubSquad(
          club.id,
          player,
          calculateStartingChance(player.ovr, club.prestige, contract.role, contract.managerRelation ?? 75)
        )
  );
  const chemistry = getTeamChemistrySummary(player, currentSquad);

  const activeTactic: TacticalStyle = save.teamTactic ?? 'possession';
  const tacticFatigueDelta = TACTICS_META[activeTactic].fatigueDelta;
  const nextOvr = calculateOvr(nextStats, player.primaryPos);
  const moraleShift = teamScore > opponentScore ? 4 : teamScore === opponentScore ? 1 : -3;
  const nextFatigue = clamp(
    player.fatigue + (contract.role === 'Key Player' ? 14 : 10) - 4 + tacticFatigueDelta,
    0,
    100
  );

  let spotlightMet = false;
  let spotlightBonusEarned = 0;
  let spotlightMoraleDelta = 0;
  let spotlightRepDelta = 0;
  if (spotlight) {
    spotlightMet =
      teamScore > opponentScore || (teamScore === opponentScore && rating >= 7.2) || motm;
    if (spotlightMet) {
      spotlightBonusEarned = spotlight.moneyBonus;
      spotlightMoraleDelta = spotlight.moraleBonus;
      spotlightRepDelta = spotlight.reputationBonus;
    } else if (spotlight.kind === 'derby' && teamScore < opponentScore && rating < 6.5) {
      spotlightMoraleDelta = -4;
      spotlightRepDelta = -2;
    }
  }

  const nextMorale = clamp(
    player.morale + moraleShift + (motm ? 4 : 0) + chemistry.moraleMatchBonus + spotlightMoraleDelta,
    15,
    100
  );
  const nextReputation = clamp((player.reputation ?? 40) + spotlightRepDelta, 0, 100);

  const relationShift = rating >= 7.6 ? 3 : rating >= 6.8 ? 1 : -2;
  const nextManagerRelation = clamp((contract.managerRelation ?? 75) + relationShift, 0, 100);
  const nextBoardRelation = clamp(
    (contract.boardRelation ?? 75) +
      (teamScore > opponentScore ? 2 : teamScore < opponentScore ? -1 : 0) +
      (spotlightMet ? 2 : 0),
    0,
    100
  );

  const bonusEarned =
    (contract.appearanceBonus ?? 0) + playerGoals * (contract.goalBonus ?? 0) + spotlightBonusEarned;

  let postMatchInjuryWeeks = player.injuryWeeks;
  let postMatchPendingInjury: PendingInjuryEvent | null = save.pendingInjuryEvent ?? null;
  if (postMatchInjuryWeeks === 0 && nextFatigue >= 82 && Math.random() < 0.14) {
    postMatchInjuryWeeks = Math.random() < 0.35 ? 2 : 1;
  }

  const updatedPlayer: PlayerProfile = {
    ...player,
    stats: nextStats,
    ovr: nextOvr,
    fatigue: nextFatigue,
    morale: nextMorale,
    reputation: nextReputation,
    injuryWeeks: postMatchInjuryWeeks,
    careerApps: player.careerApps + 1,
    careerGoals: player.careerGoals + playerGoals,
    careerAssists: player.careerAssists + playerAssists,
    seasonApps: player.seasonApps + 1,
    seasonGoals: player.seasonGoals + playerGoals,
    seasonAssists: player.seasonAssists + playerAssists,
    seasonRatings: [...player.seasonRatings, rating],
    trainedThisWeek: false,
  };

  if (postMatchInjuryWeeks > 0 && player.injuryWeeks === 0) {
    postMatchPendingInjury = createPendingInjuryEvent(
      { ...save, player: updatedPlayer },
      'match',
      postMatchInjuryWeeks
    );
  }

  const nextStandings = advanceAllLeagueStandings(
    save.standingsByLeague,
    club.id,
    league.id,
    season,
    week,
    {
      opponentId: opponent.id,
      teamScore,
      opponentScore,
    }
  );

  const matchResult: MatchResult = {
    week,
    season,
    clubId: club.id,
    opponentId: opponent.id,
    opponentName: opponent.name,
    isHome,
    teamScore,
    opponentScore,
    playerGoals,
    playerAssists,
    rating,
    motm,
    events,
    statGrowth,
    ovrBefore: player.ovr,
    ovrAfter: nextOvr,
    fatigueAfter: nextFatigue,
    moraleAfter: nextMorale,
    bonusEarned,
    spotlightTitle: spotlight?.title,
    spotlightMetExpectation: spotlight ? spotlightMet : undefined,
    spotlightBonusEarned: spotlightBonusEarned > 0 ? spotlightBonusEarned : undefined,
  };

  const logEntries: CareerLogEntry[] = [
    {
      id: `m_${season}_${week}_${Date.now()}`,
      season,
      week,
      type: 'MATCH',
      text: `${spotlight ? `[${spotlight.title}] ` : ''}นัดที่ ${week}: ${club.name} ${teamScore}-${opponentScore} ${opponent.name} | ยิง ${playerGoals} จ่าย ${playerAssists} (เรตติ้ง ${rating})`,
    },
  ];
  if (spotlightMet && spotlight) {
    logEntries.unshift({
      id: `spot_${season}_${week}_${Date.now()}`,
      season,
      week,
      type: 'MATCH',
      text: `ทำภารกิจเกมใหญ่สำเร็จ (${spotlight.title}): โบนัส +€${spotlightBonusEarned.toLocaleString()}, ขวัญ +${spotlight.moraleBonus}, ชื่อเสียง +${spotlight.reputationBonus}`,
    });
  }

  const { starterTeammateIds } = solveStartingXI(
    updatedPlayer,
    currentSquad,
    save.teamFormation ?? '4-3-3',
    contract.role,
    nextManagerRelation,
    club.prestige
  );
  const updatedSquad = updateSquadFormAfterMatch(
    currentSquad,
    teamScore,
    opponentScore,
    starterTeammateIds,
    spotlightMet ? 1 : 0
  );

  const pendingInterview = generatePostMatchInterview(save, matchResult);

  return evaluateObjectiveProgress(
    advanceCalendar({
      ...save,
      player: updatedPlayer,
      contract: {
        ...contract,
        managerRelation: nextManagerRelation,
        boardRelation: nextBoardRelation,
      },
      standingsByLeague: nextStandings,
      lastMatch: matchResult,
      careerLogs: [...logEntries, ...save.careerLogs].slice(0, 60),
      bankBalance: save.bankBalance + contract.wageWeekly + bonusEarned,
      clubSquad: updatedSquad,
      pendingInterview,
      pendingInjuryEvent: postMatchPendingInjury,
    }),
    { kind: 'MATCH', match: matchResult }
  );
}

function buildDecisionPrompt(
  category: MatchDecisionCategory,
  minute: number,
  idx: number,
  opponentName: string
): MatchDecisionPrompt {
  const id = `dec_${minute}_${idx}`;
  switch (category) {
    case 'PENALTY':
      return {
        id,
        minute,
        category,
        title: 'จุดโทษชี้ขาด!',
        situation: `ผู้ตัดสินเป่าให้ทีมได้จุดโทษสำคัญหน้าประตู ${opponentName} คุณก้าวขึ้นมารับหน้าที่สังหาร`,
        ballZone: 'attack_box',
        options: [
          {
            id: `${id}_center`,
            label: 'ยิงเน้นเข้ากลางประตูอย่างมั่นใจ',
            hint: 'ใช้ Shooting · Physical · เสี่ยงปานกลาง',
            primaryStat: 'shooting',
            secondaryStat: 'physical',
            riskLevel: 'safe',
            actionKind: 'shoot',
          },
          {
            id: `${id}_corner`,
            label: 'ปั่นเสียบมุมบนสามเหลี่ยมสุดคม',
            hint: 'ใช้ Shooting · Dribbling · เสี่ยงสูง',
            primaryStat: 'shooting',
            secondaryStat: 'dribbling',
            riskLevel: 'risky',
            actionKind: 'shoot',
          },
        ],
      };
    case 'DRIBBLE_1V1':
      return {
        id,
        minute,
        category,
        title: 'ดวล 1 ต่อ 1 หน้ากรอบเขตโทษ',
        situation: `คุณรับบอลริมกรอบเขตโทษ ดวลตัวต่อตัวกับกองหลัง ${opponentName} ขณะที่เพื่อนร่วมทีมกำลังวิ่งสอดเข้าเสาไกล`,
        ballZone: 'attack_wing',
        options: [
          {
            id: `${id}_cut_shoot`,
            label: 'ล็อกตัดเข้าในแล้วสับไกยิงเอง',
            hint: 'ใช้ Dribbling · Shooting · เสี่ยงสูง',
            primaryStat: 'dribbling',
            secondaryStat: 'shooting',
            riskLevel: 'risky',
            actionKind: 'shoot',
          },
          {
            id: `${id}_layoff`,
            label: 'หลอกดึงตัวประกบแล้วจ่ายให้เพื่อนโล่งๆ',
            hint: 'ใช้ Passing · Dribbling · สมดุล',
            primaryStat: 'passing',
            secondaryStat: 'dribbling',
            riskLevel: 'balanced',
            actionKind: 'pass',
          },
        ],
      };
    case 'DEFEND_DUEL':
      return {
        id,
        minute,
        category,
        title: 'จังหวะสกัดเกมรุกคู่แข่ง',
        situation: `แนวรุก ${opponentName} กำลังพาบอลสวนกลับเร็วหลุดเข้ามาในแดนอันตราย คุณเป็นปราการด่านสำคัญที่ต้องตัดสินใจ`,
        ballZone: 'defend_box',
        options: [
          {
            id: `${id}_slide`,
            label: 'พุ่งเข้าเสียบสกัดตัดบอลแบบเด็ดขาด',
            hint: 'ใช้ Defending · Physical · เสี่ยงสูง',
            primaryStat: 'defending',
            secondaryStat: 'physical',
            riskLevel: 'risky',
            actionKind: 'tackle',
          },
          {
            id: `${id}_jockey`,
            label: 'คุมเชิงบีบพื้นที่และรอจังหวะดักทางบอล',
            hint: 'ใช้ Defending · Pace · ปลอดภัย',
            primaryStat: 'defending',
            secondaryStat: 'pace',
            riskLevel: 'safe',
            actionKind: 'intercept',
          },
        ],
      };
    case 'FREE_KICK':
      return {
        id,
        minute,
        category,
        title: 'ฟรีคิกระยะหวังผล',
        situation: `ทีมได้ลูกฟรีคิกระยะ 23 หลาเยื้องหน้ากรอบเขตโทษ ${opponentName} เพื่อนร่วมทีมรอจังหวะในเขตโทษ`,
        ballZone: 'attack_box',
        options: [
          {
            id: `${id}_fk_shoot`,
            label: 'ปั่นโค้งข้ามกำแพงเล็งเสาแรก',
            hint: 'ใช้ Shooting · Passing · เสี่ยงสูง',
            primaryStat: 'shooting',
            secondaryStat: 'passing',
            riskLevel: 'risky',
            actionKind: 'shoot',
          },
          {
            id: `${id}_fk_cross`,
            label: 'เปิดบอลโค้งเข้าหัวเพื่อนในกรอบ 6 หลา',
            hint: 'ใช้ Passing · Physical · สมดุล',
            primaryStat: 'passing',
            secondaryStat: 'physical',
            riskLevel: 'balanced',
            actionKind: 'pass',
          },
        ],
      };
    case 'GK_SAVE':
      return {
        id,
        minute,
        category,
        title: 'ดวลจังหวะยิงจ่อหน้าประตู!',
        situation: `กองหน้า ${opponentName} หลุดเข้ามายิงในระยะ 10 หลา คุณต้องอ่านทางบอลและตอบสนองในเสี้ยววินาที`,
        ballZone: 'defend_box',
        options: [
          {
            id: `${id}_dive`,
            label: 'พุ่งปัดเต็มเหยียดป้องกันมุมไกล',
            hint: 'ใช้ Defending · Pace · สมดุล',
            primaryStat: 'defending',
            secondaryStat: 'pace',
            riskLevel: 'balanced',
            actionKind: 'save',
          },
          {
            id: `${id}_rush`,
            label: 'วิ่งออกมาปิดมุมเร็วเข้าบล็อกจังหวะยิง',
            hint: 'ใช้ Physical · Defending · เสี่ยงสูง',
            primaryStat: 'physical',
            secondaryStat: 'defending',
            riskLevel: 'risky',
            actionKind: 'save',
          },
        ],
      };
    case 'FINAL_PASS':
    default:
      return {
        id,
        minute,
        category: 'FINAL_PASS',
        title: 'จังหวะโต้กลับเร็วพื้นที่สุดท้าย',
        situation: `คุณได้บอลกลางสนามในจังหวะสวนกลับ 3 ต่อ 2 แนวรับ ${opponentName} กำลังถอยร่น`,
        ballZone: 'midfield',
        options: [
          {
            id: `${id}_through`,
            label: 'แทงคิลเลอร์พาสทะลุช่องทันที',
            hint: 'ใช้ Passing · Pace · สมดุล',
            primaryStat: 'passing',
            secondaryStat: 'pace',
            riskLevel: 'balanced',
            actionKind: 'pass',
          },
          {
            id: `${id}_sprint`,
            label: 'สปีดกระชากหนีแนวรับไปดวลเดี่ยวเอง',
            hint: 'ใช้ Pace · Dribbling · เสี่ยงสูง',
            primaryStat: 'pace',
            secondaryStat: 'dribbling',
            riskLevel: 'risky',
            actionKind: 'dribble',
          },
        ],
      };
  }
}

export function createLiveMatchPlan(save: CareerSave): LiveMatchPlan {
  const { player, contract, season, week } = save;
  const club = getClubById(contract.clubId);
  const league = getLeagueById(contract.leagueId);
  const { opponent, isHome } = getScheduledMatchForClub(league.id, club.id, season, week);
  const startingChance = calculateStartingChance(
    player.ovr,
    club.prestige,
    contract.role,
    contract.managerRelation ?? 75
  );

  // Pick 4 or 5 distinct minutes across match phases
  const count = Math.random() < 0.65 ? 5 : 4;
  const phaseWindows: [number, number][] =
    count === 5
      ? [
          [11, 19],
          [28, 39],
          [49, 59],
          [64, 75],
          [80, 88],
        ]
      : [
          [13, 22],
          [34, 43],
          [54, 65],
          [75, 87],
        ];

  const usedMinutes = new Set<number>([1, 90]);
  const decisionMinutes = phaseWindows.map(([a, b]) => {
    const m = a + Math.floor(Math.random() * (b - a + 1));
    usedMinutes.add(m);
    return m;
  });

  const teamFormation: FormationType = save.teamFormation ?? '4-3-3';
  const teamTactic: TacticalStyle = save.teamTactic ?? 'possession';
  const oppTactics = getOpponentClubTactics(opponent);
  const roleFit = resolvePlayerSlotInFormation(teamFormation, player.primaryPos, player.secondaryPos);

  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(player.primaryPos);
  const isMid = ['CM', 'CDM'].includes(player.primaryPos);
  const isGk = player.primaryPos === 'GK';

  const basePool: MatchDecisionCategory[] = isGk
    ? ['GK_SAVE', 'GK_SAVE', 'DEFEND_DUEL', 'FINAL_PASS', 'FREE_KICK']
    : isAtk
    ? ['DRIBBLE_1V1', 'PENALTY', 'FINAL_PASS', 'FREE_KICK', 'DEFEND_DUEL']
    : isMid
    ? ['FINAL_PASS', 'DRIBBLE_1V1', 'DEFEND_DUEL', 'FREE_KICK', 'PENALTY']
    : ['DEFEND_DUEL', 'FINAL_PASS', 'FREE_KICK', 'DEFEND_DUEL', 'PENALTY'];

  // Bias pool slightly by active TacticalStyle
  const tacticExtras: MatchDecisionCategory[] =
    teamTactic === 'high_press'
      ? isGk
        ? ['GK_SAVE', 'FINAL_PASS']
        : ['DRIBBLE_1V1', 'PENALTY']
      : teamTactic === 'possession'
      ? ['FINAL_PASS', 'FREE_KICK']
      : isGk
      ? ['GK_SAVE', 'DEFEND_DUEL']
      : ['DEFEND_DUEL', 'FINAL_PASS'];

  const pool = [...basePool, ...tacticExtras];

  // Shuffle slightly while keeping no consecutive duplicate category
  const shuffledPool = [...pool].sort(() => Math.random() - 0.5);
  const decisions: MatchDecisionPrompt[] = decisionMinutes.map((minute, idx) => {
    let category = shuffledPool[idx % shuffledPool.length];
    if (idx > 0 && category === shuffledPool[(idx - 1) % shuffledPool.length]) {
      category = idx % 2 === 0 ? 'FINAL_PASS' : isGk ? 'GK_SAVE' : 'DEFEND_DUEL';
    }
    return buildDecisionPrompt(category, minute, idx, opponent.name);
  });

  // Ambient team play events so scoreboard & flow feel organic alongside user moments
  const sim = simulateClubMatch(isHome ? club : opponent, isHome ? opponent : club);
  const rawTeamGoals = isHome ? sim.homeGoals : sim.awayGoals;
  const rawOppGoals = isHome ? sim.awayGoals : sim.homeGoals;
  const ambientTeamCount = Math.min(2, Math.max(0, rawTeamGoals - (isAtk ? 1 : 0)));
  const ambientOppCount = Math.min(2, rawOppGoals);

  const pickAmbientMinute = (minA: number, minB: number) => {
    let m = minA + Math.floor(Math.random() * (minB - minA + 1));
    let guard = 0;
    while (usedMinutes.has(m) && guard < 30) {
      m = ((m + 2) % 86) + 3;
      guard++;
    }
    usedMinutes.add(m);
    return m;
  };

  const ambientEvents: AmbientMatchEvent[] = [];
  for (let i = 0; i < ambientTeamCount; i++) {
    const m = pickAmbientMinute(7, 84);
    ambientEvents.push({
      minute: m,
      side: 'user_team',
      teamGoalDelta: 1,
      opponentGoalDelta: 0,
      event: {
        minute: m,
        type: 'GOAL',
        text: `เพื่อนร่วมทีม ${club.name} ต่อบอลตามแผน ${teamFormation} จบสกอร์เป็นประตู!`,
        isPlayerHighlight: false,
      },
    });
  }
  for (let i = 0; i < ambientOppCount; i++) {
    const m = pickAmbientMinute(9, 85);
    ambientEvents.push({
      minute: m,
      side: 'opponent',
      teamGoalDelta: 0,
      opponentGoalDelta: 1,
      event: {
        minute: m,
        type: 'CHANCE',
        text: `${opponent.name} (${oppTactics.formation}) เจาะแนวรับยิงประตูได้สำเร็จ`,
        isPlayerHighlight: false,
      },
    });
  }
  ambientEvents.sort((a, b) => a.minute - b.minute);

  const spotlight = detectMatchSpotlight(save, club, opponent);
  const chemistry = getTeamChemistrySummary(player, save.clubSquad ?? []);

  return {
    week,
    season,
    club,
    opponent,
    league,
    isHome,
    startingChance,
    teamFormation,
    teamTactic,
    opponentFormation: oppTactics.formation,
    opponentTactic: oppTactics.tactic,
    playerRoleLabel: roleFit.slot.roleTitleTh,
    decisions,
    ambientEvents,
    initialRating: 6.4,
    spotlight,
    chemistryBonusPct: Math.round(chemistry.decisionSuccessBonus * 100),
  };
}

export function prepareLiveMatch(
  save: CareerSave
): { mode: 'direct'; nextSave: CareerSave } | { mode: 'interactive'; plan: LiveMatchPlan } {
  if (save.player.injuryWeeks > 0) {
    return { mode: 'direct', nextSave: simulateMatchWeek(save) };
  }
  const managerRel = save.contract.managerRelation ?? 75;
  if (managerRel < 35 && Math.random() < 0.45) {
    // Let standard simulateMatchWeek handle the benched-by-fallout outcome
    const club = getClubById(save.contract.clubId);
    const league = getLeagueById(save.contract.leagueId);
    const { opponent, isHome } = getScheduledMatchForClub(league.id, club.id, save.season, save.week);
    const sim = simulateClubMatch(isHome ? club : opponent, isHome ? opponent : club);
    const teamBase = isHome ? sim.homeGoals : sim.awayGoals;
    const oppBase = isHome ? sim.awayGoals : sim.homeGoals;
    const startingChance = calculateStartingChance(
      save.player.ovr,
      club.prestige,
      save.contract.role,
      managerRel
    );
    const nextStandings = advanceAllLeagueStandings(
      save.standingsByLeague,
      club.id,
      league.id,
      save.season,
      save.week,
      {
        opponentId: opponent.id,
        teamScore: teamBase,
        opponentScore: oppBase,
      }
    );
    const nextPlayer: PlayerProfile = {
      ...save.player,
      fatigue: clamp(save.player.fatigue - 10, 0, 100),
      morale: clamp(save.player.morale - 4, 10, 100),
      trainedThisWeek: false,
    };
    const benchedMatch: MatchResult = {
      week: save.week,
      season: save.season,
      clubId: club.id,
      opponentId: opponent.id,
      opponentName: opponent.name,
      isHome,
      teamScore: teamBase,
      opponentScore: oppBase,
      playerGoals: 0,
      playerAssists: 0,
      rating: 0,
      motm: false,
      events: [
        {
          minute: 1,
          type: 'KICKOFF',
          text: `ความสัมพันธ์กับผู้จัดการทีมตึงเครียด (${managerRel}/100) คุณถูกดรอปเป็นตัวสำรองไม่ได้ลงสนาม`,
          isPlayerHighlight: true,
        },
        {
          minute: 90,
          type: 'FULLTIME',
          text: `จบเกม ${club.name} ${teamBase} - ${oppBase} ${opponent.name} (โอกาสลงตัวจริงปัจจุบัน ${startingChance}%)`,
          isPlayerHighlight: false,
        },
      ],
      statGrowth: {},
      ovrBefore: save.player.ovr,
      ovrAfter: save.player.ovr,
      fatigueAfter: nextPlayer.fatigue,
      moraleAfter: nextPlayer.morale,
    };

    const pendingInterview = generatePostMatchInterview(save, benchedMatch);

    return {
      mode: 'direct',
      nextSave: evaluateObjectiveProgress(
        advanceCalendar({
          ...save,
          player: nextPlayer,
          contract: {
            ...save.contract,
            managerRelation: clamp(managerRel + 2, 0, 100),
          },
          standingsByLeague: nextStandings,
          lastMatch: benchedMatch,
          bankBalance: save.bankBalance + save.contract.wageWeekly,
          pendingInterview,
        }),
        { kind: 'MATCH', match: benchedMatch }
      ),
    };
  }

  return { mode: 'interactive', plan: createLiveMatchPlan(save) };
}

export const PITCH_GOALS = {
  userDefends: { x: 0.026, y: 0.5 }, // Left goal: opponent attacks left (-x)
  oppDefends: { x: 0.974, y: 0.5 },  // Right goal: user team attacks right (+x)
} as const;

export const MAX_REALISTIC_SHOT_DISTANCE = 0.38;

export function getAttackDirection(side: 'user' | 'opp'): 1 | -1 {
  return side === 'user' ? 1 : -1;
}

export function getTargetGoalCoords(attackingSide: 'user' | 'opp'): { x: number; y: number } {
  return attackingSide === 'user' ? PITCH_GOALS.oppDefends : PITCH_GOALS.userDefends;
}

export function getDecisionBallPosition(
  category: MatchDecisionPrompt['category'],
  ballZone?: MatchDecisionPrompt['ballZone']
): { x: number; y: number } {
  switch (category) {
    case 'PENALTY':
      return { x: 0.885, y: 0.5 };
    case 'FREE_KICK':
      return { x: 0.76, y: 0.34 };
    case 'DRIBBLE_1V1':
      return { x: 0.8, y: 0.25 };
    case 'DEFEND_DUEL':
      return { x: 0.232, y: 0.435 };
    case 'GK_SAVE':
      return { x: 0.14, y: 0.455 };
    case 'FINAL_PASS':
    default:
      if (ballZone === 'attack_box') return { x: 0.82, y: 0.48 };
      if (ballZone === 'attack_wing') return { x: 0.78, y: 0.26 };
      if (ballZone === 'defend_box') return { x: 0.22, y: 0.48 };
      return { x: 0.585, y: 0.48 };
  }
}

export function isShotCoordinateRealistic(
  attackingSide: 'user' | 'opp',
  fromX: number,
  fromY: number
): boolean {
  const targetGoal = getTargetGoalCoords(attackingSide);
  const dir = getAttackDirection(attackingSide);
  const forwardToGoal = (targetGoal.x - fromX) * dir;
  if (forwardToGoal <= 0.01) return false;
  const inAttackZone = attackingSide === 'user' ? fromX >= 0.62 : fromX <= 0.38;
  if (!inAttackZone) return false;
  const dist = Math.hypot(targetGoal.x - fromX, targetGoal.y - fromY);
  return dist <= MAX_REALISTIC_SHOT_DISTANCE;
}

export function resolveMatchDecision(
  save: CareerSave,
  plan: LiveMatchPlan,
  prompt: MatchDecisionPrompt,
  chosenOptionId: string
): MatchDecisionOutcome {
  const { player } = save;
  const option = prompt.options.find((o) => o.id === chosenOptionId) || prompt.options[0];
  const statScore = player.stats[option.primaryStat] * 0.65 + player.stats[option.secondaryStat] * 0.35;
  const fatigueMod = player.fatigue > 75 ? -0.09 : player.fatigue > 55 ? -0.04 : 0.03;
  const moraleMod = (player.morale - 65) * 0.0022;
  const ovrEdge = (player.ovr - plan.opponent.prestige) * 0.0065;
  const riskOffset = option.riskLevel === 'safe' ? 0.1 : option.riskLevel === 'risky' ? -0.07 : 0.01;

  // Tactical style synergy
  let tacticBonus = 0;
  if (plan.teamTactic === 'high_press') {
    if (option.actionKind === 'shoot' || option.actionKind === 'dribble') tacticBonus = 0.04;
    else if (prompt.category === 'DEFEND_DUEL') tacticBonus = -0.03;
  } else if (plan.teamTactic === 'possession') {
    if (option.actionKind === 'pass') tacticBonus = 0.05;
  } else if (plan.teamTactic === 'counter') {
    if (prompt.category === 'DEFEND_DUEL' || prompt.category === 'GK_SAVE' || option.actionKind === 'dribble') {
      tacticBonus = 0.05;
    }
  }

  const chemistryBonus = (plan.chemistryBonusPct ?? 0) / 100;
  const successProb = Math.max(
    0.24,
    Math.min(
      0.9,
      0.52 +
        (statScore - 65) * 0.007 +
        fatigueMod +
        moraleMod +
        ovrEdge +
        riskOffset +
        tacticBonus +
        chemistryBonus
    )
  );
  const success = Math.random() < successProb;

  const makeOutcome = (
    outcomeType: MatchDecisionOutcome['outcomeType'],
    teamGoalDelta: number,
    opponentGoalDelta: number,
    playerGoalDelta: number,
    playerAssistDelta: number,
    ratingDelta: number,
    headline: string,
    detail: string
  ): MatchDecisionOutcome => ({
    promptId: prompt.id,
    minute: prompt.minute,
    chosenOptionId: option.id,
    success,
    outcomeType,
    teamGoalDelta,
    opponentGoalDelta,
    playerGoalDelta,
    playerAssistDelta,
    ratingDelta,
    headline,
    detail,
    event: {
      minute: prompt.minute,
      type: outcomeType,
      text: detail,
      isPlayerHighlight: true,
    },
  });

  if (prompt.category === 'PENALTY') {
    if (success) {
      return makeOutcome(
        'GOAL',
        1,
        0,
        1,
        0,
        option.riskLevel === 'risky' ? 0.9 : 0.8,
        'GOOOAL! ยิงจุดโทษไม่พลาด!',
        `${player.name} ซัดจุดโทษตุงตาข่ายอย่างเยือกเย็น! (${plan.club.name} ได้ประตู)`
      );
    }
    return makeOutcome(
      'CHANCE',
      0,
      0,
      0,
      0,
      -0.35,
      'พลาดจุดโทษอย่างน่าเสียดาย',
      `ผู้รักษาประตู ${plan.opponent.name} เดาทางถูกพุ่งปัดลูกยิงจุดโทษของ ${player.name} ออกหลังไป!`
    );
  }

  if (prompt.category === 'DRIBBLE_1V1') {
    if (option.actionKind === 'shoot') {
      if (success) {
        return makeOutcome(
          'GOAL',
          1,
          0,
          1,
          0,
          0.95,
          'GOOOAL! ลากตัดเข้าในซัดสุดสวย!',
          `${player.name} แตะหลบแนวรับแล้วปั่นโค้งเสียบเสาไกลอย่างสวยงาม!`
        );
      }
      const ballPos = getDecisionBallPosition(prompt.category, prompt.ballZone);
      const oppCanShootDirectly = isShotCoordinateRealistic('opp', ballPos.x, ballPos.y);
      const counterGoal = oppCanShootDirectly && Math.random() < 0.25 ? 1 : 0;
      return makeOutcome(
        'CHANCE',
        0,
        counterGoal,
        0,
        0,
        counterGoal > 0 ? -0.45 : -0.25,
        counterGoal > 0 ? 'เสียบอลและโดนสวนกลับเสียประตู!' : 'ยิงติดบล็อกและโดนตัดบอล',
        counterGoal > 0
          ? `${player.name} เลี้ยงไม่ผ่านถูกตัดบอล ก่อน ${plan.opponent.name} สวนกลับยิงประตูทันที!`
          : `จังหวะล็อกเข้าในของ ${player.name} ถูกแนวรับ ${plan.opponent.name} บล็อกไว้ได้ ก่อนคู่แข่งลำเลียงบอลกลับขึ้นแดนกลาง`
      );
    }
    if (success) {
      if (Math.random() < 0.58) {
        return makeOutcome(
          'ASSIST',
          1,
          0,
          0,
          1,
          0.65,
          'แอสซิสต์สุดเฉียบ! เพื่อนซัดตุงตาข่าย!',
          `${player.name} ดึงตัวประกบแล้วจ่ายถวายพานให้เพื่อนยิงเข้าไปไม่เหลือ!`
        );
      }
      return makeOutcome(
        'KEY_PASS',
        0,
        0,
        0,
        0,
        0.35,
        'สร้างโอกาสยิงสำคัญให้เพื่อนร่วมทีม',
        `${player.name} จ่ายตัดแนวรับให้เพื่อนหลุดยิง แต่ผู้รักษาประตู ${plan.opponent.name} ปัดไว้ได้ปลายนิ้ว`
      );
    }
    return makeOutcome(
      'CHANCE',
      0,
      0,
      0,
      0,
      -0.15,
      'จังหวะจ่ายถูกดักตัดบอล',
      `คู่แข่งอ่านทางบอลออก ดักลูกจ่ายของ ${player.name} หน้ากรอบเขตโทษได้สำเร็จ`
    );
  }

  if (prompt.category === 'DEFEND_DUEL') {
    if (option.actionKind === 'tackle') {
      if (success) {
        return makeOutcome(
          'TACKLE',
          0,
          0,
          0,
          0,
          0.55,
          'สกัดบอลสุดเด็ดขาด!',
          `${player.name} พุ่งเสียบสกัดสะอาดตา ตัดเกมรุกอันตรายของ ${plan.opponent.name} ได้ทันเวลา`
        );
      }
      const conceded = Math.random() < 0.45 ? 1 : 0;
      return makeOutcome(
        'YELLOW',
        0,
        conceded,
        0,
        0,
        conceded > 0 ? -0.55 : -0.4,
        conceded > 0 ? 'ฟาวล์โดนใบเหลืองและเสียประตู!' : 'เข้าช้าเกินไปโดนใบเหลืองเตือน',
        conceded > 0
          ? `${player.name} สกัดช้าโดนใบเหลือง และ ${plan.opponent.name} ฉวยโอกาสจากลูกตั้งเตะยิงเข้าไป`
          : `ผู้ตัดสินควักใบเหลืองให้ ${player.name} หลังเข้าสกัดหนักริมกรอบเขตโทษ`
      );
    }
    if (success) {
      return makeOutcome(
        'TACKLE',
        0,
        0,
        0,
        0,
        0.4,
        'อ่านเกมขาด ดักตัดบอลสำเร็จ!',
        `${player.name} คุมจังหวะบีบพื้นที่จนแนวรุก ${plan.opponent.name} จ่ายพลาดและเก็บครองบอลได้`
      );
    }
    const conceded = Math.random() < 0.35 ? 1 : 0;
    return makeOutcome(
      'CHANCE',
      0,
      conceded,
      0,
      0,
      conceded > 0 ? -0.35 : -0.2,
      conceded > 0 ? 'คุมพื้นที่ไม่อยู่ คู่แข่งยิงผ่านมือ!' : 'ถูกคู่แข่งพาบอลหลุดเข้ากรอบ',
      conceded > 0
        ? `ตัวรุก ${plan.opponent.name} หาจังหวะซัดผ่าน ${player.name} เข้าประตูไป`
        : `${plan.opponent.name} หาช่องเปิดบอลได้ แต่แนวรับยังช่วยกันเคลียร์ออกมา`
    );
  }

  if (prompt.category === 'FREE_KICK') {
    if (option.actionKind === 'shoot') {
      if (success) {
        return makeOutcome(
          'GOAL',
          1,
          0,
          1,
          0,
          0.95,
          'GOOOAL! ฟรีคิกสุดงามเสียบสามเหลี่ยม!',
          `${player.name} ปั่นฟรีคิกข้ามกำแพงโค้งเสียบมุมบนอย่างเหนือชั้น!`
        );
      }
      return makeOutcome(
        'CHANCE',
        0,
        0,
        0,
        0,
        -0.1,
        'ฟรีคิกเฉียดคานออกหลังนิดเดียว',
        `ลูกปั่นฟรีคิกของ ${player.name} พุ่งผ่านกำแพงแต่เช็ดคานบนออกไปอย่างหวุดหวิด`
      );
    }
    if (success) {
      if (Math.random() < 0.5) {
        return makeOutcome(
          'ASSIST',
          1,
          0,
          0,
          1,
          0.6,
          'แอสซิสต์จากลูกตั้งเตะ! เพื่อนโขกตุงตาข่าย!',
          `${player.name} เปิดฟรีคิกน้ำหนักพอดีเป๊ะให้เพื่อนโหม่งเสียบมุมเข้าไป!`
        );
      }
      return makeOutcome(
        'KEY_PASS',
        0,
        0,
        0,
        0,
        0.3,
        'เปิดบอลแม่นยำเกือบได้ประตู',
        `${player.name} เปิดบอลเข้าหัวเพื่อนในเขตโทษ แต่โหม่งเฉียดเสาออกไป`
      );
    }
    return makeOutcome(
      'CHANCE',
      0,
      0,
      0,
      0,
      -0.1,
      'เปิดฟรีคิกติดแนวรับคู่แข่ง',
      `แนวรับ ${plan.opponent.name} กระโดดโหม่งสกัดลูกเปิดฟรีคิกของ ${player.name} ออกมาได้`
    );
  }

  if (prompt.category === 'GK_SAVE') {
    if (success) {
      return makeOutcome(
        'SAVE',
        0,
        0,
        0,
        0,
        0.7,
        'ซูเปอร์เซฟ! ปัดบอลพ้นอันตราย!',
        `${player.name} โชว์ปฏิกิริยาไวพุ่งปัดลูกยิงจ่อๆ ของ ${plan.opponent.name} ช่วยทีมรอดพ้นการเสียประตู`
      );
    }
    return makeOutcome(
      'CHANCE',
      0,
      1,
      0,
      0,
      -0.4,
      'ปัดไม่พ้น! เสียประตู!',
      `ลูกยิงจ่อๆ ของ ${plan.opponent.name} แรงเกินต้าน พุ่งผ่านมือ ${player.name} เข้าไป`
    );
  }

  // FINAL_PASS
  if (option.actionKind === 'pass') {
    if (success) {
      if (Math.random() < 0.56) {
        return makeOutcome(
          'ASSIST',
          1,
          0,
          0,
          1,
          0.65,
          'คิลเลอร์พาสกลายเป็นแอสซิสต์!',
          `${player.name} แทงบอลทะลุช่องให้เพื่อนหลุดเดี่ยวแปผ่านผู้รักษาประตูเข้าไป!`
        );
      }
      return makeOutcome(
        'KEY_PASS',
        0,
        0,
        0,
        0,
        0.35,
        'จ่ายทะลุช่องสร้างโอกาสทอง',
        `${player.name} จ่ายคิลเลอร์พาสสุดสวย แต่จังหวะยิงสุดท้ายของเพื่อนหลุดกรอบออกไป`
      );
    }
    return makeOutcome(
      'CHANCE',
      0,
      0,
      0,
      0,
      -0.15,
      'น้ำหนักบอลแรงเกินไป',
      `ลูกจ่ายทะลุช่องของ ${player.name} แรงเกินไปเล็กน้อย ผู้รักษาประตู ${plan.opponent.name} ออกมารับไว้ได้`
    );
  }

  if (success) {
    if (Math.random() < 0.62) {
      return makeOutcome(
        'GOAL',
        1,
        0,
        1,
        0,
        0.85,
        'GOOOAL! กระชากหลุดเดี่ยวยิงไม่เหลือ!',
        `${player.name} สปีดฉีกแนวรับ ${plan.opponent.name} หลุดเดี่ยวแล้วยิงสวนตัวผู้รักษาประตูเข้าไป!`
      );
    }
    return makeOutcome(
      'KEY_PASS',
      0,
      0,
      0,
      0,
      0.4,
      'กระชากหนีแนวรับได้หวือหวา',
      `${player.name} สปีดหลุดเข้าเขตโทษก่อนยิงมุมแคบติดเซฟผู้รักษาประตูอย่างน่าเสียดาย`
    );
  }
  return makeOutcome(
    'CHANCE',
    0,
    0,
    0,
    0,
    -0.2,
    'ถูกกองหลังตามมาเบียดแย่งบอล',
    `แนวรับ ${plan.opponent.name} วิ่งประคองทันและเบียดแย่งบอลจาก ${player.name} หน้าเขตโทษได้`
  );
}

export function commitInteractiveMatch(
  save: CareerSave,
  summary: InteractiveMatchSummary
): CareerSave {
  const { plan, teamScore, opponentScore, playerGoals, playerAssists, rating, events } = summary;
  const finalRating = Number(Math.max(5.0, Math.min(10.0, rating)).toFixed(1));

  const hasKickoff = events.some((e) => e.type === 'KICKOFF');
  const hasFulltime = events.some((e) => e.type === 'FULLTIME');
  const normalizedEvents: MatchEvent[] = [...events];
  if (!hasKickoff) {
    normalizedEvents.unshift({
      minute: 1,
      type: 'KICKOFF',
      text: `เริ่มเกม! ${plan.isHome ? plan.club.name : plan.opponent.name} เปิดบ้านรับการมาเยือนของ ${
        plan.isHome ? plan.opponent.name : plan.club.name
      }`,
      isPlayerHighlight: false,
    });
  }
  if (!hasFulltime) {
    normalizedEvents.push({
      minute: 90,
      type: 'FULLTIME',
      text: `หมดเวลาการแข่งขัน! ${plan.club.name} ${teamScore} - ${opponentScore} ${plan.opponent.name} (เรตติ้งของคุณ: ${finalRating})`,
      isPlayerHighlight: false,
    });
  }
  normalizedEvents.sort((a, b) => a.minute - b.minute);

  return finalizePlayedMatch(save, {
    club: plan.club,
    opponent: plan.opponent,
    league: plan.league,
    isHome: plan.isHome,
    teamScore,
    opponentScore,
    playerGoals,
    playerAssists,
    rating: finalRating,
    events: normalizedEvents,
  });
}

function advanceCalendar(save: CareerSave): CareerSave {
  const nextWeek = save.week + 1;
  if (nextWeek > save.totalWeeksInSeason) {
    const standings = save.standingsByLeague[save.contract.leagueId] || [];
    const championId = standings[0]?.clubId;
    const wonTitle = championId === save.contract.clubId;
    const nextAge = save.player.age + 1;
    const nextYearsLeft = Math.max(0, save.contract.yearsLeft - 1);

    const logs = [...save.careerLogs];
    if (wonTitle) {
      logs.unshift({
        id: `trophy_${save.season}_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TROPHY',
        text: `คว้าแชมป์ ${getLeagueById(save.contract.leagueId).name} ร่วมกับ ${getClubById(save.contract.clubId).name}!`,
      });
    }

    const updatedSave: CareerSave = {
      ...save,
      season: save.season + 1,
      week: 1,
      transferWindowOpen: true,
      player: {
        ...save.player,
        age: nextAge,
        fatigue: 8,
        careerTrophies: save.player.careerTrophies + (wonTitle ? 1 : 0),
        seasonApps: 0,
        seasonGoals: 0,
        seasonAssists: 0,
        seasonRatings: [],
      },
      contract: {
        ...save.contract,
        yearsLeft: nextYearsLeft === 0 ? 1 : nextYearsLeft,
      },
      standingsByLeague: createInitialStandings(),
      careerLogs: logs.slice(0, 60),
      weeklyBondUsed: false,
    };
    updatedSave.pendingOffers = generateTransferOffers(updatedSave, save.contract.requestReason);
    updatedSave.weeklyEvents = generateWeeklyOffPitchEvents(updatedSave);
    return updatedSave;
  }

  const windowOpen =
    nextWeek <= 3 ||
    (nextWeek >= 12 && nextWeek <= 14) ||
    save.contract.transferRequested ||
    save.contract.transferListed;
  let offers = save.pendingOffers;
  if (windowOpen && offers.length === 0) {
    offers = generateTransferOffers({ ...save, week: nextWeek, transferWindowOpen: true }, save.contract.requestReason);
  }

  const nextSaveBase: CareerSave = {
    ...save,
    week: nextWeek,
    transferWindowOpen: windowOpen,
    pendingOffers: offers,
    weeklyBondUsed: false,
  };

  return {
    ...nextSaveBase,
    weeklyEvents: generateWeeklyOffPitchEvents(nextSaveBase),
  };
}

interface OffPitchTemplateContext {
  clubName: string;
  ovr: number;
  attackerMate?: SquadTeammate;
  youthMate?: SquadTeammate;
  captainMate?: SquadTeammate;
  peerMate?: SquadTeammate;
  rivalMate?: SquadTeammate;
}

interface OffPitchTemplate {
  key: string;
  category: OffPitchEventCategory;
  title: string;
  getTargetTeammate?: (ctx: OffPitchTemplateContext) => SquadTeammate | undefined;
  buildDescription: (ctx: OffPitchTemplateContext) => string;
  buildOptions: (ctx: OffPitchTemplateContext) => OffPitchOption[];
}

const OFF_PITCH_TEMPLATES: OffPitchTemplate[] = [
  {
    key: 'teammate_slump',
    category: 'TEAMMATE',
    title: 'เพื่อนร่วมทีมฟอร์มตกและเสียความมั่นใจ',
    getTargetTeammate: (ctx) => ctx.attackerMate,
    buildDescription: ({ clubName, attackerMate }) =>
      attackerMate
        ? `หลังจบการซ้อมของ ${clubName} "${attackerMate.name}" (${attackerMate.position} · ฟอร์ม ${attackerMate.recentForm.toFixed(1)}) ยังนั่งซึมอยู่ข้างสนามเพราะพลาดโอกาสสำคัญมาหลายนัด`
        : `หลังจบการซ้อมของ ${clubName} กองหน้าเพื่อนร่วมทีมยังนั่งซึมอยู่ข้างสนามเพราะยิงประตูไม่ได้มาหลายนัด`,
    buildOptions: ({ attackerMate }) => {
      const mateLabel = attackerMate ? attackerMate.name : 'เพื่อนร่วมทีม';
      return [
        {
          id: 'help_train',
          label: `เข้าไปปลอบใจและอยู่ซ้อมจบสกอร์เพิ่มกับ ${mateLabel}`,
          effectHint: 'เพื่อน +9 · ความสนิท +10 · ขวัญ +5 · ล้า +6% · ลุ้น Passing +1',
          moraleDelta: 5,
          fatigueDelta: 6,
          teammateDelta: 9,
          bondDelta: 10,
          managerDelta: 3,
          boardDelta: 0,
          reputationDelta: 2,
          bonusStat: 'passing',
          bonusStatChance: 0.38,
          resultText: `คุณอยู่ช่วยเปิดบอลและให้กำลังใจ ${mateLabel} จนเขากลับมามั่นใจและสนิทกับคุณมากขึ้น`,
        },
        {
          id: 'focus_self',
          label: 'ปล่อยผ่านและรีบกลับไปโฟกัสการพักฟื้นของตัวเอง',
          effectHint: 'ล้า -4% · เพื่อน -5 · ความสนิท -6',
          moraleDelta: 0,
          fatigueDelta: -4,
          teammateDelta: -5,
          bondDelta: -6,
          managerDelta: 0,
          boardDelta: 0,
          reputationDelta: 0,
          resultText: `คุณเลือกดูแลร่างกายตัวเองเป็นหลัก แต่ความสัมพันธ์กับ ${mateLabel} ในห้องแต่งตัวดูห่างเหินลงเล็กน้อย`,
        },
      ];
    },
  },
  {
    key: 'teammate_clash',
    category: 'TEAMMATE',
    title: 'ปะทะคารมในสนามซ้อมกับคู่แข่งร่วมตำแหน่ง',
    getTargetTeammate: (ctx) => ctx.rivalMate,
    buildDescription: ({ clubName, rivalMate }) =>
      rivalMate
        ? `ระหว่างซ้อมแท็กติกของ ${clubName} คุณและ "${rivalMate.name}" (${rivalMate.position} · OVR ${rivalMate.ovr}) มีปากเสียงกันเรื่องจังหวะเข้าบอลหนักและการแย่งโอกาสลงตัวจริง`
        : `ระหว่างซ้อมแท็กติก คุณมีปากเสียงกับเพื่อนร่วมตำแหน่งเรื่องจังหวะเข้าบอลหนักและการแย่งตำแหน่งตัวจริง`,
    buildOptions: ({ rivalMate }) => {
      const mateLabel = rivalMate ? rivalMate.name : 'เพื่อนร่วมทีม';
      return [
        {
          id: 'clear_air',
          label: `เข้าไปจับมือเคลียร์ใจกับ ${mateLabel} หลังซ้อมเพื่อทีม`,
          effectHint: 'ความสนิท +12 · เพื่อน +7 · ผจก. +4 · ขวัญ +3',
          moraleDelta: 3,
          fatigueDelta: 1,
          teammateDelta: 7,
          bondDelta: 12,
          managerDelta: 4,
          boardDelta: 1,
          reputationDelta: 1,
          resultText: `คุณและ ${mateLabel} เปิดอกคุยกันอย่างมืออาชีพ เปลี่ยนการแข่งขันเป็นแรงผลักดันร่วมกันในทีม`,
        },
        {
          id: 'stand_ground',
          label: 'ยืนกรานไม่ถอย ปล่อยให้ผลงานในสนามตัดสินตำแหน่ง',
          effectHint: 'ขวัญ +3 · ชื่อเสียง +3 · ความสนิท -9 · เพื่อน -4',
          moraleDelta: 3,
          fatigueDelta: 2,
          teammateDelta: -4,
          bondDelta: -9,
          managerDelta: -2,
          boardDelta: 0,
          reputationDelta: 3,
          resultText: `บรรยากาศระหว่างคุณกับ ${mateLabel} ยังตึงเครียด แต่ทุกคนเห็นความมุ่งมั่นไม่ยอมแพ้ของคุณ`,
        },
      ];
    },
  },
  {
    key: 'coach_tactics',
    category: 'COACH',
    title: 'ผู้จัดการทีมเรียกคุยเรื่องวินัยและแท็กติก',
    buildDescription: () =>
      'กุนซือเรียกคุณเข้าห้องประชุมวิดีโอเพื่อประเมินการยืนตำแหน่งและวินัยการเล่นเกมรับในสัปดาห์ที่ผ่านมา',
    buildOptions: () => [
      {
        id: 'listen_study',
        label: 'น้อมรับคำแนะนำและขอติวแท็กติกเพิ่มหลังซ้อม',
        effectHint: 'ผจก. +8 · ขวัญ +3 · ล้า +3% · ลุ้น Defending +1',
        moraleDelta: 3,
        fatigueDelta: 3,
        teammateDelta: 2,
        managerDelta: 8,
        boardDelta: 2,
        reputationDelta: 1,
        bonusStat: 'defending',
        bonusStatChance: 0.32,
        resultText: 'ผู้จัดการทีมประทับใจในทัศนคติมืออาชีพของคุณและมอบความไว้วางใจมากขึ้น',
      },
      {
        id: 'debate_style',
        label: 'แสดงความเห็นตรงๆ ขออิสระในเกมรุกมากขึ้น',
        effectHint: 'ขวัญ +5 · ชื่อเสียง +3 · ผจก. -4',
        moraleDelta: 5,
        fatigueDelta: 1,
        teammateDelta: 0,
        managerDelta: -4,
        boardDelta: 0,
        reputationDelta: 3,
        resultText: 'คุณยืนยันจุดยืนสไตล์การเล่นของตัวเองอย่างมั่นใจ แม้โค้ชจะยังมองว่าเสี่ยงเกินไป',
      },
    ],
  },
  {
    key: 'media_interview',
    category: 'MEDIA',
    title: 'นักข่าวกีฬาขอสัมภาษณ์พิเศษ',
    buildDescription: ({ clubName }) =>
      `สื่อท้องถิ่นดักรอขอสัมภาษณ์คุณหน้าศูนย์ฝึกของ ${clubName} เกี่ยวกับฟอร์มช่วงหลังและเป้าหมายในลีก`,
    buildOptions: () => [
      {
        id: 'humble',
        label: 'ให้สัมภาษณ์อย่างถ่อมตัวและยกเครดิตให้ทีม',
        effectHint: 'เพื่อน +5 · ผจก. +4 · ชื่อเสียง +3 · ขวัญ +2',
        moraleDelta: 2,
        fatigueDelta: 1,
        teammateDelta: 5,
        managerDelta: 4,
        boardDelta: 2,
        reputationDelta: 3,
        resultText: 'คำตอบที่ให้เกียรติเพื่อนร่วมทีมและโค้ชได้รับคำชื่นชมอย่างมากในห้องแต่งตัว',
      },
      {
        id: 'bold',
        label: 'ประกาศกร้าวว่าพร้อมแบกทีมล่าชัยชนะนัดถัดไป',
        effectHint: 'ชื่อเสียง +7 · ขวัญ +6 · ผจก. -2',
        moraleDelta: 6,
        fatigueDelta: 1,
        teammateDelta: 1,
        managerDelta: -2,
        boardDelta: 2,
        reputationDelta: 7,
        resultText: 'พาดหัวข่าวของวันพูดถึงความมั่นใจอันแรงกล้าของคุณ แฟนบอลตื่นตัวสุดขีด!',
      },
      {
        id: 'decline',
        label: 'ขอไม่ให้สัมภาษณ์เพื่อรักษาสมาธิเต็มที่',
        effectHint: 'ล้า -3% · ขวัญ +2 · ชื่อเสียง -2',
        moraleDelta: 2,
        fatigueDelta: -3,
        teammateDelta: 0,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: -2,
        resultText: 'คุณเลี่ยงความวุ่นวายจากสื่อและมีเวลาพักผ่อนเตรียมตัวเงียบๆ มากขึ้น',
      },
    ],
  },
  {
    key: 'prematch_party',
    category: 'LIFESTYLE',
    title: 'เพื่อนชวนออกไปปาร์ตี้กลางสัปดาห์',
    buildDescription: ({ peerMate }) =>
      peerMate
        ? `${peerMate.name} (${peerMate.position}) และกลุ่มแข้งในทีมชวนคุณออกไปสังสรรค์ในตัวเมืองช่วงค่ำก่อนเข้าช่วงโค้งสุดท้ายก่อนแข่ง`
        : 'กลุ่มแข้งรุ่นเดียวกันในทีมชวนคุณออกไปสังสรรค์ในตัวเมืองช่วงค่ำก่อนเข้าช่วงโค้งสุดท้ายก่อนแข่ง',
    buildOptions: ({ peerMate }) => {
      const mateLabel = peerMate ? peerMate.name : 'เพื่อนร่วมทีม';
      return [
        {
          id: 'join_party',
          label: `ไปร่วมสนุกกับ ${mateLabel} สักพักเพื่อเข้าสังคมกับทีม`,
          effectHint: 'เพื่อน +8 · ขวัญ +6 · ล้า +9% · ผจก. -4',
          moraleDelta: 6,
          fatigueDelta: 9,
          teammateDelta: 8,
          managerDelta: -4,
          boardDelta: -2,
          reputationDelta: 1,
          resultText: `คุณสนิทกับ ${mateLabel} และกลุ่มแข้งในทีมมากขึ้น แต่ตื่นเช้ามาค่อนข้างล้า`,
        },
        {
          id: 'stay_home',
          label: 'ปฏิเสธสุภาพและกลับบ้านพักผ่อนคุมโภชนาการ',
          effectHint: 'ล้า -7% · ผจก. +4 · เพื่อน -3',
          moraleDelta: 1,
          fatigueDelta: -7,
          teammateDelta: -3,
          managerDelta: 4,
          boardDelta: 2,
          reputationDelta: 1,
          resultText: 'คุณนอนหลับเต็มอิ่ม 8 ชั่วโมง ร่างกายสดชื่นพร้อมลุยแมตช์สุดสัปดาห์',
        },
      ];
    },
  },
  {
    key: 'muscle_tightness',
    category: 'FITNESS',
    title: 'อาการตึงกล้ามเนื้อเล็กน้อยหลังซ้อม',
    buildDescription: () =>
      'ช่วงท้ายเซสชันซ้อมคุณรู้สึกตึงที่กล้ามเนื้อแฮมสตริงเล็กน้อย ต้องเลือกว่าจะจัดการอย่างไร',
    buildOptions: () => [
      {
        id: 'physio',
        label: 'แจ้งทีมแพทย์เข้ากายภาพและแช่น้ำแข็งทันที',
        effectHint: 'ล้า -10% · ขวัญ +2 · ผจก. +2',
        moraleDelta: 2,
        fatigueDelta: -10,
        teammateDelta: 0,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'ทีมกายภาพช่วยคลายกล้ามเนื้อได้ทันเวลา ลดความเสี่ยงบาดเจ็บลงได้มาก',
      },
      {
        id: 'push_through',
        label: 'กัดฟันซ้อมต่อจนจบเพื่อแสดงความกระหายลงเล่น',
        effectHint: 'ผจก. +5 · ล้า +9% · ลุ้น Physical +1',
        moraleDelta: 2,
        fatigueDelta: 9,
        teammateDelta: 3,
        managerDelta: 5,
        boardDelta: 0,
        reputationDelta: 2,
        bonusStat: 'physical',
        bonusStatChance: 0.35,
        resultText: 'ใจสู้ของคุณเข้าตาทีมงานสตาฟฟ์โค้ชเต็มๆ แม้ร่างกายจะสะสมความล้าเพิ่มขึ้น',
      },
    ],
  },
  {
    key: 'fans_autograph',
    category: 'FANS',
    title: 'แฟนบอลรุ่นเยาว์รอขอลายเซ็นหน้าสนาม',
    buildDescription: () =>
      'กลุ่มเด็กๆ และแฟนบอลมารอถือป้ายเชียร์คุณอยู่หน้าทางออกศูนย์ฝึกท่ามกลางอากาศเย็น',
    buildOptions: () => [
      {
        id: 'sign_all',
        label: 'แวะแจกลายเซ็นและถ่ายรูปอย่างเป็นกันเอง',
        effectHint: 'ชื่อเสียง +6 · ขวัญ +5 · บอร์ด +3 · ล้า +2%',
        moraleDelta: 5,
        fatigueDelta: 2,
        teammateDelta: 1,
        managerDelta: 1,
        boardDelta: 3,
        reputationDelta: 6,
        resultText: 'ภาพประทับใจถูกแชร์ต่อในโซเชียลอย่างรวดเร็ว ชื่อเสียงของคุณพุ่งสูงขึ้นในหมู่แฟนบอล',
      },
      {
        id: 'quick_wave',
        label: 'โบกมือทักทายแล้วรีบขึ้นรถกลับไปพักฟื้น',
        effectHint: 'ล้า -3% · ชื่อเสียง +1',
        moraleDelta: 0,
        fatigueDelta: -3,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 1,
        resultText: 'คุณประหยัดพลังงานไว้สำหรับวันแข่งได้อย่างมีวินัย',
      },
    ],
  },
  {
    key: 'video_analysis',
    category: 'COACH',
    title: 'กัปตันทีมชวนดูวิดีโอวิเคราะห์คู่แข่ง',
    buildDescription: ({ captainMate }) =>
      captainMate
        ? `กัปตันทีม "${captainMate.name}" (${captainMate.position} · OVR ${captainMate.ovr}) ชวนคุณและแกนหลักมานั่งดูจุดอ่อนแนวรับและลูกตั้งเตะของคู่แข่งนัดถัดไป`
        : 'กัปตันทีมชวนคุณและแกนหลักมานั่งดูจุดอ่อนแนวรับและลูกตั้งเตะของคู่แข่งนัดถัดไป',
    buildOptions: ({ captainMate }) => {
      const capLabel = captainMate ? captainMate.name : 'กัปตันทีม';
      return [
        {
          id: 'join_analysis',
          label: `ร่วมวิเคราะห์แท็กติกกับ ${capLabel} และจดจำจุดอ่อนคู่แข่ง`,
          effectHint: 'เพื่อน +5 · ผจก. +5 · ล้า +3% · ลุ้น Passing +1',
          moraleDelta: 4,
          fatigueDelta: 3,
          teammateDelta: 5,
          managerDelta: 5,
          boardDelta: 1,
          reputationDelta: 1,
          bonusStat: 'passing',
          bonusStatChance: 0.3,
          resultText: `คุณและ ${capLabel} วางแผนจังหวะจ่ายบอลเข้าพื้นที่อันตรายได้อย่างเฉียบคม`,
        },
        {
          id: 'rest_eyes',
          label: 'ขอกลับไปพักสายตาและเตรียมตัวที่บ้าน',
          effectHint: 'ล้า -4% · ขวัญ +2 · เพื่อน -2',
          moraleDelta: 2,
          fatigueDelta: -4,
          teammateDelta: -2,
          managerDelta: -1,
          boardDelta: 0,
          reputationDelta: 0,
          resultText: 'คุณได้พักผ่อนเต็มที่ แต่พลาดรายละเอียดแท็กติกเล็กน้อยในห้องประชุม',
        },
      ];
    },
  },
  {
    key: 'sponsor_shoot',
    category: 'MEDIA',
    title: 'สปอนเซอร์ท้องถิ่นชวนถ่ายโฆษณาสั้น',
    buildDescription: () =>
      'แบรนด์เครื่องดื่มกีฬาในเมืองติดต่อให้คุณไปถ่ายคลิปโปรโมตสั้นๆ ช่วงบ่ายวันว่าง',
    buildOptions: ({ ovr }) => {
      const fee = Math.round((1200 + Math.max(0, ovr - 60) * 140) / 100) * 100;
      return [
        {
          id: 'accept_ad',
          label: `รับงานถ่ายโฆษณา (+€${fee.toLocaleString()})`,
          effectHint: `เงิน +€${fee.toLocaleString()} · ชื่อเสียง +5 · ล้า +6%`,
          moraleDelta: 3,
          fatigueDelta: 6,
          teammateDelta: 0,
          managerDelta: -2,
          boardDelta: 2,
          reputationDelta: 5,
          moneyDelta: fee,
          resultText: `การถ่ายทำราบรื่น ได้ค่าตอบแทน €${fee.toLocaleString()} และเพิ่มการจดจำนอกสนาม`,
        },
        {
          id: 'decline_ad',
          label: 'ปฏิเสธงานนอกเพื่อทุ่มเทให้สโมสรเต็มที่',
          effectHint: 'ผจก. +4 · บอร์ด +3 · ล้า -2%',
          moraleDelta: 2,
          fatigueDelta: -2,
          teammateDelta: 2,
          managerDelta: 4,
          boardDelta: 3,
          reputationDelta: 0,
          resultText: 'บอร์ดและโค้ชชื่นชมความมุ่งมั่นในสนามของคุณเป็นพิเศษ',
        },
      ];
    },
  },
  {
    key: 'mentor_youth',
    category: 'TEAMMATE',
    title: 'ดาวรุ่งอะคาเดมีขอคำแนะนำการดวล 1v1',
    buildDescription: ({ youthMate }) =>
      youthMate
        ? `ดาวรุ่งวัย ${youthMate.age} ปี "${youthMate.name}" (${youthMate.position}) ที่เพิ่งขึ้นชุดใหญ่เดินเข้ามาขอคำแนะนำเทคนิคการครองบอลและการเคลื่อนที่จากคุณ`
        : 'นักเตะเยาวชนที่เพิ่งถูกดันขึ้นชุดใหญ่เดินเข้ามาขอคำแนะนำเทคนิคการครองบอลและการเคลื่อนที่จากคุณ',
    buildOptions: ({ youthMate }) => {
      const kidLabel = youthMate ? youthMate.name : 'รุ่นน้อง';
      return [
        {
          id: 'coach_kid',
          label: `อยู่ซ้อมตัวต่อตัวและแชร์เคล็ดลับให้ ${kidLabel} เต็มที่`,
          effectHint: 'เพื่อน +6 · ผจก. +4 · ชื่อเสียง +3 · ล้า +4% · ลุ้น Dribbling +1',
          moraleDelta: 4,
          fatigueDelta: 4,
          teammateDelta: 6,
          managerDelta: 4,
          boardDelta: 2,
          reputationDelta: 3,
          bonusStat: 'dribbling',
          bonusStatChance: 0.34,
          resultText: `${kidLabel} ขอบคุณไม่หยุด ส่วนคุณก็ได้ทบทวนทักษะการเลี้ยงบอลจนคล่องตัวยิ่งขึ้น`,
        },
        {
          id: 'brief_tip',
          label: 'แนะนำสั้นๆ แล้วขอตัวไปยืดกล้ามเนื้อต่อ',
          effectHint: 'ล้า -3% · ขวัญ +1',
          moraleDelta: 1,
          fatigueDelta: -3,
          teammateDelta: 1,
          managerDelta: 0,
          boardDelta: 0,
          reputationDelta: 0,
          resultText: 'คุณให้คำแนะนำพอสังเขปและรักษาสมดุลความฟิตของตัวเองไว้ได้',
        },
      ];
    },
  },
  {
    key: 'extra_sprint',
    category: 'FITNESS',
    title: 'โค้ชฟิตเนสเปิดซ้อมสปีดและจบสกอร์เสริม',
    buildDescription: () =>
      'สตาฟฟ์โค้ชเปิดคอร์สพิเศษ 45 นาทีสำหรับผู้เล่นที่ต้องการเพิ่มความเฉียบคมก่อนเกมสุดสัปดาห์',
    buildOptions: () => [
      {
        id: 'extra_drill',
        label: 'เข้าร่วมฝึกสปีดและจบสกอร์แบบเข้มข้น',
        effectHint: 'ผจก. +4 · ล้า +8% · ลุ้น Shooting/Pace +1',
        moraleDelta: 3,
        fatigueDelta: 8,
        teammateDelta: 2,
        managerDelta: 4,
        boardDelta: 0,
        reputationDelta: 1,
        bonusStat: 'shooting',
        bonusStatChance: 0.42,
        resultText: 'ลูกยิงและการออกตัวของคุณคมขึ้นอย่างเห็นได้ชัดในเซสชันซ้อมพิเศษ',
      },
      {
        id: 'yoga_recovery',
        label: 'เลือกเข้าคลาสโยคะและฟื้นฟูร่างกายแทน',
        effectHint: 'ล้า -8% · ขวัญ +4',
        moraleDelta: 4,
        fatigueDelta: -8,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'ความตึงเครียดของกล้ามเนื้อหายเป็นปลิดทิ้ง ร่างกายเบาสบายขึ้นมาก',
      },
    ],
  },
  {
    key: 'team_dinner',
    category: 'LIFESTYLE',
    title: 'มื้อค่ำกระชับความสัมพันธ์ในสโมสร',
    buildDescription: ({ clubName }) =>
      `สโมสร ${clubName} จัดมื้อค่ำรวมทีมก่อนช่วงโปรแกรมหนัก เพื่อสร้างสปิริตในห้องแต่งตัว`,
    buildOptions: () => [
      {
        id: 'stay_bond',
        label: 'ร่วมโต๊ะพูดคุยและสร้างบรรยากาศสนุกสนานกับทีม',
        effectHint: 'เพื่อน +9 · ขวัญ +6 · ล้า +2%',
        moraleDelta: 6,
        fatigueDelta: 2,
        teammateDelta: 9,
        managerDelta: 2,
        boardDelta: 2,
        reputationDelta: 2,
        resultText: 'ความสามัคคีในทีมพุ่งสูงขึ้น ทุกคนพร้อมสู้เคียงข้างกันในสนาม',
      },
      {
        id: 'leave_early',
        label: 'แวะทักทายแล้วขอตัวกลับเร็วเพื่อพักผ่อน',
        effectHint: 'ล้า -5% · ขวัญ +1 · เพื่อน -2',
        moraleDelta: 1,
        fatigueDelta: -5,
        teammateDelta: -2,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'คุณได้นอนเร็วและเก็บความสดไว้ใช้งานในวันแข่งขัน',
      },
    ],
  },
];

const WEEKDAY_LABELS = ['วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์'];

export function generateWeeklyOffPitchEvents(save: CareerSave): WeeklyOffPitchEvent[] {
  const club = getClubById(save.contract.clubId);
  const squad = ensureSquadBonds(
    save.player,
    save.clubSquad && save.clubSquad.length > 0
      ? save.clubSquad
      : generateClubSquad(club.id, save.player, 68)
  );

  const attackerMate =
    squad.find((t) => ['ST', 'LW', 'RW', 'CAM'].includes(t.position)) || squad[0];
  const youthMate = [...squad].sort((a, b) => a.age - b.age)[0];
  const captainMate =
    squad.find((t) => t.bondRole === 'captain') ||
    [...squad].filter((t) => t.isStarter).sort((a, b) => b.age - a.age || b.ovr - a.ovr)[0] ||
    squad[0];
  const rivalMate =
    squad.find((t) => t.bondRole === 'rival') ||
    findDirectPositionRival(save.player, squad) ||
    squad[1];
  const peerMate =
    [...squad].sort(
      (a, b) => Math.abs(a.age - save.player.age) - Math.abs(b.age - save.player.age)
    )[0] || squad[1];

  const ctx: OffPitchTemplateContext = {
    clubName: club.name,
    ovr: save.player.ovr,
    attackerMate,
    youthMate,
    captainMate,
    peerMate,
    rivalMate,
  };

  const count = Math.random() < 0.65 ? 5 : 4;
  const picked = [...OFF_PITCH_TEMPLATES].sort(() => Math.random() - 0.5).slice(0, count);

  return picked.map((tpl, idx) => {
    const targetMate = tpl.getTargetTeammate?.(ctx);
    return {
      id: `w_${save.season}_${save.week}_${idx}_${tpl.key}`,
      dayLabel: WEEKDAY_LABELS[idx] || `วันที่ ${idx + 1}`,
      category: tpl.category,
      title: tpl.title,
      description: tpl.buildDescription(ctx),
      options: tpl.buildOptions(ctx),
      targetTeammateId: targetMate?.id,
      targetTeammateName: targetMate?.name,
    };
  });
}

export function resolveWeeklyOffPitchEvent(
  save: CareerSave,
  eventId: string,
  optionId: string
): { nextSave: CareerSave; outcome: OffPitchOutcome } {
  const events = save.weeklyEvents ?? [];
  const target = events.find((e) => e.id === eventId);
  if (!target || target.outcome) {
    const fallbackOutcome: OffPitchOutcome = target?.outcome ?? {
      chosenOptionId: optionId,
      chosenLabel: '-',
      summaryText: 'ดำเนินการแล้ว',
      moraleDelta: 0,
      fatigueDelta: 0,
      teammateDelta: 0,
      managerDelta: 0,
      boardDelta: 0,
      reputationDelta: 0,
      moneyDelta: 0,
      gainedStat: null,
    };
    return { nextSave: save, outcome: fallbackOutcome };
  }

  const opt = target.options.find((o) => o.id === optionId) || target.options[0];
  const { player, contract } = save;

  let gainedStat: { stat: keyof PlayerStats; amount: number } | null = null;
  const nextStats: PlayerStats = { ...player.stats };
  if (opt.bonusStat && Math.random() < (opt.bonusStatChance ?? 0.35)) {
    if (nextStats[opt.bonusStat] < 99) {
      nextStats[opt.bonusStat] = clamp(nextStats[opt.bonusStat] + 1, 30, 99);
      gainedStat = { stat: opt.bonusStat, amount: 1 };
    }
  }

  const nextOvr = gainedStat ? calculateOvr(nextStats, player.primaryPos) : player.ovr;
  const nextMorale = clamp(player.morale + opt.moraleDelta, 10, 100);
  const nextFatigue = clamp(player.fatigue + opt.fatigueDelta, 0, 100);
  const nextTeammate = clamp((player.teammateRelation ?? 75) + opt.teammateDelta, 0, 100);
  const nextReputation = clamp((player.reputation ?? 40) + opt.reputationDelta, 0, 100);
  const nextManagerRel = clamp((contract.managerRelation ?? 75) + opt.managerDelta, 0, 100);
  const nextBoardRel = clamp((contract.boardRelation ?? 75) + opt.boardDelta, 0, 100);
  const moneyDelta = opt.moneyDelta ?? 0;

  const bondDeltaApplied = opt.bondDelta ?? (target.targetTeammateId ? opt.teammateDelta : 0);
  let nextSquad = save.clubSquad ?? [];
  if (target.targetTeammateId && bondDeltaApplied !== 0) {
    nextSquad = nextSquad.map((mate) =>
      mate.id === target.targetTeammateId
        ? { ...mate, bond: clamp((mate.bond ?? 65) + bondDeltaApplied, 5, 100) }
        : mate
    );
  } else if (opt.teammateDelta !== 0 && nextSquad.length > 0) {
    const starterShift = Math.round(opt.teammateDelta * 0.5);
    if (starterShift !== 0) {
      nextSquad = nextSquad.map((mate) =>
        mate.isStarter ? { ...mate, bond: clamp((mate.bond ?? 65) + starterShift, 5, 100) } : mate
      );
    }
  }

  const outcome: OffPitchOutcome = {
    chosenOptionId: opt.id,
    chosenLabel: opt.label,
    summaryText: opt.resultText,
    moraleDelta: opt.moraleDelta,
    fatigueDelta: opt.fatigueDelta,
    teammateDelta: opt.teammateDelta,
    bondDelta: bondDeltaApplied !== 0 ? bondDeltaApplied : undefined,
    targetTeammateName: target.targetTeammateName,
    managerDelta: opt.managerDelta,
    boardDelta: opt.boardDelta,
    reputationDelta: opt.reputationDelta,
    moneyDelta,
    gainedStat,
  };

  const updatedEvents = events.map((ev) => (ev.id === eventId ? { ...ev, outcome } : ev));

  const logText = gainedStat
    ? `${target.dayLabel}: ${target.title} — ${opt.label} (${gainedStat.stat.toUpperCase()} +1)`
    : `${target.dayLabel}: ${target.title} — ${opt.label}`;

  const nextSave = evaluateObjectiveProgress(
    {
      ...save,
      player: {
        ...player,
        stats: nextStats,
        ovr: nextOvr,
        morale: nextMorale,
        fatigue: nextFatigue,
        teammateRelation: nextTeammate,
        reputation: nextReputation,
      },
      contract: {
        ...contract,
        managerRelation: nextManagerRel,
        boardRelation: nextBoardRel,
      },
      clubSquad: nextSquad,
      bankBalance: Math.max(0, save.bankBalance + moneyDelta),
      weeklyEvents: updatedEvents,
      careerLogs: [
        {
          id: `off_${save.season}_${save.week}_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'TRAINING' as const,
          text: logText,
        },
        ...save.careerLogs,
      ].slice(0, 60),
    },
    { kind: 'OFF_PITCH' }
  );

  return { nextSave, outcome };
}

export function processTransferRequest(
  save: CareerSave,
  mode: 'request' | 'list',
  reason: TransferReason
): { nextSave: CareerSave; approved: boolean; verdictMessage: string } {
  const { player, contract } = save;
  const avgRating =
    player.seasonRatings.length > 0
      ? player.seasonRatings.reduce((a, b) => a + b, 0) / player.seasonRatings.length
      : 6.9;

  const isKeyOrHotForm = contract.role === 'Key Player' || avgRating >= 7.25;
  const longContract = contract.yearsLeft >= 2;
  const currentManagerRel = contract.managerRelation ?? 75;
  const currentBoardRel = contract.boardRelation ?? 75;

  // Higher chance of rejection/high valuation when contract has 2+ years left & player is vital
  const rejectChance =
    mode === 'request'
      ? (longContract ? 0.38 : 0.1) + (isKeyOrHotForm ? 0.25 : 0) - (currentBoardRel < 45 ? 0.2 : 0)
      : (longContract ? 0.22 : 0.05) + (isKeyOrHotForm ? 0.18 : 0);

  const rejected = Math.random() < Math.max(0.08, Math.min(0.78, rejectChance));

  const managerPenalty = mode === 'request' ? (rejected ? 18 : 11) : rejected ? 12 : 7;
  const boardPenalty = mode === 'request' ? (rejected ? 16 : 9) : rejected ? 10 : 6;

  const nextManagerRel = clamp(currentManagerRel - managerPenalty, 5, 100);
  const nextBoardRel = clamp(currentBoardRel - boardPenalty, 5, 100);

  if (rejected) {
    const inflatedClause = Math.round((contract.releaseClause * 1.25) / 1000) * 1000;
    const verdictMessage = longContract
      ? `บอร์ดบริหารปฏิเสธคำขอย้ายทีม! เนื่องจากสัญญายังเหลือ ${contract.yearsLeft} ปี และคุณเป็นกำลังหลักของทีม (ปรับค่าตัวประเมินเป็น €${inflatedClause.toLocaleString()})`
      : `บอร์ดบริหารยังไม่ยอมปล่อยตัวในราคาถูก แต่เปิดช่องให้สโมสรอื่นยื่นซื้อด้วยค่าตัวสูงขึ้น`;

    // Still generate 1-2 high-fee offers only if a rich club is willing to pay inflated fee
    const updatedSave: CareerSave = {
      ...save,
      player: {
        ...player,
        morale: clamp(player.morale - 11, 15, 100),
      },
      contract: {
        ...contract,
        releaseClause: inflatedClause,
        transferRequested: false,
        transferListed: false,
        requestReason: reason,
        managerRelation: nextManagerRel,
        boardRelation: nextBoardRel,
        lastRequestVerdict: verdictMessage,
      },
      careerLogs: [
        {
          id: `req_rej_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'TRANSFER' as const,
          text: `บอร์ดปฏิเสธคำขอย้ายทีม (${reason}) — ความสัมพันธ์ผู้จัดการทีมลดลงเหลือ ${nextManagerRel}/100`,
        },
        ...save.careerLogs,
      ].slice(0, 60),
    };
    return { nextSave: updatedSave, approved: false, verdictMessage };
  }

  const verdictMessage =
    mode === 'request'
      ? `บอร์ดบริหารอนุมัติคำขอย้ายทีม (${reason}) และเปิดรับข้อเสนอจากสโมสรที่สนใจแล้ว`
      : `สโมสรนำชื่อคุณขึ้นบัญชีย้ายทีม (Transfer Listed) พร้อมลดค่าตัวเพื่อเร่งการเจรจา`;

  const draftSave: CareerSave = {
    ...save,
    transferWindowOpen: true,
    player: {
      ...player,
      morale: clamp(player.morale - 4, 20, 100),
    },
    contract: {
      ...contract,
      transferRequested: mode === 'request' ? true : contract.transferRequested,
      transferListed: mode === 'list' ? true : contract.transferListed,
      requestReason: reason,
      managerRelation: nextManagerRel,
      boardRelation: nextBoardRel,
      lastRequestVerdict: verdictMessage,
    },
  };

  const offers = generateTransferOffers(draftSave, reason);
  const finalSave: CareerSave = {
    ...draftSave,
    pendingOffers: offers,
    careerLogs: [
      {
        id: `req_ok_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TRANSFER' as const,
        text: `${mode === 'request' ? 'ขอย้ายทีมสำเร็จ' : 'ขึ้นบัญชีย้ายทีม'} (${reason}) — ได้รับ ${offers.length} ข้อเสนอใหม่`,
      },
      ...save.careerLogs,
    ].slice(0, 60),
  };

  return { nextSave: finalSave, approved: true, verdictMessage };
}

function buildOfferForClub(save: CareerSave, club: Club, reason?: TransferReason, idx = 0): TransferOffer {
  const { player, contract } = save;
  const league = getLeagueById(club.leagueId);
  const workPermit = evaluateWorkPermit(
    player.nationalityCode,
    player.ovr,
    contract.leagueId,
    league,
    club.foreignSlotsUsed
  );

  const role: SquadRole =
    player.ovr >= club.prestige + 4
      ? 'Key Player'
      : player.ovr >= club.prestige - 4
      ? 'Rotation'
      : 'Prospect';

  const wageBase =
    league.avgWeeklyWage *
    club.wageBudgetTier *
    (role === 'Key Player' ? 1.25 : role === 'Rotation' ? 0.95 : 0.72);
  const reasonWageBoost = reason === 'ค่าเหนื่อยไม่พอใจ' ? 1.22 : 1.0;
  const wageWeekly = Math.max(900, Math.round((wageBase * reasonWageBoost) / 50) * 50);
  const appearanceBonus = Math.max(150, Math.round((wageWeekly * 0.14) / 50) * 50);
  const goalBonus = Math.max(200, Math.round((wageWeekly * 0.2) / 50) * 50);
  const contractYears = player.age <= 22 ? 4 : 3;
  const transferFee =
    Math.round((contract.releaseClause * (contract.transferListed ? 0.65 : 0.92)) / 1000) * 1000;
  const releaseClause = Math.round((wageWeekly * 52 * 5.2) / 1000) * 1000;
  const signingBonus = Math.round((wageWeekly * 6) / 100) * 100;

  const pitchNote =
    role === 'Key Player'
      ? `การันตีตัวจริงแกนหลักในแผนการเล่นของ ${club.name}`
      : role === 'Rotation'
      ? `โอกาสหมุนเวียนลงสนามสม่ำเสมอใน ${league.name}`
      : `โปรเจกต์ปั้นดาวรุ่งระยะยาวพร้อมค่าฉีกสัญญาชัดเจน`;

  return {
    id: `offer_${club.id}_${Date.now()}_${idx}`,
    clubId: club.id,
    leagueId: league.id,
    wageWeekly,
    appearanceBonus,
    goalBonus,
    contractYears,
    role,
    signingBonus,
    releaseClause,
    transferFee,
    workPermit,
    pitchNote,
    negotiationStatus: 'initial',
    negotiationRound: 1,
    clubPatience: 88,
    maxWageCeiling: Math.round((wageWeekly * (1.28 + (player.ovr >= club.prestige ? 0.14 : 0.04))) / 50) * 50,
  };
}

export function generateTransferOffers(save: CareerSave, reason?: TransferReason): TransferOffer[] {
  const { player, contract } = save;
  const currentClub = getClubById(contract.clubId);
  const currentLeague = getLeagueById(contract.leagueId);
  const avgRating =
    player.seasonRatings.length > 0
      ? player.seasonRatings.reduce((a, b) => a + b, 0) / player.seasonRatings.length
      : 6.9;
  const formBonus = (avgRating - 6.8) * 5;
  const effectiveRating = player.ovr + formBonus;

  // Career ladder: reward Tier 2 performers with Tier 1 stepping-stone leagues, and Tier 1 stars with top global leagues
  const candidates = CLUBS.filter((c) => {
    if (c.id === currentClub.id) return false;
    const targetLeague = getLeagueById(c.leagueId);
    const diff = c.prestige - effectiveRating;

    // Prevent instant unrealistic jump from Tier 2 (<56) directly to Elite 90+ clubs unless OVR is high
    if (currentLeague.tier === 2 && targetLeague.prestige >= 88 && player.ovr < 75) {
      return false;
    }

    if (reason === 'อยากลุ้นแชมป์ระดับสูง') return diff >= -2 && diff <= 14;
    if (reason === 'อยากย้ายไปท้าทายลีกใหม่') return c.leagueId !== currentLeague.id && diff >= -8 && diff <= 12;
    if (reason === 'ต้องการลงเล่นมากขึ้น') return diff >= -12 && diff <= 4;
    return diff >= -9 && diff <= 11;
  });

  const picked: Club[] = [];
  const pickedIds = new Set<string>();
  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  for (const club of shuffled) {
    if (picked.length >= 4) break;
    if (pickedIds.has(club.id)) continue;
    if (!picked.some((p) => p.leagueId === club.leagueId) || picked.length >= 2) {
      pickedIds.add(club.id);
      picked.push(club);
    }
  }

  if (picked.length === 0) {
    const fallback = CLUBS.filter((c) => c.id !== currentClub.id && !pickedIds.has(c.id)).slice(0, 3);
    for (const club of fallback) {
      if (!pickedIds.has(club.id)) {
        pickedIds.add(club.id);
        picked.push(club);
      }
    }
  }

  return picked.map((club, idx) => buildOfferForClub(save, club, reason, idx));
}

export function createDirectClubOffer(save: CareerSave, club: Club): TransferOffer {
  return buildOfferForClub(save, club, save.contract.requestReason, 99);
}

export function negotiateOffer(
  offer: TransferOffer,
  proposal: NegotiationProposal,
  playerOvr: number
): TransferOffer {
  if (offer.negotiationStatus === 'walked_away' || offer.negotiationStatus === 'accepted') {
    return offer;
  }

  const club = getClubById(offer.clubId);
  const roleRank = (r: SquadRole) => (r === 'Key Player' ? 3 : r === 'Rotation' ? 2 : 1);

  const wageRatio = proposal.wageWeekly / Math.max(500, offer.maxWageCeiling);
  const bonusRatio =
    (proposal.appearanceBonus + proposal.goalBonus) /
    Math.max(300, offer.appearanceBonus + offer.goalBonus);

  const roleTooGreedy =
    roleRank(proposal.role) > roleRank(offer.role) && playerOvr < club.prestige - 2;
  const yearsDelta = Math.abs(proposal.contractYears - offer.contractYears);

  // Compute greed penalty against club patience
  const demandScore =
    (wageRatio - 0.85) * 65 +
    (bonusRatio - 1) * 18 +
    (roleTooGreedy ? 24 : roleRank(proposal.role) > roleRank(offer.role) ? 10 : 0) +
    yearsDelta * 4;

  const patienceDrop = Math.max(12, Math.round(18 + Math.max(0, demandScore * 0.6)));
  const nextPatience = clamp(offer.clubPatience - patienceDrop, 0, 100);

  // Instant walk away if extremely greedy or out of patience
  if (wageRatio > 1.35 || bonusRatio > 2.2 || nextPatience <= 0 || offer.negotiationRound >= 4) {
    return {
      ...offer,
      negotiationStatus: 'walked_away',
      clubPatience: 0,
      clubFeedback: `${club.name} ยุติการเจรจาและถอนข้อเสนอ เนื่องจากเงื่อนไขค่าเหนื่อย/บทบาทเกินเพดานงบประมาณของสโมสร`,
    };
  }

  // Accepted if within ceiling and role is reasonable
  if (wageRatio <= 1.0 && bonusRatio <= 1.35 && !roleTooGreedy) {
    return {
      ...offer,
      wageWeekly: proposal.wageWeekly,
      appearanceBonus: proposal.appearanceBonus,
      goalBonus: proposal.goalBonus,
      contractYears: proposal.contractYears,
      role: proposal.role,
      releaseClause: Math.round((proposal.wageWeekly * 52 * 5.2) / 1000) * 1000,
      negotiationStatus: 'accepted',
      clubPatience: nextPatience,
      clubFeedback: `${club.name} ตอบรับข้อเสนอของคุณครบทุกเงื่อนไข! พร้อมเซ็นสัญญาได้ทันที`,
    };
  }

  // Counter-offer halfway between original offer and user's demand capped by maxWageCeiling
  const counteredWage = Math.min(
    offer.maxWageCeiling,
    Math.round(((offer.wageWeekly + proposal.wageWeekly) / 2) / 50) * 50
  );
  const counteredAppBonus = Math.min(
    Math.round((offer.appearanceBonus * 1.45) / 50) * 50,
    Math.round(((offer.appearanceBonus + proposal.appearanceBonus) / 2) / 50) * 50
  );
  const counteredGoalBonus = Math.min(
    Math.round((offer.goalBonus * 1.45) / 50) * 50,
    Math.round(((offer.goalBonus + proposal.goalBonus) / 2) / 50) * 50
  );
  const counteredRole = roleTooGreedy ? offer.role : proposal.role;
  const counteredYears = clamp(proposal.contractYears, 1, 5);

  const feedbackParts: string[] = [];
  if (wageRatio > 1.0) {
    feedbackParts.push(`ปรับค่าเหนื่อยสูงสุดได้ถึง €${counteredWage.toLocaleString()}/สัปดาห์`);
  }
  if (roleTooGreedy) {
    feedbackParts.push(`ยังไม่สามารถการันตีบทบาท ${proposal.role} ได้`);
  }
  if (bonusRatio > 1.35) {
    feedbackParts.push(`ขอปรับเพดานโบนัสลงสนาม/ยิงประตูลงเล็กน้อย`);
  }

  return {
    ...offer,
    wageWeekly: counteredWage,
    appearanceBonus: counteredAppBonus,
    goalBonus: counteredGoalBonus,
    contractYears: counteredYears,
    role: counteredRole,
    releaseClause: Math.round((counteredWage * 52 * 5.2) / 1000) * 1000,
    negotiationStatus: 'countered',
    negotiationRound: offer.negotiationRound + 1,
    clubPatience: nextPatience,
    clubFeedback:
      feedbackParts.length > 0
        ? `${club.name} ยื่นข้อเสนอกลับมา: ${feedbackParts.join(' · ')}`
        : `${club.name} ปรับปรุงข้อเสนอใหม่ให้ใกล้เคียงความต้องการของคุณ`,
  };
}

export function acceptTransferOffer(save: CareerSave, offer: TransferOffer): CareerSave {
  const club = getClubById(offer.clubId);
  const league = getLeagueById(offer.leagueId);
  const newLog: CareerLogEntry = {
    id: `tr_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'TRANSFER',
    text: `เซ็นสัญญาย้ายร่วมทีม ${club.name} (${league.name}) สัญญา ${offer.contractYears} ปี · ค่าเหนื่อย €${offer.wageWeekly.toLocaleString()}/สัปดาห์`,
  };

  const nextPlayer: PlayerProfile = {
    ...save.player,
    morale: clamp(save.player.morale + 14, 0, 100),
    avatar: {
      ...save.player.avatar,
      kitPrimary: club.primaryColor,
      kitSecondary: club.secondaryColor,
      kitPattern: club.kitPattern,
    },
  };
  const newStartingChance = calculateStartingChance(save.player.ovr, club.prestige, offer.role, 80);
  const newSquad = generateClubSquad(club.id, nextPlayer, newStartingChance);

  const transferredSave: CareerSave = {
    ...save,
    player: nextPlayer,
    contract: {
      clubId: club.id,
      leagueId: league.id,
      wageWeekly: offer.wageWeekly,
      appearanceBonus: offer.appearanceBonus,
      goalBonus: offer.goalBonus,
      yearsLeft: offer.contractYears,
      role: offer.role,
      releaseClause: offer.releaseClause,
      transferListed: false,
      transferRequested: false,
      managerRelation: 80,
      boardRelation: 80,
    },
    pendingOffers: [],
    bankBalance: save.bankBalance + offer.signingBonus,
    careerLogs: [newLog, ...save.careerLogs].slice(0, 60),
    clubSquad: newSquad,
    weeklyBondUsed: false,
  };

  return {
    ...transferredSave,
    weeklyEvents: generateWeeklyOffPitchEvents(transferredSave),
  };
}

export const LIFESTYLE_SHOP_ITEMS: LifestyleShopItem[] = [
  {
    id: 'cryo_session',
    category: 'recovery',
    name: 'ไครโอเธอราพีฟื้นฟูกล้ามเนื้อ',
    subtitle: 'เข้าห้องบำบัดความเย็นเฉียบพลัน ลดอาการล้าสะสมอย่างรวดเร็วหลังเกมหนัก',
    price: 1800,
    effectSummary: 'ความล้า -18% · ขวัญกำลังใจ +3',
    fatigueDelta: -18,
    moraleDelta: 3,
  },
  {
    id: 'private_physio',
    category: 'recovery',
    name: 'นักกายภาพบำบัดส่วนตัว',
    subtitle: 'คอร์สนวดคลายพังผืดและฟื้นฟูระดับมืออาชีพ ช่วยร่นระยะเวลาพักรักษาอาการบาดเจ็บ',
    price: 4200,
    effectSummary: 'ความล้า -32% · ขวัญ +6 · ลดเวลาพักเจ็บ 1 สัปดาห์',
    fatigueDelta: -32,
    moraleDelta: 6,
    injuryWeeksDelta: -1,
  },
  {
    id: 'nutrition_pack',
    category: 'training',
    name: 'โปรโภชนาการ & สปอร์ตซายน์',
    subtitle: 'อาหารเสริมเฉพาะทางและแผนฟื้นพลังงานสำหรับการฝึกซ้อมทักษะครั้งถัดไป',
    price: 2500,
    effectSummary: 'การซ้อมทักษะถัดไป +1 พลังพิเศษ · ความล้าจากการซ้อม -4% · ขวัญ +3',
    moraleDelta: 3,
    grantTrainingBoost: true,
  },
  {
    id: 'injury_shield',
    category: 'training',
    name: 'โปรแกรมป้องกันบาดเจ็บ (Prehab)',
    subtitle: 'วอร์มอัพเฉพาะจุดและเทปพยุงกล้ามเนื้อ ลดโอกาสเจ็บระหว่างฝึกซ้อมหนักถึง 75%',
    price: 3200,
    effectSummary: 'ลดเสี่ยงบาดเจ็บการซ้อมถัดไป 75% · ความล้า -6%',
    fatigueDelta: -6,
    grantInjuryShield: true,
  },
  {
    id: 'mental_coach',
    category: 'lifestyle',
    name: 'โค้ชจิตวิทยาการกีฬาส่วนตัว',
    subtitle: 'เซสชันเสริมสมาธิ รับมือแรงกดดันสื่อ และปลุกความมั่นใจก่อนเกมใหญ่',
    price: 2800,
    effectSummary: 'ขวัญกำลังใจ +14 · ชื่อเสียง +2',
    moraleDelta: 14,
    reputationDelta: 2,
  },
  {
    id: 'team_dinner',
    category: 'lifestyle',
    name: 'เลี้ยงมื้อค่ำกระชับมิตรห้องแต่งตัว',
    subtitle: 'เหมาปิดร้านอาหารต้อนรับเพื่อนร่วมทีมทั้งสโมสร สร้างสปิริตและภาพลักษณ์ผู้นำ',
    price: 5500,
    effectSummary: 'เพื่อนร่วมทีม +10 · ขวัญ +8 · ชื่อเสียง +4',
    teammateDelta: 10,
    moraleDelta: 8,
    reputationDelta: 4,
  },
];

export function purchaseLifestyleItem(
  save: CareerSave,
  itemId: string
): { ok: true; nextSave: CareerSave; result: ShopPurchaseResult } | { ok: false; error: string } {
  const item = LIFESTYLE_SHOP_ITEMS.find((entry) => entry.id === itemId);
  if (!item) {
    return { ok: false, error: 'ไม่พบรายการสินค้านี้ในร้านค้า' };
  }
  if (save.bankBalance < item.price) {
    return {
      ok: false,
      error: `ยอดเงินไม่เพียงพอ (ต้องการ €${item.price.toLocaleString()})`,
    };
  }

  const { player } = save;
  if (item.grantTrainingBoost && player.trainingBoostActive) {
    return {
      ok: false,
      error: 'คุณมีโปรโภชนาการพร้อมใช้งานสำหรับการซ้อมครั้งถัดไปแล้ว',
    };
  }
  if (item.grantInjuryShield && player.injuryShieldActive) {
    return {
      ok: false,
      error: 'คุณมีโปรแกรมป้องกันบาดเจ็บพร้อมใช้งานสำหรับการซ้อมครั้งถัดไปแล้ว',
    };
  }
  if (item.id === 'cryo_session' && player.fatigue === 0) {
    return {
      ok: false,
      error: 'ความฟิตของคุณเต็ม 100% อยู่แล้ว ไม่มีความล้าสะสม',
    };
  }
  if (item.id === 'private_physio' && player.fatigue === 0 && player.injuryWeeks === 0) {
    return {
      ok: false,
      error: 'ร่างกายฟิตสมบูรณ์ 100% และไม่มีอาการบาดเจ็บอยู่แล้ว',
    };
  }

  const nextFatigue = clamp(player.fatigue + (item.fatigueDelta ?? 0), 0, 100);
  const nextMorale = clamp(player.morale + (item.moraleDelta ?? 0), 10, 100);
  const nextReputation = clamp((player.reputation ?? 40) + (item.reputationDelta ?? 0), 0, 100);
  const nextTeammate = clamp((player.teammateRelation ?? 75) + (item.teammateDelta ?? 0), 0, 100);
  const nextInjuryWeeks = Math.max(0, player.injuryWeeks + (item.injuryWeeksDelta ?? 0));

  const fatigueDelta = nextFatigue - player.fatigue;
  const moraleDelta = nextMorale - player.morale;
  const reputationDelta = nextReputation - (player.reputation ?? 40);
  const teammateDelta = nextTeammate - (player.teammateRelation ?? 75);
  const injuryWeeksDelta = nextInjuryWeeks - player.injuryWeeks;

  const activatedBoost = Boolean(item.grantTrainingBoost);
  const activatedShield = Boolean(item.grantInjuryShield);

  const nextPlayer: PlayerProfile = {
    ...player,
    fatigue: nextFatigue,
    morale: nextMorale,
    reputation: nextReputation,
    teammateRelation: nextTeammate,
    injuryWeeks: nextInjuryWeeks,
    trainingBoostActive: activatedBoost ? true : player.trainingBoostActive,
    injuryShieldActive: activatedShield ? true : player.injuryShieldActive,
  };

  const logEntry: CareerLogEntry = {
    id: `shop_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'TRAINING',
    text: `ใช้จ่าย €${item.price.toLocaleString()} ซื้อ "${item.name}" (${item.effectSummary})`,
  };

  const nextSquad =
    item.id === 'team_dinner' && save.clubSquad
      ? save.clubSquad.map((mate) => ({
          ...mate,
          bond: clamp((mate.bond ?? 65) + 7, 5, 100),
        }))
      : save.clubSquad;

  const nextSave = evaluateObjectiveProgress(
    {
      ...save,
      player: nextPlayer,
      clubSquad: nextSquad,
      bankBalance: save.bankBalance - item.price,
      careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
    },
    { kind: 'OFF_PITCH' }
  );

  return {
    ok: true,
    nextSave,
    result: {
      item,
      moraleDelta,
      fatigueDelta,
      reputationDelta,
      teammateDelta,
      injuryWeeksDelta,
      activatedBoost,
      activatedShield,
      message: `เปิดใช้งาน "${item.name}" สำเร็จ!`,
    },
  };
}

export function generatePostMatchInterview(save: CareerSave, match: MatchResult): PostMatchInterview {
  const club = getClubById(match.clubId);
  const opp = getClubById(match.opponentId);
  const scoreline = `${club.name} ${match.teamScore} - ${match.opponentScore} ${opp.name}`;

  let matchTone: PostMatchInterview['matchTone'];
  if (match.rating === 0) {
    matchTone = 'sideline';
  } else if (match.teamScore > match.opponentScore) {
    matchTone =
      match.motm || match.playerGoals >= 2 || match.rating >= 8.0 ? 'win_star' : 'win';
  } else if (match.teamScore === match.opponentScore) {
    matchTone = 'draw';
  } else {
    matchTone = 'loss';
  }

  let reporterLabel = 'นักข่าวสนามหลังจบเกม (Mixed Zone)';
  let question = '';
  let options: [PostMatchInterviewOption, PostMatchInterviewOption, PostMatchInterviewOption];

  if (matchTone === 'win_star') {
    reporterLabel = 'ผู้สื่อข่าวถ่ายทอดสด (Man of the Match Desk)';
    question = `${save.player.name}! ฟอร์มระดับ ${match.rating.toFixed(1)} และผลงาน ${
      match.playerGoals > 0 ? `ยิง ${match.playerGoals} ประตู` : 'ช่วยทีมคว้าชัย'
    } เหนือ ${opp.name} คุณมองฟอร์มของตัวเองวันนี้อย่างไร?`;
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · เน้นทีมเวิร์ก',
        quote: `ชัยชนะวันนี้เป็นของเพื่อนร่วมทีมทุกคนครับ ผมแค่ทำหน้าที่ตามแท็กติกโค้ชให้ดีที่สุด`,
        effectHint: 'เพื่อน +5 · ผจก. +4 · ขวัญ +3 · ล้า -2%',
        moraleDelta: 3,
        fatigueDelta: -2,
        reputationDelta: 2,
        managerDelta: 4,
        boardDelta: 2,
        teammateDelta: 5,
        responseText: 'ห้องแต่งตัวและสตาฟฟ์โค้ชปลื้มกับความถ่อมตัวของคุณ บรรยากาศในทีมยอดเยี่ยมมาก',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ส่งสารท้าทาย',
        quote: `ผมซ้อมหนักเพื่อจังหวะแบบนี้โดยเฉพาะ และนี่เป็นแค่จุดเริ่มต้น คู่แข่งรายต่อไปเตรียมรับมือไว้ได้เลย`,
        effectHint: 'ชื่อเสียง +7 · ขวัญ +6 · บอร์ด +3 · ล้า +2%',
        moraleDelta: 6,
        fatigueDelta: 2,
        reputationDelta: 7,
        managerDelta: 0,
        boardDelta: 3,
        teammateDelta: -1,
        responseText: 'คำพูดสุดมั่นใจของคุณขึ้นพาดหัวข่าวหน้าหนึ่งทันที แฟนบอลและสื่อจับตามองคุณหนักขึ้น',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `เสียงเชียร์จากอัฒจันทร์พาเราผ่านเกมนี้ไปได้! ขอบคุณแฟน ${club.name} ที่ส่งพลังให้เราตลอด 90 นาที`,
        effectHint: 'ขวัญ +5 · ชื่อเสียง +4 · บอร์ด +4 · เพื่อน +2',
        moraleDelta: 5,
        fatigueDelta: 1,
        reputationDelta: 4,
        managerDelta: 2,
        boardDelta: 4,
        teammateDelta: 2,
        responseText: 'แฟนบอลส่งเสียงเฮกึกก้อง บอร์ดบริหารพอใจกับความเชื่อมโยงระหว่างคุณกับกองเชียร์',
      },
    ];
  } else if (matchTone === 'win') {
    reporterLabel = 'ผู้สื่อข่าวหลังเกมลีก (Post-Match Flash)';
    question = `ยินดีกับ 3 แต้มเหนือ ${opp.name} (${match.teamScore}-${match.opponentScore}) ด้วยครับ อะไรคือจุดเปลี่ยนที่ทำให้ ${club.name} เก็บชัยได้สำเร็จ?`;
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · เน้นแท็กติก',
        quote: `เกมรับและความมีวินัยของทุกคนคือหัวใจสำคัญ เราต้องรีบฟื้นฟูร่างกายเพื่อพร้อมสำหรับสัปดาห์หน้า`,
        effectHint: 'ผจก. +4 · เพื่อน +4 · ขวัญ +2 · ล้า -3%',
        moraleDelta: 2,
        fatigueDelta: -3,
        reputationDelta: 1,
        managerDelta: 4,
        boardDelta: 2,
        teammateDelta: 4,
        responseText: 'ผู้จัดการทีมพยักหน้าเห็นด้วยกับความเป็นมืออาชีพและความมีวินัยของคุณ',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ย้ำมาตรฐานทีม',
        quote: `เรารู้ศักยภาพของทีมดีว่าเหนือกว่า และเรายังยกระดับเกมรุกให้ดุดันกว่านี้ได้อีกแน่นอน`,
        effectHint: 'ชื่อเสียง +5 · ขวัญ +4 · ล้า +2%',
        moraleDelta: 4,
        fatigueDelta: 2,
        reputationDelta: 5,
        managerDelta: 1,
        boardDelta: 2,
        teammateDelta: 0,
        responseText: 'สื่อกีฬาชื่นชมทัศนคติของผู้ชนะที่ไม่เคยหยุดพัฒนาตัวเอง',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `3 แต้มนี้ขอมอบให้แฟนบอลทุกคน เราจะเดินหน้าเก็บชัยชนะต่อเนื่องไปด้วยกัน!`,
        effectHint: 'ขวัญ +5 · เพื่อน +3 · ชื่อเสียง +3 · บอร์ด +3',
        moraleDelta: 5,
        fatigueDelta: 1,
        reputationDelta: 3,
        managerDelta: 2,
        boardDelta: 3,
        teammateDelta: 3,
        responseText: 'ข้อความปลุกใจสร้างความฮึกเหิมทั้งในห้องแต่งตัวและบนโลกออนไลน์',
      },
    ];
  } else if (matchTone === 'draw') {
    reporterLabel = 'นักข่าวประจำสโมสร (Press Room)';
    question = `ผลเสมอ ${match.teamScore}-${match.opponentScore} กับ ${opp.name} วันนี้ คุณรู้สึกเสียดาย 2 แต้มที่หลุดมือไปหรือพอใจกับ 1 คะแนน?`;
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · มองแง่บวก',
        quote: `${opp.name} เล่นได้รัดกุมมาก การไม่แพ้ในเกมแบบนี้ยังเป็นคะแนนสำคัญ เราจะกลับไปปรับรายละเอียดในสนามซ้อม`,
        effectHint: 'ผจก. +3 · เพื่อน +3 · ขวัญ +2 · ล้า -3%',
        moraleDelta: 2,
        fatigueDelta: -3,
        reputationDelta: 1,
        managerDelta: 3,
        boardDelta: 1,
        teammateDelta: 3,
        responseText: 'คำตอบที่สุขุมช่วยลดความตึงเครียดหลังเกมและช่วยให้ทีมเดินหน้าต่ออย่างสงบ',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ประกาศแก้ตัว',
        quote: `พูดตามตรงผมไม่พอใจกับ 1 แต้ม นัดหน้าผมจะพาทีมกลับมาเก็บ 3 แต้มเต็มให้ได้`,
        effectHint: 'ชื่อเสียง +4 · ขวัญ +3 · ผจก. -1 · ล้า +3%',
        moraleDelta: 3,
        fatigueDelta: 3,
        reputationDelta: 4,
        managerDelta: -1,
        boardDelta: 2,
        teammateDelta: 0,
        responseText: 'ความกระหายชัยชนะของคุณถูกใจสื่อและแฟนบอล แม้โค้ชจะมองว่ากดดันตัวเองมากไปนิด',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `ยังมีอีกหลายเกมให้สู้! ขอบคุณกองเชียร์ที่อยู่เคียงข้าง นัดหน้าเราขอเสียงเชียร์ให้ดังกว่าเดิม`,
        effectHint: 'ขวัญ +4 · เพื่อน +2 · บอร์ด +2 · ชื่อเสียง +2',
        moraleDelta: 4,
        fatigueDelta: 1,
        reputationDelta: 2,
        managerDelta: 2,
        boardDelta: 2,
        teammateDelta: 2,
        responseText: 'เสียงตอบรับจากแฟนบอลอบอุ่น ช่วยรักษาขวัญกำลังใจทีมก่อนสัปดาห์ถัดไป',
      },
    ];
  } else if (matchTone === 'loss') {
    reporterLabel = 'ผู้สื่อข่าวสายตรง (Post-Match Pressure)';
    question = `ความพ่ายแพ้ต่อ ${opp.name} (${match.teamScore}-${match.opponentScore}) สร้างความผิดหวังให้แฟนบอลพอสมควร คุณอยากฝากอะไรหลังจบเกมนี้?`;
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · ยอมรับความผิดพลาด',
        quote: `วันนี้เราทำได้ไม่ดีพอเอง ทั้งทีมต้องยอมรับความจริงและก้มหน้าทำงานหนักขึ้นเพื่อแก้ไขข้อผิดพลาด`,
        effectHint: 'ผจก. +4 · เพื่อน +4 · ขวัญ +1 · ล้า -2%',
        moraleDelta: 1,
        fatigueDelta: -2,
        reputationDelta: 2,
        managerDelta: 4,
        boardDelta: 1,
        teammateDelta: 4,
        responseText: 'การรับผิดชอบร่วมกันแบบมืออาชีพช่วยให้สปิริตในห้องแต่งตัวไม่แตกสลาย',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ท้าทายเสียงวิจารณ์',
        quote: `ฟุตบอลวัดกันที่ระยะยาว ใครที่สบประมาท ${club.name} วันนี้ รอดูฟอร์มของเราในนัดหน้าได้เลย`,
        effectHint: 'ชื่อเสียง +5 · ขวัญ +4 · ผจก. -2 · ล้า +4%',
        moraleDelta: 4,
        fatigueDelta: 4,
        reputationDelta: 5,
        managerDelta: -2,
        boardDelta: 1,
        teammateDelta: -1,
        responseText: 'คำท้าทายเรียกกระแสฮือฮาในสื่อ ช่วยปลุกไฟนักสู้ในตัวคุณแม้จะเพิ่มแรงกดดัน',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `เราเจ็บปวดไม่แพ้แฟนบอลทุกคนครับ ได้โปรดอย่าเพิ่งหมดศรัทธา พวกเราจะกลับมาแข็งแกร่งกว่าเดิมแน่นอน`,
        effectHint: 'ขวัญ +5 · เพื่อน +3 · บอร์ด +3 · ชื่อเสียง +3',
        moraleDelta: 5,
        fatigueDelta: 1,
        reputationDelta: 3,
        managerDelta: 2,
        boardDelta: 3,
        teammateDelta: 3,
        responseText: 'แฟนบอลซาบซึ้งในความจริงใจและกลับมาส่งกำลังใจให้สโมสรเดินหน้าต่อ',
      },
    ];
  } else {
    reporterLabel = 'นักข่าวหน้าทางออกสนาม (Mixed Zone)';
    question =
      save.player.injuryWeeks > 0
        ? `แม้เกมนี้ (${scoreline}) คุณจะยังลงสนามไม่ได้เพราะอาการบาดเจ็บ สภาพร่างกายและความพร้อมตอนนี้เป็นอย่างไรบ้าง?`
        : `เกมนี้ (${scoreline}) คุณไม่ได้โอกาสลงสนามเลย รู้สึกอย่างไรกับสถานการณ์ในทีมตอนนี้?`;
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · เคารพการตัดสินใจ',
        quote: `ผมเคารพการตัดสินใจของโค้ชและทีมแพทย์เสมอ ตอนนี้ขอโฟกัสกับการฟื้นตัวและสนับสนุนเพื่อนเต็มที่`,
        effectHint: 'ผจก. +5 · เพื่อน +4 · ขวัญ +2 · ล้า -3%',
        moraleDelta: 2,
        fatigueDelta: -3,
        reputationDelta: 1,
        managerDelta: 5,
        boardDelta: 2,
        teammateDelta: 4,
        responseText: 'ทัศนคติที่น่านับถือช่วยฟื้นความสัมพันธ์กับผู้จัดการทีมได้อย่างดี',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · กระหายลงสนาม',
        quote: `ผมมั่นใจในฝีเท้าของตัวเองและพร้อมจะทวงตำแหน่งตัวจริงกลับมาทันทีที่ได้รับโอกาส`,
        effectHint: 'ชื่อเสียง +4 · ขวัญ +4 · ผจก. -1 · ล้า +2%',
        moraleDelta: 4,
        fatigueDelta: 2,
        reputationDelta: 4,
        managerDelta: -1,
        boardDelta: 1,
        teammateDelta: 0,
        responseText: 'สื่อจับตาดูความกระหายในการลงเล่นของคุณเพื่อรอพิสูจน์ตัวในเกมหน้า',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `ขอบคุณทุกข้อความที่ส่งมาให้กำลังใจครับ ผมจะรีบกลับมาสร้างความสุขให้แฟนบอลในสนามเร็วๆ นี้`,
        effectHint: 'ขวัญ +5 · ชื่อเสียง +3 · บอร์ด +2',
        moraleDelta: 5,
        fatigueDelta: 0,
        reputationDelta: 3,
        managerDelta: 2,
        boardDelta: 2,
        teammateDelta: 2,
        responseText: 'กำลังใจจากแฟนบอลช่วยเติมพลังใจให้คุณกลับมาฟิตซ้อมได้อย่างมุ่งมั่น',
      },
    ];
  }

  return {
    id: `iv_${match.season}_${match.week}_${Date.now()}`,
    season: match.season,
    week: match.week,
    matchHeadline: scoreline,
    matchTone,
    reporterLabel,
    question,
    options,
  };
}

export function resolvePostMatchInterview(
  save: CareerSave,
  optionId: string
): { nextSave: CareerSave; outcome: PostMatchInterviewOutcome } {
  const interview = save.pendingInterview;
  if (!interview || interview.outcome) {
    const fallback: PostMatchInterviewOutcome = interview?.outcome ?? {
      chosenOptionId: optionId,
      styleLabel: '-',
      quote: '-',
      summaryText: 'ดำเนินการสัมภาษณ์แล้ว',
      moraleDelta: 0,
      fatigueDelta: 0,
      reputationDelta: 0,
      managerDelta: 0,
      boardDelta: 0,
      teammateDelta: 0,
    };
    return { nextSave: save, outcome: fallback };
  }

  const chosen = interview.options.find((o) => o.id === optionId) ?? interview.options[0];
  const { player, contract } = save;

  const nextMorale = clamp(player.morale + chosen.moraleDelta, 10, 100);
  const nextFatigue = clamp(player.fatigue + chosen.fatigueDelta, 0, 100);
  const nextReputation = clamp((player.reputation ?? 40) + chosen.reputationDelta, 0, 100);
  const nextTeammate = clamp((player.teammateRelation ?? 75) + chosen.teammateDelta, 0, 100);
  const nextManager = clamp((contract.managerRelation ?? 75) + chosen.managerDelta, 0, 100);
  const nextBoard = clamp((contract.boardRelation ?? 75) + chosen.boardDelta, 0, 100);

  const outcome: PostMatchInterviewOutcome = {
    chosenOptionId: chosen.id,
    styleLabel: chosen.styleLabel,
    quote: chosen.quote,
    summaryText: chosen.responseText,
    moraleDelta: nextMorale - player.morale,
    fatigueDelta: nextFatigue - player.fatigue,
    reputationDelta: nextReputation - (player.reputation ?? 40),
    managerDelta: nextManager - (contract.managerRelation ?? 75),
    boardDelta: nextBoard - (contract.boardRelation ?? 75),
    teammateDelta: nextTeammate - (player.teammateRelation ?? 75),
  };

  const logEntry: CareerLogEntry = {
    id: `iv_log_${interview.season}_${interview.week}_${Date.now()}`,
    season: interview.season,
    week: interview.week,
    type: 'MATCH',
    text: `สัมภาษณ์หลังเกม (${chosen.styleLabel}): "${chosen.quote}"`,
  };

  const nextSave = evaluateObjectiveProgress(
    {
      ...save,
      player: {
        ...player,
        morale: nextMorale,
        fatigue: nextFatigue,
        reputation: nextReputation,
        teammateRelation: nextTeammate,
      },
      contract: {
        ...contract,
        managerRelation: nextManager,
        boardRelation: nextBoard,
      },
      pendingInterview: {
        ...interview,
        outcome,
      },
      careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
    },
    { kind: 'OFF_PITCH' }
  );

  return { nextSave, outcome };
}

const DERBY_PAIR_LIST: [string, string][] = [
  ['eng_t1_mci', 'eng_t1_mun'],
  ['eng_t1_liv', 'eng_t1_mun'],
  ['eng_t1_liv', 'eng_t1_eve'],
  ['eng_t1_ars', 'eng_t1_tot'],
  ['eng_t1_ars', 'eng_t1_che'],
  ['eng_t1_che', 'eng_t1_tot'],
  ['eng_t1_whu', 'eng_t1_tot'],
  ['eng_t1_avl', 'eng_t1_wol'],
  ['eng_t2_lee', 'eng_t2_shu'],
  ['eng_t2_bur', 'eng_t2_bla'],
  ['esp_t1_rma', 'esp_t1_fcb'],
  ['esp_t1_rma', 'esp_t1_atm'],
  ['esp_t1_fcb', 'esp_t1_esp'],
  ['esp_t1_sev', 'esp_t1_bet'],
  ['esp_t1_ath', 'esp_t1_rso'],
  ['ger_t1_fcb', 'ger_t1_bvb'],
  ['ger_t1_fcb', 'ger_t1_b04'],
  ['ger_t1_b04', 'ger_t1_bmg'],
  ['ita_t1_int', 'ita_t1_acm'],
  ['ita_t1_int', 'ita_t1_juv'],
  ['ita_t1_rom', 'ita_t1_laz'],
  ['ita_t1_juv', 'ita_t1_tor'],
  ['fra_t1_psg', 'fra_t1_om'],
  ['fra_t1_ol', 'fra_t1_om'],
  ['fra_t1_nic', 'fra_t1_asm'],
  ['ned_t1_aja', 'ned_t1_fey'],
  ['ned_t1_psv', 'ned_t1_aja'],
  ['tha_t1_bur', 'tha_t1_mtu'],
  ['tha_t1_bur', 'tha_t1_bgp'],
  ['tha_t1_bku', 'tha_t1_prt'],
  ['tha_t1_bgp', 'tha_t1_prt'],
  ['jpn_t1_urw', 'jpn_t1_yfm'],
  ['jpn_t1_gam', 'jpn_t1_cer'],
  ['jpn_t1_kwf', 'jpn_t1_yfm'],
  ['jpn_t1_fct', 'jpn_t1_urw'],
  ['kor_t1_uls', 'kor_t1_poh'],
  ['kor_t1_jeo', 'kor_t1_uls'],
  ['kor_t1_seo', 'kor_t1_suw'],
  ['sau_t1_hil', 'sau_t1_nsr'],
  ['sau_t1_hil', 'sau_t1_itt'],
  ['sau_t1_itt', 'sau_t1_ahl'],
  ['bra_t1_fla', 'bra_t1_flu'],
  ['bra_t1_pal', 'bra_t1_cor'],
  ['bra_t1_int', 'bra_t1_gre'],
  ['bra_t1_cam', 'bra_t1_cru'],
  ['bra_t1_bot', 'bra_t1_fla'],
  ['arg_t1_boc', 'arg_t1_riv'],
  ['arg_t1_rac', 'arg_t1_ind'],
  ['mex_t1_ame', 'mex_t1_chv'],
  ['mex_t1_mty', 'mex_t1_tig'],
  ['usa_t1_laf', 'usa_t1_lag'],
  ['usa_t1_nyr', 'usa_t1_nyc'],
];

export function detectMatchSpotlight(
  save: CareerSave,
  clubOverride?: Club,
  opponentOverride?: Club
): MatchSpotlight | null {
  const club = clubOverride ?? getClubById(save.contract.clubId);
  const league = getLeagueById(save.contract.leagueId);
  const opponent =
    opponentOverride ??
    getScheduledMatchForClub(league.id, club.id, save.season, save.week).opponent;

  const standings = save.standingsByLeague[league.id] || [];
  const clubIdx = standings.findIndex((r) => r.clubId === club.id);
  const oppIdx = standings.findIndex((r) => r.clubId === opponent.id);
  const clubRank = clubIdx >= 0 ? clubIdx + 1 : 0;
  const oppRank = oppIdx >= 0 ? oppIdx + 1 : 0;
  const totalTeams = standings.length;

  const isDerby = DERBY_PAIR_LIST.some(
    ([a, b]) => (a === club.id && b === opponent.id) || (b === club.id && a === opponent.id)
  );
  const moneyUnit = Math.max(
    1400,
    Math.round((save.contract.wageWeekly * 0.45) / 100) * 100
  );

  if (isDerby) {
    return {
      kind: 'derby',
      title: 'ศึกดาร์บีแมตช์แห่งศักดิ์ศรี',
      subtitle: `${club.name} vs ${opponent.name} · คู่ปรับร่วมศักดิ์ศรี`,
      expectationText: 'เป้าหมาย: ชนะ หรือเสมอด้วยเรตติ้ง 7.2+ / MOTM',
      moraleBonus: 6,
      reputationBonus: 5,
      moneyBonus: moneyUnit * 2,
      accentTone: 'rose',
    };
  }

  if (save.week >= save.totalWeeksInSeason) {
    return {
      kind: 'season_finale',
      title: 'นัดปิดฤดูกาลชี้ชะตา',
      subtitle: `สัปดาห์สุดท้าย ${save.week}/${save.totalWeeksInSeason} · เดิมพันอันดับปลายซีซัน`,
      expectationText: 'เป้าหมาย: ชนะ หรือทำเรตติ้ง 7.2+ ปิดฤดูกาลอย่างสมศักดิ์ศรี',
      moraleBonus: 6,
      reputationBonus: 4,
      moneyBonus: Math.round((moneyUnit * 1.8) / 100) * 100,
      accentTone: 'gold',
    };
  }

  if (save.week >= 16 && clubRank > 0 && oppRank > 0 && clubRank <= 3 && oppRank <= 3) {
    return {
      kind: 'title_decider',
      title: 'นัดชี้ชะตาแชมป์ (6 แต้มสำคัญ)',
      subtitle: `อันดับ ${clubRank} ปะทะ อันดับ ${oppRank} ช่วงโค้งสุดท้ายลุ้นแชมป์`,
      expectationText: 'เป้าหมาย: เก็บชัยชนะหรือเล่น 7.2+ เพื่อรักษาโมเมนตัมแชมป์',
      moraleBonus: 7,
      reputationBonus: 5,
      moneyBonus: moneyUnit * 2,
      accentTone: 'gold',
    };
  }

  if (clubRank > 0 && oppRank > 0 && clubRank <= 4 && oppRank <= 4) {
    return {
      kind: 'top_clash',
      title: 'บิ๊กแมตช์หัวตาราง (Top-4 Clash)',
      subtitle: `ทีมอันดับ ${clubRank} พบ อันดับ ${oppRank} · สื่อจับตาทั้งลีก`,
      expectationText: 'เป้าหมาย: ชนะ หรือเสมอด้วยฟอร์ม 7.2+ ต่อหน้าสื่อใหญ่',
      moraleBonus: 5,
      reputationBonus: 4,
      moneyBonus: Math.round((moneyUnit * 1.5) / 100) * 100,
      accentTone: 'amber',
    };
  }

  if (
    save.week >= 15 &&
    totalTeams >= 8 &&
    clubRank >= totalTeams - 3 &&
    oppRank >= totalTeams - 3
  ) {
    return {
      kind: 'relegation_clash',
      title: 'ศึกหนีตกชั้นเดิมพันสูง',
      subtitle: `อันดับ ${clubRank} พบ อันดับ ${oppRank} · ชี้ชะตาอยู่รอดในลีก`,
      expectationText: 'เป้าหมาย: คว้าชัยหรือเก็บแต้มสำคัญหนีโซนอันตราย',
      moraleBonus: 6,
      reputationBonus: 3,
      moneyBonus: moneyUnit,
      accentTone: 'amber',
    };
  }

  return null;
}

const INJURY_TITLES: Record<'training' | 'match', string[]> = {
  training: [
    'กล้ามเนื้อแฮมสตริงตึงเฉียบพลันระหว่างเร่งสปีด',
    'ข้อเท้าพลิกเล็กน้อยจากจังหวะเปลี่ยนทิศทาง',
    'กล้ามเนื้อน่องอักเสบสะสมหลังซ้อมเข้มข้น',
  ],
  match: [
    'ถูกเข้าปะทะหนักบริเวณข้อเท้าช่วงท้ายเกม',
    'กล้ามเนื้อต้นขากระตุกจากการวิ่งสปรินต์ต่อเนื่อง',
    'ฟกช้ำบริเวณหัวเข่าหลังจังหวะปะทะ 50/50',
  ],
};

export function createPendingInjuryEvent(
  save: CareerSave,
  source: 'training' | 'match',
  baseWeeks: number
): PendingInjuryEvent {
  const safeWeeks = clamp(baseWeeks, 1, 3);
  const list = INJURY_TITLES[source];
  const injuryName = list[Math.floor(Math.random() * list.length)];
  const rehabCost = Math.max(
    1200,
    Math.round((save.contract.wageWeekly * (safeWeeks === 1 ? 0.5 : 0.85)) / 100) * 100
  );
  const setbackChancePct = safeWeeks >= 2 ? 36 : 24;

  const options: [InjuryChoiceOption, InjuryChoiceOption, InjuryChoiceOption] = [
    {
      id: 'play_through',
      label: 'ฉีดยาและฝืนซ้อม/ลงสนามต่อ',
      subtitle: 'กดอาการเจ็บด้วยยาแก้ปวดเพื่อช่วยทีมทันที แต่เสี่ยงอาการกำเริบหนักขึ้น',
      effectHint: `เสี่ยงเจ็บซ้ำ ${setbackChancePct}% · พัก 0 สัปดาห์`,
      cost: 0,
      resultingWeeks: 0,
      setbackChance: setbackChancePct,
      fatigueDelta: 12,
      moraleDelta: -2,
      managerDelta: 5,
      reputationDelta: 2,
    },
    {
      id: 'standard_rest',
      label: 'พักฟื้นตามโปรแกรมทีมแพทย์สโมสร',
      subtitle: `ปฏิบัติตามขั้นตอนฟื้นฟูมาตรฐาน ${safeWeeks} สัปดาห์ ลดความล้าสะสมอย่างปลอดภัย`,
      effectHint: `ปลอดภัย 100% · พัก ${safeWeeks} สัปดาห์`,
      cost: 0,
      resultingWeeks: safeWeeks,
      setbackChance: 0,
      fatigueDelta: -16,
      moraleDelta: 1,
      managerDelta: 0,
      reputationDelta: 0,
    },
    {
      id: 'intensive_rehab',
      label: 'จ้างผู้เชี่ยวชาญเวชศาสตร์การกีฬาเร่งด่วน',
      subtitle: `ทุ่มงบส่วนตัวทำเลเซอร์และกายภาพเข้มข้น ร่นเวลาฟื้นตัวลง 1 สัปดาห์`,
      effectHint:
        safeWeeks === 1
          ? 'หายทันนัดหน้า · ปลอดภัย 100%'
          : `ลดเวลาพักเหลือ ${safeWeeks - 1} สัปดาห์ · ปลอดภัย 100%`,
      cost: rehabCost,
      resultingWeeks: Math.max(0, safeWeeks - 1),
      setbackChance: 0,
      fatigueDelta: -24,
      moraleDelta: 5,
      managerDelta: 2,
      reputationDelta: 1,
    },
  ];

  return {
    id: `inj_ev_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    source,
    injuryName,
    baseWeeks: safeWeeks,
    description:
      source === 'training'
        ? `ทีมแพทย์ตรวจพบอาการ "${injuryName}" ระหว่างการฝึกซ้อม (ประเมินพัก ${safeWeeks} สัปดาห์) คุณจะเลือกแนวทางรักษาแบบใด?`
        : `หลังจบเกมด้วยสภาพร่างกายที่ล้าสะสม ทีมแพทย์พบอาการ "${injuryName}" (ประเมินพัก ${safeWeeks} สัปดาห์) โปรดเลือกแผนรับมือก่อนนัดถัดไป`,
    options,
  };
}

export function resolveInjuryEvent(
  save: CareerSave,
  optionId: InjuryTreatmentId
):
  | { ok: true; nextSave: CareerSave; outcome: InjuryChoiceOutcome }
  | { ok: false; error: string } {
  const ev = save.pendingInjuryEvent;
  if (!ev || ev.outcome) {
    return { ok: false, error: 'ไม่มีเหตุการณ์อาการบาดเจ็บที่รอการตัดสินใจ' };
  }

  const chosen = ev.options.find((o) => o.id === optionId) ?? ev.options[1];
  if (chosen.cost > 0 && save.bankBalance < chosen.cost) {
    return {
      ok: false,
      error: `ยอดเงินไม่พอสำหรับค่ารักษาเร่งด่วน (ต้องการ €${chosen.cost.toLocaleString()})`,
    };
  }

  const aggravated = chosen.setbackChance > 0 && Math.random() * 100 < chosen.setbackChance;
  const finalInjuryWeeks = aggravated ? ev.baseWeeks + 1 : chosen.resultingWeeks;

  const moraleShift = chosen.moraleDelta + (aggravated ? -6 : chosen.id === 'play_through' ? 4 : 0);
  const fatigueShift = chosen.fatigueDelta + (aggravated ? 5 : 0);

  const { player, contract } = save;
  const nextMorale = clamp(player.morale + moraleShift, 10, 100);
  const nextFatigue = clamp(player.fatigue + fatigueShift, 0, 100);
  const nextReputation = clamp((player.reputation ?? 40) + chosen.reputationDelta, 0, 100);
  const nextManagerRel = clamp((contract.managerRelation ?? 75) + chosen.managerDelta, 0, 100);

  const summaryText = aggravated
    ? `การฝืนลงซ้อม/เล่นทำให้อาการ "${ev.injuryName}" อักเสบซ้ำ ทีมแพทย์สั่งพักยาว ${finalInjuryWeeks} สัปดาห์ทันที`
    : chosen.id === 'play_through'
    ? `ร่างกายตอบสนองต่อการรักษาเฉพาะหน้าได้ดี คุณพร้อมลงช่วยทีมในสัปดาห์นี้ และผู้จัดการทีมชื่นชมใจนักสู้ของคุณ`
    : chosen.id === 'intensive_rehab'
    ? finalInjuryWeeks === 0
      ? `คอร์สกายภาพเร่งด่วนได้ผลยอดเยี่ยม! คุณกลับมาฟิตพร้อมลงเล่นได้ทันทีโดยไม่เสียเวลาพัก`
      : `คอร์สกายภาพเร่งด่วนช่วยลดเวลาพักเหลือเพียง ${finalInjuryWeeks} สัปดาห์ พร้อมลดความล้าอย่างชัดเจน`
    : `คุณปฏิบัติตามโปรแกรมฟื้นฟู ${finalInjuryWeeks} สัปดาห์ของทีมแพทย์ ร่างกายกลับมาฟิตสมบูรณ์แบบไร้ความเสี่ยง`;

  const outcome: InjuryChoiceOutcome = {
    chosenId: chosen.id,
    chosenLabel: chosen.label,
    finalInjuryWeeks,
    aggravated,
    costPaid: chosen.cost,
    fatigueDelta: nextFatigue - player.fatigue,
    moraleDelta: nextMorale - player.morale,
    managerDelta: nextManagerRel - (contract.managerRelation ?? 75),
    reputationDelta: nextReputation - (player.reputation ?? 40),
    summaryText,
  };

  const logEntry: CareerLogEntry = {
    id: `inj_choice_${ev.season}_${ev.week}_${Date.now()}`,
    season: ev.season,
    week: ev.week,
    type: 'INJURY',
    text: `${chosen.label}: ${
      aggravated ? 'อาการกำเริบ' : finalInjuryWeeks === 0 ? 'พร้อมลงเล่นทันที' : `พัก ${finalInjuryWeeks} สัปดาห์`
    }`,
  };

  const nextSave: CareerSave = {
    ...save,
    player: {
      ...player,
      injuryWeeks: finalInjuryWeeks,
      morale: nextMorale,
      fatigue: nextFatigue,
      reputation: nextReputation,
    },
    contract: {
      ...contract,
      managerRelation: nextManagerRel,
    },
    bankBalance: save.bankBalance - chosen.cost,
    pendingInjuryEvent: {
      ...ev,
      outcome,
    },
    careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
  };

  return { ok: true, nextSave, outcome };
}

export function interactWithTeammate(
  save: CareerSave,
  teammateId: string,
  action: 'train_together' | 'hangout' | 'clear_air'
):
  | {
      ok: true;
      nextSave: CareerSave;
      teammateName: string;
      bondDelta: number;
      moraleDelta: number;
      fatigueDelta: number;
    }
  | { ok: false; error: string } {
  if (save.weeklyBondUsed) {
    return { ok: false, error: 'สัปดาห์นี้คุณสานสัมพันธ์กับเพื่อนร่วมทีมไปแล้ว (รอสัปดาห์ถัดไป)' };
  }

  const squad = ensureSquadBonds(save.player, save.clubSquad ?? []);
  const target = squad.find((t) => t.id === teammateId);
  if (!target) {
    return { ok: false, error: 'ไม่พบรายชื่อเพื่อนร่วมทีมคนดังกล่าว' };
  }

  const config =
    action === 'train_together'
      ? { bondGain: 8, teammateGain: 3, moraleGain: 2, fatigueShift: 4, label: 'ซ้อมเข้าขาร่วมกัน' }
      : action === 'hangout'
      ? { bondGain: 9, teammateGain: 4, moraleGain: 4, fatigueShift: -2, label: 'นัดทานมื้อค่ำผ่อนคลาย' }
      : { bondGain: 11, teammateGain: 4, moraleGain: 3, fatigueShift: 0, label: 'เปิดอกเคลียร์ใจ' };

  const currentBond = target.bond ?? 65;
  const nextBond = clamp(currentBond + config.bondGain, 5, 100);
  const bondDelta = nextBond - currentBond;

  const nextSquad = squad.map((t) => (t.id === teammateId ? { ...t, bond: nextBond } : t));
  const nextMorale = clamp(save.player.morale + config.moraleGain, 10, 100);
  const nextFatigue = clamp(save.player.fatigue + config.fatigueShift, 0, 100);
  const nextTeammateRel = clamp(
    (save.player.teammateRelation ?? 75) + config.teammateGain,
    0,
    100
  );

  const logEntry: CareerLogEntry = {
    id: `bond_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'TRAINING',
    text: `${config.label}กับ ${target.name} (${target.position}): ความสนิท +${bondDelta} (ปัจจุบัน ${nextBond}/100)`,
  };

  const nextSave = evaluateObjectiveProgress(
    {
      ...save,
      player: {
        ...save.player,
        morale: nextMorale,
        fatigue: nextFatigue,
        teammateRelation: nextTeammateRel,
      },
      clubSquad: nextSquad,
      weeklyBondUsed: true,
      careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
    },
    { kind: 'OFF_PITCH' }
  );

  return {
    ok: true,
    nextSave,
    teammateName: target.name,
    bondDelta,
    moraleDelta: nextMorale - save.player.morale,
    fatigueDelta: nextFatigue - save.player.fatigue,
  };
}

export function saveToLocalStorage(save: CareerSave) {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadFromLocalStorage(): CareerSave | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerSave;
    if (parsed && parsed.player && parsed.contract) return migrateSave(parsed);
    return null;
  } catch {
    return null;
  }
}
