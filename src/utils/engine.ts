import {
  CLUBS,
  COUNTRIES,
  FREE_AGENT_CLUB,
  FREE_AGENT_LEAGUE,
  LEAGUES,
  getClubById,
  getClubsInLeague,
  getCountryByCode,
  getLeagueById,
  getLeagueTotalMatches,
  resolveClubId,
} from '../data/worldData';
import {
  ActiveLongevityProgram,
  ActivePersonalAgent,
  AmbientMatchEvent,
  BallonDorNominee,
  BigMatchPressOption,
  BigMatchPressQuestion,
  BigMatchPressStyle,
  CareerLogEntry,
  CareerMilestoneDef,
  CareerPhase,
  CareerRival,
  CareerSave,
  Club,
  ClubCareerStats,
  ClubRecordBook,
  ClubRecordBreakEvent,
  ClubRecordHolder,
  ClubRecordId,
  ClubStatusEvaluation,
  ClubStatusTierId,
  Contract,
  EquippedGearBuff,
  EuropeanCareerRecord,
  EuropeanCompetitionId,
  EuropeanGroup,
  EuropeanGroupRow,
  EuropeanHonorRecord,
  EuropeanKnockoutMatch,
  EuropeanKnockoutRound,
  EuropeanTournamentState,
  FormationType,
  HalfTimeTacticId,
  HallOfFameEntry,
  IndividualAwardId,
  IndividualAwardRecord,
  InjuryChoiceOption,
  InjuryChoiceOutcome,
  InjuryTreatmentId,
  InteractiveMatchSummary,
  InternationalCareerRecord,
  LateCareerAdaptation,
  LateCareerAdaptationOption,
  League,
  LeagueAwardCandidate,
  LeagueAwardWinner,
  LeagueStandingRow,
  LegacyTier,
  LifestyleAssetTier,
  LifestyleShopItem,
  LiveMatchMentality,
  LiveMatchPassing,
  LiveMatchPlan,
  LiveMatchPressing,
  LiveMatchTackling,
  LiveMatchTactics,
  ManagerInstruction,
  ManagerInstructionContext,
  ManagerInstructionId,
  ManagerInstructionPosGroup,
  ManagerInstructionResult,
  MatchDecisionCategory,
  MatchDecisionOption,
  MatchDecisionOutcome,
  MatchDecisionPrompt,
  MatchEvent,
  MatchResult,
  MatchRosterPlayer,
  MatchSpotlight,
  MatchTacticalReport,
  MatchTeamRoster,
  MiniObjective,
  MiniObjectiveReward,
  MiniObjectiveType,
  NationalTeamBracketMatch,
  NationalTeamCallup,
  NationalTeamGroupRow,
  NationalTeamHonorRecord,
  NationalTeamKnockoutBracket,
  NationalTeamMatchFixture,
  NationalTeamTier,
  NationalTeamTournamentId,
  NegotiationProposal,
  OffPitchEventCategory,
  OffPitchOption,
  OffPitchOutcome,
  OffPitchRiskOutcome,
  OffPitchSceneVariant,
  OwnedLifestyleAsset,
  PendingCaptaincyEvent,
  PendingEuropeanMatch,
  PendingInjuryEvent,
  PersonalAgentDef,
  PersonalAgentTier,
  PersonalStaffContract,
  PlayerProfile,
  PlayerStats,
  PlayerTraitDef,
  PlayerTraitId,
  Position,
  PostMatchInterview,
  PostMatchInterviewOutcome,
  PostMatchSocialPost,
  PreSeasonStats,
  SeasonAwardsCeremony,
  SeasonSummaryRecord,
  ShopPurchaseResult,
  SmartTrainingRecommendation,
  SquadRole,
  SquadTeammate,
  TacticalStyle,
  TouchlinePitchBehavior,
  TrainingFocus,
  TrainingIntensity,
  TrainingOutcome,
  TransferInterestLevel,
  TransferOffer,
  TransferOfferType,
  TransferReason,
  TransferRumor,
  TransferRumorTrigger,
  TransferWindowStatus,
  UnlockedMilestone,
  UnlockedTrait,
  WeeklyOffPitchEvent,
  WorkPermitCheck,
} from '../types/game';
import {
  buildMatchTeamRoster,
  doesLegacySquadNeedRefresh,
  ensureSquadBonds,
  findDirectPositionRival,
  generateClubSquad,
  generateRandomNameByNationality,
  getClubBaselineStarterOvr,
  getTeamChemistrySummary,
  pickLocalizedPlayerName,
  solveStartingXI,
  updateSquadFormAfterMatch,
} from './squad';
import {
  SocialPressContext,
  buildBigMatchPressQuestion,
  buildPostMatchSocialFeed,
  buildPressReactionSocialPosts,
  buildVariedPostMatchInterview,
  didUserPlayerGetRedCard,
  isUserPlayerRedCardEvent,
} from './socialPressEngine';

import { processMonthlyInvestmentTick } from './investments';
import {
  MAX_SPONSOR_SLOTS,
  SPONSOR_BRANDS,
  SPONSOR_SLOT_TIERS,
  applySponsorTitleBonus,
  applySponsorWeeklyTick,
  evaluateSponsorEligibility,
  evaluateSponsorPostMatch,
  getMaxSponsorSlots,
  getNextSponsorSlotUnlock,
  getSponsorBrandById,
  getSponsorPortfolioSummary,
  hasLuxurySponsorHalo,
  sanitizeActiveSponsors,
  signSponsorContract,
  terminateSponsorContract,
} from './sponsors';

export {
  MAX_SPONSOR_SLOTS,
  SPONSOR_BRANDS,
  SPONSOR_SLOT_TIERS,
  buildMatchTeamRoster,
  didUserPlayerGetRedCard,
  ensureSquadBonds,
  evaluateSponsorEligibility,
  findDirectPositionRival,
  generateClubSquad,
  generateRandomNameByNationality,
  getMaxSponsorSlots,
  getNextSponsorSlotUnlock,
  getSponsorBrandById,
  getSponsorPortfolioSummary,
  getTeamChemistrySummary,
  hasLuxurySponsorHalo,
  isUserPlayerRedCardEvent,
  signSponsorContract,
  solveStartingXI,
  terminateSponsorContract,
};

export const SAVE_STORAGE_KEY = 'pitchpro_career_save_v1';
export const HALL_OF_FAME_STORAGE_KEY = 'pitchpro_hall_of_fame_v1';
export const SEASON_TOTAL_WEEKS = 34;
const MATCH_HISTORY_LIMIT = 20;

function buildMatchRecordId(match: MatchResult): string {
  if (match.matchId) return match.matchId;
  const compTag = match.isInternational
    ? 'intl'
    : match.isEuropeanCup
    ? 'euro'
    : match.isPreSeasonTrial
    ? 'trial'
    : 'league';
  const compDetail = (match.competitionLabel ?? '').replace(/\s+/g, '_').slice(0, 24);
  return `m_s${match.season}_w${match.week}_${compTag}_${match.clubId}_${match.opponentId}_${compDetail}`;
}

function syncLastMatchIntoHistory(save: CareerSave): CareerSave {
  if (!save.lastMatch) return save;
  const sortedEvents = [...(save.lastMatch.events ?? [])].sort((a, b) => a.minute - b.minute);
  const matchId = buildMatchRecordId(save.lastMatch);
  const normalizedLast: MatchResult = {
    ...save.lastMatch,
    matchId,
    events: sortedEvents,
  };
  const existing = save.matchHistory ?? [];
  const filtered = existing.filter((m) => buildMatchRecordId(m) !== matchId);
  const nextHistory = [normalizedLast, ...filtered].slice(0, MATCH_HISTORY_LIMIT);
  return {
    ...save,
    lastMatch: normalizedLast,
    matchHistory: nextHistory,
  };
}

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

export const HALF_TIME_TACTIC_META: Record<
  HalfTimeTacticId,
  {
    id: HalfTimeTacticId;
    titleTh: string;
    shortLabelTh: string;
    subtitleTh: string;
    effectSummaryTh: string;
    lineHeightShift: number;
    pressIntensityShift: number;
    tone: 'rose' | 'emerald' | 'sky';
  }
> = {
  all_out_attack: {
    id: 'all_out_attack',
    titleTh: 'เปิดเกมรุกเต็มสูบ (All-Out Attack)',
    shortLabelTh: 'บุกเต็มสูบ',
    subtitleTh: 'ดันไลน์แนวรุกและวิงแบ็กบีบสูง เพิ่มโอกาสยิงประตู แต่หลังบ้านเปิดพื้นที่สวนกลับ',
    effectSummaryTh: 'ยิง/เลี้ยง/จ่าย +6% · เกมรับ -5%',
    lineHeightShift: 0.1,
    pressIntensityShift: 0.35,
    tone: 'rose',
  },
  balanced: {
    id: 'balanced',
    titleTh: 'เล่นตามแผนเดิมอย่างรัดกุม (Balanced)',
    shortLabelTh: 'สมดุลตามแผน',
    subtitleTh: 'รักษารูปทรงทีมและระยะห่างระหว่างไลน์ให้สมดุล คุมจังหวะเกมอย่างมีระเบียบ',
    effectSummaryTh: 'จ่ายบอล/คุมเกม +2% · สมดุลทั้งรุก-รับ',
    lineHeightShift: 0,
    pressIntensityShift: 0,
    tone: 'emerald',
  },
  counter_attack: {
    id: 'counter_attack',
    titleTh: 'แพ็กเกมรับรอสวนกลับ (Counter-Attack)',
    shortLabelTh: 'รับรอสวนกลับ',
    subtitleTh: 'ถอยบล็อกแนวรับต่ำ ปิดพื้นที่อันตราย แล้วสาดบอลเร็วให้ตัวรุกวิ่งโต้กลับ',
    effectSummaryTh: 'เกมรับ/เซฟ/จ่ายทะลุช่อง +7% · ยิง -2%',
    lineHeightShift: -0.09,
    pressIntensityShift: -0.25,
    tone: 'sky',
  },
};

export const AI_TACTICS_DISPLAY_LABELS = {
  mentality: {
    defensive: { labelTh: 'ตั้งรับรัดกุม', shortTh: 'รับรัดกุม', tone: 'sky' as const },
    balanced: { labelTh: 'สมดุล', shortTh: 'สมดุล', tone: 'emerald' as const },
    attacking: { labelTh: 'บุกเต็มสูบ', shortTh: 'บุกเต็มสูบ', tone: 'rose' as const },
  },
  passing: {
    short: { labelTh: 'ต่อบอลสั้น', shortTh: 'ต่อบอลสั้น' },
    balanced: { labelTh: 'ต่อบอลทำเกม', shortTh: 'ต่อบอลทำเกม' },
    long_counter: { labelTh: 'สวนกลับเร็ว', shortTh: 'สวนกลับเร็ว' },
  },
  pressing: {
    high_press: { labelTh: 'เพรสซิ่งแดนบน', shortTh: 'เพรสซิ่งสูง' },
    mid_block: { labelTh: 'คุมโซนแดนกลาง', shortTh: 'คุมโซน' },
    low_block: { labelTh: 'คุมโซนรับต่ำ', shortTh: 'รับต่ำ' },
  },
  tackling: {
    safe: { labelTh: 'เข้าบอลระวังตัว' },
    normal: { labelTh: 'เข้าปะทะปกติ' },
    aggressive: { labelTh: 'เข้าหนักดุดัน' },
  },
} as const;

export interface AiManagerTacticalPlan {
  modeKey: string;
  liveTactics: LiveMatchTactics;
  halfTimeTactic: HalfTimeTacticId;
  headlineTh: string;
  bannerTitleTh: string;
  reasonTh: string;
  targetInstructionContext: ManagerInstructionContext;
  preferredInstructionIds: ManagerInstructionId[];
  accentTone: 'rose' | 'emerald' | 'sky' | 'amber';
}

export function evaluateAiManagerLiveTactics(params: {
  baseTactic: TacticalStyle;
  minute: number;
  teamScore: number;
  opponentScore: number;
  avgTeamFitness: number;
  userRedCards: number;
  oppRedCards: number;
  clubPrestige: number;
  opponentPrestige: number;
  isSecondHalf?: boolean;
}): AiManagerTacticalPlan {
  const {
    baseTactic,
    minute,
    teamScore,
    opponentScore,
    avgTeamFitness,
    userRedCards,
    oppRedCards,
    clubPrestige,
    opponentPrestige,
    isSecondHalf = minute >= 46,
  } = params;
  const goalDiff = teamScore - opponentScore;
  const oppStronger = opponentPrestige >= clubPrestige + 7;

  // 1. Red card disadvantage -> immediately tighten up & counter
  if (userRedCards > oppRedCards && userRedCards > 0) {
    const chasingLate = goalDiff < 0 && minute >= 75;
    if (chasingLate) {
      return {
        modeKey: 'red_card_10_men_chase',
        liveTactics: {
          mentality: 'balanced',
          tackling: 'safe',
          passing: 'long_counter',
          pressing: 'mid_block',
          modeKey: 'red_card_10_men_chase',
          headlineTh: 'เหลือ 10 คน · รอจังหวะโต้กลับเร็ว',
          reasonTh: 'ทีมเสียใบแดงและตามหลังช่วงท้าย โค้ชสั่งวางบอลยาวโต้กลับเร็วและเลี่ยงใบแดงเพิ่ม',
        },
        halfTimeTactic: 'counter_attack',
        headlineTh: 'เหลือ 10 คน · โต้กลับเร็ว',
        bannerTitleTh: 'โค้ชสั่งปรับแผน: โต้กลับเร็ว (เหลือ 10 คน)!',
        reasonTh: 'เหลือผู้เล่นน้อยกว่าช่วงท้ายเกม · เน้นวางบอลยาวสวนกลับและระวังฟาวล์',
        targetInstructionContext: 'trailing',
        preferredInstructionIds: [
          'win_ball_fast_transition',
          'all_out_vertical_pass',
          'overlap_attack_cross',
          'shoot_on_sight',
        ],
        accentTone: 'amber',
      };
    }

    return {
      modeKey: 'red_card_10_men',
      liveTactics: {
        mentality: 'defensive',
        tackling: 'safe',
        passing: 'long_counter',
        pressing: 'low_block',
        modeKey: 'red_card_10_men',
        headlineTh: 'รับแน่นรอสวนกลับ (เหลือ 10 คน)',
        reasonTh: 'ทีมโดนใบแดงเหลือผู้เล่นน้อยกว่า โค้ชสั่งถอยแนวรับคุมโซนต่ำและรอสวนกลับทันที',
      },
      halfTimeTactic: 'counter_attack',
      headlineTh: 'ตั้งรับรัดกุม & รอสวนกลับ (10 คน)',
      bannerTitleTh: 'โค้ชสั่งปรับแผน: เน้นรับรอสวนกลับ (10 คน)!',
      reasonTh: 'ทีมเหลือ 10 คน · ถอยแพ็กโซนรับต่ำและรอจังหวะสวนกลับเร็ว',
      targetInstructionContext: 'leading_late',
      preferredInstructionIds: [
        'defend_deep_block',
        'compact_wing_cover',
        'midfield_tackle_cautious',
        'counter_outlet_hold',
        'hold_possession_tempo',
      ],
      accentTone: 'sky',
    };
  }

  // 2. Leading narrowly (or leading late) at minute 75+ -> Park the Bus & slow tempo
  if (minute >= 75 && ((goalDiff === 1) || (minute >= 81 && goalDiff >= 1 && goalDiff <= 2))) {
    const useLongOut = oppStronger || avgTeamFitness < 50;
    return {
      modeKey: 'park_the_bus_75',
      liveTactics: {
        mentality: 'defensive',
        tackling: 'safe',
        passing: useLongOut ? 'long_counter' : 'short',
        pressing: 'low_block',
        modeKey: 'park_the_bus_75',
        headlineTh: 'ตั้งรับรัดกุม (Park the Bus) & ดึงจังหวะเกม',
        reasonTh: `ทีมนำอยู่ ${teamScore}-${opponentScore} ช่วงท้ายเกม (น.${Math.round(minute)}') โค้ชสั่งแพ็กเกมรับและดึงจังหวะปิดเกม`,
      },
      halfTimeTactic: 'counter_attack',
      headlineTh: 'ตั้งรับรัดกุม & ดึงจังหวะเกม',
      bannerTitleTh: 'โค้ชสั่งปรับแผน: ตั้งรับรัดกุม & ดึงจังหวะเกม!',
      reasonTh: `รักษาสกอร์นำ ${teamScore}-${opponentScore} ช่วงท้ายเกม · ถอยคุมโซนต่ำและไม่เสียบอลสุ่มเสี่ยง`,
      targetInstructionContext: 'leading_late',
      preferredInstructionIds: [
        'defend_deep_block',
        'hold_possession_tempo',
        'compact_wing_cover',
        'midfield_tackle_cautious',
        'counter_outlet_hold',
      ],
      accentTone: 'sky',
    };
  }

  // 3. Trailing in 2nd half (minute 60+) -> All-Out Attack & High Press
  if (minute >= 60 && goalDiff < 0) {
    const tiredTeam = avgTeamFitness < 42;
    return {
      modeKey: 'all_out_attack_60',
      liveTactics: {
        mentality: 'attacking',
        tackling: minute >= 74 ? 'aggressive' : 'normal',
        passing: tiredTeam || oppStronger ? 'long_counter' : 'balanced',
        pressing: tiredTeam ? 'mid_block' : 'high_press',
        modeKey: 'all_out_attack_60',
        headlineTh: 'เปิดเกมรุกเต็มสูบ (All-Out Attack) & เพรสซิ่งสูง',
        reasonTh: `กำลังตามหลัง ${teamScore}-${opponentScore} ช่วงครึ่งหลัง โค้ชสั่งดันไลน์สูงไล่บีบเพรสซิ่งทวงประตูคืน`,
      },
      halfTimeTactic: 'all_out_attack',
      headlineTh: 'เปิดเกมรุกเต็มสูบ & เพรสซิ่งสูง',
      bannerTitleTh: 'โค้ชสั่งปรับแผน: เปิดเกมรุกเต็มสูบ!',
      reasonTh: `ตามหลัง ${teamScore}-${opponentScore} ช่วงท้าย · ดันแนวรับสูง เพรสซิ่งแดนบนและเร่งทำประตู`,
      targetInstructionContext: 'trailing',
      preferredInstructionIds: [
        'high_press_front',
        'crash_penalty_box',
        'shoot_on_sight',
        'all_out_vertical_pass',
        'overlap_attack_cross',
        'win_ball_fast_transition',
      ],
      accentTone: 'rose',
    };
  }

  // 4. Trailing at Half-Time / Early 2nd Half (46-59) or down by 2+ goals
  if ((isSecondHalf && minute >= 46 && goalDiff < 0) || goalDiff <= -2) {
    return {
      modeKey: 'chase_goal_push',
      liveTactics: {
        mentality: 'attacking',
        tackling: 'normal',
        passing: baseTactic === 'possession' ? 'short' : 'balanced',
        pressing: 'high_press',
        modeKey: 'chase_goal_push',
        headlineTh: 'เดินเกมรุกกดดัน & เพรสซิ่งแดนบน',
        reasonTh: `สกอร์ตามหลัง ${teamScore}-${opponentScore} โค้ชสั่งเร่งเกมรุกและบีบแดนบนเพื่อไล่ตีเสมอ`,
      },
      halfTimeTactic: 'all_out_attack',
      headlineTh: 'เดินเกมรุกกดดัน & เพรสซิ่งสูง',
      bannerTitleTh: 'โค้ชสั่งปรับแผน: เดินเกมรุกกดดัน!',
      reasonTh: `ตามหลัง ${teamScore}-${opponentScore} · เพิ่มสปีดเกมรุกและไล่บีบคู่แข่งตั้งแต่แดนบน`,
      targetInstructionContext: 'trailing',
      preferredInstructionIds: [
        'crash_penalty_box',
        'high_press_front',
        'all_out_vertical_pass',
        'overlap_attack_cross',
        'shoot_on_sight',
      ],
      accentTone: 'rose',
    };
  }

  // 5. Opponent down to 10 men -> exploit numerical advantage
  if (oppRedCards > userRedCards && oppRedCards > 0 && goalDiff <= 1) {
    return {
      modeKey: 'exploit_opp_red',
      liveTactics: {
        mentality: 'attacking',
        tackling: 'normal',
        passing: 'short',
        pressing: 'high_press',
        modeKey: 'exploit_opp_red',
        headlineTh: 'โหมบุกคุมเกม (ได้เปรียบตัวผู้เล่น)',
        reasonTh: 'คู่แข่งโดนใบแดงเหลือผู้เล่นน้อยกว่า โค้ชสั่งดันสูงต่อบอลบุกขยี้ทันที',
      },
      halfTimeTactic: 'all_out_attack',
      headlineTh: 'บุกกดดันได้เปรียบตัวผู้เล่น',
      bannerTitleTh: 'โค้ชสั่งปรับแผน: บุกกดดันได้เปรียบตัวผู้เล่น!',
      reasonTh: 'คู่แข่งเหลือ 10 คน · ดันไลน์สูงต่อบอลเข้าทำต่อเนื่อง',
      targetInstructionContext: 'drawing',
      preferredInstructionIds: [
        'half_space_finish',
        'through_ball_playmaker',
        'draw_markers_space',
        'press_trap_sideline',
      ],
      accentTone: 'emerald',
    };
  }

  // 6. Team fatigue conservation (minute 62+, fitness low, not trailing)
  if (minute >= 62 && avgTeamFitness < 48 && goalDiff >= 0) {
    return {
      modeKey: 'fatigue_conserve',
      liveTactics: {
        mentality: goalDiff > 0 ? 'defensive' : 'balanced',
        tackling: 'safe',
        passing: 'short',
        pressing: 'low_block',
        modeKey: 'fatigue_conserve',
        headlineTh: 'คุมโซนผ่อนจังหวะถนอมความฟิต',
        reasonTh: `ความฟิตเฉลี่ยทีมลดลงเหลือ ${Math.round(avgTeamFitness)}% โค้ชสั่งคุมโซนและต่อบอลสั้นรักษาแรง`,
      },
      halfTimeTactic: goalDiff > 0 ? 'counter_attack' : 'balanced',
      headlineTh: 'คุมโซน & ต่อบอลถนอมความฟิต',
      bannerTitleTh: 'โค้ชสั่งปรับแผน: คุมโซนถนอมความฟิต!',
      reasonTh: `ความฟิตทีมเหลือ ${Math.round(avgTeamFitness)}% · ลดการเพรสซิ่งหนักและเน้นต่อบอลชัวร์`,
      targetInstructionContext: goalDiff > 0 ? 'leading_late' : 'drawing',
      preferredInstructionIds: [
        'hold_possession_tempo',
        'midfield_tempo',
        'disciplined_play',
        'defend_deep_block',
      ],
      accentTone: 'amber',
    };
  }

  // 7. Big underdog respect early when drawing or protecting 1-goal cushion before 75'
  if (oppStronger && goalDiff === 0 && minute < 65 && baseTactic !== 'high_press') {
    return {
      modeKey: 'underdog_compact',
      liveTactics: {
        mentality: 'defensive',
        tackling: 'normal',
        passing: 'long_counter',
        pressing: 'low_block',
        modeKey: 'underdog_compact',
        headlineTh: 'คุมโซนรับเหนียวแน่น & รอสวนกลับเร็ว',
        reasonTh: 'คู่แข่งมีศักยภาพเหนือกว่า โค้ชวางหมากให้คุมโซนรับแน่นแล้วค่อยโต้กลับเร็ว',
      },
      halfTimeTactic: 'counter_attack',
      headlineTh: 'คุมโซนรับแน่น & สวนกลับเร็ว',
      bannerTitleTh: 'โค้ชสั่งปรับแผน: คุมโซนรับแน่นรอสวนกลับ!',
      reasonTh: 'รับมือคู่แข่งที่แข็งแกร่งกว่าด้วยการคุมโซนรัดกุมและสวนกลับเร็ว',
      targetInstructionContext: 'drawing',
      preferredInstructionIds: [
        'win_aerial_duels_box',
        'disciplined_play',
        'box_to_box_support',
        'through_ball_playmaker',
      ],
      accentTone: 'sky',
    };
  }

  // 8. Leading by 2+ comfortably or leading 65-74 -> steady tactical control
  if (goalDiff >= 1 && minute >= 65 && minute < 75) {
    return {
      modeKey: 'steady_lead_control',
      liveTactics: {
        mentality: 'balanced',
        tackling: 'safe',
        passing: 'short',
        pressing: 'mid_block',
        modeKey: 'steady_lead_control',
        headlineTh: 'คุมทรงเกมรัดกุม & รักษาสมดุล',
        reasonTh: `ทีมนำอยู่ ${teamScore}-${opponentScore} โค้ชสั่งคุมโซนแดนกลางและต่อบอลปลอดภัย`,
      },
      halfTimeTactic: 'balanced',
      headlineTh: 'สมดุล · คุมโซนแดนกลาง',
      bannerTitleTh: 'โค้ชสั่งปรับแผน: คุมทรงเกมรักษาความได้เปรียบ!',
      reasonTh: `นำอยู่ ${teamScore}-${opponentScore} · เล่นรัดกุม ต่อบอลปลอดภัยไม่ประมาท`,
      targetInstructionContext: 'leading_late',
      preferredInstructionIds: [
        'hold_possession_tempo',
        'midfield_tackle_cautious',
        'compact_wing_cover',
        'defend_deep_block',
      ],
      accentTone: 'emerald',
    };
  }

  // 9. Default: Club's primary tactical philosophy
  if (baseTactic === 'high_press') {
    return {
      modeKey: 'base_high_press',
      liveTactics: {
        mentality: 'attacking',
        tackling: 'normal',
        passing: 'balanced',
        pressing: 'high_press',
        modeKey: 'base_high_press',
        headlineTh: 'แผนหลักสโมสร · เกมรุกเพรสซิ่งแดนบน',
        reasonTh: 'โค้ชใช้แผนหลักของสโมสร: ดันไลน์สูง ไล่เพรสซิ่งแดนบน และเร่งจังหวะบุก',
      },
      halfTimeTactic: 'balanced',
      headlineTh: 'แผนหลักสโมสร · เพรสซิ่งแดนบน',
      bannerTitleTh: 'โค้ชสั่งกลับสู่แผนหลัก: เพรสซิ่งแดนบน!',
      reasonTh: 'เล่นตามแผนหลักของสโมสร: บุกกดดันและไล่เพรสซิ่งแดนบน',
      targetInstructionContext: 'drawing',
      preferredInstructionIds: [
        'press_trap_sideline',
        'half_space_finish',
        'draw_markers_space',
        'through_ball_playmaker',
      ],
      accentTone: 'emerald',
    };
  }

  if (baseTactic === 'counter') {
    return {
      modeKey: 'base_counter',
      liveTactics: {
        mentality: 'defensive',
        tackling: 'normal',
        passing: 'long_counter',
        pressing: 'low_block',
        modeKey: 'base_counter',
        headlineTh: 'แผนหลักสโมสร · คุมโซนรับ & สวนกลับเร็ว',
        reasonTh: 'โค้ชใช้แผนหลักของสโมสร: คุมโซนรับเหนียวแน่นแล้วออกบอลสวนกลับเร็ว',
      },
      halfTimeTactic: 'counter_attack',
      headlineTh: 'แผนหลักสโมสร · คุมโซนสวนกลับเร็ว',
      bannerTitleTh: 'โค้ชสั่งกลับสู่แผนหลัก: คุมโซนสวนกลับเร็ว!',
      reasonTh: 'เล่นตามแผนหลักของสโมสร: ยืนคุมโซนรัดกุมและรอสวนกลับเร็ว',
      targetInstructionContext: 'drawing',
      preferredInstructionIds: [
        'win_aerial_duels_box',
        'disciplined_play',
        'through_ball_playmaker',
        'box_to_box_support',
      ],
      accentTone: 'sky',
    };
  }

  return {
    modeKey: 'base_possession',
    liveTactics: {
      mentality: 'balanced',
      tackling: 'normal',
      passing: 'short',
      pressing: 'mid_block',
      modeKey: 'base_possession',
      headlineTh: 'แผนหลักสโมสร · สมดุล & ต่อบอลทำเกม',
      reasonTh: 'โค้ชใช้แผนหลักของสโมสร: รักษาสมดุลรุก-รับ ต่อบอลสั้นคุมจังหวะแดนกลาง',
    },
    halfTimeTactic: 'balanced',
    headlineTh: 'แผนหลักสโมสร · สมดุลต่อบอลสั้น',
    bannerTitleTh: 'โค้ชสั่งกลับสู่แผนหลัก: สมดุลต่อบอลทำเกม!',
    reasonTh: 'เล่นตามแผนหลักของสโมสร: ต่อบอลสั้นคุมจังหวะเกมและคุมโซนแดนกลาง',
    targetInstructionContext: 'drawing',
    preferredInstructionIds: [
      'midfield_tempo',
      'through_ball_playmaker',
      'box_to_box_support',
      'half_space_finish',
      'disciplined_play',
    ],
    accentTone: 'emerald',
  };
}

export function getAiManagerPreMatchTactics(
  save: CareerSave,
  customOpponent?: Club | null
): {
  formation: FormationType;
  baseTactic: TacticalStyle;
  plan: AiManagerTacticalPlan;
} {
  const club = getClubById(save.contract.clubId);
  const league = getLeagueById(save.contract.leagueId);
  const opponent =
    customOpponent ??
    getScheduledMatchForClub(league.id, club.id, save.season, save.week).opponent ??
    FREE_AGENT_CLUB;
  const formation: FormationType = save.teamFormation ?? getOpponentClubTactics(club).formation;
  const baseTactic: TacticalStyle = save.teamTactic ?? getOpponentClubTactics(club).tactic;
  const avgTeamFitness = Math.max(45, Math.min(100, 100 - Math.round(save.player.fatigue * 0.4)));
  const plan = evaluateAiManagerLiveTactics({
    baseTactic,
    minute: 1,
    teamScore: 0,
    opponentScore: 0,
    avgTeamFitness,
    userRedCards: 0,
    oppRedCards: 0,
    clubPrestige: club.prestige,
    opponentPrestige: opponent.prestige,
    isSecondHalf: false,
  });
  return { formation, baseTactic, plan };
}

export function getEffectiveMatchPosition(save: CareerSave): {
  primary: Position;
  secondary: Position | null;
  usingProposedRole: boolean;
} {
  const unlocked =
    Boolean(save.contract.tacticalFreedomUnlocked) ||
    (save.contract.managerTrust ?? save.contract.managerRelation ?? 20) >= 100;
  if (unlocked && save.contract.preferredProposedPos) {
    return {
      primary: save.contract.preferredProposedPos,
      secondary: save.player.primaryPos,
      usingProposedRole: true,
    };
  }
  return {
    primary: save.player.primaryPos,
    secondary: save.player.secondaryPos,
    usingProposedRole: false,
  };
}

interface ManagerInstructionTemplate {
  id: ManagerInstructionId;
  context: ManagerInstructionContext;
  posGroups: ManagerInstructionPosGroup[];
  exactPositions?: Position[];
  titleTh: string;
  subtitleTh: string;
  conditionLabelTh: string;
  reasonTemplateTh: string;
  targetCount?: number;
  ratingTarget?: number;
  trustReward: number;
  ratingReward: number;
  moraleReward: number;
  trustPenalty: number;
  pitchBehavior: TouchlinePitchBehavior;
}

export function getInstructionPosGroup(pos: Position): ManagerInstructionPosGroup {
  if (pos === 'GK') return 'gk';
  if (pos === 'ST' || pos === 'LW' || pos === 'RW') return 'attacker';
  if (pos === 'CAM' || pos === 'CM' || pos === 'CDM') return 'midfielder';
  return 'defender';
}

const MANAGER_INSTRUCTIONS_CATALOG: readonly ManagerInstructionTemplate[] = [
  // =====================================================
  // LEADING LATE (นาที 65+ ขณะทีมนำ) - 5 รูปแบบ
  // =====================================================
  {
    id: 'defend_deep_block',
    context: 'leading_late',
    posGroups: ['attacker', 'midfielder', 'defender', 'gk'],
    titleTh: 'ลงมาช่วยเกมรับต่ำ',
    subtitleTh: 'ถอยแนวรับให้กระชับในแดนตัวเอง ปิดพื้นที่หน้ากรอบเขตโทษ',
    conditionLabelTh: 'ไม่เสียประตูเพิ่มช่วงท้ายเกม (หรือสกัดบอล 2+ ครั้ง) และห้ามโดนใบแดง',
    reasonTemplateTh: 'ทีมกำลังขึ้นนำในช่วงท้ายเกม โค้ชสั่งให้ถอยลงมาช่วยเกมรับต่ำและรักษาระเบียบแนวรับให้เหนียวแน่น',
    targetCount: 2,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: -0.09,
      pressIntensityShift: -0.18,
      passTempoBias: 'short_safe',
      movementBias: 'drop_deep_defend',
      shootUrgencyShift: -0.25,
      foulRiskMultiplier: 0.8,
      dribbleTimerMultiplier: 1.12,
    },
  },
  {
    id: 'hold_possession_tempo',
    context: 'leading_late',
    posGroups: ['attacker', 'midfielder', 'defender', 'gk'],
    titleTh: 'เน้นครองบอลดึงจังหวะไม่เสียบอลง่าย',
    subtitleTh: 'ต่อบอลสั้นปลอดภัย ดึงเวลาปิดเกมและห้ามเสียการครองบอลสุ่มเสี่ยง',
    conditionLabelTh: 'จ่ายบอลสำเร็จ 10+ ครั้ง, เสียบอลไม่เกิน 2 ครั้ง และไม่โดนคาดโทษ',
    reasonTemplateTh: 'นำอยู่ช่วงท้ายเกม โค้ชกำชับให้เน้นครองบอลดึงจังหวะ ถ่ายบอลสั้นปลอดภัยอย่าฝืนเลี้ยงจนเสียบอลง่าย',
    targetCount: 10,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: -0.04,
      pressIntensityShift: -0.12,
      passTempoBias: 'short_safe',
      movementBias: 'hold_possession',
      shootUrgencyShift: -0.22,
      foulRiskMultiplier: 0.72,
      dribbleTimerMultiplier: 1.24,
    },
  },
  {
    id: 'midfield_tackle_cautious',
    context: 'leading_late',
    posGroups: ['midfielder', 'defender'],
    titleTh: 'เข้าปะทะตัดเกมแดนกลาง (ระวังใบเหลือง/แดง)',
    subtitleTh: 'ชิงจังหวะตัดเกมกลางสนามให้แม่นยำ แต่ห้ามทำฟาวล์รุนแรงจนโดนคาดโทษ',
    conditionLabelTh: 'สกัด/ตัดบอล 2+ ครั้ง และ 0 ใบเหลือง 0 ใบแดง',
    reasonTemplateTh: 'คู่แข่งเร่งเกมบุกช่วงท้าย โค้ชสั่งให้เข้าปะทะตัดเกมแดนกลางอย่างชาญฉลาด โดยต้องระวังไม่ให้โดนใบเหลือง/แดง',
    targetCount: 2,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: -0.05,
      pressIntensityShift: 0.08,
      passTempoBias: 'short_safe',
      movementBias: 'cautious_tackle',
      shootUrgencyShift: -0.15,
      foulRiskMultiplier: 0.7,
      dribbleTimerMultiplier: 1.05,
    },
  },
  {
    id: 'compact_wing_cover',
    context: 'leading_late',
    posGroups: ['attacker', 'defender'],
    exactPositions: ['LW', 'RW', 'LB', 'RB'],
    titleTh: 'บีบพื้นที่ริมเส้นปิดช่องครอส',
    subtitleTh: 'ถอยมาซ้อนฟูลแบ็ก/ปีก ปิดทางเปิดบอลจากด้านข้างเข้าเขตโทษ',
    conditionLabelTh: 'สกัด/ตัดบอล 2+ ครั้ง และไม่เสียประตูเพิ่มช่วงท้ายเกม',
    reasonTemplateTh: 'คู่แข่งพยายามโยนบอลจากริมเส้น โค้ชสั่งให้คุณลงมาช่วยปิดช่องครอสด้านข้างจนจบเกม',
    targetCount: 2,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: -0.07,
      pressIntensityShift: -0.05,
      passTempoBias: 'short_safe',
      movementBias: 'wing_cover',
      shootUrgencyShift: -0.2,
      foulRiskMultiplier: 0.82,
      dribbleTimerMultiplier: 1.08,
    },
  },
  {
    id: 'counter_outlet_hold',
    context: 'leading_late',
    posGroups: ['attacker'],
    exactPositions: ['ST', 'LW', 'RW'],
    titleTh: 'พักบอลแดนหน้าถ่วงเวลาเปลี่ยนจังหวะ',
    subtitleTh: 'ค้ำพักบอลในแดนคู่แข่ง รอเพื่อนเติมหรือต่อบอลปลอดภัยไม่เสียบอลง่าย',
    conditionLabelTh: 'จ่ายบอลสำเร็จ 8+ ครั้ง (หรือมีส่วนร่วมประตู) และเสียบอลไม่เกิน 2 ครั้ง',
    reasonTemplateTh: 'ทีมต้องการประคองสกอร์นำ โค้ชสั่งให้คุณช่วยเก็บบอลแดนหน้า ดึงเวลาให้แนวรับได้หายใจ',
    targetCount: 8,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: -0.03,
      pressIntensityShift: -0.1,
      passTempoBias: 'hold_up',
      movementBias: 'hold_up_front',
      shootUrgencyShift: -0.08,
      foulRiskMultiplier: 0.78,
      dribbleTimerMultiplier: 1.28,
    },
  },

  // =====================================================
  // TRAILING (ทีมกำลังตามหลัง) - 6 รูปแบบ
  // =====================================================
  {
    id: 'high_press_front',
    context: 'trailing',
    posGroups: ['attacker', 'midfielder', 'defender'],
    exactPositions: ['ST', 'LW', 'RW', 'CAM', 'CM', 'LB', 'RB'],
    titleTh: 'ดันสูงไล่เพรสซิ่งแดนบน',
    subtitleTh: 'บีบกดดันกองหลังคู่แข่งตั้งแต่แดนหน้า เพื่อแย่งบอลกลับมาบุกทันที',
    conditionLabelTh: 'สกัด/ตัดบอล 2+ ครั้ง หรือ สร้างโอกาสยิง 2+ ครั้ง (เรตติ้ง 7.0+)',
    reasonTemplateTh: 'ทีมกำลังตกเป็นฝ่ายตามหลัง โค้ชสั่งให้ดันไลน์ขึ้นสูงและไล่เพรสซิ่งแดนบนอย่างดุดัน',
    targetCount: 2,
    ratingTarget: 7.0,
    trustReward: 2,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.085,
      pressIntensityShift: 0.28,
      passTempoBias: 'through_vertical',
      movementBias: 'high_press',
      shootUrgencyShift: 0.22,
      foulRiskMultiplier: 1.15,
      dribbleTimerMultiplier: 0.82,
    },
  },
  {
    id: 'crash_penalty_box',
    context: 'trailing',
    posGroups: ['attacker', 'midfielder'],
    exactPositions: ['ST', 'LW', 'RW', 'CAM', 'CM'],
    titleTh: 'เติมเกมรุกเข้ากรอบเขตโทษ',
    subtitleTh: 'สปีดเข้าพื้นที่อันตรายหน้าปากประตู เพื่อเพิ่มตัวเลือกในการจบสกอร์',
    conditionLabelTh: 'ยิงประตูได้ 1+ ลูก หรือ ยิงเข้ากรอบ 2+ ครั้ง หรือ เติมเข้าเขตโทษ 3+ ครั้ง',
    reasonTemplateTh: 'ต้องทวงประตูคืนด่วน! โค้ชสั่งให้คุณเติมเกมรุกเข้ากรอบเขตโทษทุกจังหวะที่บอลถูกพาขึ้นหน้า',
    targetCount: 2,
    trustReward: 2,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.075,
      pressIntensityShift: 0.16,
      passTempoBias: 'through_vertical',
      movementBias: 'box_crash',
      shootUrgencyShift: 0.28,
      foulRiskMultiplier: 1.02,
      dribbleTimerMultiplier: 0.84,
    },
  },
  {
    id: 'shoot_on_sight',
    context: 'trailing',
    posGroups: ['attacker', 'midfielder'],
    exactPositions: ['ST', 'LW', 'RW', 'CAM', 'CM'],
    titleTh: 'หาจังหวะยิงประตูทันทีที่มีโอกาส',
    subtitleTh: 'ไม่ต้องแต่งบอลมากเกินไป เปิดช่องได้ให้สับไกทวงประตูทันที',
    conditionLabelTh: 'ยิงประตูได้ หรือ มีโอกาสยิงรวม 3+ ครั้ง (เข้ากรอบ 2+ ครั้ง)',
    reasonTemplateTh: 'เวลาเหลือน้อยและทีมยังตามอยู่ โค้ชสั่งให้กล้าตัดสินใจยิงประตูทันทีที่มีพื้นที่สับไก',
    targetCount: 3,
    trustReward: 2,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.065,
      pressIntensityShift: 0.14,
      passTempoBias: 'through_vertical',
      movementBias: 'shoot_on_sight',
      shootUrgencyShift: 0.35,
      foulRiskMultiplier: 1.0,
      dribbleTimerMultiplier: 0.8,
    },
  },
  {
    id: 'overlap_attack_cross',
    context: 'trailing',
    posGroups: ['attacker', 'defender'],
    exactPositions: ['LW', 'RW', 'LB', 'RB'],
    titleTh: 'เติมเกมรุกสุดเส้นเปิดบอลเข้าเขตโทษ',
    subtitleTh: 'โอเวอร์แลปฉีกแนวรับริมเส้นและเปิดป้อนเข้ากลางให้เพื่อนเข้าชาร์จ',
    conditionLabelTh: 'แอสซิสต์ 1+ ครั้ง หรือ คีย์พาส 2+ ครั้ง หรือ จ่ายบอลสำเร็จ 12+ ครั้ง',
    reasonTemplateTh: 'คู่แข่งถอยรับแน่นเพื่อรักษาสกอร์ โค้ชสั่งให้เติมสุดเส้นริมขวา/ซ้ายเพื่อครอสบอลเจาะแนวรับ',
    targetCount: 2,
    trustReward: 2,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.07,
      pressIntensityShift: 0.14,
      passTempoBias: 'through_vertical',
      movementBias: 'wide_overlap',
      shootUrgencyShift: 0.18,
      foulRiskMultiplier: 1.04,
      dribbleTimerMultiplier: 0.85,
    },
  },
  {
    id: 'all_out_vertical_pass',
    context: 'trailing',
    posGroups: ['midfielder', 'defender', 'gk'],
    titleTh: 'จ่ายบอลแนวลึกเร่งเกมทวงประตูคืน',
    subtitleTh: 'เร่งจังหวะออกบอลขึ้นหน้าอย่างรวดเร็ว เจาะช่องว่างแนวรับคู่แข่ง',
    conditionLabelTh: 'จ่ายบอลสำเร็จ 12+ ครั้ง หรือ แอสซิสต์ / คีย์พาส 2+ ครั้ง',
    reasonTemplateTh: 'ทีมต้องการประตูตีเสมอ โค้ชสั่งให้เร่งสปีดบอลและกล้าจ่ายทะลุไลน์แนวตั้งขึ้นแดนหน้าทันที',
    targetCount: 12,
    trustReward: 2,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.06,
      pressIntensityShift: 0.16,
      passTempoBias: 'through_vertical',
      movementBias: 'vertical_pass',
      shootUrgencyShift: 0.16,
      foulRiskMultiplier: 1.05,
      dribbleTimerMultiplier: 0.78,
    },
  },
  {
    id: 'win_ball_fast_transition',
    context: 'trailing',
    posGroups: ['midfielder', 'defender'],
    titleTh: 'ชิงตัดบอลแดนกลางแล้วโต้กลับเร็ว',
    subtitleTh: 'เข้าแย่งบอลกลางสนามทันทีที่เสียครองบอล แล้วออกบอลสวนกลับทันที',
    conditionLabelTh: 'สกัด/ตัดบอล 2+ ครั้ง และ จ่ายบอลสำเร็จ 8+ ครั้ง',
    reasonTemplateTh: 'โค้ชต้องการให้คุณเป็นจุดเปลี่ยนแดนกลาง—ชิงตัดบอลคืนให้ไวแล้วดีดบอลโต้กลับเร็วทันที',
    targetCount: 2,
    trustReward: 2,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.055,
      pressIntensityShift: 0.24,
      passTempoBias: 'through_vertical',
      movementBias: 'high_press',
      shootUrgencyShift: 0.14,
      foulRiskMultiplier: 1.12,
      dribbleTimerMultiplier: 0.82,
    },
  },

  // =====================================================
  // DRAWING / OPENING (สกอร์เสมอกัน / ต้นเกม 0-0) - 9 รูปแบบ
  // =====================================================
  {
    id: 'through_ball_playmaker',
    context: 'drawing',
    posGroups: ['midfielder', 'attacker'],
    exactPositions: ['CAM', 'CM', 'LW', 'RW', 'ST'],
    titleTh: 'จ่ายบอลทะลุช่องทำเกม',
    subtitleTh: 'มองหาช่องว่างหลังแนวรับและจ่ายบอลตัดแผงกองหลังให้เพื่อนหลุดเดี่ยว',
    conditionLabelTh: 'แอสซิสต์ 1+ หรือ คีย์พาส 2+ หรือ จ่ายบอลสำเร็จ 12+ (เรตติ้ง 7.1+)',
    reasonTemplateTh: 'เกมยังเสมอกันอยู่ โค้ชมอบอิสระให้คุณส่องช่องว่างและจ่ายบอลทะลุช่องทำลายเกมรับคู่แข่ง',
    targetCount: 12,
    ratingTarget: 7.1,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.025,
      pressIntensityShift: 0.06,
      passTempoBias: 'through_vertical',
      movementBias: 'through_ball',
      shootUrgencyShift: 0.1,
      foulRiskMultiplier: 0.96,
      dribbleTimerMultiplier: 0.95,
    },
  },
  {
    id: 'dribble_draw_foul',
    context: 'drawing',
    posGroups: ['attacker', 'midfielder'],
    exactPositions: ['ST', 'LW', 'RW', 'CAM', 'CM'],
    titleTh: 'เลี้ยงกินตัวเรียกฟาวล์หน้ากรอบ',
    subtitleTh: 'กล้าดวล 1 ต่อ 1 ในพื้นที่อันตรายเพื่อเจาะแนวรับหรือเรียกฟรีคิกระยะหวังผล',
    conditionLabelTh: 'เข้ากรอบ/สร้างโอกาส 2+ ครั้ง และเสียบอลไม่เกิน 2 ครั้ง (เรตติ้ง 7.2+)',
    reasonTemplateTh: 'แนวรับคู่แข่งยืนคุมโซนเหนียวแน่น โค้ชสั่งให้กล้าเลี้ยงกินตัวดวล 1 ต่อ 1 กดดันหรือเรียกฟาวล์หน้ากรอบ',
    targetCount: 2,
    ratingTarget: 7.2,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.035,
      pressIntensityShift: 0.08,
      passTempoBias: 'balanced',
      movementBias: 'dribble_foul',
      shootUrgencyShift: 0.15,
      foulRiskMultiplier: 0.98,
      dribbleTimerMultiplier: 1.08,
    },
  },
  {
    id: 'draw_markers_space',
    context: 'drawing',
    posGroups: ['attacker', 'midfielder'],
    exactPositions: ['ST', 'LW', 'RW', 'CAM'],
    titleTh: 'ดึงตัวประกบเปิดพื้นที่ให้เพื่อนร่วมทีม',
    subtitleTh: 'เคลื่อนที่สลับตำแหน่งระหว่างไลน์ ลากกองหลังคู่แข่งให้หลุดโซน',
    conditionLabelTh: 'แอสซิสต์/คีย์พาส 1+ หรือ ทีมยิงเข้ากรอบ 3+ ครั้ง (เรตติ้ง 7.1+)',
    reasonTemplateTh: 'โค้ชสั่งให้คุณขยับหลอกดึงตัวประกบออกจากตำแหน่ง เพื่อเปิดช่องว่างให้เพื่อนสอดเข้าทำประตู',
    targetCount: 3,
    ratingTarget: 7.1,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.03,
      pressIntensityShift: 0.08,
      passTempoBias: 'balanced',
      movementBias: 'draw_markers',
      shootUrgencyShift: 0.12,
      foulRiskMultiplier: 0.94,
      dribbleTimerMultiplier: 1.0,
    },
  },
  {
    id: 'half_space_finish',
    context: 'drawing',
    posGroups: ['attacker', 'midfielder'],
    exactPositions: ['ST', 'LW', 'RW', 'CAM'],
    titleTh: 'เจาะพื้นที่ฮาล์ฟสเปซ / หาช่องยิง',
    subtitleTh: 'สอดแทรกระหว่างฟูลแบ็กกับเซ็นเตอร์แบ็กแล้วหาจังหวะยิงตรงกรอบ',
    conditionLabelTh: 'ยิงเข้ากรอบอย่างน้อย 2 ครั้ง หรือ ยิงประตูได้',
    reasonTemplateTh: 'โค้ชต้องการความเฉียบคมหน้าปากประตู สั่งให้คุณแทรกช่องฮาล์ฟสเปซและจบสกอร์ให้เด็ดขาด',
    targetCount: 2,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.04,
      pressIntensityShift: 0.1,
      passTempoBias: 'through_vertical',
      movementBias: 'box_crash',
      shootUrgencyShift: 0.24,
      foulRiskMultiplier: 0.98,
      dribbleTimerMultiplier: 0.92,
    },
  },
  {
    id: 'midfield_tempo',
    context: 'drawing',
    posGroups: ['midfielder', 'defender'],
    exactPositions: ['CAM', 'CM', 'CDM', 'LB', 'RB'],
    titleTh: 'คุมจังหวะและเชื่อมเกมแดนกลาง',
    subtitleTh: 'หมุนบอลเชื่อมเกมให้ทีมเหนือกว่าและรักษามาตรฐานฟอร์มตลอดนัด',
    conditionLabelTh: 'จ่ายบอลสำเร็จ 12+ ครั้ง และเรตติ้ง 7.3 ขึ้นไป',
    reasonTemplateTh: 'โค้ชมอบบทบาทห้องเครื่องคุมจังหวะเกมและต่อบอลขับเคลื่อนทีมให้เหนือกว่าคู่แข่ง',
    targetCount: 12,
    ratingTarget: 7.3,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.015,
      pressIntensityShift: 0.04,
      passTempoBias: 'short_safe',
      movementBias: 'hold_possession',
      shootUrgencyShift: 0.0,
      foulRiskMultiplier: 0.9,
      dribbleTimerMultiplier: 0.95,
    },
  },
  {
    id: 'win_aerial_duels_box',
    context: 'drawing',
    posGroups: ['defender', 'midfielder', 'gk'],
    exactPositions: ['CB', 'LB', 'RB', 'CDM', 'GK'],
    titleTh: 'คุมกรอบเขตโทษและตัดเกมรุกคู่แข่ง',
    subtitleTh: 'อ่านทางบอลดักจังหวะหน้าเขตโทษและป้องกันลูกอันตรายให้เฉียบขาด',
    conditionLabelTh: 'สกัด/ตัดบอล 2+ ครั้ง (หรือ GK เซฟ) และทีมเสียไม่เกิน 1 ประตู',
    reasonTemplateTh: 'เกมรุกคู่แข่งอันตราย โค้ชฝากแนวรับให้คุมโซนหน้าเขตโทษและตัดจังหวะสุดท้ายให้เด็ดขาด',
    targetCount: 2,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: -0.04,
      pressIntensityShift: 0.05,
      passTempoBias: 'short_safe',
      movementBias: 'drop_deep_defend',
      shootUrgencyShift: -0.1,
      foulRiskMultiplier: 0.85,
      dribbleTimerMultiplier: 0.98,
    },
  },
  {
    id: 'disciplined_play',
    context: 'drawing',
    posGroups: ['attacker', 'midfielder', 'defender', 'gk'],
    titleTh: 'เล่นอย่างมีวินัยคุมเกมรัดกุม',
    subtitleTh: 'เข้าบอลสะอาดและรักษาการครองบอล ไม่เสียใบเหลือง/แดงหรือเสียบอลง่าย',
    conditionLabelTh: '0 ใบเหลือง 0 ใบแดง และเสียบอลไม่เกิน 2 ครั้ง',
    reasonTemplateTh: 'ผู้ตัดสินเกมนี้เข้มงวดมาก โค้ชกำชับให้เล่นรัดกุม มีวินัย และห้ามเสียใบคาดโทษหรือเสียบอลโฉ่งฉ่าง',
    targetCount: 0,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: -0.02,
      pressIntensityShift: -0.08,
      passTempoBias: 'short_safe',
      movementBias: 'cautious_tackle',
      shootUrgencyShift: -0.05,
      foulRiskMultiplier: 0.68,
      dribbleTimerMultiplier: 1.05,
    },
  },
  {
    id: 'press_trap_sideline',
    context: 'drawing',
    posGroups: ['midfielder', 'defender', 'attacker'],
    exactPositions: ['LW', 'RW', 'CAM', 'CM', 'CDM', 'LB', 'RB'],
    titleTh: 'บีบเพรสซิ่งปิดมุมจ่ายคู่แข่ง',
    subtitleTh: 'ไล่บีบคู่แข่งเข้ามุมอับริมเส้นแล้วชิงแย่งบอลกลับมาครอง',
    conditionLabelTh: 'สกัด/ตัดบอล 2+ ครั้ง และทีมครองบอล 48%+ (หรือจ่ายบอล 10+)',
    reasonTemplateTh: 'โค้ชวางกับดักเพรสซิ่งด้านข้าง สั่งให้คุณช่วยบีบมุมจ่ายและชิงบอลคืนในแดนกลาง',
    targetCount: 2,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.04,
      pressIntensityShift: 0.22,
      passTempoBias: 'balanced',
      movementBias: 'high_press',
      shootUrgencyShift: 0.08,
      foulRiskMultiplier: 1.06,
      dribbleTimerMultiplier: 0.9,
    },
  },
  {
    id: 'box_to_box_support',
    context: 'drawing',
    posGroups: ['midfielder', 'defender'],
    exactPositions: ['CAM', 'CM', 'CDM', 'LB', 'RB'],
    titleTh: 'วิ่งขึ้น-ลงเชื่อมเกมรุกและรับ',
    subtitleTh: 'ช่วยซ้อนเกมรับแล้วสอดขึ้นสนับสนุนแนวรุกตลอดทั้งสองฝั่งสนาม',
    conditionLabelTh: 'จ่ายบอล 10+ ครั้ง และมีส่วนร่วมเกมรับ/รุก (สกัดหรือเข้ากรอบ 1+)',
    reasonTemplateTh: 'เกมแดนกลางเบียดกันสูสี โค้ชสั่งให้คุณวิ่งเชื่อมเกมทั้งรุกและรับแบบ Box-to-Box ตลอดเกม',
    targetCount: 10,
    trustReward: 1,
    ratingReward: 0.3,
    moraleReward: 2,
    trustPenalty: 3,
    pitchBehavior: {
      lineHeightShift: 0.015,
      pressIntensityShift: 0.14,
      passTempoBias: 'balanced',
      movementBias: 'balanced',
      shootUrgencyShift: 0.1,
      foulRiskMultiplier: 0.96,
      dribbleTimerMultiplier: 0.92,
    },
  },
];

function buildInstructionFromTemplate(
  tpl: ManagerInstructionTemplate,
  opponent: Club | null | undefined,
  save: CareerSave
): ManagerInstruction {
  const oppTactics = opponent ? getOpponentClubTactics(opponent) : null;
  const oppLabel = opponent ? `${opponent.name}${oppTactics ? ` (${oppTactics.formation})` : ''}` : 'คู่แข่ง';
  const captainPrefix = save.player.isClubCaptain ? '[กัปตันทีม] ' : '';
  return {
    id: tpl.id,
    context: tpl.context,
    posGroups: tpl.posGroups,
    exactPositions: tpl.exactPositions,
    titleTh: tpl.titleTh,
    subtitleTh: tpl.subtitleTh,
    conditionLabelTh: tpl.conditionLabelTh,
    managerReasonTh: `${captainPrefix}ดวลกับ ${oppLabel}: ${tpl.reasonTemplateTh}`,
    targetCount: tpl.targetCount,
    ratingTarget: tpl.ratingTarget,
    trustReward: tpl.trustReward,
    ratingReward: tpl.ratingReward,
    moraleReward: tpl.moraleReward,
    trustPenalty: tpl.trustPenalty,
    pitchBehavior: tpl.pitchBehavior,
  };
}

function selectInstructionTemplate(params: {
  context: ManagerInstructionContext;
  position: Position;
  excludeIds?: (ManagerInstructionId | null | undefined)[];
  recentIds?: ManagerInstructionId[];
  preferredIds?: ManagerInstructionId[];
  seed: number;
}): ManagerInstructionTemplate {
  const posGroup = getInstructionPosGroup(params.position);
  const excludeSet = new Set(
    (params.excludeIds ?? []).filter((x): x is ManagerInstructionId => Boolean(x))
  );
  const recentSet = new Set(params.recentIds ?? []);

  const matchesPosition = (t: ManagerInstructionTemplate) =>
    t.posGroups.includes(posGroup) &&
    (!t.exactPositions || t.exactPositions.includes(params.position));

  if (params.preferredIds && params.preferredIds.length > 0) {
    for (const prefId of params.preferredIds) {
      const exactPref = MANAGER_INSTRUCTIONS_CATALOG.find(
        (t) => t.id === prefId && matchesPosition(t) && !excludeSet.has(t.id)
      );
      if (exactPref) return exactPref;
    }
    for (const prefId of params.preferredIds) {
      const groupPref = MANAGER_INSTRUCTIONS_CATALOG.find(
        (t) => t.id === prefId && t.posGroups.includes(posGroup) && !excludeSet.has(t.id)
      );
      if (groupPref) return groupPref;
    }
    for (const prefId of params.preferredIds) {
      const anyPref = MANAGER_INSTRUCTIONS_CATALOG.find(
        (t) => t.id === prefId && matchesPosition(t)
      );
      if (anyPref) return anyPref;
    }
  }

  let pool = MANAGER_INSTRUCTIONS_CATALOG.filter(
    (t) => t.context === params.context && matchesPosition(t) && !excludeSet.has(t.id)
  );
  if (pool.length === 0) {
    pool = MANAGER_INSTRUCTIONS_CATALOG.filter(
      (t) => t.context === params.context && t.posGroups.includes(posGroup) && !excludeSet.has(t.id)
    );
  }
  if (pool.length === 0) {
    pool = MANAGER_INSTRUCTIONS_CATALOG.filter(
      (t) => matchesPosition(t) && !excludeSet.has(t.id)
    );
  }
  if (pool.length === 0) {
    pool = MANAGER_INSTRUCTIONS_CATALOG.filter((t) => t.context === params.context && matchesPosition(t));
  }
  if (pool.length === 0) {
    pool = MANAGER_INSTRUCTIONS_CATALOG.filter((t) => t.posGroups.includes(posGroup));
  }
  if (pool.length === 0) {
    pool = [...MANAGER_INSTRUCTIONS_CATALOG];
  }

  const nonRecent = pool.filter((t) => !recentSet.has(t.id));
  const finalPool = nonRecent.length > 0 ? nonRecent : pool;
  return finalPool[Math.abs(params.seed) % finalPool.length];
}

export function getManagerInstructionCatalog(): readonly ManagerInstructionTemplate[] {
  return MANAGER_INSTRUCTIONS_CATALOG;
}

export function getPreMatchManagerInstruction(
  save: CareerSave,
  customOpponent?: Club | null
): ManagerInstruction {
  const club = getClubById(save.contract.clubId);
  const league = getLeagueById(save.contract.leagueId);
  const opponent =
    customOpponent ??
    getScheduledMatchForClub(league.id, club.id, save.season, save.week).opponent ??
    FREE_AGENT_CLUB;
  const { primary: effPos } = getEffectiveMatchPosition(save);
  const preAi = getAiManagerPreMatchTactics(save, opponent);

  const seed = Math.abs(
    save.season * 37 +
      save.week * 19 +
      effPos.charCodeAt(0) * 7 +
      opponent.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  );

  const chosen = selectInstructionTemplate({
    context: preAi.plan.targetInstructionContext,
    position: effPos,
    excludeIds: [save.lastManagerInstructionId],
    recentIds: save.recentManagerInstructionIds,
    preferredIds: preAi.plan.preferredInstructionIds,
    seed,
  });

  return buildInstructionFromTemplate(chosen, opponent, save);
}

export function getDynamicTouchlineInstruction(
  save: CareerSave,
  params: {
    minute: number;
    teamScore: number;
    opponentScore: number;
    excludeIds?: (ManagerInstructionId | null | undefined)[];
    opponent?: Club | null;
    overrideContext?: ManagerInstructionContext;
    preferredInstructionIds?: ManagerInstructionId[];
  }
): ManagerInstruction | null {
  const { primary: effPos } = getEffectiveMatchPosition(save);
  const context: ManagerInstructionContext =
    params.overrideContext ??
    (params.teamScore > params.opponentScore && params.minute >= 65
      ? 'leading_late'
      : params.teamScore < params.opponentScore
      ? 'trailing'
      : 'drawing');

  const seed = Math.abs(
    save.season * 43 +
      save.week * 23 +
      Math.floor(params.minute) * 11 +
      params.teamScore * 5 +
      params.opponentScore * 7
  );

  const chosen = selectInstructionTemplate({
    context,
    position: effPos,
    excludeIds: [save.lastManagerInstructionId, ...(params.excludeIds ?? [])],
    recentIds: save.recentManagerInstructionIds,
    preferredIds: params.preferredInstructionIds,
    seed,
  });

  return buildInstructionFromTemplate(chosen, params.opponent, save);
}

const CAUTIOUS_DISCIPLINE_IDS = new Set<ManagerInstructionId>([
  'defend_deep_block',
  'hold_possession_tempo',
  'midfield_tackle_cautious',
  'compact_wing_cover',
  'counter_outlet_hold',
  'disciplined_play',
]);

export function evaluateManagerInstructionProgress(
  instruction: ManagerInstruction | null | undefined,
  params: {
    rating: number;
    playerGoals: number;
    playerAssists?: number;
    goalsConceded: number;
    teamScore?: number;
    opponentScore?: number;
    hasRedCard?: boolean;
    tacticalReport?: MatchTacticalReport;
    events?: MatchEvent[];
    isClubCaptain?: boolean;
    userPlayerId?: string;
  }
): {
  completed: boolean;
  violated: boolean;
  progressSummaryTh: string;
  violationReasonTh?: string;
} {
  if (!instruction) {
    return { completed: false, violated: false, progressSummaryTh: '-' };
  }

  const rep = params.tacticalReport;
  const events = params.events ?? [];
  const yellowCountFromEvents = events.filter(
    (e) =>
      e.isPlayerHighlight &&
      e.cardType !== 'red' &&
      !e.text.includes('ใบแดง') &&
      (e.type === 'YELLOW' || e.text.includes('ใบเหลือง'))
  ).length;
  const userHasRedCard = didUserPlayerGetRedCard({
    userPlayerId: params.userPlayerId,
    hasRedCard: params.hasRedCard,
    tacticalReport: rep,
    events,
  });

  const shotsOnTarget = rep
    ? rep.shotsOnTarget
    : Math.max(params.playerGoals, params.rating >= 7.8 ? 3 : params.rating >= 7.0 ? 2 : 1);
  const userShots = rep?.userShots ?? Math.max(shotsOnTarget, params.playerGoals + 1);
  const passesCompleted = rep
    ? rep.passesCompleted
    : Math.round(9 + Math.max(0, params.rating - 6.0) * 4);
  const tacklesWon = rep
    ? rep.tacklesWon + (rep.interceptions ?? 0)
    : events.filter((e) => e.type === 'TACKLE' && e.isPlayerHighlight).length +
      (params.rating >= 7.3 ? 2 : 1);
  const keyPasses =
    (rep?.keyPasses ?? 0) +
    events.filter((e) => e.isPlayerHighlight && (e.type === 'KEY_PASS' || e.type === 'ASSIST')).length;
  const boxEntries = rep?.boxEntries ?? (shotsOnTarget + params.playerGoals);
  const turnovers = rep?.turnovers ?? (params.rating < 6.2 ? 3 : 1);
  const playerYellows = rep ? rep.playerYellows : yellowCountFromEvents;
  const playerReds = rep ? rep.playerReds : userHasRedCard ? 1 : 0;
  const assists = params.playerAssists ?? 0;
  const concededSinceSwitch = rep?.goalsConcededSinceSwitch ?? params.goalsConceded;
  const neglectStrikes = rep?.neglectStrikes ?? 0;
  const subbedOffMinute = rep?.subbedOffMinute ?? null;
  const subbedOffReason = rep?.subbedOffReason;

  let completed = false;
  let progressSummaryTh = '';

  switch (instruction.id) {
    case 'defend_deep_block': {
      completed =
        !userHasRedCard &&
        playerReds === 0 &&
        (concededSinceSwitch === 0 || (params.goalsConceded <= 1 && tacklesWon >= 2));
      progressSummaryTh = `เสียเพิ่ม ${concededSinceSwitch} ลูก · สกัด ${tacklesWon} ครั้ง · ใบแดง ${playerReds}`;
      break;
    }
    case 'hold_possession_tempo': {
      completed = passesCompleted >= 10 && turnovers <= 2 && playerYellows === 0 && playerReds === 0;
      progressSummaryTh = `จ่าย ${passesCompleted}/10 · เสียบอล ${turnovers}/2 · ใบเตือน ${playerYellows + playerReds}`;
      break;
    }
    case 'midfield_tackle_cautious': {
      completed = tacklesWon >= 2 && playerYellows === 0 && playerReds === 0 && !userHasRedCard;
      progressSummaryTh = `สกัด/ตัดบอล ${tacklesWon}/2 · เหลือง ${playerYellows} · แดง ${playerReds}`;
      break;
    }
    case 'compact_wing_cover': {
      completed = tacklesWon >= 2 && (concededSinceSwitch === 0 || params.goalsConceded <= 1);
      progressSummaryTh = `สกัดริมเส้น ${tacklesWon}/2 · เสียเพิ่ม ${concededSinceSwitch} ลูก`;
      break;
    }
    case 'counter_outlet_hold': {
      completed = (passesCompleted >= 8 || params.playerGoals > 0 || assists > 0) && turnovers <= 2;
      progressSummaryTh = `จ่ายเก็บบอล ${passesCompleted}/8 · เสียบอล ${turnovers}/2`;
      break;
    }
    case 'high_press_front': {
      completed = (tacklesWon >= 2 || keyPasses >= 2 || shotsOnTarget >= 2) && params.rating >= 7.0;
      progressSummaryTh = `ตัดบอล ${tacklesWon} · สร้างโอกาส ${Math.max(keyPasses, shotsOnTarget)} · เรตติ้ง ${params.rating.toFixed(1)}/7.0`;
      break;
    }
    case 'crash_penalty_box': {
      completed = params.playerGoals >= 1 || shotsOnTarget >= 2 || boxEntries >= 3;
      progressSummaryTh = `ยิง ${params.playerGoals} ประตู · เข้ากรอบ ${shotsOnTarget}/2 · เข้าเขตโทษ ${boxEntries}/3`;
      break;
    }
    case 'shoot_on_sight': {
      completed = params.playerGoals >= 1 || userShots >= 3 || shotsOnTarget >= 2;
      progressSummaryTh = `ยิงรวม ${userShots}/3 · เข้ากรอบ ${shotsOnTarget}/2 · ประตู ${params.playerGoals}`;
      break;
    }
    case 'overlap_attack_cross': {
      completed = assists >= 1 || keyPasses >= 2 || passesCompleted >= 12;
      progressSummaryTh = `แอสซิสต์ ${assists} · คีย์พาส ${keyPasses}/2 · จ่าย ${passesCompleted}/12`;
      break;
    }
    case 'all_out_vertical_pass': {
      completed = passesCompleted >= 12 || assists >= 1 || keyPasses >= 2;
      progressSummaryTh = `จ่ายขึ้นหน้า ${passesCompleted}/12 · คีย์พาส/แอสซิสต์ ${keyPasses + assists}`;
      break;
    }
    case 'win_ball_fast_transition': {
      completed = tacklesWon >= 2 && passesCompleted >= 8;
      progressSummaryTh = `ตัดบอล ${tacklesWon}/2 · จ่ายโต้กลับ ${passesCompleted}/8`;
      break;
    }
    case 'through_ball_playmaker': {
      completed = assists >= 1 || keyPasses >= 2 || (passesCompleted >= 12 && params.rating >= 7.1);
      progressSummaryTh = `แอสซิสต์ ${assists} · คีย์พาส ${keyPasses} · จ่าย ${passesCompleted}/12 (เรต ${params.rating.toFixed(1)})`;
      break;
    }
    case 'dribble_draw_foul': {
      completed = (boxEntries >= 2 || keyPasses >= 1) && turnovers <= 2 && params.rating >= 7.2;
      progressSummaryTh = `เจาะพื้นที่ ${boxEntries}/2 · เสียบอล ${turnovers}/2 · เรต ${params.rating.toFixed(1)}/7.2`;
      break;
    }
    case 'draw_markers_space': {
      completed = (assists >= 1 || keyPasses >= 1 || shotsOnTarget >= 2) && params.rating >= 7.1;
      progressSummaryTh = `เปิดช่อง/คีย์พาส ${keyPasses + assists} · ทีมเข้ากรอบ ${shotsOnTarget} · เรต ${params.rating.toFixed(1)}/7.1`;
      break;
    }
    case 'half_space_finish': {
      completed = params.playerGoals >= 1 || shotsOnTarget >= 2;
      progressSummaryTh = `ยิง ${params.playerGoals} ประตู · เข้ากรอบ ${shotsOnTarget}/2 ครั้ง`;
      break;
    }
    case 'midfield_tempo': {
      completed = passesCompleted >= 12 && params.rating >= 7.3;
      progressSummaryTh = `จ่ายบอลสำเร็จ ${passesCompleted}/12 ครั้ง · เรตติ้ง ${params.rating.toFixed(1)}/7.3`;
      break;
    }
    case 'win_aerial_duels_box': {
      const savesCount = events.filter((e) => e.isPlayerHighlight && e.type === 'SAVE').length;
      completed = (tacklesWon >= 2 || savesCount >= 1) && params.goalsConceded <= 1;
      progressSummaryTh = `สกัด/เซฟ ${Math.max(tacklesWon, savesCount)}/2 · ทีมเสีย ${params.goalsConceded} ประตู`;
      break;
    }
    case 'press_trap_sideline': {
      completed = tacklesWon >= 2 && passesCompleted >= 10;
      progressSummaryTh = `บีบตัดบอล ${tacklesWon}/2 · จ่ายบอล ${passesCompleted}/10`;
      break;
    }
    case 'box_to_box_support': {
      completed = passesCompleted >= 10 && (tacklesWon >= 1 || shotsOnTarget >= 1 || keyPasses >= 1);
      progressSummaryTh = `จ่ายบอล ${passesCompleted}/10 · สกัด/เข้ากรอบ ${tacklesWon + shotsOnTarget}`;
      break;
    }
    case 'disciplined_play':
    default: {
      completed = playerYellows === 0 && playerReds === 0 && !userHasRedCard && turnovers <= 2;
      progressSummaryTh =
        playerYellows === 0 && playerReds === 0
          ? `0 เหลือง · 0 แดง · เสียบอล ${turnovers}/2`
          : `โดนคาดโทษ (${playerYellows} เหลือง · ${playerReds} แดง)`;
      break;
    }
  }

  // Detect neglect or opposite behavior
  const strikeLimit = params.isClubCaptain ? 3 : 2;
  const isCautiousOrder = CAUTIOUS_DISCIPLINE_IDS.has(instruction.id);
  let violated = false;
  let violationReasonTh: string | undefined;

  if (!completed) {
    if (
      subbedOffMinute !== null &&
      subbedOffMinute !== undefined &&
      (subbedOffReason === 'neglect' || !subbedOffReason)
    ) {
      violated = true;
      violationReasonTh = `ละเลยคำสั่งข้างสนามซ้ำซากจนถูกโค้ชเปลี่ยนตัวออกในนาทีที่ ${subbedOffMinute}'`;
    } else if (isCautiousOrder && (playerYellows >= 1 || playerReds >= 1 || userHasRedCard)) {
      violated = true;
      violationReasonTh = 'โค้ชสั่งให้เล่นรัดกุมและระวังใบเตือน แต่กลับโดนใบเหลือง/แดงในเกม';
    } else if (isCautiousOrder && turnovers >= 3) {
      violated = true;
      violationReasonTh = `โค้ชกำชับไม่ให้เสียบอลง่าย แต่เสียการครองบอลถึง ${turnovers} ครั้ง`;
    } else if (neglectStrikes >= strikeLimit) {
      violated = true;
      violationReasonTh = 'เลือกเล่นสวนทางแท็กติกที่โค้ชสั่งข้างสนามซ้ำหลายจังหวะ';
    } else if (playerReds >= 1 || userHasRedCard || (params.rating < 6.1 && params.playerGoals === 0 && assists === 0)) {
      violated = true;
      violationReasonTh = 'ผลงานต่ำกว่ามาตรฐานและไม่สนองต่อบทบาทที่โค้ชมอบหมาย';
    }
  }

  return {
    completed,
    violated,
    progressSummaryTh,
    violationReasonTh,
  };
}

export function evaluateManagerInstructionResult(
  save: CareerSave,
  instruction: ManagerInstruction | null | undefined,
  params: {
    rating: number;
    playerGoals: number;
    playerAssists?: number;
    goalsConceded: number;
    teamScore?: number;
    opponentScore?: number;
    hasRedCard?: boolean;
    tacticalReport?: MatchTacticalReport;
    events?: MatchEvent[];
    ratingAlreadyAdjusted?: boolean;
  }
): { nextSave: CareerSave; result: ManagerInstructionResult | null } {
  if (!instruction) return { nextSave: save, result: null };

  const effectiveInstruction = params.tacticalReport?.finalInstruction ?? instruction;
  const isCaptain = Boolean(save.player.isClubCaptain);
  const evalOut = evaluateManagerInstructionProgress(effectiveInstruction, {
    rating: params.rating,
    playerGoals: params.playerGoals,
    playerAssists: params.playerAssists,
    goalsConceded: params.goalsConceded,
    teamScore: params.teamScore,
    opponentScore: params.opponentScore,
    hasRedCard: params.hasRedCard,
    tacticalReport: params.tacticalReport,
    events: params.events,
    isClubCaptain: isCaptain,
    userPlayerId: save.player.name,
  });

  const { completed, violated, progressSummaryTh, violationReasonTh } = evalOut;
  const rewardTrust = effectiveInstruction.trustReward || 1;
  const rewardRating = effectiveInstruction.ratingReward ?? 0.3;
  // Non-captains take full -3 reprimand; captains keep slightly more manager trust (-2)
  const penaltyTrust = isCaptain
    ? Math.max(2, (effectiveInstruction.trustPenalty ?? 3) - 1)
    : effectiveInstruction.trustPenalty ?? 3;

  const rawTrustDelta = completed ? rewardTrust : violated ? -penaltyTrust : 0;
  const trustEval = applyManagerTrustChange(save, rawTrustDelta);
  const trustBefore = trustEval.trustBefore;
  const trustAfter = trustEval.trustAfter;
  const trustDelta = trustEval.appliedDelta;
  const wasUnlocked = Boolean(save.contract.tacticalFreedomUnlocked) || trustBefore >= 100;
  const moraleDelta = completed ? effectiveInstruction.moraleReward : violated ? -2 : 0;
  const ratingDelta = completed ? rewardRating : 0;
  const unlockedNow = !wasUnlocked && trustAfter >= 100;
  const tacticalFreedomUnlocked = wasUnlocked || trustAfter >= 100;
  const subbedOffMinute = params.tacticalReport?.subbedOffMinute ?? null;

  const logsToAdd: CareerLogEntry[] = [];
  if (completed) {
    const trustNote =
      trustDelta > 0
        ? `ความไว้ใจจากโค้ช +${trustDelta} (${trustAfter}/${trustEval.trustCap})`
        : trustEval.cappedByRole
        ? `ความไว้ใจเต็มเพดานบทบาท (${trustAfter}/${trustEval.trustCap})`
        : `สะสมความไว้ใจโค้ช (+0.5 · ${trustAfter}/${trustEval.trustCap})`;
    logsToAdd.push({
      id: `mgr_inst_${save.season}_${save.week}_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: 'MATCH',
      text: `ทำตามคำสั่งโค้ชสำเร็จ! ("${effectiveInstruction.titleTh}") ${trustNote} · เรตติ้ง +${rewardRating.toFixed(1)}`,
    });
    if (unlockedNow) {
      logsToAdd.push({
        id: `mgr_trust_100_${save.season}_${save.week}_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'OBJECTIVE',
        text: `ความไว้ใจจากโค้ชเต็ม 100%! ปลดล็อกสิทธิ์ "เสนอแผนการเล่น & ตำแหน่งที่ถนัด" ให้โค้ชปรับแท็กติกตามใจคุณได้ทันที`,
      });
    }
  } else if (violated) {
    logsToAdd.push({
      id: `mgr_inst_fail_${save.season}_${save.week}_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: 'MATCH',
      text: `ถูกผู้จัดการทีมตำหนิหลังเกม ("${effectiveInstruction.titleTh}"): ${violationReasonTh ?? progressSummaryTh} (ความไว้ใจ ${trustDelta >= 0 ? `+${trustDelta}` : trustDelta} เหลือ ${trustAfter}/100${isCaptain ? ' · ผ่อนปรนสถานะกัปตัน' : ''})`,
    });
  }

  const prevRecent = save.recentManagerInstructionIds ?? [];
  const nextRecent = Array.from(
    new Set<ManagerInstructionId>([effectiveInstruction.id, ...prevRecent])
  ).slice(0, 3);

  const result: ManagerInstructionResult = {
    instruction: effectiveInstruction,
    completed,
    violated,
    progressSummaryTh,
    violationReasonTh,
    trustDelta,
    ratingDelta,
    moraleDelta,
    trustBefore,
    trustAfter,
    subbedOffMinute,
    captainProtected: isCaptain && (violated || subbedOffMinute === null),
    unlockedTacticalProposalNow: unlockedNow,
  };

  const nextSave: CareerSave = {
    ...save,
    lastManagerInstructionId: effectiveInstruction.id,
    recentManagerInstructionIds: nextRecent,
    player: {
      ...save.player,
      morale: clamp(save.player.morale + moraleDelta, 10, 100),
    },
    contract: {
      ...save.contract,
      managerTrust: trustAfter,
      managerTrustHalfProgress: trustEval.nextHalfProgress,
      tacticalFreedomUnlocked,
    },
    careerLogs:
      logsToAdd.length > 0 ? [...logsToAdd, ...save.careerLogs].slice(0, 60) : save.careerLogs,
  };

  return { nextSave, result };
}

export function proposeCoachTactics(
  save: CareerSave,
  proposal: {
    formation: FormationType;
    tactic: TacticalStyle;
    preferredPos: Position;
  }
): CareerSave {
  const canPropose =
    Boolean(save.contract.tacticalFreedomUnlocked) ||
    (save.contract.managerTrust ?? save.contract.managerRelation ?? 20) >= 100;
  if (!canPropose) return save;

  const logEntry: CareerLogEntry = {
    id: `tactic_prop_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'OBJECTIVE',
    text: `โค้ชอนุมัติแผนที่คุณเสนอ! ปรับระบบ ${proposal.formation} (${TACTICS_META[proposal.tactic].shortLabel}) และวางคุณในตำแหน่ง ${proposal.preferredPos}`,
  };

  return {
    ...save,
    teamFormation: proposal.formation,
    teamTactic: proposal.tactic,
    player: {
      ...save.player,
      morale: clamp(save.player.morale + 2, 10, 100),
    },
    contract: {
      ...save.contract,
      tacticalFreedomUnlocked: true,
      preferredProposedPos: proposal.preferredPos,
    },
    careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
  };
}

export function getOpponentClubTactics(club?: Club | null): { formation: FormationType; tactic: TacticalStyle } {
  const safeClub = club ?? FREE_AGENT_CLUB;
  const hash = safeClub.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const formations: FormationType[] = ['4-3-3', '4-2-3-1', '3-5-2', '4-4-2'];
  const formation =
    safeClub.attack >= safeClub.defense + 3
      ? formations[hash % 2] // 4-3-3 or 4-2-3-1
      : formations[(hash + safeClub.prestige) % formations.length];

  const tactic: TacticalStyle =
    safeClub.prestige >= 76 && safeClub.attack >= 74
      ? hash % 2 === 0
        ? 'high_press'
        : 'possession'
      : safeClub.defense > safeClub.attack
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

export function normalizeSquadRole(role?: SquadRole | string | null): SquadRole {
  if (role === 'Key Player' || role === 'Starter' || role === 'Rotation' || role === 'Reserve') {
    return role;
  }
  return 'Reserve';
}

export interface SquadRoleTierMeta {
  role: 'Reserve' | 'Rotation' | 'Starter' | 'Key Player';
  tier: 1 | 2 | 3 | 4;
  labelTh: string;
  shortLabelTh: string;
  descTh: string;
}

export const SQUAD_ROLE_TIERS: SquadRoleTierMeta[] = [
  {
    role: 'Reserve',
    tier: 1,
    labelTh: 'ตัวสำรอง (Reserve/Bench)',
    shortLabelTh: 'ตัวสำรอง',
    descTh: 'เริ่มต้นที่ม้านั่งสำรอง รอโอกาสลงช่วงครึ่งหลัง น.60–75 หรือบอลถ้วย',
  },
  {
    role: 'Rotation',
    tier: 2,
    labelTh: 'ตัวหมุนเวียน (Rotation)',
    shortLabelTh: 'ตัวหมุนเวียน',
    descTh: 'สลับลงตัวจริงบางนัดและเป็นกำลังเสริมหลักข้างสนาม',
  },
  {
    role: 'Starter',
    tier: 3,
    labelTh: 'ตัวจริง (Regular Starter)',
    shortLabelTh: 'ตัวจริง',
    descTh: 'ยึดตำแหน่ง 11 ตัวจริงสม่ำเสมอในเกมลีกและเกมสำคัญ',
  },
  {
    role: 'Key Player',
    tier: 4,
    labelTh: 'ตัวหลักของทีม (Key Player)',
    shortLabelTh: 'ตัวหลัก',
    descTh: 'ซุปเปอร์สตาร์แกนหลักของแผนการเล่น การันตีลงสนามแทบทุกนัด',
  },
];

export function getSquadRoleMeta(role?: SquadRole | string | null): SquadRoleTierMeta {
  const norm = normalizeSquadRole(role);
  return SQUAD_ROLE_TIERS.find((t) => t.role === norm) ?? SQUAD_ROLE_TIERS[0];
}

export function getSquadRoleLabelTh(role?: SquadRole | string | null): string {
  return getSquadRoleMeta(role).labelTh;
}

export function calculateStartingChance(
  playerOvr: number,
  clubPrestige: number,
  role: SquadRole = 'Rotation',
  managerRelation: number = 75,
  lateCareerAdaptationBonus: number = 0,
  matchSharpness?: number
): number {
  const normRole = normalizeSquadRole(role);
  const gap = playerOvr - clubPrestige;
  const roleBase =
    normRole === 'Key Player'
      ? 86
      : normRole === 'Starter'
      ? 74
      : normRole === 'Rotation'
      ? 54
      : 30;
  const relationShift = (managerRelation - 65) * 0.25;
  const sharpnessShift =
    typeof matchSharpness === 'number' ? (matchSharpness - 68) * 0.18 : 0;
  return clamp(
    roleBase + gap * 2.1 + relationShift + lateCareerAdaptationBonus + sharpnessShift,
    12,
    98
  );
}

export interface SquadRoleProgressionInfo {
  currentRole: 'Reserve' | 'Rotation' | 'Starter' | 'Key Player';
  currentMeta: SquadRoleTierMeta;
  tierIndex: number;
  nextRole: 'Rotation' | 'Starter' | 'Key Player' | null;
  nextMeta: SquadRoleTierMeta | null;
  managerTrust: number;
  trustCap: number;
  trustRequiredForNext: number | null;
  clubApps: number;
  appsRequiredForNext: number | null;
  ratingRequiredForNext: number | null;
  startingChance: number;
  avgRecentRating: number;
  rivalOvr: number | null;
  requirementHintTh: string;
}

export const KEY_PLAYER_UNLOCK_APPS = 40;
export const MAX_TEAMMATE_RELATION_GAIN_PER_SEASON = 30;
export const TOP_5_EUROPEAN_LEAGUE_IDS = new Set([
  'eng_t1',
  'esp_t1',
  'ger_t1',
  'ita_t1',
  'fra_t1',
]);

export function getClubAppearancesCount(save: CareerSave, clubId?: string): number {
  const targetId = resolveClubId(clubId ?? save.contract.clubId);
  if (targetId === 'free_agent') return 0;
  const clubEntry = save.clubStatsByClub?.[targetId];
  if (clubEntry) return Math.max(0, clubEntry.apps ?? 0);
  return targetId === resolveClubId(save.contract.clubId) ? save.player.seasonApps ?? 0 : 0;
}

export function getManagerTrustCap(role?: SquadRole | string | null, clubApps = 0): number {
  const norm = normalizeSquadRole(role);
  if (norm === 'Reserve') return 40;
  if (norm === 'Rotation') return 65;
  if (norm === 'Starter') return 85;
  return clubApps >= KEY_PLAYER_UNLOCK_APPS ? 100 : 85;
}

export function applyManagerTrustChange(
  save: CareerSave,
  rawDelta: number,
  options?: { roleOverride?: SquadRole; bypassHalfSpeed?: boolean }
): {
  trustBefore: number;
  trustAfter: number;
  appliedDelta: number;
  nextHalfProgress: number;
  trustCap: number;
  cappedByRole: boolean;
} {
  const role = options?.roleOverride ?? save.contract.role;
  const clubApps = getClubAppearancesCount(save);
  const trustCap = getManagerTrustCap(role, clubApps);
  const trustBefore = clamp(
    save.contract.managerTrust ?? save.contract.managerRelation ?? 20,
    0,
    100
  );

  if (rawDelta === 0) {
    const clampedCur = Math.min(trustBefore, trustCap);
    return {
      trustBefore,
      trustAfter: clampedCur,
      appliedDelta: clampedCur - trustBefore,
      nextHalfProgress: clampedCur >= trustCap ? 0 : save.contract.managerTrustHalfProgress ?? 0,
      trustCap,
      cappedByRole: clampedCur >= trustCap,
    };
  }

  if (rawDelta < 0) {
    const trustAfter = clamp(trustBefore + rawDelta, 0, trustCap);
    return {
      trustBefore,
      trustAfter,
      appliedDelta: trustAfter - trustBefore,
      nextHalfProgress: 0,
      trustCap,
      cappedByRole: false,
    };
  }

  // Positive gain: capped at role's trustCap and reduced by 50% (1 raw point = 0.5 trust)
  if (trustBefore >= trustCap) {
    return {
      trustBefore,
      trustAfter: trustBefore,
      appliedDelta: 0,
      nextHalfProgress: 0,
      trustCap,
      cappedByRole: true,
    };
  }

  if (options?.bypassHalfSpeed) {
    const trustAfter = Math.min(trustCap, clamp(trustBefore + rawDelta, 0, 100));
    return {
      trustBefore,
      trustAfter,
      appliedDelta: trustAfter - trustBefore,
      nextHalfProgress: 0,
      trustCap,
      cappedByRole: trustBefore + rawDelta > trustCap,
    };
  }

  const prevHalf = Math.max(0, save.contract.managerTrustHalfProgress ?? 0);
  const totalHalfUnits = prevHalf + rawDelta; // each unit = 0.5 trust (-50% speed)
  const wholeGain = Math.floor(totalHalfUnits / 2);
  let nextHalfProgress = totalHalfUnits % 2;
  const uncappedAfter = trustBefore + wholeGain;
  const trustAfter = Math.min(trustCap, clamp(uncappedAfter, 0, 100));
  const cappedByRole = uncappedAfter > trustCap || (trustAfter >= trustCap && totalHalfUnits > 0);
  if (trustAfter >= trustCap) {
    nextHalfProgress = 0;
  }

  return {
    trustBefore,
    trustAfter,
    appliedDelta: trustAfter - trustBefore,
    nextHalfProgress,
    trustCap,
    cappedByRole,
  };
}

export function getReputationCap(save: CareerSave): {
  maxReputation: number;
  isGlobalStage: boolean;
  reasonTh: string;
} {
  const clubId = resolveClubId(save.contract.clubId);
  if (save.isFreeAgent || clubId === 'free_agent') {
    return {
      maxReputation: 65,
      isGlobalStage: false,
      reasonTh: 'นักเตะไร้สังกัด (เพดานชื่อเสียงสูงสุด 65/100)',
    };
  }

  const league = getLeagueById(save.contract.leagueId);
  const inTop5 = TOP_5_EUROPEAN_LEAGUE_IDS.has(league.id);
  const inChampionsCup =
    save.pendingEuropeanMatch?.competitionId === 'champions_cup' ||
    Boolean(
      save.europeanCompetitions?.championsCup &&
        tournamentContainsClub(save.europeanCompetitions.championsCup, clubId)
    );

  if (inTop5 || inChampionsCup) {
    return {
      maxReputation: 100,
      isGlobalStage: true,
      reasonTh: inTop5
        ? 'ปลดล็อกชื่อเสียงระดับโลก 70–100 (Top 5 ลีกยุโรป)'
        : 'ปลดล็อกชื่อเสียงระดับโลก 70–100 (European Champions Cup)',
    };
  }

  if (league.tier === 2 || league.prestige < 76) {
    return {
      maxReputation: 65,
      isGlobalStage: false,
      reasonTh: `เพดานลีกรอง/นอก Top 5 สูงสุด 65/100 (ย้ายสู่ Top 5 หรือเล่น Champions Cup เพื่อทะลุ 70–100)`,
    };
  }

  return {
    maxReputation: 68,
    isGlobalStage: false,
    reasonTh: `เพดานลีกสูงสุด 68/100 (ต้องย้ายสู่ Top 5 หรือเล่น Champions Cup เพื่อทะลุ 70–100)`,
  };
}

export function applyReputationChange(
  save: CareerSave,
  rawDelta: number
): {
  repBefore: number;
  repAfter: number;
  appliedDelta: number;
  maxReputation: number;
  cappedByLeague: boolean;
} {
  const prev = save.player.reputation ?? 10;
  const { maxReputation } = getReputationCap(save);
  if (rawDelta <= 0) {
    const repAfter = clamp(prev + rawDelta, 0, 100);
    return {
      repBefore: prev,
      repAfter,
      appliedDelta: repAfter - prev,
      maxReputation,
      cappedByLeague: false,
    };
  }
  // Preserve already-earned reputation if transferring down, while blocking upward growth beyond league cap
  const ceiling = Math.max(prev, maxReputation);
  const repAfter = clamp(prev + rawDelta, 0, ceiling);
  return {
    repBefore: prev,
    repAfter,
    appliedDelta: repAfter - prev,
    maxReputation,
    cappedByLeague: prev + rawDelta > maxReputation,
  };
}

export function applyTeammateRelationChange(
  player: PlayerProfile,
  rawDelta: number
): {
  nextValue: number;
  appliedDelta: number;
  nextSeasonGain: number;
  cappedBySeasonLimit: boolean;
} {
  const prev = player.teammateRelation ?? 40;
  const usedGain = Math.max(0, player.seasonTeammateRelationGain ?? 0);

  if (rawDelta <= 0) {
    const nextValue = clamp(prev + rawDelta, 0, 100);
    return {
      nextValue,
      appliedDelta: nextValue - prev,
      nextSeasonGain: usedGain,
      cappedBySeasonLimit: false,
    };
  }

  const remainingAllowance = Math.max(0, MAX_TEAMMATE_RELATION_GAIN_PER_SEASON - usedGain);
  const allowedGain = Math.min(rawDelta, remainingAllowance);
  const nextValue = clamp(prev + allowedGain, 0, 100);
  const appliedDelta = Math.max(0, nextValue - prev);

  return {
    nextValue,
    appliedDelta,
    nextSeasonGain: usedGain + appliedDelta,
    cappedBySeasonLimit: rawDelta > remainingAllowance && nextValue < 100,
  };
}

export function getSquadRoleProgressionInfo(save: CareerSave): SquadRoleProgressionInfo {
  const norm = normalizeSquadRole(save.contract.role) as 'Reserve' | 'Rotation' | 'Starter' | 'Key Player';
  const tierIndex = SQUAD_ROLE_TIERS.findIndex((t) => t.role === norm);
  const currentMeta = SQUAD_ROLE_TIERS[Math.max(0, tierIndex)];
  const nextMeta =
    tierIndex >= 0 && tierIndex < SQUAD_ROLE_TIERS.length - 1
      ? SQUAD_ROLE_TIERS[tierIndex + 1]
      : null;

  const club = getClubById(save.contract.clubId);
  const clubApps = getClubAppearancesCount(save, club.id);
  const trustCap = getManagerTrustCap(norm, clubApps);
  const managerTrust = Math.min(
    trustCap,
    save.contract.managerTrust ?? save.contract.managerRelation ?? 20
  );
  const startingChance = calculateStartingChance(
    save.player.ovr,
    club.prestige,
    norm,
    managerTrust,
    save.player.lateCareerAdaptation?.startingChanceBonus ?? 0,
    save.player.matchSharpness
  );
  const shortRatings = (
    save.player.recentMatchRatings?.length
      ? save.player.recentMatchRatings
      : save.player.seasonRatings
  )
    .slice(-6)
    .filter((r) => r > 0);
  const halfSeasonRatings = (
    save.player.seasonRatings.length >= 8
      ? save.player.seasonRatings.slice(-14)
      : save.player.recentMatchRatings?.length
      ? save.player.recentMatchRatings
      : save.player.seasonRatings
  ).filter((r) => r > 0);

  const avgShortRating =
    shortRatings.length > 0
      ? Number((shortRatings.reduce((a, b) => a + b, 0) / shortRatings.length).toFixed(2))
      : 0;
  const avgHalfSeasonRating =
    halfSeasonRatings.length > 0
      ? Number((halfSeasonRatings.reduce((a, b) => a + b, 0) / halfSeasonRatings.length).toFixed(2))
      : 0;
  const avgRecentRating = norm === 'Reserve' ? avgShortRating : avgHalfSeasonRating;

  const rival = findDirectPositionRival(save.player, save.clubSquad ?? []);
  const rivalOvr = rival ? rival.ovr : club.prestige;

  const totalWeeks = Math.max(24, save.totalWeeksInSeason || 30);
  const rotationMinApps = 6;
  const starterMinApps = Math.max(12, Math.min(16, Math.round(totalWeeks * 0.45)));
  const keyMinApps = KEY_PLAYER_UNLOCK_APPS;

  let trustRequiredForNext: number | null = null;
  let appsRequiredForNext: number | null = null;
  let ratingRequiredForNext: number | null = null;
  let requirementHintTh =
    clubApps >= KEY_PLAYER_UNLOCK_APPS
      ? 'คุณปลดล็อกบทบาทตัวหลัก (86–100) แล้ว รักษาฟอร์มและความไว้ใจจากโค้ชต่อเนื่อง'
      : `สถานะตัวหลัก (ปลดล็อกเพดาน 86–100 เมื่อลงเล่นให้ทีมครบ ${clubApps}/${KEY_PLAYER_UNLOCK_APPS} นัด)`;

  if (norm === 'Reserve') {
    trustRequiredForNext = 38;
    appsRequiredForNext = rotationMinApps;
    ratingRequiredForNext = 6.6;
    requirementHintTh = `ลงเล่น ${clubApps}/${rotationMinApps} นัด · ไว้ใจโค้ช ${managerTrust}/38 (ตัน 40) · เรต ≥ 6.60 (${avgRecentRating.toFixed(2)})`;
  } else if (norm === 'Rotation') {
    trustRequiredForNext = 58;
    appsRequiredForNext = starterMinApps;
    ratingRequiredForNext = 6.95;
    const minStarterOvr = Math.max(54, rivalOvr - 3);
    requirementHintTh = `ลงเล่น ${clubApps}/${starterMinApps} นัด · ไว้ใจโค้ช ${managerTrust}/58 (ตัน 65) · เรต ≥ 6.95 (${avgRecentRating.toFixed(2)}) · OVR ≥ ${minStarterOvr}`;
  } else if (norm === 'Starter') {
    trustRequiredForNext = 78;
    appsRequiredForNext = keyMinApps;
    ratingRequiredForNext = 7.25;
    const keyPlayerReqOvr = Math.round(getClubBaselineStarterOvr(club.prestige));
    requirementHintTh = `ลงเล่น ${clubApps}/${keyMinApps} นัด · ไว้ใจโค้ช ${managerTrust}/78 (ตัน 85) · เรต ≥ 7.25 (${avgRecentRating.toFixed(2)}) · OVR ≥ ${keyPlayerReqOvr}`;
  }

  return {
    currentRole: norm,
    currentMeta,
    tierIndex: Math.max(0, tierIndex),
    nextRole: (nextMeta?.role as 'Rotation' | 'Starter' | 'Key Player' | undefined) ?? null,
    nextMeta,
    managerTrust,
    trustCap,
    trustRequiredForNext,
    clubApps,
    appsRequiredForNext,
    ratingRequiredForNext,
    startingChance,
    avgRecentRating,
    rivalOvr,
    requirementHintTh,
  };
}

export function evaluateSquadRoleProgression(
  save: CareerSave,
  _latestMatchRating?: number
): { nextSave: CareerSave; promotedTo: SquadRole | null } {
  if (save.isFreeAgent || resolveClubId(save.contract.clubId) === 'free_agent') {
    return { nextSave: save, promotedTo: null };
  }
  const club = getClubById(save.contract.clubId);
  const info = getSquadRoleProgressionInfo(save);
  const curRole = info.currentRole;
  const trust = info.managerTrust;
  const rivalOvr = info.rivalOvr ?? Math.round(getClubBaselineStarterOvr(club.prestige));
  const keyPlayerReqOvr = Math.round(getClubBaselineStarterOvr(club.prestige));

  const shortRatedCount = (
    save.player.recentMatchRatings?.length
      ? save.player.recentMatchRatings
      : save.player.seasonRatings
  )
    .slice(-6)
    .filter((r) => r > 0).length;
  const longRatedCount = (
    save.player.seasonRatings.length >= 8
      ? save.player.seasonRatings.slice(-14)
      : save.player.recentMatchRatings?.length
      ? save.player.recentMatchRatings
      : save.player.seasonRatings
  ).filter((r) => r > 0).length;

  let promotedTo: SquadRole | null = null;
  if (
    curRole === 'Reserve' &&
    info.clubApps >= (info.appsRequiredForNext ?? 6) &&
    trust >= (info.trustRequiredForNext ?? 38) &&
    shortRatedCount >= 5 &&
    info.avgRecentRating >= (info.ratingRequiredForNext ?? 6.6)
  ) {
    promotedTo = 'Rotation';
  } else if (
    curRole === 'Rotation' &&
    info.clubApps >= (info.appsRequiredForNext ?? 14) &&
    trust >= (info.trustRequiredForNext ?? 58) &&
    longRatedCount >= 8 &&
    info.avgRecentRating >= (info.ratingRequiredForNext ?? 6.95) &&
    save.player.ovr >= Math.max(54, rivalOvr - 3)
  ) {
    promotedTo = 'Starter';
  } else if (
    curRole === 'Starter' &&
    info.clubApps >= KEY_PLAYER_UNLOCK_APPS &&
    trust >= (info.trustRequiredForNext ?? 78) &&
    longRatedCount >= 10 &&
    info.avgRecentRating >= (info.ratingRequiredForNext ?? 7.25) &&
    save.player.ovr >= keyPlayerReqOvr
  ) {
    promotedTo = 'Key Player';
  }

  if (!promotedTo) {
    return { nextSave: save, promotedTo: null };
  }

  const nextMeta = getSquadRoleMeta(promotedTo);
  const newTrustCap = getManagerTrustCap(promotedTo, info.clubApps);
  const roleLog: CareerLogEntry = {
    id: `role_up_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'OBJECTIVE',
    text: `เลื่อนบทบาทในทีม! โค้ช ${club.name} ไว้ใจดันคุณขึ้นเป็น "${nextMeta.labelTh}" หลังลงเล่น ${info.clubApps} นัด (ปลดล็อกเพดานความไว้ใจ ${newTrustCap}/100)`,
  };

  const repRes = applyReputationChange(save, 1);

  return {
    promotedTo,
    nextSave: {
      ...save,
      contract: {
        ...save.contract,
        role: promotedTo,
      },
      player: {
        ...save.player,
        morale: clamp(save.player.morale + 2, 0, 100),
        reputation: repRes.repAfter,
      },
      careerLogs: [roleLog, ...save.careerLogs].slice(0, 60),
    },
  };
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

export const STAT_EXP_REDUCTION_SCALE = 0.45; // -55% EXP growth rate

export function getStatExpDifficultyMultiplier(
  statValue: number,
  potential: number,
  age: number
): number {
  if (statValue >= 99) return 0;
  if (statValue >= potential) {
    return age >= 23 && age <= 29 ? 0.42 : 0.28;
  }
  if (statValue >= 89) return 0.68;
  if (statValue >= 83) return 0.96;
  if (statValue >= 77) return 1.15;
  return 1.38;
}

export function applyStatExpGain(params: {
  stats: PlayerStats;
  statExp?: Partial<Record<keyof PlayerStats, number>>;
  statKey: keyof PlayerStats;
  rawPoints: number;
  potential: number;
  age: number;
  scaleFactor?: number;
}): {
  nextStats: PlayerStats;
  nextStatExp: Partial<Record<keyof PlayerStats, number>>;
  expGained: number;
  pointsGained: number;
  expAfter: number;
} {
  const { stats, statExp, statKey, rawPoints, potential, age, scaleFactor = STAT_EXP_REDUCTION_SCALE } = params;
  const currentStat = stats[statKey];
  const prevExp = Math.max(0, Math.round(statExp?.[statKey] ?? 0));
  if (currentStat >= 99 || rawPoints <= 0) {
    return {
      nextStats: stats,
      nextStatExp: { ...(statExp ?? {}), [statKey]: currentStat >= 99 ? 0 : prevExp },
      expGained: 0,
      pointsGained: 0,
      expAfter: currentStat >= 99 ? 0 : prevExp,
    };
  }

  const diffMult = getStatExpDifficultyMultiplier(currentStat, potential, age);
  const expGained = Math.max(4, Math.round(rawPoints * 100 * scaleFactor * diffMult));
  const combinedExp = prevExp + expGained;
  const rawWholePoints = Math.floor(combinedExp / 100);
  const nextStatVal = clamp(currentStat + rawWholePoints, 30, 99);
  const pointsGained = nextStatVal - currentStat;
  const expAfter = nextStatVal >= 99 ? 0 : combinedExp % 100;

  return {
    nextStats: {
      ...stats,
      [statKey]: nextStatVal,
    },
    nextStatExp: {
      ...(statExp ?? {}),
      [statKey]: expAfter,
    },
    expGained,
    pointsGained,
    expAfter,
  };
}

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

export function getEffectivePlayerStats(player: PlayerProfile): {
  stats: PlayerStats;
  bonuses: Partial<PlayerStats>;
  effectiveOvr: number;
} {
  const gearList = (player.equippedGear || []).filter((g) => g.remainingMatches > 0);
  if (gearList.length === 0) {
    return { stats: player.stats, bonuses: {}, effectiveOvr: player.ovr };
  }
  const bonuses: Partial<PlayerStats> = {};
  const stats: PlayerStats = { ...player.stats };
  const keys: (keyof PlayerStats)[] = [
    'pace',
    'shooting',
    'passing',
    'dribbling',
    'defending',
    'physical',
  ];
  for (const key of keys) {
    let add = 0;
    for (const gear of gearList) {
      add += gear.statBonuses[key] ?? 0;
    }
    if (add > 0) {
      bonuses[key] = add;
      stats[key] = clamp(player.stats[key] + add, 30, 99);
    }
  }
  return {
    stats,
    bonuses,
    effectiveOvr: calculateOvr(stats, player.primaryPos),
  };
}

export function getPersonalStaffSummary(player: PlayerProfile): {
  activeStaff: PersonalStaffContract[];
  postMatchFatigueReduction: number;
  trainingFatigueReduction: number;
  trainingInjuryReductionPct: number;
  trainingBonusStatChance: number;
  gearTrainingBonusChance: number;
} {
  const activeStaff = (player.personalStaff || []).filter((s) => s.remainingWeeks > 0);
  const gearTrainingBonusChance = (player.equippedGear || [])
    .filter((g) => g.remainingMatches > 0)
    .reduce((sum, g) => sum + (g.trainingBonusChance ?? 0), 0);
  return {
    activeStaff,
    postMatchFatigueReduction: activeStaff.reduce((sum, s) => sum + s.postMatchFatigueReduction, 0),
    trainingFatigueReduction: activeStaff.reduce((sum, s) => sum + s.trainingFatigueReduction, 0),
    trainingInjuryReductionPct: Math.min(
      65,
      activeStaff.reduce((sum, s) => sum + s.trainingInjuryReductionPct, 0)
    ),
    trainingBonusStatChance: Math.min(
      0.55,
      activeStaff.reduce((sum, s) => sum + s.trainingBonusStatChance, 0)
    ),
    gearTrainingBonusChance: Math.min(0.4, gearTrainingBonusChance),
  };
}

export function hasActiveFitnessCoach(player: PlayerProfile): boolean {
  return (player.personalStaff || []).some(
    (s) =>
      s.remainingWeeks > 0 &&
      (s.role === 'fitness' ||
        s.role === 'medical_team' ||
        s.id === 'staff_fitness_coach' ||
        s.id === 'staff_world_class_medical')
  );
}

export function getLongevitySummary(player: PlayerProfile): {
  activePrograms: ActiveLongevityProgram[];
  postMatchFatigueReduction: number;
  weeklyRecoveryBonus: number;
  chronicInjuryReductionPct: number;
  declineShieldPoints: number;
  maxAgeExtension: number;
} {
  const activePrograms = (player.longevityPrograms || []).filter((p) => p.remainingWeeks > 0);
  return {
    activePrograms,
    postMatchFatigueReduction: activePrograms.reduce(
      (sum, p) => sum + p.postMatchFatigueReduction,
      0
    ),
    weeklyRecoveryBonus: activePrograms.reduce((sum, p) => sum + p.weeklyRecoveryBonus, 0),
    chronicInjuryReductionPct: Math.min(
      75,
      activePrograms.reduce((sum, p) => sum + p.chronicInjuryReductionPct, 0)
    ),
    declineShieldPoints: Math.min(
      6,
      activePrograms.reduce((sum, p) => sum + p.declineShieldPoints, 0)
    ),
    maxAgeExtension: activePrograms.reduce(
      (maxExt, p) => Math.max(maxExt, p.maxAgeExtension ?? 0),
      0
    ),
  };
}

export function getPlayerMaxPlayingAge(player: PlayerProfile): number {
  const longevityExt = getLongevitySummary(player).maxAgeExtension;
  const roleExt = player.lateCareerAdaptation?.maxAgeExtension ?? 0;
  return Math.min(40, 38 + Math.max(longevityExt, roleExt));
}

export function getShopItemEffectivePrice(
  item: LifestyleShopItem,
  player: PlayerProfile
): {
  price: number;
  isEarlyAccess: boolean;
  unlockedNormally: boolean;
} {
  if (item.minUnlockAge && player.age < item.minUnlockAge && item.earlyAccessPrice) {
    return {
      price: item.earlyAccessPrice,
      isEarlyAccess: true,
      unlockedNormally: false,
    };
  }
  return {
    price: item.price,
    isEarlyAccess: false,
    unlockedNormally: true,
  };
}

export function getVeteranFatiguePenalty(player: PlayerProfile): number {
  if (player.age < 23) return 0;
  if (player.age <= 29) return 1;
  if (player.age <= 32) return 3;
  if (player.age <= 35) return 5;
  return 7;
}

export function getVeteranComposureProfile(player: PlayerProfile): {
  composureScore: number;
  ratingPerfBonus: number;
  decisionComposurePct: number;
} {
  const baseComposure =
    player.age >= 30
      ? clamp(76 + (player.age - 29) * 3 + Math.round((player.stats.passing - 68) * 0.2), 75, 99)
      : clamp(60 + Math.max(0, player.age - 18) * 1.4, 60, 82);
  const ratingPerfBonus =
    player.age >= 30
      ? Math.min(4.8, (player.age - 29) * 0.62) + (player.stats.passing >= 76 ? 1.5 : 0)
      : 0;
  const decisionComposurePct =
    player.age >= 30 ? Math.min(7, 2 + Math.floor((player.age - 30) * 0.7)) : 0;
  return {
    composureScore: baseComposure,
    ratingPerfBonus,
    decisionComposurePct,
  };
}

export const LATE_CAREER_ADAPTATIONS: LateCareerAdaptationOption[] = [
  {
    id: 'winger_to_cam',
    titleTh: 'ขยับเป็นเพลย์เมกเกอร์หมายเลข 10 (CAM)',
    subtitleTh: 'ลดการกระชากริมเส้น ใช้เซนส์จ่ายบอลทะลุช่องและคุมจังหวะเกมรุก',
    descriptionTh: 'เหมาะสำหรับปีกวัยเก๋าที่สปีดลดลง แต่ครองบอลและจ่ายบอลคมกริบ',
    suitableFromPositions: ['LW', 'RW'],
    targetPos: 'CAM',
    canPromoteToPrimary: true,
    statShift: { passing: 3, dribbling: 1 },
    postMatchFatigueReduction: 2,
    startingChanceBonus: 8,
    maxAgeExtension: 2,
  },
  {
    id: 'winger_to_cm',
    titleTh: 'ถอยเป็นมิดฟิลด์เชื่อมเกมแดนกลาง (CM)',
    subtitleTh: 'ยืนคุมจังหวะแดนกลาง ใช้ความเก๋าอ่านเกมแทนการวิ่งไล่ริมเส้น',
    descriptionTh: 'ช่วยลดภาระการสปรินต์ ประหยัดความฟิต และลงเป็นตัวจริงต่อเนื่องถึง 40 ปี',
    suitableFromPositions: ['LW', 'RW', 'CAM'],
    targetPos: 'CM',
    canPromoteToPrimary: true,
    statShift: { passing: 3, defending: 2 },
    postMatchFatigueReduction: 3,
    startingChanceBonus: 9,
    maxAgeExtension: 2,
  },
  {
    id: 'striker_to_cam',
    titleTh: 'ปรับเป็นหน้าต่ำ / เพลย์เมกเกอร์ตัวสร้างสรรค์ (CAM)',
    subtitleTh: 'ถอยลงมารับบอลระหว่างไลน์ ปั้นเกมให้กองหน้าและสอดมายิงแถวสอง',
    descriptionTh: 'ลดการปะทะกับเซ็นเตอร์แบ็ก เปลี่ยนจุดเด่นจากความเร็วเป็นการจ่ายบอลและการยิงคม',
    suitableFromPositions: ['ST'],
    targetPos: 'CAM',
    canPromoteToPrimary: true,
    statShift: { passing: 3, shooting: 1 },
    postMatchFatigueReduction: 2,
    startingChanceBonus: 8,
    maxAgeExtension: 2,
  },
  {
    id: 'striker_to_target',
    titleTh: 'กองหน้าตัวพักบอล & จอมเก๋าหน้ากรอบ (Target ST)',
    subtitleTh: 'ยืนค้ำในพื้นที่อันตราย เก็บบอลพิงแนวรับ และจบสกอร์ด้วยประสบการณ์',
    descriptionTh: 'ไม่ต้องวิ่งไล่บอลไกล ลดความล้าหลังเกมและเพิ่มโอกาสเป็นตัวจริงในวัย 31+',
    suitableFromPositions: ['ST'],
    targetPos: 'ST',
    canPromoteToPrimary: false,
    statShift: { passing: 2, physical: 2 },
    postMatchFatigueReduction: 3,
    startingChanceBonus: 9,
    maxAgeExtension: 2,
  },
  {
    id: 'mid_to_dlp',
    titleTh: 'ห้องเครื่องตัวคุมเกมรับลึก (Deep-Lying CDM)',
    subtitleTh: 'คุมจังหวะบอลหน้าแผงหลัง วางบอลยาวแม่นยำโดยใช้การอ่านเกมล่วงหน้า',
    descriptionTh: 'บทบาทคลาสสิกสำหรับมิดฟิลด์วัยเก๋าที่ต้องการยืดอาชีพค้าแข้งระดับสูงถึง 40 ปี',
    suitableFromPositions: ['CAM', 'CM'],
    targetPos: 'CDM',
    canPromoteToPrimary: true,
    statShift: { passing: 2, defending: 3 },
    postMatchFatigueReduction: 3,
    startingChanceBonus: 9,
    maxAgeExtension: 2,
  },
  {
    id: 'fullback_to_cdm',
    titleTh: 'อินเวิร์ตฟูลแบ็ก / กองกลางตัวรับ (CDM)',
    subtitleTh: 'หุบเข้าพื้นที่ตรงกลางช่วยคุมแดนกลาง ลดการวิ่งขึ้น-ลงริมเส้น 90 นาที',
    descriptionTh: 'ช่วยลดความล้าหลังจบแมตช์อย่างมากสำหรับฟูลแบ็กอายุ 31+',
    suitableFromPositions: ['LB', 'RB'],
    targetPos: 'CDM',
    canPromoteToPrimary: true,
    statShift: { passing: 2, defending: 2 },
    postMatchFatigueReduction: 3,
    startingChanceBonus: 8,
    maxAgeExtension: 2,
  },
  {
    id: 'fullback_to_cb',
    titleTh: 'ขยับเป็นเซ็นเตอร์แบ็กสายออกบอล (CB)',
    subtitleTh: 'อาศัยการยืนตำแหน่งและประสบการณ์เข้าสกัด ลดการดวลสปีดกับปีกดาวรุ่ง',
    descriptionTh: 'เพิ่มความสำคัญในแผงรับและยืดอายุการลงตัวจริงได้จนถึงวัย 40 ปี',
    suitableFromPositions: ['LB', 'RB', 'CDM'],
    targetPos: 'CB',
    canPromoteToPrimary: true,
    statShift: { defending: 3, physical: 1 },
    postMatchFatigueReduction: 3,
    startingChanceBonus: 9,
    maxAgeExtension: 2,
  },
  {
    id: 'cb_to_sweeper',
    titleTh: 'ลิเบอโร & ผู้นำแนวรับ (Veteran Sweeper)',
    subtitleTh: 'สั่งการไลน์เกมรับ อ่านทางบอลล่วงหน้า และวางบอลเปิดเกมจากแดนหลัง',
    descriptionTh: 'เพิ่มการจ่ายบอลและเกมรับเชิงแท็กติก พร้อมลดความเหนื่อยล้าหลังจบเกม',
    suitableFromPositions: ['CB'],
    targetPos: 'CB',
    canPromoteToPrimary: false,
    statShift: { passing: 2, defending: 2 },
    postMatchFatigueReduction: 3,
    startingChanceBonus: 9,
    maxAgeExtension: 2,
  },
  {
    id: 'gk_to_sweeper',
    titleTh: 'นายทวารสายสั่งการ & Sweeper Keeper (GK)',
    subtitleTh: 'ใช้ความนิ่งและประสบการณ์ระดับสูงอ่านทางบอลและเปิดเกมรุกแม่นยำ',
    descriptionTh: 'ผู้รักษาประตูวัยเก๋ายืนระยะลงเฝ้าเสาเป็นตัวจริงได้สบายจนถึงอายุ 40 ปี',
    suitableFromPositions: ['GK'],
    targetPos: 'GK',
    canPromoteToPrimary: false,
    statShift: { passing: 3, defending: 2 },
    postMatchFatigueReduction: 3,
    startingChanceBonus: 10,
    maxAgeExtension: 2,
  },
];

export function getAvailableLateCareerAdaptations(
  player: PlayerProfile
): LateCareerAdaptationOption[] {
  const basePos = player.lateCareerAdaptation?.originalPrimaryPos ?? player.primaryPos;
  const matched = LATE_CAREER_ADAPTATIONS.filter(
    (opt) =>
      opt.suitableFromPositions.includes(basePos) ||
      opt.suitableFromPositions.includes(player.primaryPos)
  );
  return matched.length > 0 ? matched : LATE_CAREER_ADAPTATIONS.slice(0, 3);
}

export function previewLateCareerAdaptationOvr(
  player: PlayerProfile,
  option: LateCareerAdaptationOption,
  promoteToPrimary: boolean
): {
  nextPrimaryPos: Position;
  nextSecondaryPos: Position | null;
  projectedOvr: number;
} {
  const alreadyAdapted = Boolean(player.lateCareerAdaptation);
  const nextStats: PlayerStats = { ...player.stats };
  if (!alreadyAdapted) {
    (Object.entries(option.statShift) as [keyof PlayerStats, number][]).forEach(([k, val]) => {
      if (val) nextStats[k] = clamp(nextStats[k] + val, 30, 99);
    });
  }
  const willPromote =
    promoteToPrimary && option.canPromoteToPrimary && option.targetPos !== player.primaryPos;
  const nextPrimaryPos = willPromote ? option.targetPos : player.primaryPos;
  const nextSecondaryPos = willPromote
    ? player.primaryPos
    : option.targetPos !== player.primaryPos
    ? option.targetPos
    : player.secondaryPos;
  return {
    nextPrimaryPos,
    nextSecondaryPos,
    projectedOvr: calculateOvr(nextStats, nextPrimaryPos),
  };
}

export function applyLateCareerAdaptation(
  save: CareerSave,
  roleId: string,
  promoteToPrimary: boolean
): { ok: true; nextSave: CareerSave; ovrDelta: number } | { ok: false; error: string } {
  const { player } = save;
  if (player.age < 31) {
    return {
      ok: false,
      error: 'ระบบปรับบทบาทช่วงปลายอาชีพปลดล็อกเมื่อนักเตะอายุครบ 31 ปีขึ้นไป',
    };
  }
  const option = LATE_CAREER_ADAPTATIONS.find((o) => o.id === roleId);
  if (!option) {
    return { ok: false, error: 'ไม่พบรูปแบบบทบาทที่เลือก' };
  }
  const willPromote =
    promoteToPrimary && option.canPromoteToPrimary && option.targetPos !== player.primaryPos;
  if (
    player.lateCareerAdaptation &&
    player.lateCareerAdaptation.roleId === roleId &&
    player.lateCareerAdaptation.promotedToPrimary === willPromote
  ) {
    return { ok: false, error: 'คุณกำลังเล่นในบทบาทนี้อยู่แล้ว' };
  }

  const alreadyAdapted = Boolean(player.lateCareerAdaptation);
  const nextStats: PlayerStats = { ...player.stats };
  if (!alreadyAdapted) {
    (Object.entries(option.statShift) as [keyof PlayerStats, number][]).forEach(([k, val]) => {
      if (val) nextStats[k] = clamp(nextStats[k] + val, 30, 99);
    });
  }

  const originalPrimaryPos = player.lateCareerAdaptation?.originalPrimaryPos ?? player.primaryPos;
  const nextPrimaryPos = willPromote ? option.targetPos : player.primaryPos;
  const nextSecondaryPos = willPromote
    ? player.primaryPos
    : option.targetPos !== player.primaryPos
    ? option.targetPos
    : player.secondaryPos;
  const nextOvr = calculateOvr(nextStats, nextPrimaryPos);
  const ovrDelta = nextOvr - player.ovr;

  const adaptationRecord: LateCareerAdaptation = {
    roleId: option.id,
    titleTh: option.titleTh,
    subtitleTh: option.subtitleTh,
    originalPrimaryPos,
    adaptedTargetPos: option.targetPos,
    promotedToPrimary: willPromote,
    postMatchFatigueReduction: option.postMatchFatigueReduction,
    startingChanceBonus: option.startingChanceBonus,
    maxAgeExtension: option.maxAgeExtension,
    adaptedSeason: save.season,
    adaptedAge: player.age,
  };

  const nextPlayer: PlayerProfile = {
    ...player,
    primaryPos: nextPrimaryPos,
    secondaryPos: nextSecondaryPos,
    stats: nextStats,
    ovr: nextOvr,
    peakOvr: Math.max(player.peakOvr ?? player.ovr, nextOvr),
    morale: clamp(player.morale + 4, 10, 100),
    lateCareerAdaptation: adaptationRecord,
  };

  const logEntry: CareerLogEntry = {
    id: `role_adapt_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'TRAINING',
    text: `ปรับบทบาทช่วงปลายอาชีพเป็น "${option.titleTh}" (${
      willPromote ? `ตำแหน่งหลักใหม่ ${nextPrimaryPos}` : `ตำแหน่งรอง ${option.targetPos}`
    }) · ยืดเพดานค้าแข้งถึง 40 ปี`,
  };

  const nextSquad = save.clubSquad
    ? ensureSquadBonds(nextPlayer, save.clubSquad)
    : save.clubSquad;

  return {
    ok: true,
    ovrDelta,
    nextSave: {
      ...save,
      player: nextPlayer,
      clubSquad: nextSquad,
      careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
    },
  };
}

export interface AgeCurveProfile {
  phase: CareerPhase;
  ageRangeLabel: string;
  titleTh: string;
  subtitleTh: string;
  growthHintTh: string;
  trainingBonusChance: number;
  postMatchGrowthChance: number;
}

export function getAgeCurveProfile(age: number): AgeCurveProfile {
  if (age <= 22) {
    return {
      phase: 'prospect',
      ageRangeLabel: '17–22 ปี',
      titleTh: 'ช่วงดาวรุ่ง (Wonderkid)',
      subtitleTh: 'พัฒนาไวจากการซ้อมและลงสนาม · ฟื้นตัวไว',
      growthHintTh: 'สะสม EXP ค่าพลังจากการฝึกซ้อมและลงเล่นได้ไวขึ้น พัฒนาสู่ระดับแนวหน้าอย่างเป็นธรรมชาติ',
      trainingBonusChance: 0.42,
      postMatchGrowthChance: 0.78,
    };
  }
  if (age <= 29) {
    return {
      phase: 'prime',
      ageRangeLabel: '23–29 ปี',
      titleTh: 'ช่วงพีค (Prime Era)',
      subtitleTh: 'สภาพร่างกายเต็ม 100% · ดึงศักยภาพ POT เต็มพิกัด',
      growthHintTh:
        'ฟื้นตัวไว รักษาความฟิตได้ยอดเยี่ยม และพัฒนาถึงเพดาน POT เต็ม 100% (อายุ 28+ ปลดล็อกเวชศาสตร์การกีฬา)',
      trainingBonusChance: 0.16,
      postMatchGrowthChance: 0.62,
    };
  }
  if (age <= 34) {
    return {
      phase: 'veteran',
      ageRangeLabel: '30–34 ปี',
      titleTh: 'ช่วงจอมเก๋า (Veteran Prime)',
      subtitleTh: 'PAC/DRI เริ่มลดและล้าหลังเกมไวขึ้น · PAS & ความนิ่งพุ่งสูง',
      growthHintTh:
        'ใช้เวชศาสตร์การกีฬา (Bio-Hacking) ชะลอพลังตก และอายุ 31+ ปรับตำแหน่งใหม่เพื่อยืดอาชีพถึง 40 ปี',
      trainingBonusChance: 0,
      postMatchGrowthChance: 0.45,
    };
  }
  return {
    phase: 'veteran',
    ageRangeLabel: '35–40 ปี',
    titleTh: 'ช่วงบั้นปลายระดับตำนาน (Late-Career Icon)',
    subtitleTh: 'ร่างกายตกรวดเร็วแต่สมองบอลและ Composure ระดับปรมาจารย์',
    growthHintTh:
      'อาศัยโปรแกรม Bio-Hacking และบทบาทที่ปรับใหม่เพื่อรักษาตำแหน่งตัวจริงจนถึงวัย 38–40 ปี',
    trainingBonusChance: 0,
    postMatchGrowthChance: 0.35,
  };
}

export function getWeeklyAssetReputationBonus(player: PlayerProfile): number {
  const assets = player.ownedAssets || [];
  if (assets.length === 0) return 0;
  return Math.min(2, assets.reduce((sum, a) => sum + a.weeklyReputationGain, 0));
}

export function createEmptyIntlCareer(): InternationalCareerRecord {
  return {
    seniorCaps: 0,
    seniorGoals: 0,
    seniorAssists: 0,
    u23Caps: 0,
    u23Goals: 0,
    u23Assists: 0,
    totalCaps: 0,
    totalGoals: 0,
    totalAssists: 0,
    intlTrophies: 0,
    tournamentsPlayed: [],
    coachTrust: 70,
    worldCupQualified: false,
    honorsHistory: [],
  };
}

export function createEmptyEuropeanCareer(): EuropeanCareerRecord {
  return {
    championsCupApps: 0,
    championsCupGoals: 0,
    championsCupAssists: 0,
    championsCupTitles: 0,
    europaCupApps: 0,
    europaCupGoals: 0,
    europaCupAssists: 0,
    europaCupTitles: 0,
    honorsHistory: [],
  };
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

export function generateRandomBaseStats(pos: Position, age: number): PlayerStats {
  const minTarget = age <= 17 ? 63 : age <= 19 ? 64 : 65;
  const maxTarget = age <= 17 ? 65 : age <= 19 ? 66 : 67;
  const targetOvr = minTarget + Math.floor(Math.random() * (maxTarget - minTarget + 1));

  const templates: Record<Position, PlayerStats> = {
    ST: { pace: 69, shooting: 71, passing: 56, dribbling: 66, defending: 34, physical: 65 },
    LW: { pace: 74, shooting: 64, passing: 61, dribbling: 72, defending: 35, physical: 56 },
    RW: { pace: 74, shooting: 64, passing: 61, dribbling: 72, defending: 35, physical: 56 },
    CAM: { pace: 65, shooting: 64, passing: 71, dribbling: 71, defending: 40, physical: 55 },
    CM: { pace: 63, shooting: 59, passing: 70, dribbling: 68, defending: 59, physical: 64 },
    CDM: { pace: 60, shooting: 51, passing: 66, dribbling: 61, defending: 71, physical: 69 },
    LB: { pace: 71, shooting: 47, passing: 61, dribbling: 62, defending: 67, physical: 64 },
    RB: { pace: 71, shooting: 47, passing: 61, dribbling: 62, defending: 67, physical: 64 },
    CB: { pace: 60, shooting: 40, passing: 54, dribbling: 51, defending: 73, physical: 73 },
    GK: { pace: 55, shooting: 38, passing: 60, dribbling: 50, defending: 72, physical: 71 },
  };

  const primaryFocus: Record<Position, (keyof PlayerStats)[]> = {
    ST: ['shooting', 'pace', 'physical', 'dribbling'],
    LW: ['pace', 'dribbling', 'shooting', 'passing'],
    RW: ['pace', 'dribbling', 'shooting', 'passing'],
    CAM: ['passing', 'dribbling', 'shooting', 'pace'],
    CM: ['passing', 'dribbling', 'physical', 'defending'],
    CDM: ['defending', 'physical', 'passing', 'pace'],
    LB: ['pace', 'defending', 'passing', 'physical'],
    RB: ['pace', 'defending', 'passing', 'physical'],
    CB: ['defending', 'physical', 'pace', 'passing'],
    GK: ['defending', 'physical', 'passing', 'pace'],
  };

  const allKeys: (keyof PlayerStats)[] = [
    'pace',
    'shooting',
    'passing',
    'dribbling',
    'defending',
    'physical',
  ];
  const weights = POSITION_OVR_WEIGHTS[pos];
  const focus = primaryFocus[pos];

  const stats: PlayerStats = { ...templates[pos] };
  for (const key of allKeys) {
    const jitter = Math.floor(Math.random() * 5) - 2; // -2..+2
    stats[key] = clamp(stats[key] + jitter, 30, 82);
  }

  // Pick 2 distinct strength stats (at least 1 from top positional focus)
  const shuffledFocus = [...focus].sort(() => Math.random() - 0.5);
  const strengthA = shuffledFocus[0];
  const remainingForStrength = allKeys.filter((k) => k !== strengthA);
  const strengthB =
    Math.random() < 0.72
      ? shuffledFocus[1]
      : remainingForStrength[Math.floor(Math.random() * remainingForStrength.length)];

  stats[strengthA] = clamp(stats[strengthA] + 5 + Math.floor(Math.random() * 4), 35, 82);
  stats[strengthB] = clamp(stats[strengthB] + 4 + Math.floor(Math.random() * 4), 35, 80);

  // Pick 1-2 distinct weakness stats avoiding the top strength stat
  const weaknessCandidates = allKeys.filter((k) => k !== strengthA && k !== strengthB);
  const shuffledWeakness = [...weaknessCandidates].sort((a, b) => weights[a] - weights[b]);
  const weakPickPool = shuffledWeakness.slice(0, Math.min(3, shuffledWeakness.length));
  const weaknessA = weakPickPool[Math.floor(Math.random() * weakPickPool.length)];
  stats[weaknessA] = clamp(stats[weaknessA] - (5 + Math.floor(Math.random() * 4)), 30, 78);

  if (Math.random() < 0.7 && shuffledWeakness.length > 1) {
    const remainingWeak = shuffledWeakness.filter((k) => k !== weaknessA);
    const weaknessB = remainingWeak[Math.floor(Math.random() * remainingWeak.length)];
    stats[weaknessB] = clamp(stats[weaknessB] - (4 + Math.floor(Math.random() * 4)), 30, 78);
  }

  // Ensure primary positional stat retains a clear identity floor
  stats[focus[0]] = Math.max(stats[focus[0]], 64);

  // Converge calculateOvr(stats, pos) cleanly onto targetOvr (63..67)
  const sortedByWeightDesc = [...allKeys].sort((a, b) => weights[b] - weights[a]);
  const sortedByWeightAsc = [...allKeys].sort((a, b) => weights[a] - weights[b]);

  for (let iter = 0; iter < 80; iter++) {
    const currentOvr = calculateOvr(stats, pos);
    if (currentOvr === targetOvr) break;
    if (currentOvr < targetOvr) {
      const pool = sortedByWeightDesc.slice(0, 4).filter((k) => stats[k] < 82);
      const pickKey =
        pool[Math.floor(Math.random() * pool.length)] ||
        sortedByWeightDesc.find((k) => stats[k] < 85);
      if (!pickKey) break;
      stats[pickKey] = clamp(stats[pickKey] + 1, 30, 85);
    } else {
      const nonStrengthPool = sortedByWeightAsc.filter(
        (k) => k !== strengthA && stats[k] > 32
      );
      const pool =
        nonStrengthPool.length > 0
          ? nonStrengthPool
          : sortedByWeightAsc.filter((k) => stats[k] > 32);
      const pickKey = pool[Math.floor(Math.random() * Math.min(3, pool.length))];
      if (!pickKey) break;
      stats[pickKey] = clamp(stats[pickKey] - 1, 30, 85);
    }
  }

  return stats;
}

export function getDefaultSquadNumberForPosition(pos: Position): number {
  switch (pos) {
    case 'GK':
      return 1;
    case 'RB':
      return 2;
    case 'LB':
      return 3;
    case 'CB':
      return Math.random() < 0.5 ? 4 : 5;
    case 'CDM':
      return 6;
    case 'RW':
      return 7;
    case 'CM':
      return 8;
    case 'ST':
      return 9;
    case 'CAM':
      return 10;
    case 'LW':
      return 11;
    default:
      return 9;
  }
}

export const PERSONAL_AGENTS: PersonalAgentDef[] = [
  {
    tier: 'local',
    nameTh: 'เอเย่นต์ท้องถิ่น',
    nameEn: 'Local Sports Agent',
    taglineTh: 'นายหน้าประจำประเทศ ดูแลสัญญาเริ่มต้นคุ้มค่า ค่านายหน้าประหยัด',
    commissionPct: 5,
    retainerFee: 0,
    bigClubPrestigeBoost: 2,
    offerSpawnBonusPct: 10,
    negotiationCeilingBoostPct: 8,
    workPermitPointsBonus: 1,
    perks: [
      'เพิ่มโอกาสรับข้อเสนอใหม่ +10% (สโมสรระดับ +2 Rep)',
      'ช่วยดันเพดานต่อรองค่าเหนื่อยและเงื่อนไข +8%',
      'ผ่อนปรนเกณฑ์ Work Permit เบื้องต้น (+1 แต้ม GBE / -1 OVR)',
    ],
  },
  {
    tier: 'continental',
    nameTh: 'เอเย่นต์ระดับทวีป',
    nameEn: 'Continental Deal Broker',
    taglineTh: 'เครือข่ายกว้างขวางระดับทวีป เปิดดีลทีมแกร่งพร้อมพลังต่อรองมืออาชีพ',
    commissionPct: 10,
    retainerFee: 12000,
    bigClubPrestigeBoost: 5,
    offerSpawnBonusPct: 25,
    negotiationCeilingBoostPct: 18,
    workPermitPointsBonus: 2,
    perks: [
      'เปิดทางสู่สโมสรใหญ่ระดับทวีป (+5 Rep, โอกาสข้อเสนอ +25%)',
      'เพิ่มเพดานเจรจาค่าเหนื่อยและลดค่าฉีกสัญญา +18%',
      'ผ่อนปรนเกณฑ์ Work Permit ลีกรอง/ยุโรป (+2 แต้ม GBE / -3 OVR)',
    ],
  },
  {
    tier: 'super_agent',
    nameTh: 'ซูเปอร์เอเย่นต์ระดับโลก',
    nameEn: 'Global Super-Agent',
    taglineTh: 'นายหน้ามือทองระดับโลก ดีลตรงทีมยักษ์ใหญ่ 5 ลีกดัง พร้อมทีมกฎหมาย Work Permit',
    commissionPct: 15,
    retainerFee: 45000,
    bigClubPrestigeBoost: 9,
    offerSpawnBonusPct: 45,
    negotiationCeilingBoostPct: 30,
    workPermitPointsBonus: 4,
    perks: [
      'ดึงดูดยักษ์ใหญ่ระดับโลก & 5 ลีกดัง (+9 Rep, โอกาสข้อเสนอ +45%)',
      'อำนาจต่อรองสูงสุด +30% ช่วยกดค่าฉีกสัญญาและขอตัวจริงง่ายขึ้น',
      'ทีมกฎหมายผ่อนปรน Work Permit เข้มงวดสูงสุด (+4 แต้ม GBE / -5 OVR)',
    ],
  },
];

export function getPersonalAgentDef(tier?: PersonalAgentTier | null): PersonalAgentDef | null {
  if (!tier) return null;
  return PERSONAL_AGENTS.find((a) => a.tier === tier) ?? null;
}

export function computeNetWeeklyWage(
  grossWage: number,
  agent?: ActivePersonalAgent | null
): { gross: number; commissionPct: number; commissionFee: number; netWage: number } {
  const commissionPct = agent ? clamp(agent.commissionPct, 0, 25) : 0;
  const commissionFee = commissionPct > 0 ? Math.round((grossWage * commissionPct) / 100) : 0;
  return {
    gross: grossWage,
    commissionPct,
    commissionFee,
    netWage: Math.max(0, grossWage - commissionFee),
  };
}

export function evaluateWorkPermit(
  nationalityCode: string,
  playerOvr: number,
  currentLeagueId: string,
  targetLeague: League,
  clubForeignUsed: number,
  agentTier?: PersonalAgentTier | null
): WorkPermitCheck {
  const country = getCountryByCode(nationalityCode);
  const currentLeague = getLeagueById(currentLeagueId);
  const agentDef = getPersonalAgentDef(agentTier);
  const agentPointsBonus = agentDef?.workPermitPointsBonus ?? 0;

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
    const basePoints =
      (playerOvr >= 74 ? 12 : playerOvr >= 68 ? 7 : 3) +
      (country.footballRank >= 80 ? 8 : country.footballRank >= 65 ? 5 : 2) +
      (currentLeague.tier === 1 && currentLeague.prestige >= 75 ? 6 : 2);
    const totalPoints = basePoints + agentPointsBonus;
    if (totalPoints < 15) {
      return {
        eligible: false,
        statusLabel: 'ไม่ผ่านเกณฑ์ Work Permit (GBE)',
        reason: `คะแนน GBE (${totalPoints}/15) ไม่ถึงเกณฑ์ ต้องมี OVR 72+, เล่นลีก Tier 1 ระดับสูง หรือจ้างเอเย่นต์ระดับสูงช่วยยื่นอุทธรณ์`,
      };
    }
    if (basePoints < 15 && agentDef) {
      return {
        eligible: true,
        statusLabel: 'ผ่านเกณฑ์ Work Permit (อุทธรณ์ผ่านเอเย่นต์)',
        reason: `${agentDef.nameTh} ช่วยยื่นเคสพิเศษผ่านเกณฑ์ GBE (${basePoints}+${agentPointsBonus}=${totalPoints}/15)`,
      };
    }
    return {
      eligible: true,
      statusLabel: 'ผ่านเกณฑ์ Work Permit',
      reason: `คะแนน GBE (${totalPoints}/15) ผ่านเกณฑ์ลงทะเบียน`,
    };
  }

  if (targetLeague.workPermitStrictness === 'Moderate') {
    const ovrEase =
      agentTier === 'super_agent' ? 5 : agentTier === 'continental' ? 3 : agentTier === 'local' ? 1 : 0;
    const minOvrReq = Math.max(55, 62 - ovrEase);
    if (playerOvr < minOvrReq && country.footballRank < 60) {
      return {
        eligible: false,
        statusLabel: 'รอการอนุมัติวีซ่านักกีฬา',
        reason: `ค่าพลัง OVR ยังไม่ถึงเกณฑ์ขั้นต่ำสำหรับผู้เล่นต่างชาติในลีกนี้ (${minOvrReq}+)`,
      };
    }
    if (playerOvr < 62 && agentDef) {
      return {
        eligible: true,
        statusLabel: 'ผ่านเกณฑ์วีซ่า (รับรองโดยเอเย่นต์)',
        reason: `${agentDef.nameTh} ลดเกณฑ์คัดกรองเหลือ OVR ${minOvrReq}+ (เหลือโควตาต่างชาติ ${clubForeignUsed}/${targetLeague.foreignQuotaMax})`,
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

export function pickStarterClub(
  nationalityCode: string,
  ovr: number,
  excludeClubId?: string
): { club: Club; league: League } {
  void ovr;
  const country = getCountryByCode(nationalityCode);

  const pickRandomFromPool = (pool: Club[]): Club => {
    const filtered =
      excludeClubId && pool.length > 1 ? pool.filter((c) => c.id !== excludeClubId) : pool;
    return filtered[Math.floor(Math.random() * filtered.length)];
  };

  // 1. Prefer a domestic Tier 2 league of the player's nationality
  const domesticTier2 = LEAGUES.find((l) => l.countryCode === country.code && l.tier === 2);
  if (domesticTier2) {
    const sorted = [...getClubsInLeague(domesticTier2.id)].sort((a, b) => a.prestige - b.prestige);
    const smallTier2Pool = sorted.slice(0, Math.max(4, Math.ceil(sorted.length * 0.7)));
    return { club: pickRandomFromPool(smallTier2Pool), league: domesticTier2 };
  }

  // 2. If the country has only a Tier 1 domestic league, pick randomly among its smallest clubs
  const domesticTier1 = LEAGUES.find((l) => l.countryCode === country.code);
  if (domesticTier1) {
    const sorted = [...getClubsInLeague(domesticTier1.id)].sort((a, b) => a.prestige - b.prestige);
    const smallDomesticPool = sorted.slice(0, Math.min(5, Math.max(3, Math.ceil(sorted.length * 0.45))));
    return { club: pickRandomFromPool(smallDomesticPool), league: domesticTier1 };
  }

  // 3. Otherwise (no domestic league), assign a random small club from a Tier 2 league in the same continent
  let continentTier2Leagues = LEAGUES.filter(
    (l) => l.continent === country.continent && l.tier === 2
  );
  if (continentTier2Leagues.length === 0) {
    continentTier2Leagues = [getLeagueById('tha_t2')];
  }

  const candidatePairs = continentTier2Leagues.flatMap((lg) => {
    const sorted = [...getClubsInLeague(lg.id)].sort((a, b) => a.prestige - b.prestige);
    const smallPool = sorted.slice(0, Math.max(4, Math.ceil(sorted.length * 0.7)));
    return smallPool.map((club) => ({ club, league: lg }));
  });

  const filteredPairs =
    excludeClubId && candidatePairs.length > 1
      ? candidatePairs.filter((p) => p.club.id !== excludeClubId)
      : candidatePairs;
  return filteredPairs[Math.floor(Math.random() * filteredPairs.length)];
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
  > & { starterClubId?: string }
): CareerSave {
  const { starterClubId, ...cleanProfileInput } = profileInput;
  void starterClubId;
  const ovr = calculateOvr(cleanProfileInput.stats, cleanProfileInput.primaryPos);
  const potential = clamp(ovr + (25 - Math.min(24, cleanProfileInput.age)) * 2 + 8, ovr + 6, 96);
  const club = FREE_AGENT_CLUB;
  const league = FREE_AGENT_LEAGUE;

  const player: PlayerProfile = {
    ...cleanProfileInput,
    ovr,
    potential,
    fatigue: 10,
    morale: 78,
    injuryWeeks: 0,
    careerApps: 0,
    careerGoals: 0,
    careerAssists: 0,
    careerTrophies: 0,
    careerMotm: 0,
    careerWins: 0,
    careerRatingSum: 0,
    careerRatedApps: 0,
    careerBestRating: 0,
    careerHatTricks: 0,
    careerBigMatchWins: 0,
    careerClubsPlayed: [],
    seasonApps: 0,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonMotm: 0,
    seasonRatings: [],
    recentMatchRatings: [],
    trainedThisWeek: false,
    statExp: {},
    teammateRelation: 40,
    seasonTeammateRelationGain: 0,
    reputation: clamp(Math.round(5 + Math.max(0, ovr - 58) * 0.4), 5, 10),
    unlockedTraitIds: [],
    equippedGear: [],
    personalStaff: [],
    ownedAssets: [],
    intlCareer: createEmptyIntlCareer(),
    europeanCareer: createEmptyEuropeanCareer(),
    marketValueBoostPct: 0,
    individualAwards: [],
    peakOvr: ovr,
    isClubCaptain: false,
    longevityPrograms: [],
    lateCareerAdaptation: null,
    matchSharpness: 42,
  };

  const contract: Contract = {
    clubId: club.id,
    leagueId: league.id,
    wageWeekly: 0,
    appearanceBonus: 0,
    goalBonus: 0,
    yearsLeft: 0,
    role: 'Reserve',
    releaseClause: 0,
    transferListed: false,
    transferRequested: false,
    managerTrust: 20,
    managerTrustHalfProgress: 0,
    managerRelation: 25,
    boardRelation: 30,
    seasonsAtCurrentClub: 0,
    loanFromClubId: null,
  };

  const initialStandings = createInitialStandings();
  const initialEuropean = createEuropeanSeasonState(1, initialStandings, 30);

  const initialSave: CareerSave = {
    version: 2,
    season: 1,
    week: 1,
    totalWeeksInSeason: 30,
    transferWindowOpen: false,
    isFreeAgent: true,
    preSeasonWeek: -3,
    preSeasonRoutineDoneThisWeek: false,
    preSeasonStats: {
      matchesPlayed: 0,
      goals: 0,
      assists: 0,
      ratings: [],
      trainingsDone: 0,
      agentMeetings: 0,
      scoutScore: 45,
    },
    player,
    contract,
    standingsByLeague: initialStandings,
    pendingOffers: [],
    lastMatch: null,
    matchHistory: [],
    careerLogs: [
      {
        id: 'init_fa_1',
        season: 1,
        week: 1,
        type: 'OBJECTIVE',
        text: `เริ่มต้นอาชีพในฐานะนักเตะไร้สังกัด (Free Agent) — เข้าแคมป์ปรีซีซั่น 3 สัปดาห์ (W-3 ถึง W-1) เรียกความฟิตและลงคัดตัวโชว์ฟอร์มให้เข้าตาแมวมอง`,
      },
    ],
    bankBalance: 5000,
    teamFormation: '4-3-3',
    teamTactic: 'possession',
    clubSquad: [],
    autoTrainingEnabled: false,
    completedObjectivesCount: 0,
    lastCompletedObjective: null,
    pendingInterview: null,
    pendingInjuryEvent: null,
    weeklyBondUsed: false,
    lastManagerInstructionId: null,
    recentManagerInstructionIds: [],
    recentOffPitchEventKeys: [],
    transferRumors: [],
    unlockedMilestones: [],
    unlockedTraits: [],
    seasonHistory: [],
    activeIntlCallup: null,
    lastIntlCampResult: null,
    europeanCompetitions: initialEuropean,
    pendingEuropeanMatch: null,
    europeanQualificationNote: null,
    pendingAwardsCeremony: null,
    awardCeremonyHistory: [],
    personalAgent: null,
    activeSponsors: [],
    pendingCaptaincyEvent: null,
    clubStatsByClub: {},
    clubRecordsByClub: {},
    pendingClubRecordAlerts: [],
    careerRival: null,
    investments: [],
    lastInvestmentUpdate: null,
    pendingInvestmentEvent: null,
  };

  return evaluatePlayerTraits(initialSave, { silent: true });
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
  const roundsPerHalf = n - 1;
  const totalSeasonRounds = roundsPerHalf * 2;
  const seasonRoundIndex = ((week - 1) % totalSeasonRounds + totalSeasonRounds) % totalSeasonRounds;
  const isSecondHalf = seasonRoundIndex >= roundsPerHalf;
  const halfRound = seasonRoundIndex % roundsPerHalf;
  const seasonOffset = Math.max(0, season - 1) * 3;
  const round = (halfRound + seasonOffset) % roundsPerHalf;

  const fixed = clubs[0];
  const rotating = clubs.slice(1);
  const shifted = [...rotating.slice(round), ...rotating.slice(0, round)];
  const order = [fixed, ...shifted];

  const fixtures: { home: Club; away: Club }[] = [];
  for (let i = 0; i < Math.floor(n / 2); i++) {
    const a = order[i];
    const b = order[n - 1 - i];
    const baseHomeFirst = (halfRound + i) % 2 === 0;
    const homeFirst = isSecondHalf ? !baseHomeFirst : baseHomeFirst;
    if (homeFirst) {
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
  if (leagueId === 'free_agent' || resolvedClubId === 'free_agent') {
    return { opponent: FREE_AGENT_CLUB, isHome: true };
  }
  const clubs = getClubsInLeague(leagueId);
  if (clubs.length === 0) {
    return { opponent: FREE_AGENT_CLUB, isHome: true };
  }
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
  return { opponent: others[0] || clubs[0] || FREE_AGENT_CLUB, isHome: week % 2 === 1 };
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
  const isFreeAgent = Boolean(raw.isFreeAgent || raw.contract.clubId === 'free_agent');
  const resolvedContractClub = isFreeAgent
    ? FREE_AGENT_CLUB
    : getClubById(resolveClubId(raw.contract.clubId));
  const expectedTotalWeeks = isFreeAgent
    ? raw.totalWeeksInSeason || 30
    : getLeagueTotalMatches(resolvedContractClub.leagueId);
  let playerLeagueScheduleChanged = false;

  const mergedStandings: Record<string, LeagueStandingRow[]> = {};
  for (const league of LEAGUES) {
    const currentClubs = getClubsInLeague(league.id);
    const validIds = new Set(currentClubs.map((c) => c.id));
    const rawRows = raw.standingsByLeague?.[league.id] || [];
    const seenSavedIds = new Set<string>();
    for (const r of rawRows) {
      if (!r || !r.clubId) continue;
      const resolvedId = resolveClubId(r.clubId);
      if (validIds.has(resolvedId)) {
        seenSavedIds.add(resolvedId);
      }
    }

    const teamCountMismatch =
      rawRows.length !== currentClubs.length || seenSavedIds.size !== currentClubs.length;

    if (teamCountMismatch) {
      if (!isFreeAgent && league.id === resolvedContractClub.leagueId) {
        playerLeagueScheduleChanged = true;
      }
      mergedStandings[league.id] = normalizeLeagueStandings(league.id, []);
    } else {
      const normalized = normalizeLeagueStandings(league.id, rawRows).map((r) => ({ ...r }));
      mergedStandings[league.id] = sortStandingsRows(normalized);
    }
  }

  let inferredSeasonsAtClub = 0;
  for (const rec of raw.seasonHistory || []) {
    if (rec && rec.clubId && resolveClubId(rec.clubId) === resolvedContractClub.id) {
      inferredSeasonsAtClub += 1;
    } else {
      break;
    }
  }

  const migratedContract: Contract = {
    ...raw.contract,
    clubId: resolvedContractClub.id,
    leagueId: resolvedContractClub.leagueId,
    role: normalizeSquadRole(raw.contract.role),
    appearanceBonus:
      raw.contract.appearanceBonus ?? Math.round((raw.contract.wageWeekly * 0.12) / 50) * 50,
    goalBonus: raw.contract.goalBonus ?? Math.round((raw.contract.wageWeekly * 0.18) / 50) * 50,
    managerTrust: raw.contract.managerTrust ?? (isFreeAgent ? 20 : raw.contract.managerRelation ?? 75),
    managerTrustHalfProgress: raw.contract.managerTrustHalfProgress ?? 0,
    managerRelation: raw.contract.managerRelation ?? (isFreeAgent ? 25 : 75),
    boardRelation: raw.contract.boardRelation ?? (isFreeAgent ? 30 : 75),
    seasonsAtCurrentClub:
      typeof raw.contract.seasonsAtCurrentClub === 'number'
        ? raw.contract.seasonsAtCurrentClub
        : inferredSeasonsAtClub,
    tacticalFreedomUnlocked:
      Boolean(raw.contract.tacticalFreedomUnlocked) ||
      (raw.contract.managerTrust ?? raw.contract.managerRelation ?? 75) >= 100,
    preferredProposedPos: raw.contract.preferredProposedPos ?? null,
    loanFromClubId: raw.contract.loanFromClubId ? resolveClubId(raw.contract.loanFromClubId) : null,
  };

  const seenOfferClubs = new Set<string>();
  const migratedOffers: TransferOffer[] = [];
  for (const o of raw.pendingOffers || []) {
    const offerClub = getClubById(resolveClubId(o.clubId));
    const isRenewal = Boolean(!isFreeAgent && o.isRenewal && offerClub.id === resolvedContractClub.id);
    const dedupKey = isRenewal ? `renewal_${offerClub.id}` : offerClub.id;
    if (seenOfferClubs.has(dedupKey) || (!isRenewal && offerClub.id === resolvedContractClub.id)) {
      continue;
    }
    seenOfferClubs.add(dedupKey);
    migratedOffers.push({
      ...o,
      clubId: offerClub.id,
      leagueId: offerClub.leagueId,
      role: normalizeSquadRole(o.role),
      isRenewal,
      offerType: o.offerType ?? 'transfer',
      appearanceBonus: o.appearanceBonus ?? Math.round((o.wageWeekly * 0.12) / 50) * 50,
      goalBonus: o.goalBonus ?? Math.round((o.wageWeekly * 0.2) / 50) * 50,
      initialReleaseClause: o.initialReleaseClause ?? o.releaseClause,
      negotiationStatus: o.negotiationStatus ?? 'initial',
      negotiationRound: o.negotiationRound ?? 1,
      clubPatience: o.clubPatience ?? 85,
      maxWageCeiling: o.maxWageCeiling ?? Math.round((o.wageWeekly * 1.28) / 50) * 50,
    });
  }

  const sanitizeMatchRecord = (m: MatchResult): MatchResult => {
    const matchClub = getClubById(resolveClubId(m.clubId));
    const oppClub = getClubById(resolveClubId(m.opponentId));
    const normalizedEvents: MatchEvent[] = (m.events ?? []).map((ev) => {
      const inferredCardType =
        ev.cardType ??
        (ev.eventKind === 'red_card'
          ? 'red'
          : ev.eventKind === 'yellow_card'
          ? 'yellow'
          : ev.type === 'YELLOW'
          ? ev.text.includes('ใบแดง')
            ? 'red'
            : 'yellow'
          : undefined);
      const inferredKind: MatchEvent['eventKind'] =
        ev.eventKind ??
        (inferredCardType === 'red'
          ? 'red_card'
          : inferredCardType === 'yellow'
          ? 'yellow_card'
          : ev.type === 'SUB'
          ? 'substitution'
          : ev.type === 'GOAL'
          ? 'goal'
          : ev.type === 'ASSIST'
          ? 'assist'
          : ev.type === 'KEY_PASS'
          ? 'key_pass'
          : ev.type === 'TACKLE'
          ? 'tackle'
          : ev.type === 'SAVE'
          ? 'save'
          : ev.type === 'KICKOFF'
          ? 'kickoff'
          : ev.type === 'FULLTIME'
          ? 'fulltime'
          : ev.type === 'CHANCE' && ev.text.includes('ประตู')
          ? 'goal'
          : 'chance');
      const inferredTeam =
        ev.teamSide === 'opp'
          ? oppClub
          : ev.teamSide === 'user'
          ? matchClub
          : undefined;
      return {
        ...ev,
        eventKind: inferredKind,
        cardType: inferredCardType,
        teamName: ev.teamName ?? inferredTeam?.name,
        teamShortCode: ev.teamShortCode ?? inferredTeam?.shortCode,
      };
    });
    const sortedEvents = normalizedEvents.sort((a, b) => a.minute - b.minute);
    const hasVerifiedUserRed = sortedEvents.some((ev) =>
      isUserPlayerRedCardEvent(ev, raw.player.name)
    );
    const sanitizedHasRedCard = Boolean(m.hasRedCard) && hasVerifiedUserRed;
    const sanitizedPressQuestion =
      !sanitizedHasRedCard &&
      m.pressQuestion?.triggerReason === 'DISCIPLINE_CRISIS' &&
      !m.pressQuestion.answeredOptionId
        ? null
        : m.pressQuestion;
    const normalized: MatchResult = {
      ...m,
      clubId: matchClub.id,
      opponentId: oppClub.id,
      opponentName: oppClub.name,
      events: sortedEvents,
      hasRedCard: sanitizedHasRedCard,
      pressQuestion: sanitizedPressQuestion,
    };
    return {
      ...normalized,
      matchId: buildMatchRecordId(normalized),
    };
  };

  const migratedLastMatch = raw.lastMatch ? sanitizeMatchRecord(raw.lastMatch) : null;
  const rawMatchHistory = Array.isArray(raw.matchHistory)
    ? raw.matchHistory.map(sanitizeMatchRecord)
    : [];
  const migratedMatchHistory = (() => {
    const base = migratedLastMatch
      ? [
          migratedLastMatch,
          ...rawMatchHistory.filter(
            (m) => buildMatchRecordId(m) !== buildMatchRecordId(migratedLastMatch)
          ),
        ]
      : rawMatchHistory;
    return base.slice(0, MATCH_HISTORY_LIMIT);
  })();

  const existingSeasonRatings = Array.isArray(raw.player.seasonRatings)
    ? raw.player.seasonRatings
    : [];
  const rawClubsPlayed = Array.isArray(raw.player.careerClubsPlayed)
    ? raw.player.careerClubsPlayed.map((cid) => resolveClubId(cid)).filter((cid) => cid !== 'free_agent')
    : [];
  const clubsPlayedSet = new Set<string>(rawClubsPlayed);
  if (!isFreeAgent && resolvedContractClub.id !== 'free_agent') {
    clubsPlayedSet.add(resolvedContractClub.id);
  }

  const migratedTraits: UnlockedTrait[] = (raw.unlockedTraits || [])
    .filter((t) => t && typeof t.id === 'string')
    .map((t) => ({
      ...t,
      clubId: t.clubId ? resolveClubId(t.clubId) : resolvedContractClub.id,
    }));
  const migratedTraitIds = Array.from(
    new Set<PlayerTraitId>([
      ...(raw.player.unlockedTraitIds ?? []),
      ...migratedTraits.map((t) => t.id),
    ])
  );

  const migratedPlayer: PlayerProfile = {
    ...raw.player,
    careerMotm: raw.player.careerMotm ?? (raw.lastMatch?.motm ? 1 : 0),
    careerWins: raw.player.careerWins ?? 0,
    careerRatingSum:
      raw.player.careerRatingSum ??
      Number(existingSeasonRatings.reduce((a, b) => a + b, 0).toFixed(2)),
    careerRatedApps: raw.player.careerRatedApps ?? existingSeasonRatings.length,
    careerBestRating:
      raw.player.careerBestRating ??
      (existingSeasonRatings.length > 0 ? Math.max(...existingSeasonRatings) : 0),
    careerHatTricks: raw.player.careerHatTricks ?? 0,
    careerBigMatchWins: raw.player.careerBigMatchWins ?? 0,
    careerClubsPlayed: Array.from(clubsPlayedSet),
    seasonMotm: raw.player.seasonMotm ?? (raw.lastMatch?.motm ? 1 : 0),
    seasonRatings: existingSeasonRatings,
    statExp: raw.player.statExp ?? {},
    teammateRelation: raw.player.teammateRelation ?? (isFreeAgent ? 40 : 75),
    seasonTeammateRelationGain: Math.max(0, raw.player.seasonTeammateRelationGain ?? 0),
    reputation:
      raw.player.reputation ??
      (isFreeAgent
        ? clamp(Math.round(5 + Math.max(0, (raw.player.ovr || 62) - 58) * 0.4), 5, 10)
        : clamp((raw.player.ovr || 65) - 10, 20, 90)),
    trainingBoostActive: Boolean(raw.player.trainingBoostActive),
    injuryShieldActive: Boolean(raw.player.injuryShieldActive),
    unlockedTraitIds: migratedTraitIds,
    equippedGear: Array.isArray(raw.player.equippedGear)
      ? raw.player.equippedGear.filter((g) => g && g.remainingMatches > 0)
      : [],
    personalStaff: Array.isArray(raw.player.personalStaff)
      ? raw.player.personalStaff.filter((s) => s && s.remainingWeeks > 0)
      : [],
    ownedAssets: Array.isArray(raw.player.ownedAssets) ? raw.player.ownedAssets : [],
    intlCareer: raw.player.intlCareer
      ? {
          ...createEmptyIntlCareer(),
          ...raw.player.intlCareer,
          tournamentsPlayed: Array.isArray(raw.player.intlCareer.tournamentsPlayed)
            ? raw.player.intlCareer.tournamentsPlayed
            : [],
          coachTrust: raw.player.intlCareer.coachTrust ?? 70,
          worldCupQualified: Boolean(raw.player.intlCareer.worldCupQualified),
          honorsHistory: Array.isArray(raw.player.intlCareer.honorsHistory)
            ? raw.player.intlCareer.honorsHistory
            : [],
        }
      : createEmptyIntlCareer(),
    europeanCareer: raw.player.europeanCareer
      ? {
          ...createEmptyEuropeanCareer(),
          ...raw.player.europeanCareer,
          honorsHistory: Array.isArray(raw.player.europeanCareer.honorsHistory)
            ? raw.player.europeanCareer.honorsHistory
            : [],
        }
      : createEmptyEuropeanCareer(),
    marketValueBoostPct: raw.player.marketValueBoostPct ?? 0,
    individualAwards: Array.isArray(raw.player.individualAwards)
      ? raw.player.individualAwards.map((a) => ({
          ...a,
          clubId: resolveClubId(a.clubId),
        }))
      : [],
    peakOvr: Math.max(raw.player.peakOvr ?? 0, raw.player.ovr || 50),
    isClubCaptain: Boolean(raw.player.isClubCaptain),
    captaincyAppointedSeason: raw.player.captaincyAppointedSeason,
    longevityPrograms: Array.isArray(raw.player.longevityPrograms)
      ? raw.player.longevityPrograms.filter((p) => p && p.remainingWeeks > 0)
      : [],
    lateCareerAdaptation: raw.player.lateCareerAdaptation ?? null,
    nextMatchPressure: Boolean(raw.player.nextMatchPressure),
    nextMatchBenchRisk: Boolean(raw.player.nextMatchBenchRisk),
    recentMatchRatings: Array.isArray(raw.player.recentMatchRatings)
      ? raw.player.recentMatchRatings.slice(-10)
      : existingSeasonRatings.slice(-10),
    matchSharpness: raw.player.matchSharpness ?? (isFreeAgent ? 45 : 78),
  };

  const seenRumorClubs = new Set<string>();
  const migratedRumors: TransferRumor[] = [];
  for (const r of raw.transferRumors || []) {
    if (!r || !r.clubId) continue;
    const rumorClub = getClubById(resolveClubId(r.clubId));
    if (seenRumorClubs.has(rumorClub.id) || rumorClub.id === resolvedContractClub.id) {
      continue;
    }
    seenRumorClubs.add(rumorClub.id);
    migratedRumors.push({
      ...r,
      clubId: rumorClub.id,
      leagueId: rumorClub.leagueId,
      estimatedRole: normalizeSquadRole(r.estimatedRole),
    });
  }

  const migratedSeasonHistory: SeasonSummaryRecord[] = (raw.seasonHistory || []).map((rec) => {
    const c = getClubById(resolveClubId(rec.clubId));
    return {
      ...rec,
      clubId: c.id,
      leagueId: c.leagueId,
    };
  });

  const migratedMilestones: UnlockedMilestone[] = (raw.unlockedMilestones || [])
    .filter((m) => m && typeof m.id === 'string')
    .map((m) => ({
      ...m,
      clubId: m.clubId ? resolveClubId(m.clubId) : resolvedContractClub.id,
    }));

  const squadNeedsRefresh = doesLegacySquadNeedRefresh(
    raw.clubSquad,
    migratedPlayer.name,
    resolvedContractClub.prestige
  );
  const baseSquad = isFreeAgent
    ? []
    : !squadNeedsRefresh && raw.clubSquad
    ? raw.clubSquad
    : generateClubSquad(
        resolvedContractClub.id,
        migratedPlayer,
        calculateStartingChance(
          migratedPlayer.ovr,
          resolvedContractClub.prestige,
          migratedContract.role,
          migratedContract.managerTrust ?? migratedContract.managerRelation ?? 20,
          migratedPlayer.lateCareerAdaptation?.startingChanceBonus ?? 0,
          migratedPlayer.matchSharpness
        )
      );
  const migratedSquad = isFreeAgent ? [] : ensureSquadBonds(migratedPlayer, baseSquad);

  const migratedWeek = isFreeAgent
    ? 1
    : playerLeagueScheduleChanged
    ? 1
    : clamp(raw.week || 1, 1, expectedTotalWeeks);

  const migratedLogs: CareerLogEntry[] = playerLeagueScheduleChanged
    ? [
        {
          id: `mig_league_format_${Date.now()}`,
          season: raw.season || 1,
          week: migratedWeek,
          type: 'TRANSFER' as const,
          text: `อัปเดตโครงสร้าง ${getLeagueById(resolvedContractClub.leagueId).name} เป็น ${getClubsInLeague(resolvedContractClub.leagueId).length} ทีม (${expectedTotalWeeks} นัด/ฤดูกาล) และรีเซ็ตตารางคะแนนซีซันปัจจุบันให้สมดุลโดยคงสถิติอาชีพทั้งหมดไว้ครบถ้วน`,
        },
        ...(raw.careerLogs || []),
      ].slice(0, 60)
    : (raw.careerLogs || []);

  const currentSeasonNum = raw.season || 1;
  const hasValidEuroState =
    raw.europeanCompetitions &&
    raw.europeanCompetitions.season === currentSeasonNum &&
    raw.europeanCompetitions.championsCup?.groups?.length === 8 &&
    raw.europeanCompetitions.europaCup?.groups?.length === 8;

  const migratedPreSeasonWeek = isFreeAgent
    ? raw.preSeasonWeek !== undefined
      ? clamp(raw.preSeasonWeek, -3, 0)
      : -3
    : undefined;

  const migratedSave: CareerSave = {
    ...raw,
    version: 2,
    week: migratedWeek,
    totalWeeksInSeason: expectedTotalWeeks,
    isFreeAgent,
    preSeasonWeek: migratedPreSeasonWeek,
    preSeasonRoutineDoneThisWeek: isFreeAgent ? Boolean(raw.preSeasonRoutineDoneThisWeek) : false,
    preSeasonStats: isFreeAgent
      ? {
          matchesPlayed: raw.preSeasonStats?.matchesPlayed ?? 0,
          goals: raw.preSeasonStats?.goals ?? 0,
          assists: raw.preSeasonStats?.assists ?? 0,
          ratings: Array.isArray(raw.preSeasonStats?.ratings) ? raw.preSeasonStats.ratings : [],
          trainingsDone: raw.preSeasonStats?.trainingsDone ?? 0,
          agentMeetings: raw.preSeasonStats?.agentMeetings ?? 0,
          scoutScore: raw.preSeasonStats?.scoutScore ?? 45,
        }
      : raw.preSeasonStats,
    player: migratedPlayer,
    contract: migratedContract,
    standingsByLeague: mergedStandings,
    pendingOffers: migratedOffers,
    lastMatch: migratedLastMatch,
    matchHistory: migratedMatchHistory,
    careerLogs: migratedLogs,
    teamFormation: raw.teamFormation ?? '4-3-3',
    teamTactic: raw.teamTactic ?? 'possession',
    clubSquad: migratedSquad,
    autoTrainingEnabled: raw.autoTrainingEnabled ?? false,
    completedObjectivesCount: raw.completedObjectivesCount ?? 0,
    lastCompletedObjective: raw.lastCompletedObjective ?? null,
    pendingInterview: raw.pendingInterview ?? null,
    pendingInjuryEvent: raw.pendingInjuryEvent ?? null,
    weeklyBondUsed: Boolean(raw.weeklyBondUsed),
    lastManagerInstructionId: raw.lastManagerInstructionId ?? raw.lastMatch?.managerInstructionResult?.instruction?.id ?? null,
    recentManagerInstructionIds: Array.isArray(raw.recentManagerInstructionIds)
      ? raw.recentManagerInstructionIds
      : raw.lastMatch?.managerInstructionResult?.instruction?.id
      ? [raw.lastMatch.managerInstructionResult.instruction.id]
      : [],
    transferRumors: migratedRumors,
    unlockedMilestones: migratedMilestones,
    unlockedTraits: migratedTraits,
    seasonHistory: migratedSeasonHistory,
    activeIntlCallup: sanitizeNationalTeamCallup(raw.activeIntlCallup),
    lastIntlCampResult: sanitizeNationalTeamCallup(raw.lastIntlCampResult),
    lastIntlTournamentSnapshot: sanitizeNationalTeamCallup(
      raw.lastIntlTournamentSnapshot ??
        raw.activeIntlCallup ??
        raw.lastIntlCampResult ??
        null
    ),
    europeanCompetitions: hasValidEuroState
      ? raw.europeanCompetitions
      : createEuropeanSeasonState(currentSeasonNum, mergedStandings, expectedTotalWeeks),
    pendingEuropeanMatch: raw.pendingEuropeanMatch ?? null,
    europeanQualificationNote: raw.europeanQualificationNote ?? null,
    pendingAwardsCeremony: raw.pendingAwardsCeremony ?? null,
    awardCeremonyHistory: Array.isArray(raw.awardCeremonyHistory)
      ? raw.awardCeremonyHistory
      : [],
    personalAgent: raw.personalAgent ?? null,
    activeSponsors: sanitizeActiveSponsors(raw.activeSponsors),
    pendingCaptaincyEvent: raw.pendingCaptaincyEvent ?? null,
    careerRival: isFreeAgent
      ? null
      : raw.careerRival && raw.careerRival.clubId
      ? {
          ...raw.careerRival,
          clubId: resolveClubId(raw.careerRival.clubId),
          leagueId: getClubById(resolveClubId(raw.careerRival.clubId)).leagueId,
          individualAwardTitles: Array.isArray(raw.careerRival.individualAwardTitles)
            ? raw.careerRival.individualAwardTitles
            : [],
        }
      : generateCareerRival(migratedPlayer, migratedContract, currentSeasonNum),
    weeklyEvents:
      raw.weeklyEvents && raw.weeklyEvents.length >= 4
        ? raw.weeklyEvents
        : undefined,
    recentOffPitchEventKeys: Array.isArray(raw.recentOffPitchEventKeys)
      ? raw.recentOffPitchEventKeys.slice(-20)
      : Array.isArray(raw.weeklyEvents)
      ? raw.weeklyEvents
          .map((e) => e.templateKey ?? extractOffPitchTemplateKeyFromId(e.id))
          .filter((k): k is string => Boolean(k))
          .slice(-20)
      : [],
    retireAtSeasonEnd: Boolean(raw.retireAtSeasonEnd),
    pendingRetirement: raw.pendingRetirement ?? null,
    retirementSummary: raw.retirementSummary ?? null,
    investments: Array.isArray(raw.investments) ? raw.investments : [],
    lastInvestmentUpdate: raw.lastInvestmentUpdate ?? null,
    pendingInvestmentEvent: raw.pendingInvestmentEvent ?? null,
    lastInvestmentUpdateWeekKey: raw.lastInvestmentUpdateWeekKey,
  };

  const hydratedEventsSave = isFreeAgent
    ? { ...migratedSave, weeklyEvents: [] }
    : migratedSave.weeklyEvents
    ? migratedSave
    : refreshWeeklyOffPitchEvents(migratedSave);

  let hydratedSave: CareerSave = {
    ...hydratedEventsSave,
    miniObjective: isFreeAgent
      ? undefined
      : raw.miniObjective ?? generateMiniObjective(hydratedEventsSave),
  };

  if (!isFreeAgent && !hasValidEuroState && migratedWeek > 1) {
    hydratedSave = syncEuropeanCompetitionsToWeek(hydratedSave, migratedWeek, true);
  }

  hydratedSave = hydrateClubRecordsAndStats(hydratedSave);
  if (!isFreeAgent) {
    const trustCap = getManagerTrustCap(
      hydratedSave.contract.role,
      getClubAppearancesCount(hydratedSave)
    );
    const curTrust =
      hydratedSave.contract.managerTrust ?? hydratedSave.contract.managerRelation ?? 20;
    const clampedTrust = Math.min(trustCap, curTrust);
    hydratedSave = {
      ...hydratedSave,
      contract: {
        ...hydratedSave.contract,
        managerTrust: clampedTrust,
        managerTrustHalfProgress:
          clampedTrust >= trustCap ? 0 : hydratedSave.contract.managerTrustHalfProgress ?? 0,
      },
    };
  }
  hydratedSave = {
    ...hydratedSave,
    transferWindowOpen: getTransferWindowStatus(hydratedSave).isWindowOpen,
  };

  return evaluateCaptaincyAppointment(
    evaluatePlayerTraits(evaluateCareerMilestones(hydratedSave, { silent: true }), {
      silent: true,
    })
  );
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
  options?: {
    injuryShieldActive?: boolean;
    trainingBoostActive?: boolean;
    staffFatigueReduction?: number;
    staffInjuryReductionPct?: number;
    playerAge?: number;
    chronicInjuryReductionPct?: number;
  }
): { fatigueDelta: number; injuryRisk: number } {
  if (focus === 'recovery') {
    const staffExtraDrop = (options?.staffFatigueReduction ?? 0) > 0 ? 4 : 0;
    const fatigueDrop =
      (intensity === 'light' ? 24 : intensity === 'normal' ? 32 : 40) + staffExtraDrop;
    return {
      fatigueDelta: -fatigueDrop,
      injuryRisk: 0,
    };
  }
  const baseGain = intensity === 'light' ? 8 : intensity === 'normal' ? 15 : 25;
  const staffCut = options?.staffFatigueReduction ?? 0;
  const age = options?.playerAge ?? 22;
  const veteranTrainExtraFatigue = age >= 34 ? 3 : age >= 30 ? 2 : 0;
  const fatigueGain = Math.max(
    3,
    baseGain + veteranTrainExtraFatigue - (options?.trainingBoostActive ? 4 : 0) - staffCut
  );
  const projectedFatigue = fatigue + fatigueGain;
  const chronicAgeRisk =
    age >= 35 ? (intensity === 'intense' ? 8 : 4) : age >= 30 ? (intensity === 'intense' ? 5 : 2) : 0;
  const rawRisk =
    (intensity === 'intense'
      ? projectedFatigue > 78
        ? 42
        : projectedFatigue > 60
        ? 18
        : 6
      : projectedFatigue > 88
      ? 22
      : 2) + chronicAgeRisk;

  const shieldFactor = options?.injuryShieldActive ? 0.25 : 1;
  const staffFactor = 1 - Math.min(0.65, (options?.staffInjuryReductionPct ?? 0) / 100);
  const longevityFactor = 1 - Math.min(0.75, (options?.chronicInjuryReductionPct ?? 0) / 100);
  const injuryRisk = Math.max(
    0,
    Math.round(rawRisk * shieldFactor * staffFactor * longevityFactor)
  );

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
  const staffSummary = getPersonalStaffSummary(player);
  const longevitySummary = getLongevitySummary(player);
  const buffOpts = {
    injuryShieldActive: player.injuryShieldActive,
    trainingBoostActive: player.trainingBoostActive,
    staffFatigueReduction: staffSummary.trainingFatigueReduction,
    staffInjuryReductionPct: staffSummary.trainingInjuryReductionPct,
    playerAge: player.age,
    chronicInjuryReductionPct: longevitySummary.chronicInjuryReductionPct,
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
  const staffSummary = getPersonalStaffSummary(player);
  if (focus === 'recovery') {
    const staffExtraDrop = staffSummary.trainingFatigueReduction > 0 ? 4 : 0;
    const fatigueDrop =
      (intensity === 'light' ? 24 : intensity === 'normal' ? 32 : 40) + staffExtraDrop;
    const nextFatigue = clamp(player.fatigue - fatigueDrop, 0, 100);
    const nextMorale = clamp(player.morale + 2, 0, 100);
    const nextSharpness = clamp((player.matchSharpness ?? 65) + 2, 0, 100);
    return {
      updatedPlayer: {
        ...player,
        fatigue: nextFatigue,
        morale: nextMorale,
        matchSharpness: nextSharpness,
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
  const longevitySummary = getLongevitySummary(player);
  const projection = getTrainingProjection(player.fatigue, focus, intensity, {
    injuryShieldActive: hasShield,
    trainingBoostActive: hasBoost,
    staffFatigueReduction: staffSummary.trainingFatigueReduction,
    staffInjuryReductionPct: staffSummary.trainingInjuryReductionPct,
    playerAge: player.age,
    chronicInjuryReductionPct: longevitySummary.chronicInjuryReductionPct,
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

  const ageCurve = getAgeCurveProfile(player.age);
  const atPotentialCap = player.stats[focus] >= player.potential;
  const isVeteranPhysicalDeclineStat =
    player.age >= 32 && (focus === 'pace' || focus === 'physical');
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
  const focusAlignedBonusChance = staffSummary.activeStaff.reduce((acc, s) => {
    if (s.role === 'fitness' && (focus === 'physical' || focus === 'pace')) return acc + 0.2;
    if (s.role === 'performance' && (focus === 'passing' || focus === 'shooting')) return acc + 0.2;
    return acc;
  }, 0);
  const combinedTrainingBonusChance = Math.min(
    0.72,
    staffSummary.trainingBonusStatChance +
      staffSummary.gearTrainingBonusChance +
      focusAlignedBonusChance
  );
  const staffBonusTriggered =
    combinedTrainingBonusChance > 0 && Math.random() < combinedTrainingBonusChance;
  const ageBonusTriggered =
    !atPotentialCap &&
    intensity !== 'light' &&
    ageCurve.trainingBonusChance > 0 &&
    Math.random() < ageCurve.trainingBonusChance;
  const veteranPassingBonus =
    player.age >= 30 && focus === 'passing' && intensity !== 'light' && Math.random() < 0.28;
  const computedBaseGain = isVeteranPhysicalDeclineStat
    ? intensity === 'light'
      ? Math.random() < 0.5
        ? 1
        : 0
      : 1
    : baseGain;
  const rawGain =
    computedBaseGain +
    boostBonus +
    (staffBonusTriggered ? 1 : 0) +
    (ageBonusTriggered ? 1 : 0) +
    (veteranPassingBonus ? 1 : 0);
  const expRes = applyStatExpGain({
    stats: player.stats,
    statExp: player.statExp,
    statKey: focus,
    rawPoints: rawGain,
    potential: player.potential,
    age: player.age,
    scaleFactor: isVeteranPhysicalDeclineStat
      ? STAT_EXP_REDUCTION_SCALE * 0.65
      : STAT_EXP_REDUCTION_SCALE,
  });
  const actualGain = expRes.pointsGained;
  const nextStats = expRes.nextStats;
  const nextOvr = calculateOvr(nextStats, player.primaryPos);

  const noteParts: string[] = [];
  if (ageBonusTriggered) noteParts.push('ดาวรุ่งพัฒนาไว');
  if (veteranPassingBonus) noteParts.push('เก๋าเกม Passing');
  if (hasBoost) noteParts.push('โภชนาการ');
  if (hasShield) noteParts.push('Prehab ลดเจ็บ');
  if (staffSummary.activeStaff.length > 0 || staffSummary.gearTrainingBonusChance > 0) {
    noteParts.push(staffBonusTriggered ? 'ทีมงาน/แทร็กเกอร์ช่วยเสริม' : 'ทีมงานส่วนตัวลดล้า');
  }
  const buffNote = noteParts.length > 0 ? ` (${noteParts.join(' · ')})` : '';

  const sharpnessGain = intensity === 'intense' ? 9 : intensity === 'normal' ? 7 : 5;
  const nextSharpness = clamp((player.matchSharpness ?? 65) + sharpnessGain, 0, 100);

  const trainingMoraleGain = Math.min(2, 1 + (staffSummary.activeStaff.length > 0 ? 1 : 0));
  return {
    updatedPlayer: {
      ...player,
      stats: nextStats,
      statExp: expRes.nextStatExp,
      ovr: nextOvr,
      peakOvr: Math.max(player.peakOvr ?? player.ovr, nextOvr),
      fatigue: clamp(projectedFatigue, 0, 100),
      morale: clamp(player.morale + trainingMoraleGain, 0, 100),
      matchSharpness: nextSharpness,
      trainedThisWeek: true,
      trainingBoostActive: false,
      injuryShieldActive: false,
    },
    outcome: {
      focus,
      intensity,
      statDelta: actualGain > 0 ? { [focus]: actualGain } : {},
      expDelta: expRes.expGained > 0 ? { [focus]: expRes.expGained } : undefined,
      expProgressAfter: { [focus]: expRes.expAfter },
      fatigueDelta: fatigueGain,
      moraleDelta: trainingMoraleGain,
      injured: false,
      injuryWeeks: 0,
      message:
        actualGain > 0
          ? `ฝึกซ้อมสำเร็จ! ค่าพลัง ${focus.toUpperCase()} เพิ่มขึ้น +${actualGain} (EXP +${expRes.expGained} · สะสม ${expRes.expAfter}/100)${buffNote}`
          : expRes.expGained > 0
          ? `ฝึกซ้อมสำเร็จ! สะสม EXP ${focus.toUpperCase()} +${expRes.expGained} (ความคืบหน้า ${expRes.expAfter}/100)${buffNote}`
          : `ฝึกซ้อมประคองความฟิตเรียบร้อย (วัย ${player.age} ปีเน้นรักษาสภาพร่างกาย${buffNote})`,
    },
  };
}

function formatObjectiveRewardLabel(reward: MiniObjectiveReward): string {
  const parts: string[] = [];
  if (reward.money) parts.push(`+€${reward.money.toLocaleString()}`);
  if (reward.morale) parts.push(`+${reward.morale} ขวัญ`);
  if (reward.reputation) parts.push(`+${reward.reputation} ชื่อเสียง`);
  if (reward.managerTrust) parts.push(`+${reward.managerTrust} ไว้ใจโค้ช`);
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
        morale: 2,
        reputation: 2,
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
        morale: 2,
        reputation: 1,
        managerTrust: 1,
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
        reputation: 2,
        managerTrust: 2,
        managerRelation: 1,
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
        morale: 2,
        managerRelation: 2,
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
        morale: 2,
        reputation: 2,
        managerTrust: 1,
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
        morale: 2,
        reputation: 1,
        managerTrust: 2,
        managerRelation: 1,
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
    const repRes = applyReputationChange(save, reward.reputation ?? 0);
    const nextManagerRel = clamp(
      (save.contract.managerRelation ?? 25) + (reward.managerRelation ?? 0),
      0,
      100
    );
    const trustRes = applyManagerTrustChange(save, reward.managerTrust ?? 0);
    const nextManagerTrust = trustRes.trustAfter;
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
        reputation: repRes.repAfter,
      },
      contract: {
        ...save.contract,
        managerTrust: nextManagerTrust,
        managerTrustHalfProgress: trustRes.nextHalfProgress,
        managerRelation: nextManagerRel,
        tacticalFreedomUnlocked:
          Boolean(save.contract.tacticalFreedomUnlocked) || nextManagerTrust >= 100,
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

  const nextPreStats = save.isFreeAgent
    ? {
        matchesPlayed: save.preSeasonStats?.matchesPlayed ?? 0,
        goals: save.preSeasonStats?.goals ?? 0,
        assists: save.preSeasonStats?.assists ?? 0,
        ratings: save.preSeasonStats?.ratings ?? [],
        trainingsDone: (save.preSeasonStats?.trainingsDone ?? 0) + 1,
        agentMeetings: save.preSeasonStats?.agentMeetings ?? 0,
        scoutScore: clamp(
          (save.preSeasonStats?.scoutScore ?? 45) + (outcome.injured ? 0 : 4),
          10,
          99
        ),
      }
    : save.preSeasonStats;

  const rawTrainingTrust =
    !save.isFreeAgent &&
    !outcome.injured &&
    focus !== 'recovery' &&
    (intensity === 'intense' || (intensity === 'normal' && Math.random() < 0.45))
      ? 1
      : 0;
  const trustEval = !save.isFreeAgent
    ? applyManagerTrustChange(save, rawTrainingTrust)
    : null;
  const appliedTrainingTrust = trustEval ? trustEval.appliedDelta : 0;
  const finalOutcome: TrainingOutcome =
    appliedTrainingTrust > 0
      ? { ...outcome, managerTrustDelta: appliedTrainingTrust }
      : outcome;

  const withTrainingSave: CareerSave = {
    ...save,
    player: updatedPlayer,
    contract: trustEval
      ? {
          ...save.contract,
          managerTrust: trustEval.trustAfter,
          managerTrustHalfProgress: trustEval.nextHalfProgress,
          tacticalFreedomUnlocked:
            Boolean(save.contract.tacticalFreedomUnlocked) || trustEval.trustAfter >= 100,
        }
      : save.contract,
    preSeasonStats: nextPreStats,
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

  if (save.isFreeAgent) {
    return {
      nextSave: evaluatePlayerTraits(withTrainingSave),
      outcome: finalOutcome,
      ovrBefore,
    };
  }

  let nextSave = evaluateObjectiveProgress(withTrainingSave, {
    kind: 'TRAINING',
    injured: outcome.injured,
  });

  nextSave = evaluateCareerMilestones(nextSave);
  nextSave = evaluatePlayerTraits(nextSave);
  if (updatedPlayer.ovr > ovrBefore) {
    nextSave = evaluateTransferMarketActivity(nextSave, { ovrIncreased: true });
  }

  return { nextSave, outcome: finalOutcome, ovrBefore };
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
    const leagueTotalMatches = getLeagueTotalMatches(league.id);
    const maxPlayedInLeague = Math.max(0, ...rows.map((r) => r.played));

    if (maxPlayedInLeague >= leagueTotalMatches || week > leagueTotalMatches || maxPlayedInLeague >= week) {
      next[league.id] = sortStandingsRows(rows);
      continue;
    }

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
      nextMatchPressure: false,
      nextMatchBenchRisk: false,
    };

    const injuryRosters = buildFormationTeamRosters({
      save,
      club,
      opponent,
      teamFormation: save.teamFormation ?? '4-3-3',
      oppFormation: getOpponentClubTactics(opponent).formation,
      startsOnBench: true,
    });
    const injuryMatchBase: MatchResult = {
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
      events: buildSimulatedNonPlayingMatchEvents({
        club,
        opponent,
        teamScore: teamBase,
        opponentScore: oppBase,
        userRoster: injuryRosters.userRoster,
        oppRoster: injuryRosters.oppRoster,
        kickoffEvent: {
          minute: 1,
          type: 'KICKOFF',
          eventKind: 'kickoff',
          teamId: club.id,
          teamName: club.name,
          teamShortCode: club.shortCode,
          teamSide: 'user',
          isUserPlayer: false,
          text: `พักรักษาอาการบาดเจ็บ (เหลือ ${nextInjury} สัปดาห์) ชมเกมข้างสนาม: ${club.name} พบ ${opponent.name}`,
          isPlayerHighlight: false,
        },
        fulltimeText: `จบเกม ${isHome ? club.name : opponent.name} ${isHome ? teamBase : oppBase} - ${
          isHome ? oppBase : teamBase
        } ${isHome ? opponent.name : club.name}`,
      }),
      statGrowth: {},
      ovrBefore: player.ovr,
      ovrAfter: player.ovr,
      fatigueAfter: nextPlayer.fatigue,
      moraleAfter: nextPlayer.morale,
      competitionLabel: league.name,
    };

    const injuryMatch: MatchResult = {
      ...injuryMatchBase,
      socialFeed: generatePostMatchSocialFeed(save, injuryMatchBase, {
        competitionLabel: league.name,
      }),
      pressQuestion: null,
    };

    const pendingInterview = generatePostMatchInterview(save, injuryMatch);

    const advancedInjurySave = advanceCalendar({
      ...save,
      player: nextPlayer,
      standingsByLeague: nextStandings,
      lastMatch: injuryMatch,
      bankBalance: save.bankBalance + computeNetWeeklyWage(contract.wageWeekly, save.personalAgent).netWage,
      pendingInterview,
      careerRival: advanceCareerRivalMatchWeek(save),
    });
    const syncedInjurySave: CareerSave =
      advancedInjurySave.season === save.season && advancedInjurySave.lastMatch
        ? {
            ...advancedInjurySave,
            lastMatch: {
              ...advancedInjurySave.lastMatch,
              fatigueAfter: advancedInjurySave.player.fatigue,
            },
          }
        : advancedInjurySave;

    return syncLastMatchIntoHistory(
      evaluateObjectiveProgress(
        syncedInjurySave,
        { kind: 'MATCH', match: syncedInjurySave.lastMatch ?? injuryMatch }
      )
    );
  }

  // Factor in manager trust & transfer tension for starting opportunity
  const currentManagerTrust = contract.managerTrust ?? contract.managerRelation ?? 20;
  const startingChance = calculateStartingChance(
    player.ovr,
    club.prestige,
    contract.role,
    currentManagerTrust,
    player.lateCareerAdaptation?.startingChanceBonus ?? 0,
    player.matchSharpness
  );
  const benchedDueToPress =
    Boolean(player.nextMatchBenchRisk) && Math.random() < 0.65;
  const benchedByFallout =
    benchedDueToPress ||
    ((contract.managerRelation ?? 25) < 18 && Math.random() < 0.45);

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
      nextMatchPressure: false,
      nextMatchBenchRisk: false,
    };
    const benchedRosters = buildFormationTeamRosters({
      save,
      club,
      opponent,
      teamFormation: save.teamFormation ?? '4-3-3',
      oppFormation: getOpponentClubTactics(opponent).formation,
      startsOnBench: true,
    });
    const benchedBase: MatchResult = {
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
      events: buildSimulatedNonPlayingMatchEvents({
        club,
        opponent,
        teamScore: teamBase,
        opponentScore: oppBase,
        userRoster: benchedRosters.userRoster,
        oppRoster: benchedRosters.oppRoster,
        kickoffEvent: {
          minute: 1,
          type: 'KICKOFF',
          eventKind: 'coach_note',
          teamId: club.id,
          teamName: club.name,
          teamShortCode: club.shortCode,
          teamSide: 'user',
          playerId: player.name,
          playerName: player.name,
          jerseyNumber: player.avatar.squadNumber,
          isUserPlayer: true,
          text: benchedDueToPress
            ? `ผลจากบทสัมภาษณ์วิจารณ์แท็กติก/ผู้ตัดสินในนัดก่อน ผู้จัดการทีมสั่งดรอปคุณเป็นตัวสำรองในเกมนี้`
            : `ความสัมพันธ์กับผู้จัดการทีมตึงเครียด (${contract.managerRelation}/100) คุณถูกดรอปเป็นตัวสำรองไม่ได้ลงสนาม`,
          isPlayerHighlight: true,
        },
        fulltimeText: `จบเกม ${club.name} ${teamBase} - ${oppBase} ${opponent.name} (โอกาสลงตัวจริงปัจจุบัน ${startingChance}%)`,
      }),
      statGrowth: {},
      ovrBefore: player.ovr,
      ovrAfter: player.ovr,
      fatigueAfter: nextPlayer.fatigue,
      moraleAfter: nextPlayer.morale,
      competitionLabel: league.name,
    };

    const benchedMatch: MatchResult = {
      ...benchedBase,
      socialFeed: generatePostMatchSocialFeed(save, benchedBase, {
        competitionLabel: league.name,
      }),
      pressQuestion: null,
    };

    const pendingInterview = generatePostMatchInterview(save, benchedMatch);

    const advancedBenchedSave = advanceCalendar({
      ...save,
      player: nextPlayer,
      contract: {
        ...contract,
        managerRelation: clamp((contract.managerRelation ?? 25) + 1, 0, 100),
      },
      standingsByLeague: nextStandings,
      lastMatch: benchedMatch,
      bankBalance: save.bankBalance + computeNetWeeklyWage(contract.wageWeekly, save.personalAgent).netWage,
      pendingInterview,
      careerRival: advanceCareerRivalMatchWeek(save),
    });
    const syncedBenchedSave: CareerSave =
      advancedBenchedSave.season === save.season && advancedBenchedSave.lastMatch
        ? {
            ...advancedBenchedSave,
            lastMatch: {
              ...advancedBenchedSave.lastMatch,
              fatigueAfter: advancedBenchedSave.player.fatigue,
            },
          }
        : advancedBenchedSave;

    return syncLastMatchIntoHistory(
      evaluateObjectiveProgress(
        syncedBenchedSave,
        { kind: 'MATCH', match: syncedBenchedSave.lastMatch ?? benchedMatch }
      )
    );
  }

  const normRole = normalizeSquadRole(contract.role);
  const simStartsOnBench =
    (normRole === 'Reserve' && Math.random() < 0.78) ||
    (normRole === 'Rotation' && startingChance < 56 && Math.random() < 0.36);
  const simSubOnMinute = simStartsOnBench ? 60 + Math.floor(Math.random() * 16) : undefined;
  const effectiveProfile = getEffectivePlayerStats(player);
  const fatiguePenalty = player.fatigue > 75 ? -0.14 : player.fatigue > 55 ? -0.05 : 0.04;
  const moraleBonus = (player.morale - 65) * 0.003;
  const roleMinutesFactor =
    (normRole === 'Key Player'
      ? 1
      : normRole === 'Starter'
      ? 0.92
      : normRole === 'Rotation'
      ? 0.76
      : 0.56) *
    (simStartsOnBench ? 0.75 : startingChance >= 70 ? 1 : startingChance >= 45 ? 0.85 : 0.72);
  const ovrEdge = (effectiveProfile.effectiveOvr - league.difficulty * 0.85) * 0.014;
  const composureProfile = getVeteranComposureProfile(player);
  const veteranComposureBonus = composureProfile.ratingPerfBonus;
  const perfScore = clamp(
    66 +
      (effectiveProfile.effectiveOvr - opponent.prestige) * 0.55 +
      (fatiguePenalty + moraleBonus + ovrEdge) * 35 +
      veteranComposureBonus +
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
    if (perfScore >= 86 && Math.random() < 0.45 * roleMinutesFactor) playerGoals += 1;
    if (perfScore >= 94 && Math.random() < 0.25 * roleMinutesFactor) playerGoals += 1;
    if (perfScore >= 68 && Math.random() < 0.36 * roleMinutesFactor) playerAssists += 1;
  } else if (isMid) {
    if (perfScore >= 78 && Math.random() < 0.32 * roleMinutesFactor) playerGoals += 1;
    if (perfScore >= 70 && Math.random() < 0.48 * roleMinutesFactor) playerAssists += 1;
    if (perfScore >= 88 && Math.random() < 0.3 * roleMinutesFactor) playerAssists += 1;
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

  const simTeamFormation: FormationType = save.teamFormation ?? '4-3-3';
  const simOppFormation: FormationType = getOpponentClubTactics(opponent).formation;
  const simRosters = buildFormationTeamRosters({
    save,
    club,
    opponent,
    teamFormation: simTeamFormation,
    oppFormation: simOppFormation,
    startsOnBench: simStartsOnBench,
  });

  const events: MatchEvent[] = [
    {
      minute: 1,
      type: 'KICKOFF',
      eventKind: 'kickoff',
      teamId: club.id,
      teamName: club.name,
      teamShortCode: club.shortCode,
      teamSide: 'user',
      isUserPlayer: !simStartsOnBench,
      text: simStartsOnBench
        ? `เริ่มเกม! ${isHome ? club.name : opponent.name} พบ ${isHome ? opponent.name : club.name} (${player.name} ออกสตาร์ตที่ม้านั่งสำรอง)`
        : `เริ่มเกม! ${isHome ? club.name : opponent.name} เปิดบ้านรับการมาเยือนของ ${
            isHome ? opponent.name : club.name
          }`,
      isPlayerHighlight: false,
    },
  ];
  if (simStartsOnBench && simSubOnMinute) {
    const userOnPitchStarter =
      simRosters.userRoster.starters.find((s) => !s.isUserPlayer && s.role !== 'gk') ??
      simRosters.userRoster.starters[simRosters.userRoster.starters.length - 1];
    events.push(
      buildDetailedSubstitutionEvent({
        minute: simSubOnMinute,
        team: club,
        teamSide: 'user',
        playerIn: {
          id: player.name,
          name: player.name,
          jerseyNumber: player.avatar.squadNumber,
          isUserPlayer: true,
        },
        playerOut: {
          id: userOnPitchStarter.id,
          name: userOnPitchStarter.name,
          jerseyNumber: userOnPitchStarter.jerseyNumber,
          isUserPlayer: false,
        },
        reason: 'ส่งตัวสำรองลงสนาม',
        isPlayerHighlight: true,
      })
    );
  }

  const usedMinutes = new Set<number>([1, 90, ...(simSubOnMinute ? [simSubOnMinute] : [])]);
  const pickMin = (minA: number, minB: number) => {
    let m = minA + Math.floor(Math.random() * (minB - minA));
    while (usedMinutes.has(m)) m = ((m + 3) % 88) + 2;
    usedMinutes.add(m);
    return m;
  };
  const activeStartMin = simStartsOnBench && simSubOnMinute ? Math.min(84, simSubOnMinute + 2) : 10;

  for (let g = 0; g < playerGoals; g++) {
    const { assist } = pickMatchActorPair(simRosters.userRoster, {
      excludeUser: true,
      allowAssist: Math.random() < 0.72,
    });
    events.push(
      buildDetailedGoalEvent({
        minute: pickMin(activeStartMin, 89),
        team: club,
        teamSide: 'user',
        scorer: {
          id: player.name,
          name: player.name,
          jerseyNumber: player.avatar.squadNumber,
          isUserPlayer: true,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'GOAL',
        isPlayerHighlight: true,
      })
    );
  }

  for (let a = 0; a < playerAssists; a++) {
    const { scorer } = pickMatchActorPair(simRosters.userRoster, {
      excludeUser: true,
      allowAssist: false,
    });
    events.push(
      buildDetailedGoalEvent({
        minute: pickMin(activeStartMin, 88),
        team: club,
        teamSide: 'user',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: {
          id: player.name,
          name: player.name,
          jerseyNumber: player.avatar.squadNumber,
          isUserPlayer: true,
        },
        eventType: 'ASSIST',
        isPlayerHighlight: true,
      })
    );
  }

  const remainingTeamGoals = Math.max(0, teamScore - playerGoals - playerAssists);
  for (let tg = 0; tg < remainingTeamGoals; tg++) {
    const { scorer, assist } = pickMatchActorPair(simRosters.userRoster, {
      excludeUser: true,
      allowAssist: Math.random() < 0.65,
    });
    events.push(
      buildDetailedGoalEvent({
        minute: pickMin(8, 86),
        team: club,
        teamSide: 'user',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'GOAL',
        isPlayerHighlight: false,
      })
    );
  }

  if (isGk) {
    events.push({
      minute: pickMin(Math.max(activeStartMin, 18), 86),
      type: 'SAVE',
      eventKind: 'save',
      teamId: club.id,
      teamName: club.name,
      teamShortCode: club.shortCode,
      teamSide: 'user',
      playerId: player.name,
      playerName: player.name,
      jerseyNumber: player.avatar.squadNumber,
      isUserPlayer: true,
      text: `ซูเปอร์เซฟ! ${player.name} พุ่งปัดลูกยิงจ่อๆ ช่วยเซฟให้ ${club.name} รอดพ้นการเสียประตู`,
      isPlayerHighlight: true,
    });
  } else if (['CB', 'LB', 'RB', 'CDM'].includes(player.primaryPos)) {
    events.push({
      minute: pickMin(Math.max(activeStartMin, 22), 87),
      type: 'TACKLE',
      eventKind: 'tackle',
      teamId: club.id,
      teamName: club.name,
      teamShortCode: club.shortCode,
      teamSide: 'user',
      playerId: player.name,
      playerName: player.name,
      jerseyNumber: player.avatar.squadNumber,
      isUserPlayer: true,
      text: `จังหวะสำคัญ! ${player.name} อ่านเกมขาด เข้าสกัดบอลแม่นยำหยุดเกมรุกคู่แข่ง`,
      isPlayerHighlight: true,
    });
  } else {
    events.push({
      minute: pickMin(Math.max(activeStartMin, 20), 87),
      type: 'KEY_PASS',
      eventKind: 'key_pass',
      teamId: club.id,
      teamName: club.name,
      teamShortCode: club.shortCode,
      teamSide: 'user',
      playerId: player.name,
      playerName: player.name,
      jerseyNumber: player.avatar.squadNumber,
      isUserPlayer: true,
      text: `${player.name} สร้างโอกาสทอง จ่ายคิลเลอร์พาสทะลุแนวรับ ${opponent.name}`,
      isPlayerHighlight: true,
    });
  }

  if (rating < 6.4 && Math.random() < 0.35) {
    events.push(
      buildDetailedCardEvent({
        minute: pickMin(Math.max(activeStartMin, 35), 86),
        team: club,
        teamSide: 'user',
        player: {
          id: player.name,
          name: player.name,
          jerseyNumber: player.avatar.squadNumber,
          isUserPlayer: true,
        },
        cardType: 'yellow',
        reasonText: 'เข้าปะทะหนัก',
        isPlayerHighlight: true,
      })
    );
  }

  // Opponent goals with explicit player attribution
  for (let og = 0; og < opponentScore; og++) {
    const { scorer, assist } = pickMatchActorPair(simRosters.oppRoster, {
      excludeUser: true,
      allowAssist: Math.random() < 0.65,
    });
    events.push(
      buildDetailedGoalEvent({
        minute: pickMin(10, 87),
        team: opponent,
        teamSide: 'opp',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'CHANCE',
        isPlayerHighlight: false,
      })
    );
  }

  // Realistic simulated non-user yellow card & substitution events
  if (Math.random() < 0.55) {
    const oppCarded =
      simRosters.oppRoster.starters.find((p) => p.role === 'def' || p.role === 'mid') ??
      simRosters.oppRoster.starters[1];
    if (oppCarded) {
      events.push(
        buildDetailedCardEvent({
          minute: pickMin(25, 82),
          team: opponent,
          teamSide: 'opp',
          player: {
            id: oppCarded.id,
            name: oppCarded.name,
            jerseyNumber: oppCarded.jerseyNumber,
            isUserPlayer: false,
          },
          cardType: 'yellow',
          reasonText: 'ตัดฟาวล์กลางสนาม',
          isPlayerHighlight: false,
        })
      );
    }
  }

  const aiUserOut = simRosters.userRoster.starters.find((p) => !p.isUserPlayer && p.role !== 'gk');
  const aiUserIn = simRosters.userRoster.bench.find((p) => !p.isUserPlayer);
  if (aiUserOut && aiUserIn) {
    events.push(
      buildDetailedSubstitutionEvent({
        minute: pickMin(60, 82),
        team: club,
        teamSide: 'user',
        playerIn: {
          id: aiUserIn.id,
          name: aiUserIn.name,
          jerseyNumber: aiUserIn.jerseyNumber,
          isUserPlayer: false,
        },
        playerOut: {
          id: aiUserOut.id,
          name: aiUserOut.name,
          jerseyNumber: aiUserOut.jerseyNumber,
          isUserPlayer: false,
        },
        reason: 'ปรับแท็กติกครึ่งหลัง',
        isPlayerHighlight: false,
      })
    );
  }

  const aiOppOut = simRosters.oppRoster.starters.find((p) => p.role !== 'gk');
  const aiOppIn = simRosters.oppRoster.bench[0];
  if (aiOppOut && aiOppIn) {
    events.push(
      buildDetailedSubstitutionEvent({
        minute: pickMin(58, 84),
        team: opponent,
        teamSide: 'opp',
        playerIn: {
          id: aiOppIn.id,
          name: aiOppIn.name,
          jerseyNumber: aiOppIn.jerseyNumber,
          isUserPlayer: false,
        },
        playerOut: {
          id: aiOppOut.id,
          name: aiOppOut.name,
          jerseyNumber: aiOppOut.jerseyNumber,
          isUserPlayer: false,
        },
        reason: 'เติมความสดในแดนกลาง',
        isPlayerHighlight: false,
      })
    );
  }

  events.push({
    minute: 90,
    type: 'FULLTIME',
    eventKind: 'fulltime',
    teamId: club.id,
    teamName: club.name,
    teamShortCode: club.shortCode,
    teamSide: 'user',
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
    managerInstruction: getPreMatchManagerInstruction(save, opponent),
    startsOnBench: simStartsOnBench,
    subOnMinute: simSubOnMinute,
  });
}

function getPlayedMinutesFatigueScale(
  startsOnBench?: boolean,
  subOnMinute?: number,
  subbedOffMinute?: number | null
): number {
  if (!startsOnBench && subbedOffMinute == null) return 1;
  const startMin = startsOnBench ? clamp(subOnMinute ?? 65, 1, 88) : 0;
  const endMin = subbedOffMinute != null ? clamp(subbedOffMinute, startMin + 1, 90) : 90;
  const mins = clamp(endMin - startMin, 1, 90);
  return clamp(mins / 90, 0.25, 1);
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
    hasRedCard?: boolean;
    managerInstruction?: ManagerInstruction | null;
    halfTimeTactic?: HalfTimeTacticId;
    tacticalReport?: MatchTacticalReport;
    instructionRatingApplied?: boolean;
    startsOnBench?: boolean;
    subOnMinute?: number;
    subbedOffMinute?: number | null;
    matchInjuryWeeks?: number;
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
  const baseRating = Number(Math.max(5.0, Math.min(10.0, rawRating)).toFixed(1));
  const activeInstruction =
    params.tacticalReport?.finalInstruction ?? params.managerInstruction ?? null;
  const preEvalInstr = activeInstruction
    ? evaluateManagerInstructionProgress(activeInstruction, {
        rating: baseRating,
        playerGoals,
        playerAssists,
        goalsConceded: opponentScore,
        teamScore,
        opponentScore,
        hasRedCard: params.hasRedCard,
        tacticalReport: params.tacticalReport,
        events,
        isClubCaptain: Boolean(player.isClubCaptain),
        userPlayerId: player.name,
      })
    : null;
  const instrRatingBonus =
    !params.instructionRatingApplied && preEvalInstr?.completed
      ? activeInstruction?.ratingReward ?? 0.3
      : 0;
  const rating = Number(Math.max(5.0, Math.min(10.0, baseRating + instrRatingBonus)).toFixed(1));
  const motm = rating >= 8.4 || (playerGoals >= 2 && teamScore >= opponentScore);

  const statGrowth: Partial<PlayerStats> = {};
  let nextStats: PlayerStats = { ...player.stats };
  let nextStatExp: Partial<Record<keyof PlayerStats, number>> = { ...(player.statExp ?? {}) };
  const postMatchCurve = getAgeCurveProfile(player.age);
  if (rating >= 7.0 || player.age <= 22) {
    const focusKeys: (keyof PlayerStats)[] =
      player.age >= 30
        ? [
            'passing',
            'passing',
            isAtk ? 'shooting' : isMid ? 'dribbling' : 'defending',
          ]
        : isAtk
        ? ['shooting', 'dribbling', 'pace']
        : isMid
        ? ['passing', 'dribbling', 'physical']
        : ['defending', 'physical', 'passing'];
    const picked = focusKeys[Math.floor(Math.random() * focusKeys.length)];
    const qualifies =
      rating >= 7.6 || Math.random() < postMatchCurve.postMatchGrowthChance;
    if (nextStats[picked] < player.potential && qualifies) {
      const expRes = applyStatExpGain({
        stats: nextStats,
        statExp: nextStatExp,
        statKey: picked,
        rawPoints: 1,
        potential: player.potential,
        age: player.age,
      });
      nextStats = expRes.nextStats;
      nextStatExp = expRes.nextStatExp;
      if (expRes.pointsGained > 0) {
        statGrowth[picked] = expRes.pointsGained;
      }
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
          calculateStartingChance(
            player.ovr,
            club.prestige,
            contract.role,
            contract.managerTrust ?? contract.managerRelation ?? 20,
            player.lateCareerAdaptation?.startingChanceBonus ?? 0,
            player.matchSharpness
          )
        )
  );
  const chemistry = getTeamChemistrySummary(player, currentSquad);

  const activeTactic: TacticalStyle = save.teamTactic ?? 'possession';
  const tacticFatigueDelta = TACTICS_META[activeTactic].fatigueDelta;
  const staffSummary = getPersonalStaffSummary(player);
  const longevitySummary = getLongevitySummary(player);
  const veteranFatiguePenalty = getVeteranFatiguePenalty(player);
  const adaptationFatigueCut = player.lateCareerAdaptation?.postMatchFatigueReduction ?? 0;
  const nextOvr = calculateOvr(nextStats, player.primaryPos);
  const moraleShift = teamScore > opponentScore ? 2 : teamScore === opponentScore ? 1 : -3;
  const playedMinutesScale = getPlayedMinutesFatigueScale(
    params.startsOnBench,
    params.subOnMinute,
    params.subbedOffMinute ?? params.tacticalReport?.subbedOffMinute
  );
  const rawMatchExertion = Math.max(
    1,
    Math.round(
      ((contract.role === 'Key Player' ? 12 : contract.role === 'Starter' ? 10 : 8) - 4) *
        playedMinutesScale
    )
  );
  const nextFatigue = clamp(
    player.fatigue +
      rawMatchExertion +
      veteranFatiguePenalty +
      tacticFatigueDelta -
      staffSummary.postMatchFatigueReduction -
      longevitySummary.postMatchFatigueReduction -
      adaptationFatigueCut,
    0,
    100
  );
  const nextMatchSharpness = clamp(
    (player.matchSharpness ?? 70) + (params.startsOnBench ? 6 : 8),
    0,
    100
  );

  const doubleBigMatchBonus = Boolean(spotlight) && rating >= 8.0;
  let spotlightMet = false;
  let spotlightBonusEarned = 0;
  let spotlightMoraleDelta = 0;
  let spotlightRepDelta = 0;
  if (spotlight) {
    spotlightMet =
      teamScore > opponentScore ||
      (teamScore === opponentScore && rating >= 7.2) ||
      motm ||
      doubleBigMatchBonus;
    if (spotlightMet) {
      const bonusMultiplier = doubleBigMatchBonus ? 2 : 1;
      spotlightBonusEarned = spotlight.moneyBonus;
      spotlightMoraleDelta = Math.min(4, spotlight.moraleBonus * bonusMultiplier);
      spotlightRepDelta = Math.min(2, spotlight.reputationBonus * bonusMultiplier);
    } else if (spotlight.kind === 'derby' && teamScore < opponentScore && rating < 6.5) {
      spotlightMoraleDelta = -3;
      spotlightRepDelta = -2;
    }
  }

  const nextMorale = clamp(
    player.morale + moraleShift + (motm ? 2 : 0) + chemistry.moraleMatchBonus + spotlightMoraleDelta,
    15,
    100
  );
  const repRes = applyReputationChange(save, spotlightRepDelta);
  const nextReputation = repRes.repAfter;

  const subSuperSubTrustBonus = params.startsOnBench && rating >= 7.0 ? 1 : 0;
  const rawTrustShift =
    (rating >= 7.8 ? 2 : rating >= 6.8 ? 1 : rating < 6.0 ? -2 : rating < 6.4 ? -1 : 0) +
    subSuperSubTrustBonus;
  const trustShift = clamp(rawTrustShift, -2, 2);
  const trustEval = applyManagerTrustChange(save, trustShift);
  const nextManagerTrust = trustEval.trustAfter;
  const relationShift = rating >= 7.3 && teamScore > opponentScore ? 1 : rating < 6.0 ? -1 : 0;
  const nextManagerRelation = clamp((contract.managerRelation ?? 25) + relationShift, 0, 100);
  const nextBoardRelation = clamp(
    (contract.boardRelation ?? 30) +
      (teamScore > opponentScore ? 1 : teamScore < opponentScore ? -1 : 0) +
      (spotlightMet && teamScore > opponentScore ? 1 : 0),
    0,
    100
  );

  const bonusEarned =
    (contract.appearanceBonus ?? 0) + playerGoals * (contract.goalBonus ?? 0) + spotlightBonusEarned;

  let postMatchInjuryWeeks = Math.max(player.injuryWeeks, params.matchInjuryWeeks ?? 0);
  let postMatchPendingInjury: PendingInjuryEvent | null = save.pendingInjuryEvent ?? null;
  const chronicRiskFactor = 1 - Math.min(0.75, longevitySummary.chronicInjuryReductionPct / 100);
  const agePostMatchInjuryBase = player.age >= 34 ? 0.19 : player.age >= 30 ? 0.16 : 0.14;
  if (
    postMatchInjuryWeeks === 0 &&
    nextFatigue >= 82 &&
    Math.random() < agePostMatchInjuryBase * chronicRiskFactor
  ) {
    postMatchInjuryWeeks = Math.random() < 0.35 ? 2 : 1;
  }

  const prevClubsPlayed = (player.careerClubsPlayed ?? [club.id]).filter((id) => id !== 'free_agent');
  const nextClubsPlayed = prevClubsPlayed.includes(club.id)
    ? prevClubsPlayed
    : [...prevClubsPlayed, club.id];

  const nextEquippedGear: EquippedGearBuff[] = [];
  const expiredGearLogs: CareerLogEntry[] = [];
  for (const gear of player.equippedGear || []) {
    const rem = gear.remainingMatches - 1;
    if (rem > 0) {
      nextEquippedGear.push({ ...gear, remainingMatches: rem });
    } else {
      expiredGearLogs.push({
        id: `gear_exp_${gear.id}_${Date.now()}`,
        season,
        week,
        type: 'TRAINING',
        text: `อุปกรณ์กีฬา "${gear.name}" ครบอายุการใช้งานหลังจบแมตช์นี้แล้ว`,
      });
    }
  }

  const hadNextMatchPressure = Boolean(player.nextMatchPressure);

  const updatedPlayer: PlayerProfile = {
    ...player,
    stats: nextStats,
    statExp: nextStatExp,
    ovr: nextOvr,
    peakOvr: Math.max(player.peakOvr ?? player.ovr, nextOvr),
    fatigue: nextFatigue,
    morale: nextMorale,
    reputation: nextReputation,
    matchSharpness: nextMatchSharpness,
    injuryWeeks: postMatchInjuryWeeks,
    careerApps: player.careerApps + 1,
    careerGoals: player.careerGoals + playerGoals,
    careerAssists: player.careerAssists + playerAssists,
    careerMotm: (player.careerMotm ?? 0) + (motm ? 1 : 0),
    careerWins: (player.careerWins ?? 0) + (teamScore > opponentScore ? 1 : 0),
    careerRatingSum: Number(((player.careerRatingSum ?? 0) + rating).toFixed(2)),
    careerRatedApps: (player.careerRatedApps ?? 0) + 1,
    careerBestRating: Math.max(player.careerBestRating ?? 0, rating),
    careerHatTricks: (player.careerHatTricks ?? 0) + (playerGoals >= 3 ? 1 : 0),
    careerBigMatchWins: (player.careerBigMatchWins ?? 0) + (spotlightMet ? 1 : 0),
    careerClubsPlayed: nextClubsPlayed,
    seasonApps: player.seasonApps + 1,
    seasonGoals: player.seasonGoals + playerGoals,
    seasonAssists: player.seasonAssists + playerAssists,
    seasonMotm: (player.seasonMotm ?? 0) + (motm ? 1 : 0),
    seasonRatings: [...player.seasonRatings, rating],
    recentMatchRatings: [...(player.recentMatchRatings ?? player.seasonRatings).slice(-9), rating],
    trainedThisWeek: false,
    equippedGear: nextEquippedGear,
    nextMatchPressure: false,
    nextMatchBenchRisk: false,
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

  const isDerby = spotlight?.kind === 'derby';
  const hasRedCard = didUserPlayerGetRedCard({
    userPlayerId: player.name,
    hasRedCard: params.hasRedCard,
    tacticalReport: params.tacticalReport,
    events,
  });

  const baseMatchResult: MatchResult = {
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
    spotlightDoubleBonus: spotlightMet && doubleBigMatchBonus ? true : undefined,
    competitionLabel: league.name,
    isDerby,
    hasRedCard,
    hadNextMatchPressure,
    startsOnBench: params.startsOnBench,
    subOnMinute: params.subOnMinute,
  };

  const nextLeagueRows = nextStandings[league.id] ?? [];
  const nextClubIdx = nextLeagueRows.findIndex((r) => r.clubId === club.id);
  const nextClubRank = nextClubIdx >= 0 ? nextClubIdx + 1 : undefined;
  const nextTotalTeams = nextLeagueRows.length > 0 ? nextLeagueRows.length : undefined;

  const socialFeed = generatePostMatchSocialFeed(save, baseMatchResult, {
    isDerby,
    competitionLabel: league.name,
    hasRedCard,
    clubRank: nextClubRank,
    totalTeams: nextTotalTeams,
  });
  const pressQuestion = generateBigMatchPressQuestion(save, baseMatchResult, {
    isDerby,
    isBigMatch: Boolean(spotlight),
    competitionLabel: league.name,
    hasRedCard,
    clubRank: nextClubRank,
    totalTeams: nextTotalTeams,
  });

  const matchResult: MatchResult = {
    ...baseMatchResult,
    socialFeed,
    pressQuestion,
    halfTimeTacticUsed: params.halfTimeTactic,
  };

  const logEntries: CareerLogEntry[] = [
    {
      id: `m_${season}_${week}_${Date.now()}`,
      season,
      week,
      type: 'MATCH',
      text: `${spotlight ? `[${spotlight.title}] ` : ''}${params.startsOnBench && params.subOnMinute ? `[สำรอง น.${params.subOnMinute}'] ` : ''}นัดที่ ${week}: ${club.name} ${teamScore}-${opponentScore} ${opponent.name} | ยิง ${playerGoals} จ่าย ${playerAssists} (เรตติ้ง ${rating})`,
    },
  ];
  if (hadNextMatchPressure) {
    logEntries.unshift({
      id: `press_res_${season}_${week}_${Date.now()}`,
      season,
      week,
      type: 'MATCH',
      text:
        rating >= 7.5
          ? `สยบแรงกดดันสื่อ! โชว์ฟอร์มเรตติ้ง ${rating.toFixed(1)} ตอบโต้คำท้าทายก่อนเกมได้อย่างยอดเยี่ยม`
          : rating < 6.4
          ? `แรงกดดันจากสื่อส่งผลต่อจังหวะเล่นในนัดนี้ (เรตติ้ง ${rating.toFixed(1)})`
          : `ผ่านเกมที่เต็มไปด้วยแรงกดดันจากสื่อมาได้ด้วยเรตติ้ง ${rating.toFixed(1)}`,
    });
  }
  if (spotlightMet && spotlight) {
    logEntries.unshift({
      id: `spot_${season}_${week}_${Date.now()}`,
      season,
      week,
      type: 'MATCH',
      text: doubleBigMatchBonus
        ? `ฟอร์มระดับซูเปอร์สตาร์ในเกมหยุดโลก! (${spotlight.title}) เรตติ้ง ${rating} (8.0+) รับชื่อเสียง +${spotlightRepDelta} (x2) & ขวัญ +${spotlightMoraleDelta} (x2), โบนัส +€${spotlightBonusEarned.toLocaleString()}`
        : `ทำภารกิจเกมใหญ่สำเร็จ (${spotlight.title}): โบนัส +€${spotlightBonusEarned.toLocaleString()}, ขวัญ +${spotlightMoraleDelta}, ชื่อเสียง +${spotlightRepDelta}`,
    });
  }

  const { starterTeammateIds } = solveStartingXI(
    updatedPlayer,
    currentSquad,
    save.teamFormation ?? '4-3-3',
    contract.role,
    nextManagerTrust,
    club.prestige
  );
  const updatedSquad = updateSquadFormAfterMatch(
    currentSquad,
    teamScore,
    opponentScore,
    starterTeammateIds,
    spotlightMet ? 1 : 0
  );

  const pendingInterview = pressQuestion ? null : generatePostMatchInterview(save, matchResult);
  const nextRival = advanceCareerRivalMatchWeek(save);

  const calendarAdvanced = advanceCalendar({
    ...save,
    player: updatedPlayer,
    contract: {
      ...contract,
      managerTrust: nextManagerTrust,
      managerTrustHalfProgress: trustEval.nextHalfProgress,
      managerRelation: nextManagerRelation,
      boardRelation: nextBoardRelation,
      tacticalFreedomUnlocked:
        Boolean(contract.tacticalFreedomUnlocked) || nextManagerTrust >= 100,
    },
    standingsByLeague: nextStandings,
    lastMatch: matchResult,
    careerLogs: [...expiredGearLogs, ...logEntries, ...save.careerLogs].slice(0, 60),
    bankBalance:
      save.bankBalance +
      computeNetWeeklyWage(contract.wageWeekly, save.personalAgent).netWage +
      bonusEarned,
    clubSquad: updatedSquad,
    pendingInterview,
    pendingInjuryEvent: postMatchPendingInjury,
    careerRival: nextRival,
  });
  const syncedCalendarSave: CareerSave =
    calendarAdvanced.season === save.season && calendarAdvanced.lastMatch
      ? {
          ...calendarAdvanced,
          lastMatch: {
            ...calendarAdvanced.lastMatch,
            fatigueAfter: calendarAdvanced.player.fatigue,
          },
        }
      : calendarAdvanced;

  let postMatchSave = evaluateObjectiveProgress(
    syncedCalendarSave,
    { kind: 'MATCH', match: syncedCalendarSave.lastMatch ?? matchResult }
  );

  const sponsorBase = postMatchSave.lastMatch?.sponsorReport;
  const sponsorEval = evaluateSponsorPostMatch(postMatchSave, {
    playerGoals,
    playerAssists,
    cleanSheet: opponentScore === 0,
    motm,
    rating,
    hasRedCard,
    weeklyRetainerPaid: sponsorBase?.weeklyRetainerPaid ?? 0,
    weeklyRepGain: sponsorBase?.weeklyRepGain ?? 0,
    titleBonusPaid: sponsorBase?.titleBonusPaid ?? 0,
  });
  postMatchSave = {
    ...sponsorEval.nextSave,
    lastMatch: sponsorEval.nextSave.lastMatch
      ? {
          ...sponsorEval.nextSave.lastMatch,
          sponsorReport: sponsorEval.report,
        }
      : null,
  };

  const instrEval = evaluateManagerInstructionResult(
    postMatchSave,
    activeInstruction,
    {
      rating,
      playerGoals,
      playerAssists,
      goalsConceded: opponentScore,
      teamScore,
      opponentScore,
      hasRedCard,
      tacticalReport: params.tacticalReport,
      events,
      ratingAlreadyAdjusted: params.instructionRatingApplied,
    }
  );
  postMatchSave = {
    ...instrEval.nextSave,
    lastMatch: instrEval.nextSave.lastMatch
      ? {
          ...instrEval.nextSave.lastMatch,
          managerInstructionResult: instrEval.result,
        }
      : null,
  };

  postMatchSave = recordClubMatchPerformance(postMatchSave, club.id, {
    apps: 1,
    goals: playerGoals,
    assists: playerAssists,
    motm: motm ? 1 : 0,
    bigMatchPoint: spotlightMet ? 1 : 0,
  });

  postMatchSave = evaluateSquadRoleProgression(postMatchSave, rating).nextSave;
  postMatchSave = evaluateCareerMilestones(postMatchSave);
  postMatchSave = evaluatePlayerTraits(postMatchSave);
  postMatchSave = evaluateTransferMarketActivity(postMatchSave, {
    ovrIncreased: nextOvr > player.ovr,
    strongForm: rating >= 7.6 || motm || playerGoals >= 2,
    matchRating: rating,
    motm,
    lateSeason: save.week >= Math.round(save.totalWeeksInSeason * 0.72),
  });

  return syncLastMatchIntoHistory(evaluateCaptaincyAppointment(postMatchSave));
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

function buildFormationTeamRosters(params: {
  save: CareerSave;
  club: Club;
  opponent: Club;
  teamFormation: FormationType;
  oppFormation: FormationType;
  startsOnBench?: boolean;
  userCountryCodeOverride?: string;
  oppCountryCodeOverride?: string;
}): { userRoster: MatchTeamRoster; oppRoster: MatchTeamRoster } {
  const {
    save,
    club,
    opponent,
    teamFormation,
    oppFormation,
    startsOnBench = false,
    userCountryCodeOverride,
    oppCountryCodeOverride,
  } = params;
  const effMatchPos = getEffectiveMatchPosition(save);
  const roleFit = resolvePlayerSlotInFormation(
    teamFormation,
    effMatchPos.primary,
    effMatchPos.secondary
  );
  const userSlots = FORMATION_SLOTS[teamFormation].map((s) => ({
    pos: s.pos,
    role: s.role,
  }));
  const oppSlots = FORMATION_SLOTS[oppFormation].map((s) => ({
    pos: s.pos,
    role: s.role,
  }));

  const userRoster = buildMatchTeamRoster({
    club,
    slots: userSlots,
    isUserTeam: true,
    userSlotIndex: roleFit.slotIndex,
    startsOnBench,
    player: save.player,
    clubSquad: save.clubSquad,
    countryCodeOverride: userCountryCodeOverride,
  });
  const userAvoidNames = [
    save.player.name,
    ...userRoster.starters.map((p) => p.name),
    ...(userRoster.bench ?? []).map((p) => p.name),
  ];
  const oppRoster = buildMatchTeamRoster({
    club: opponent,
    slots: oppSlots,
    isUserTeam: false,
    countryCodeOverride: oppCountryCodeOverride,
    avoidNames: userAvoidNames,
  });
  return { userRoster, oppRoster };
}

function pickMatchActorPair(
  roster: MatchTeamRoster | undefined,
  options?: { excludeUser?: boolean; allowAssist?: boolean; preferId?: string }
): {
  scorer: MatchRosterPlayer;
  assist?: MatchRosterPlayer;
} {
  const starters = roster?.starters ?? [];
  const outfield = starters.filter(
    (p) => p.role !== 'gk' && (!options?.excludeUser || !p.isUserPlayer)
  );
  const preferred = options?.preferId
    ? outfield.find((p) => p.id === options.preferId)
    : undefined;
  const attPool = outfield.filter((p) => p.role === 'att');
  const midPool = outfield.filter((p) => p.role === 'mid');
  const scorerPool = attPool.length > 0 ? attPool : midPool.length > 0 ? midPool : outfield;
  const scorer: MatchRosterPlayer =
    preferred ??
    scorerPool[Math.floor(Math.random() * Math.max(1, scorerPool.length))] ?? {
      id: 'squad_att_9',
      name: 'Forward #9',
      jerseyNumber: 9,
      position: 'ST',
      role: 'att',
      isUserPlayer: false,
    };

  let assist: MatchRosterPlayer | undefined;
  if (options?.allowAssist !== false) {
    const assistCandidates = outfield.filter((p) => p.id !== scorer.id);
    const midAssist = assistCandidates.filter((p) => p.role === 'mid' || p.role === 'att');
    const aPool = midAssist.length > 0 ? midAssist : assistCandidates;
    if (aPool.length > 0) {
      assist = aPool[Math.floor(Math.random() * aPool.length)];
    }
  }
  return { scorer, assist };
}

function buildDetailedGoalEvent(params: {
  minute: number;
  team: Club;
  teamSide: 'user' | 'opp';
  scorer: { id: string; name: string; jerseyNumber: number; isUserPlayer: boolean };
  assist?: { id: string; name: string; jerseyNumber: number; isUserPlayer: boolean };
  eventType?: MatchEvent['type'];
  isPlayerHighlight?: boolean;
  customText?: string;
}): MatchEvent {
  const {
    minute,
    team,
    teamSide,
    scorer,
    assist,
    eventType,
    isPlayerHighlight = Boolean(scorer.isUserPlayer || assist?.isUserPlayer),
    customText,
  } = params;
  const assistSuffix = assist
    ? ` (Assist: #${assist.jerseyNumber} ${assist.name})`
    : '';
  const defaultText = `${minute}' Goal (${team.shortCode}): #${scorer.jerseyNumber} ${scorer.name}${assistSuffix}`;
  return {
    minute,
    type: eventType ?? (teamSide === 'user' ? 'GOAL' : 'CHANCE'),
    eventKind: 'goal',
    teamId: team.id,
    teamName: team.name,
    teamShortCode: team.shortCode,
    teamSide,
    playerId: scorer.id,
    playerName: scorer.name,
    jerseyNumber: scorer.jerseyNumber,
    isUserPlayer: scorer.isUserPlayer,
    assistPlayerId: assist?.id,
    assistPlayerName: assist?.name,
    assistJerseyNumber: assist?.jerseyNumber,
    assistIsUserPlayer: assist?.isUserPlayer,
    text: customText ?? defaultText,
    isPlayerHighlight,
  };
}

function buildDetailedCardEvent(params: {
  minute: number;
  team: Club;
  teamSide: 'user' | 'opp';
  player: { id: string; name: string; jerseyNumber: number; isUserPlayer: boolean };
  cardType: 'yellow' | 'red';
  reasonText?: string;
  isSecondYellow?: boolean;
  isPlayerHighlight?: boolean;
}): MatchEvent {
  const {
    minute,
    team,
    teamSide,
    player,
    cardType,
    reasonText,
    isSecondYellow,
    isPlayerHighlight = Boolean(player.isUserPlayer || cardType === 'red'),
  } = params;
  const actionLabel =
    cardType === 'red'
      ? isSecondYellow
        ? 'ใบเหลืองที่ 2 เป็นใบแดงไล่ออก!'
        : 'ใบแดงไล่ออก!'
      : 'ใบเหลือง';
  const reasonPart = reasonText ? ` (${reasonText})` : '';
  return {
    minute,
    type: 'YELLOW',
    eventKind: cardType === 'red' ? 'red_card' : 'yellow_card',
    cardType,
    teamId: team.id,
    teamName: team.name,
    teamShortCode: team.shortCode,
    teamSide,
    playerId: player.id,
    playerName: player.name,
    jerseyNumber: player.jerseyNumber,
    isUserPlayer: player.isUserPlayer,
    text: `${actionLabel} [${team.shortCode}] #${player.jerseyNumber} ${player.name}${reasonPart}`,
    isPlayerHighlight,
  };
}

function buildDetailedSubstitutionEvent(params: {
  minute: number;
  team: Club;
  teamSide: 'user' | 'opp';
  playerIn: { id: string; name: string; jerseyNumber: number; isUserPlayer: boolean };
  playerOut: { id: string; name: string; jerseyNumber: number; isUserPlayer: boolean };
  reason?: string;
  isPlayerHighlight?: boolean;
}): MatchEvent {
  const {
    minute,
    team,
    teamSide,
    playerIn,
    playerOut,
    reason,
    isPlayerHighlight = Boolean(playerIn.isUserPlayer || playerOut.isUserPlayer),
  } = params;
  const reasonPart = reason ? ` (${reason})` : '';
  return {
    minute,
    type: 'SUB',
    eventKind: 'substitution',
    teamId: team.id,
    teamName: team.name,
    teamShortCode: team.shortCode,
    teamSide,
    playerId: playerIn.id,
    playerName: playerIn.name,
    jerseyNumber: playerIn.jerseyNumber,
    isUserPlayer: Boolean(playerIn.isUserPlayer || playerOut.isUserPlayer),
    substitution: {
      inPlayerId: playerIn.id,
      inPlayerName: playerIn.name,
      inJersey: playerIn.jerseyNumber,
      inIsUserPlayer: playerIn.isUserPlayer,
      outPlayerId: playerOut.id,
      outPlayerName: playerOut.name,
      outJersey: playerOut.jerseyNumber,
      outIsUserPlayer: playerOut.isUserPlayer,
      reason,
    },
    text: `${minute}' Sub (${team.shortCode}): #${playerIn.jerseyNumber} ${playerIn.name} ON for #${playerOut.jerseyNumber} ${playerOut.name}${reasonPart}`,
    isPlayerHighlight,
  };
}

function buildSimulatedNonPlayingMatchEvents(params: {
  club: Club;
  opponent: Club;
  teamScore: number;
  opponentScore: number;
  userRoster: MatchTeamRoster;
  oppRoster: MatchTeamRoster;
  kickoffEvent: MatchEvent;
  fulltimeText: string;
}): MatchEvent[] {
  const {
    club,
    opponent,
    teamScore,
    opponentScore,
    userRoster,
    oppRoster,
    kickoffEvent,
    fulltimeText,
  } = params;
  const usedMinutes = new Set<number>([1, 90]);
  const pickMin = (lo: number, hi: number) => {
    let m = lo + Math.floor(Math.random() * Math.max(1, hi - lo + 1));
    while (usedMinutes.has(m)) m = ((m + 3) % 86) + 3;
    usedMinutes.add(m);
    return m;
  };
  const evs: MatchEvent[] = [kickoffEvent];
  for (let i = 0; i < teamScore; i++) {
    const { scorer, assist } = pickMatchActorPair(userRoster, {
      excludeUser: true,
      allowAssist: Math.random() < 0.65,
    });
    evs.push(
      buildDetailedGoalEvent({
        minute: pickMin(8, 86),
        team: club,
        teamSide: 'user',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'GOAL',
        isPlayerHighlight: false,
      })
    );
  }
  for (let i = 0; i < opponentScore; i++) {
    const { scorer, assist } = pickMatchActorPair(oppRoster, {
      excludeUser: true,
      allowAssist: Math.random() < 0.65,
    });
    evs.push(
      buildDetailedGoalEvent({
        minute: pickMin(10, 87),
        team: opponent,
        teamSide: 'opp',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'CHANCE',
        isPlayerHighlight: false,
      })
    );
  }
  evs.push({
    minute: 90,
    type: 'FULLTIME',
    eventKind: 'fulltime',
    teamId: club.id,
    teamName: club.name,
    teamShortCode: club.shortCode,
    teamSide: 'user',
    text: fulltimeText,
    isPlayerHighlight: false,
  });
  return evs.sort((a, b) => a.minute - b.minute);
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
    contract.managerTrust ?? contract.managerRelation ?? 20,
    player.lateCareerAdaptation?.startingChanceBonus ?? 0,
    player.matchSharpness
  );
  const normRole = normalizeSquadRole(contract.role);
  const startsOnBench =
    (normRole === 'Reserve' && Math.random() < 0.78) ||
    (normRole === 'Rotation' && startingChance < 56 && Math.random() < 0.36);
  const subOnMinute = startsOnBench ? 60 + Math.floor(Math.random() * 16) : undefined;

  const usedMinutes = new Set<number>([1, 90, ...(subOnMinute ? [subOnMinute] : [])]);
  let decisionMinutes: number[];
  if (startsOnBench && subOnMinute) {
    const startAfterSub = Math.min(81, subOnMinute + 2);
    const subSpan = Math.max(6, 88 - startAfterSub);
    const step = Math.floor(subSpan / 3);
    const windows: [number, number][] =
      subOnMinute <= 67
        ? [
            [startAfterSub, Math.min(84, startAfterSub + Math.max(2, step))],
            [Math.min(85, startAfterSub + step + 1), Math.min(86, startAfterSub + step * 2 + 1)],
            [Math.min(87, startAfterSub + step * 2 + 2), 89],
          ]
        : [
            [startAfterSub, Math.min(84, startAfterSub + 4)],
            [Math.min(86, startAfterSub + 5), 89],
          ];
    decisionMinutes = windows.map(([a, b]) => {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      let m = lo + Math.floor(Math.random() * (hi - lo + 1));
      while (usedMinutes.has(m) && m < 89) m += 1;
      usedMinutes.add(m);
      return m;
    });
  } else {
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
    decisionMinutes = phaseWindows.map(([a, b]) => {
      const m = a + Math.floor(Math.random() * (b - a + 1));
      usedMinutes.add(m);
      return m;
    });
  }

  const teamFormation: FormationType = save.teamFormation ?? '4-3-3';
  const teamTactic: TacticalStyle = save.teamTactic ?? 'possession';
  const oppTactics = getOpponentClubTactics(opponent);
  const effMatchPos = getEffectiveMatchPosition(save);
  const roleFit = resolvePlayerSlotInFormation(teamFormation, effMatchPos.primary, effMatchPos.secondary);

  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(effMatchPos.primary);
  const isMid = ['CM', 'CDM'].includes(effMatchPos.primary);
  const isGk = effMatchPos.primary === 'GK';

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
  const ambientTeamCount = Math.min(2, Math.max(0, rawTeamGoals - (isAtk && !startsOnBench ? 1 : 0)));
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

  const { userRoster, oppRoster } = buildFormationTeamRosters({
    save,
    club,
    opponent,
    teamFormation,
    oppFormation: oppTactics.formation,
    startsOnBench,
  });

  const allAmbientEvents: AmbientMatchEvent[] = [];
  for (let i = 0; i < ambientTeamCount; i++) {
    const m = pickAmbientMinute(7, 84);
    const { scorer, assist } = pickMatchActorPair(userRoster, {
      excludeUser: true,
      allowAssist: Math.random() < 0.65,
    });
    allAmbientEvents.push({
      minute: m,
      side: 'user_team',
      teamGoalDelta: 1,
      opponentGoalDelta: 0,
      event: buildDetailedGoalEvent({
        minute: m,
        team: club,
        teamSide: 'user',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'GOAL',
        isPlayerHighlight: false,
      }),
    });
  }
  for (let i = 0; i < ambientOppCount; i++) {
    const m = pickAmbientMinute(9, 85);
    const { scorer, assist } = pickMatchActorPair(oppRoster, {
      excludeUser: true,
      allowAssist: Math.random() < 0.65,
    });
    allAmbientEvents.push({
      minute: m,
      side: 'opponent',
      teamGoalDelta: 0,
      opponentGoalDelta: 1,
      event: buildDetailedGoalEvent({
        minute: m,
        team: opponent,
        teamSide: 'opp',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'CHANCE',
        isPlayerHighlight: false,
      }),
    });
  }
  allAmbientEvents.sort((a, b) => a.minute - b.minute);

  let ambientEvents = allAmbientEvents;
  let preSubScore: LiveMatchPlan['preSubScore'] = undefined;
  if (startsOnBench && subOnMinute) {
    const beforeSub = allAmbientEvents.filter((ev) => ev.minute < subOnMinute);
    ambientEvents = allAmbientEvents.filter((ev) => ev.minute >= subOnMinute);
    const preTeam = beforeSub.reduce((s, e) => s + e.teamGoalDelta, 0);
    const preOpp = beforeSub.reduce((s, e) => s + e.opponentGoalDelta, 0);
    preSubScore = {
      team: preTeam,
      opp: preOpp,
      events: [
        {
          minute: 1,
          type: 'KICKOFF',
          eventKind: 'kickoff',
          teamId: club.id,
          teamName: club.name,
          teamShortCode: club.shortCode,
          teamSide: 'user',
          isUserPlayer: false,
          text: `เริ่มเกม! ${club.name} พบ ${opponent.name} — คุณรอโอกาสอยู่ที่ม้านั่งสำรอง`,
          isPlayerHighlight: false,
        },
        ...beforeSub.map((e) => e.event),
      ],
    };
  }

  const spotlight = detectMatchSpotlight(save, club, opponent);
  const chemistry = getTeamChemistrySummary(player, save.clubSquad ?? []);
  const managerInstruction = getPreMatchManagerInstruction(save, opponent);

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
    initialRating: startsOnBench ? 6.5 : 6.4,
    spotlight,
    chemistryBonusPct: Math.round(chemistry.decisionSuccessBonus * 100),
    isClubCaptain: Boolean(player.isClubCaptain),
    managerInstruction,
    startsOnBench,
    subOnMinute,
    preSubScore,
    userRoster,
    oppRoster,
  };
}

export function prepareLiveMatch(
  save: CareerSave
): { mode: 'direct'; nextSave: CareerSave } | { mode: 'interactive'; plan: LiveMatchPlan } {
  if (save.player.injuryWeeks > 0) {
    return { mode: 'direct', nextSave: simulateMatchWeek(save) };
  }
  const managerRel = save.contract.managerRelation ?? 25;
  const managerTrust = save.contract.managerTrust ?? managerRel;
  const benchedDueToPress = Boolean(save.player.nextMatchBenchRisk) && Math.random() < 0.65;
  if (benchedDueToPress || (managerRel < 18 && Math.random() < 0.45)) {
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
      managerTrust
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
      nextMatchPressure: false,
      nextMatchBenchRisk: false,
    };
    const falloutRosters = buildFormationTeamRosters({
      save,
      club,
      opponent,
      teamFormation: save.teamFormation ?? '4-3-3',
      oppFormation: getOpponentClubTactics(opponent).formation,
      startsOnBench: true,
    });
    const benchedBase: MatchResult = {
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
      events: buildSimulatedNonPlayingMatchEvents({
        club,
        opponent,
        teamScore: teamBase,
        opponentScore: oppBase,
        userRoster: falloutRosters.userRoster,
        oppRoster: falloutRosters.oppRoster,
        kickoffEvent: {
          minute: 1,
          type: 'KICKOFF',
          eventKind: 'coach_note',
          teamId: club.id,
          teamName: club.name,
          teamShortCode: club.shortCode,
          teamSide: 'user',
          playerId: save.player.name,
          playerName: save.player.name,
          jerseyNumber: save.player.avatar.squadNumber,
          isUserPlayer: true,
          text: benchedDueToPress
            ? `ผลจากบทสัมภาษณ์วิจารณ์แท็กติก/ผู้ตัดสินในนัดก่อน ผู้จัดการทีมสั่งดรอปคุณเป็นตัวสำรองในเกมนี้`
            : `ความสัมพันธ์กับผู้จัดการทีมตึงเครียด (${managerRel}/100) คุณถูกดรอปเป็นตัวสำรองไม่ได้ลงสนาม`,
          isPlayerHighlight: true,
        },
        fulltimeText: `จบเกม ${club.name} ${teamBase} - ${oppBase} ${opponent.name} (โอกาสลงตัวจริงปัจจุบัน ${startingChance}%)`,
      }),
      statGrowth: {},
      ovrBefore: save.player.ovr,
      ovrAfter: save.player.ovr,
      fatigueAfter: nextPlayer.fatigue,
      moraleAfter: nextPlayer.morale,
      competitionLabel: league.name,
    };
    const benchedMatch: MatchResult = {
      ...benchedBase,
      socialFeed: generatePostMatchSocialFeed(save, benchedBase, {
        competitionLabel: league.name,
      }),
      pressQuestion: null,
    };

    const pendingInterview = generatePostMatchInterview(save, benchedMatch);

    const advancedLiveBenchSave = advanceCalendar({
      ...save,
      player: nextPlayer,
      contract: {
        ...save.contract,
        managerRelation: clamp(managerRel + 1, 0, 100),
      },
      standingsByLeague: nextStandings,
      lastMatch: benchedMatch,
      bankBalance: save.bankBalance + computeNetWeeklyWage(save.contract.wageWeekly, save.personalAgent).netWage,
      pendingInterview,
    });
    const syncedLiveBenchSave: CareerSave =
      advancedLiveBenchSave.season === save.season && advancedLiveBenchSave.lastMatch
        ? {
            ...advancedLiveBenchSave,
            lastMatch: {
              ...advancedLiveBenchSave.lastMatch,
              fatigueAfter: advancedLiveBenchSave.player.fatigue,
            },
          }
        : advancedLiveBenchSave;

    return {
      mode: 'direct',
      nextSave: syncLastMatchIntoHistory(
        evaluateObjectiveProgress(
          syncedLiveBenchSave,
          { kind: 'MATCH', match: syncedLiveBenchSave.lastMatch ?? benchedMatch }
        )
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

export function getMatchingTraitsForOption(
  save: CareerSave,
  prompt: MatchDecisionPrompt,
  option: MatchDecisionOption
): PlayerTraitDef[] {
  const unlockedIds = new Set<PlayerTraitId>(
    save.player.unlockedTraitIds ?? (save.unlockedTraits || []).map((t) => t.id)
  );
  if (unlockedIds.size === 0) return [];

  const matched: PlayerTraitDef[] = [];
  if (unlockedIds.has('clinical_finisher') && option.actionKind === 'shoot') {
    const def = PLAYER_TRAITS.find((t) => t.id === 'clinical_finisher');
    if (def) matched.push(def);
  }
  if (unlockedIds.has('killer_pass') && option.actionKind === 'pass') {
    const def = PLAYER_TRAITS.find((t) => t.id === 'killer_pass');
    if (def) matched.push(def);
  }
  if (unlockedIds.has('speedster') && option.actionKind === 'dribble') {
    const def = PLAYER_TRAITS.find((t) => t.id === 'speedster');
    if (def) matched.push(def);
  }
  if (
    unlockedIds.has('pressing_machine') &&
    (prompt.category === 'DEFEND_DUEL' ||
      option.actionKind === 'tackle' ||
      option.actionKind === 'intercept')
  ) {
    const def = PLAYER_TRAITS.find((t) => t.id === 'pressing_machine');
    if (def) matched.push(def);
  }
  if (unlockedIds.has('shot_stopper') && option.actionKind === 'save') {
    const def = PLAYER_TRAITS.find((t) => t.id === 'shot_stopper');
    if (def) matched.push(def);
  }
  return matched;
}

export function evaluateDecisionOptionProb(
  save: CareerSave,
  plan: LiveMatchPlan,
  prompt: MatchDecisionPrompt,
  option: MatchDecisionOption,
  matchContext?: {
    captainShoutActive?: boolean;
    halfTimeTactic?: HalfTimeTacticId;
    liveTactics?: LiveMatchTactics;
  }
): {
  baseProbPct: number;
  traitBonusPct: number;
  captainShoutBonusPct: number;
  halfTimeTacticBonusPct: number;
  finalProbPct: number;
  triggeredTraits: PlayerTraitDef[];
} {
  const { player } = save;
  const effectiveProfile = getEffectivePlayerStats(player);
  const statScore =
    effectiveProfile.stats[option.primaryStat] * 0.65 +
    effectiveProfile.stats[option.secondaryStat] * 0.35;
  const fatigueMod = player.fatigue > 75 ? -0.09 : player.fatigue > 55 ? -0.04 : 0.03;
  const moraleMod = (player.morale - 65) * 0.0022;
  const ovrEdge = (effectiveProfile.effectiveOvr - plan.opponent.prestige) * 0.0065;
  const riskOffset =
    option.riskLevel === 'safe' ? 0.1 : option.riskLevel === 'risky' ? -0.07 : 0.01;

  let tacticBonus = 0;
  if (plan.teamTactic === 'high_press') {
    if (option.actionKind === 'shoot' || option.actionKind === 'dribble') tacticBonus = 0.04;
    else if (prompt.category === 'DEFEND_DUEL') tacticBonus = -0.03;
  } else if (plan.teamTactic === 'possession') {
    if (option.actionKind === 'pass') tacticBonus = 0.05;
  } else if (plan.teamTactic === 'counter') {
    if (
      prompt.category === 'DEFEND_DUEL' ||
      prompt.category === 'GK_SAVE' ||
      option.actionKind === 'dribble'
    ) {
      tacticBonus = 0.05;
    }
  }

  let halfTimeTacticBonusPct = 0;
  if (prompt.minute > 45 && matchContext?.halfTimeTactic) {
    if (matchContext.halfTimeTactic === 'all_out_attack') {
      if (option.actionKind === 'shoot' || option.actionKind === 'dribble' || option.actionKind === 'pass') {
        halfTimeTacticBonusPct = 6;
      } else if (
        prompt.category === 'DEFEND_DUEL' ||
        prompt.category === 'GK_SAVE' ||
        option.actionKind === 'tackle' ||
        option.actionKind === 'intercept' ||
        option.actionKind === 'save'
      ) {
        halfTimeTacticBonusPct = -5;
      }
    } else if (matchContext.halfTimeTactic === 'balanced') {
      if (option.actionKind === 'pass' || option.actionKind === 'tackle' || option.actionKind === 'dribble') {
        halfTimeTacticBonusPct = 2;
      }
    } else if (matchContext.halfTimeTactic === 'counter_attack') {
      if (
        prompt.category === 'DEFEND_DUEL' ||
        prompt.category === 'GK_SAVE' ||
        option.actionKind === 'tackle' ||
        option.actionKind === 'intercept' ||
        option.actionKind === 'save' ||
        prompt.category === 'FINAL_PASS'
      ) {
        halfTimeTacticBonusPct = 7;
      } else if (option.actionKind === 'shoot') {
        halfTimeTacticBonusPct = -2;
      }
    }
  }

  if (matchContext?.liveTactics) {
    const lt = matchContext.liveTactics;
    if (lt.mentality === 'attacking') {
      if (option.actionKind === 'shoot' || option.actionKind === 'dribble' || option.actionKind === 'pass') {
        halfTimeTacticBonusPct += 4;
      } else if (prompt.category === 'DEFEND_DUEL' || prompt.category === 'GK_SAVE') {
        halfTimeTacticBonusPct -= 4;
      }
    } else if (lt.mentality === 'defensive') {
      if (
        prompt.category === 'DEFEND_DUEL' ||
        prompt.category === 'GK_SAVE' ||
        option.actionKind === 'tackle' ||
        option.actionKind === 'intercept' ||
        option.actionKind === 'save'
      ) {
        halfTimeTacticBonusPct += 5;
      } else if (option.actionKind === 'shoot') {
        halfTimeTacticBonusPct -= 3;
      }
    }
    if (lt.tackling === 'aggressive' && (option.actionKind === 'tackle' || option.actionKind === 'intercept')) {
      halfTimeTacticBonusPct += 5;
    } else if (lt.tackling === 'safe' && option.actionKind === 'tackle') {
      halfTimeTacticBonusPct -= 3;
    }
    if (lt.passing === 'short' && option.actionKind === 'pass') {
      halfTimeTacticBonusPct += 4;
    } else if (lt.passing === 'long_counter' && (prompt.category === 'FINAL_PASS' || option.actionKind === 'dribble')) {
      halfTimeTacticBonusPct += 3;
    }
    if (lt.pressing === 'high_press' && (option.actionKind === 'tackle' || option.actionKind === 'intercept')) {
      halfTimeTacticBonusPct += 3;
    } else if (lt.pressing === 'low_block' && (prompt.category === 'DEFEND_DUEL' || prompt.category === 'GK_SAVE')) {
      halfTimeTacticBonusPct += 3;
    }
  }

  const chemistryBonus = (plan.chemistryBonusPct ?? 0) / 100;
  const pressurePenalty = player.nextMatchPressure ? -0.04 : 0;
  const baseProb = Math.max(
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
        chemistryBonus +
        pressurePenalty
    )
  );

  const triggeredTraits = getMatchingTraitsForOption(save, prompt, option);
  const traitBonusPct = triggeredTraits.reduce((sum, t) => sum + t.bonusPct, 0);
  const captainShoutBonusPct =
    plan.isClubCaptain && matchContext?.captainShoutActive ? 9 : 0;
  const composureProfile = getVeteranComposureProfile(player);
  const appliesVeteranComposure =
    player.age >= 30 &&
    (option.actionKind === 'pass' ||
      prompt.category === 'FINAL_PASS' ||
      prompt.category === 'PENALTY' ||
      prompt.category === 'FREE_KICK' ||
      prompt.category === 'GK_SAVE');
  const veteranComposurePct = appliesVeteranComposure ? composureProfile.decisionComposurePct : 0;
  const baseProbPct = Math.round(baseProb * 100);
  const finalProbPct = Math.max(
    18,
    Math.min(
      96,
      baseProbPct +
        traitBonusPct +
        captainShoutBonusPct +
        halfTimeTacticBonusPct +
        veteranComposurePct
    )
  );

  return {
    baseProbPct,
    traitBonusPct,
    captainShoutBonusPct,
    halfTimeTacticBonusPct,
    finalProbPct,
    triggeredTraits,
  };
}

export function resolveMatchDecision(
  save: CareerSave,
  plan: LiveMatchPlan,
  prompt: MatchDecisionPrompt,
  chosenOptionId: string,
  matchContext?: {
    captainShoutActive?: boolean;
    halfTimeTactic?: HalfTimeTacticId;
    liveTactics?: LiveMatchTactics;
  }
): MatchDecisionOutcome {
  const { player } = save;
  const option = prompt.options.find((o) => o.id === chosenOptionId) || prompt.options[0];
  const probEval = evaluateDecisionOptionProb(save, plan, prompt, option, matchContext);
  const success = Math.random() < probEval.finalProbPct / 100;
  const traitPart =
    success && probEval.triggeredTraits.length > 0
      ? ` [สกิล: ${probEval.triggeredTraits.map((t) => t.nameTh).join(', ')}]`
      : '';
  const shoutPart =
    success && probEval.captainShoutBonusPct > 0 ? ' [กัปตันปลุกใจ]' : '';
  const halfTimePart =
    success && probEval.halfTimeTacticBonusPct > 0 && matchContext?.halfTimeTactic
      ? ` [${HALF_TIME_TACTIC_META[matchContext.halfTimeTactic].shortLabelTh}]`
      : '';
  const traitTag = `${traitPart}${shoutPart}${halfTimePart}`;
  const hasSpeedster = probEval.triggeredTraits.some((t) => t.id === 'speedster');

  const outcomeKindMap: Record<MatchDecisionOutcome['outcomeType'], MatchEvent['eventKind']> = {
    GOAL: 'goal',
    ASSIST: 'assist',
    KEY_PASS: 'key_pass',
    TACKLE: 'tackle',
    SAVE: 'save',
    YELLOW: 'yellow_card',
    CHANCE: 'chance',
  };

  const makeOutcome = (
    outcomeType: MatchDecisionOutcome['outcomeType'],
    teamGoalDelta: number,
    opponentGoalDelta: number,
    playerGoalDelta: number,
    playerAssistDelta: number,
    ratingDelta: number,
    headline: string,
    detail: string
  ): MatchDecisionOutcome => {
    const isDirectSetPieceGoal =
      outcomeType === 'GOAL' &&
      (prompt.category === 'PENALTY' || prompt.category === 'FREE_KICK');
    const goalAssistCandidate =
      outcomeType === 'GOAL' && !isDirectSetPieceGoal && Math.random() < 0.72
        ? pickMatchActorPair(plan.userRoster, { excludeUser: true, allowAssist: false }).scorer
        : undefined;
    const assistScorerCandidate =
      outcomeType === 'ASSIST'
        ? pickMatchActorPair(plan.userRoster, { excludeUser: true, allowAssist: false }).scorer
        : undefined;

    const event: MatchEvent =
      outcomeType === 'ASSIST' && assistScorerCandidate
        ? {
            minute: prompt.minute,
            type: 'ASSIST',
            eventKind: 'goal',
            teamId: plan.club.id,
            teamName: plan.club.name,
            teamShortCode: plan.club.shortCode,
            teamSide: 'user',
            playerId: assistScorerCandidate.id,
            playerName: assistScorerCandidate.name,
            jerseyNumber: assistScorerCandidate.jerseyNumber,
            isUserPlayer: false,
            assistPlayerId: player.name,
            assistPlayerName: player.name,
            assistJerseyNumber: player.avatar.squadNumber,
            assistIsUserPlayer: true,
            text: `${detail} [Goal: #${assistScorerCandidate.jerseyNumber} ${assistScorerCandidate.name} · Assist: #${player.avatar.squadNumber} ${player.name}]${traitTag}`,
            isPlayerHighlight: true,
          }
        : {
            minute: prompt.minute,
            type: outcomeType,
            eventKind: outcomeKindMap[outcomeType],
            teamId: plan.club.id,
            teamName: plan.club.name,
            teamShortCode: plan.club.shortCode,
            teamSide: 'user',
            playerId: player.name,
            playerName: player.name,
            jerseyNumber: player.avatar.squadNumber,
            isUserPlayer: true,
            assistPlayerId: goalAssistCandidate?.id,
            assistPlayerName: goalAssistCandidate?.name,
            assistJerseyNumber: goalAssistCandidate?.jerseyNumber,
            assistIsUserPlayer: goalAssistCandidate ? false : undefined,
            cardType: outcomeType === 'YELLOW' ? 'yellow' : undefined,
            text: `${detail}${
              goalAssistCandidate
                ? ` (Assist: #${goalAssistCandidate.jerseyNumber} ${goalAssistCandidate.name})`
                : ''
            }${traitTag}`,
            isPlayerHighlight: true,
          };

    return {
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
      detail: `${detail}${traitTag}`,
      event,
    };
  };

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
    if (Math.random() < (hasSpeedster ? 0.78 : 0.62)) {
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
  if (summary.plan.isPreSeasonTrial) {
    return commitPreSeasonTrialMatch(save, summary);
  }
  const { plan, teamScore, opponentScore, playerGoals, playerAssists, rating, events } = summary;
  const finalRating = Number(Math.max(5.0, Math.min(10.0, rating)).toFixed(1));

  const hasKickoff = events.some((e) => e.type === 'KICKOFF');
  const hasFulltime = events.some((e) => e.type === 'FULLTIME');
  const normalizedEvents: MatchEvent[] = [...events];
  if (!hasKickoff) {
    normalizedEvents.unshift({
      minute: 1,
      type: 'KICKOFF',
      eventKind: 'kickoff',
      teamId: plan.club.id,
      teamShortCode: plan.club.shortCode,
      teamSide: 'user',
      isUserPlayer: !plan.startsOnBench,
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
      eventKind: 'fulltime',
      teamId: plan.club.id,
      teamShortCode: plan.club.shortCode,
      teamSide: 'user',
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
    hasRedCard: summary.hasRedCard,
    managerInstruction: summary.finalInstruction ?? plan.managerInstruction ?? null,
    halfTimeTactic: summary.halfTimeTactic,
    tacticalReport: summary.tacticalReport,
    instructionRatingApplied: summary.instructionRatingApplied,
    startsOnBench: plan.startsOnBench,
    subOnMinute: plan.subOnMinute,
    subbedOffMinute: summary.subbedOffMinute ?? summary.tacticalReport?.subbedOffMinute,
    matchInjuryWeeks: summary.matchInjuryWeeks,
  });
}

// ============================================================
// FREE AGENT PRE-SEASON ROUTINES, TRIAL MATCHES & INITIAL OFFERS
// ============================================================

export type PreSeasonRoutineId = 'fitness_drill' | 'recovery' | 'agent_meeting';

export function pickPreSeasonTrialOpponent(save: CareerSave): Club {
  const nat = getCountryByCode(save.player.nationalityCode);
  const domesticTier2 = LEAGUES.find((l) => l.countryCode === nat.code && l.tier === 2);
  const tier2Pool = domesticTier2
    ? getClubsInLeague(domesticTier2.id)
    : LEAGUES.filter((l) => l.continent === nat.continent && l.tier === 2).flatMap((l) =>
        getClubsInLeague(l.id)
      );
  const fallbackPool = CLUBS.filter((c) => c.prestige <= 68);
  const pool = tier2Pool.length > 0 ? tier2Pool : fallbackPool.length > 0 ? fallbackPool : CLUBS;
  const sorted = [...pool].sort((a, b) => a.prestige - b.prestige);
  const sub = sorted.slice(0, Math.min(8, sorted.length));
  return sub[Math.floor(Math.random() * sub.length)] ?? CLUBS[0];
}

export function performPreSeasonRoutine(
  save: CareerSave,
  routine: PreSeasonRoutineId
): { nextSave: CareerSave; headline: string; detail: string } {
  if (!save.isFreeAgent || (save.preSeasonWeek ?? -3) >= 0) {
    return {
      nextSave: save,
      headline: 'ไม่สามารถทำกิจกรรมปรีซีซั่นได้',
      detail: 'ช่วงปรีซีซั่นสิ้นสุดลงแล้ว',
    };
  }
  const psWeek = save.preSeasonWeek ?? -3;
  const curPre: PreSeasonStats = save.preSeasonStats ?? {
    matchesPlayed: 0,
    goals: 0,
    assists: 0,
    ratings: [],
    trainingsDone: 0,
    agentMeetings: 0,
    scoutScore: 45,
  };
  const { player } = save;
  const prevSharp = player.matchSharpness ?? 42;

  if (routine === 'fitness_drill') {
    const nextSharp = clamp(prevSharp + 14, 0, 100);
    const nextFatigue = clamp(player.fatigue + 10, 0, 100);
    const nextMorale = clamp(player.morale + 2, 0, 100);
    const boostKey: keyof PlayerStats = Math.random() < 0.5 ? 'pace' : 'physical';
    let nextStats = { ...player.stats };
    let nextStatExp: Partial<Record<keyof PlayerStats, number>> = { ...(player.statExp ?? {}) };
    let statGainedPoints = 0;
    let expGained = 0;
    if (nextStats[boostKey] < player.potential && Math.random() < 0.65) {
      const expRes = applyStatExpGain({
        stats: nextStats,
        statExp: nextStatExp,
        statKey: boostKey,
        rawPoints: 1,
        potential: player.potential,
        age: player.age,
      });
      nextStats = expRes.nextStats;
      nextStatExp = expRes.nextStatExp;
      statGainedPoints = expRes.pointsGained;
      expGained = expRes.expGained;
    }
    const nextOvr = calculateOvr(nextStats, player.primaryPos);
    const nextScout = clamp(curPre.scoutScore + 9, 10, 99);
    const statMsg =
      statGainedPoints > 0
        ? `, ${boostKey.toUpperCase()} +${statGainedPoints}`
        : expGained > 0
        ? `, ${boostKey.toUpperCase()} +${expGained} EXP`
        : '';
    const logMsg = `ปรีซีซั่น W${psWeek}: ฝึกซ้อมเรียกความฟิตเข้มข้น (Sharpness ${prevSharp}% → ${nextSharp}%${statMsg})`;
    return {
      headline: 'เรียกความฟิตส่วนตัวสำเร็จ!',
      detail: `Match Sharpness +${nextSharp - prevSharp}% (เป็น ${nextSharp}%)${
        statGainedPoints > 0
          ? ` · ${boostKey.toUpperCase()} +${statGainedPoints}`
          : expGained > 0
          ? ` · ${boostKey.toUpperCase()} +${expGained} EXP`
          : ''
      } · คะแนนแมวมอง ${nextScout}/100`,
      nextSave: {
        ...save,
        preSeasonRoutineDoneThisWeek: true,
        preSeasonStats: {
          ...curPre,
          trainingsDone: curPre.trainingsDone + 1,
          scoutScore: nextScout,
        },
        player: {
          ...player,
          stats: nextStats,
          statExp: nextStatExp,
          ovr: nextOvr,
          peakOvr: Math.max(player.peakOvr ?? player.ovr, nextOvr),
          matchSharpness: nextSharp,
          fatigue: nextFatigue,
          morale: nextMorale,
        },
        careerLogs: [
          {
            id: `ps_fit_${Date.now()}`,
            season: save.season,
            week: save.week,
            type: 'TRAINING' as const,
            text: logMsg,
          },
          ...save.careerLogs,
        ].slice(0, 60),
      },
    };
  }

  if (routine === 'agent_meeting') {
    const nextScout = clamp(curPre.scoutScore + 13, 10, 99);
    const repRes = applyReputationChange(save, 1);
    const nextRep = repRes.repAfter;
    const nextMorale = clamp(player.morale + 2, 0, 100);
    const nextSharp = clamp(prevSharp + 4, 0, 100);
    const logMsg = `ปรีซีซั่น W${psWeek}: พบเอเย่นต์และส่งเทปฟอร์มให้สโมสรลีกรอง (ความสนใจแมวมอง +13 เป็น ${nextScout}/100)`;
    return {
      headline: 'เข้าพบเอเย่นต์ & ยื่นโปรไฟล์ถึงสโมสร',
      detail: `คะแนนเข้าตาแมวมอง +13 (เป็น ${nextScout}/100) · ชื่อเสียง +${repRes.appliedDelta} · ขวัญกำลังใจ +2`,
      nextSave: {
        ...save,
        preSeasonRoutineDoneThisWeek: true,
        preSeasonStats: {
          ...curPre,
          agentMeetings: curPre.agentMeetings + 1,
          scoutScore: nextScout,
        },
        player: {
          ...player,
          reputation: nextRep,
          morale: nextMorale,
          matchSharpness: nextSharp,
        },
        careerLogs: [
          {
            id: `ps_ag_${Date.now()}`,
            season: save.season,
            week: save.week,
            type: 'TRANSFER' as const,
            text: logMsg,
          },
          ...save.careerLogs,
        ].slice(0, 60),
      },
    };
  }

  // recovery
  const nextFatigue = clamp(player.fatigue - 28, 0, 100);
  const nextMorale = clamp(player.morale + 2, 0, 100);
  const nextSharp = clamp(prevSharp + 5, 0, 100);
  return {
    headline: 'พักฟื้นและฟิตเนสบำบัดสมบูรณ์',
    detail: `ความล้าลดลงเหลือ ${nextFatigue}% · ขวัญกำลังใจ ${nextMorale}% · Match Sharpness ${nextSharp}%`,
    nextSave: {
      ...save,
      preSeasonRoutineDoneThisWeek: true,
      player: {
        ...player,
        fatigue: nextFatigue,
        morale: nextMorale,
        matchSharpness: nextSharp,
      },
      careerLogs: [
        {
          id: `ps_rec_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'TRAINING' as const,
          text: `ปรีซีซั่น W${psWeek}: พักฟื้นกล้ามเนื้อและดูแลสภาพร่างกายพร้อมลุยเกมคัดตัว`,
        },
        ...save.careerLogs,
      ].slice(0, 60),
    },
  };
}

export function preparePreSeasonTrialMatch(save: CareerSave): LiveMatchPlan {
  const { player } = save;
  const opponent = pickPreSeasonTrialOpponent(save);
  const oppLeague = getLeagueById(opponent.leagueId);
  const trialClub: Club = {
    ...FREE_AGENT_CLUB,
    name: 'ทีมรวมดาวไร้สังกัด (FA Trial XI)',
    shortCode: 'FA',
    prestige: clamp(player.ovr - 2, 54, 68),
    attack: clamp(player.ovr - 2, 54, 68),
    defense: clamp(player.ovr - 3, 52, 67),
    primaryColor: player.avatar.kitPrimary,
    secondaryColor: player.avatar.kitSecondary,
    kitPattern: player.avatar.kitPattern,
  };
  const virtualLeague: League = {
    ...FREE_AGENT_LEAGUE,
    name: `แมตช์คัดตัวปรีซีซั่น (${oppLeague.name})`,
  };
  const oppTactics = getOpponentClubTactics(opponent);
  const effMatchPos = getEffectiveMatchPosition(save);
  const teamFormation: FormationType = save.teamFormation ?? '4-3-3';
  const roleFit = resolvePlayerSlotInFormation(teamFormation, effMatchPos.primary, effMatchPos.secondary);

  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(effMatchPos.primary);
  const isMid = ['CM', 'CDM'].includes(effMatchPos.primary);
  const isGk = effMatchPos.primary === 'GK';
  const pool: MatchDecisionCategory[] = isGk
    ? ['GK_SAVE', 'GK_SAVE', 'DEFEND_DUEL', 'FINAL_PASS']
    : isAtk
    ? ['DRIBBLE_1V1', 'FINAL_PASS', 'PENALTY', 'FREE_KICK']
    : isMid
    ? ['FINAL_PASS', 'DRIBBLE_1V1', 'DEFEND_DUEL', 'FREE_KICK']
    : ['DEFEND_DUEL', 'FINAL_PASS', 'DEFEND_DUEL', 'FREE_KICK'];
  const minutes = [15, 34, 58, 79];
  const decisions = minutes.map((m, idx) =>
    buildDecisionPrompt(pool[idx % pool.length], m, idx, opponent.name)
  );

  const { userRoster, oppRoster } = buildFormationTeamRosters({
    save,
    club: trialClub,
    opponent,
    teamFormation,
    oppFormation: oppTactics.formation,
    startsOnBench: false,
    userCountryCodeOverride: player.nationalityCode,
  });
  const sim = simulateClubMatch(trialClub, opponent);
  const ambientEvents: AmbientMatchEvent[] = [];
  if (sim.homeGoals > 0) {
    const { scorer, assist } = pickMatchActorPair(userRoster, {
      excludeUser: true,
      allowAssist: true,
    });
    ambientEvents.push({
      minute: 26,
      side: 'user_team',
      teamGoalDelta: 1,
      opponentGoalDelta: 0,
      event: buildDetailedGoalEvent({
        minute: 26,
        team: trialClub,
        teamSide: 'user',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'GOAL',
        isPlayerHighlight: false,
      }),
    });
  }
  if (sim.awayGoals > 0) {
    const { scorer, assist } = pickMatchActorPair(oppRoster, {
      excludeUser: true,
      allowAssist: true,
    });
    ambientEvents.push({
      minute: 44,
      side: 'opponent',
      teamGoalDelta: 0,
      opponentGoalDelta: 1,
      event: buildDetailedGoalEvent({
        minute: 44,
        team: opponent,
        teamSide: 'opp',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'CHANCE',
        isPlayerHighlight: false,
      }),
    });
  }

  return {
    week: Math.abs(save.preSeasonWeek ?? -3),
    season: save.season,
    club: trialClub,
    opponent,
    league: virtualLeague,
    isHome: true,
    startingChance: 100,
    teamFormation,
    teamTactic: 'high_press',
    opponentFormation: oppTactics.formation,
    opponentTactic: oppTactics.tactic,
    playerRoleLabel: roleFit.slot.roleTitleTh,
    decisions,
    ambientEvents,
    initialRating: 6.5,
    spotlight: {
      kind: 'top_clash',
      title: `แมตช์คัดตัวปรีซีซั่น (W${save.preSeasonWeek ?? -3})`,
      subtitle: `แมวมองจากลีกรองจับตามองฟอร์มของคุณในการดวลกับ ${opponent.name}`,
      expectationText: 'ทำเรตติ้ง ≥ 7.0 หรือมีส่วนร่วมกับประตูเพื่อเพิ่มคะแนนแมวมอง',
      moneyBonus: 0,
      moraleBonus: 2,
      reputationBonus: 1,
      accentTone: 'amber',
    },
    isClubCaptain: false,
    managerInstruction: null,
    isPreSeasonTrial: true,
    startsOnBench: false,
    userRoster,
    oppRoster,
  };
}

export function commitPreSeasonTrialMatch(
  save: CareerSave,
  summary: InteractiveMatchSummary
): CareerSave {
  const { plan, teamScore, opponentScore, playerGoals, playerAssists, rating, events } = summary;
  const finalRating = Number(Math.max(5.0, Math.min(10.0, rating)).toFixed(1));
  const curPre: PreSeasonStats = save.preSeasonStats ?? {
    matchesPlayed: 0,
    goals: 0,
    assists: 0,
    ratings: [],
    trainingsDone: 0,
    agentMeetings: 0,
    scoutScore: 45,
  };
  const scoutGain =
    (finalRating >= 7.8 ? 18 : finalRating >= 7.1 ? 13 : finalRating >= 6.5 ? 8 : 4) +
    playerGoals * 4 +
    playerAssists * 3;
  const nextScoutScore = clamp(curPre.scoutScore + scoutGain, 15, 99);
  const nextSharpness = clamp((save.player.matchSharpness ?? 42) + 16, 0, 100);
  const nextFatigue = clamp(save.player.fatigue + 12, 0, 100);
  const nextMorale = clamp(
    save.player.morale + (finalRating >= 7.2 ? 2 : teamScore > opponentScore ? 1 : 0),
    15,
    100
  );
  const nextRep = applyReputationChange(save, finalRating >= 7.0 ? 1 : 0).repAfter;
  const psWeek = save.preSeasonWeek ?? -3;

  const normalizedEvents: MatchEvent[] = [...events];
  if (!normalizedEvents.some((e) => e.type === 'FULLTIME')) {
    normalizedEvents.push({
      minute: 90,
      type: 'FULLTIME',
      eventKind: 'fulltime',
      teamId: plan.club.id,
      teamShortCode: plan.club.shortCode,
      teamSide: 'user',
      text: `จบเกมคัดตัวปรีซีซั่น! FA Trial XI ${teamScore} - ${opponentScore} ${plan.opponent.name} (เรตติ้ง ${finalRating})`,
      isPlayerHighlight: false,
    });
  }
  normalizedEvents.sort((a, b) => a.minute - b.minute);

  const trialResult: MatchResult = {
    week: psWeek,
    season: save.season,
    clubId: 'free_agent',
    opponentId: plan.opponent.id,
    opponentName: plan.opponent.name,
    isHome: true,
    teamScore,
    opponentScore,
    playerGoals,
    playerAssists,
    rating: finalRating,
    motm: finalRating >= 8.0,
    events: normalizedEvents,
    statGrowth: {},
    ovrBefore: save.player.ovr,
    ovrAfter: save.player.ovr,
    fatigueAfter: nextFatigue,
    moraleAfter: nextMorale,
    competitionLabel: `คัดตัวปรีซีซั่น (W${psWeek})`,
    isPreSeasonTrial: true,
  };

  return syncLastMatchIntoHistory({
    ...save,
    preSeasonRoutineDoneThisWeek: true,
    preSeasonStats: {
      ...curPre,
      matchesPlayed: curPre.matchesPlayed + 1,
      goals: curPre.goals + playerGoals,
      assists: curPre.assists + playerAssists,
      ratings: [...curPre.ratings, finalRating],
      scoutScore: nextScoutScore,
    },
    player: {
      ...save.player,
      matchSharpness: nextSharpness,
      fatigue: nextFatigue,
      morale: nextMorale,
      reputation: nextRep,
    },
    lastMatch: trialResult,
    careerLogs: [
      {
        id: `ps_trial_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'MATCH' as const,
        text: `แมตช์คัดตัว (W${psWeek}): FA Trial XI ${teamScore}-${opponentScore} ${plan.opponent.name} | ยิง ${playerGoals} จ่าย ${playerAssists} (เรตติ้ง ${finalRating} · แมวมอง ${nextScoutScore}/100)`,
      },
      ...save.careerLogs,
    ].slice(0, 60),
  });
}

export function simulatePreSeasonTrialMatch(save: CareerSave): CareerSave {
  const plan = preparePreSeasonTrialMatch(save);
  const sharpness = save.player.matchSharpness ?? 45;
  const ovrEdge = (save.player.ovr - plan.opponent.prestige) * 0.04;
  const sharpEdge = (sharpness - 55) * 0.015;
  const rawRating = 6.7 + ovrEdge + sharpEdge + (Math.random() * 1.4 - 0.3);
  const rating = Number(clamp(rawRating * 10, 56, 92) / 10);
  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(save.player.primaryPos);
  const playerGoals = rating >= 7.8 ? (isAtk ? 2 : 1) : rating >= 7.1 && isAtk ? 1 : 0;
  const playerAssists = rating >= 7.4 && Math.random() < 0.55 ? 1 : 0;
  const teamScore = Math.max(playerGoals, 1 + (Math.random() < 0.45 ? 1 : 0));
  const opponentScore = Math.floor(Math.random() * 3);

  const events: MatchEvent[] = [
    {
      minute: 1,
      type: 'KICKOFF',
      eventKind: 'kickoff',
      teamId: plan.club.id,
      teamName: plan.club.name,
      teamShortCode: plan.club.shortCode,
      teamSide: 'user',
      isUserPlayer: true,
      text: `เริ่มเกมคัดตัวปรีซีซั่น! FA Trial XI พบ ${plan.opponent.name} ต่อหน้าแมวมองหลายสโมสร`,
      isPlayerHighlight: false,
    },
  ];
  for (let g = 0; g < playerGoals; g++) {
    const { assist } = pickMatchActorPair(plan.userRoster, {
      excludeUser: true,
      allowAssist: true,
    });
    events.push(
      buildDetailedGoalEvent({
        minute: 37 + g * 18,
        team: plan.club,
        teamSide: 'user',
        scorer: {
          id: save.player.name,
          name: save.player.name,
          jerseyNumber: save.player.avatar.squadNumber,
          isUserPlayer: true,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'GOAL',
        isPlayerHighlight: true,
      })
    );
  }
  if (playerAssists > 0) {
    const { scorer } = pickMatchActorPair(plan.userRoster, {
      excludeUser: true,
      allowAssist: false,
    });
    events.push(
      buildDetailedGoalEvent({
        minute: 66,
        team: plan.club,
        teamSide: 'user',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: {
          id: save.player.name,
          name: save.player.name,
          jerseyNumber: save.player.avatar.squadNumber,
          isUserPlayer: true,
        },
        eventType: 'ASSIST',
        isPlayerHighlight: true,
      })
    );
  }
  const extraTrialGoals = Math.max(0, teamScore - playerGoals - playerAssists);
  for (let tg = 0; tg < extraTrialGoals; tg++) {
    const { scorer, assist } = pickMatchActorPair(plan.userRoster, {
      excludeUser: true,
      allowAssist: true,
    });
    events.push(
      buildDetailedGoalEvent({
        minute: 22 + tg * 21,
        team: plan.club,
        teamSide: 'user',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'GOAL',
        isPlayerHighlight: false,
      })
    );
  }
  for (let og = 0; og < opponentScore; og++) {
    const { scorer, assist } = pickMatchActorPair(plan.oppRoster, {
      excludeUser: true,
      allowAssist: true,
    });
    events.push(
      buildDetailedGoalEvent({
        minute: 29 + og * 27,
        team: plan.opponent,
        teamSide: 'opp',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'CHANCE',
        isPlayerHighlight: false,
      })
    );
  }
  events.push({
    minute: 90,
    type: 'FULLTIME',
    eventKind: 'fulltime',
    teamId: plan.club.id,
    teamName: plan.club.name,
    teamShortCode: plan.club.shortCode,
    teamSide: 'user',
    text: `จบเกมคัดตัว! FA Trial XI ${teamScore} - ${opponentScore} ${plan.opponent.name} (เรตติ้ง ${rating.toFixed(1)})`,
    isPlayerHighlight: false,
  });

  return commitPreSeasonTrialMatch(save, {
    plan,
    teamScore,
    opponentScore,
    playerGoals,
    playerAssists,
    rating: Number(rating.toFixed(1)),
    events,
  });
}

export function generatePreSeasonContractOffers(save: CareerSave): TransferOffer[] {
  const { player } = save;
  const nat = getCountryByCode(player.nationalityCode);
  const ps = save.preSeasonStats ?? {
    matchesPlayed: 0,
    goals: 0,
    assists: 0,
    ratings: [],
    trainingsDone: 0,
    agentMeetings: 0,
    scoutScore: 45,
  };
  const sharpness = player.matchSharpness ?? 50;
  const avgTrialRating =
    ps.ratings.length > 0
      ? ps.ratings.reduce((a, b) => a + b, 0) / ps.ratings.length
      : 6.6;

  // Build candidate pool: Tier 2 domestic -> small Tier 1 domestic (if no Tier 2) -> same continent Tier 2 -> tha_t2 fallback
  let candidatePool: { club: Club; league: League }[] = [];
  const domesticTier2 = LEAGUES.find((l) => l.countryCode === nat.code && l.tier === 2);
  if (domesticTier2) {
    const sorted = [...getClubsInLeague(domesticTier2.id)].sort((a, b) => a.prestige - b.prestige);
    candidatePool = sorted.slice(0, Math.max(5, Math.ceil(sorted.length * 0.65))).map((club) => ({
      club,
      league: domesticTier2,
    }));
  } else {
    const domesticTier1 = LEAGUES.find((l) => l.countryCode === nat.code);
    if (domesticTier1) {
      const sorted = [...getClubsInLeague(domesticTier1.id)].sort((a, b) => a.prestige - b.prestige);
      candidatePool = sorted.slice(0, Math.min(5, Math.max(3, Math.ceil(sorted.length * 0.4)))).map((club) => ({
        club,
        league: domesticTier1,
      }));
    }
  }

  if (candidatePool.length < 2) {
    const contTier2 = LEAGUES.filter((l) => l.continent === nat.continent && l.tier === 2);
    const extraLeagues = contTier2.length > 0 ? contTier2 : [getLeagueById('tha_t2'), getLeagueById('eng_t2')];
    for (const lg of extraLeagues) {
      const sorted = [...getClubsInLeague(lg.id)].sort((a, b) => a.prestige - b.prestige);
      for (const c of sorted.slice(0, 5)) {
        if (!candidatePool.some((p) => p.club.id === c.id)) {
          candidatePool.push({ club: c, league: lg });
        }
      }
    }
  }

  // Decide 1 or 2 offers (strong pre-season unlocks 2 offers)
  const wantTwoOffers =
    ps.scoutScore >= 52 || ps.matchesPlayed >= 1 || sharpness >= 56;
  const targetCount = wantTwoOffers && candidatePool.length >= 2 ? 2 : 1;

  // Higher scoutScore allows slightly higher mid-tier Tier2 clubs within pool
  const scoredPool = [...candidatePool].sort((a, b) => {
    const idealPrestige = 55 + (ps.scoutScore - 45) * 0.2 + (avgTrialRating - 6.6) * 4;
    const da = Math.abs(a.club.prestige - idealPrestige) + Math.random() * 4;
    const db = Math.abs(b.club.prestige - idealPrestige) + Math.random() * 4;
    return da - db;
  });

  const picked = scoredPool.slice(0, targetCount);
  const standoutPreSeason =
    avgTrialRating >= 7.5 && sharpness >= 75 && ps.scoutScore >= 72;

  return picked.map(({ club, league }, idx) => {
    // First pro contract is strictly Reserve or Rotation (only Rotation for standout pre-season!)
    const initialRole: SquadRole = standoutPreSeason && idx === 0 ? 'Rotation' : 'Reserve';
    const leagueTotalMatches = getLeagueTotalMatches(league.id);
    const annualWageScale = Math.max(0.75, Math.min(1.0, 26 / leagueTotalMatches));
    const perfMult = 0.85 + clamp((ps.scoutScore - 45) * 0.005, 0, 0.25);
    const roleMult = initialRole === 'Rotation' ? 0.88 : 0.72;
    const wageWeekly = Math.max(
      750,
      Math.round((league.avgWeeklyWage * club.wageBudgetTier * roleMult * annualWageScale * perfMult) / 50) * 50
    );
    const appearanceBonus = Math.max(100, Math.round((wageWeekly * 0.12) / 50) * 50);
    const goalBonus = Math.max(150, Math.round((wageWeekly * 0.18) / 50) * 50);
    const contractYears = initialRole === 'Rotation' ? 2 : 1;
    const releaseClause = Math.max(50000, Math.round((wageWeekly * 52 * 4.0) / 1000) * 1000);
    const signingBonus = Math.round((wageWeekly * (initialRole === 'Rotation' ? 3 : 2)) / 100) * 100;

    return {
      id: `fa_offer_${club.id}_${Date.now()}_${idx}`,
      clubId: club.id,
      leagueId: league.id,
      offerType: 'transfer',
      createdSeason: 1,
      createdWeek: 1,
      wageWeekly,
      appearanceBonus,
      goalBonus,
      contractYears,
      role: initialRole,
      signingBonus,
      releaseClause,
      initialReleaseClause: releaseClause,
      transferFee: 0,
      workPermit: {
        eligible: true,
        statusLabel: 'สัญญาอาชีพฉบับแรก (Free Agent)',
        reason: `เซ็นฟรีหลังจบปรีซีซั่น (ความพร้อม ${sharpness}% · คะแนนแมวมอง ${ps.scoutScore}/100)`,
      },
      pitchNote:
        initialRole === 'Rotation'
          ? `ฟอร์มคัดตัวเข้าตา! ${club.name} ยื่นบทบาทตัวหมุนเวียนให้คุณพิสูจน์ตัวเองเพื่อแย่งตำแหน่งตัวจริง`
          : `โอกาสเซ็นสัญญาอาชีพฉบับแรกกับ ${club.name} ในฐานะตัวสำรอง — ต้องซ้อมหนักและเก็บเรตติ้งจากม้านั่งสำรองเพื่อเบียดขึ้นตัวจริง`,
      negotiationStatus: 'initial',
      negotiationRound: 1,
      clubPatience: 88,
      maxWageCeiling: Math.round((wageWeekly * 1.22) / 50) * 50,
    };
  });
}

export function advancePreSeasonWeek(save: CareerSave): CareerSave {
  if (!save.isFreeAgent) return save;
  const curPsWeek = save.preSeasonWeek ?? -3;
  if (curPsWeek >= 0) return save;

  const nextPsWeek = curPsWeek + 1; // -3 -> -2 -> -1 -> 0
  const recoveredPlayer: PlayerProfile = {
    ...save.player,
    fatigue: clamp(save.player.fatigue - 10, 0, 100),
    trainedThisWeek: false,
    matchSharpness: clamp((save.player.matchSharpness ?? 42) + 2, 0, 100),
  };

  if (nextPsWeek >= 0) {
    const tempSave: CareerSave = {
      ...save,
      preSeasonWeek: 0,
      preSeasonRoutineDoneThisWeek: false,
      player: recoveredPlayer,
      transferWindowOpen: true,
    };
    const initialOffers = generatePreSeasonContractOffers(tempSave);
    return {
      ...tempSave,
      pendingOffers: initialOffers,
      careerLogs: [
        {
          id: `ps_done_${Date.now()}`,
          season: 1,
          week: 1,
          type: 'TRANSFER' as const,
          text: `จบช่วงปรีซีซั่น 3 สัปดาห์! ได้รับข้อเสนอสัญญาอาชีพฉบับแรก ${initialOffers.length} สโมสร (${initialOffers
            .map((o) => getClubById(o.clubId).name)
            .join(', ')})`,
        },
        ...save.careerLogs,
      ].slice(0, 60),
    };
  }

  return {
    ...save,
    preSeasonWeek: nextPsWeek,
    preSeasonRoutineDoneThisWeek: false,
    player: recoveredPlayer,
  };
}

function tickWeeklyStaffAndAssets(
  player: PlayerProfile,
  season: number,
  week: number,
  maxReputationCap = 100
): { nextPlayer: PlayerProfile; logs: CareerLogEntry[] } {
  const logs: CareerLogEntry[] = [];
  const nextStaff: PersonalStaffContract[] = [];
  for (const staff of player.personalStaff || []) {
    const rem = staff.remainingWeeks - 1;
    if (rem > 0) {
      nextStaff.push({ ...staff, remainingWeeks: rem });
    } else {
      logs.push({
        id: `staff_exp_${staff.id}_${Date.now()}`,
        season,
        week,
        type: 'TRAINING',
        text: `สัญญาทีมงานส่วนตัว "${staff.name}" สิ้นสุดลงแล้ว (สามารถต่อสัญญาได้ที่เมนูไลฟ์สไตล์)`,
      });
    }
  }
  const nextLongevity: ActiveLongevityProgram[] = [];
  for (const prog of player.longevityPrograms || []) {
    const rem = prog.remainingWeeks - 1;
    if (rem > 0) {
      nextLongevity.push({ ...prog, remainingWeeks: rem });
    } else {
      logs.push({
        id: `long_exp_${prog.id}_${Date.now()}`,
        season,
        week,
        type: 'TRAINING',
        text: `โปรแกรมเวชศาสตร์การกีฬา "${prog.name}" ครบกำหนดแล้ว (ต่ออายุได้ในหมวดเวชศาสตร์ฯ)`,
      });
    }
  }
  const repBonus = getWeeklyAssetReputationBonus(player);
  const repCeiling = Math.max(player.reputation ?? 10, maxReputationCap);
  const nextRep =
    repBonus > 0 ? clamp((player.reputation ?? 10) + repBonus, 0, repCeiling) : player.reputation;
  const hasVillaAsset = (player.ownedAssets || []).some((a) => a.tier === 'villa');
  const teamRes = hasVillaAsset ? applyTeammateRelationChange(player, 1) : null;
  return {
    nextPlayer: {
      ...player,
      personalStaff: nextStaff,
      longevityPrograms: nextLongevity,
      reputation: nextRep,
      teammateRelation: teamRes ? teamRes.nextValue : player.teammateRelation,
      seasonTeammateRelationGain: teamRes
        ? teamRes.nextSeasonGain
        : player.seasonTeammateRelationGain,
    },
    logs,
  };
}

function advanceCalendar(rawSave: CareerSave): CareerSave {
  const repCapInfo = getReputationCap(rawSave);
  const sponsorTick = applySponsorWeeklyTick(rawSave, repCapInfo.maxReputation);
  const save = sponsorTick.nextSave;
  const { nextPlayer: rawTickedPlayer, logs: weeklyLogs } = tickWeeklyStaffAndAssets(
    save.player,
    save.season,
    save.week,
    repCapInfo.maxReputation
  );
  const longevitySummary = getLongevitySummary(rawTickedPlayer);
  const primeRecoveryDrop =
    rawTickedPlayer.age >= 23 && rawTickedPlayer.age <= 29
      ? 3
      : rawTickedPlayer.age >= 33
      ? 1
      : 2;
  const hasPoolHouseRecovery = (rawTickedPlayer.ownedAssets || []).some(
    (a) => a.tier === 'pool_house' || a.tier === 'villa'
  );
  const weeklyRecoveryTotal =
    primeRecoveryDrop + (hasPoolHouseRecovery ? 2 : 0) + longevitySummary.weeklyRecoveryBonus;
  const tickedPlayer: PlayerProfile =
    rawTickedPlayer.injuryWeeks === 0
      ? {
          ...rawTickedPlayer,
          fatigue: clamp(rawTickedPlayer.fatigue - weeklyRecoveryTotal, 0, 100),
        }
      : rawTickedPlayer;
  const totalWeeks = Math.max(
    getLeagueTotalMatches(save.contract.leagueId),
    save.totalWeeksInSeason || 30
  );
  const nextWeek = save.week + 1;
  if (nextWeek > save.totalWeeksInSeason) {
    const standings = save.standingsByLeague[save.contract.leagueId] || [];
    const championId = standings[0]?.clubId;
    const resolvedClubId = resolveClubId(save.contract.clubId);
    const rankIdx = standings.findIndex((row) => resolveClubId(row.clubId) === resolvedClubId);
    const leagueRank = rankIdx >= 0 ? rankIdx + 1 : 1;
    const wonTitle = championId ? resolveClubId(championId) === resolvedClubId : false;
    const nextAge = tickedPlayer.age + 1;
    const nextYearsLeft = Math.max(0, save.contract.yearsLeft - 1);
    const nextSeasonTotalWeeks = getLeagueTotalMatches(save.contract.leagueId);

    const seasonRatings = tickedPlayer.seasonRatings ?? [];
    const seasonAvgRating =
      seasonRatings.length > 0
        ? Number((seasonRatings.reduce((a, b) => a + b, 0) / seasonRatings.length).toFixed(2))
        : 0;

    const finishedEuro = finalizeEuropeanSeasonAtYearEnd(
      save.europeanCompetitions,
      save.season,
      save.standingsByLeague,
      totalWeeks
    );

    const awardsCeremony = buildSeasonAwardsCeremony({
      save,
      tickedPlayer,
      standings,
      finishedEuro,
      leagueRank,
      wonTitle,
      seasonAvgRating,
    });

    const seasonRecord: SeasonSummaryRecord = {
      season: save.season,
      clubId: resolvedClubId,
      leagueId: save.contract.leagueId,
      apps: tickedPlayer.seasonApps,
      goals: tickedPlayer.seasonGoals,
      assists: tickedPlayer.seasonAssists,
      motm: tickedPlayer.seasonMotm ?? 0,
      avgRating: seasonAvgRating,
      leagueRank,
      wonTitle,
      awardsWon: awardsCeremony.userWonAwardIds,
    };

    const logs = [...weeklyLogs, ...save.careerLogs];
    if (nextYearsLeft === 0) {
      logs.unshift({
        id: `contract_ext_${save.season}_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TRANSFER',
        text: `สัญญาเดิมครบกำหนด สโมสร ${getClubById(save.contract.clubId).name} ใช้ออปชันขยายสัญญาต่ออัตโนมัติอีก 1 ปี`,
      });
    }
    if (wonTitle) {
      logs.unshift({
        id: `trophy_${save.season}_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TROPHY',
        text: `คว้าแชมป์ ${getLeagueById(save.contract.leagueId).name} ร่วมกับ ${getClubById(save.contract.clubId).name}!`,
      });
    }

    // Age Curve Season-End Progression & Decline
    let agedStats: PlayerStats = { ...tickedPlayer.stats };
    const fitnessCoachProtected = hasActiveFitnessCoach(tickedPlayer);
    const endSeasonLongevity = getLongevitySummary(tickedPlayer);
    if (nextAge >= 30) {
      const rawPaceDrop = nextAge >= 36 ? 3 : nextAge >= 33 ? 2 : 1;
      const rawDribDrop = nextAge >= 36 ? 2 : 1;
      const rawPhysDrop = nextAge >= 36 ? 2 : 1;

      const totalShield =
        (fitnessCoachProtected ? 1 : 0) + endSeasonLongevity.declineShieldPoints;
      const paceDrop = Math.max(0, rawPaceDrop - Math.ceil(totalShield * 0.5));
      const dribDrop = Math.max(0, rawDribDrop - Math.floor((totalShield + 1) * 0.4));
      const physDrop = Math.max(0, rawPhysDrop - Math.floor(totalShield * 0.5));
      const passingGain = tickedPlayer.seasonApps >= 8 && agedStats.passing < 97 ? 1 : 0;

      agedStats = {
        ...agedStats,
        pace: clamp(agedStats.pace - paceDrop, 35, 99),
        dribbling: clamp(agedStats.dribbling - dribDrop, 40, 99),
        physical: clamp(agedStats.physical - physDrop, 38, 99),
        passing: clamp(agedStats.passing + passingGain, 35, 99),
      };

      const ageSummaryParts: string[] = [];
      if (paceDrop > 0) ageSummaryParts.push(`PAC -${paceDrop}`);
      if (dribDrop > 0) ageSummaryParts.push(`DRI -${dribDrop}`);
      if (physDrop > 0) ageSummaryParts.push(`PHY -${physDrop}`);
      if (passingGain > 0) ageSummaryParts.push(`PAS +${passingGain} (ความเก๋า)`);
      if (totalShield > 0) ageSummaryParts.push('เวชศาสตร์การกีฬา/โค้ชช่วยชะลอพลังตก');
      if (ageSummaryParts.length > 0) {
        logs.unshift({
          id: `age_curve_${save.season}_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'TRAINING',
          text: `ช่วงอายุ ${nextAge} ปี (วิวัฒนาการตามวัย): ${ageSummaryParts.join(' · ')}`,
        });
      }
    }
    const agedOvr = calculateOvr(agedStats, tickedPlayer.primaryPos);
    const updatedPeakOvr = Math.max(tickedPlayer.peakOvr ?? tickedPlayer.ovr, agedOvr);

    const maxPlayingAge = getPlayerMaxPlayingAge(tickedPlayer);
    const retiringNow = Boolean(save.retireAtSeasonEnd || nextAge >= maxPlayingAge);
    const pendingRetirement = retiringNow
      ? {
          forcedByMaxAge: nextAge >= maxPlayingAge && !save.retireAtSeasonEnd,
          finalSeason: save.season,
          retiredAge: nextAge,
        }
      : null;
    if (retiringNow) {
      logs.unshift({
        id: `retire_pending_${save.season}_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TROPHY',
        text:
          nextAge >= maxPlayingAge && !save.retireAtSeasonEnd
            ? `ปิดฉากเส้นทางลูกหนังอาชีพอย่างสมเกียรติในวัย ${nextAge} ปี!`
            : `ปิดฉากฤดูกาลอำลาสนามอย่างยิ่งใหญ่ตามที่ประกาศไว้ในวัย ${nextAge} ปี!`,
      });
    }

    const nextSeasonEuro = createEuropeanSeasonState(
      save.season + 1,
      save.standingsByLeague,
      nextSeasonTotalWeeks,
      {
        prevChampionsWinnerId: finishedEuro.championsCup.championClubId,
        prevEuropaWinnerId: finishedEuro.europaCup.championClubId,
      }
    );

    const inNextChampions = tournamentContainsClub(nextSeasonEuro.championsCup, resolvedClubId);
    const inNextEuropa = tournamentContainsClub(nextSeasonEuro.europaCup, resolvedClubId);
    let euroQualNote: string | null = null;
    if (inNextChampions) {
      euroQualNote = `${getClubById(resolvedClubId).name} คว้าตั๋วลุยศึก European Champions Cup ฤดูกาลที่ ${save.season + 1}!`;
      logs.unshift({
        id: `euro_q_${save.season + 1}_${Date.now()}`,
        season: save.season + 1,
        week: 1,
        type: 'EURO',
        text: euroQualNote,
      });
    } else if (inNextEuropa) {
      euroQualNote = `${getClubById(resolvedClubId).name} ได้สิทธิ์ลงแข่งขัน European Europa Cup ฤดูกาลที่ ${save.season + 1}!`;
      logs.unshift({
        id: `euro_q_${save.season + 1}_${Date.now()}`,
        season: save.season + 1,
        week: 1,
        type: 'EURO',
        text: euroQualNote,
      });
    }

    const updatedCareerRival = save.careerRival
      ? advanceCareerRivalSeasonEnd(
          save.careerRival,
          save.season,
          nextAge,
          save.standingsByLeague,
          awardsCeremony.userWonAwardIds
        )
      : generateCareerRival(
          { ...tickedPlayer, age: nextAge },
          save.contract,
          save.season + 1
        );

    const seasonResetFatigue = nextAge >= 23 && nextAge <= 29 ? 5 : 8;

    const updatedSave: CareerSave = {
      ...save,
      season: retiringNow ? save.season : save.season + 1,
      week: retiringNow ? save.totalWeeksInSeason : 1,
      totalWeeksInSeason: nextSeasonTotalWeeks,
      transferWindowOpen: !retiringNow,
      player: {
        ...tickedPlayer,
        age: nextAge,
        stats: agedStats,
        ovr: agedOvr,
        peakOvr: updatedPeakOvr,
        fatigue: seasonResetFatigue,
        careerTrophies: tickedPlayer.careerTrophies + (wonTitle ? 1 : 0),
        seasonApps: 0,
        seasonGoals: 0,
        seasonAssists: 0,
        seasonMotm: 0,
        seasonRatings: [],
        seasonTeammateRelationGain: retiringNow ? tickedPlayer.seasonTeammateRelationGain : 0,
      },
      contract: {
        ...save.contract,
        yearsLeft: nextYearsLeft === 0 ? 1 : nextYearsLeft,
        seasonsAtCurrentClub: (save.contract.seasonsAtCurrentClub ?? 0) + 1,
      },
      standingsByLeague: createInitialStandings(),
      careerLogs: logs.slice(0, 60),
      weeklyBondUsed: false,
      seasonHistory: [seasonRecord, ...(save.seasonHistory ?? [])],
      europeanCompetitions: nextSeasonEuro,
      pendingEuropeanMatch: null,
      europeanQualificationNote: retiringNow ? null : euroQualNote,
      pendingAwardsCeremony: awardsCeremony,
      careerRival: updatedCareerRival,
      retireAtSeasonEnd: false,
      pendingRetirement,
    };
    let seasonEndSave: CareerSave = updatedSave;
    const prevClubStats = getClubCareerStats(seasonEndSave, resolvedClubId);
    const nextSeasonNumForClub = retiringNow ? save.season : save.season + 1;
    const nextClubStatsMap: Record<string, ClubCareerStats> = {
      ...(seasonEndSave.clubStatsByClub ?? {}),
      [resolvedClubId]: {
        ...prevClubStats,
        titlesWon: prevClubStats.titlesWon + (wonTitle ? 1 : 0),
        currentSeasonNumber: nextSeasonNumForClub,
        currentSeasonApps: retiringNow ? prevClubStats.currentSeasonApps : 0,
        currentSeasonGoals: retiringNow ? prevClubStats.currentSeasonGoals : 0,
        currentSeasonAssists: retiringNow ? prevClubStats.currentSeasonAssists : 0,
      },
    };
    seasonEndSave = {
      ...seasonEndSave,
      clubStatsByClub: nextClubStatsMap,
    };
    let seasonTitleSponsorBonus = 0;
    if (wonTitle) {
      const titleRes = applySponsorTitleBonus(
        seasonEndSave,
        getLeagueById(save.contract.leagueId).name
      );
      seasonEndSave = titleRes.nextSave;
      seasonTitleSponsorBonus = titleRes.titleBonusPaid;
    }

    if (
      seasonEndSave.lastMatch &&
      (sponsorTick.weeklyRetainerPaid > 0 ||
        sponsorTick.weeklyRepGain > 0 ||
        seasonTitleSponsorBonus > 0)
    ) {
      seasonEndSave = {
        ...seasonEndSave,
        lastMatch: {
          ...seasonEndSave.lastMatch,
          sponsorReport: {
            weeklyRetainerPaid: sponsorTick.weeklyRetainerPaid,
            weeklyRepGain: sponsorTick.weeklyRepGain,
            goalBonusPaid: 0,
            assistBonusPaid: 0,
            cleanSheetBonusPaid: 0,
            motmBonusPaid: 0,
            titleBonusPaid: seasonTitleSponsorBonus,
            totalCashEarned: sponsorTick.weeklyRetainerPaid + seasonTitleSponsorBonus,
            warningsIssued: [],
            terminatedBrands: [],
          },
        },
      };
    }

    if (!retiringNow && save.contract.loanFromClubId) {
      const parentClubId = resolveClubId(save.contract.loanFromClubId);
      const loanClub = getClubById(resolvedClubId);
      const parentClub = getClubById(parentClubId);
      const parentLeague = getLeagueById(parentClub.leagueId);
      if (parentClub.id !== loanClub.id) {
        const parentWeeks = getLeagueTotalMatches(parentLeague.id);
        const parentStarterChance = calculateStartingChance(
          agedOvr,
          parentClub.prestige,
          seasonEndSave.contract.role,
          80
        );
        const returnedPlayer: PlayerProfile = {
          ...seasonEndSave.player,
          avatar: {
            ...seasonEndSave.player.avatar,
            kitPrimary: parentClub.primaryColor,
            kitSecondary: parentClub.secondaryColor,
            kitPattern: parentClub.kitPattern,
          },
        };
        const parentClubsMap = { ...(seasonEndSave.clubStatsByClub ?? {}) };
        if (!parentClubsMap[parentClub.id]) {
          parentClubsMap[parentClub.id] = createEmptyClubCareerStats(parentClub.id, nextSeasonNumForClub);
        }
        const parentRecordsMap = { ...(seasonEndSave.clubRecordsByClub ?? {}) };
        if (!parentRecordsMap[parentClub.id]) {
          parentRecordsMap[parentClub.id] = generateClubRecordBook(parentClub.id, returnedPlayer.name);
        }
        seasonEndSave = {
          ...seasonEndSave,
          totalWeeksInSeason: parentWeeks,
          player: returnedPlayer,
          contract: {
            ...seasonEndSave.contract,
            clubId: parentClub.id,
            leagueId: parentLeague.id,
            yearsLeft: Math.max(1, seasonEndSave.contract.yearsLeft),
            loanFromClubId: null,
          },
          clubSquad: generateClubSquad(parentClub.id, returnedPlayer, parentStarterChance),
          clubStatsByClub: parentClubsMap,
          clubRecordsByClub: parentRecordsMap,
          careerLogs: [
            {
              id: `loan_ret_${save.season}_${Date.now()}`,
              season: nextSeasonNumForClub,
              week: 1,
              type: 'TRANSFER' as const,
              text: `หมดสัญญายืมตัวกับ ${loanClub.name} — เดินทางกลับสู่ต้นสังกัด ${parentClub.name} (${parentLeague.name}) พร้อมประสบการณ์ลงสนาม`,
            },
            ...seasonEndSave.careerLogs,
          ].slice(0, 60),
        };
      } else {
        seasonEndSave = {
          ...seasonEndSave,
          contract: {
            ...seasonEndSave.contract,
            loanFromClubId: null,
          },
        };
      }
    }

    const seasonEndWindowStatus = getTransferWindowStatus(seasonEndSave, { isSeasonEnd: true });
    seasonEndSave.transferWindowOpen = !retiringNow && seasonEndWindowStatus.isWindowOpen;

    let summerOffers: TransferOffer[] = [];
    if (
      !retiringNow &&
      seasonEndWindowStatus.canReceiveOffers &&
      Math.random() < getWeeklyOfferSpawnChance(seasonEndSave)
    ) {
      summerOffers = generateTransferOffers(seasonEndSave, save.contract.requestReason, {
        isSeasonEnd: true,
        maxCount: 2,
      });
    }

    if (!retiringNow && nextYearsLeft <= 1) {
      const renewalOffer = buildCurrentClubRenewalOffer(seasonEndSave);
      seasonEndSave.pendingOffers = [renewalOffer, ...summerOffers];
    } else {
      seasonEndSave.pendingOffers = summerOffers;
    }
    if (retiringNow) {
      seasonEndSave = processMonthlyInvestmentTick(seasonEndSave, {
        completedSeason: save.season,
        completedWeek: save.week,
        isSeasonEnd: true,
        retiringNow: true,
      });
      seasonEndSave = refreshWeeklyOffPitchEvents(seasonEndSave);
      return evaluateCareerMilestones(seasonEndSave);
    }
    const withIntl = evaluateNationalTeamCallup(
      seasonEndSave,
      'season_end',
      seasonAvgRating
    );
    const withMarket = evaluateCaptaincyAppointment(
      evaluateTransferMarketActivity(
        evaluateCareerMilestones(withIntl),
        { lateSeason: true, endOfSeason: true, skipOfferRoll: true }
      )
    );
    const withInvestments = processMonthlyInvestmentTick(withMarket, {
      completedSeason: save.season,
      completedWeek: save.week,
      isSeasonEnd: true,
      retiringNow: false,
    });
    return refreshWeeklyOffPitchEvents(withInvestments);
  }

  const nextStateForWindow: CareerSave = {
    ...save,
    player: tickedPlayer,
    week: nextWeek,
  };
  const windowStatus = getTransferWindowStatus(nextStateForWindow);
  const windowOpen = windowStatus.isWindowOpen;

  let offers = (save.pendingOffers || []).filter((o) => windowOpen || Boolean(o.isRenewal));
  if (windowStatus.canReceiveOffers) {
    const existingExternal = offers.filter((o) => !o.isRenewal);
    const maxExternalOffers = save.personalAgent?.tier === 'super_agent' ? 5 : 4;
    if (
      existingExternal.length < maxExternalOffers &&
      Math.random() < getWeeklyOfferSpawnChance(nextStateForWindow)
    ) {
      const freshOffers = generateTransferOffers(
        { ...nextStateForWindow, transferWindowOpen: true },
        save.contract.requestReason,
        { maxCount: Math.min(2, maxExternalOffers - existingExternal.length) }
      );
      const existingClubIds = new Set(offers.map((o) => resolveClubId(o.clubId)));
      const uniqueFresh = freshOffers.filter((o) => !existingClubIds.has(resolveClubId(o.clubId)));
      if (uniqueFresh.length > 0) {
        offers = [...uniqueFresh, ...offers];
      }
    }
  }

  const nextSaveBase: CareerSave = {
    ...save,
    player: tickedPlayer,
    week: nextWeek,
    transferWindowOpen: windowOpen,
    pendingOffers: offers,
    weeklyBondUsed: false,
    careerLogs: weeklyLogs.length > 0 ? [...weeklyLogs, ...save.careerLogs].slice(0, 60) : save.careerLogs,
  };

  let withEvents: CareerSave = {
    ...nextSaveBase,
    lastMatch:
      nextSaveBase.lastMatch &&
      (sponsorTick.weeklyRetainerPaid > 0 || sponsorTick.weeklyRepGain > 0)
        ? {
            ...nextSaveBase.lastMatch,
            sponsorReport: {
              weeklyRetainerPaid: sponsorTick.weeklyRetainerPaid,
              weeklyRepGain: sponsorTick.weeklyRepGain,
              goalBonusPaid: 0,
              assistBonusPaid: 0,
              cleanSheetBonusPaid: 0,
              motmBonusPaid: 0,
              titleBonusPaid: 0,
              totalCashEarned: sponsorTick.weeklyRetainerPaid,
              warningsIssued: [],
              terminatedBrands: [],
            },
          }
        : nextSaveBase.lastMatch,
  };

  withEvents = syncEuropeanCompetitionsToWeek(withEvents, nextWeek);

  const breakWeeks = getInternationalBreakWeeks(totalWeeks);
  if (breakWeeks.includes(nextWeek)) {
    withEvents = evaluateNationalTeamCallup(withEvents, 'break');
  }
  withEvents = processMonthlyInvestmentTick(withEvents, {
    completedSeason: save.season,
    completedWeek: save.week,
    isSeasonEnd: false,
    retiringNow: false,
  });
  return refreshWeeklyOffPitchEvents(withEvents);
}

type OffPitchContextTag = 'general' | 'national_duty' | 'transfer_rumors' | 'hot_form';

interface OffPitchTemplateContext {
  clubName: string;
  ovr: number;
  wageWeekly: number;
  yearsLeft: number;
  fatigue: number;
  agentName?: string;
  sponsorBrandName?: string;
  hasRumorOrOffer: boolean;
  lastMatchLost: boolean;
  isUserCaptain?: boolean;
  isNationalDuty: boolean;
  nationalTeamName?: string;
  intlTournamentName?: string;
  nextIntlOpponentName?: string;
  hasTransferRumors: boolean;
  isTransferWindowOpen: boolean;
  rumorClubName?: string;
  isHotForm: boolean;
  recentGoals: number;
  lastRating: number;
  lastMotm: boolean;
  morale: number;
  reputation: number;
  playerAge: number;
  careerApps: number;
  attackerMate?: SquadTeammate;
  youthMate?: SquadTeammate;
  captainMate?: SquadTeammate;
  peerMate?: SquadTeammate;
  rivalMate?: SquadTeammate;
}

interface OffPitchTemplate {
  key: string;
  category: OffPitchEventCategory;
  sceneVariant: OffPitchSceneVariant;
  contextTag?: OffPitchContextTag;
  isEligible?: (ctx: OffPitchTemplateContext) => boolean;
  title: string;
  getTargetTeammate?: (ctx: OffPitchTemplateContext) => SquadTeammate | undefined;
  buildDescription: (ctx: OffPitchTemplateContext) => string;
  buildOptions: (ctx: OffPitchTemplateContext) => OffPitchOption[];
}

const OFF_PITCH_TEMPLATES: OffPitchTemplate[] = [
  {
    key: 'nightclub_party',
    category: 'LIFESTYLE',
    sceneVariant: 'nightclub',
    title: 'เพื่อนร่วมทีมชวนไปปาร์ตี้กลางคืนสุดเหวี่ยง',
    getTargetTeammate: (ctx) => ctx.peerMate,
    buildDescription: ({ clubName, peerMate }) =>
      peerMate
        ? `"${peerMate.name}" (${peerMate.position}) ชวนคุณไปเปิดโต๊ะที่ไนต์คลับชื่อดังใจกลางเมืองคืนนี้ แม้ ${clubName} จะมีโปรแกรมซ้อมเช้าวันรุ่งขึ้นรออยู่ก็ตาม`
        : `กลุ่มแข้งในทีม ${clubName} ชวนคุณออกไปปาร์ตี้ที่ไนต์คลับหรูกลางดึก แม้จะมีโปรแกรมซ้อมหนักรออยู่ในตอนเช้า`,
    buildOptions: ({ peerMate, wageWeekly }) => {
      const mateLabel = peerMate ? peerMate.name : 'เพื่อนร่วมทีม';
      const fineAmount = Math.max(850, Math.round((wageWeekly * 0.55) / 50) * 50);
      return [
        {
          id: 'go_party',
          label: `ตอบตกลงไปปาร์ตี้สุดเหวี่ยงกับ ${mateLabel}`,
          effectHint:
            'ได้ใจเพื่อนร่วมทีมอย่างมากและผ่อนคลายความเครียด แต่ร่างกายจะล้าสะสมหนักและเสี่ยงถูกปาปารัซซีแอบถ่ายจนโดนลงโทษทางวินัย',
          moraleDelta: 2,
          fatigueDelta: 25,
          teammateDelta: 4,
          bondDelta: 7,
          managerDelta: -1,
          boardDelta: 0,
          reputationDelta: 1,
          riskChance: 0.3,
          riskOutcome: {
            moraleDelta: -2,
            managerDelta: -5,
            boardDelta: -3,
            reputationDelta: -4,
            moneyDelta: -fineAmount,
            resultText: `ช็อก! ปาปารัซซีแอบถ่ายภาพคุณหน้าไนต์คลับตอนตี 3 ลงหน้าหนึ่ง โค้ชเดือดจัดหักคะแนนวินัยและสโมสรสั่งปรับเงินทันที แม้จะสนิทกับ ${mateLabel} มากขึ้นก็ตาม`,
          },
          resultText: `คุณสนุกสุดเหวี่ยงกับ ${mateLabel} และกลุ่มแข้งในทีมจนสนิทกันมากขึ้น แต่เช้าวันต่อมาร่างกายหนักอึ้งและอ่อนล้าอย่างเห็นได้ชัด`,
        },
        {
          id: 'skip_party',
          label: 'ปฏิเสธคำชวนและเลือกพักผ่อนอยู่บ้าน',
          effectHint:
            'ช่วยฟื้นฟูความสดชื่นของร่างกายและแสดงความเป็นมืออาชีพต่อโค้ช แต่อาจดูห่างเหินกับกลุ่มเพื่อนในทีม',
          moraleDelta: 0,
          fatigueDelta: -6,
          teammateDelta: -2,
          bondDelta: -3,
          managerDelta: 2,
          boardDelta: 1,
          reputationDelta: 0,
          resultText: `คุณเลือกนอนพักเต็มอิ่มปล่อยให้ ${mateLabel} ไปสังสรรค์กันเอง ร่างกายฟิตพร้อมซ้อมเช้าวันรุ่งขึ้น`,
        },
      ];
    },
  },
  {
    key: 'senior_spot_drama',
    category: 'TEAMMATE',
    sceneVariant: 'locker_room',
    title: 'ดราม่าแย่งตำแหน่งตัวจริงกับรุ่นพี่ในทีม',
    getTargetTeammate: (ctx) => ctx.rivalMate,
    buildDescription: ({ clubName, rivalMate }) =>
      rivalMate
        ? `ความตึงเครียดในห้องแต่งตัว ${clubName} ปะทุขึ้นเมื่อรุ่นพี่ร่วมตำแหน่ง "${rivalMate.name}" (OVR ${rivalMate.ovr}) พูดจาข่มและกดดันให้คุณหลีกทางให้เขาลงตัวจริง`
        : `บรรยากาศในห้องแต่งตัว ${clubName} คุกรุ่น เมื่อแข้งรุ่นพี่ร่วมตำแหน่งส่งสัญญาณไม่พอใจที่โค้ชเริ่มให้โอกาสคุณเบียดแย่งตัวจริง`,
    buildOptions: ({ rivalMate }) => {
      const mateLabel = rivalMate ? rivalMate.name : 'รุ่นพี่ร่วมทีม';
      return [
        {
          id: 'defer_senior',
          label: `ยอมอ่อนข้อให้เกียรติ ${mateLabel} เพื่อรักษาความสงบในทีม`,
          effectHint:
            'ช่วยลดแรงเสียดทานในห้องแต่งตัวและได้ภาพลักษณ์คนนอบน้อม แต่ความเชื่อมั่นในตัวเองจะลดลง',
          moraleDelta: -3,
          fatigueDelta: 0,
          teammateDelta: 3,
          bondDelta: 4,
          managerDelta: 1,
          boardDelta: 0,
          reputationDelta: -1,
          resultText: `คุณยอมถอยหนึ่งก้าวเพื่อไม่ให้เกิดรอยร้าวกับ ${mateLabel} บรรยากาศทีมสงบลง แต่ในใจคุณรู้สึกอึดอัดไม่น้อย`,
        },
        {
          id: 'challenge_spot',
          label: 'ยืนหยัดท้าชนตรงๆ ให้ผลงานในสนามเป็นคนตัดสิน',
          effectHint:
            'ปลุกไฟนักสู้และความมั่นใจเต็มเปี่ยม แต่เสี่ยงทำให้ห้องแต่งตัวแตกคอและสายตาสตาฟฟ์ตึงเครียด',
          moraleDelta: 3,
          fatigueDelta: 2,
          teammateDelta: -4,
          bondDelta: -7,
          managerDelta: -2,
          boardDelta: 0,
          reputationDelta: 2,
          resultText: `คุณตอบโต้ ${mateLabel} อย่างไม่เกรงกลัว ทำให้ห้องแต่งตัวแบ่งฝักฝ่ายเล็กน้อย แต่ทุกคนเห็นความมุ่งมั่นไม่ยอมคนของคุณ`,
        },
      ];
    },
  },
  {
    key: 'agent_contract_leak',
    category: 'MEDIA',
    sceneVariant: 'press_social',
    title: 'เอเย่นต์ยุให้ปล่อยข่าวกดดันสัญญาใหม่',
    buildDescription: ({ clubName, agentName, yearsLeft }) =>
      `${agentName ? `เอเย่นต์ส่วนตัว "${agentName}"` : 'เอเย่นต์ส่วนตัว'} โทรมาแนะนำให้ปล่อยข่าวลือว่ามีสโมสรอื่นพร้อมทุ่มค่าเหนื่อยก้อนโต เพื่อบีบให้บอร์ด ${clubName} รีบต่อสัญญาใหม่${yearsLeft <= 1 ? 'ก่อนสัญญาปัจจุบันจะหมดลง' : ''}`,
    buildOptions: ({ clubName }) => [
      {
        id: 'leak_pressure',
        label: 'ไฟเขียวให้เอเย่นต์ปล่อยข่าวลือกดดันสโมสร',
        effectHint:
          'อาจช่วยเพิ่มกระแสความสนใจในตลาดและปลุกความคึกคักส่วนตัว แต่เสี่ยงทำให้บอร์ดบริหารและโค้ชไม่พอใจอย่างหนักหากถูกจับได้',
        moraleDelta: 2,
        fatigueDelta: 1,
        teammateDelta: -1,
        managerDelta: -3,
        boardDelta: -4,
        reputationDelta: 2,
        riskChance: 0.35,
        riskOutcome: {
          moraleDelta: -2,
          managerDelta: -2,
          boardDelta: -4,
          reputationDelta: -3,
          resultText: `นักข่าววงในแฉว่าเป็นแผนปั่นกระแสของเอเย่นต์คุณเอง! บอร์ดบริหาร ${clubName} โกรธจัดและมองว่าคุณไม่ให้เกียรติสโมสร`,
        },
        resultText: `ชื่อของคุณกลายเป็นประเด็นร้อนในหน้าข่าวซื้อขายทันที แต่ผู้บริหารและกุนซือดูมีท่าทีเย็นชาลงอย่างชัดเจน`,
      },
      {
        id: 'silence_agent',
        label: 'สั่งเบรกเอเย่นต์และยืนยันขอโฟกัสในสนามก่อน',
        effectHint:
          'ได้รับความไว้วางใจจากบอร์ดบริหารและผู้จัดการทีม แต่อาจเสียโอกาสเรียกร้องอำนาจต่อรองในระยะสั้น',
        moraleDelta: -1,
        fatigueDelta: 0,
        teammateDelta: 1,
        managerDelta: 2,
        boardDelta: 3,
        reputationDelta: 0,
        resultText: `คุณปฏิเสธเกมการเมืองนอกสนาม บอร์ดบริหาร ${clubName} ชื่นชมความเป็นมืออาชีพของคุณมากขึ้น`,
      },
    ],
  },
  {
    key: 'sponsor_late_event',
    category: 'MEDIA',
    sceneVariant: 'nightclub',
    title: 'แบรนด์สปอนเซอร์เรียกร้องให้ออกอีเวนต์กะทันหัน',
    buildDescription: ({ sponsorBrandName }) =>
      `${sponsorBrandName ? `แบรนด์พาร์ตเนอร์ "${sponsorBrandName}"` : 'สปอนเซอร์สินค้าไลฟ์สไตล์'} ติดต่อด่วนขอให้คุณไปปรากฏตัวในงานเปิดตัวสินค้ารอบค่ำ ซึ่งอาจกินเวลาพักผ่อนก่อนซ้อมวันถัดไป`,
    buildOptions: ({ ovr }) => {
      const fee = Math.round((1300 + Math.max(0, ovr - 60) * 140) / 100) * 100;
      return [
        {
          id: 'attend_sponsor_event',
          label: 'รับงานออกอีเวนต์ตามคำขอของสปอนเซอร์',
          effectHint:
            'รับค่าตอบแทนพิเศษและเพิ่มกระแสนอกสนาม แต่แลกกับเวลาพักผ่อนที่หายไปและความเสี่ยงงานยืดเยื้อจนกระทบความฟิต',
          moraleDelta: 1,
          fatigueDelta: 12,
          teammateDelta: 0,
          managerDelta: -2,
          boardDelta: 1,
          reputationDelta: 3,
          moneyDelta: fee,
          riskChance: 0.28,
          riskOutcome: {
            fatigueDelta: 8,
            managerDelta: -3,
            moraleDelta: -2,
            resultText: 'งานอีเวนต์ล่าช้ากว่ากำหนดจนคุณได้เข้านอนหลังตีสอง ร่างกายอ่อนล้าหนักและโดนสตาฟฟ์โค้ชตำหนิเรื่องการจัดการเวลา',
          },
          resultText: `คุณร่วมงานอีเวนต์และถ่ายภาพโปรโมตจนเสร็จสิ้น รับค่าตอบแทนเข้ากระเป๋า แต่รู้สึกอ่อนล้ากว่าปกติเล็กน้อย`,
        },
        {
          id: 'decline_sponsor_event',
          label: 'ขอเลื่อนงานเพื่อรักษาตารางพักฟื้นของสโมสร',
          effectHint:
            'ช่วยรักษาความสดของร่างกายและสร้างความพอใจให้กุนซือ แต่ภาพลักษณ์กับฝ่ายการตลาดอาจลดลงเล็กน้อย',
          moraleDelta: -1,
          fatigueDelta: -4,
          teammateDelta: 0,
          managerDelta: 2,
          boardDelta: 0,
          reputationDelta: -2,
          resultText: 'คุณเลือกดูแลสภาพร่างกายเป็นอันดับแรก โค้ชพอใจในวินัยของคุณแม้ฝ่ายเอเจนซีจะเสียดายโอกาสโปรโมต',
        },
      ];
    },
  },
  {
    key: 'training_muscle_strain',
    category: 'FITNESS',
    sceneVariant: 'training_pitch',
    title: 'อาการตึงกล้ามเนื้อจากการฝืนซ้อมหนัก',
    buildDescription: ({ fatigue }) =>
      fatigue >= 65
        ? 'จากความล้าที่สะสมมาหลายสัปดาห์ กล้ามเนื้อต้นขาของคุณส่งสัญญาณกระตุกตึงระหว่างการซ้อมสปรินต์ช่วงท้ายเซสชัน'
        : 'ระหว่างการฝึกซ้อมสปีดความเข้มข้นสูง คุณรู้สึกเจ็บแปลบที่กล้ามเนื้อแฮมสตริงขึ้นมาอย่างกะทันหัน',
    buildOptions: () => [
      {
        id: 'push_hard_drill',
        label: 'กัดฟันฝืนซ้อมต่อจนจบเพื่อแสดงความทุ่มเท',
        effectHint:
          'อาจสร้างความประทับใจให้โค้ชและลุ้นพัฒนาความแข็งแกร่ง แต่ความล้าจะพุ่งสูงและมีความเสี่ยงบาดเจ็บจนต้องพักรักษาตัว',
        moraleDelta: 1,
        fatigueDelta: 12,
        teammateDelta: 1,
        managerDelta: 3,
        boardDelta: 0,
        reputationDelta: 1,
        bonusStat: 'physical',
        bonusStatChance: 0.24,
        riskChance: 0.35,
        riskOutcome: {
          moraleDelta: -4,
          fatigueDelta: 8,
          managerDelta: -2,
          injuryWeeksDelta: 1,
          resultText: 'แย่แล้ว! การฝืนซ้อมทำให้กล้ามเนื้อฉีกเล็กน้อย ทีมแพทย์สั่งพักรักษาอาการบาดเจ็บ 1 สัปดาห์เต็มทันที',
        },
        resultText: 'คุณกัดฟันผ่านเซสชันสุดโหดมาได้ สตาฟฟ์ชื่นชมสปิริตของคุณแม้ร่างกายจะสะสมความล้ามากขึ้น',
      },
      {
        id: 'stop_physio_early',
        label: 'หยุดซ้อมทันทีแล้วเข้าไปให้ทีมแพทย์ตรวจเช็ก',
        effectHint:
          'ช่วยคลายความล้าและลดโอกาสเจ็บหนักได้อย่างปลอดภัย แต่อาจเสียจังหวะซ้อมกับทีมเล็กน้อย',
        moraleDelta: -1,
        fatigueDelta: -8,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'ทีมกายภาพช่วยประคบเย็นและคลายกล้ามเนื้อทันเวลา ป้องกันอาการบาดเจ็บรุนแรงไว้ได้',
      },
    ],
  },
  {
    key: 'social_media_backlash',
    category: 'FANS',
    sceneVariant: 'press_social',
    title: 'กระแสดราม่าจากแฟนบอลในโซเชียลมีเดีย',
    buildDescription: ({ clubName, lastMatchLost }) =>
      lastMatchLost
        ? `หลังผลงานนัดล่าสุดของ ${clubName} ไม่เป็นใจ แฟนบอลหัวร้อนจำนวนมากพากันเข้าไปคอมเมนต์วิจารณ์ฟอร์มของคุณอย่างดุเดือดจนติดเทรนด์`
        : `คลิปจังหวะที่คุณแสดงอารมณ์หงุดหงิดระหว่างเกมถูกนำมาตัดต่อแชร์ว่อนโซเชียล พร้อมเสียงวิจารณ์จากแฟนบอลบางกลุ่ม`,
    buildOptions: () => [
      {
        id: 'clap_back_post',
        label: 'โพสต์ข้อความตอบโต้กลับอย่างดุเดือดเพื่อปกป้องตัวเอง',
        effectHint:
          'สะใจและเรียกความฮึกเหิมเฉพาะหน้า แต่เสี่ยงลามเป็นดราม่าใหญ่จนกระทบชื่อเสียงและโดนบอร์ดบริหารตำหนิ',
        moraleDelta: 2,
        fatigueDelta: 2,
        teammateDelta: 0,
        managerDelta: -2,
        boardDelta: -2,
        reputationDelta: -2,
        riskChance: 0.35,
        riskOutcome: {
          moraleDelta: -2,
          boardDelta: -3,
          managerDelta: -2,
          reputationDelta: -4,
          moneyDelta: -600,
          resultText: 'โพสต์ของคุณจุดไฟดราม่าลุกลามหนักกว่าเดิม! สโมสรต้องออกแถลงการณ์แก้เกมและสั่งปรับเงินตามกฎโซเชียลมีเดีย',
        },
        resultText: 'แฟนบอลสายฮาร์ดคอร์บางส่วนชอบความตรงไปตรงมาของคุณ แต่สื่อและผู้ใหญ่ในสโมสรมองว่าขาดวุฒิภาวะ',
      },
      {
        id: 'humble_reply',
        label: 'โพสต์ขอบคุณคำติชมและสัญญาว่าจะพิสูจน์ในสนาม',
        effectHint:
          'ช่วยกอบกู้ภาพลักษณ์และได้ใจสตาฟฟ์โค้ช แม้ต้องกล้ำกลืนความรู้สึกส่วนตัวอยู่บ้าง',
        moraleDelta: -1,
        fatigueDelta: 0,
        teammateDelta: 1,
        managerDelta: 2,
        boardDelta: 2,
        reputationDelta: 2,
        resultText: 'ท่าทีที่เป็นผู้ใหญ่ของคุณช่วยลดความร้อนแรงในโลกออนไลน์ลงได้มาก และได้รับเสียงชื่นชมจากแฟนบอลส่วนใหญ่',
      },
      {
        id: 'mute_socials',
        label: 'ปิดการแจ้งเตือนโซเชียลชั่วคราวแล้วพักผ่อนเงียบๆ',
        effectHint:
          'ช่วยรักษาสมาธิและผ่อนคลายความเครียดโดยไม่ทำให้เรื่องบานปลาย',
        moraleDelta: 1,
        fatigueDelta: -3,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: -1,
        resultText: 'คุณเลือกตัดขาดเสียงรบกวนจากโลกออนไลน์และกลับมาโฟกัสกับการเตรียมร่างกายได้อย่างสงบ',
      },
    ],
  },
  {
    key: 'secret_rival_dinner',
    category: 'MEDIA',
    sceneVariant: 'nightclub',
    title: 'นัดดินเนอร์ลับกับตัวแทนสโมสรอื่น',
    buildDescription: ({ hasRumorOrOffer, clubName }) =>
      hasRumorOrOffer
        ? `ท่ามกลางข่าวลือตลาดซื้อขาย นายหน้าฟุตบอลติดต่อเชิญคุณไปดินเนอร์แบบเป็นส่วนตัวเพื่อพูดคุยถึงอนาคตนอกสโมสร ${clubName}`
        : `ตัวแทนแมวมองจากสโมสรใหญ่แอบส่งคำเชิญผ่านคนกลาง ชวนคุณออกไปดินเนอร์คุยแนวทางในอนาคตที่ร้านอาหารหรูยามค่ำ`,
    buildOptions: ({ clubName }) => [
      {
        id: 'meet_secretly',
        label: 'แอบไปร่วมโต๊ะดินเนอร์เพื่อฟังข้อเสนอและโอกาสใหม่',
        effectHint:
          'ช่วยเพิ่มความมั่นใจและมูลค่าในตลาดของตัวเอง แต่หากถูกนักข่าวจับภาพได้อาจถูกมองว่าไม่ภักดีต่อสโมสร',
        moraleDelta: 2,
        fatigueDelta: 5,
        teammateDelta: -1,
        managerDelta: -1,
        boardDelta: -1,
        reputationDelta: 2,
        riskChance: 0.35,
        riskOutcome: {
          moraleDelta: -2,
          teammateDelta: -3,
          managerDelta: -5,
          boardDelta: -5,
          reputationDelta: -2,
          resultText: `ภาพหลุดขณะคุณเดินออกจากร้านอาหารกับนายหน้าถูกปล่อยว่อนโซเชียล! กุนซือและบอร์ดบริหาร ${clubName} ไม่พอใจอย่างรุนแรง`,
        },
        resultText: 'การพูดคุยเป็นไปอย่างราบรื่นโดยไม่มีใครรู้เห็น คุณเริ่มมองเห็นทางเลือกใหม่ในอาชีพชัดเจนขึ้น',
      },
      {
        id: 'decline_dinner',
        label: 'ปฏิเสธคำเชิญและแสดงความเคารพต่อสัญญาปัจจุบัน',
        effectHint:
          'เสริมความมั่นคงในห้องแต่งตัวและได้คะแนนความภักดีจากบอร์ดบริหารและโค้ช',
        moraleDelta: -1,
        fatigueDelta: -2,
        teammateDelta: 2,
        managerDelta: 2,
        boardDelta: 3,
        reputationDelta: 0,
        resultText: `ข่าวการปฏิเสธนัดพบลับช่วยตอกย้ำความมุ่งมั่นของคุณที่มีต่อ ${clubName} อย่างเต็มเปี่ยม`,
      },
    ],
  },
  {
    key: 'tactical_video_clash',
    category: 'COACH',
    sceneVariant: 'tactics_room',
    title: 'ถูกวิจารณ์กลางห้องประชุมวิดีโอแท็กติก',
    buildDescription: () =>
      'กุนซือเปิดคลิปจังหวะที่คุณหลุดตำแหน่งเกมรับขึ้นมาตำหนิอย่างตรงไปตรงมาต่อหน้าเพื่อนร่วมทีมทั้งห้องประชุม',
    buildOptions: () => [
      {
        id: 'accept_critique',
        label: 'ยอมรับคำตำหนิและขออยู่ศึกษาคลิปแท็กติกเพิ่มหลังเลิกประชุม',
        effectHint:
          'ได้ใจผู้จัดการทีมและมีโอกาสพัฒนาเกมรับ แต่ต้องยอมรับความกดดันและความเหนื่อยล้าจากการซ้อมวิเคราะห์เพิ่ม',
        moraleDelta: -2,
        fatigueDelta: 4,
        teammateDelta: 1,
        managerDelta: 3,
        boardDelta: 1,
        reputationDelta: 0,
        bonusStat: 'defending',
        bonusStatChance: 0.24,
        resultText: 'ความเปิดกว้างของคุณทำให้กุนซือประทับใจและยอมเปิดเผยรายละเอียดการยืนโซนให้คุณเข้าใจลึกซึ้งขึ้น',
      },
      {
        id: 'argue_tactics',
        label: 'โต้เถียงกลับว่าแท็กติกเปิดช่องให้ตัวเองต้องรับภาระมากเกินไป',
        effectHint:
          'ระบายความอัดอั้นและแสดงจุดยืนของตัวเอง แต่อาจปะทะกับผู้จัดการทีมจนความสัมพันธ์สั่นคลอน',
        moraleDelta: 2,
        fatigueDelta: 1,
        teammateDelta: 1,
        managerDelta: -3,
        boardDelta: 0,
        reputationDelta: 1,
        riskChance: 0.3,
        riskOutcome: {
          moraleDelta: -2,
          managerDelta: -4,
          boardDelta: -2,
          resultText: 'การโต้เถียงบานปลายจนโค้ชสั่งปิดประชุมกะทันหัน สถานการณ์ของคุณในการลุ้นตัวจริงสัปดาห์นี้ตกอยู่ในความเสี่ยง',
        },
        resultText: 'แม้บรรยากาศในห้องจะอึมครึม แต่เพื่อนร่วมทีมหลายคนพยักหน้าเห็นด้วยกับเหตุผลของคุณ',
      },
    ],
  },
  {
    key: 'locker_room_clique',
    category: 'TEAMMATE',
    sceneVariant: 'locker_room',
    title: 'ความขัดแย้งแบ่งกลุ่มในห้องแต่งตัว',
    getTargetTeammate: (ctx) => ctx.youthMate,
    buildDescription: ({ youthMate, clubName }) =>
      youthMate
        ? `ห้องแต่งตัวของ ${clubName} กำลังแบ่งเป็นสองขั้วระหว่างกลุ่มซีเนียร์กับกลุ่มแข้งใหม่ที่มี "${youthMate.name}" (${youthMate.position}) รวมอยู่ด้วย ทั้งสองฝ่ายต่างอยากให้คุณเลือกข้าง`
        : `ห้องแต่งตัวของ ${clubName} เริ่มเกิดรอยร้าวแบ่งเป็นกลุ่มย่อย จนบรรยากาศการซ้อมเริ่มไม่เหมือนเดิม`,
    buildOptions: ({ youthMate }) => {
      const mateLabel = youthMate ? youthMate.name : 'กลุ่มแข้งรุ่นใหม่';
      return [
        {
          id: 'mediate_peace',
          label: 'ทำตัวเป็นคนกลางนัดทั้งสองฝ่ายมาปรับความเข้าใจ',
          effectHint:
            'ช่วยประสานรอยร้าวในทีมและได้การยอมรับจากโค้ช แม้ต้องเสียเวลาพักผ่อนไปกับการเคลียร์ใจ',
          moraleDelta: -1,
          fatigueDelta: 4,
          teammateDelta: 3,
          bondDelta: 4,
          managerDelta: 2,
          boardDelta: 1,
          reputationDelta: 1,
          resultText: `การเป็นกาวใจของคุณช่วยให้บรรยากาศระหว่าง ${mateLabel} และกลุ่มรุ่นพี่คลี่คลายลงได้มาก`,
        },
        {
          id: 'side_with_clique',
          label: `เลือกเข้าข้างและสนิทสนมกับกลุ่มของ ${mateLabel} เต็มตัว`,
          effectHint:
            'สร้างสายสัมพันธ์แน่นแฟ้นกับเพื่อนสนิทเฉพาะกลุ่ม แต่อาจเสียคะแนนความนิยมในภาพรวมของทีม',
          moraleDelta: 2,
          fatigueDelta: 0,
          teammateDelta: -3,
          bondDelta: 6,
          managerDelta: -2,
          boardDelta: 0,
          reputationDelta: 0,
          resultText: `${mateLabel} และพวกซาบซึ้งที่คุณอยู่ข้างเดียวกัน แต่เสียงซุบซิบในห้องแต่งตัวกลับดังขึ้น`,
        },
      ];
    },
  },
  {
    key: 'extra_finishing_gamble',
    category: 'FITNESS',
    sceneVariant: 'training_pitch',
    title: 'เสี่ยงซ้อมยิงประตูพิเศษท่ามกลางสายฝน',
    buildDescription: () =>
      'หลังซ้อมปกติเสร็จสิ้น ฝนตกลงมาอย่างหนักจนพื้นสนามลื่น แต่คุณอยากอยู่ซ้อมยิงด้วยเท้าข้างไม่ถนัดเพิ่มอีกชั่วโมง',
    buildOptions: () => [
      {
        id: 'grind_rain_session',
        label: 'อยู่ซ้อมยิงประตูกลางสายฝนต่อให้ครบเซต',
        effectHint:
          'มีโอกาสพัฒนาความเฉียบคมในการจบสกอร์และได้ใจโค้ช แต่สนามลื่นอาจทำให้อ่อนล้าหนักหรือบาดเจ็บข้อเท้าได้',
        moraleDelta: 1,
        fatigueDelta: 13,
        teammateDelta: 1,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: 1,
        bonusStat: 'shooting',
        bonusStatChance: 0.28,
        riskChance: 0.25,
        riskOutcome: {
          moraleDelta: -3,
          fatigueDelta: 9,
          injuryWeeksDelta: 1,
          resultText: 'พื้นหญ้าที่ลื่นทำให้คุณเสียหลักข้อเท้าพลิกระหว่างยิงจังหวะสุดท้าย! ต้องพักฟื้นอาการบาดเจ็บ 1 สัปดาห์',
        },
        resultText: 'ลูกยิงของคุณทรงพลังและแม่นยำขึ้นมากหลังฝ่าสายฝนซ้อมอย่างหนัก',
      },
      {
        id: 'head_to_sauna',
        label: 'เข้าห้องสตรีมฟื้นฟูร่างกายและเก็บแรงไว้วันแข่ง',
        effectHint:
          'ช่วยคลายกล้ามเนื้อและความล้าได้อย่างดี แต่อาจพลาดโอกาสขัดเกลาทักษะเพิ่มเติม',
        moraleDelta: 1,
        fatigueDelta: -6,
        teammateDelta: 0,
        managerDelta: -1,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'คุณเลือกดูแลร่างกายให้ปลอดภัยจากอาการบาดเจ็บบนสนามลื่น เตรียมพร้อมเต็มร้อยสำหรับวันแข่ง',
      },
    ],
  },
  {
    key: 'captain_authority_test',
    category: 'COACH',
    sceneVariant: 'locker_room',
    title: 'รุ่นน้องมาซ้อมสายและขอให้ช่วยปิดบัง',
    getTargetTeammate: (ctx) => ctx.youthMate,
    buildDescription: ({ youthMate }) =>
      youthMate
        ? `ดาวรุ่ง "${youthMate.name}" (${youthMate.position}) วิ่งกระหืดกระหอบมาสายกว่ากำหนด 20 นาที และขอร้องให้คุณช่วยบอกสตาฟฟ์ว่าเขาไปเข้าห้องพยาบาลกับคุณมา`
        : 'นักเตะดาวรุ่งในทีมมาซ้อมสายและแอบกระซิบขอให้คุณช่วยออกหน้ารับแทนต่อหน้าสตาฟฟ์โค้ช',
    buildOptions: ({ youthMate }) => {
      const kidLabel = youthMate ? youthMate.name : 'รุ่นน้อง';
      return [
        {
          id: 'enforce_discipline',
          label: `ปฏิเสธคำขอและให้ ${kidLabel} ยอมรับความจริงตามระเบียบ`,
          effectHint:
            'แสดงจุดยืนเรื่องวินัยจนผู้จัดการทีมและบอร์ดไว้ใจ แต่อาจทำให้ความสัมพันธ์กับรุ่นน้องเย็นชาลง',
          moraleDelta: -1,
          fatigueDelta: 0,
          teammateDelta: -2,
          bondDelta: -5,
          managerDelta: 3,
          boardDelta: 2,
          reputationDelta: 0,
          resultText: `คุณยึดมั่นในกฎเหล็กของทีม แม้ ${kidLabel} จะไม่พอใจนัก แต่สตาฟฟ์โค้ชมองเห็นความเป็นผู้นำในตัวคุณ`,
        },
        {
          id: 'cover_teammate',
          label: `ช่วยแก้ต่างให้ ${kidLabel} รอดพ้นจากบทลงโทษครั้งนี้`,
          effectHint:
            'ซื้อใจเพื่อนร่วมทีมได้เต็มที่ แต่หากสตาฟฟ์จับได้ทีหลังความน่าเชื่อถือของคุณจะพังทลาย',
          moraleDelta: 1,
          fatigueDelta: 0,
          teammateDelta: 3,
          bondDelta: 6,
          managerDelta: -1,
          boardDelta: 0,
          reputationDelta: 0,
          riskChance: 0.28,
          riskOutcome: {
            managerDelta: -4,
            boardDelta: -2,
            moraleDelta: -2,
            resultText: `กล้องวงจรปิดลานจอดรถเปิดโปงความจริง! โค้ชเรียกคุณไปตักเตือนอย่างหนักฐานช่วย ${kidLabel} ปกปิดความผิด`,
          },
          resultText: `${kidLabel} รอดตัวไปได้หวุดหวิดและซาบซึ้งน้ำใจของคุณอย่างมาก`,
        },
      ];
    },
  },
  {
    key: 'paparazzi_luxury_clip',
    category: 'LIFESTYLE',
    sceneVariant: 'nightclub',
    title: 'โดนปาปารัซซีดักถ่ายหน้าย่านบันเทิง',
    buildDescription: () =>
      'ขณะคุณเดินออกมาจากร้านอาหารหรูช่วงดึก ช่างภาพปาปารัซซีโผล่มาสาดแฟลชใส่รัวๆ พร้อมตั้งคำถามกวนประสาทเกี่ยวกับชีวิตส่วนตัว',
    buildOptions: () => [
      {
        id: 'confront_camera',
        label: 'เดินเข้าไปเผชิญหน้าและสั่งให้ลบภาพทิ้งเดี๋ยวนี้',
        effectHint:
          'ระบายอารมณ์ได้ทันใจ แต่หากมีคลิปหลุดออกไปอาจกลายเป็นข่าวอื้อฉาวและถูกปรับเงิน',
        moraleDelta: 1,
        fatigueDelta: 2,
        teammateDelta: 0,
        managerDelta: -1,
        boardDelta: -1,
        reputationDelta: -1,
        riskChance: 0.4,
        riskOutcome: {
          moraleDelta: -2,
          boardDelta: -3,
          managerDelta: -2,
          reputationDelta: -4,
          moneyDelta: -750,
          resultText: 'เหตุการณ์ชุลมุนถูกถ่ายเก็บไว้ได้! คลิปคุณมีปากเสียงกับช่างภาพกลายเป็นข่าวฉาวและโดนปรับเงินค่าเสียหาย',
        },
        resultText: 'ช่างภาพยอมถอยห่างออกไปหลังเห็นท่าทีจริงจังของคุณ แต่บรรยากาศรอบตัวก็ตึงเครียดไม่น้อย',
      },
      {
        id: 'slip_back_exit',
        label: 'นิ่งเงียบแล้วเดินเลี่ยงออกประตูด้านหลังอย่างใจเย็น',
        effectHint:
          'ควบคุมสถานการณ์ได้อย่างสุขุม รักษาภาพลักษณ์มืออาชีพและหลีกเลี่ยงข่าวเสียหาย',
        moraleDelta: 0,
        fatigueDelta: -2,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 1,
        reputationDelta: 1,
        resultText: 'คุณไม่ตกหลุมพรางของสื่อสายปั่นข่าวและกลับถึงที่พักได้อย่างสงบ',
      },
    ],
  },
  {
    key: 'cryo_rehab_protocol',
    category: 'FITNESS',
    sceneVariant: 'physio_lab',
    title: 'คลินิกฟื้นฟูเอกชนเสนอคอร์สไครโอเร่งด่วน',
    buildDescription: () =>
      'ศูนย์เวชศาสตร์การกีฬาเอกชนเสนอโปรแกรมบำบัดความเย็นจัดและการคลายกล้ามเนื้อระดับลึก เพื่อรีดความสดของร่างกายก่อนนัดสำคัญ',
    buildOptions: ({ ovr }) => {
      const fee = Math.round((550 + Math.max(0, ovr - 62) * 35) / 50) * 50;
      return [
        {
          id: 'pay_private_cryo',
          label: 'ยอมควักกระเป๋าเข้าคอร์สฟื้นฟูเอกชนเต็มรูปแบบ',
          effectHint:
            'ช่วยลดความล้าสะสมได้อย่างรวดเร็วและเติมความสดให้จิตใจ แต่ต้องแลกกับค่าใช้จ่ายส่วนตัวพอสมควร',
          moraleDelta: 2,
          fatigueDelta: -14,
          teammateDelta: 0,
          managerDelta: 1,
          boardDelta: 0,
          reputationDelta: 0,
          moneyDelta: -fee,
          resultText: 'ห้องความเย็นจัดและทีมนักกายภาพส่วนตัวช่วยให้กล้ามเนื้อของคุณกลับมาเบาสบายเหมือนใหม่',
        },
        {
          id: 'standard_icebath',
          label: 'ใช้อ่างน้ำแข็งมาตรฐานของสโมสรเพื่อประหยัดงบ',
          effectHint:
            'ประหยัดเงินในบัญชีและช่วยฟื้นตัวได้ในระดับพื้นฐานโดยไม่มีค่าใช้จ่ายเพิ่ม',
          moraleDelta: 0,
          fatigueDelta: -5,
          teammateDelta: 1,
          managerDelta: 0,
          boardDelta: 0,
          reputationDelta: 0,
          resultText: 'คุณแช่น้ำแข็งกับเพื่อนร่วมทีมในศูนย์ฝึก ช่วยลดอาการตึงล้าลงได้พอสมควรโดยไม่เสียเงินเพิ่ม',
        },
      ];
    },
  },
  {
    key: 'podcast_hot_take',
    category: 'MEDIA',
    sceneVariant: 'press_social',
    title: 'พอดแคสต์ดังชวนไปเล่าเบื้องหลังห้องแต่งตัว',
    buildDescription: ({ clubName }) =>
      `อดีตนักเตะชื่อดังเชิญคุณไปร่วมรายการพอดแคสต์ยอดฮิต โดยคะยั้นคะยอให้คุณเล่าความจริงเบื้องหลังความกดดันภายใน ${clubName}`,
    buildOptions: () => [
      {
        id: 'drop_honest_takes',
        label: 'เปิดใจเล่ามุมมองตรงไปตรงมาแบบไม่มีกั๊ก',
        effectHint:
          'เรียกกระแสไวรัลและยอดผู้ติดตามพุ่งแรง แต่คำพูดอาจถูกนำไปตีความจนสร้างรอยร้าวกับโค้ชและเพื่อนร่วมทีม',
        moraleDelta: 2,
        fatigueDelta: 2,
        teammateDelta: -2,
        managerDelta: -2,
        boardDelta: -1,
        reputationDelta: 3,
        riskChance: 0.3,
        riskOutcome: {
          moraleDelta: -2,
          teammateDelta: -3,
          managerDelta: -3,
          boardDelta: -2,
          resultText: 'ประโยคพาดพิงของคุณถูกตัดเป็นคลิปสั้นสร้างดราม่าหนัก! เพื่อนร่วมทีมและโค้ชไม่พอใจอย่างมากที่เอาเรื่องภายในไปพูด',
        },
        resultText: 'รายการมียอดวิวถล่มทลายและสร้างตัวตนให้คุณชัดเจน แต่คนในสโมสรดูระแวงคำพูดของคุณมากขึ้น',
      },
      {
        id: 'safe_pr_answers',
        label: 'ตอบตามสคริปต์สโมสรอย่างสุภาพและปลอดภัยไว้ก่อน',
        effectHint:
          'รักษาความสงบกับบอร์ดและสตาฟฟ์โค้ชได้อย่างดี แม้ผู้ฟังอาจมองว่าคำตอบดูจืดชืดไปหน่อย',
        moraleDelta: -1,
        fatigueDelta: 1,
        teammateDelta: 1,
        managerDelta: 2,
        boardDelta: 2,
        reputationDelta: 1,
        resultText: 'คุณคุมเกมสัมภาษณ์ได้อย่างมืออาชีพ ฝ่ายประชาสัมพันธ์ของสโมสรโล่งอกไปตามๆ กัน',
      },
    ],
  },
  {
    key: 'ultras_demand_meeting',
    category: 'FANS',
    sceneVariant: 'training_pitch',
    title: 'กลุ่มแฟนบอลพันธุ์แท้บุกรอหน้าศูนย์ฝึก',
    buildDescription: ({ clubName, lastMatchLost }) =>
      lastMatchLost
        ? `หลังความพ่ายแพ้ล่าสุด กลุ่มแฟนบอลอัลตร้าส์ของ ${clubName} มาดักรอหน้าประตูศูนย์ฝึกและเรียกร้องให้ตัวแทนนักเตะออกมาชี้แจง`
        : `กลุ่มแฟนบอลฮาร์ดคอร์รวมตัวหน้าศูนย์ฝึกของ ${clubName} ส่งเสียงกดดันให้ทีมยกระดับความมุ่งมั่นในช่วงโค้งสำคัญ`,
    buildOptions: () => [
      {
        id: 'face_ultras_alone',
        label: 'เดินออกไปพูดคุยกับแกนนำแฟนบอลด้วยตัวเองอย่างกล้าหาญ',
        effectHint:
          'มีโอกาสซื้อใจแฟนบอลและแสดงภาวะผู้นำเต็มตัว แต่หากคุมอารมณ์ไม่อยู่อาจเกิดการปะทะคารมที่กระทบภาพลักษณ์ได้',
        moraleDelta: 2,
        fatigueDelta: 4,
        teammateDelta: 1,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 3,
        riskChance: 0.28,
        riskOutcome: {
          moraleDelta: -3,
          boardDelta: -2,
          reputationDelta: -3,
          resultText: 'การเจรจาตึงเครียดจนเกิดการโต้เถียงดุเดือด คลิปวิดีโอที่หลุดออกไปทำให้ทุกฝ่ายเสียบรรยากาศก่อนแข่ง',
        },
        resultText: 'ความจริงใจของคุณทำให้กลุ่มแฟนบอลสงบลงและปรบมือให้กำลังใจก่อนแยกย้าย',
      },
      {
        id: 'stay_behind_security',
        label: 'ปล่อยให้ฝ่ายรักษาความปลอดภัยรับหน้าแทนและรีบกลับ',
        effectHint:
          'หลีกเลี่ยงเหตุปะทะที่คาดเดาไม่ได้และประหยัดพลัง แต่อาจถูกแฟนบอลมองว่าหลบหน้าความรับผิดชอบ',
        moraleDelta: 0,
        fatigueDelta: -2,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: 1,
        reputationDelta: -2,
        resultText: 'คุณเลี่ยงความวุ่นวายได้ปลอดภัย แต่เสียงโห่ไล่เบาๆ จากหน้าประตูยังดังก้องตามหลังมา',
      },
    ],
  },
  {
    key: 'boot_contract_clash',
    category: 'MEDIA',
    sceneVariant: 'locker_room',
    title: 'รองเท้าสตั๊ดรุ่นทดลองกับคำเตือนทีมแพทย์',
    buildDescription: () =>
      'แบรนด์รองเท้าส่งสตั๊ดรุ่นต้นแบบมาให้คุณใส่โปรโมตในสัปดาห์นี้ แต่เจ้าหน้าที่อุปกรณ์เตือนว่าพื้นรองเท้ายังแข็งและอาจกัดเท้าได้ง่าย',
    buildOptions: ({ ovr }) => {
      const bonus = Math.round((950 + Math.max(0, ovr - 60) * 90) / 50) * 50;
      return [
        {
          id: 'wear_prototype_boots',
          label: 'ฝืนสวมรองเท้าต้นแบบซ้อมตลอดสัปดาห์เพื่อรับโบนัสแบรนด์',
          effectHint:
            'ได้เงินสนับสนุนและคะแนนโปรโมตจากแบรนด์ แต่เสี่ยงเกิดแผลพุพองหรืออาการเจ็บฝ่าเท้าจนเสียความฟิต',
          moraleDelta: 0,
          fatigueDelta: 6,
          teammateDelta: 0,
          managerDelta: -1,
          boardDelta: 0,
          reputationDelta: 2,
          moneyDelta: bonus,
          riskChance: 0.28,
          riskOutcome: {
            moraleDelta: -2,
            fatigueDelta: 9,
            resultText: 'สตั๊ดใหม่กัดส้นเท้าจนเป็นแผลพุพอง! คุณต้องประคบและซ้อมไม่เต็มที่ ส่งผลให้ความล้าสะสมพุ่งสูง',
          },
          resultText: 'คุณปรับตัวเข้ากับสตั๊ดรุ่นใหม่ได้ทันและรับเงินโบนัสโปรโมตเข้าบัญชีเรียบร้อย',
        },
        {
          id: 'stick_trusted_boots',
          label: 'ขอใช้รองเท้าคู่ใจเดิมต่อเพื่อความปลอดภัยในการเล่น',
          effectHint:
            'รักษาความสบายเท้าและความพร้อมร่างกายไว้ได้เต็มที่ แต่อาจพลาดรายรับเสริมจากแบรนด์',
          moraleDelta: 1,
          fatigueDelta: -2,
          teammateDelta: 0,
          managerDelta: 1,
          boardDelta: 0,
          reputationDelta: -1,
          resultText: 'คุณเลือกประสิทธิภาพและความปลอดภัยในสนามมาก่อนเงินโปรโมตระยะสั้น',
        },
      ];
    },
  },
  {
    key: 'coach_night_curfew',
    category: 'COACH',
    sceneVariant: 'tactics_room',
    title: 'คำสั่งเคอร์ฟิวเข้มงวดก่อนเกมเยือน',
    getTargetTeammate: (ctx) => ctx.peerMate,
    buildDescription: ({ peerMate }) =>
      peerMate
        ? `กุนซือประกาศกฎเคอร์ฟิวยึดมือถือช่วงสี่ทุ่มก่อนเกมเยือน แต่ "${peerMate.name}" แอบชวนคุณนั่งเล่นเกมและคุยเล่นต่อในห้องพักดึกๆ`
        : 'กุนซือสั่งห้ามออกนอกห้องพักหลังสี่ทุ่มเด็ดขาด แต่เพื่อนร่วมห้องแอบชวนคุณตั้งวงเล่นเกมผ่อนคลายจนดึก',
    buildOptions: ({ peerMate }) => {
      const mateLabel = peerMate ? peerMate.name : 'เพื่อนร่วมทีม';
      return [
        {
          id: 'strict_obedience',
          label: 'เข้านอนตรงเวลาตามกฎเหล็กของสตาฟฟ์โค้ช',
          effectHint:
            'ฟื้นตัวเต็มที่และสร้างความประทับใจเรื่องวินัยต่อกุนซือ แม้บรรยากาศกับเพื่อนร่วมห้องจะจืดชืดลงเล็กน้อย',
          moraleDelta: -1,
          fatigueDelta: -5,
          teammateDelta: -1,
          bondDelta: -3,
          managerDelta: 3,
          boardDelta: 1,
          reputationDelta: 0,
          resultText: 'คุณปิดไฟนอนตรงเวลาเป๊ะ ร่างกายสดชื่นและสตาฟฟ์โค้ชจดจำความเป็นมืออาชีพของคุณไว้',
        },
        {
          id: 'sneak_late_gaming',
          label: `แอบอยู่เล่นเกมและพูดคุยกับ ${mateLabel} จนดึก`,
          effectHint:
            'ได้กระชับมิตรและผ่อนคลายกับเพื่อนเต็มที่ แต่พักผ่อนน้อยลงและเสี่ยงถูกสตาฟฟ์ตรวจห้องเจอ',
          moraleDelta: 2,
          fatigueDelta: 9,
          teammateDelta: 3,
          bondDelta: 5,
          managerDelta: -1,
          boardDelta: 0,
          reputationDelta: 0,
          riskChance: 0.3,
          riskOutcome: {
            moraleDelta: -2,
            managerDelta: -4,
            boardDelta: -2,
            resultText: `ผู้ช่วยโค้ชมาเคาะห้องตอนตีหนึ่งและจับได้คาหนังคาเขา! คุณและ ${mateLabel} โดนหมายหัวเรื่องวินัยทันที`,
          },
          resultText: `คุณกับ ${mateLabel} หัวเราะกันทั้งคืนจนสนิทมากขึ้น แม้เช้ามาจะแอบง่วงอยู่บ้างก็ตาม`,
        },
      ];
    },
  },
  {
    key: 'nutritionist_strict_diet',
    category: 'FITNESS',
    sceneVariant: 'physio_lab',
    title: 'ตารางโภชนาการเข้มงวดก่อนชั่งน้ำหนักทีม',
    buildDescription: () =>
      'นักโภชนาการสโมสรสั่งตัดของหวานและคาร์บหนักทั้งหมดตลอดสัปดาห์เพื่อรีดไขมันก่อนตรวจร่างกายประจำเดือน',
    buildOptions: () => [
      {
        id: 'follow_strict_plan',
        label: 'คุมอาหารตามโปรแกรมเป๊ะทุกมื้ออย่างมีวินัย',
        effectHint:
          'ร่างกายกระชับคล่องตัวและเข้าตาสตาฟฟ์โค้ช แต่อาจรู้สึกเครียดและหิวโหยระหว่างสัปดาห์',
        moraleDelta: -2,
        fatigueDelta: -5,
        teammateDelta: 0,
        managerDelta: 2,
        boardDelta: 1,
        reputationDelta: 0,
        bonusStat: 'physical',
        bonusStatChance: 0.2,
        resultText: 'ผลตรวจมวลกล้ามเนื้อและเปอร์เซ็นต์ไขมันของคุณออกมาสมบูรณ์แบบจนโค้ชยกนิ้วให้',
      },
      {
        id: 'cheat_meal_night',
        label: 'แอบสั่งมื้อโปรดมากินคลายเครียดช่วงกลางดึก',
        effectHint:
          'ช่วยเติมความสุขทางใจให้สดใสขึ้น แต่เสี่ยงน้ำหนักเกินเกณฑ์จนถูกนักโภชนาการรายงานโค้ช',
        moraleDelta: 3,
        fatigueDelta: 3,
        teammateDelta: 1,
        managerDelta: -1,
        boardDelta: 0,
        reputationDelta: 0,
        riskChance: 0.28,
        riskOutcome: {
          moraleDelta: -1,
          managerDelta: -3,
          boardDelta: -1,
          resultText: 'ตัวเลขบนตาชั่งฟ้องชัดเจน! นักโภชนาการรายงานตรงถึงผู้จัดการทีมจนคุณโดนซ้อมวิ่งรีดน้ำหนักเพิ่ม',
        },
        resultText: 'มื้ออร่อยช่วยฟื้นฟูจิตใจได้เยี่ยมและคุณยังควบคุมระดับความฟิตไว้ได้ทันเวลา',
      },
    ],
  },
  {
    key: 'leaked_training_bustup',
    category: 'TEAMMATE',
    sceneVariant: 'training_pitch',
    title: 'จังหวะปะทะเดือดในเกมซ้อม 7v7',
    getTargetTeammate: (ctx) => ctx.rivalMate,
    buildDescription: ({ rivalMate }) =>
      rivalMate
        ? `จังหวะเข้าสกัดหนัก 50/50 ระหว่างซ้อมทีมทำให้ "${rivalMate.name}" (${rivalMate.position}) ลุกขึ้นมาผลักอกคุณต่อหน้าทุกคน ขณะที่รอบสนามมีแฟนบอลยืนดูอยู่`
        : 'จังหวะเข้าสกัดหนักในการซ้อมลงทีมทำให้เพื่อนร่วมทีมลุกขึ้นมาผลักอกคุณอย่างเดือดดาลต่อหน้าสายตาคนรอบสนาม',
    buildOptions: ({ rivalMate }) => {
      const mateLabel = rivalMate ? rivalMate.name : 'เพื่อนร่วมทีม';
      return [
        {
          id: 'apologize_publicly',
          label: `ยกมือขอโทษและดึง ${mateLabel} มากอดคอเคลียร์ใจทันที`,
          effectHint:
            'คลี่คลายความตึงเครียดและแสดงสปิริตมืออาชีพต่อโค้ช แม้ต้องลดอีโก้ของตัวเองลงเล็กน้อย',
          moraleDelta: -1,
          fatigueDelta: 0,
          teammateDelta: 3,
          bondDelta: 5,
          managerDelta: 2,
          boardDelta: 1,
          reputationDelta: 1,
          resultText: `การควบคุมอารมณ์ของคุณเปลี่ยนเหตุปะทะให้จบลงด้วยรอยยิ้ม ${mateLabel} ยอมรับน้ำใจนักกีฬาของคุณ`,
        },
        {
          id: 'shrug_it_off',
          label: 'เดินหนีไปแบบไม่ใยดี ปล่อยให้บรรยากาศตึงเครียดค้างคา',
          effectHint:
            'รักษาศักดิ์ศรีส่วนตัวไว้ได้ แต่อาจสร้างรอยร้าวในห้องแต่งตัวและเสี่ยงมีคลิปหลุดออกไปสู่สาธารณะ',
          moraleDelta: 1,
          fatigueDelta: 1,
          teammateDelta: -3,
          bondDelta: -6,
          managerDelta: -1,
          boardDelta: 0,
          reputationDelta: -1,
          riskChance: 0.3,
          riskOutcome: {
            reputationDelta: -3,
            boardDelta: -2,
            managerDelta: -2,
            resultText: 'แฟนบอลที่แอบถ่ายริมรั้วปล่อยคลิปจังหวะผลักอกลงโซเชียล! สโมสรต้องออกโรงเคลียร์ข่าวห้องแต่งตัวร้าว',
          },
          resultText: `แม้จะไม่มีเรื่องใหญ่โตตามมา แต่สายตาของคุณกับ ${mateLabel} ยังดูหมางเมินกันอยู่`,
        },
      ];
    },
  },
  {
    key: 'charity_hospital_visit',
    category: 'FANS',
    sceneVariant: 'physio_lab',
    title: 'กิจกรรมเยี่ยมโรงพยาบาลเด็กช่วงบ่ายวันพัก',
    buildDescription: ({ clubName }) =>
      `มูลนิธิของสโมสร ${clubName} จัดโปรแกรมให้นักเตะไปเยี่ยมให้กำลังใจผู้ป่วยเด็กที่โรงพยาบาล ซึ่งตรงกับช่วงบ่ายที่คุณตั้งใจจะนอนพักฟื้น`,
    buildOptions: () => [
      {
        id: 'spend_full_afternoon',
        label: 'สละเวลาอยู่ร่วมกิจกรรมและแจกของขวัญจนจบงาน',
        effectHint:
          'เติมพลังใจและความรักจากแฟนบอลและบอร์ดบริหารอย่างอบอุ่น แต่ต้องแลกกับเวลาพักผ่อนทางร่างกาย',
        moraleDelta: 3,
        fatigueDelta: 7,
        teammateDelta: 2,
        managerDelta: 1,
        boardDelta: 3,
        reputationDelta: 4,
        resultText: 'รอยยิ้มของเด็กๆ ช่วยเติมพลังใจให้คุณอย่างเปี่ยมล้น ภาพลักษณ์ของคุณในเมืองดีขึ้นมาก',
      },
      {
        id: 'quick_appearance_only',
        label: 'แวะทักทายถ่ายรูปตามหน้าที่แล้วรีบกลับไปพักร่างกาย',
        effectHint:
          'ช่วยถนอมความฟิตของร่างกายไว้ได้ดี แต่อาจถูกบอร์ดและแฟนบอลมองว่าดูเร่งรีบเกินไป',
        moraleDelta: 0,
        fatigueDelta: -3,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: -2,
        reputationDelta: -1,
        resultText: 'คุณเก็บความสดของร่างกายไว้สำหรับแมตช์หน้า แม้ทีมงานฝ่ายชุมชนจะแอบผิดหวังเล็กน้อย',
      },
    ],
  },
  {
    key: 'sleepless_match_anxiety',
    category: 'FITNESS',
    sceneVariant: 'physio_lab',
    title: 'ความกดดันสะสมจนนอนไม่หลับกลางดึก',
    buildDescription: ({ clubName }) =>
      `เสียงวิจารณ์และความคาดหวังรอบตัวในสีเสื้อ ${clubName} ทำให้คุณนอนพลิกตัวไปมาจนตีสองแล้วยังข่มตาหลับไม่ลง`,
    buildOptions: () => [
      {
        id: 'sleep_clinic_session',
        label: 'ปรึกษานักจิตวิทยาการกีฬาและใช้คอร์สผ่อนคลายจิตใจ',
        effectHint:
          'ช่วยปรับสมดุลอารมณ์และการพักผ่อนให้กลับมาสงบนิ่ง โดยมีค่าบริการปรึกษาส่วนตัวเล็กน้อย',
        moraleDelta: 3,
        fatigueDelta: -6,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        moneyDelta: -450,
        resultText: 'คำแนะนำของนักจิตวิทยาช่วยให้คุณปล่อยวางความกดดันและหลับลึกได้ตลอดคืน',
      },
      {
        id: 'rewatch_old_clips',
        label: 'ลุกขึ้นมาเปิดดูเทปการเล่นของตัวเองและคู่แข่งจนเกือบเช้า',
        effectHint:
          'อาจได้ไอเดียการจ่ายบอลและมุมมองแท็กติกใหม่ๆ แต่ร่างกายจะสะสมความง่วงล้าหนักมาก',
        moraleDelta: -1,
        fatigueDelta: 10,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        bonusStat: 'passing',
        bonusStatChance: 0.22,
        resultText: 'คุณจับจังหวะพื้นที่ว่างในเกมรุกได้เฉียบขึ้นแม้ขอบตาจะคล้ำจากอาการนอนไม่พอ',
      },
    ],
  },
  {
    key: 'veteran_style_clash',
    category: 'TEAMMATE',
    sceneVariant: 'tactics_room',
    title: 'รุ่นพี่กัปตันทักท้วงสไตล์การเล่นที่ฝืนเกินไป',
    getTargetTeammate: (ctx) => ctx.captainMate,
    buildDescription: ({ captainMate }) =>
      captainMate
        ? `หลังชมวิดีโอเกมซ้อม แข้งซีเนียร์ "${captainMate.name}" (${captainMate.position}) พูดต่อหน้าทีมว่าคุณฝืนครองบอลนานเกินไปจนเสียจังหวะเพื่อน`
        : 'รุ่นพี่แกนหลักของทีมวิจารณ์ตรงๆ ในห้องประชุมว่าคุณมัวแต่โชว์ทักษะส่วนตัวจนทำให้บอลเคลื่อนที่ช้าลง',
    buildOptions: ({ captainMate }) => {
      const capLabel = captainMate ? captainMate.name : 'รุ่นพี่แกนหลัก';
      return [
        {
          id: 'respect_veteran_tip',
          label: `รับฟังคำเตือนของ ${capLabel} และปรับมาเล่นบอลจังหวะเดียวมากขึ้น`,
          effectHint:
            'สร้างความกลมเกลียวกับแกนหลักและโค้ช พร้อมลุ้นเพิ่มเซนส์การจ่ายบอล แต่อีโก้ส่วนตัวอาจหดหายเล็กน้อย',
          moraleDelta: -1,
          fatigueDelta: 1,
          teammateDelta: 3,
          bondDelta: 5,
          managerDelta: 2,
          boardDelta: 0,
          reputationDelta: 0,
          bonusStat: 'passing',
          bonusStatChance: 0.22,
          resultText: `คุณปรับจังหวะการออกบอลตามคำแนะนำของ ${capLabel} จนการประสานงานในทีมไหลลื่นขึ้นมาก`,
        },
        {
          id: 'defend_flair_play',
          label: 'ยืนยันว่าการกล้าเสี่ยงเลี้ยงกินตัวคืออาวุธสำคัญของทีม',
          effectHint:
            'รักษาความมั่นใจในสไตล์เฉพาะตัวไว้เต็มเปี่ยม แต่อาจทำให้แกนหลักในห้องแต่งตัวไม่พอใจ',
          moraleDelta: 3,
          fatigueDelta: 0,
          teammateDelta: -3,
          bondDelta: -5,
          managerDelta: -1,
          boardDelta: 0,
          reputationDelta: 1,
          resultText: `คุณยึดมั่นในสไตล์กล้าได้กล้าเสียของตัวเอง แม้ ${capLabel} จะส่ายหน้าด้วยความกังวล`,
        },
      ];
    },
  },
  {
    key: 'reserve_scrimmage_test',
    category: 'COACH',
    sceneVariant: 'training_pitch',
    title: 'แมตช์ซ้อมเดือดกับชุดเยาวชน U21 ที่กระหายโชว์ฟอร์ม',
    buildDescription: () =>
      'ผู้ช่วยโค้ชจัดเกมอุ่นเครื่องภายในกับทีม U21 ที่พร้อมวิ่งบี้เข้าปะทะเต็มที่เพื่อแย่งโควตาขึ้นชุดใหญ่',
    buildOptions: () => [
      {
        id: 'play_full_intensity',
        label: 'ลงเล่นเต็มร้อยไม่ยอมอ่อนข้อให้รุ่นน้องผ่านง่ายๆ',
        effectHint:
          'ได้ใจทีมโค้ชและอาจลับทักษะเลี้ยงบอลได้คมขึ้น แต่ต้องเหนื่อยหนักและเสี่ยงถูกเด็กหนุ่มเข้าบอลพลาดจนเจ็บได้',
        moraleDelta: 2,
        fatigueDelta: 11,
        teammateDelta: 2,
        managerDelta: 3,
        boardDelta: 0,
        reputationDelta: 1,
        bonusStat: 'dribbling',
        bonusStatChance: 0.22,
        riskChance: 0.22,
        riskOutcome: {
          moraleDelta: -3,
          fatigueDelta: 8,
          injuryWeeksDelta: 1,
          resultText: 'จังหวะปะทะหนักจากแข้ง U21 ที่เข้าบอลช้าทำให้คุณบาดเจ็บเล็กน้อย ต้องพักรักษาตัว 1 สัปดาห์',
        },
        resultText: 'คุณโชว์คลาสเหนือชั้นสยบความห้าวของรุ่นน้องได้อยู่หมัด สตาฟฟ์โค้ชชื่นชมความเข้มข้นของคุณ',
      },
      {
        id: 'cruise_smart_pace',
        label: 'เล่นแบบประคองจังหวะเลี่ยงการปะทะหนัก',
        effectHint:
          'เซฟร่างกายและความปลอดภัยจากอาการบาดเจ็บได้ดี แต่อาจดูเนือยๆ ในสายตาทีมงานโค้ช',
        moraleDelta: 0,
        fatigueDelta: -3,
        teammateDelta: -1,
        managerDelta: -2,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'คุณถนอมตัวจนจบเกมซ้อมโดยไร้รอยขีดข่วน แต่ผู้ช่วยโค้ชจดบันทึกเรื่องความดุดันไว้',
      },
    ],
  },
  {
    key: 'late_night_dining_rumor',
    category: 'LIFESTYLE',
    sceneVariant: 'nightclub',
    title: 'ปาร์ตี้ดินเนอร์หรูกับบุคคลปริศนาในวงการ',
    buildDescription: () =>
      'นักธุรกิจและผู้ทรงอิทธิพลในวงการฟุตบอลชวนคุณไปร่วมดินเนอร์ส่วนตัวที่เลานจ์หรูจนล่วงเลยเวลาดึก',
    buildOptions: () => [
      {
        id: 'stay_till_closing',
        label: 'อยู่ร่วมวงพูดคุยสร้างคอนเนกชันต่อจนร้านใกล้ปิด',
        effectHint:
          'ช่วยขยายเครือข่ายและชื่อเสียงนอกสนาม แต่เสียเวลาพักผ่อนมากและเสี่ยงตกเป็นข่าวซุบซิบเรื่องวินัย',
        moraleDelta: 2,
        fatigueDelta: 11,
        teammateDelta: 0,
        managerDelta: -1,
        boardDelta: 0,
        reputationDelta: 3,
        riskChance: 0.3,
        riskOutcome: {
          boardDelta: -3,
          managerDelta: -3,
          reputationDelta: -2,
          moraleDelta: -2,
          resultText: 'คอลัมน์ซุบซิบกีฬาตั้งคำถามถึงความมุ่งมั่นของคุณหลังถูกเห็นอยู่ข้างนอกจนดึก ส่งผลต่อความเชื่อมั่นของโค้ชและบอร์ด',
        },
        resultText: 'คุณได้ทำความรู้จักบุคคลสำคัญในวงการหลายคน แม้จะกลับถึงห้องพักค่อนข้างดึกก็ตาม',
      },
      {
        id: 'leave_before_ten',
        label: 'ทักทายพอเป็นพิธีแล้วขอตัวกลับก่อนสี่ทุ่ม',
        effectHint:
          'รักษาความสดของร่างกายและสร้างภาพลักษณ์มืออาชีพที่สโมสรไว้วางใจได้',
        moraleDelta: 0,
        fatigueDelta: -4,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 2,
        reputationDelta: 0,
        resultText: 'คุณรักษามารยาทได้อย่างพอดีและรีบกลับมาพักผ่อนตามตารางซ้อมได้อย่างสมบูรณ์',
      },
    ],
  },
  // --- National Duty Context Pool ---
  {
    key: 'nt_camp_media_spotlight',
    category: 'MEDIA',
    sceneVariant: 'press_social',
    contextTag: 'national_duty',
    isEligible: (ctx) => ctx.isNationalDuty,
    title: 'สื่อระดับชาติขอสัมภาษณ์พิเศษในแคมป์เก็บตัว',
    buildDescription: ({ nationalTeamName, intlTournamentName, nextIntlOpponentName }) =>
      `บรรยากาศในแคมป์ ${nationalTeamName ?? 'ทีมชาติ'} กำลังคึกคัก สื่อกีฬาหลักของประเทศติดต่อขอสัมภาษณ์เดี่ยวคุณก่อนดวล ${nextIntlOpponentName ?? 'คู่แข่งสำคัญ'} ในศึก ${intlTournamentName ?? 'ทัวร์นาเมนต์ทีมชาติ'}`,
    buildOptions: ({ nationalTeamName }) => [
      {
        id: 'nt_confident_interview',
        label: 'ให้สัมภาษณ์อย่างมั่นใจและปลุกใจแฟนบอลทั้งประเทศ',
        effectHint:
          'เรียกกระแสศรัทธาจากแฟนบอลและเสริมความฮึกเหิมในแคมป์ แต่หากพูดเกินตัวอาจเพิ่มความกดดันให้ตัวเอง',
        moraleDelta: 2,
        fatigueDelta: 3,
        teammateDelta: 1,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 3,
        riskChance: 0.22,
        riskOutcome: {
          moraleDelta: -2,
          reputationDelta: -1,
          resultText: 'พาดหัวข่าวตัดประโยคของคุณไปสร้างแรงกดดันมหาศาลก่อนลงสนาม',
        },
        resultText: `คำพูดที่เปี่ยมความมุ่งมั่นของคุณในสีเสื้อ ${nationalTeamName ?? 'ทีมชาติ'} ได้ใจแฟนบอลทั้งประเทศ`,
      },
      {
        id: 'nt_team_first_quote',
        label: 'ตอบแบบถ่อมตัวและยกเครดิตให้เพื่อนร่วมทีมชาติทุกคน',
        effectHint:
          'เสริมภาพลักษณ์มืออาชีพและรักษาความสงบในแคมป์โดยไม่เสียพลังมาก',
        moraleDelta: 1,
        fatigueDelta: 1,
        teammateDelta: 2,
        managerDelta: 2,
        boardDelta: 1,
        reputationDelta: 2,
        resultText: 'สตาฟฟ์โค้ชและรุ่นพี่ในแคมป์ทีมชาติชื่นชมความเป็นผู้ใหญ่ของคุณอย่างมาก',
      },
    ],
  },
  {
    key: 'nt_squad_tactical_bonding',
    category: 'TEAMMATE',
    sceneVariant: 'locker_room',
    contextTag: 'national_duty',
    isEligible: (ctx) => ctx.isNationalDuty,
    title: 'วงสนทนาแท็กติกกับเพื่อนร่วมแคมป์ทีมชาติ',
    getTargetTeammate: (ctx) => ctx.captainMate,
    buildDescription: ({ nationalTeamName, nextIntlOpponentName }) =>
      `ช่วงค่ำหลังมื้ออาหารในแคมป์ ${nationalTeamName ?? 'ทีมชาติ'} เพื่อนร่วมทีมชาติรวมตัวกันดูเทปการเล่นของ ${nextIntlOpponentName ?? 'คู่แข่งนัดถัดไป'} เพื่อปรับจังหวะการประสานงานกันให้ลงตัวที่สุด`,
    buildOptions: () => [
      {
        id: 'nt_lead_film_study',
        label: 'ร่วมวิเคราะห์จุดอ่อนคู่แข่งและแชร์ไอเดียการจ่ายบอลกับเพื่อน',
        effectHint:
          'เสริมความเข้าใจเกมร่วมกับทีมชาติและมีโอกาสลับทักษะการจ่ายบอล แม้ต้องใช้สมาธิช่วงค่ำเพิ่ม',
        moraleDelta: 2,
        fatigueDelta: 3,
        teammateDelta: 3,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: 1,
        bonusStat: 'passing',
        bonusStatChance: 0.24,
        resultText: 'การแลกเปลี่ยนมุมมองช่วยให้คุณและเพื่อนร่วมแคมป์รู้ใจกันมากขึ้นชัดเจน',
      },
      {
        id: 'nt_casual_team_chat',
        label: 'นั่งคุยผ่อนคลายสร้างความสนิทสนมแล้วแยกย้ายพักผ่อนเร็ว',
        effectHint:
          'ได้บรรยากาศเป็นกันเองในแคมป์พร้อมเก็บแรงไว้สำหรับวันแข่งจริง',
        moraleDelta: 2,
        fatigueDelta: -3,
        teammateDelta: 2,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'เสียงหัวเราะในวงสนทนาช่วยลดความตึงเครียดก่อนเกมทีมชาติได้อย่างดี',
      },
    ],
  },
  {
    key: 'nt_national_anthem_pressure',
    category: 'FANS',
    sceneVariant: 'training_pitch',
    contextTag: 'national_duty',
    isEligible: (ctx) => ctx.isNationalDuty,
    title: 'แรงกดดันจากความคาดหวังของแฟนบอลทั้งชาติ',
    buildDescription: ({ nationalTeamName, intlTournamentName }) =>
      `คลิปซ้อมของ ${nationalTeamName ?? 'ทีมชาติ'} ถูกแชร์ต่อนับแสนครั้งก่อนศึก ${intlTournamentName ?? 'ระดับนานาชาติ'} แฟนบอลจำนวนมากฝากความหวังให้คุณเป็นคีย์แมนพาทีมคว้าชัย`,
    buildOptions: () => [
      {
        id: 'nt_embrace_expectation',
        label: 'ซ้อมจบสกอร์ปิดท้ายเพิ่มอีกชุดเพื่อตอบแทนแรงเชียร์',
        effectHint:
          'ปลุกความมั่นใจและลุ้นพัฒนาความเฉียบคมในการยิงประตู แต่ร่างกายจะล้าขึ้นเล็กน้อย',
        moraleDelta: 2,
        fatigueDelta: 6,
        teammateDelta: 1,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: 2,
        bonusStat: 'shooting',
        bonusStatChance: 0.24,
        resultText: 'เสียงเชียร์จากทางบ้านกลายเป็นเชื้อเพลิงชั้นดีให้คุณซ้อมได้อย่างเฉียบขาด',
      },
      {
        id: 'nt_calm_breathing_routine',
        label: 'ฝึกสมาธิควบคุมจังหวะหายใจและโฟกัสตามแผนซ้อมปกติ',
        effectHint:
          'รักษาความนิ่งทางอารมณ์และความสดของร่างกายให้พร้อมที่สุดในวันแข่ง',
        moraleDelta: 2,
        fatigueDelta: -4,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 1,
        reputationDelta: 1,
        resultText: 'คุณรับมือความคาดหวังระดับชาติได้อย่างเยือกเย็นและมั่นคง',
      },
    ],
  },
  {
    key: 'nt_camp_recovery_jetlag',
    category: 'FITNESS',
    sceneVariant: 'physio_lab',
    contextTag: 'national_duty',
    isEligible: (ctx) => ctx.isNationalDuty,
    title: 'ฟื้นฟูอาการล้าจากการเดินทางเข้าแคมป์ทีมชาติ',
    buildDescription: ({ nationalTeamName }) =>
      `ตารางเดินทางจากสโมสรเข้าสู่แคมป์ ${nationalTeamName ?? 'ทีมชาติ'} ทำให้กล้ามเนื้อตึงเล็กน้อย ทีมแพทย์ประจำทีมชาติเสนอตารางฟื้นฟูเฉพาะทางก่อนลงซ้อมแท็กติก`,
    buildOptions: () => [
      {
        id: 'nt_full_physio_rehab',
        label: 'เข้าคอร์สฟื้นฟูครบชุดกับทีมแพทย์ทีมชาติตามโปรแกรม',
        effectHint:
          'รีดความสดของร่างกายกลับมาได้เร็วและลดความเสี่ยงอาการบาดเจ็บในแคมป์',
        moraleDelta: 1,
        fatigueDelta: -10,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'การดูแลใกล้ชิดของทีมแพทย์ทีมชาติช่วยให้ร่างกายคุณกลับมาฟิตสมบูรณ์เต็มร้อย',
      },
      {
        id: 'nt_join_pitch_warmups',
        label: 'ลงวอร์มอัปเบาๆ กับเพื่อนร่วมทีมเพื่อเร่งจูนจังหวะบอล',
        effectHint:
          'ปรับตัวเข้ากับจังหวะทีมชาติได้เร็วขึ้น แต่ความล้าสะสมจะลดลงน้อยกว่า',
        moraleDelta: 2,
        fatigueDelta: -2,
        teammateDelta: 2,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'คุณปรับตัวเข้ากับเพื่อนร่วมทีมชาติได้รวดเร็วแม้เพิ่งเดินทางมาถึง',
      },
    ],
  },
  {
    key: 'nt_coach_national_role',
    category: 'COACH',
    sceneVariant: 'tactics_room',
    contextTag: 'national_duty',
    isEligible: (ctx) => ctx.isNationalDuty,
    title: 'กุนซือทีมชาติเรียกคุยบทบาทเฉพาะตัวในทัวร์นาเมนต์',
    buildDescription: ({ nationalTeamName, intlTournamentName }) =>
      `เฮดโค้ช ${nationalTeamName ?? 'ทีมชาติ'} เรียกคุณเข้าห้องประชุมแท็กติกเพื่อมอบหมายหน้าที่พิเศษสำหรับเกมในศึก ${intlTournamentName ?? 'ทีมชาติ'}`,
    buildOptions: () => [
      {
        id: 'nt_accept_tactical_duty',
        label: 'รับฟังและขอซักซ้อมการยืนตำแหน่งตามแผนทีมชาติอย่างละเอียด',
        effectHint:
          'สร้างความไว้วางใจกับเฮดโค้ชและพัฒนาความเข้าใจเกมรับ-รุกตามระบบทีมชาติ',
        moraleDelta: 2,
        fatigueDelta: 4,
        teammateDelta: 1,
        managerDelta: 3,
        boardDelta: 0,
        reputationDelta: 1,
        bonusStat: 'defending',
        bonusStatChance: 0.2,
        resultText: 'โค้ชทีมชาติพยักหน้าพอใจกับความใส่ใจในรายละเอียดแท็กติกของคุณ',
      },
      {
        id: 'nt_propose_attack_freedom',
        label: 'ขออิสระในการขยับหาพื้นที่เล่นเกมรุกตามสไตล์ที่ถนัด',
        effectHint:
          'เพิ่มความมั่นใจและโอกาสสร้างจังหวะเลี้ยงกินตัว แต่อาจต้องพิสูจน์ตัวเองให้โค้ชเห็นผลลัพธ์',
        moraleDelta: 3,
        fatigueDelta: 2,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 1,
        bonusStat: 'dribbling',
        bonusStatChance: 0.2,
        resultText: 'เฮดโค้ชยอมรับแนวคิดของคุณและเปิดพื้นที่ให้คุณได้โชว์จุดเด่นมากขึ้น',
      },
    ],
  },
  {
    key: 'nt_open_training_fans',
    category: 'FANS',
    sceneVariant: 'training_pitch',
    contextTag: 'national_duty',
    isEligible: (ctx) => ctx.isNationalDuty,
    title: 'ซ้อมเปิดให้กองเชียร์ทีมชาติเข้าชมเต็มอัฒจันทร์',
    buildDescription: ({ nationalTeamName }) =>
      `สมาคมฟุตบอลเปิดสนามซ้อมให้แฟนบอล ${nationalTeamName ?? 'ทีมชาติ'} นับพันคนเข้ามาให้กำลังใจติดขอบสนาม หลังจบเซสชันหลายคนตะโกนเรียกชื่อคุณไม่หยุด`,
    buildOptions: () => [
      {
        id: 'nt_sign_for_fans',
        label: 'เดินแจกลายเซ็นและถ่ายรูปร่วมกับแฟนบอลริมรั้วจนเกือบครบ',
        effectHint:
          'เติมพลังใจและความนิยมระดับประเทศอย่างท่วมท้น โดยใช้เวลาหลังซ้อมเพิ่มเล็กน้อย',
        moraleDelta: 3,
        fatigueDelta: 4,
        teammateDelta: 1,
        managerDelta: 1,
        boardDelta: 1,
        reputationDelta: 4,
        resultText: 'เสียงปรบมือและรอยยิ้มของกองเชียร์ทีมชาติสร้างแรงฮึกเหิมให้คุณอย่างล้นเหลือ',
      },
      {
        id: 'nt_wave_quick_thanks',
        label: 'ปรบมือขอบคุณรอบสนามแล้วรีบเข้าห้องแต่งตัวฟื้นฟูร่างกาย',
        effectHint:
          'ถนอมพลังงานและรักษาความฟิตเต็มที่สำหรับโปรแกรมแข่งขันที่รออยู่',
        moraleDelta: 1,
        fatigueDelta: -3,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 1,
        resultText: 'แฟนบอลเข้าใจในความเป็นมืออาชีพและส่งเสียงเชียร์ไล่หลังให้กำลังใจอย่างอบอุ่น',
      },
    ],
  },
  {
    key: 'nt_hotel_camp_evening',
    category: 'LIFESTYLE',
    sceneVariant: 'nightclub',
    contextTag: 'national_duty',
    isEligible: (ctx) => ctx.isNationalDuty,
    title: 'ค่ำคืนเงียบสงบในโรงแรมเก็บตัวทีมชาติ',
    buildDescription: ({ nationalTeamName }) =>
      `หลังซ้อมเข้มข้นตลอดสัปดาห์ในแคมป์ ${nationalTeamName ?? 'ทีมชาติ'} สตาฟฟ์ปล่อยเวลาอิสระช่วงหัวค่ำในโรงแรมก่อนปิดไฟเข้านอน`,
    buildOptions: () => [
      {
        id: 'nt_tea_and_card_games',
        label: 'ตั้งวงดื่มชาและเล่นบอร์ดเกมเบาๆ กับกลุ่มเพื่อนในแคมป์',
        effectHint:
          'เพิ่มความสนิทสนมในแคมป์ทีมชาติและช่วยคลายความเครียดก่อนแมตช์สำคัญ',
        moraleDelta: 2,
        fatigueDelta: -2,
        teammateDelta: 3,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'บรรยากาศเป็นกันเองในโรงแรมเก็บตัวช่วยให้ทุกคนในทีมชาติผ่อนคลายและกลมเกลียวขึ้น',
      },
      {
        id: 'nt_early_stretch_sleep',
        label: 'ยืดเหยียดกล้ามเนื้อในห้องพักและเข้านอนตั้งแต่หัวค่ำ',
        effectHint:
          'ฟื้นฟูความสดของร่างกายได้เต็มที่พร้อมลงสนามในฟอร์มที่ดีที่สุด',
        moraleDelta: 1,
        fatigueDelta: -7,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'การนอนหลับเต็มอิ่มในแคมป์ทำให้เช้าวันใหม่ของคุณสดใสและมีพลังเต็มเปี่ยม',
      },
    ],
  },
  // --- Transfer Rumors / Transfer Window Context Pool ---
  {
    key: 'transfer_agent_hotline',
    category: 'MEDIA',
    sceneVariant: 'press_social',
    contextTag: 'transfer_rumors',
    isEligible: (ctx) => ctx.hasTransferRumors || ctx.isTransferWindowOpen,
    title: 'สายด่วนจากเอเย่นต์ท่ามกลางกระแสตลาดซื้อขาย',
    buildDescription: ({ agentName, rumorClubName, clubName }) =>
      rumorClubName
        ? `${agentName ? `เอเย่นต์ "${agentName}"` : 'เอเย่นต์ส่วนตัว'} โทรมาอัปเดตว่า ${rumorClubName} กำลังจับตาสถานการณ์ของคุณอย่างใกล้ชิด ขณะที่อนาคตกับ ${clubName} กำลังถูกสื่อจับจ้อง`
        : `${agentName ? `เอเย่นต์ "${agentName}"` : 'เอเย่นต์ส่วนตัว'} ติดต่อมาช่วงตลาดนักเตะเปิดเพื่อปรึกษาทิศทางดีลและการวางท่าทีต่อหน้าสื่อ`,
    buildOptions: ({ clubName }) => [
      {
        id: 'keep_options_open',
        label: 'ให้เอเย่นต์เปิดรับฟังข้อเสนออย่างเงียบๆ โดยไม่ให้ข่าวรั่ว',
        effectHint:
          'เตรียมความพร้อมเรื่องอนาคตโดยไม่สร้างแรงกระเพื่อมในห้องแต่งตัวมากเกินไป',
        moraleDelta: 2,
        fatigueDelta: 1,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 1,
        resultText: 'คุณวางแผนอนาคตอย่างรอบคอบโดยยังคงรักษาบรรยากาศการทำงานที่สโมสรไว้ได้',
      },
      {
        id: 'commit_present_club',
        label: `ย้ำกับเอเย่นต์ว่าขอโฟกัสเต็มร้อยกับ ${clubName} ในตอนนี้`,
        effectHint:
          'แสดงความภักดีและความนิ่งให้สโมสรปัจจุบันประทับใจ แต่อาจชะลอโอกาสเจรจาดีลใหม่ชั่วคราว',
        moraleDelta: 1,
        fatigueDelta: -1,
        teammateDelta: 1,
        managerDelta: 2,
        boardDelta: 2,
        reputationDelta: 1,
        resultText: `ท่าทีที่หนักแน่นของคุณส่งสัญญาณชัดเจนว่าคุณทุ่มเทให้ ${clubName} เต็มที่`,
      },
    ],
  },
  {
    key: 'transfer_locker_farewell_talk',
    category: 'TEAMMATE',
    sceneVariant: 'locker_room',
    contextTag: 'transfer_rumors',
    isEligible: (ctx) => ctx.hasTransferRumors || ctx.isTransferWindowOpen,
    title: 'เพื่อนร่วมทีมซักถามตรงๆ เรื่องข่าวย้ายทีม',
    getTargetTeammate: (ctx) => ctx.peerMate,
    buildDescription: ({ peerMate, rumorClubName, clubName }) =>
      peerMate
        ? `หลังเห็นพาดหัวข่าวตลาดซื้อขาย "${peerMate.name}" (${peerMate.position}) เดินมาถามคุณตรงๆ ในห้องแต่งตัวว่าข่าวโยงกับ ${rumorClubName ?? 'สโมสรอื่น'} มีมูลความจริงแค่ไหน`
        : `กระแสข่าวย้ายออกจาก ${clubName} เริ่มสะพัด จนเพื่อนร่วมทีมหลายคนแอบถามไถ่ด้วยความเป็นห่วง`,
    buildOptions: ({ peerMate }) => {
      const mateLabel = peerMate ? peerMate.name : 'เพื่อนร่วมทีม';
      return [
        {
          id: 'reassure_teammates',
          label: `ยืนยันกับ ${mateLabel} ว่าตราบใดที่ยังอยู่จะสู้เต็มที่ทุกนัด`,
          effectHint:
            'รักษาสปิริตในห้องแต่งตัวและได้ใจเพื่อนร่วมทีมอย่างมากในสถานการณ์ที่เต็มไปด้วยข่าวลือ',
          moraleDelta: 1,
          fatigueDelta: 0,
          teammateDelta: 3,
          bondDelta: 5,
          managerDelta: 1,
          boardDelta: 1,
          reputationDelta: 1,
          resultText: `${mateLabel} และเพื่อนร่วมทีมโล่งใจและมั่นใจในความเป็นมืออาชีพของคุณ`,
        },
        {
          id: 'stay_cryptic_smile',
          label: 'ยิ้มรับแบบมีเลศนัยและบอกว่าฟุตบอลอะไรก็เกิดขึ้นได้',
          effectHint:
            'เพิ่มความน่าจับตาในตลาดและรักษาความได้เปรียบในการต่อรอง แต่อาจทำให้ห้องแต่งตัวหวั่นไหว',
          moraleDelta: 1,
          fatigueDelta: 0,
          teammateDelta: -2,
          bondDelta: -3,
          managerDelta: -1,
          boardDelta: -1,
          reputationDelta: 2,
          resultText: `คำตอบคลุมเครือของคุณยิ่งทำให้ ${mateLabel} และสื่อคาดเดาอนาคตของคุณกันไปต่างๆ นานา`,
        },
      ];
    },
  },
  {
    key: 'transfer_manager_future_chat',
    category: 'COACH',
    sceneVariant: 'tactics_room',
    contextTag: 'transfer_rumors',
    isEligible: (ctx) => ctx.hasTransferRumors || ctx.isTransferWindowOpen,
    title: 'กุนซือเรียกคุยตัวต่อตัวเรื่องแผนในตลาดนักเตะ',
    buildDescription: ({ clubName, rumorClubName }) =>
      rumorClubName
        ? `ผู้จัดการทีม ${clubName} เรียกคุณเข้าห้องทำงานหลังมีข่าวลือหนักกับ ${rumorClubName} เพื่อเช็กสภาพจิตใจและบทบาทในทีมระยะยาว`
        : `ช่วงตลาดซื้อขายเปิด กุนซือ ${clubName} ขอคุยเป็นการส่วนตัวเพื่อประเมินความมุ่งมั่นของคุณกับแผนการทำทีม`,
    buildOptions: () => [
      {
        id: 'honest_professional_talk',
        label: 'พูดคุยอย่างเปิดอกและยืนยันความพร้อมในสนามซ้อมเสมอ',
        effectHint:
          'ได้รับความเคารพและความไว้วางใจจากผู้จัดการทีมมากขึ้นแม้ข่าวลือยังไม่จาง',
        moraleDelta: 2,
        fatigueDelta: 0,
        teammateDelta: 0,
        managerDelta: 3,
        boardDelta: 2,
        reputationDelta: 0,
        resultText: 'การสนทนาที่ตรงไปตรงมาทำให้กุนซือเชื่อมั่นในความเป็นมืออาชีพของคุณ',
      },
      {
        id: 'hint_ambition_move',
        label: 'บอกตรงๆ ว่าต้องการโอกาสลงเล่นและเวทีที่ท้าทายยิ่งขึ้น',
        effectHint:
          'แสดงความทะเยอทะยานชัดเจน แต่อาจทำให้ผู้จัดการทีมเริ่มมองหาตัวเลือกสำรองเผื่อไว้',
        moraleDelta: 1,
        fatigueDelta: 1,
        teammateDelta: 0,
        managerDelta: -2,
        boardDelta: -2,
        reputationDelta: 2,
        resultText: 'กุนซือรับฟังความทะเยอทะยานของคุณแม้บรรยากาศในห้องทำงานจะเคร่งเครียดขึ้นเล็กน้อย',
      },
    ],
  },
  {
    key: 'transfer_carpark_ambush',
    category: 'MEDIA',
    sceneVariant: 'press_social',
    contextTag: 'transfer_rumors',
    isEligible: (ctx) => ctx.hasTransferRumors || ctx.isTransferWindowOpen,
    title: 'นักข่าวตลาดซื้อขายดักรอหน้าประตูศูนย์ฝึก',
    buildDescription: ({ rumorClubName }) =>
      `ทันทีที่คุณขับรถออกจากศูนย์ฝึก นักข่าวสายตลาดนักเตะยื่นไมค์ถามทันทีว่า "ตกลงข่าวลือกับ ${rumorClubName ?? 'สโมสรคู่แข่ง'} ใกล้ปิดดีลแล้วหรือยัง?"`,
    buildOptions: () => [
      {
        id: 'no_comment_drive_off',
        label: 'ยิ้มให้กล้องแล้วตอบสั้นๆ ว่า "ขอโฟกัสแค่เกมนัดหน้าครับ"',
        effectHint:
          'คุมเกมสื่อได้นิ่งสนิท รักษาความสัมพันธ์ที่ดีกับบอร์ดและสโมสร',
        moraleDelta: 0,
        fatigueDelta: 0,
        teammateDelta: 1,
        managerDelta: 2,
        boardDelta: 2,
        reputationDelta: 1,
        resultText: 'การตอบแบบมืออาชีพช่วยลดไฟข่าวลือลงและได้คำชมจากฝ่ายประชาสัมพันธ์สโมสร',
      },
      {
        id: 'tease_big_news',
        label: 'ทิ้งคำพูดชวนลุ้นว่า "รอดูความคืบหน้าในอีกไม่กี่วันข้างหน้า"',
        effectHint:
          'ปั่นกระแสข่าวและยอดพูดถึงในโซเชียลพุ่งแรง แต่เสี่ยงโดนบอร์ดบริหารและโค้ชตำหนิ',
        moraleDelta: 1,
        fatigueDelta: 1,
        teammateDelta: -1,
        managerDelta: -2,
        boardDelta: -3,
        reputationDelta: 3,
        riskChance: 0.25,
        riskOutcome: {
          boardDelta: -3,
          managerDelta: -2,
          moraleDelta: -2,
          resultText: 'คลิปคำพูดของคุณกลายเป็นพาดหัวข่าวใหญ่จนบอร์ดบริหารเรียกไปตักเตือนทันที',
        },
        resultText: 'ประโยคสั้นๆ ของคุณกลายเป็นประเด็นร้อนในหน้าฟีดข่าวซื้อขายตลอดทั้งวัน',
      },
    ],
  },
  {
    key: 'transfer_scout_showcase_drill',
    category: 'FITNESS',
    sceneVariant: 'training_pitch',
    contextTag: 'transfer_rumors',
    isEligible: (ctx) => ctx.hasTransferRumors || ctx.isTransferWindowOpen,
    title: 'แมวมองต่างแดนแอบมาเช็กฟอร์มถึงสนามซ้อม',
    buildDescription: ({ rumorClubName }) =>
      `มีรายงานว่าทีมแมวมองจาก ${rumorClubName ?? 'สโมสรต่างลีก'} เดินทางมาสังเกตการณ์ซ้อมประจำสัปดาห์เพื่อประเมินความฟิตและความคล่องตัวของคุณ`,
    buildOptions: () => [
      {
        id: 'impress_scouts_sprint',
        label: 'เร่งสปีดและโชว์จังหวะเลี้ยงกินตัวเต็มกำลังต่อหน้าแมวมอง',
        effectHint:
          'มีโอกาสพัฒนาสปีดและความโดดเด่นเข้าตาแมวมอง แต่ต้องใช้พลังงานร่างกายหนักขึ้น',
        moraleDelta: 2,
        fatigueDelta: 9,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 3,
        bonusStat: 'pace',
        bonusStatChance: 0.24,
        resultText: 'สปีดและจังหวะฉีกหนีตัวประกบของคุณทำให้แมวมองจดบันทึกไม่หยุด',
      },
      {
        id: 'play_steady_team_role',
        label: 'ซ้อมตามจังหวะปกติและเน้นความเข้าใจเกมร่วมกับเพื่อน',
        effectHint:
          'ถนอมความฟิตของร่างกายและแสดงวินัยการเล่นเป็นทีมอย่างสม่ำเสมอ',
        moraleDelta: 1,
        fatigueDelta: 1,
        teammateDelta: 2,
        managerDelta: 2,
        boardDelta: 1,
        reputationDelta: 1,
        resultText: 'ความนิ่งและการจ่ายบอลที่แน่นอนของคุณสร้างความประทับใจได้อย่างเป็นธรรมชาติ',
      },
    ],
  },
  {
    key: 'transfer_city_relocation_offer',
    category: 'LIFESTYLE',
    sceneVariant: 'nightclub',
    contextTag: 'transfer_rumors',
    isEligible: (ctx) => ctx.hasTransferRumors,
    title: 'นายหน้าส่งข้อมูลที่พักและไลฟ์สไตล์เมืองใหม่มาให้ดู',
    buildDescription: ({ rumorClubName }) =>
      `ตัวแทนเจรจาส่งโบรชัวร์ย่านที่พักสุดหรูและสิ่งอำนวยความสะดวกใกล้สโมสร ${rumorClubName ?? 'เป้าหมายใหม่'} มาให้คุณพิจารณาล่วงหน้า`,
    buildOptions: ({ clubName }) => [
      {
        id: 'browse_new_lifestyle',
        label: 'เปิดดูรายละเอียดและวางแผนการใช้ชีวิตหากต้องย้ายเมืองจริง',
        effectHint:
          'ช่วยเพิ่มความตื่นเต้นและแรงจูงใจในการก้าวสู่บทใหม่ของอาชีพ',
        moraleDelta: 2,
        fatigueDelta: 0,
        teammateDelta: 0,
        managerDelta: -1,
        boardDelta: 0,
        reputationDelta: 1,
        resultText: 'คุณได้เห็นภาพอนาคตที่ชัดเจนขึ้นและมีความกระตือรือร้นในการพัฒนาตัวเองต่อ',
      },
      {
        id: 'close_brochure_focus',
        label: `ปิดเอกสารไว้ก่อนแล้วโฟกัสกับงานปัจจุบันที่ ${clubName}`,
        effectHint:
          'ช่วยรักษาสมาธิไม่ให้วอกแวกและเก็บความสดของสภาพจิตใจไว้ในสนาม',
        moraleDelta: 1,
        fatigueDelta: -3,
        teammateDelta: 1,
        managerDelta: 2,
        boardDelta: 1,
        reputationDelta: 0,
        resultText: 'คุณไม่ปล่อยให้สิ่งเร้าภายนอกดึงสมาธิไปจากเป้าหมายในสัปดาห์นี้',
      },
    ],
  },
  // --- Hot Form / High Momentum Context Pool ---
  {
    key: 'hotform_viral_highlight',
    category: 'FANS',
    sceneVariant: 'press_social',
    contextTag: 'hot_form',
    isEligible: (ctx) => ctx.isHotForm,
    title: 'คลิปไฮไลต์ฟอร์มร้อนแรงของคุณไวรัลทะลุล้านวิว',
    buildDescription: ({ recentGoals, lastRating }) =>
      recentGoals > 0
        ? `จังหวะทำประตูและฟอร์มเรตติ้ง ${lastRating.toFixed(1)} จากนัดล่าสุดของคุณถูกตัดต่อเป็นคลิปไฮไลต์ยอดนิยมจนแฟนบอลทั่วลีกพูดถึงไม่หยุด`
        : `ฟอร์มอันยอดเยี่ยมระดับ ${lastRating.toFixed(1)} ในช่วงหลังทำให้คลิปทักษะของคุณติดเทรนด์โซเชียลตลอดสัปดาห์`,
    buildOptions: () => [
      {
        id: 'repost_thank_supporters',
        label: 'รีโพสต์คลิปพร้อมข้อความขอบคุณแรงเชียร์จากแฟนบอลทุกคน',
        effectHint:
          'ต่อยอดกระแสความนิยมและเติมความมั่นใจอย่างรวดเร็วในหมู่แฟนบอล',
        moraleDelta: 2,
        fatigueDelta: 1,
        teammateDelta: 1,
        managerDelta: 1,
        boardDelta: 1,
        reputationDelta: 4,
        resultText: 'ยอดผู้ติดตามและเสียงชื่นชมในคอมเมนต์พุ่งกระฉูด กลายเป็นแรงส่งชั้นดีให้คุณ',
      },
      {
        id: 'stay_humble_grind',
        label: 'กดถูกใจเงียบๆ แล้วเก็บความมุ่งมั่นไปซ้อมต่อในสนาม',
        effectHint:
          'แสดงวุฒิภาวะของผู้เล่นระดับท็อปและได้ใจกุนซือเต็มๆ',
        moraleDelta: 1,
        fatigueDelta: -2,
        teammateDelta: 1,
        managerDelta: 3,
        boardDelta: 1,
        reputationDelta: 2,
        resultText: 'ความนิ่งแม้กำลังอยู่ในช่วงขาขึ้นทำให้สตาฟฟ์โค้ชมองคุณเป็นมืออาชีพตัวจริง',
      },
    ],
  },
  {
    key: 'hotform_coach_film_praise',
    category: 'COACH',
    sceneVariant: 'tactics_room',
    contextTag: 'hot_form',
    isEligible: (ctx) => ctx.isHotForm,
    title: 'กุนซือเปิดคลิปฟอร์มคุณเป็นตัวอย่างให้ทั้งทีมศึกษา',
    buildDescription: ({ clubName }) =>
      `ในการประชุมทีม ${clubName} กุนซือหยิบคลิปการเคลื่อนที่และการตัดสินใจของคุณช่วงหลังขึ้นมาเปิดเป็นแบบอย่างต่อหน้าเพื่อนร่วมทีมทุกคน`,
    buildOptions: () => [
      {
        id: 'share_tactical_insight',
        label: 'ลุกขึ้นอธิบายมุมมองการอ่านจังหวะเกมให้เพื่อนร่วมทีมฟัง',
        effectHint:
          'ยกระดับบารมีผู้นำในห้องแต่งตัวและเสริมความเข้าใจเกมกับสตาฟฟ์โค้ช',
        moraleDelta: 2,
        fatigueDelta: 1,
        teammateDelta: 3,
        managerDelta: 3,
        boardDelta: 1,
        reputationDelta: 1,
        resultText: 'เพื่อนร่วมทีมปรบมือให้คำแนะนำของคุณ บรรยากาศความเชื่อมั่นในทีมพุ่งสูง',
      },
      {
        id: 'smile_credit_team',
        label: 'ยิ้มรับคำชมและยกความดีความชอบให้บอลจากเพื่อนร่วมทีม',
        effectHint:
          'ได้ใจทั้งเพื่อนร่วมทีมและโค้ชโดยไม่สร้างความกดดันหรืออีโก้เกินจำเป็น',
        moraleDelta: 2,
        fatigueDelta: 0,
        teammateDelta: 3,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: 1,
        resultText: 'ความถ่อมตัวในช่วงท็อปฟอร์มทำให้เพื่อนร่วมทีมยิ่งอยากซัพพอร์ตคุณในสนาม',
      },
    ],
  },
  {
    key: 'hotform_celebration_invite',
    category: 'LIFESTYLE',
    sceneVariant: 'nightclub',
    contextTag: 'hot_form',
    isEligible: (ctx) => ctx.isHotForm,
    title: 'โปรโมเตอร์ดังชวนเปิดโซน VIP ฉลองฟอร์มฮอต',
    buildDescription: ({ lastMotm }) =>
      lastMotm
        ? 'หลังคว้ารางวัล Man of the Match และโชว์ฟอร์มสุดฮอต เลานจ์สุดหรูในเมืองติดต่อเชิญคุณไปเป็นแขก VIP พิเศษคืนวันพุธ'
        : 'ด้วยฟอร์มที่กำลังเข้าฝัก กลุ่มคนดังในเมืองส่งการ์ดเชิญคุณไปร่วมงานปาร์ตี้เอ็กซ์คลูซีฟกลางสัปดาห์',
    buildOptions: () => [
      {
        id: 'attend_vip_celebration',
        label: 'แวะไปร่วมงานฉลองและดื่มด่ำกับบรรยากาศช่วงขาขึ้น',
        effectHint:
          'เพิ่มชื่อเสียงและอารมณ์คึกคักส่วนตัว แต่ต้องแลกกับความล้าและเสี่ยงข่าวซุบซิบหากอยู่ดึกเกินไป',
        moraleDelta: 2,
        fatigueDelta: 10,
        teammateDelta: 0,
        managerDelta: -1,
        boardDelta: 0,
        reputationDelta: 3,
        riskChance: 0.25,
        riskOutcome: {
          moraleDelta: -2,
          managerDelta: -3,
          reputationDelta: -2,
          resultText: 'สื่อสายบันเทิงลงภาพคุณกลับดึกจนกุนซือเตือนเรื่องการรักษาฟอร์มต่อเนื่อง',
        },
        resultText: 'คุณเป็นจุดสนใจของงานตลอดค่ำคืนและกลับถึงบ้านด้วยความมั่นใจเต็มเปี่ยม',
      },
      {
        id: 'decline_stay_locked_in',
        label: 'ขอบคุณแล้วปฏิเสธเพื่อรักษาความสดและความต่อเนื่องของฟอร์ม',
        effectHint:
          'ถนอมความฟิตให้ฟอร์มร้อนแรงเดินหน้าต่อได้อย่างมั่นคงและได้ใจสตาฟฟ์โค้ช',
        moraleDelta: 1,
        fatigueDelta: -5,
        teammateDelta: 0,
        managerDelta: 2,
        boardDelta: 1,
        reputationDelta: 1,
        resultText: 'คุณไม่หลงระเริงไปกับแสงสีและรักษามาตรฐานร่างกายได้อย่างยอดเยี่ยม',
      },
    ],
  },
  {
    key: 'hotform_opponent_target_prep',
    category: 'FITNESS',
    sceneVariant: 'physio_lab',
    contextTag: 'hot_form',
    isEligible: (ctx) => ctx.isHotForm,
    title: 'โค้ชฟิตเนสเตือนคู่แข่งจ้องเข้าหนักหลังฟอร์มคุณเข้าฝัก',
    buildDescription: () =>
      'จากฟอร์มร้อนแรงช่วงหลัง ทีมวิเคราะห์คาดว่าคู่แข่งนัดหน้าจะส่งตัวประกบติดและเข้าปะทะหนักใส่คุณตลอด 90 นาที',
    buildOptions: () => [
      {
        id: 'extra_balance_conditioning',
        label: 'เข้าโปรแกรมเสริมความแข็งแกร่งแกนกลางลำตัวและการทรงตัว',
        effectHint:
          'ช่วยเสริมความแกร่งรับมือแรงปะทะและมีลุ้นเพิ่มค่ากายภาพ แม้จะเหนื่อยเพิ่มเล็กน้อย',
        moraleDelta: 1,
        fatigueDelta: 6,
        teammateDelta: 0,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: 0,
        bonusStat: 'physical',
        bonusStatChance: 0.24,
        resultText: 'กล้ามเนื้อแกนกลางและจังหวะบังบอลของคุณแข็งแกร่งขึ้นจนรับมือการเข้าปะทะได้มั่นใจ',
      },
      {
        id: 'light_mobility_recovery',
        label: 'เน้นคลายกล้ามเนื้อและยืดเหยียดเพื่อให้ร่างกายคล่องตัวที่สุด',
        effectHint:
          'ลดความล้าและช่วยให้เคลื่อนที่หลบการเข้าสกัดได้พลิ้วขึ้น',
        moraleDelta: 1,
        fatigueDelta: -6,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'ร่างกายของคุณเบาสบายและคล่องตัวพร้อมรับมือแรงปะทะในเกมถัดไป',
      },
    ],
  },
  {
    key: 'hotform_teammate_combo_drill',
    category: 'TEAMMATE',
    sceneVariant: 'training_pitch',
    contextTag: 'hot_form',
    isEligible: (ctx) => ctx.isHotForm,
    title: 'คู่หูแนวรุกชวนซ้อมจังหวะทำชิ่งต่อยอดฟอร์มฮอต',
    getTargetTeammate: (ctx) => ctx.attackerMate,
    buildDescription: ({ attackerMate }) =>
      attackerMate
        ? `"${attackerMate.name}" (${attackerMate.position}) ชวนคุณอยู่ซ้อมจังหวะทำชิ่งและวิ่งสอดหลังไลน์ต่ออีก 30 นาที เพื่อต่อยอดความเข้าขาจากฟอร์มช่วงหลัง`
        : 'แนวรุกแกนหลักของทีมชวนคุณอยู่ซ้อมจังหวะเข้าทำพิเศษต่อหลังซ้อมหลักเพื่อรักษาโมเมนตัมสุดร้อนแรง',
    buildOptions: ({ attackerMate }) => {
      const mateLabel = attackerMate ? attackerMate.name : 'คู่หูแนวรุก';
      return [
        {
          id: 'join_combo_drill',
          label: `อยู่ซ้อมจังหวะประสานงานกับ ${mateLabel} ต่อจนลงตัว`,
          effectHint:
            'เพิ่มความสนิทและเคมีเกมรุกกับเพื่อนร่วมทีมอย่างมาก พร้อมลุ้นพัฒนาทักษะการเลี้ยงหรือจ่ายบอล',
          moraleDelta: 2,
          fatigueDelta: 6,
          teammateDelta: 3,
          bondDelta: 6,
          managerDelta: 2,
          boardDelta: 0,
          reputationDelta: 1,
          bonusStat: 'dribbling',
          bonusStatChance: 0.22,
          resultText: `จังหวะรับส่งบอลระหว่างคุณกับ ${mateLabel} คมกริบและรู้ใจกันแทบไม่ต้องมอง`,
        },
        {
          id: 'save_legs_brief_chat',
          label: `ซ้อมจังหวะเบาๆ พอเป็นพิธีแล้วพักถนอมแรงกับ ${mateLabel}`,
          effectHint:
            'ยังได้ทบทวนความเข้าใจเกมโดยไม่ทำให้กล้ามเนื้อล้าเกินไป',
          moraleDelta: 1,
          fatigueDelta: -2,
          teammateDelta: 2,
          bondDelta: 3,
          managerDelta: 0,
          boardDelta: 0,
          reputationDelta: 0,
          resultText: `คุณและ ${mateLabel} แลกเปลี่ยนสัญญาณมือในสนามและเก็บความสดไว้ลุยวันแข่ง`,
        },
      ];
    },
  },
  {
    key: 'hotform_commercial_rush',
    category: 'MEDIA',
    sceneVariant: 'press_social',
    contextTag: 'hot_form',
    isEligible: (ctx) => ctx.isHotForm,
    title: 'เอเจนซีรุมติดต่อถ่ายโฆษณาด่วนระหว่างกระแสกำลังมาแรง',
    buildDescription: ({ ovr }) =>
      `ด้วยฟอร์มระดับท็อปในช่วงสัปดาห์ที่ผ่านมา เอเจนซีโฆษณาติดต่อขอคิวถ่ายสปอตโฆษณาด่วนค่าตัวงามแบบวันเดียวจบ (ประเมินพลัง ${ovr})`,
    buildOptions: ({ ovr }) => {
      const fee = Math.round((1800 + Math.max(0, ovr - 62) * 150) / 100) * 100;
      return [
        {
          id: 'shoot_quick_commercial',
          label: 'ตอบตกลงถ่ายโฆษณาสั้นช่วงบ่ายรับค่าตัวพิเศษ',
          effectHint:
            'รับรายได้ก้อนงามและเพิ่มชื่อเสียงในตลาด แต่ตารางถ่ายทำอาจทำให้เหนื่อยเพิ่มเล็กน้อย',
          moraleDelta: 1,
          fatigueDelta: 8,
          teammateDelta: 0,
          managerDelta: -1,
          boardDelta: 1,
          reputationDelta: 3,
          moneyDelta: fee,
          resultText: 'การถ่ายทำผ่านไปอย่างราบรื่น คุณรับค่าตอบแทนก้อนโตและมีชื่อติดป้ายโฆษณาใหญ่',
        },
        {
          id: 'defer_commercial_offseason',
          label: 'ขอเลื่อนคิวถ่ายไปช่วงพักเบรกเพื่อทุ่มสมาธิให้ฟอร์มในสนาม',
          effectHint:
            'รักษาความต่อเนื่องของผลงานและได้คะแนนความทุ่มเทจากสโมสร',
          moraleDelta: 1,
          fatigueDelta: -3,
          teammateDelta: 0,
          managerDelta: 2,
          boardDelta: 1,
          reputationDelta: 0,
          resultText: 'สโมสรชื่นชมการจัดลำดับความสำคัญของคุณที่วางฟุตบอลไว้เหนือสิ่งอื่นใด',
        },
      ];
    },
  },
  // --- Expanded General & Situational Pool ---
  {
    key: 'academy_mentoring_session',
    category: 'TEAMMATE',
    sceneVariant: 'training_pitch',
    contextTag: 'general',
    title: 'อาสาสอนทักษะให้นักเตะอะคาเดมีช่วงเย็น',
    getTargetTeammate: (ctx) => ctx.youthMate,
    buildDescription: ({ clubName, youthMate }) =>
      youthMate
        ? `สตาฟฟ์เยาวชนของ ${clubName} ชวนคุณและ "${youthMate.name}" ไปร่วมติวเทคนิคให้เด็กอะคาเดมีรุ่น U17 หลังซ้อมชุดใหญ่เสร็จ`
        : `สตาฟฟ์อะคาเดมีของ ${clubName} เชิญคุณไปเป็นวิทยากรพิเศษสอนทักษะการเล่นให้เยาวชนในช่วงเย็น`,
    buildOptions: ({ youthMate }) => {
      const mateLabel = youthMate ? youthMate.name : 'กลุ่มดาวรุ่ง';
      return [
        {
          id: 'mentor_academy_kids',
          label: `ลงสนามติวทักษะให้น้องๆ ร่วมกับ ${mateLabel} อย่างเต็มที่`,
          effectHint:
            'ได้ใจสโมสร แฟนบอล และรุ่นน้องในทีม พร้อมลุ้นพัฒนาเซนส์การจ่ายบอล แต่เสียแรงซ้อมเพิ่ม',
          moraleDelta: 2,
          fatigueDelta: 5,
          teammateDelta: 3,
          bondDelta: 4,
          managerDelta: 2,
          boardDelta: 2,
          reputationDelta: 2,
          bonusStat: 'passing',
          bonusStatChance: 0.18,
          resultText: `เด็กๆ อะคาเดมีตื่นเต้นกับการสอนของคุณ และ ${mateLabel} ก็ชื่นชมความเป็นพี่ใหญ่ของคุณ`,
        },
        {
          id: 'short_qna_talk',
          label: 'แวะพูดคุยให้กำลังใจและตอบคำถามสั้นๆ ก่อนกลับไปพักฟื้น',
          effectHint:
            'สร้างแรงบันดาลใจให้น้องๆ โดยยังถนอมความสดของร่างกายไว้ได้',
          moraleDelta: 1,
          fatigueDelta: -1,
          teammateDelta: 1,
          managerDelta: 1,
          boardDelta: 1,
          reputationDelta: 1,
          resultText: 'คำแนะนำสั้นๆ แต่ตรงจุดของคุณสร้างแรงฮึกเหิมให้นักเตะเยาวชนได้เป็นอย่างดี',
        },
      ];
    },
  },
  {
    key: 'jersey_signing_supporters',
    category: 'FANS',
    sceneVariant: 'training_pitch',
    contextTag: 'general',
    title: 'แฟนบอลรุ่นเล็กมาดักรอขอลายเซ็นหน้าสนามซ้อม',
    buildDescription: ({ clubName }) =>
      `กลุ่มเด็กๆ ในชุดแข่ง ${clubName} ยืนถือเสื้อและสมุดรอขอลายเซ็นคุณอยู่หน้าประตูศูนย์ฝึกท่ามกลางอากาศเย็น`,
    buildOptions: () => [
      {
        id: 'stay_sign_selfies',
        label: 'ลงจากรถไปเซ็นเสื้อ ถ่ายรูป และคุยกับน้องๆ จนครบทุกคน',
        effectHint:
          'เติมพลังใจและความรักจากแฟนบอลท้องถิ่นอย่างอบอุ่น โดยใช้เวลาช่วงเย็นเล็กน้อย',
        moraleDelta: 3,
        fatigueDelta: 2,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 2,
        reputationDelta: 3,
        resultText: 'ภาพคุณนั่งเซ็นเสื้อให้เด็กๆ ถูกแชร์ต่อจนแฟนบอลทั้งเมืองหลงรักความติดดินของคุณ',
      },
      {
        id: 'sign_few_rush_home',
        label: 'แวะเซ็นให้แถวหน้าอย่างรวดเร็วแล้วขอตัวรีบกลับพักผ่อน',
        effectHint:
          'ประหยัดเวลาและได้พักฟื้นร่างกายเร็วขึ้น',
        moraleDelta: 0,
        fatigueDelta: -3,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'คุณรักษากิจวัตรพักผ่อนได้ตามตารางโดยไม่ให้เด็กๆ มือเปล่ากลับบ้าน',
      },
    ],
  },
  {
    key: 'set_piece_extra_craft',
    category: 'COACH',
    sceneVariant: 'training_pitch',
    contextTag: 'general',
    title: 'ซ้อมลูกตั้งเตะและฟรีคิกพิเศษร่วมกับโค้ชผู้ช่วย',
    buildDescription: () =>
      'ผู้ช่วยโค้ชลูกตั้งเตะชวนคุณอยู่ซ้อมปั่นฟรีคิกและเปิดลูกเตะมุมเพิ่มเติมหลังเซสชันซ้อมทีมจบลง',
    buildOptions: () => [
      {
        id: 'drill_dead_balls',
        label: 'อยู่ฝึกปั่นลูกนิ่ง 40 ลูกจนจับน้ำหนักเท้าได้แม่นยำ',
        effectHint:
          'มีโอกาสพัฒนาความคมในการยิงประตูและสร้างความประทับใจให้ทีมโค้ช แลกกับความล้าที่เพิ่มขึ้น',
        moraleDelta: 1,
        fatigueDelta: 8,
        teammateDelta: 0,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: 1,
        bonusStat: 'shooting',
        bonusStatChance: 0.26,
        resultText: 'ลูกปั่นโค้งข้ามกำแพงของคุณเข้าเป้าหลายลูกติดจนโค้ชลูกนิ่งยิ้มแก้มปริ',
      },
      {
        id: 'focus_positioning_only',
        label: 'ซ้อมเฉพาะการอ่านจังหวะวิ่งทำทางเบาๆ เพื่อเลี่ยงการล้ากล้ามเนื้อ',
        effectHint:
          'ประหยัดแรงกล้ามเนื้อขาไว้พร้อมสำหรับเกมสุดสัปดาห์',
        moraleDelta: 0,
        fatigueDelta: -2,
        teammateDelta: 1,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'คุณเก็บรายละเอียดการเคลื่อนที่ได้ครบโดยไม่ฝืนกล้ามเนื้อมากเกินไป',
      },
    ],
  },
  {
    key: 'mobility_yoga_lab',
    category: 'FITNESS',
    sceneVariant: 'physio_lab',
    contextTag: 'general',
    title: 'เซสชันโยคะฟื้นฟูข้อต่อและความยืดหยุ่นกล้ามเนื้อ',
    buildDescription: () =>
      'ผู้เชี่ยวชาญด้านชีวกลศาสตร์ของสโมสรจัดคลาสโยคะยืดเหยียดและการทรงตัวสำหรับนักเตะที่ต้องการเพิ่มความคล่องตัว',
    buildOptions: () => [
      {
        id: 'full_mobility_flow',
        label: 'เข้าคลาสยืดเหยียดและฝึกการทรงตัวเต็ม 1 ชั่วโมง',
        effectHint:
          'ช่วยลดความตึงล้าของร่างกายและมีลุ้นเพิ่มความคล่องแคล่วในการควบคุมบอล',
        moraleDelta: 1,
        fatigueDelta: -9,
        teammateDelta: 1,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        bonusStat: 'dribbling',
        bonusStatChance: 0.18,
        resultText: 'หลังจบคลาสข้อต่อและกล้ามเนื้อสะโพกของคุณคลายตัวและเคลื่อนไหวได้ลื่นไหลขึ้นมาก',
      },
      {
        id: 'quick_stretch_massage',
        label: 'ทำแค่ท่ายืดพื้นฐาน 15 นาทีแล้วไปนวดผ่อนคลายเบาๆ',
        effectHint:
          'ฟื้นฟูร่างกายได้อย่างสบายๆ ไม่มีภาระหนัก',
        moraleDelta: 2,
        fatigueDelta: -5,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'คุณรู้สึกสดชื่นและผ่อนคลายทั้งร่างกายและจิตใจ',
      },
    ],
  },
  {
    key: 'club_documentary_filming',
    category: 'MEDIA',
    sceneVariant: 'locker_room',
    contextTag: 'general',
    title: 'ทีมงานถ่ายทำสารคดีสโมสรขอตามติดชีวิตวันซ้อม',
    buildDescription: ({ clubName }) =>
      `กองถ่ายสารคดีเบื้องหลังของ ${clubName} ขออนุญาตติดไมโครโฟนและตามเก็บภาพบรรยากาศของคุณตั้งแต่ห้องแต่งตัวจนถึงสนามซ้อม`,
    buildOptions: () => [
      {
        id: 'be_open_camera',
        label: 'เปิดใจเล่าเบื้องหลังความมุ่งมั่นและเล่นมุกเป็นกันเองกับกล้อง',
        effectHint:
          'ช่วยเพิ่มความนิยมและได้ใจฝ่ายสื่อสโมสร แต่อาจเสียสมาธิในการซ้อมเล็กน้อย',
        moraleDelta: 2,
        fatigueDelta: 3,
        teammateDelta: 1,
        managerDelta: 0,
        boardDelta: 2,
        reputationDelta: 3,
        resultText: 'ฟุตเทจของคุณมีเสน่ห์และเป็นธรรมชาติจนทีมงานยกให้เป็นตัวชูโรงของตอนนั้น',
      },
      {
        id: 'keep_low_key_camera',
        label: 'ขอให้ถ่ายเฉพาะภาพซ้อมห่างๆ เพื่อรักษาสมาธิเต็มที่',
        effectHint:
          'รักษาวินัยและความนิ่งในการเตรียมทีมโดยไม่เสียจังหวะ',
        moraleDelta: 0,
        fatigueDelta: -1,
        teammateDelta: 1,
        managerDelta: 2,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'โค้ชชื่นชมความเอาจริงเอาจังของคุณที่ไม่ยอมให้กล้องมารบกวนงานในสนาม',
      },
    ],
  },
  {
    key: 'squad_console_tournament',
    category: 'LIFESTYLE',
    sceneVariant: 'locker_room',
    contextTag: 'general',
    title: 'เพื่อนร่วมทีมจัดทัวร์นาเมนต์เกมฟุตบอลหลังซ้อม',
    getTargetTeammate: (ctx) => ctx.peerMate,
    buildDescription: ({ peerMate }) =>
      peerMate
        ? `"${peerMate.name}" (${peerMate.position}) เปิดห้องสันทนาการสโมสรชวนเพื่อนๆ แข่งเกมฟุตบอลแบบแพ้คัดออกช่วงบ่ายวันว่าง`
        : 'เพื่อนร่วมทีมนัดรวมตัวในห้องพักนักกีฬาเพื่อดวลเกมฟุตบอลกระชับมิตรช่วงบ่าย',
    buildOptions: ({ peerMate }) => {
      const mateLabel = peerMate ? peerMate.name : 'เพื่อนร่วมทีม';
      return [
        {
          id: 'join_console_cup',
          label: `ลงแข่งจับคู่กับ ${mateLabel} ลุ้นแชมป์ห้องสันทนาการ`,
          effectHint:
            'เติมความสุขและความสนิทสนมในห้องแต่งตัวได้อย่างดีเยี่ยมโดยไม่เปลืองแรงมาก',
          moraleDelta: 3,
          fatigueDelta: 2,
          teammateDelta: 3,
          bondDelta: 5,
          managerDelta: 0,
          boardDelta: 0,
          reputationDelta: 0,
          resultText: `เสียงเชียร์และเสียงฮาตลอดการแข่งขันทำให้คุณกับ ${mateLabel} สนิทกันยิ่งกว่าเดิม`,
        },
        {
          id: 'watch_briefly_rest',
          label: 'นั่งดูคู่เปิดสนามขำๆ สักพักแล้วขอตัวไปงีบพักเอาแรง',
          effectHint:
            'ได้ร่วมวงกับเพื่อนเล็กน้อยพร้อมได้พักผ่อนฟื้นฟูร่างกาย',
          moraleDelta: 1,
          fatigueDelta: -5,
          teammateDelta: 1,
          bondDelta: 2,
          managerDelta: 1,
          boardDelta: 0,
          reputationDelta: 0,
          resultText: 'คุณได้ทั้งรอยยิ้มจากเพื่อนๆ และได้งีบพักให้ร่างกายกลับมาสดชื่น',
        },
      ];
    },
  },
  {
    key: 'cold_plunge_recovery_challenge',
    category: 'FITNESS',
    sceneVariant: 'physio_lab',
    contextTag: 'general',
    title: 'โปรแกรมสลับน้ำร้อน-น้ำเย็นเร่งการฟื้นตัว',
    buildDescription: () =>
      'ทีมวิทยาศาสตร์การกีฬาชวนนักเตะเข้าโปรแกรม Contrast Therapy แช่น้ำเย็นจัดสลับน้ำอุ่นเพื่อไล่กรดแลคติกหลังสัปดาห์ซ้อมหนัก',
    buildOptions: () => [
      {
        id: 'complete_ice_contrast',
        label: 'อดทนแช่น้ำเย็นจัดสลับน้ำอุ่นจนครบ 3 รอบตามเกณฑ์',
        effectHint:
          'ลดอาการล้าสะสมได้อย่างเห็นผลและช่วยเสริมความทนทานของร่างกาย',
        moraleDelta: 1,
        fatigueDelta: -11,
        teammateDelta: 1,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        bonusStat: 'physical',
        bonusStatChance: 0.16,
        resultText: 'แม้ช่วงแรกจะหนาวสั่นสุดขีด แต่หลังครบเซตขาสองข้างของคุณเบาสบายขึ้นอย่างชัดเจน',
      },
      {
        id: 'warm_hydro_only',
        label: 'เลือกแช่สระน้ำอุ่นผ่อนคลายเบาๆ แทนน้ำแข็งจัด',
        effectHint:
          'สบายตัวและเติมขวัญกำลังใจ โดยช่วยคลายความล้าได้ในระดับพอเหมาะ',
        moraleDelta: 2,
        fatigueDelta: -5,
        teammateDelta: 0,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'ความอุ่นของสระธาราบำบัดช่วยให้คุณผ่อนคลายและหายเครียดจากการซ้อม',
      },
    ],
  },
  {
    key: 'tactical_chalkboard_review',
    category: 'COACH',
    sceneVariant: 'tactics_room',
    contextTag: 'general',
    title: 'วิเคราะห์แผนเจาะแนวรับคู่แข่งนัดถัดไปแบบตัวต่อตัว',
    buildDescription: () =>
      'ผู้จัดการทีมชวนคุณนั่งดูแผนผังยืนตำแหน่งและช่องว่างระหว่างไลน์ของคู่แข่งเกมถัดไปในห้องแท็กติกช่วงบ่าย',
    buildOptions: () => [
      {
        id: 'study_passing_lanes',
        label: 'เจาะลึกช่องทางจ่ายบอลทะลุไลน์และจังหวะวิ่งเชื่อมเกม',
        effectHint:
          'ได้ใจผู้จัดการทีมและมีลุ้นเพิ่มความเฉียบคมในการจ่ายบอล',
        moraleDelta: 1,
        fatigueDelta: 2,
        teammateDelta: 1,
        managerDelta: 3,
        boardDelta: 0,
        reputationDelta: 0,
        bonusStat: 'passing',
        bonusStatChance: 0.22,
        resultText: 'คุณมองเห็นจุดอ่อนในแนวรับคู่แข่งชัดเจนขึ้นมากและโค้ชพอใจความกระตือรือร้นของคุณ',
      },
      {
        id: 'study_defensive_pressing',
        label: 'เน้นศึกษาจังหวะบีบเพรสซิ่งและพื้นที่ต้องช่วยปิดเกมรับ',
        effectHint:
          'แสดงวินัยเกมรับให้โค้ชเห็นและมีลุ้นพัฒนาทักษะการป้องกัน',
        moraleDelta: 1,
        fatigueDelta: 2,
        teammateDelta: 1,
        managerDelta: 3,
        boardDelta: 0,
        reputationDelta: 0,
        bonusStat: 'defending',
        bonusStatChance: 0.22,
        resultText: 'การอ่านจังหวะดักบอลของคุณแม่นยำขึ้นตามแผนที่กุนซือวางไว้',
      },
    ],
  },
  {
    key: 'barber_media_day_look',
    category: 'LIFESTYLE',
    sceneVariant: 'nightclub',
    contextTag: 'general',
    title: 'ช่างตัดผมชื่อดังแวะมาปรับลุคก่อนวันถ่ายภาพสโมสร',
    buildDescription: ({ clubName }) =>
      `สโมสร ${clubName} มีคิวถ่ายภาพโปรโมตประจำเดือน เพื่อนร่วมทีมแนะนำช่างตัดผมสายเซเลบมาให้บริการถึงที่พัก`,
    buildOptions: () => [
      {
        id: 'fresh_fade_style',
        label: 'จัดทรงใหม่สุดเนี้ยบพร้อมถ่ายรูปโปรโมตลงโซเชียล',
        effectHint:
          'เสริมความมั่นใจและภาพลักษณ์ให้ดูโดดเด่นสะดุดตา แลกกับค่าบริการเล็กน้อย',
        moraleDelta: 3,
        fatigueDelta: 0,
        teammateDelta: 1,
        managerDelta: 0,
        boardDelta: 0,
        reputationDelta: 2,
        moneyDelta: -300,
        resultText: 'ลุคใหม่สุดคมช่วยเพิ่มความมั่นใจให้คุณและได้รับคำชมจากเพื่อนร่วมทีมเพียบ',
      },
      {
        id: 'simple_trim_save',
        label: 'ตัดแต่งเรียบง่ายพอเรียบร้อยแล้วเก็บเงินไว้ใช้เรื่องอื่น',
        effectHint:
          'ดูแลภาพลักษณ์ให้เรียบร้อยโดยไม่ต้องเสียค่าใช้จ่ายสูง',
        moraleDelta: 1,
        fatigueDelta: -1,
        teammateDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        reputationDelta: 0,
        resultText: 'คุณดูสุภาพเรียบร้อยพร้อมสำหรับวันถ่ายภาพโดยไม่ฟุ่มเฟือย',
      },
    ],
  },
];

const VIP_ASSET_OFF_PITCH_TEMPLATES: {
  requiredTier: LifestyleAssetTier;
  template: OffPitchTemplate;
}[] = [
  {
    requiredTier: 'condo',
    template: {
      key: 'vip_condo_gathering',
      category: 'LIFESTYLE',
      sceneVariant: 'locker_room',
      title: 'นัดดูบอล & ดินเนอร์ส่วนตัวที่คอนโดหรู',
      getTargetTeammate: (ctx) => ctx.captainMate,
      buildDescription: ({ captainMate }) =>
        captainMate
          ? `คุณเปิดคอนโดหรูใจกลางเมืองชวน ${captainMate.name} และแกนหลักในทีมมาชมเกมบิ๊กแมตช์และผ่อนคลายช่วงค่ำ`
          : 'คุณเปิดคอนโดหรูใจกลางเมืองต้อนรับเพื่อนร่วมทีมมาพักผ่อนและแลกเปลี่ยนมุมมองฟุตบอล',
      buildOptions: ({ captainMate }) => {
        const capName = captainMate ? captainMate.name : 'เพื่อนร่วมทีม';
        return [
          {
            id: 'host_vip_dinner',
            label: `เป็นเจ้าภาพจัดดินเนอร์สุดประทับใจให้ ${capName} และเพื่อนๆ`,
            effectHint:
              'ช่วยกระชับความสัมพันธ์ในห้องแต่งตัวและสร้างบรรยากาศที่ดีในทีม แต่อาจเสียเวลาพักผ่อนเล็กน้อย',
            moraleDelta: 3,
            fatigueDelta: 3,
            teammateDelta: 4,
            bondDelta: 6,
            managerDelta: 1,
            boardDelta: 1,
            reputationDelta: 2,
            resultText: `คืนสุดพิเศษที่คอนโดหรูทำให้ ${capName} และทุกคนในทีมสนิทสนมเป็นน้ำหนึ่งใจเดียวกันมากขึ้น`,
          },
          {
            id: 'quiet_balcony_recovery',
            label: 'นั่งพักชมวิวเมืองเงียบๆ พร้อมชวนเพื่อนคุยเรื่องแท็กติกเบาๆ',
            effectHint:
              'เน้นการพักผ่อนฟื้นฟูร่างกายพร้อมแลกเปลี่ยนมุมมองฟุตบอลแบบเรียบง่าย',
            moraleDelta: 2,
            fatigueDelta: -5,
            teammateDelta: 2,
            bondDelta: 3,
            managerDelta: 1,
            boardDelta: 0,
            reputationDelta: 1,
            resultText: 'บรรยากาศผ่อนคลายบนคอนโดช่วยรีเฟรชทั้งร่างกายและจิตใจได้อย่างยอดเยี่ยม',
          },
        ];
      },
    },
  },
  {
    requiredTier: 'sportscar',
    template: {
      key: 'vip_sportscar_feature',
      category: 'MEDIA',
      sceneVariant: 'press_social',
      title: 'นิตยสารดังขอถ่ายสกู๊ปรถสปอร์ตคู่ใจ',
      buildDescription: () =>
        'ภาพรถสปอร์ตของคุณหน้าสนามซ้อมกลายเป็นไวรัลในโซเชียล นิตยสารไลฟ์สไตล์ระดับประเทศติดต่อขอถ่ายสกู๊ปพิเศษ',
      buildOptions: ({ ovr }) => {
        const fee = Math.round((2400 + Math.max(0, ovr - 65) * 160) / 100) * 100;
        return [
          {
            id: 'accept_lifestyle_shoot',
            label: 'ตอบรับถ่ายแฟชั่นรถสปอร์ตและภาพลักษณ์ไลฟ์สไตล์',
            effectHint:
              'รับค่าตอบแทนพิเศษและเรียกกระแสความนิยม แต่อาจถูกวิจารณ์ว่าอวดรวยหากผลงานทีมสะดุด',
            moraleDelta: 2,
            fatigueDelta: 5,
            teammateDelta: 0,
            managerDelta: -1,
            boardDelta: 1,
            reputationDelta: 3,
            moneyDelta: fee,
            riskChance: 0.2,
            riskOutcome: {
              reputationDelta: -2,
              managerDelta: -2,
              resultText: 'กระแสโซเชียลบางส่วนวิจารณ์ว่าคุณห่วงภาพลักษณ์หรูหรามากกว่าการซ้อมในสนาม',
            },
            resultText: 'สกู๊ปสุดเท่กับรถสปอร์ตเรียกกระแสแฟนบอลอย่างคึกคัก พร้อมรับค่าตัวโปรโมตเรียบร้อย',
          },
          {
            id: 'donate_charity_drive',
            label: 'พาดาวรุ่งอะคาเดมีไปทำกิจกรรมมอบอุปกรณ์กีฬาเยาวชน',
            effectHint:
              'เสริมภาพลักษณ์นักฟุตบอลต้นแบบและได้ใจทั้งสโมสรและแฟนบอล แม้ต้องใช้พลังงานในช่วงวันว่าง',
            moraleDelta: 3,
            fatigueDelta: 4,
            teammateDelta: 3,
            managerDelta: 2,
            boardDelta: 2,
            reputationDelta: 4,
            resultText: 'สื่อชื่นชมภาพลักษณ์นักฟุตบอลต้นแบบที่ทั้งมีสไตล์และใส่ใจเยาวชน',
          },
        ];
      },
    },
  },
  {
    requiredTier: 'villa',
    template: {
      key: 'vip_villa_gala',
      category: 'FANS',
      sceneVariant: 'nightclub',
      title: 'คำเชิญร่วมงานกาล่า VIP & สปอนเซอร์ระดับพรีเมียม',
      buildDescription: () =>
        'ด้วยไลฟ์สไตล์ระดับซูเปอร์สตาร์ คุณได้รับเชิญร่วมงานกาล่าการกุศลสุดหรูร่วมกับแขกคนสำคัญและแบรนด์ใหญ่',
      buildOptions: ({ ovr }) => {
        const dealMoney = Math.round((3800 + Math.max(0, ovr - 68) * 220) / 100) * 100;
        return [
          {
            id: 'sign_vip_ambassador',
            label: 'ขึ้นเวทีพูดสร้างแรงบันดาลใจและเซ็นพาร์ตเนอร์แบรนด์',
            effectHint:
              'มีรายได้ก้อนโตและยกระดับแบรนด์ส่วนตัว แต่อาจเหนื่อยล้าจากตารางงานสังคมจนดึก',
            moraleDelta: 3,
            fatigueDelta: 7,
            teammateDelta: 1,
            managerDelta: 0,
            boardDelta: 2,
            reputationDelta: 4,
            moneyDelta: dealMoney,
            resultText: 'คุณเฉิดฉายบนพรมแดงงานกาล่า ได้รับเงินสนับสนุนและยกระดับภาพลักษณ์ในวงการ',
          },
          {
            id: 'host_private_recovery_camp',
            label: 'เปิดโซนฟิตเนสส่วนตัวชวนเพื่อนสนิทมาฟื้นฟูร่างกายแทน',
            effectHint:
              'ฟื้นฟูร่างกายเต็มที่พร้อมสร้างมิตรภาพที่ดีกับเพื่อนร่วมทีม',
            moraleDelta: 2,
            fatigueDelta: -8,
            teammateDelta: 4,
            managerDelta: 2,
            boardDelta: 1,
            reputationDelta: 2,
            resultText: 'ทั้งคุณและเพื่อนร่วมทีมสดชื่นเต็มร้อยพร้อมลุยแมตช์สำคัญ',
          },
        ];
      },
    },
  },
  {
    requiredTier: 'supercar',
    template: {
      key: 'vip_supercar_sponsor_deal',
      category: 'FANS',
      sceneVariant: 'press_social',
      title: 'ดีลสปอนเซอร์แบรนด์หรูระดับโลกติดต่อส่วนตัว',
      buildDescription: () =>
        'ภาพลักษณ์ระดับดาวดังดึงดูดแบรนด์หรูระดับโลกให้ยื่นข้อเสนอพรีเซนเตอร์พิเศษนอกเหนือจากสัญญาทีม',
      buildOptions: ({ ovr }) => {
        const fee = Math.round((5600 + Math.max(0, ovr - 68) * 280) / 100) * 100;
        return [
          {
            id: 'sign_luxury_sponsor',
            label: 'ตอบตกลงเซ็นสัญญาพรีเซนเตอร์แบรนด์หรูระดับโลก',
            effectHint:
              'รับค่าตัวระดับซูเปอร์สตาร์และเพิ่มชื่อเสียงในวงกว้าง แลกกับภาระออกงานเล็กน้อย',
            moraleDelta: 2,
            fatigueDelta: 4,
            teammateDelta: 0,
            managerDelta: 0,
            boardDelta: 2,
            reputationDelta: 4,
            moneyDelta: fee,
            resultText: 'ดีลสปอนเซอร์ลุล่วงอย่างสวยงาม รับเงินสนับสนุนก้อนโตเข้าบัญชี',
          },
          {
            id: 'invite_teammates_trackday',
            label: 'ปฏิเสธงานแล้วชวนเพื่อนร่วมทีมจัดทริปผ่อนคลายแทน',
            effectHint:
              'เสริมความแน่นแฟ้นในทีมและช่วยเพิ่มขวัญกำลังใจโดยไม่มุ่งเน้นรายได้เพิ่ม',
            moraleDelta: 3,
            fatigueDelta: 3,
            teammateDelta: 4,
            managerDelta: 1,
            boardDelta: 1,
            reputationDelta: 2,
            resultText: 'บรรยากาศในทีมคึกคักสุดขีด เพื่อนร่วมทีมประทับใจความเป็นกันเองของคุณ',
          },
        ];
      },
    },
  },
];

const WEEKDAY_LABELS = ['วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์'];
const OFF_PITCH_COOLDOWN_LIMIT = 20;

function extractOffPitchTemplateKeyFromId(id?: string): string | undefined {
  if (!id) return undefined;
  const match = id.match(/^w_\d+_\d+_\d+_(.+)$/);
  return match ? match[1] : undefined;
}

function recordRecentOffPitchKeys(
  prevKeys: string[] | undefined,
  events: WeeklyOffPitchEvent[]
): string[] {
  const next = [...(prevKeys ?? [])];
  for (const ev of events) {
    const key = ev.templateKey ?? extractOffPitchTemplateKeyFromId(ev.id);
    if (!key) continue;
    const existingIdx = next.indexOf(key);
    if (existingIdx >= 0) {
      next.splice(existingIdx, 1);
    }
    next.push(key);
  }
  return next.slice(-OFF_PITCH_COOLDOWN_LIMIT);
}

function orderTemplatesByFreshness(
  templates: OffPitchTemplate[],
  recentKeys: string[]
): OffPitchTemplate[] {
  const recentIndex = new Map<string, number>();
  recentKeys.forEach((key, idx) => recentIndex.set(key, idx));

  const fresh = templates.filter((tpl) => !recentIndex.has(tpl.key));
  const shuffledFresh = [...fresh].sort(() => Math.random() - 0.5);

  const stale = templates
    .filter((tpl) => recentIndex.has(tpl.key))
    .sort((a, b) => (recentIndex.get(a.key) ?? 0) - (recentIndex.get(b.key) ?? 0));

  return [...shuffledFresh, ...stale];
}

function buildOffPitchContext(save: CareerSave, squad: SquadTeammate[]): OffPitchTemplateContext {
  const club = getClubById(save.contract.clubId);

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

  const externalOffers = (save.pendingOffers ?? []).filter((o) => !o.isRenewal);
  const activeRumors = (save.transferRumors ?? []).filter((r) => !r.convertedToOffer);
  const hasRumorOrOffer =
    externalOffers.length > 0 ||
    (save.transferRumors?.length ?? 0) > 0 ||
    Boolean(save.contract.transferRequested || save.contract.transferListed);

  const rumorClubId = externalOffers[0]?.clubId ?? activeRumors[0]?.clubId ?? save.transferRumors?.[0]?.clubId;
  const rumorClubName = rumorClubId ? getClubById(resolveClubId(rumorClubId)).name : undefined;

  const lastMatch = save.lastMatch;
  const lastMatchLost = Boolean(lastMatch && lastMatch.teamScore < lastMatch.opponentScore);
  const lastRating = lastMatch?.rating ?? 0;
  const recentGoals = lastMatch?.playerGoals ?? 0;
  const lastMotm = Boolean(lastMatch?.motm);
  const recentRatings = save.player.recentMatchRatings ?? [];
  const recentAvg =
    recentRatings.length >= 2
      ? recentRatings.slice(-3).reduce((acc, r) => acc + r, 0) / Math.min(3, recentRatings.length)
      : lastRating;
  const isHotForm = Boolean(
    lastMotm ||
      lastRating >= 7.8 ||
      recentGoals >= 2 ||
      (lastMatch && lastMatch.playerGoals + lastMatch.playerAssists >= 2) ||
      recentAvg >= 7.5 ||
      (save.player.morale >= 85 && (save.player.reputation ?? 10) >= 60 && recentAvg >= 7.1)
  );

  const activeCamp = save.activeIntlCallup;
  const isNationalDuty = Boolean(activeCamp && save.player.injuryWeeks === 0);
  const activeIntlFixture =
    activeCamp?.fixtures?.[activeCamp.currentFixtureIndex] ?? activeCamp?.fixtures?.[0];

  const firstSponsorId = save.activeSponsors?.[0]?.brandId;
  const firstSponsorBrand = firstSponsorId
    ? SPONSOR_BRANDS.find((b) => b.id === firstSponsorId)?.name
    : undefined;

  return {
    clubName: club.name,
    ovr: save.player.ovr,
    wageWeekly: save.contract.wageWeekly,
    yearsLeft: save.contract.yearsLeft,
    fatigue: save.player.fatigue,
    agentName: save.personalAgent?.nameTh,
    sponsorBrandName: firstSponsorBrand,
    hasRumorOrOffer,
    lastMatchLost,
    isUserCaptain: Boolean(save.player.isClubCaptain),
    isNationalDuty,
    nationalTeamName: activeCamp?.teamNameTh,
    intlTournamentName: activeCamp?.tournamentNameTh,
    nextIntlOpponentName: activeIntlFixture?.opponentNameTh,
    hasTransferRumors: hasRumorOrOffer,
    isTransferWindowOpen: Boolean(save.transferWindowOpen),
    rumorClubName,
    isHotForm,
    recentGoals,
    lastRating,
    lastMotm,
    morale: save.player.morale,
    reputation: save.player.reputation ?? 10,
    playerAge: save.player.age,
    careerApps: save.player.careerApps,
    attackerMate,
    youthMate,
    captainMate,
    peerMate,
    rivalMate,
  };
}

function materializeOffPitchEvent(
  save: CareerSave,
  tpl: OffPitchTemplate,
  ctx: OffPitchTemplateContext,
  idx: number
): WeeklyOffPitchEvent {
  const capRelGain = (val: number) =>
    val > 0 ? Math.min(2, Math.max(1, Math.round(val * 0.55))) : val;
  const capMoraleGain = (val: number) =>
    val > 0 ? Math.min(2, Math.max(1, Math.round(val * 0.6))) : val;
  const capBondGain = (val: number) =>
    val > 0 ? Math.min(3, Math.max(1, Math.round(val * 0.5))) : val;

  const targetMate = tpl.getTargetTeammate?.(ctx);
  const scaledOptions = tpl.buildOptions(ctx).map((opt) => ({
    ...opt,
    moraleDelta: capMoraleGain(opt.moraleDelta),
    teammateDelta: capRelGain(opt.teammateDelta),
    managerDelta: capRelGain(opt.managerDelta),
    boardDelta: capRelGain(opt.boardDelta),
    reputationDelta: capRelGain(opt.reputationDelta),
    bondDelta: typeof opt.bondDelta === 'number' ? capBondGain(opt.bondDelta) : opt.bondDelta,
  }));

  return {
    id: `w_${save.season}_${save.week}_${idx}_${tpl.key}`,
    templateKey: tpl.key,
    dayLabel: WEEKDAY_LABELS[idx] || `วันที่ ${idx + 1}`,
    category: tpl.category,
    sceneVariant: tpl.sceneVariant,
    title: tpl.title,
    description: tpl.buildDescription(ctx),
    options: scaledOptions,
    targetTeammateId: targetMate?.id,
    targetTeammateName: targetMate?.name,
  };
}

export function generateWeeklyOffPitchEvents(
  save: CareerSave,
  options?: { excludeKeys?: Set<string>; targetCount?: number }
): WeeklyOffPitchEvent[] {
  const club = getClubById(save.contract.clubId);
  const squad = ensureSquadBonds(
    save.player,
    save.clubSquad && save.clubSquad.length > 0
      ? save.clubSquad
      : generateClubSquad(club.id, save.player, 68)
  );
  const ctx = buildOffPitchContext(save, squad);

  const ownedTiers = new Set((save.player.ownedAssets || []).map((a) => a.tier));
  const unlockedVipTemplates = VIP_ASSET_OFF_PITCH_TEMPLATES.filter((v) =>
    ownedTiers.has(v.requiredTier)
  ).map((v) => v.template);

  const recentKeys =
    save.recentOffPitchEventKeys && save.recentOffPitchEventKeys.length > 0
      ? save.recentOffPitchEventKeys
      : (save.weeklyEvents ?? [])
          .map((e) => e.templateKey ?? extractOffPitchTemplateKeyFromId(e.id))
          .filter((k): k is string => Boolean(k));
  const recentSet = new Set(recentKeys);

  const excludeKeys = options?.excludeKeys ?? new Set<string>();
  const eligibleBase = OFF_PITCH_TEMPLATES.filter(
    (tpl) => !excludeKeys.has(tpl.key) && (!tpl.isEligible || tpl.isEligible(ctx))
  );
  const eligibleVip = unlockedVipTemplates.filter((tpl) => !excludeKeys.has(tpl.key));

  const count = options?.targetCount ?? (Math.random() < 0.65 ? 5 : 4);
  if (count <= 0) return [];

  const chosen: OffPitchTemplate[] = [];
  const chosenKeys = new Set<string>();
  const seenScenes = new Set<OffPitchSceneVariant>();

  const takeFromPool = (pool: OffPitchTemplate[], maxToAdd: number) => {
    if (maxToAdd <= 0) return;
    const ordered = orderTemplatesByFreshness(pool, recentKeys);
    let added = 0;

    // Pass 1: fresh (not in cooldown) + unseen scene
    for (const tpl of ordered) {
      if (added >= maxToAdd || chosen.length >= count) break;
      if (chosenKeys.has(tpl.key) || recentSet.has(tpl.key)) continue;
      if (!seenScenes.has(tpl.sceneVariant)) {
        chosen.push(tpl);
        chosenKeys.add(tpl.key);
        seenScenes.add(tpl.sceneVariant);
        added++;
      }
    }

    // Pass 2: fresh (not in cooldown), any scene
    for (const tpl of ordered) {
      if (added >= maxToAdd || chosen.length >= count) break;
      if (chosenKeys.has(tpl.key) || recentSet.has(tpl.key)) continue;
      chosen.push(tpl);
      chosenKeys.add(tpl.key);
      seenScenes.add(tpl.sceneVariant);
      added++;
    }

    // Pass 3: fallback to least-recently-seen eligible templates if fresh pool is exhausted
    for (const tpl of ordered) {
      if (added >= maxToAdd || chosen.length >= count) break;
      if (chosenKeys.has(tpl.key)) continue;
      if (!seenScenes.has(tpl.sceneVariant)) {
        chosen.push(tpl);
        chosenKeys.add(tpl.key);
        seenScenes.add(tpl.sceneVariant);
        added++;
      }
    }
    for (const tpl of ordered) {
      if (added >= maxToAdd || chosen.length >= count) break;
      if (chosenKeys.has(tpl.key)) continue;
      chosen.push(tpl);
      chosenKeys.add(tpl.key);
      seenScenes.add(tpl.sceneVariant);
      added++;
    }
  };

  if (ctx.isNationalDuty) {
    const ntPool = eligibleBase.filter((tpl) => tpl.contextTag === 'national_duty');
    const ntTarget = Math.min(count >= 5 ? 3 : 2, ntPool.length);
    takeFromPool(ntPool, ntTarget);
  }

  if ((ctx.hasTransferRumors || ctx.isTransferWindowOpen) && chosen.length < count) {
    const trPool = eligibleBase.filter((tpl) => tpl.contextTag === 'transfer_rumors');
    const trTarget = ctx.hasTransferRumors ? (ctx.isNationalDuty ? 1 : 2) : 1;
    takeFromPool(trPool, Math.min(trTarget, count - chosen.length));
  }

  if (ctx.isHotForm && chosen.length < count) {
    const hfPool = eligibleBase.filter((tpl) => tpl.contextTag === 'hot_form');
    const hfTarget = !ctx.isNationalDuty && !ctx.hasTransferRumors ? 2 : 1;
    takeFromPool(hfPool, Math.min(hfTarget, count - chosen.length));
  }

  if (eligibleVip.length > 0 && chosen.length < count && Math.random() < 0.72) {
    const freshVip = eligibleVip.filter((v) => !recentSet.has(v.key));
    takeFromPool(freshVip.length > 0 ? freshVip : eligibleVip, 1);
  }

  if (chosen.length < count) {
    const generalPool = eligibleBase.filter((tpl) => (tpl.contextTag ?? 'general') === 'general');
    takeFromPool(generalPool, count - chosen.length);
  }

  if (chosen.length < count) {
    takeFromPool(eligibleBase, count - chosen.length);
  }

  const orderedPicked = [...chosen].sort(() => Math.random() - 0.5);
  return orderedPicked.map((tpl, idx) => materializeOffPitchEvent(save, tpl, ctx, idx));
}

function refreshWeeklyOffPitchEvents(
  save: CareerSave,
  options?: { preserveResolved?: boolean }
): CareerSave {
  const existingEvents = save.weeklyEvents ?? [];
  const resolved = options?.preserveResolved
    ? existingEvents.filter((e) => Boolean(e.outcome))
    : [];

  if (resolved.length > 0 && resolved.length < existingEvents.length) {
    const excludeKeys = new Set(
      resolved
        .map((e) => e.templateKey ?? extractOffPitchTemplateKeyFromId(e.id))
        .filter((k): k is string => Boolean(k))
    );
    const needed = existingEvents.length - resolved.length;
    const replacementTail = generateWeeklyOffPitchEvents(save, {
      excludeKeys,
      targetCount: needed,
    });
    const combined = [...resolved, ...replacementTail].map((ev, idx) => ({
      ...ev,
      dayLabel: WEEKDAY_LABELS[idx] || `วันที่ ${idx + 1}`,
      id: ev.outcome ? ev.id : `w_${save.season}_${save.week}_${idx}_${ev.templateKey ?? idx}`,
    }));
    return {
      ...save,
      weeklyEvents: combined,
      recentOffPitchEventKeys: recordRecentOffPitchKeys(save.recentOffPitchEventKeys, replacementTail),
    };
  }

  const nextEvents = generateWeeklyOffPitchEvents(save);
  return {
    ...save,
    weeklyEvents: nextEvents,
    recentOffPitchEventKeys: recordRecentOffPitchKeys(save.recentOffPitchEventKeys, nextEvents),
  };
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

  const triggeredRisk = Boolean(
    opt.riskChance && opt.riskOutcome && Math.random() < opt.riskChance
  );
  const risk: OffPitchRiskOutcome | undefined = triggeredRisk ? opt.riskOutcome : undefined;

  let gainedStat: { stat: keyof PlayerStats; amount: number } | null = null;
  let nextStats: PlayerStats = { ...player.stats };
  let nextStatExp: Partial<Record<keyof PlayerStats, number>> = { ...(player.statExp ?? {}) };
  if (!triggeredRisk && opt.bonusStat && Math.random() < (opt.bonusStatChance ?? 0.25)) {
    if (nextStats[opt.bonusStat] < 99) {
      const expRes = applyStatExpGain({
        stats: nextStats,
        statExp: nextStatExp,
        statKey: opt.bonusStat,
        rawPoints: 1,
        potential: player.potential,
        age: player.age,
      });
      nextStats = expRes.nextStats;
      nextStatExp = expRes.nextStatExp;
      if (expRes.pointsGained > 0) {
        gainedStat = { stat: opt.bonusStat, amount: expRes.pointsGained };
      }
    }
  }

  const capOptPos = (val: number, maxPos: number) => (val > 0 ? Math.min(maxPos, val) : val);
  const moraleDelta = capOptPos(opt.moraleDelta, 2) + (risk?.moraleDelta ?? 0);
  const fatigueDelta = opt.fatigueDelta + (risk?.fatigueDelta ?? 0);
  const rawTeammateDelta = capOptPos(opt.teammateDelta, 2) + (risk?.teammateDelta ?? 0);
  const managerDelta = capOptPos(opt.managerDelta, 2) + (risk?.managerDelta ?? 0);
  const boardDelta = capOptPos(opt.boardDelta, 2) + (risk?.boardDelta ?? 0);
  const rawReputationDelta = capOptPos(opt.reputationDelta, 2) + (risk?.reputationDelta ?? 0);
  const moneyDelta = (opt.moneyDelta ?? 0) + (risk?.moneyDelta ?? 0);
  const injuryWeeksAdded = Math.max(0, risk?.injuryWeeksDelta ?? 0);

  const nextOvr = gainedStat ? calculateOvr(nextStats, player.primaryPos) : player.ovr;
  const nextMorale = clamp(player.morale + moraleDelta, 10, 100);
  const nextFatigue = clamp(player.fatigue + fatigueDelta, 0, 100);
  const teamRes = applyTeammateRelationChange(player, rawTeammateDelta);
  const nextTeammate = teamRes.nextValue;
  const teammateDelta = teamRes.appliedDelta;
  const repRes = applyReputationChange(save, rawReputationDelta);
  const nextReputation = repRes.repAfter;
  const reputationDelta = repRes.appliedDelta;
  const nextManagerRel = clamp((contract.managerRelation ?? 25) + managerDelta, 0, 100);
  const nextBoardRel = clamp((contract.boardRelation ?? 30) + boardDelta, 0, 100);
  const nextInjuryWeeks = Math.max(0, (player.injuryWeeks ?? 0) + injuryWeeksAdded);

  const rawBaseBond = opt.bondDelta ?? (target.targetTeammateId ? opt.teammateDelta : 0);
  const baseBond = capOptPos(rawBaseBond, 3);
  const bondDeltaApplied = baseBond + (risk?.bondDelta ?? 0);
  let nextSquad = save.clubSquad ?? [];
  if (target.targetTeammateId && bondDeltaApplied !== 0) {
    nextSquad = nextSquad.map((mate) =>
      mate.id === target.targetTeammateId
        ? { ...mate, bond: clamp((mate.bond ?? 40) + bondDeltaApplied, 5, 100) }
        : mate
    );
  } else if (teammateDelta !== 0 && nextSquad.length > 0) {
    const starterShift = teammateDelta > 0 ? 1 : -1;
    nextSquad = nextSquad.map((mate) =>
      mate.isStarter ? { ...mate, bond: clamp((mate.bond ?? 40) + starterShift, 5, 100) } : mate
    );
  }

  const summaryText = risk?.resultText ?? opt.resultText;

  const outcome: OffPitchOutcome = {
    chosenOptionId: opt.id,
    chosenLabel: opt.label,
    summaryText,
    moraleDelta,
    fatigueDelta,
    teammateDelta,
    bondDelta: bondDeltaApplied !== 0 ? bondDeltaApplied : undefined,
    targetTeammateName: target.targetTeammateName,
    managerDelta,
    boardDelta,
    reputationDelta,
    moneyDelta,
    triggeredRisk: triggeredRisk || undefined,
    injuryWeeksAdded: injuryWeeksAdded > 0 ? injuryWeeksAdded : undefined,
    gainedStat,
  };

  const updatedEvents = events.map((ev) => (ev.id === eventId ? { ...ev, outcome } : ev));

  const logText = triggeredRisk
    ? `${target.dayLabel}: ${target.title} — ${opt.label} [เกิดเหตุไม่คาดคิด!]`
    : gainedStat
    ? `${target.dayLabel}: ${target.title} — ${opt.label} (${gainedStat.stat.toUpperCase()} +${gainedStat.amount})`
    : `${target.dayLabel}: ${target.title} — ${opt.label}`;

  const nextSave = evaluateObjectiveProgress(
    {
      ...save,
      player: {
        ...player,
        stats: nextStats,
        statExp: nextStatExp,
        ovr: nextOvr,
        morale: nextMorale,
        fatigue: nextFatigue,
        teammateRelation: nextTeammate,
        seasonTeammateRelationGain: teamRes.nextSeasonGain,
        reputation: nextReputation,
        injuryWeeks: nextInjuryWeeks,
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

  return { nextSave: evaluateCaptaincyAppointment(evaluatePlayerTraits(nextSave)), outcome };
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
  const currentManagerRel = contract.managerRelation ?? 25;
  const currentBoardRel = contract.boardRelation ?? 30;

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

  const windowStatus = getTransferWindowStatus(save);

  const verdictMessage = windowStatus.canReceiveOffers
    ? mode === 'request'
      ? `บอร์ดบริหารอนุมัติคำขอย้ายทีม (${reason}) และเปิดรับข้อเสนอจากสโมสรที่สนใจแล้ว`
      : `สโมสรนำชื่อคุณขึ้นบัญชีย้ายทีม (Transfer Listed) พร้อมลดค่าตัวเพื่อเร่งการเจรจา`
    : mode === 'request'
    ? `บอร์ดบริหารอนุมัติคำขอย้ายทีม (${reason}) แล้ว — ข้อเสนอจริงจะทยอยเข้ามาเมื่อตลาดเปิด (สัปดาห์ที่ 18–22 หรือหลังจบฤดูกาล) และลงสนามครบ 12 นัด (ปัจจุบัน ${windowStatus.appsCount}/12 นัด)`
    : `สโมสรนำชื่อคุณขึ้นบัญชีย้ายทีม (Transfer Listed) แล้ว — ช่วงตลาดปิดจะมีเพียงข่าวลือจากแมวมองจนกว่าตลาดเปิดและลงสนามครบ 12 นัด`;

  const draftSave: CareerSave = {
    ...save,
    transferWindowOpen: windowStatus.isWindowOpen,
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

  if (!windowStatus.canReceiveOffers) {
    const withWatchRumors = evaluateTransferMarketActivity(draftSave, {
      strongForm: true,
      skipOfferRoll: true,
    });
    const finalClosedSave: CareerSave = {
      ...withWatchRumors,
      careerLogs: [
        {
          id: `req_ok_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'TRANSFER' as const,
          text: `${mode === 'request' ? 'ขอย้ายทีมสำเร็จ' : 'ขึ้นบัญชีย้ายทีม'} (${reason}) — รอตลาดซื้อขายเปิดและลงสนามครบ 12 นัดเพื่อรับข้อเสนอจริง`,
        },
        ...withWatchRumors.careerLogs,
      ].slice(0, 60),
    };
    return { nextSave: finalClosedSave, approved: true, verdictMessage };
  }

  const offers = generateTransferOffers(draftSave, reason, { maxCount: 2 });
  const existingClubIds = new Set(offers.map((o) => resolveClubId(o.clubId)));
  const mergedOffers = [
    ...offers,
    ...(draftSave.pendingOffers || []).filter((o) => !existingClubIds.has(resolveClubId(o.clubId))),
  ];
  const finalSave: CareerSave = {
    ...draftSave,
    pendingOffers: mergedOffers,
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

export function hirePersonalAgent(
  save: CareerSave,
  tier: PersonalAgentTier
): { ok: boolean; error?: string; nextSave: CareerSave } {
  const def = getPersonalAgentDef(tier);
  if (!def) {
    return { ok: false, error: 'ไม่พบข้อมูลเอเย่นต์ระดับนี้', nextSave: save };
  }
  if (save.personalAgent?.tier === tier) {
    return { ok: false, error: 'คุณกำลังใช้บริการเอเย่นต์รายนี้อยู่แล้ว', nextSave: save };
  }
  if (save.bankBalance < def.retainerFee) {
    return {
      ok: false,
      error: `เงินไม่พอสำหรับค่าเซ็นเอเย่นต์ €${def.retainerFee.toLocaleString()}`,
      nextSave: save,
    };
  }

  const nextAgent: ActivePersonalAgent = {
    tier: def.tier,
    nameTh: def.nameTh,
    commissionPct: def.commissionPct,
    hiredSeason: save.season,
    hiredWeek: save.week,
  };

  // Re-evaluate pending offers' work permits & negotiation ceilings immediately with the new agent
  const refreshedOffers = (save.pendingOffers || []).map((offer) => {
    const club = getClubById(offer.clubId);
    const league = getLeagueById(offer.leagueId);
    const workPermit = offer.isRenewal
      ? offer.workPermit
      : evaluateWorkPermit(
          save.player.nationalityCode,
          save.player.ovr,
          save.contract.leagueId,
          league,
          club.foreignSlotsUsed,
          def.tier
        );
    const boostedCeiling = Math.max(
      offer.maxWageCeiling,
      Math.round((offer.wageWeekly * (1.28 + def.negotiationCeilingBoostPct / 100)) / 50) * 50
    );
    return {
      ...offer,
      workPermit,
      maxWageCeiling: offer.negotiationStatus === 'walked_away' ? offer.maxWageCeiling : boostedCeiling,
    };
  });

  const nextSave: CareerSave = {
    ...save,
    bankBalance: save.bankBalance - def.retainerFee,
    personalAgent: nextAgent,
    pendingOffers: refreshedOffers,
    careerLogs: [
      {
        id: `agent_hire_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TRANSFER' as const,
        text: `เซ็นสัญญาจ้าง ${def.nameTh} (ส่วนแบ่ง ${def.commissionPct}%${
          def.retainerFee > 0 ? ` · ค่าดำเนินการ €${def.retainerFee.toLocaleString()}` : ''
        })`,
      },
      ...save.careerLogs,
    ].slice(0, 60),
  };

  return { ok: true, nextSave };
}

export function dismissPersonalAgent(save: CareerSave): CareerSave {
  if (!save.personalAgent) return save;
  const prevName = save.personalAgent.nameTh;
  return {
    ...save,
    personalAgent: null,
    careerLogs: [
      {
        id: `agent_dismiss_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TRANSFER' as const,
        text: `ยกเลิกสัญญากับ ${prevName} (กลับมาจัดการสัญญาด้วยตัวเอง ไม่มีหักค่านายหน้า)`,
      },
      ...save.careerLogs,
    ].slice(0, 60),
  };
}

function buildCurrentClubRenewalOffer(save: CareerSave): TransferOffer {
  const { player, contract } = save;
  const club = getClubById(contract.clubId);
  const league = getLeagueById(contract.leagueId);
  const agentDef = getPersonalAgentDef(save.personalAgent?.tier);

  const curNormRole = normalizeSquadRole(contract.role);
  const recommendedRole: SquadRole =
    player.ovr >= club.prestige + 4
      ? 'Key Player'
      : player.ovr >= club.prestige
      ? 'Starter'
      : player.ovr >= club.prestige - 4
      ? 'Rotation'
      : curNormRole;
  const role: SquadRole =
    recommendedRole === 'Key Player' || curNormRole === 'Key Player'
      ? 'Key Player'
      : recommendedRole === 'Starter' || curNormRole === 'Starter'
      ? 'Starter'
      : recommendedRole;

  const targetLeagueMatches = getLeagueTotalMatches(league.id);
  const annualWageScale = Math.max(0.75, Math.min(1.0, 26 / targetLeagueMatches));
  const marketWage =
    league.avgWeeklyWage *
    club.wageBudgetTier *
    (role === 'Key Player' ? 1.24 : role === 'Starter' ? 1.08 : role === 'Rotation' ? 0.92 : 0.75) *
    annualWageScale;

  const agentBump = 1 + (agentDef ? agentDef.negotiationCeilingBoostPct * 0.003 : 0);
  const wageWeekly = Math.max(
    Math.round((contract.wageWeekly * 1.1) / 50) * 50,
    Math.round((marketWage * agentBump) / 50) * 50
  );
  const appearanceBonus = Math.max(
    contract.appearanceBonus ?? 150,
    Math.round((wageWeekly * 0.14) / 50) * 50
  );
  const goalBonus = Math.max(
    contract.goalBonus ?? 200,
    Math.round((wageWeekly * 0.2) / 50) * 50
  );
  const contractYears = player.age <= 24 ? 4 : 3;
  const playerMarketVal = calculatePlayerMarketValue(save);
  const releaseClause = Math.max(
    Math.round((wageWeekly * 52 * 4.8) / 1000) * 1000,
    Math.round((playerMarketVal * 1.25) / 1000) * 1000
  );
  const signingBonus = Math.round((wageWeekly * 4) / 100) * 100;
  const ceilingMult = 1.26 + (agentDef ? agentDef.negotiationCeilingBoostPct / 100 : 0) + (player.ovr >= club.prestige ? 0.1 : 0);

  return {
    id: `renewal_${club.id}_${Date.now()}`,
    clubId: club.id,
    leagueId: league.id,
    isRenewal: true,
    wageWeekly,
    appearanceBonus,
    goalBonus,
    contractYears,
    role,
    signingBonus,
    releaseClause,
    initialReleaseClause: releaseClause,
    transferFee: 0,
    workPermit: {
      eligible: true,
      statusLabel: 'ต่อสัญญาสโมสรปัจจุบัน',
      reason: `สโมสร ${club.name} ยื่นข้อเสนอต่อสัญญาฉบับใหม่พร้อมปรับค่าเหนื่อย`,
    },
    pitchNote: `${club.name} ต้องการรั้งตัวคุณเป็นกำลังสำคัญในแผนระยะยาว`,
    negotiationStatus: 'initial',
    negotiationRound: 1,
    clubPatience: agentDef?.tier === 'super_agent' ? 95 : 90,
    maxWageCeiling: Math.round((wageWeekly * ceilingMult) / 50) * 50,
  };
}

export function createCurrentClubRenewalOffer(save: CareerSave): {
  nextSave: CareerSave;
  offer: TransferOffer;
  alreadyExists: boolean;
} {
  const currentClubId = resolveClubId(save.contract.clubId);
  const existing = (save.pendingOffers || []).find(
    (o) => o.isRenewal && resolveClubId(o.clubId) === currentClubId && o.negotiationStatus !== 'walked_away'
  );
  if (existing) {
    return { nextSave: save, offer: existing, alreadyExists: true };
  }
  const offer = buildCurrentClubRenewalOffer(save);
  const filteredOffers = (save.pendingOffers || []).filter(
    (o) => !(o.isRenewal && resolveClubId(o.clubId) === currentClubId)
  );
  return {
    nextSave: {
      ...save,
      pendingOffers: [offer, ...filteredOffers],
      careerLogs: [
        {
          id: `req_renew_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'TRANSFER' as const,
          text: `${getClubById(currentClubId).name} ยื่นข้อเสนอต่อสัญญาฉบับใหม่ €${offer.wageWeekly.toLocaleString()}/สัปดาห์ ให้พิจารณาแล้ว`,
        },
        ...save.careerLogs,
      ].slice(0, 60),
    },
    offer,
    alreadyExists: false,
  };
}

const LEAGUE_OVR_STANDARD_CACHE = new Map<string, number>();

export function getLeagueOvrStandard(leagueId: string): number {
  const cached = LEAGUE_OVR_STANDARD_CACHE.get(leagueId);
  if (cached !== undefined) return cached;
  const clubs = getClubsInLeague(leagueId);
  if (clubs.length === 0) {
    const fallback = Math.round(getLeagueById(leagueId).prestige * 0.85);
    LEAGUE_OVR_STANDARD_CACHE.set(leagueId, fallback);
    return fallback;
  }
  const avgPrestige = Math.round(clubs.reduce((sum, c) => sum + c.prestige, 0) / clubs.length);
  LEAGUE_OVR_STANDARD_CACHE.set(leagueId, avgPrestige);
  return avgPrestige;
}

export function getRecentMatchForm(save: CareerSave): {
  avgRating10: number;
  ratedCount: number;
  hasOutstandingForm: boolean;
} {
  const storedRecent = Array.isArray(save.player.recentMatchRatings)
    ? save.player.recentMatchRatings.slice(-10)
    : [];
  const seasonSlice = Array.isArray(save.player.seasonRatings)
    ? save.player.seasonRatings.slice(-10)
    : [];
  const lastSeasonFallback =
    storedRecent.length === 0 && seasonSlice.length === 0 && (save.seasonHistory?.[0]?.avgRating ?? 0) > 0
      ? [save.seasonHistory![0].avgRating]
      : [];

  const ratings = storedRecent.length > 0 ? storedRecent : seasonSlice.length > 0 ? seasonSlice : lastSeasonFallback;
  if (ratings.length === 0) {
    return { avgRating10: 0, ratedCount: 0, hasOutstandingForm: false };
  }
  const avgRating10 = Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2));
  const hasOutstandingForm =
    ratings.length >= 10
      ? avgRating10 >= 7.5
      : lastSeasonFallback.length > 0
      ? avgRating10 >= 7.5
      : ratings.length >= 5 && avgRating10 >= 7.5;
  return {
    avgRating10,
    ratedCount: ratings.length,
    hasOutstandingForm,
  };
}

export function isHigherTierLeague(currentLeague: League, targetLeague: League): boolean {
  if (targetLeague.id === currentLeague.id) return false;
  return (
    (targetLeague.tier < currentLeague.tier && targetLeague.prestige > currentLeague.prestige) ||
    targetLeague.prestige >= currentLeague.prestige + 6
  );
}

export function isEarlyCareerLowOvr(save: CareerSave): boolean {
  return save.season <= 2 || save.player.ovr < 70;
}

export function getTransferWindowStatus(
  save: CareerSave,
  options?: { isSeasonEnd?: boolean }
): TransferWindowStatus {
  if (save.isFreeAgent) {
    const psWeek = save.preSeasonWeek ?? -3;
    const preSeasonDone = psWeek >= 0;
    const appsCount = save.preSeasonStats?.matchesPlayed ?? 0;
    return {
      isWindowOpen: preSeasonDone,
      windowPhase: preSeasonDone ? 'summer' : 'closed',
      windowLabelTh: preSeasonDone
        ? 'เปิดรับข้อเสนอแรก (นักเตะไร้สังกัด)'
        : `ปรีซีซั่นสัปดาห์ที่ ${psWeek} (W-3 ถึง W-1)`,
      appsCount,
      minAppsRequired: 0,
      meetsAppsRequirement: preSeasonDone,
      canReceiveOffers: preSeasonDone,
      blockReasonTh: preSeasonDone
        ? null
        : 'อยู่ระหว่างช่วงปรีซีซั่น 3 สัปดาห์ — ฝึกซ้อมและลงอุ่นเครื่องโชว์ฟอร์มเพื่อรอข้อเสนอเมื่อจบสัปดาห์ที่ -1',
    };
  }

  const isSummer = Boolean(options?.isSeasonEnd) || (save.season > 1 && save.week <= 3);
  const isWinter = !isSummer && save.week >= 18 && save.week <= 22;
  const windowPhase: TransferWindowStatus['windowPhase'] = isSummer
    ? 'summer'
    : isWinter
    ? 'winter'
    : 'closed';
  const isWindowOpen = windowPhase !== 'closed';
  const minAppsRequired = 12;

  const appsCount =
    windowPhase === 'summer'
      ? save.player.seasonApps >= minAppsRequired
        ? save.player.seasonApps
        : Math.max(save.player.seasonApps, save.seasonHistory?.[0]?.apps ?? 0)
      : save.player.seasonApps;

  const meetsAppsRequirement = appsCount >= minAppsRequired;
  const canReceiveOffers = isWindowOpen && meetsAppsRequirement;

  const windowLabelTh =
    windowPhase === 'winter'
      ? 'ตลาดหน้าหนาว (สัปดาห์ที่ 18–22)'
      : windowPhase === 'summer'
      ? 'ตลาดซัมเมอร์หลังจบฤดูกาล'
      : 'ตลาดซื้อขายปิด';

  let blockReasonTh: string | null = null;
  if (!isWindowOpen) {
    blockReasonTh =
      'ตลาดซื้อขายปิดอยู่ — แสดงเฉพาะข่าวลือความสนใจจากแมวมอง (Scout Rumors) ข้อเสนอจะเปิดเฉพาะตลาดหน้าหนาว (W18–22) และตลาดซัมเมอร์หลังจบฤดูกาล';
  } else if (!meetsAppsRequirement) {
    blockReasonTh = `ต้องลงสนามสะสมอย่างน้อย ${minAppsRequired} นัดขึ้นไปจึงจะได้รับข้อเสนอจริง (ปัจจุบัน ${appsCount}/${minAppsRequired} นัด)`;
  }

  return {
    isWindowOpen,
    windowPhase,
    windowLabelTh,
    appsCount,
    minAppsRequired,
    meetsAppsRequirement,
    canReceiveOffers,
    blockReasonTh,
  };
}

export function getWeeklyOfferSpawnChance(save: CareerSave): number {
  const agentTier = save.personalAgent?.tier;
  const agentBoost =
    agentTier === 'super_agent' ? 0.04 : agentTier === 'continental' ? 0.03 : agentTier === 'local' ? 0.02 : 0;
  const requestBoost = save.contract.transferRequested || save.contract.transferListed ? 0.03 : 0;
  return Math.max(0.2, Math.min(0.3, Number((0.21 + agentBoost + requestBoost).toFixed(2))));
}

function resolveOfferTypeForClub(save: CareerSave, club: Club): TransferOfferType {
  const { player, contract } = save;
  const currentClub = getClubById(contract.clubId);
  const targetLeague = getLeagueById(club.leagueId);
  const currentLeague = getLeagueById(contract.leagueId);
  const earlyCareer = isEarlyCareerLowOvr(save);

  if (earlyCareer) {
    if (player.ovr < 70) {
      return 'loan';
    }
    const isSameOrLowerTier =
      targetLeague.prestige <= currentLeague.prestige + 4 && club.prestige <= currentClub.prestige + 3;
    if (isSameOrLowerTier) {
      return contract.yearsLeft <= 1 && Math.random() < 0.25 ? 'transfer' : 'loan';
    }
    return Math.random() < 0.6 ? 'loan' : 'transfer';
  }

  if (player.age <= 22 && club.prestige >= player.ovr + 4 && Math.random() < 0.25) {
    return 'loan';
  }
  return 'transfer';
}

function buildOfferForClub(save: CareerSave, club: Club, reason?: TransferReason, idx = 0): TransferOffer {
  const { player, contract } = save;
  const currentClub = getClubById(contract.clubId);
  const league = getLeagueById(club.leagueId);
  const agentTier = save.personalAgent?.tier ?? null;
  const agentDef = getPersonalAgentDef(agentTier);
  const workPermit = evaluateWorkPermit(
    player.nationalityCode,
    player.ovr,
    contract.leagueId,
    league,
    club.foreignSlotsUsed,
    agentTier
  );

  const offerType = resolveOfferTypeForClub(save, club);
  const isLoan = offerType === 'loan';

  const role: SquadRole = isLoan
    ? player.ovr >= club.prestige - 1
      ? 'Starter'
      : 'Rotation'
    : player.ovr >= club.prestige + 4
    ? 'Key Player'
    : player.ovr >= club.prestige
    ? 'Starter'
    : player.ovr >= club.prestige - 4
    ? 'Rotation'
    : 'Reserve';

  const targetLeagueMatches = getLeagueTotalMatches(league.id);
  const annualWageScale = Math.max(0.75, Math.min(1.0, 26 / targetLeagueMatches));
  const agentWageMult = 1 + (agentDef ? agentDef.negotiationCeilingBoostPct * 0.0035 : 0);
  const wageBase =
    league.avgWeeklyWage *
    club.wageBudgetTier *
    (role === 'Key Player' ? 1.25 : role === 'Starter' ? 1.08 : role === 'Rotation' ? 0.92 : 0.72) *
    annualWageScale *
    agentWageMult;
  const reasonWageBoost = reason === 'ค่าเหนื่อยไม่พอใจ' ? 1.22 : 1.0;
  const wageWeekly = Math.max(900, Math.round((wageBase * (isLoan ? 0.96 : 1) * reasonWageBoost) / 50) * 50);
  const appearanceBonus = Math.max(150, Math.round((wageWeekly * 0.14) / 50) * 50);
  const goalBonus = Math.max(200, Math.round((wageWeekly * 0.2) / 50) * 50);
  const contractYears = isLoan ? 1 : player.age <= 22 ? 4 : 3;
  const playerMarketVal = calculatePlayerMarketValue(save);
  const transferFeeBase = isLoan
    ? 0
    : Math.max(contract.releaseClause * (contract.transferListed ? 0.65 : 0.92), playerMarketVal);
  const transferFee = Math.round(transferFeeBase / 1000) * 1000;
  const releaseClause = isLoan
    ? contract.releaseClause
    : Math.max(
        Math.round((wageWeekly * 52 * 5.2) / 1000) * 1000,
        Math.round((playerMarketVal * 1.35) / 1000) * 1000
      );
  const signingBonus = isLoan
    ? Math.round((wageWeekly * 1.5) / 100) * 100
    : Math.round((wageWeekly * (agentDef?.tier === 'super_agent' ? 7 : 6)) / 100) * 100;

  const pitchNote = isLoan
    ? `ข้อเสนอยืมตัว 1 ฤดูกาล เพื่อเก็บประสบการณ์ลงสนามต่อเนื่องกับ ${club.name} (${league.name})`
    : role === 'Key Player'
    ? `การันตีตัวหลักแกนนำในแผนการเล่นของ ${club.name}`
    : role === 'Starter'
    ? `ตำแหน่ง 11 ตัวจริงในทีมชุดใหญ่ของ ${club.name} (${league.name})`
    : role === 'Rotation'
    ? `โอกาสหมุนเวียนลงสนามและลุ้นสอดแทรกตัวจริงใน ${league.name}`
    : `เริ่มต้นเป็นตัวสำรอง/ผู้ท้าชิงตำแหน่งใน ${club.name} ต้องซ้อมหนักเพื่อแย่งตัวจริง`;

  const ceilingPct =
    1.28 +
    (player.ovr >= club.prestige ? 0.14 : 0.04) +
    (agentDef ? agentDef.negotiationCeilingBoostPct / 100 : 0);

  return {
    id: `offer_${club.id}_${Date.now()}_${idx}`,
    clubId: club.id,
    leagueId: league.id,
    offerType,
    loanParentClubId: isLoan ? currentClub.id : undefined,
    loanDurationSeasons: isLoan ? 1 : undefined,
    createdSeason: save.season,
    createdWeek: save.week,
    wageWeekly,
    appearanceBonus,
    goalBonus,
    contractYears,
    role,
    signingBonus,
    releaseClause,
    initialReleaseClause: releaseClause,
    transferFee,
    workPermit,
    pitchNote,
    negotiationStatus: 'initial',
    negotiationRound: 1,
    clubPatience: agentDef?.tier === 'super_agent' ? 94 : agentDef?.tier === 'continental' ? 91 : 88,
    maxWageCeiling: Math.round((wageWeekly * ceilingPct) / 50) * 50,
  };
}

export function evaluateClubTransferEligibility(
  save: CareerSave,
  club: Club,
  targetLeague: League,
  reason?: TransferReason
): { eligible: boolean; blockReason?: string } {
  const { player, contract } = save;
  const currentClub = getClubById(contract.clubId);
  const currentLeague = getLeagueById(contract.leagueId);
  const agentTier = save.personalAgent?.tier ?? null;
  const agentDef = getPersonalAgentDef(agentTier);
  const agentPrestigeBoost = agentDef?.bigClubPrestigeBoost ?? 0;
  const agentOvrEase = agentTier === 'super_agent' ? 3 : agentTier === 'continental' ? 2 : agentTier === 'local' ? 1 : 0;

  if (club.id === currentClub.id) {
    return { eligible: false, blockReason: 'สโมสรปัจจุบัน' };
  }

  const wp = evaluateWorkPermit(
    player.nationalityCode,
    player.ovr,
    contract.leagueId,
    targetLeague,
    club.foreignSlotsUsed,
    agentTier
  );
  if (!wp.eligible) {
    return { eligible: false, blockReason: wp.statusLabel };
  }

  const ovr = player.ovr;
  const rep = player.reputation ?? 40;
  const intlCaps = player.intlCareer?.totalCaps ?? 0;
  const hasIntlCap = intlCaps > 0;
  const recentForm = getRecentMatchForm(save);
  const targetLeagueStandard = getLeagueOvrStandard(targetLeague.id);

  // League Tier Gap Gate: Higher tier leagues refuse to bid/loan unless OVR reaches league standard AND 7.5+ form in last 10 matches
  if (isHigherTierLeague(currentLeague, targetLeague)) {
    const meetsLeagueStandard = ovr >= targetLeagueStandard;
    const meetsFormGate = recentForm.hasOutstandingForm;
    if (!meetsLeagueStandard || !meetsFormGate) {
      const formLabel = recentForm.ratedCount > 0 ? recentForm.avgRating10.toFixed(2) : '-';
      return {
        eligible: false,
        blockReason: `ลีกระดับสูงกว่า (${targetLeague.name}) ต้องการ OVR ${targetLeagueStandard}+ และฟอร์มเด่น 7.5+ ใน 10 นัดล่าสุด (ปัจจุบัน OVR ${ovr} · ฟอร์ม ${formLabel})`,
      };
    }
  }

  // Early Career (Season 1-2 or OVR < 70): focus on same-level or lower-tier teams unless genuinely qualified above
  if (isEarlyCareerLowOvr(save)) {
    const maxEarlyClubPrestige = Math.max(currentClub.prestige + 4, ovr + 5);
    if (!isHigherTierLeague(currentLeague, targetLeague) && club.prestige > maxEarlyClubPrestige) {
      return {
        eligible: false,
        blockReason: `ช่วงเริ่มต้นอาชีพทีมขนาดใหญ่ยังไม่เปิดรับ (เน้นทีมระดับเดียวกันหรือลีกรองยืมตัวเพื่อเก็บประสบการณ์)`,
      };
    }
  }

  const isMajorDestinationLeague =
    targetLeague.id === 'sau_t1' ||
    targetLeague.id === 'usa_t1' ||
    targetLeague.id === 'mex_t1' ||
    targetLeague.id === 'bra_t1' ||
    targetLeague.id === 'arg_t1' ||
    targetLeague.id === 'ned_t1' ||
    targetLeague.prestige >= 74;

  // 1. Top European & Global Super Leagues (EPL, La Liga, Bundesliga, Serie A, Ligue 1 or prestige >= 82 clubs)
  if (targetLeague.prestige >= 85 || club.prestige >= 82) {
    const minTier2Ovr = Math.max(71, 75 - agentOvrEase);
    const minTier2Rep = Math.max(48, 58 - agentPrestigeBoost);
    if (currentLeague.tier === 2 && (ovr < minTier2Ovr || rep < minTier2Rep)) {
      return {
        eligible: false,
        blockReason: `ต้องมี OVR ${minTier2Ovr}+ และชื่อเสียง ${minTier2Rep}+ เพื่อข้ามจากลีกรองสู่ทีมใหญ่ระดับทวีป/โลก`,
      };
    }
    const reqTopOvr = Math.max(71, 75 - agentOvrEase);
    const meetsTopGate = ovr >= reqTopOvr || (ovr >= reqTopOvr - 2 && hasIntlCap && rep >= 56);
    if (!meetsTopGate) {
      return {
        eligible: false,
        blockReason: `ลีก/สโมสรระดับโลกสนใจเฉพาะนักเตะ OVR ${reqTopOvr}+ (หรือติดทีมชาติระดับสูง)`,
      };
    }
  }

  // 2. Major Global / High-Budget Destination Leagues
  if (isMajorDestinationLeague) {
    const reqMajorOvr = Math.max(69, 73 - agentOvrEase);
    const meetsMajorGate = ovr >= reqMajorOvr || (ovr >= reqMajorOvr - 2 && hasIntlCap && rep >= 52);
    if (!meetsMajorGate) {
      return {
        eligible: false,
        blockReason: `ต้องมี OVR ${reqMajorOvr}+ หรือติดทีมชาติแล้วจึงจะได้รับความสนใจ`,
      };
    }
  }

  // 3. Strong Continental Stepping-Stone Leagues
  if (targetLeague.prestige >= 69 && targetLeague.prestige < 74) {
    const isSameCountry = currentLeague.countryCode === targetLeague.countryCode;
    const minOvr = isSameCountry ? 64 : targetLeague.continent === currentLeague.continent ? 68 : 70;
    const adjustedMin = Math.max(61, (hasIntlCap || rep >= 55 ? minOvr - 2 : minOvr) - (agentOvrEase >= 2 ? 1 : 0));
    if (ovr < adjustedMin) {
      return {
        eligible: false,
        blockReason: `ต้องการ OVR ${adjustedMin}+ หรือผลงานทีมชาติเพื่อย้ายข้ามสู่ลีกนี้`,
      };
    }
  }

  // 4. Reputation & Prestige ladder cap
  const avgRating =
    recentForm.ratedCount > 0
      ? recentForm.avgRating10
      : player.seasonRatings.length > 0
      ? player.seasonRatings.reduce((a, b) => a + b, 0) / player.seasonRatings.length
      : 6.9;
  const formBonus = clamp((avgRating - 6.8) * 2.4, -3, 3.5);
  const repBonus = clamp((rep - 50) * 0.12, -2, 3.5);
  const intlBoost = hasIntlCap ? 2.5 : 0;
  const effectiveRating = ovr + formBonus + repBonus + intlBoost + agentPrestigeBoost * 0.45;
  const diff = club.prestige - effectiveRating;

  const earlyPrestigeCap = 73 + agentPrestigeBoost;
  if (ovr < 73 - (agentOvrEase >= 2 ? 2 : 0) && !hasIntlCap && club.prestige > earlyPrestigeCap) {
    return {
      eligible: false,
      blockReason: `ต้องมี OVR 73+ ติดทีมชาติ หรือจ้างเอเย่นต์ระดับสูงเพื่อผลักดันดีลเกิน Rep ${earlyPrestigeCap}`,
    };
  }

  const extraStep = agentPrestigeBoost * 0.5;
  if (reason === 'อยากลุ้นแชมป์ระดับสูง') {
    if (diff < -3 || diff > (ovr >= 73 || hasIntlCap ? 10 : 7) + extraStep) {
      return { eligible: false, blockReason: 'ระดับทีมยังไม่สอดคล้องกับค่าพลังและชื่อเสียงปัจจุบัน' };
    }
  } else if (reason === 'อยากย้ายไปท้าทายลีกใหม่') {
    if (cSameLeague(club, currentLeague) || diff < -9 || diff > (ovr >= 73 || hasIntlCap ? 10 : 7) + extraStep) {
      return { eligible: false, blockReason: 'ระดับทีมยังไม่สอดคล้องกับค่าพลังและชื่อเสียงปัจจุบัน' };
    }
  } else if (reason === 'ต้องการลงเล่นมากขึ้น') {
    if (diff < -12 || diff > 3 + extraStep * 0.4) {
      return { eligible: false, blockReason: 'ระดับทีมยังไม่สอดคล้องกับโอกาสลงตัวจริง' };
    }
  } else {
    const maxStepUp = (ovr >= 73 || hasIntlCap ? 9.5 : 6.5) + extraStep;
    if (diff < -10 || diff > maxStepUp) {
      return { eligible: false, blockReason: 'ระดับสโมสรต่างจากค่าพลังและชื่อเสียงปัจจุบันมากเกินไป' };
    }
  }

  return { eligible: true };
}

function cSameLeague(club: Club, currentLeague: League): boolean {
  return club.leagueId === currentLeague.id;
}

export function generateTransferOffers(
  save: CareerSave,
  reason?: TransferReason,
  options?: { isSeasonEnd?: boolean; maxCount?: number }
): TransferOffer[] {
  const windowStatus = getTransferWindowStatus(save, { isSeasonEnd: options?.isSeasonEnd });
  if (!windowStatus.canReceiveOffers) {
    return [];
  }

  const { player, contract } = save;
  const currentClub = getClubById(contract.clubId);
  const currentLeague = getLeagueById(contract.leagueId);
  const hasIntlCap = (player.intlCareer?.totalCaps ?? 0) > 0;
  const agentTier = save.personalAgent?.tier ?? null;
  const agentDef = getPersonalAgentDef(agentTier);
  const earlyCareer = isEarlyCareerLowOvr(save);
  const maxOffersCount = Math.min(options?.maxCount ?? 2, agentTier === 'super_agent' ? 5 : 4);

  const candidates = CLUBS.filter((c) => {
    const targetLeague = getLeagueById(c.leagueId);
    return evaluateClubTransferEligibility(save, c, targetLeague, reason).eligible;
  });

  if (candidates.length === 0) {
    return [];
  }

  const prioritized = [...candidates].sort((a, b) => {
    const la = getLeagueById(a.leagueId);
    const lb = getLeagueById(b.leagueId);
    const score = (c: Club, lg: League) => {
      let s = Math.random() * 6;
      if (earlyCareer) {
        if (lg.tier >= currentLeague.tier) s += 10;
        if (lg.countryCode === currentLeague.countryCode) s += 10;
        else if (lg.continent === currentLeague.continent) s += 5;
        if (c.prestige <= currentClub.prestige + 2) s += 6;
      } else if (player.ovr < 73 && !hasIntlCap && !agentDef) {
        if (lg.countryCode === currentLeague.countryCode && lg.tier === 1) s += 16;
        else if (lg.continent === currentLeague.continent) s += 9;
      } else {
        if (c.prestige >= currentClub.prestige) s += 5 + (agentDef?.bigClubPrestigeBoost ?? 0) * 0.7;
        if (lg.continent === currentLeague.continent) s += 2;
      }
      if (!earlyCareer && c.prestige > currentClub.prestige && c.prestige <= player.ovr + 6 + (agentDef?.bigClubPrestigeBoost ?? 0)) {
        s += 4;
      }
      return s;
    };
    return score(b, lb) - score(a, la);
  });

  const picked: Club[] = [];
  const pickedIds = new Set<string>();
  for (const club of prioritized) {
    if (picked.length >= maxOffersCount) break;
    if (pickedIds.has(club.id)) continue;
    if (!picked.some((p) => p.leagueId === club.leagueId) || picked.length >= 1) {
      pickedIds.add(club.id);
      picked.push(club);
    }
  }

  return picked.map((club, idx) => buildOfferForClub(save, club, reason, idx));
}

export function createDirectClubOffer(save: CareerSave, club: Club): TransferOffer {
  return buildOfferForClub(save, club, save.contract.requestReason, 99);
}

export function checkTransferMarketNow(save: CareerSave): {
  nextSave: CareerSave;
  spawnedOffers: TransferOffer[];
  statusMessage: string;
} {
  const windowStatus = getTransferWindowStatus(save);
  if (!windowStatus.canReceiveOffers) {
    return {
      nextSave: save,
      spawnedOffers: [],
      statusMessage: windowStatus.blockReasonTh || 'ตลาดซื้อขายยังไม่เปิดรับข้อเสนอ',
    };
  }

  const alreadyCheckedThisWeek =
    (save.lastMarketScanSeason === save.season && save.lastMarketScanWeek === save.week) ||
    (save.pendingOffers || []).some(
      (o) => !o.isRenewal && o.createdSeason === save.season && o.createdWeek === save.week
    );
  if (alreadyCheckedThisWeek) {
    return {
      nextSave: save,
      spawnedOffers: [],
      statusMessage: 'เอเย่นต์สำรวจตลาดในสัปดาห์นี้แล้ว — เล่นต่อหรือข้ามสัปดาห์เพื่อรอสโมสรอื่นยื่นข้อเสนอ',
    };
  }

  const stampedSave: CareerSave = {
    ...save,
    lastMarketScanSeason: save.season,
    lastMarketScanWeek: save.week,
  };

  const chance = getWeeklyOfferSpawnChance(stampedSave);
  if (Math.random() > chance) {
    return {
      nextSave: stampedSave,
      spawnedOffers: [],
      statusMessage: `ยังไม่มีข้อเสนอใหม่ในสัปดาห์นี้ (โอกาสตลาด ${Math.round(chance * 100)}%) — สามารถติดตามข่าวลือแมวมองหรือลุยต่อสัปดาห์หน้า`,
    };
  }

  const freshOffers = generateTransferOffers(stampedSave, save.contract.requestReason, { maxCount: 2 });
  const existingClubIds = new Set((save.pendingOffers || []).map((o) => resolveClubId(o.clubId)));
  const uniqueFresh = freshOffers.filter((o) => !existingClubIds.has(resolveClubId(o.clubId)));
  if (uniqueFresh.length === 0) {
    return {
      nextSave: stampedSave,
      spawnedOffers: [],
      statusMessage: 'ยังไม่มีสโมสรที่ผ่านเกณฑ์เพิ่มเติมในสัปดาห์นี้ (ลองพัฒนา OVR หรือเรตติ้ง 10 นัดล่าสุดให้ถึง 7.5+)',
    };
  }

  const nextSave: CareerSave = {
    ...stampedSave,
    transferWindowOpen: true,
    pendingOffers: [...uniqueFresh, ...(save.pendingOffers || [])].slice(0, 6),
    careerLogs: [
      {
        id: `mkt_scan_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TRANSFER' as const,
        text: `เช็กตลาดสำเร็จ: ได้รับ ${uniqueFresh.length} ข้อเสนอใหม่ (${uniqueFresh
          .map((o) => `${getClubById(o.clubId).name}${o.offerType === 'loan' ? ' [ยืมตัว]' : ''}`)
          .join(', ')})`,
      },
      ...save.careerLogs,
    ].slice(0, 60),
  };

  return {
    nextSave,
    spawnedOffers: uniqueFresh,
    statusMessage: `ได้รับ ${uniqueFresh.length} ข้อเสนอใหม่เข้าสู่กล่องข้อเสนอแล้ว!`,
  };
}

export function requestScoutWatchOrDirectOffer(
  save: CareerSave,
  club: Club
): {
  nextSave: CareerSave;
  offer: TransferOffer | null;
  rumor: TransferRumor | null;
  message: string;
} {
  const targetLeague = getLeagueById(club.leagueId);
  const eligibility = evaluateClubTransferEligibility(save, club, targetLeague, save.contract.requestReason);
  if (!eligibility.eligible) {
    return {
      nextSave: save,
      offer: null,
      rumor: null,
      message: eligibility.blockReason || `${club.name} ยังไม่เปิดรับข้อเสนอในขณะนี้`,
    };
  }

  const windowStatus = getTransferWindowStatus(save);
  if (!windowStatus.canReceiveOffers) {
    const existingRumor = (save.transferRumors || []).find((r) => resolveClubId(r.clubId) === club.id);
    if (existingRumor) {
      return {
        nextSave: save,
        offer: null,
        rumor: existingRumor,
        message: `${club.name} อยู่ในลิสต์จับตามองของแมวมองแล้ว (${windowStatus.blockReasonTh})`,
      };
    }
    const newRumor = createRumorForClub(save, club, 'market', 'strong_interest', 0);
    const nextSave: CareerSave = {
      ...save,
      transferWindowOpen: windowStatus.isWindowOpen,
      transferRumors: [newRumor, ...(save.transferRumors || [])].slice(0, 4),
      careerLogs: [
        {
          id: `scout_watch_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'TRANSFER' as const,
          text: `ส่งโปรไฟล์ให้แมวมอง ${club.name} ติดตามฟอร์มแล้ว — รอตลาดเปิด & ลงครบ 12 นัดเพื่อยื่นข้อเสนอจริง`,
        },
        ...save.careerLogs,
      ].slice(0, 60),
    };
    return {
      nextSave,
      offer: null,
      rumor: newRumor,
      message: `ส่งโปรไฟล์ให้แมวมอง ${club.name} แล้ว! (ช่วงนี้ตลาดปิด/ลงเล่นยังไม่ครบ 12 นัด จึงบันทึกเป็น Scout Rumor รอยื่นจริงเมื่อตลาดเปิด)`,
    };
  }

  const existingOffer = (save.pendingOffers || []).find((o) => resolveClubId(o.clubId) === club.id);
  if (existingOffer) {
    return {
      nextSave: save,
      offer: existingOffer,
      rumor: null,
      message: `${club.name} ได้ยื่นข้อเสนอไว้ในหน้า "สัญญา & ย้ายทีม" แล้ว`,
    };
  }

  const newOffer = createDirectClubOffer(save, club);
  const nextSave: CareerSave = {
    ...save,
    transferWindowOpen: true,
    pendingOffers: [newOffer, ...(save.pendingOffers || [])].slice(0, 6),
  };
  return {
    nextSave,
    offer: newOffer,
    rumor: null,
    message: `ส่งโปรไฟล์ถึง ${club.name} แล้ว! สโมสรยื่นข้อเสนอ${
      newOffer.offerType === 'loan' ? 'ยืมตัว 1 ฤดูกาล' : 'สัญญาเบื้องต้น'
    }เข้ามาในหน้า "สัญญา & ย้ายทีม"`,
  };
}

export interface NegotiationChanceEstimate {
  acceptancePct: number;
  walkAwayRiskPct: number;
  statusLabel: string;
  tone: 'emerald' | 'amber' | 'rose';
  agentBoostPct: number;
  releaseClauseDiscountPct: number;
  patienceDropEstimate: number;
}

export function estimateNegotiationAcceptanceChance(
  offer: TransferOffer,
  proposal: NegotiationProposal,
  playerOvr: number,
  agentTier?: PersonalAgentTier | null
): NegotiationChanceEstimate {
  const club = getClubById(offer.clubId);
  const agentDef = getPersonalAgentDef(agentTier);
  const agentLeverageBonus =
    agentTier === 'super_agent' ? 18 : agentTier === 'continental' ? 11 : agentTier === 'local' ? 5 : 0;
  const agentCeilingMult =
    agentTier === 'super_agent' ? 1.12 : agentTier === 'continental' ? 1.07 : agentTier === 'local' ? 1.03 : 1.0;

  const effectiveCeiling = Math.max(500, Math.round(offer.maxWageCeiling * agentCeilingMult));
  const wageRatio = proposal.wageWeekly / effectiveCeiling;
  const baseBonuses = Math.max(300, offer.appearanceBonus + offer.goalBonus);
  const bonusRatio = (proposal.appearanceBonus + proposal.goalBonus) / baseBonuses;

  const baseClause = Math.max(10000, offer.initialReleaseClause ?? offer.releaseClause);
  const releaseClauseDiscountPct =
    proposal.releaseClause < baseClause
      ? Math.round(((baseClause - proposal.releaseClause) / baseClause) * 100)
      : 0;

  const roleRank = (r: SquadRole) => {
    const n = normalizeSquadRole(r);
    return n === 'Key Player' ? 4 : n === 'Starter' ? 3 : n === 'Rotation' ? 2 : 1;
  };
  const roleStepsUp = Math.max(0, roleRank(proposal.role) - roleRank(offer.role));
  const roleTooGreedy = roleStepsUp > 0 && playerOvr < club.prestige - (agentTier === 'super_agent' ? 5 : 2);
  const yearsDelta = Math.abs(proposal.contractYears - offer.contractYears);

  // Penalty math
  const wagePenalty =
    wageRatio <= 0.85
      ? -12
      : wageRatio <= 1.0
      ? (wageRatio - 0.85) * 90
      : 14 + (wageRatio - 1.0) * 145;
  const bonusPenalty = bonusRatio <= 1.15 ? 0 : (bonusRatio - 1.15) * 28;
  const clausePenalty = releaseClauseDiscountPct > 0 ? releaseClauseDiscountPct * 0.85 : -4;
  const rolePenalty = roleTooGreedy ? 30 : roleStepsUp * 10;
  const yearsPenalty = yearsDelta * 4;
  const roundFatiguePenalty = Math.max(0, (offer.negotiationRound - 1) * 6);
  const patienceBonus = (offer.clubPatience - 70) * 0.18;

  const rawAcceptance =
    88 -
    wagePenalty -
    bonusPenalty -
    clausePenalty -
    rolePenalty -
    yearsPenalty -
    roundFatiguePenalty +
    patienceBonus +
    agentLeverageBonus;

  const acceptancePct = clamp(Math.round(rawAcceptance), 4, 98);

  const greedScore =
    Math.max(0, (wageRatio - 0.9) * 70) +
    Math.max(0, (bonusRatio - 1.15) * 22) +
    releaseClauseDiscountPct * 0.45 +
    (roleTooGreedy ? 24 : roleStepsUp * 8) +
    yearsDelta * 3;
  const agentShield = agentTier === 'super_agent' ? 7 : agentTier === 'continental' ? 4 : agentTier === 'local' ? 2 : 0;
  const patienceDropEstimate = clamp(Math.round(14 + greedScore * 0.52 - agentShield), 6, 85);

  const instantWalkTriggered =
    wageRatio > 1.36 ||
    bonusRatio > 2.25 ||
    releaseClauseDiscountPct > 60 ||
    offer.clubPatience - patienceDropEstimate <= 0 ||
    offer.negotiationRound >= 4;

  const walkAwayRiskPct = instantWalkTriggered
    ? clamp(Math.max(65, 100 - acceptancePct), 65, 97)
    : clamp(Math.round(Math.max(0, (100 - acceptancePct - 25) * 0.72)), 2, 75);

  let statusLabel = 'โอกาสตอบรับสูง';
  let tone: 'emerald' | 'amber' | 'rose' = 'emerald';
  if (acceptancePct >= 70) {
    statusLabel = 'สโมสรพร้อมปิดดีลสูง';
    tone = 'emerald';
  } else if (acceptancePct >= 42) {
    statusLabel = 'มีลุ้นต่อรองครึ่งทาง';
    tone = 'amber';
  } else {
    statusLabel = walkAwayRiskPct >= 55 ? 'เสี่ยงสูง! อาจล้มโต๊ะเจรจา' : 'ข้อเสนอค่อนข้างตึง';
    tone = 'rose';
  }

  return {
    acceptancePct,
    walkAwayRiskPct,
    statusLabel,
    tone,
    agentBoostPct: agentDef ? agentLeverageBonus : 0,
    releaseClauseDiscountPct,
    patienceDropEstimate,
  };
}

export function negotiateOffer(
  offer: TransferOffer,
  proposal: NegotiationProposal,
  playerOvr: number,
  agentTier?: PersonalAgentTier | null
): TransferOffer {
  if (offer.negotiationStatus === 'walked_away' || offer.negotiationStatus === 'accepted') {
    return offer;
  }

  const club = getClubById(offer.clubId);
  const agentCeilingMult =
    agentTier === 'super_agent' ? 1.12 : agentTier === 'continental' ? 1.07 : agentTier === 'local' ? 1.03 : 1.0;
  const effectiveCeiling = Math.max(500, Math.round(offer.maxWageCeiling * agentCeilingMult));
  const estimate = estimateNegotiationAcceptanceChance(offer, proposal, playerOvr, agentTier);

  const roleRank = (r: SquadRole) => {
    const n = normalizeSquadRole(r);
    return n === 'Key Player' ? 4 : n === 'Starter' ? 3 : n === 'Rotation' ? 2 : 1;
  };
  const wageRatio = proposal.wageWeekly / effectiveCeiling;
  const bonusRatio =
    (proposal.appearanceBonus + proposal.goalBonus) /
    Math.max(300, offer.appearanceBonus + offer.goalBonus);
  const baseClause = Math.max(10000, offer.initialReleaseClause ?? offer.releaseClause);
  const clauseDiscountPct = estimate.releaseClauseDiscountPct;
  const roleTooGreedy =
    roleRank(proposal.role) > roleRank(offer.role) &&
    playerOvr < club.prestige - (agentTier === 'super_agent' ? 5 : 2);

  const nextPatience = clamp(offer.clubPatience - estimate.patienceDropEstimate, 0, 100);

  // Instant walk away if extremely greedy or out of patience
  if (
    wageRatio > 1.36 ||
    bonusRatio > 2.25 ||
    clauseDiscountPct > 62 ||
    nextPatience <= 0 ||
    offer.negotiationRound >= 4
  ) {
    return {
      ...offer,
      negotiationStatus: 'walked_away',
      clubPatience: 0,
      clubFeedback: `${club.name} ยุติการเจรจาและถอนข้อเสนอ เนื่องจากเงื่อนไขค่าเหนื่อย/ค่าฉีกสัญญา/บทบาทตึงเกินเพดานสโมสร`,
    };
  }

  // Accepted cleanly if terms fit club ceiling and reasonable release clause discount
  const maxAllowedDiscount =
    agentTier === 'super_agent' ? 32 : agentTier === 'continental' ? 24 : agentTier === 'local' ? 18 : 14;
  if (
    wageRatio <= 1.0 &&
    bonusRatio <= 1.38 &&
    clauseDiscountPct <= maxAllowedDiscount &&
    !roleTooGreedy &&
    estimate.acceptancePct >= 58
  ) {
    return {
      ...offer,
      wageWeekly: proposal.wageWeekly,
      appearanceBonus: proposal.appearanceBonus,
      goalBonus: proposal.goalBonus,
      contractYears: offer.offerType === 'loan' ? 1 : proposal.contractYears,
      role: proposal.role,
      releaseClause: Math.max(10000, Math.round(proposal.releaseClause / 1000) * 1000),
      negotiationStatus: 'accepted',
      clubPatience: nextPatience,
      clubFeedback: `${club.name} ตอบรับข้อเสนอของคุณครบทุกเงื่อนไข${
        clauseDiscountPct > 0 ? ` (รวมลดค่าฉีกสัญญาเหลือ €${Math.round(proposal.releaseClause).toLocaleString()})` : ''
      }! พร้อมเซ็นสัญญาได้ทันที`,
    };
  }

  // Counter-offer halfway toward user's demand capped by agent-boosted ceiling
  const counteredWage = Math.min(
    effectiveCeiling,
    Math.round(((offer.wageWeekly + proposal.wageWeekly) / 2) / 50) * 50
  );
  const counteredAppBonus = Math.min(
    Math.round((offer.appearanceBonus * (agentTier === 'super_agent' ? 1.7 : 1.48)) / 50) * 50,
    Math.round(((offer.appearanceBonus + proposal.appearanceBonus) / 2) / 50) * 50
  );
  const counteredGoalBonus = Math.min(
    Math.round((offer.goalBonus * (agentTier === 'super_agent' ? 1.7 : 1.48)) / 50) * 50,
    Math.round(((offer.goalBonus + proposal.goalBonus) / 2) / 50) * 50
  );
  const minAcceptedClause = Math.max(
    10000,
    Math.round((baseClause * (agentTier === 'super_agent' ? 0.62 : agentTier === 'continental' ? 0.7 : 0.78)) / 1000) * 1000
  );
  const midClause = Math.round(((offer.releaseClause + proposal.releaseClause) / 2) / 1000) * 1000;
  const counteredClause = Math.max(minAcceptedClause, midClause);

  const counteredRole = roleTooGreedy ? offer.role : proposal.role;
  const counteredYears = offer.offerType === 'loan' ? 1 : clamp(proposal.contractYears, 1, 5);

  const feedbackParts: string[] = [];
  if (wageRatio > 1.0) {
    feedbackParts.push(`ปรับค่าเหนื่อยสูงสุดได้ถึง €${counteredWage.toLocaleString()}/สัปดาห์`);
  }
  if (clauseDiscountPct > maxAllowedDiscount) {
    feedbackParts.push(`ลดค่าฉีกสัญญาลงได้ที่ €${counteredClause.toLocaleString()}`);
  }
  if (roleTooGreedy) {
    feedbackParts.push(`ยังไม่สามารถการันตีบทบาท ${proposal.role} ได้`);
  }
  if (bonusRatio > 1.38) {
    feedbackParts.push(`ขอปรับเพดานโบนัสลงสนาม/ยิงประตูลงเล็กน้อย`);
  }

  return {
    ...offer,
    wageWeekly: counteredWage,
    appearanceBonus: counteredAppBonus,
    goalBonus: counteredGoalBonus,
    contractYears: counteredYears,
    role: counteredRole,
    releaseClause: counteredClause,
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
  const currentClubId = resolveClubId(save.contract.clubId);
  const wasFreeAgent = Boolean(save.isFreeAgent || currentClubId === 'free_agent');

  // Contract Renewal / Renegotiation with Current Club
  if (!wasFreeAgent && offer.isRenewal && club.id === currentClubId) {
    const renewLog: CareerLogEntry = {
      id: `renew_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: 'TRANSFER',
      text: `เซ็นต่อสัญญากับ ${club.name} ${offer.contractYears} ปี · ค่าเหนื่อย €${offer.wageWeekly.toLocaleString()}/สัปดาห์ (ค่าฉีก €${offer.releaseClause.toLocaleString()})`,
    };
    const nextPlayer: PlayerProfile = {
      ...save.player,
      morale: clamp(save.player.morale + 3, 0, 100),
    };
    const renewedRole = normalizeSquadRole(offer.role);
    const renewTrustRes = applyManagerTrustChange(save, 2, { roleOverride: renewedRole });
    const renewedTrust = renewTrustRes.trustAfter;
    const updatedSave: CareerSave = {
      ...save,
      player: nextPlayer,
      contract: {
        ...save.contract,
        wageWeekly: offer.wageWeekly,
        appearanceBonus: offer.appearanceBonus,
        goalBonus: offer.goalBonus,
        yearsLeft: offer.contractYears,
        role: renewedRole,
        releaseClause: offer.releaseClause,
        transferListed: false,
        transferRequested: false,
        managerTrust: renewedTrust,
        managerTrustHalfProgress: renewTrustRes.nextHalfProgress,
        managerRelation: clamp((save.contract.managerRelation ?? 25) + 2, 0, 100),
        boardRelation: clamp((save.contract.boardRelation ?? 30) + 2, 0, 100),
        tacticalFreedomUnlocked: Boolean(save.contract.tacticalFreedomUnlocked) || renewedTrust >= 100,
      },
      pendingOffers: (save.pendingOffers || []).filter((o) => o.id !== offer.id && !o.isRenewal),
      bankBalance: save.bankBalance + offer.signingBonus,
      careerLogs: [renewLog, ...save.careerLogs].slice(0, 60),
    };
    return evaluateCareerMilestones(updatedSave);
  }

  const isLoan = !wasFreeAgent && offer.offerType === 'loan';
  const effectiveYears = isLoan ? 1 : offer.contractYears;
  const acceptedRole = normalizeSquadRole(offer.role);
  const acceptedRoleMeta = getSquadRoleMeta(acceptedRole);
  const newLog: CareerLogEntry = {
    id: `tr_${Date.now()}`,
    season: wasFreeAgent ? 1 : save.season,
    week: wasFreeAgent ? 1 : save.week,
    type: 'TRANSFER',
    text: wasFreeAgent
      ? `เซ็นสัญญาอาชีพฉบับแรกกับ ${club.name} (${league.name}) บทบาท "${acceptedRoleMeta.shortLabelTh}" · ค่าเหนื่อย €${offer.wageWeekly.toLocaleString()}/สัปดาห์`
      : isLoan
      ? `เซ็นสัญญายืมตัว 1 ฤดูกาลกับ ${club.name} (${league.name}) เพื่อเก็บประสบการณ์ · ค่าเหนื่อย €${offer.wageWeekly.toLocaleString()}/สัปดาห์`
      : `เซ็นสัญญาย้ายร่วมทีม ${club.name} (${league.name}) สัญญา ${effectiveYears} ปี · ค่าเหนื่อย €${offer.wageWeekly.toLocaleString()}/สัปดาห์`,
  };

  const prevClubsPlayed = wasFreeAgent
    ? []
    : (save.player.careerClubsPlayed ?? [currentClubId]).filter((id) => id !== 'free_agent');
  const nextClubsPlayed = prevClubsPlayed.includes(club.id)
    ? prevClubsPlayed
    : [...prevClubsPlayed, club.id];

  const initialManagerTrust = wasFreeAgent
    ? acceptedRole === 'Rotation'
      ? 24
      : 20
    : acceptedRole === 'Key Player'
    ? 58
    : acceptedRole === 'Starter'
    ? 48
    : acceptedRole === 'Rotation'
    ? 36
    : 25;
  const initialManagerRelation = wasFreeAgent ? 25 : 38;
  const initialBoardRelation = wasFreeAgent ? 30 : 42;
  const initialTeammateRelation = 40;

  const nextPlayer: PlayerProfile = {
    ...save.player,
    morale: clamp(save.player.morale + 4, 0, 100),
    teammateRelation: initialTeammateRelation,
    seasonTeammateRelationGain: 0,
    careerClubsPlayed: nextClubsPlayed,
    isClubCaptain: false,
    captaincyAppointedSeason: undefined,
    trainedThisWeek: wasFreeAgent ? false : save.player.trainedThisWeek,
    avatar: {
      ...save.player.avatar,
      kitPrimary: club.primaryColor,
      kitSecondary: club.secondaryColor,
      kitPattern: club.kitPattern,
    },
  };
  const newStartingChance = calculateStartingChance(
    save.player.ovr,
    club.prestige,
    acceptedRole,
    initialManagerTrust,
    nextPlayer.lateCareerAdaptation?.startingChanceBonus ?? 0,
    nextPlayer.matchSharpness
  );
  const newSquad = generateClubSquad(club.id, nextPlayer, newStartingChance);
  const newTotalWeeksInSeason = getLeagueTotalMatches(league.id);
  const nextWeekClamped = wasFreeAgent ? 1 : Math.min(save.week, newTotalWeeksInSeason);
  const freshStandings = wasFreeAgent ? createInitialStandings() : save.standingsByLeague;
  const euroState = wasFreeAgent
    ? createEuropeanSeasonState(1, freshStandings, newTotalWeeksInSeason)
    : save.europeanCompetitions;

  const euroNote =
    euroState && tournamentContainsClub(euroState.championsCup, club.id)
      ? `${club.name} กำลังแข่งขัน European Champions Cup ในฤดูกาลนี้`
      : euroState && tournamentContainsClub(euroState.europaCup, club.id)
      ? `${club.name} กำลังแข่งขัน European Europa Cup ในฤดูกาลนี้`
      : null;

  const transferLogs = euroNote
    ? [
        {
          id: `tr_euro_${Date.now()}`,
          season: wasFreeAgent ? 1 : save.season,
          week: nextWeekClamped,
          type: 'EURO' as const,
          text: euroNote,
        },
        newLog,
        ...save.careerLogs,
      ].slice(0, 60)
    : [newLog, ...save.careerLogs].slice(0, 60);

  const nextContract: Contract = {
    clubId: club.id,
    leagueId: league.id,
    wageWeekly: offer.wageWeekly,
    appearanceBonus: offer.appearanceBonus,
    goalBonus: offer.goalBonus,
    yearsLeft: effectiveYears,
    role: acceptedRole,
    releaseClause: offer.releaseClause,
    transferListed: false,
    transferRequested: false,
    managerTrust: initialManagerTrust,
    managerTrustHalfProgress: 0,
    managerRelation: initialManagerRelation,
    boardRelation: initialBoardRelation,
    seasonsAtCurrentClub: 0,
    tacticalFreedomUnlocked: false,
    preferredProposedPos: null,
    loanFromClubId: isLoan ? (save.contract.loanFromClubId ?? currentClubId) : null,
  };

  const transferredSave: CareerSave = {
    ...save,
    season: wasFreeAgent ? 1 : save.season,
    week: nextWeekClamped,
    totalWeeksInSeason: newTotalWeeksInSeason,
    isFreeAgent: false,
    preSeasonWeek: undefined,
    preSeasonRoutineDoneThisWeek: false,
    transferWindowOpen: false,
    standingsByLeague: freshStandings,
    europeanCompetitions: euroState,
    player: nextPlayer,
    contract: nextContract,
    pendingOffers: [],
    transferRumors: [],
    pendingInterview: null,
    pendingEuropeanMatch: null,
    pendingCaptaincyEvent: null,
    europeanQualificationNote: euroNote,
    bankBalance: save.bankBalance + offer.signingBonus,
    careerLogs: transferLogs,
    clubSquad: newSquad,
    weeklyBondUsed: false,
    careerRival: wasFreeAgent
      ? generateCareerRival(nextPlayer, nextContract, 1)
      : save.careerRival,
  };

  const existingDestStats = save.clubStatsByClub?.[club.id];
  const nextClubStatsByClub: Record<string, ClubCareerStats> = {
    ...(save.clubStatsByClub ?? {}),
    [club.id]: existingDestStats
      ? {
          ...existingDestStats,
          currentSeasonNumber: transferredSave.season,
        }
      : createEmptyClubCareerStats(club.id, transferredSave.season),
  };
  const nextClubRecordsByClub: Record<string, ClubRecordBook> = {
    ...(save.clubRecordsByClub ?? {}),
    [club.id]: save.clubRecordsByClub?.[club.id] ?? generateClubRecordBook(club.id, nextPlayer.name),
  };

  let readySave: CareerSave = refreshWeeklyOffPitchEvents({
    ...transferredSave,
    clubStatsByClub: nextClubStatsByClub,
    clubRecordsByClub: nextClubRecordsByClub,
    miniObjective: wasFreeAgent
      ? generateMiniObjective(transferredSave)
      : save.miniObjective ?? generateMiniObjective(transferredSave),
  });

  if (!wasFreeAgent) {
    readySave = syncEuropeanCompetitionsToWeek(readySave, nextWeekClamped);
  }

  return evaluateCareerMilestones(readySave);
}

const RUMOR_SOURCES = [
  'Sky Transfer Desk',
  'EuroScout Insider',
  'Global Pitch Wire',
  'Mercato Daily',
  'Football Pulse HQ',
];

function pickTargetClubsForMarket(save: CareerSave, excludeClubIds: Set<string>): Club[] {
  const { player, contract } = save;
  const currentClub = getClubById(contract.clubId);
  const currentLeague = getLeagueById(contract.leagueId);
  const hasIntlCap = (player.intlCareer?.totalCaps ?? 0) > 0;
  const agentDef = getPersonalAgentDef(save.personalAgent?.tier);

  const eligiblePool = CLUBS.filter((c) => {
    if (c.id === currentClub.id || excludeClubIds.has(c.id)) return false;
    const targetLeague = getLeagueById(c.leagueId);
    return evaluateClubTransferEligibility(save, c, targetLeague).eligible;
  });

  if (eligiblePool.length > 0) {
    return [...eligiblePool].sort((a, b) => {
      const la = getLeagueById(a.leagueId);
      const lb = getLeagueById(b.leagueId);
      const rankClub = (c: Club, lg: League) => {
        let r = Math.random() * 4;
        if (player.ovr < 73 && !hasIntlCap && !agentDef) {
          if (lg.countryCode === currentLeague.countryCode && lg.tier === 1) r += 12;
          else if (lg.continent === currentLeague.continent) r += 6;
        } else {
          if (c.prestige >= currentClub.prestige) r += 5 + (agentDef?.bigClubPrestigeBoost ?? 0) * 0.65;
        }
        return r;
      };
      return rankClub(b, lb) - rankClub(a, la);
    });
  }

  return [];
}

function createRumorForClub(
  save: CareerSave,
  club: Club,
  trigger: TransferRumorTrigger,
  interestLevel: TransferInterestLevel,
  idx = 0
): TransferRumor {
  const { player } = save;
  const league = getLeagueById(club.leagueId);
  const role: SquadRole =
    player.ovr >= club.prestige + 4
      ? 'Key Player'
      : player.ovr >= club.prestige
      ? 'Starter'
      : player.ovr >= club.prestige - 4
      ? 'Rotation'
      : 'Reserve';
  const wageBase =
    league.avgWeeklyWage *
    club.wageBudgetTier *
    (role === 'Key Player' ? 1.25 : role === 'Starter' ? 1.08 : role === 'Rotation' ? 0.92 : 0.72);
  const estimatedWageWeekly = Math.max(950, Math.round(wageBase / 50) * 50);

  const avgRating =
    player.seasonRatings.length > 0
      ? (player.seasonRatings.reduce((a, b) => a + b, 0) / player.seasonRatings.length).toFixed(1)
      : '7.2';

  let headline = `${club.name} ส่งแมวมองติดตามฟอร์ม ${player.name}`;
  let reasonText = `สโมสรจาก ${league.name} ประเมินศักยภาพของคุณเข้ากับแผนการเล่น`;

  if (trigger === 'ovr_up') {
    headline = `พัฒนาการพุ่งทะยาน! ${club.name} ล็อกเป้า ${player.name} (OVR ${player.ovr})`;
    reasonText = `ค่าพลัง OVR เพิ่มขึ้นแตะ ${player.ovr} ทำให้แมวมองของ ${club.name} เสนอชื่อให้บอร์ดพิจารณา`;
  } else if (trigger === 'form') {
    headline = `ฟอร์มร้อนแรงเข้าตา! ${club.name} สนใจคว้าตัว ${player.name}`;
    reasonText = `ผลงานโดดเด่นช่วงหลัง (เรตติ้งเฉลี่ย ${avgRating}) ดึงดูดความสนใจจาก ${league.name}`;
  } else if (trigger === 'late_season') {
    headline = `โค้งสุดท้ายฤดูกาล! ${club.name} เตรียมยื่นทาบทาม ${player.name}`;
    reasonText = `เข้าสู่ช่วงท้ายฤดูกาล ${club.name} กำลังเร่งปิดดีลเสริมทัพรับซีซั่นใหม่`;
  }

  return {
    id: `rumor_${club.id}_${Date.now()}_${idx}`,
    clubId: club.id,
    leagueId: league.id,
    season: save.season,
    week: save.week,
    headline,
    reasonText,
    sourceName: RUMOR_SOURCES[(save.week + idx + club.prestige) % RUMOR_SOURCES.length],
    trigger,
    interestLevel,
    estimatedWageWeekly,
    estimatedRole: role,
    convertedToOffer: false,
  };
}

export function evaluateTransferMarketActivity(
  save: CareerSave,
  context: {
    ovrIncreased?: boolean;
    strongForm?: boolean;
    matchRating?: number;
    motm?: boolean;
    lateSeason?: boolean;
    endOfSeason?: boolean;
    skipOfferRoll?: boolean;
  } = {}
): CareerSave {
  const { player, contract } = save;
  const currentClubId = resolveClubId(contract.clubId);
  const currentClub = getClubById(currentClubId);
  const agentDef = getPersonalAgentDef(save.personalAgent?.tier);
  const agentBonusProb = (agentDef?.offerSpawnBonusPct ?? 0) / 100;
  const maxOffers = agentDef?.tier === 'super_agent' ? 5 : 4;

  const windowStatus = getTransferWindowStatus(save, { isSeasonEnd: context.endOfSeason });

  const seasonAvg =
    player.seasonRatings.length >= 3
      ? player.seasonRatings.reduce((a, b) => a + b, 0) / player.seasonRatings.length
      : 0;

  const isOvrUp = Boolean(context.ovrIncreased);
  const isStrongForm =
    Boolean(context.strongForm) ||
    Boolean(context.motm) ||
    (context.matchRating ?? 0) >= 7.6 ||
    seasonAvg >= 7.35;
  const isLateSeason =
    Boolean(context.lateSeason) || save.week >= Math.round(save.totalWeeksInSeason * 0.72);

  if (!isOvrUp && !isStrongForm && !isLateSeason) {
    return save;
  }

  const existingOffers = (save.pendingOffers || []).filter(
    (o) => o.isRenewal || resolveClubId(o.clubId) !== currentClubId
  );
  const existingRumors = (save.transferRumors || []).filter(
    (r) => resolveClubId(r.clubId) !== currentClubId
  );

  const usedClubIds = new Set<string>([
    currentClubId,
    ...existingOffers.filter((o) => !o.isRenewal).map((o) => resolveClubId(o.clubId)),
    ...existingRumors.map((r) => resolveClubId(r.clubId)),
  ]);

  let nextOffers = [...existingOffers];
  let nextRumors = [...existingRumors];
  const nextLogs = [...save.careerLogs];
  const openWindow = windowStatus.isWindowOpen;

  const trigger: TransferRumorTrigger = isOvrUp
    ? 'ovr_up'
    : isStrongForm
    ? 'form'
    : 'late_season';

  // Concrete offers ONLY occur during open transfer windows (W18-22 or Summer post-season) with 12+ apps,
  // and follow the 20-30% weekly spawn probability (never multiple spawns in the same week).
  const alreadySpawnedThisWeek = nextOffers.some(
    (o) => !o.isRenewal && o.createdSeason === save.season && o.createdWeek === save.week
  );
  const externalCount = nextOffers.filter((o) => !o.isRenewal).length;
  const weeklyOfferChance = getWeeklyOfferSpawnChance(save);
  const shouldAttemptOffer =
    !context.skipOfferRoll &&
    windowStatus.canReceiveOffers &&
    !alreadySpawnedThisWeek &&
    externalCount < maxOffers &&
    Math.random() < weeklyOfferChance;

  if (shouldAttemptOffer) {
    const unlinkedRumor = nextRumors.find((r) => {
      if (r.convertedToOffer) return false;
      const cid = resolveClubId(r.clubId);
      if (nextOffers.some((o) => !o.isRenewal && resolveClubId(o.clubId) === cid)) return false;
      const c = getClubById(cid);
      return evaluateClubTransferEligibility(save, c, getLeagueById(c.leagueId), contract.requestReason).eligible;
    });

    if (unlinkedRumor) {
      const club = getClubById(unlinkedRumor.clubId);
      const offer = buildOfferForClub(save, club, contract.requestReason, nextOffers.length + 1);
      nextOffers = [offer, ...nextOffers];
      nextRumors = nextRumors.map((r) =>
        r.id === unlinkedRumor.id
          ? { ...r, convertedToOffer: true, interestLevel: 'imminent_bid' }
          : r
      );
      nextLogs.unshift({
        id: `offer_esc_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TRANSFER',
        text: `${club.name} ยื่นข้อเสนอ${
          offer.offerType === 'loan' ? 'ยืมตัว 1 ปี' : 'อย่างเป็นทางการ'
        }! ค่าเหนื่อย €${offer.wageWeekly.toLocaleString()}/สัปดาห์ (${offer.role})`,
      });
    } else {
      const candidates = pickTargetClubsForMarket(save, usedClubIds);
      const chosen = candidates[0];
      if (chosen) {
        usedClubIds.add(chosen.id);
        const offer = buildOfferForClub(save, chosen, contract.requestReason, nextOffers.length + 1);
        nextOffers = [offer, ...nextOffers];
        const rumor = createRumorForClub(save, chosen, trigger, 'imminent_bid', 0);
        rumor.convertedToOffer = true;
        nextRumors = [rumor, ...nextRumors].slice(0, 4);
        nextLogs.unshift({
          id: `offer_new_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'TRANSFER',
          text: `ข้อเสนอใหม่เข้า! ${chosen.name} ยื่น${
            offer.offerType === 'loan' ? 'สัญญายืมตัว 1 ปี' : 'สัญญา'
          } €${offer.wageWeekly.toLocaleString()}/สัปดาห์ (${offer.role})`,
        });
      }
    }
  }

  // Generate Scout Rumors during BOTH closed and open windows (only Scout Rumors appear when market is closed)
  const rumorChance =
    (isOvrUp ? 0.75 : isLateSeason ? 0.55 : isStrongForm ? 0.45 : 0) + agentBonusProb * 0.3;
  const ovrOutgrewClub = player.ovr >= currentClub.prestige + 4;
  if ((Math.random() < rumorChance || ovrOutgrewClub) && nextRumors.length < 4) {
    const candidates = pickTargetClubsForMarket(save, usedClubIds);
    const chosen = candidates[0];
    if (chosen) {
      usedClubIds.add(chosen.id);
      const interestLevel: TransferInterestLevel =
        isOvrUp || isLateSeason ? 'strong_interest' : 'monitoring';
      const newRumor = createRumorForClub(save, chosen, trigger, interestLevel, nextRumors.length);
      nextRumors = [newRumor, ...nextRumors].slice(0, 4);
      nextLogs.unshift({
        id: `rumor_log_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TRANSFER',
        text: `ข่าวลือแมวมอง: ${newRumor.headline}`,
      });
    }
  }

  return {
    ...save,
    transferWindowOpen: openWindow,
    pendingOffers: nextOffers.slice(0, maxOffers + 1),
    transferRumors: nextRumors.slice(0, 4),
    careerLogs: nextLogs.slice(0, 60),
  };
}

export function convertRumorToOffer(
  save: CareerSave,
  rumorId: string
): { nextSave: CareerSave; offer: TransferOffer | null; blockedReason?: string } {
  const windowStatus = getTransferWindowStatus(save);
  if (!windowStatus.canReceiveOffers) {
    return {
      nextSave: save,
      offer: null,
      blockedReason:
        windowStatus.blockReasonTh || 'ตลาดซื้อขายปิดอยู่ — สามารถติดตามได้เฉพาะข่าวลือแมวมองเท่านั้น',
    };
  }

  const rumor = (save.transferRumors || []).find((r) => r.id === rumorId);
  if (!rumor) return { nextSave: save, offer: null };
  const club = getClubById(rumor.clubId);
  const eligibility = evaluateClubTransferEligibility(
    save,
    club,
    getLeagueById(club.leagueId),
    save.contract.requestReason
  );
  if (!eligibility.eligible) {
    return {
      nextSave: save,
      offer: null,
      blockedReason: eligibility.blockReason || `${club.name} ยังไม่เปิดรับข้อเสนอในขณะนี้`,
    };
  }

  const existing = save.pendingOffers.find((o) => resolveClubId(o.clubId) === club.id);
  if (existing) {
    return {
      nextSave: {
        ...save,
        transferWindowOpen: true,
        transferRumors: (save.transferRumors || []).map((r) =>
          r.id === rumorId ? { ...r, convertedToOffer: true, interestLevel: 'imminent_bid' } : r
        ),
      },
      offer: existing,
    };
  }

  const offer = buildOfferForClub(save, club, save.contract.requestReason, 77);
  const nextSave: CareerSave = {
    ...save,
    transferWindowOpen: true,
    pendingOffers: [offer, ...save.pendingOffers].slice(0, 6),
    transferRumors: (save.transferRumors || []).map((r) =>
      r.id === rumorId ? { ...r, convertedToOffer: true, interestLevel: 'imminent_bid' } : r
    ),
    careerLogs: [
      {
        id: `rumor_offer_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'TRANSFER' as const,
        text: `ติดต่อเอเยนต์เจรจากับ ${club.name} สำเร็จ — ได้รับ${
          offer.offerType === 'loan' ? 'ข้อเสนอยืมตัว 1 ปี' : 'ข้อเสนอ'
        } €${offer.wageWeekly.toLocaleString()}/สัปดาห์`,
      },
      ...save.careerLogs,
    ].slice(0, 60),
  };
  return { nextSave, offer };
}

export function dismissTransferRumor(save: CareerSave, rumorId: string): CareerSave {
  return {
    ...save,
    transferRumors: (save.transferRumors || []).filter((r) => r.id !== rumorId),
  };
}

export const CAREER_MILESTONES: CareerMilestoneDef[] = [
  {
    id: 'first_app',
    category: 'consistency',
    title: 'ก้าวแรกสู่อาชีพ',
    description: 'ลงสนามในเกมลีกอย่างเป็นทางการนัดแรก',
    badgeTone: 'sky',
    targetValue: 1,
    unitLabel: 'นัด',
  },
  {
    id: 'first_goal',
    category: 'scoring',
    title: 'ประตูแรกในลีก',
    description: 'ประเดิมทำประตูแรกในเส้นทางค้าแข้งอาชีพ',
    badgeTone: 'emerald',
    targetValue: 1,
    unitLabel: 'ประตู',
  },
  {
    id: 'first_assist',
    category: 'scoring',
    title: 'จ่ายปลดล็อก',
    description: 'ทำแอสซิสต์ให้เพื่อนร่วมทีมยิงประตูครั้งแรก',
    badgeTone: 'sky',
    targetValue: 1,
    unitLabel: 'แอสซิสต์',
  },
  {
    id: 'first_motm',
    category: 'consistency',
    title: 'ดาวเด่นประจำสนาม',
    description: 'คว้ารางวัล Man of the Match ครั้งแรก',
    badgeTone: 'gold',
    targetValue: 1,
    unitLabel: 'MOTM',
  },
  {
    id: 'goals_10',
    category: 'scoring',
    title: 'ดาวยิงสองหลัก',
    description: 'ยิงประตูสะสมในอาชีพครบ 10 ประตู',
    badgeTone: 'emerald',
    targetValue: 10,
    unitLabel: 'ประตู',
  },
  {
    id: 'goals_25',
    category: 'scoring',
    title: 'เพชฌฆาตประจำลีก',
    description: 'ยิงประตูสะสมในอาชีพครบ 25 ประตู',
    badgeTone: 'amber',
    targetValue: 25,
    unitLabel: 'ประตู',
  },
  {
    id: 'goals_50',
    category: 'scoring',
    title: 'ตำนานจอมถล่มประตู',
    description: 'ยิงประตูสะสมในอาชีพครบ 50 ประตู',
    badgeTone: 'gold',
    targetValue: 50,
    unitLabel: 'ประตู',
  },
  {
    id: 'assists_15',
    category: 'scoring',
    title: 'จอมทัพนักปั้นเกม',
    description: 'ทำแอสซิสต์สะสมในอาชีพครบ 15 ครั้ง',
    badgeTone: 'sky',
    targetValue: 15,
    unitLabel: 'แอสซิสต์',
  },
  {
    id: 'hat_trick',
    category: 'scoring',
    title: 'แฮตทริกฮีโร่',
    description: 'ยิงอย่างน้อย 3 ประตูในแมตช์เดียว',
    badgeTone: 'rose',
    targetValue: 1,
    unitLabel: 'ครั้ง',
  },
  {
    id: 'apps_25',
    category: 'consistency',
    title: 'กำลังหลักของทีม',
    description: 'ลงสนามในอาชีพครบ 25 นัด',
    badgeTone: 'emerald',
    targetValue: 25,
    unitLabel: 'นัด',
  },
  {
    id: 'apps_50',
    category: 'consistency',
    title: 'แข้งจอมเก๋า 50 นัด',
    description: 'ลงสนามในอาชีพครบ 50 นัด',
    badgeTone: 'amber',
    targetValue: 50,
    unitLabel: 'นัด',
  },
  {
    id: 'motm_5',
    category: 'consistency',
    title: 'ขาประจำ MOTM',
    description: 'คว้ารางวัล Man of the Match สะสมครบ 5 ครั้ง',
    badgeTone: 'gold',
    targetValue: 5,
    unitLabel: 'MOTM',
  },
  {
    id: 'avg_rating_75',
    category: 'consistency',
    title: 'เรตติ้งเฉลี่ยยอดเยี่ยม',
    description: 'รักษาเรตติ้งเฉลี่ยตลอดอาชีพตั้งแต่ 7.50 ขึ้นไป (ลงเล่นอย่างน้อย 5 นัด)',
    badgeTone: 'gold',
    targetValue: 7.5,
    unitLabel: 'เรตติ้ง',
  },
  {
    id: 'perfect_nine',
    category: 'consistency',
    title: 'ฟอร์มระดับมาสเตอร์',
    description: 'ทำเรตติ้งในแมตช์เดียวตั้งแต่ 9.0 ขึ้นไป',
    badgeTone: 'rose',
    targetValue: 9.0,
    unitLabel: 'เรตติ้ง',
  },
  {
    id: 'ovr_80',
    category: 'development',
    title: 'สตาร์ระดับ 80+',
    description: 'พัฒนาค่าพลังรวม OVR จนถึงระดับ 80 ขึ้นไป',
    badgeTone: 'emerald',
    targetValue: 80,
    unitLabel: 'OVR',
  },
  {
    id: 'big_match_hero',
    category: 'honors',
    title: 'ราชันเกมใหญ่',
    description: 'ทำภารกิจแมตช์สำคัญระดับบิ๊กแมตช์สำเร็จ',
    badgeTone: 'amber',
    targetValue: 1,
    unitLabel: 'แมตช์',
  },
  {
    id: 'globetrotter',
    category: 'honors',
    title: 'ก้าวใหม่ต่างสังกัด',
    description: 'ย้ายทีมและลงเล่นให้สโมสรต่างกันอย่างน้อย 2 แห่ง',
    badgeTone: 'sky',
    targetValue: 2,
    unitLabel: 'สโมสร',
  },
  {
    id: 'first_trophy',
    category: 'honors',
    title: 'แชมเปียนส์สมัยแรก',
    description: 'คว้าแชมป์ลีกสูงสุดร่วมกับสโมสร',
    badgeTone: 'gold',
    targetValue: 1,
    unitLabel: 'แชมป์',
  },
  {
    id: 'intl_debut',
    category: 'honors',
    title: 'ติดธงรับใช้ชาติ',
    description: 'ประเดิมลงสนามในนามทีมชาติอย่างเป็นทางการครั้งแรก',
    badgeTone: 'sky',
    targetValue: 1,
    unitLabel: 'นัดทีมชาติ',
  },
  {
    id: 'intl_trophy',
    category: 'honors',
    title: 'ฮีโร่แชมป์ทีมชาติ',
    description: 'คว้าแชมป์ทัวร์นาเมนต์ระดับทีมชาติร่วมกับบ้านเกิด',
    badgeTone: 'gold',
    targetValue: 1,
    unitLabel: 'แชมป์ทีมชาติ',
  },
  {
    id: 'world_cup_stage',
    category: 'honors',
    title: 'เวทีฟุตบอลโลก',
    description: 'ลงเล่นในศึกฟุตบอลโลก รอบสุดท้าย หรือผ่านรอบคัดเลือกสู่เวิลด์คัพ',
    badgeTone: 'amber',
    targetValue: 1,
    unitLabel: 'สมัย',
  },
  {
    id: 'euro_debut',
    category: 'honors',
    title: 'คืนค่ำฟุตบอลยุโรป',
    description: 'ลงสนามในรายการ European Champions Cup หรือ Europa Cup อย่างน้อย 1 นัด',
    badgeTone: 'sky',
    targetValue: 1,
    unitLabel: 'นัด',
  },
  {
    id: 'euro_goals_5',
    category: 'scoring',
    title: 'ดาวซัลโวเวทียุโรป',
    description: 'ยิงประตูในฟุตบอลถ้วยสโมสรยุโรปรวมครบ 5 ประตู',
    badgeTone: 'emerald',
    targetValue: 5,
    unitLabel: 'ประตู',
  },
  {
    id: 'euro_champions_title',
    category: 'honors',
    title: 'เจ้าแห่งสโมสรยุโรป',
    description: 'คว้าแชมป์ European Champions Cup หรือ European Europa Cup',
    badgeTone: 'gold',
    targetValue: 1,
    unitLabel: 'สมัย',
  },
  {
    id: 'first_individual_award',
    category: 'honors',
    title: 'ยอดแข้งแห่งลีก',
    description: 'คว้ารางวัลส่วนบุคคลประจำฤดูกาลของลีก (Golden Boot, Playmaker, POTS หรือ Golden Boy)',
    badgeTone: 'gold',
    targetValue: 1,
    unitLabel: 'รางวัล',
  },
  {
    id: 'golden_boot_winner',
    category: 'scoring',
    title: 'รองเท้าทองคำประจำลีก',
    description: 'คว้ารางวัลดาวซัลโวสูงสุดประจำฤดูกาล (Golden Boot)',
    badgeTone: 'amber',
    targetValue: 1,
    unitLabel: 'สมัย',
  },
  {
    id: 'ballon_dor_top10',
    category: 'honors',
    title: 'ท็อป 10 นักเตะโลก',
    description: 'ติดโผผู้เข้าชิง 10 อันดับแรกของรางวัล Ballon d’Or',
    badgeTone: 'sky',
    targetValue: 1,
    unitLabel: 'ครั้ง',
  },
  {
    id: 'ballon_dor_winner',
    category: 'honors',
    title: 'บัลลงดอร์แห่งโลกฟุตบอล',
    description: 'คว้ารางวัลนักเตะยอดเยี่ยมแห่งปีของโลก (Ballon d’Or #1)',
    badgeTone: 'gold',
    targetValue: 1,
    unitLabel: 'สมัย',
  },
];

export function getMilestoneProgress(
  save: CareerSave,
  def: CareerMilestoneDef
): {
  current: number;
  target: number;
  unlocked: boolean;
  unlockedMeta?: UnlockedMilestone;
} {
  const p = save.player;
  const unlockedMeta = (save.unlockedMilestones || []).find((m) => m.id === def.id);
  const ratedApps = p.careerRatedApps ?? 0;
  const careerAvg = ratedApps > 0 ? Number(((p.careerRatingSum ?? 0) / ratedApps).toFixed(2)) : 0;

  let current = 0;
  switch (def.id) {
    case 'first_app':
    case 'apps_25':
    case 'apps_50':
      current = p.careerApps;
      break;
    case 'first_goal':
    case 'goals_10':
    case 'goals_25':
    case 'goals_50':
      current = p.careerGoals;
      break;
    case 'first_assist':
    case 'assists_15':
      current = p.careerAssists;
      break;
    case 'first_motm':
    case 'motm_5':
      current = p.careerMotm ?? 0;
      break;
    case 'hat_trick':
      current = p.careerHatTricks ?? 0;
      break;
    case 'avg_rating_75':
      current = ratedApps >= 5 ? careerAvg : 0;
      break;
    case 'perfect_nine':
      current = p.careerBestRating ?? 0;
      break;
    case 'ovr_80':
      current = p.ovr;
      break;
    case 'big_match_hero':
      current = p.careerBigMatchWins ?? 0;
      break;
    case 'globetrotter':
      current = (p.careerClubsPlayed ?? [save.contract.clubId]).length;
      break;
    case 'first_trophy':
      current = p.careerTrophies;
      break;
    case 'intl_debut':
      current = p.intlCareer?.totalCaps ?? 0;
      break;
    case 'intl_trophy':
      current = p.intlCareer?.intlTrophies ?? 0;
      break;
    case 'world_cup_stage': {
      const playedWc = (p.intlCareer?.tournamentsPlayed ?? []).some((t) =>
        t.includes('FIFA World Cup')
      );
      current = playedWc || p.intlCareer?.worldCupQualified ? 1 : 0;
      break;
    }
    case 'euro_debut': {
      const ec = p.europeanCareer;
      current = (ec?.championsCupApps ?? 0) + (ec?.europaCupApps ?? 0);
      break;
    }
    case 'euro_goals_5': {
      const ec = p.europeanCareer;
      current = (ec?.championsCupGoals ?? 0) + (ec?.europaCupGoals ?? 0);
      break;
    }
    case 'euro_champions_title': {
      const ec = p.europeanCareer;
      current = (ec?.championsCupTitles ?? 0) + (ec?.europaCupTitles ?? 0);
      break;
    }
    case 'first_individual_award':
      current = (p.individualAwards ?? []).filter((a) => a.awardId !== 'ballon_dor').length;
      break;
    case 'golden_boot_winner':
      current = (p.individualAwards ?? []).filter((a) => a.awardId === 'golden_boot').length;
      break;
    case 'ballon_dor_top10': {
      const inHistory = (save.awardCeremonyHistory ?? []).some((c) => c.userMadeBallonDorTop10);
      const hasAward = (p.individualAwards ?? []).some((a) => a.awardId === 'ballon_dor');
      current = inHistory || hasAward ? 1 : 0;
      break;
    }
    case 'ballon_dor_winner':
      current = (p.individualAwards ?? []).filter((a) => a.awardId === 'ballon_dor').length;
      break;
    default:
      current = 0;
  }

  const meetsCondition =
    def.id === 'avg_rating_75'
      ? ratedApps >= 5 && careerAvg >= def.targetValue
      : current >= def.targetValue;

  return {
    current,
    target: def.targetValue,
    unlocked: Boolean(unlockedMeta) || meetsCondition,
    unlockedMeta,
  };
}

export function evaluateCareerMilestones(
  save: CareerSave,
  options?: { silent?: boolean }
): CareerSave {
  const existing = [...(save.unlockedMilestones || [])];
  const existingIds = new Set(existing.map((m) => m.id));
  const clubId = resolveClubId(save.contract.clubId);
  const newLogs: CareerLogEntry[] = [];
  let changed = false;

  for (const def of CAREER_MILESTONES) {
    if (existingIds.has(def.id)) continue;
    const { unlocked } = getMilestoneProgress(save, def);
    if (unlocked) {
      changed = true;
      existingIds.add(def.id);
      existing.push({
        id: def.id,
        unlockedSeason: save.season,
        unlockedWeek: save.week,
        clubId,
      });
      if (!options?.silent) {
        newLogs.push({
          id: `ms_${def.id}_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: def.category === 'honors' ? 'TROPHY' : 'OBJECTIVE',
          text: `ปลดล็อกเกียรติประวัติ: "${def.title}" — ${def.description}`,
        });
      }
    }
  }

  if (!changed) return save;

  return {
    ...save,
    unlockedMilestones: existing,
    careerLogs:
      newLogs.length > 0
        ? [...newLogs, ...save.careerLogs].slice(0, 60)
        : save.careerLogs,
  };
}

export const PLAYER_TRAITS: PlayerTraitDef[] = [
  {
    id: 'clinical_finisher',
    nameTh: 'เพชฌฆาตหน้ากรอบ',
    nameEn: 'Clinical Finisher',
    conditionText: 'SHO >= 75 และยิงประตูครบ 10 ลูก',
    effectText: 'เพิ่มโอกาสสำเร็จ +10% เมื่อเลือกตัวเลือกยิงประตูในจังหวะสำคัญ',
    bonusPct: 10,
    category: 'attack',
  },
  {
    id: 'killer_pass',
    nameTh: 'จอมจ่ายทะลุช่อง',
    nameEn: 'Killer Pass',
    conditionText: 'PAS >= 70 และทำแอสซิสต์ครบ 5 ครั้ง',
    effectText: 'เพิ่มโอกาสสำเร็จ +10% เมื่อเลือกจ่ายบอลให้เพื่อนในจังหวะสำคัญ',
    bonusPct: 10,
    category: 'playmaking',
  },
  {
    id: 'speedster',
    nameTh: 'จรวดทางเรียบ',
    nameEn: 'Speedster',
    conditionText: 'PAC >= 78',
    effectText: 'เพิ่มโอกาสหลุดเดี่ยว +10% และเพิ่มโอกาสจบสกอร์ในจังหวะสวนกลับ',
    bonusPct: 10,
    category: 'physical',
  },
  {
    id: 'team_leader',
    nameTh: 'ผู้นำในห้องแต่งตัว',
    nameEn: 'Team Leader',
    conditionText: 'ความสัมพันธ์เพื่อนร่วมทีม >= 95',
    effectText: 'เพิ่มโบนัสเคมีทีม +5% และลดความขัดแย้งหลังเกม',
    bonusPct: 5,
    category: 'mental',
  },
  {
    id: 'pressing_machine',
    nameTh: 'จอมขยันไล่บี้',
    nameEn: 'Pressing Machine',
    conditionText: 'PHY >= 70 และ DEF >= 45',
    effectText: 'เพิ่มโอกาสสำเร็จ +15% ในจังหวะตัดสินใจเกมรับ (เพรสซิ่ง / เข้าสกัด)',
    bonusPct: 15,
    category: 'defense',
  },
  {
    id: 'shot_stopper',
    nameTh: 'กำแพงเหล็กหน้าปากประตู',
    nameEn: 'Shot Stopper',
    conditionText: 'DEF >= 72 และ PHY >= 68 (หรือ GK OVR >= 72)',
    effectText: 'เพิ่มโอกาสสำเร็จ +12% ในจังหวะเซฟหรือปัดป้องลูกยิงจ่อๆ',
    bonusPct: 12,
    category: 'defense',
  },
];

export interface TraitRequirementItem {
  label: string;
  met: boolean;
  currentText: string;
}

export function getTraitProgress(
  save: CareerSave,
  def: PlayerTraitDef
): {
  unlocked: boolean;
  pct: number;
  requirements: TraitRequirementItem[];
  unlockedMeta?: UnlockedTrait;
} {
  const { player } = save;
  const unlockedList = save.unlockedTraits || [];
  const unlockedMeta = unlockedList.find((t) => t.id === def.id);
  const alreadyUnlocked =
    Boolean(unlockedMeta) || Boolean(player.unlockedTraitIds?.includes(def.id));
  const teammateRel = player.teammateRelation ?? 30;

  let requirements: TraitRequirementItem[] = [];
  switch (def.id) {
    case 'clinical_finisher':
      requirements = [
        {
          label: 'พลังยิง (SHO >= 75)',
          met: player.stats.shooting >= 75,
          currentText: `${player.stats.shooting}/75`,
        },
        {
          label: 'ประตูรวม (ครบ 10 ลูก)',
          met: player.careerGoals >= 10,
          currentText: `${Math.min(player.careerGoals, 10)}/10`,
        },
      ];
      break;
    case 'killer_pass':
      requirements = [
        {
          label: 'พลังจ่ายบอล (PAS >= 70)',
          met: player.stats.passing >= 70,
          currentText: `${player.stats.passing}/70`,
        },
        {
          label: 'แอสซิสต์รวม (ครบ 5 ครั้ง)',
          met: player.careerAssists >= 5,
          currentText: `${Math.min(player.careerAssists, 5)}/5`,
        },
      ];
      break;
    case 'speedster':
      requirements = [
        {
          label: 'ความเร็ว (PAC >= 78)',
          met: player.stats.pace >= 78,
          currentText: `${player.stats.pace}/78`,
        },
      ];
      break;
    case 'team_leader':
      requirements = [
        {
          label: 'ความสัมพันธ์เพื่อนร่วมทีม (>= 95)',
          met: teammateRel >= 95,
          currentText: `${teammateRel}/95`,
        },
      ];
      break;
    case 'pressing_machine':
      requirements = [
        {
          label: 'กายภาพ (PHY >= 70)',
          met: player.stats.physical >= 70,
          currentText: `${player.stats.physical}/70`,
        },
        {
          label: 'เกมรับ (DEF >= 45)',
          met: player.stats.defending >= 45,
          currentText: `${player.stats.defending}/45`,
        },
      ];
      break;
    case 'shot_stopper':
      if (player.primaryPos === 'GK') {
        requirements = [
          {
            label: 'ผู้รักษาประตู OVR >= 72',
            met: player.ovr >= 72,
            currentText: `${player.ovr}/72`,
          },
        ];
      } else {
        requirements = [
          {
            label: 'เกมรับ (DEF >= 72)',
            met: player.stats.defending >= 72,
            currentText: `${player.stats.defending}/72`,
          },
          {
            label: 'กายภาพ (PHY >= 68)',
            met: player.stats.physical >= 68,
            currentText: `${player.stats.physical}/68`,
          },
        ];
      }
      break;
  }

  const conditionsMet = requirements.every((r) => r.met);
  const unlocked = alreadyUnlocked || conditionsMet;
  const pct = unlocked
    ? 100
    : Math.round(
        (requirements.filter((r) => r.met).length / Math.max(1, requirements.length)) * 100
      );

  return { unlocked, pct, requirements, unlockedMeta };
}

export function getUnlockedPlayerTraits(save: CareerSave): PlayerTraitDef[] {
  const ids = new Set<PlayerTraitId>(
    save.player.unlockedTraitIds ?? (save.unlockedTraits || []).map((t) => t.id)
  );
  return PLAYER_TRAITS.filter((t) => ids.has(t.id));
}

export function evaluatePlayerTraits(
  save: CareerSave,
  options?: { silent?: boolean }
): CareerSave {
  const existing = [...(save.unlockedTraits || [])];
  const existingIds = new Set<PlayerTraitId>([
    ...existing.map((t) => t.id),
    ...(save.player.unlockedTraitIds ?? []),
  ]);
  const clubId = resolveClubId(save.contract.clubId);
  const newLogs: CareerLogEntry[] = [];
  let changed = false;

  for (const def of PLAYER_TRAITS) {
    if (existingIds.has(def.id)) {
      if (!existing.some((t) => t.id === def.id)) {
        existing.push({
          id: def.id,
          unlockedSeason: save.season,
          unlockedWeek: save.week,
          clubId,
        });
        changed = true;
      }
      continue;
    }

    const { unlocked } = getTraitProgress(save, def);
    if (unlocked) {
      changed = true;
      existingIds.add(def.id);
      existing.push({
        id: def.id,
        unlockedSeason: save.season,
        unlockedWeek: save.week,
        clubId,
      });
      if (!options?.silent) {
        newLogs.push({
          id: `trait_${def.id}_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'OBJECTIVE',
          text: `ปลดล็อกสกิลติดตัวใหม่: "${def.nameTh} (${def.nameEn})" — ${def.effectText}`,
        });
      }
    }
  }

  const syncedIds = Array.from(existingIds);
  const prevPlayerIds = save.player.unlockedTraitIds ?? [];
  const needPlayerSync =
    syncedIds.length !== prevPlayerIds.length ||
    syncedIds.some((id) => !prevPlayerIds.includes(id));

  if (!changed && !needPlayerSync) return save;

  return {
    ...save,
    player: {
      ...save.player,
      unlockedTraitIds: syncedIds,
    },
    unlockedTraits: existing,
    careerLogs:
      newLogs.length > 0 ? [...newLogs, ...save.careerLogs].slice(0, 60) : save.careerLogs,
  };
}

export const LIFESTYLE_SHOP_ITEMS: LifestyleShopItem[] = [
  // 1. Sports Equipment (6 items)
  {
    id: 'pro_speed_boots',
    category: 'equipment',
    name: 'รองเท้าสตั๊ด Pro Speed',
    subtitle: 'สตั๊ดความเร็วสูงน้ำหนักเบา',
    price: 4500,
    effectSummary: '+2 PAC | +2 SHO (6 นัด)',
    luxuryTier: 1,
    gearSlot: 'boots',
    statBonuses: { pace: 2, shooting: 2 },
    durationMatches: 6,
  },
  {
    id: 'playmaker_boots',
    category: 'equipment',
    name: 'รองเท้าสตั๊ด Maestro Control',
    subtitle: 'สตั๊ดคุมจังหวะและการจ่ายบอล',
    price: 4500,
    effectSummary: '+2 PAS | +2 DRI (6 นัด)',
    luxuryTier: 1,
    gearSlot: 'boots',
    statBonuses: { passing: 2, dribbling: 2 },
    durationMatches: 6,
  },
  {
    id: 'carbon_protectors',
    category: 'equipment',
    name: 'เกราะคาร์บอน & ชุดรัดกล้ามเนื้อ',
    subtitle: 'ชุดป้องกันและเสริมแรงปะทะ',
    price: 5200,
    effectSummary: '+2 DEF | +2 PHY | +1 DRI (6 นัด)',
    luxuryTier: 1,
    gearSlot: 'pro_kit',
    statBonuses: { defending: 2, physical: 2, dribbling: 1 },
    durationMatches: 6,
  },
  {
    id: 'pro_grip_gloves_kit',
    category: 'equipment',
    name: 'ถุงมือ & อุปกรณ์เสริมเฉพาะทาง Pro',
    subtitle: 'อุปกรณ์เสริมแรงจับและการควบคุม',
    price: 8500,
    effectSummary: '+2 PHY | +2 PAS (8 นัด)',
    luxuryTier: 2,
    gearSlot: 'accessory',
    statBonuses: { physical: 2, passing: 2 },
    durationMatches: 8,
  },
  {
    id: 'smart_tracker_watch',
    category: 'equipment',
    name: 'นาฬิกา Smart Tracker วิเคราะห์การวิ่ง',
    subtitle: 'สมาร์ตวอตช์เก็บข้อมูลการซ้อม',
    price: 12000,
    effectSummary: 'เพิ่มประสิทธิภาพการซ้อม +15% (12 นัด)',
    luxuryTier: 2,
    gearSlot: 'tracker',
    statBonuses: {},
    trainingBonusChance: 0.15,
    durationMatches: 12,
  },
  {
    id: 'golden_edition_boots',
    category: 'equipment',
    name: 'สตั๊ดรุ่นลิมิเต็ด Golden Edition',
    subtitle: 'รุ่นพิเศษระดับไอคอน',
    price: 18000,
    effectSummary: '+3 PAC | +3 SHO | +2 DRI (10 นัด)',
    luxuryTier: 4,
    gearSlot: 'boots',
    statBonuses: { pace: 3, shooting: 3, dribbling: 2 },
    durationMatches: 10,
  },

  // 2. Personal Staff (5 items)
  {
    id: 'staff_private_physio',
    category: 'staff',
    name: 'นักกายภาพบำบัดส่วนตัว',
    subtitle: 'กายภาพบำบัดรายฤดูกาล',
    price: 6000,
    effectSummary: 'ลดความล้าหลังแข่ง -10% (ทั้งฤดูกาล)',
    luxuryTier: 1,
    staffRole: 'physio',
    durationWeeks: SEASON_TOTAL_WEEKS,
    postMatchFatigueReduction: 3,
    trainingFatigueReduction: 1,
    trainingInjuryReductionPct: 20,
    trainingBonusStatChance: 0.05,
  },
  {
    id: 'staff_fitness_coach',
    category: 'staff',
    name: 'โค้ชฟิตเนส & ความเร็ว',
    subtitle: 'เร่งสปีดและกายภาพรายฤดูกาล',
    price: 9500,
    effectSummary: 'ซ้อมกายภาพ/สปีดเห็นผลไวขึ้น +20%',
    luxuryTier: 2,
    staffRole: 'fitness',
    durationWeeks: SEASON_TOTAL_WEEKS,
    postMatchFatigueReduction: 2,
    trainingFatigueReduction: 3,
    trainingInjuryReductionPct: 15,
    trainingBonusStatChance: 0.2,
    slowsVeteranDecline: true,
  },
  {
    id: 'staff_skill_mentor',
    category: 'staff',
    name: 'นักวิเคราะห์วิดีโอแท็กติก',
    subtitle: 'เจาะจงทักษะจ่ายบอลและยิง',
    price: 10000,
    effectSummary: 'ซ้อมจ่ายบอล/ยิงประตูเห็นผลไวขึ้น +20%',
    luxuryTier: 2,
    staffRole: 'performance',
    durationWeeks: SEASON_TOTAL_WEEKS,
    postMatchFatigueReduction: 1,
    trainingFatigueReduction: 2,
    trainingInjuryReductionPct: 10,
    trainingBonusStatChance: 0.2,
  },
  {
    id: 'staff_private_chef',
    category: 'staff',
    name: 'เชฟส่วนตัว & นักโภชนาการ',
    subtitle: 'โภชนาการระดับโปร',
    price: 12000,
    effectSummary: 'ฟื้นฟูฟิตไว +15% | ลดโอกาสบาดเจ็บ',
    luxuryTier: 3,
    staffRole: 'nutrition',
    durationWeeks: SEASON_TOTAL_WEEKS,
    postMatchFatigueReduction: 3,
    trainingFatigueReduction: 4,
    trainingInjuryReductionPct: 35,
    trainingBonusStatChance: 0.12,
  },
  {
    id: 'staff_world_class_medical',
    category: 'staff',
    name: 'ทีมแพทย์ & ผู้เชี่ยวชาญระดับโลก',
    subtitle: 'ทีมแพทย์ระดับท็อปยุโรป',
    price: 35000,
    effectSummary: 'ลดล้า -25% | ชะลอพลังตกวัย 30+',
    luxuryTier: 4,
    staffRole: 'medical_team',
    durationWeeks: SEASON_TOTAL_WEEKS,
    postMatchFatigueReduction: 6,
    trainingFatigueReduction: 5,
    trainingInjuryReductionPct: 50,
    trainingBonusStatChance: 0.22,
    slowsVeteranDecline: true,
  },

  // 3. Property & Cars (6 items)
  {
    id: 'asset_luxury_condo',
    category: 'assets',
    name: 'คอนโดใจกลางเมือง',
    subtitle: 'ที่พักถาวรระดับโปร',
    price: 25000,
    effectSummary: '+3 ชื่อเสียง | ขวัญกำลังใจ +5%',
    luxuryTier: 2,
    assetTier: 'condo',
    weeklyReputationGain: 1,
    reputationDelta: 3,
    moraleDelta: 5,
  },
  {
    id: 'asset_sports_car',
    category: 'assets',
    name: 'รถสปอร์ตคูเป้',
    subtitle: 'ยานพาหนะถาวร',
    price: 45000,
    effectSummary: '+5 ชื่อเสียง | ปลดล็อกอีเวนต์ปาร์ตี้/สื่อ',
    luxuryTier: 3,
    assetTier: 'sportscar',
    weeklyReputationGain: 1,
    reputationDelta: 5,
    moraleDelta: 4,
  },
  {
    id: 'asset_pool_house',
    category: 'assets',
    name: 'บ้านเดี่ยวพร้อมสระว่ายน้ำ',
    subtitle: 'บ้านพักพร้อมโซนฟื้นฟู',
    price: 120000,
    effectSummary: '+10 ชื่อเสียง | ฟื้นฟูความฟิตดีขึ้น',
    luxuryTier: 3,
    assetTier: 'pool_house',
    weeklyReputationGain: 2,
    reputationDelta: 10,
    weeklyFatigueRecoveryBonus: 2,
  },
  {
    id: 'asset_supercar',
    category: 'assets',
    name: 'ซุปเปอร์คาร์รุ่นท็อป',
    subtitle: 'ไฮเปอร์คาร์ระดับดาราโลก',
    price: 250000,
    effectSummary: '+15 ชื่อเสียง | เพิ่มโอกาสสปอนเซอร์เข้าหา',
    luxuryTier: 4,
    assetTier: 'supercar',
    weeklyReputationGain: 2,
    reputationDelta: 15,
    sponsorTriggerBonus: true,
  },
  {
    id: 'asset_penthouse_villa',
    category: 'assets',
    name: 'คฤหาสน์หรูระดับซุปตาร์',
    subtitle: 'คฤหาสน์หรูระดับไอคอน',
    price: 600000,
    effectSummary: '+25 ชื่อเสียง | ความสัมพันธ์เพื่อนร่วมทีมพุ่งไว',
    luxuryTier: 4,
    assetTier: 'villa',
    weeklyReputationGain: 3,
    reputationDelta: 25,
    teammateDelta: 12,
    weeklyTeammateGain: 1,
  },
  {
    id: 'asset_private_jet',
    category: 'assets',
    name: 'เครื่องบินเจ็ตส่วนตัว',
    subtitle: 'เจ็ตส่วนตัวเดินทางไร้ขีดจำกัด',
    price: 1500000,
    effectSummary: '+40 ชื่อเสียง | ลดล้าเดินทางทีมชาติ/ยุโรป',
    luxuryTier: 4,
    assetTier: 'private_jet',
    weeklyReputationGain: 4,
    reputationDelta: 40,
    travelFatigueReduction: 4,
  },

  // 4. Instant Recovery (5 items)
  {
    id: 'sports_massage',
    category: 'recovery',
    name: 'นวดสปอร์ตผ่อนคลาย',
    subtitle: 'คลายกล้ามเนื้อทันที',
    price: 800,
    effectSummary: 'ลดความล้าทันที -15%',
    luxuryTier: 1,
    fatigueDelta: -15,
  },
  {
    id: 'ice_bath_session',
    category: 'recovery',
    name: 'แช่อ่างน้ำแข็ง Ice Bath',
    subtitle: 'บำบัดความเย็นฟื้นตัวไว',
    price: 1500,
    effectSummary: 'ลดความล้าทันที -25%',
    luxuryTier: 1,
    fatigueDelta: -25,
  },
  {
    id: 'hyperbaric_oxygen',
    category: 'recovery',
    name: 'ห้องบำบัดออกซิเจนแรงดันสูง',
    subtitle: 'ออกซิเจนบริสุทธิ์แรงดันสูง',
    price: 3500,
    effectSummary: 'ลดความล้า -45% | ขวัญ +5%',
    luxuryTier: 2,
    fatigueDelta: -45,
    moraleDelta: 5,
  },
  {
    id: 'cryo_session',
    category: 'recovery',
    name: 'ไครโอเธอราพีความเย็นติดลบ',
    subtitle: 'รีเซ็ตความสดใหม่ทั้งร่าง',
    price: 6000,
    effectSummary: 'รีเซ็ตความล้าเหลือ 0% ทันที',
    luxuryTier: 3,
    fatigueDelta: -100,
  },
  {
    id: 'vip_weekend_trip',
    category: 'recovery',
    name: 'ทริปพักผ่อนสุดสัปดาห์ระดับ VIP',
    subtitle: 'พักผ่อนหรูรีเฟรชเต็มร้อย',
    price: 10000,
    effectSummary: 'ความล้า 0% + ขวัญกำลังใจ 100%',
    luxuryTier: 4,
    fatigueDelta: -100,
    moraleDelta: 100,
  },

  // 5. Pro Longevity & Sports Science Bio-Hacking (4 items)
  {
    id: 'longevity_sports_physio',
    category: 'longevity',
    name: 'นักกายภาพเวชศาสตร์การกีฬาเฉพาะทาง',
    subtitle: 'โปรแกรมฟื้นฟูกล้ามเนื้อระดับสโมสรชั้นนำ (28+ หรือ Early Access)',
    price: 48000,
    earlyAccessPrice: 110000,
    minUnlockAge: 28,
    effectSummary: 'ลดเจ็บเรื้อรัง -35% | ลดล้าหลังเกม -3 | ชะลอพลังตก',
    luxuryTier: 2,
    isLongevityProgram: true,
    durationWeeks: SEASON_TOTAL_WEEKS,
    postMatchFatigueReduction: 3,
    weeklyRecoveryBonus: 1,
    chronicInjuryReductionPct: 35,
    declineShieldPoints: 1,
    maxAgeExtension: 0,
  },
  {
    id: 'longevity_cryo_lab',
    category: 'longevity',
    name: 'ห้องบำบัดความเย็น Cryotherapy Lab',
    subtitle: 'ตู้ไครโอ -110°C ส่วนตัวที่บ้านพัก (28+ หรือ Early Access)',
    price: 85000,
    earlyAccessPrice: 185000,
    minUnlockAge: 28,
    effectSummary: 'ลดล้าหลังเกม -4 | ฟื้นฟูรายสัปดาห์ +3 | ชะลอ PAC/DRI ตก',
    luxuryTier: 3,
    isLongevityProgram: true,
    durationWeeks: SEASON_TOTAL_WEEKS,
    postMatchFatigueReduction: 4,
    weeklyRecoveryBonus: 3,
    chronicInjuryReductionPct: 25,
    declineShieldPoints: 2,
    maxAgeExtension: 1,
  },
  {
    id: 'longevity_bio_nutrition',
    category: 'longevity',
    name: 'โภชนาการระดับโมเลกุล & DNA Lab',
    subtitle: 'อาหารและการนอนหลับเฉพาะบุคคลเพื่อยืดอายุค้าแข้ง',
    price: 120000,
    earlyAccessPrice: 260000,
    minUnlockAge: 28,
    effectSummary: 'ลดเจ็บเรื้อรัง -45% | ชะลอพลังตก | เล่นระดับสูงถึงอายุ 40 ปี',
    luxuryTier: 4,
    isLongevityProgram: true,
    durationWeeks: SEASON_TOTAL_WEEKS,
    postMatchFatigueReduction: 3,
    weeklyRecoveryBonus: 2,
    chronicInjuryReductionPct: 45,
    declineShieldPoints: 2,
    maxAgeExtension: 2,
  },
  {
    id: 'longevity_hyper_stem_recovery',
    category: 'longevity',
    name: 'ศูนย์เวชศาสตร์ Bio-Hacking ครบวงจร',
    subtitle: 'ออกซิเจนแรงดันสูง + ฟื้นฟูระดับเซลล์เต็มรูปแบบ',
    price: 165000,
    earlyAccessPrice: 350000,
    minUnlockAge: 28,
    effectSummary: 'ลดล้า -50% ทันที | กันเจ็บเรื้อรัง -50% | เล่นได้ถึง 40 ปี',
    luxuryTier: 4,
    isLongevityProgram: true,
    fatigueDelta: -50,
    durationWeeks: SEASON_TOTAL_WEEKS,
    postMatchFatigueReduction: 5,
    weeklyRecoveryBonus: 4,
    chronicInjuryReductionPct: 50,
    declineShieldPoints: 3,
    maxAgeExtension: 2,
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

  const { player } = save;
  const priceMeta = getShopItemEffectivePrice(item, player);
  const actualPrice = priceMeta.price;

  if (save.bankBalance < actualPrice) {
    return {
      ok: false,
      error: `ยอดเงินไม่เพียงพอ (ต้องการ €${actualPrice.toLocaleString()})`,
    };
  }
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
  if (item.category === 'recovery') {
    const helpsFatigue = (item.fatigueDelta ?? 0) < 0 && player.fatigue > 0;
    const helpsMorale = (item.moraleDelta ?? 0) > 0 && player.morale < 100;
    const helpsInjury = (item.injuryWeeksDelta ?? 0) < 0 && player.injuryWeeks > 0;
    if (!helpsFatigue && !helpsMorale && !helpsInjury) {
      return {
        ok: false,
        error: 'สภาพร่างกายและขวัญกำลังใจของคุณเต็ม 100% อยู่แล้ว',
      };
    }
  }
  if (item.assetTier && (player.ownedAssets || []).some((a) => a.id === item.id)) {
    return {
      ok: false,
      error: 'คุณเป็นเจ้าของทรัพย์สินรายการนี้แล้ว',
    };
  }

  const nextFatigue = clamp(player.fatigue + (item.fatigueDelta ?? 0), 0, 100);
  const nextMorale = clamp(player.morale + (item.moraleDelta ?? 0), 10, 100);
  const repRes = applyReputationChange(save, item.reputationDelta ?? 0);
  const nextReputation = repRes.repAfter;
  const teamRes = applyTeammateRelationChange(player, item.teammateDelta ?? 0);
  const nextTeammate = teamRes.nextValue;
  const nextInjuryWeeks = Math.max(0, player.injuryWeeks + (item.injuryWeeksDelta ?? 0));

  const fatigueDelta = nextFatigue - player.fatigue;
  const moraleDelta = nextMorale - player.morale;
  const reputationDelta = repRes.appliedDelta;
  const teammateDelta = teamRes.appliedDelta;
  const injuryWeeksDelta = nextInjuryWeeks - player.injuryWeeks;

  const activatedBoost = Boolean(item.grantTrainingBoost);
  const activatedShield = Boolean(item.grantInjuryShield);

  let nextEquippedGear = [...(player.equippedGear || [])];
  let equippedGear: EquippedGearBuff | undefined;
  if (item.gearSlot && item.durationMatches) {
    equippedGear = {
      id: item.id,
      name: item.name,
      slot: item.gearSlot,
      statBonuses: item.statBonuses ?? {},
      trainingBonusChance: item.trainingBonusChance,
      remainingMatches: item.durationMatches,
      maxMatches: item.durationMatches,
    };
    nextEquippedGear = [
      ...nextEquippedGear.filter((g) => g.slot !== item.gearSlot),
      equippedGear,
    ];
  }

  let nextStaff = [...(player.personalStaff || [])];
  let hiredStaff: PersonalStaffContract | undefined;
  if (item.staffRole && item.durationWeeks) {
    hiredStaff = {
      id: item.id,
      name: item.name,
      role: item.staffRole,
      remainingWeeks: item.durationWeeks,
      totalWeeks: item.durationWeeks,
      postMatchFatigueReduction: item.postMatchFatigueReduction ?? 0,
      trainingFatigueReduction: item.trainingFatigueReduction ?? 0,
      trainingInjuryReductionPct: item.trainingInjuryReductionPct ?? 0,
      trainingBonusStatChance: item.trainingBonusStatChance ?? 0,
    };
    nextStaff = [...nextStaff.filter((s) => s.role !== item.staffRole), hiredStaff];
  }

  let nextLongevity = [...(player.longevityPrograms || [])];
  let activatedLongevity: ActiveLongevityProgram | undefined;
  if (item.isLongevityProgram && item.durationWeeks) {
    activatedLongevity = {
      id: item.id,
      name: item.name,
      remainingWeeks: item.durationWeeks,
      totalWeeks: item.durationWeeks,
      postMatchFatigueReduction: item.postMatchFatigueReduction ?? 0,
      weeklyRecoveryBonus: item.weeklyRecoveryBonus ?? 0,
      chronicInjuryReductionPct: item.chronicInjuryReductionPct ?? 0,
      declineShieldPoints: item.declineShieldPoints ?? 0,
      maxAgeExtension: item.maxAgeExtension ?? 0,
    };
    nextLongevity = [...nextLongevity.filter((p) => p.id !== item.id), activatedLongevity];
  }

  let nextAssets = [...(player.ownedAssets || [])];
  let purchasedAsset: OwnedLifestyleAsset | undefined;
  if (item.assetTier && item.weeklyReputationGain) {
    purchasedAsset = {
      id: item.id,
      name: item.name,
      tier: item.assetTier,
      weeklyReputationGain: item.weeklyReputationGain,
      purchasedSeason: save.season,
      purchasedWeek: save.week,
    };
    nextAssets = [...nextAssets, purchasedAsset];
  }

  const nextPlayer: PlayerProfile = {
    ...player,
    fatigue: nextFatigue,
    morale: nextMorale,
    reputation: nextReputation,
    teammateRelation: nextTeammate,
    seasonTeammateRelationGain: teamRes.nextSeasonGain,
    injuryWeeks: nextInjuryWeeks,
    trainingBoostActive: activatedBoost ? true : player.trainingBoostActive,
    injuryShieldActive: activatedShield ? true : player.injuryShieldActive,
    equippedGear: nextEquippedGear,
    personalStaff: nextStaff,
    longevityPrograms: nextLongevity,
    ownedAssets: nextAssets,
  };

  const logEntry: CareerLogEntry = {
    id: `shop_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'TRAINING',
    text: `ลงทุนส่วนตัว €${actualPrice.toLocaleString()} กับ "${item.name}" (${item.effectSummary})`,
  };

  const nextSquad =
    (item.teammateDelta ?? 0) > 0 && save.clubSquad
      ? save.clubSquad.map((mate) => ({
          ...mate,
          bond: clamp((mate.bond ?? 65) + Math.min(8, Math.ceil((item.teammateDelta ?? 0) * 0.6)), 5, 100),
        }))
      : save.clubSquad;

  const nextSave = evaluatePlayerTraits(
    evaluateObjectiveProgress(
      {
        ...save,
        player: nextPlayer,
        clubSquad: nextSquad,
        bankBalance: save.bankBalance - actualPrice,
        careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
      },
      { kind: 'OFF_PITCH' }
    )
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
      equippedGear,
      hiredStaff,
      activatedLongevity,
      purchasedAsset,
      message: `อัปเกรด "${item.name}" สำเร็จ!`,
    },
  };
}

export function generatePostMatchInterview(save: CareerSave, match: MatchResult): PostMatchInterview {
  return buildVariedPostMatchInterview(save, match);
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
  const hasTeamLeader =
    Boolean(player.unlockedTraitIds?.includes('team_leader')) ||
    (player.teammateRelation ?? 40) >= 95;

  // Preserve trade-offs: team_leader softens penalties by half (never zeroing them out)
  const effectiveTeammateDelta =
    hasTeamLeader && chosen.teammateDelta < 0
      ? Math.ceil(chosen.teammateDelta / 2)
      : chosen.teammateDelta;
  const effectiveManagerDelta =
    hasTeamLeader && chosen.managerDelta < 0
      ? Math.ceil(chosen.managerDelta / 2)
      : chosen.managerDelta;
  const leaderProtected =
    hasTeamLeader && (chosen.teammateDelta < -1 || chosen.managerDelta < -1);

  const nextMorale = clamp(player.morale + chosen.moraleDelta, 10, 100);
  const nextFatigue = clamp(player.fatigue + chosen.fatigueDelta, 0, 100);
  const repRes = applyReputationChange(save, chosen.reputationDelta);
  const nextReputation = repRes.repAfter;
  const teamRes = applyTeammateRelationChange(player, effectiveTeammateDelta);
  const nextTeammate = teamRes.nextValue;
  const nextManager = clamp((contract.managerRelation ?? 25) + effectiveManagerDelta, 0, 100);
  const nextBoard = clamp((contract.boardRelation ?? 30) + chosen.boardDelta, 0, 100);
  const addedPressure = Boolean(chosen.addsNextMatchPressure);
  const addedBenchRisk = Boolean(chosen.addsNextMatchBenchRisk);

  const outcome: PostMatchInterviewOutcome = {
    chosenOptionId: chosen.id,
    styleLabel: chosen.styleLabel,
    quote: chosen.quote,
    summaryText: leaderProtected
      ? `${chosen.responseText} (สกิลผู้นำในห้องแต่งตัวช่วยผ่อนปรนความตึงเครียดบางส่วน)`
      : chosen.responseText,
    moraleDelta: nextMorale - player.morale,
    fatigueDelta: nextFatigue - player.fatigue,
    reputationDelta: repRes.appliedDelta,
    managerDelta: nextManager - (contract.managerRelation ?? 25),
    boardDelta: nextBoard - (contract.boardRelation ?? 30),
    teammateDelta: teamRes.appliedDelta,
    addedPressure,
    addedBenchRisk,
  };

  const logEntry: CareerLogEntry = {
    id: `iv_log_${interview.season}_${interview.week}_${Date.now()}`,
    season: interview.season,
    week: interview.week,
    type: 'MATCH',
    text: `สัมภาษณ์หลังเกม (${chosen.styleLabel}): "${chosen.quote}"`,
  };

  let nextLastMatch = save.lastMatch;
  if (save.lastMatch) {
    const reactions = buildPressReactionSocialPosts(save, save.lastMatch, chosen);
    const existingFeed = (save.lastMatch.socialFeed ?? []).filter(
      (p) => !p.id.startsWith('press_react_')
    );
    nextLastMatch = {
      ...save.lastMatch,
      socialFeed: [...reactions, ...existingFeed].slice(0, 7),
    };
  }

  const nextSave = syncLastMatchIntoHistory(
    evaluatePlayerTraits(
      evaluateObjectiveProgress(
        {
          ...save,
          player: {
            ...player,
            morale: nextMorale,
            fatigue: nextFatigue,
            reputation: nextReputation,
            teammateRelation: nextTeammate,
            seasonTeammateRelationGain: teamRes.nextSeasonGain,
            nextMatchPressure: addedPressure ? true : player.nextMatchPressure,
            nextMatchBenchRisk: addedBenchRisk ? true : player.nextMatchBenchRisk,
          },
          contract: {
            ...contract,
            managerRelation: nextManager,
            boardRelation: nextBoard,
          },
          lastMatch: nextLastMatch,
          pendingInterview: {
            ...interview,
            outcome,
          },
          careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
        },
        { kind: 'OFF_PITCH' }
      )
    )
  );

  return { nextSave, outcome };
}

function buildRichSocialPressContext(
  save: CareerSave,
  ctx?: SocialPressContext
): SocialPressContext {
  const leagueRows = save.standingsByLeague[save.contract.leagueId] ?? [];
  const clubIdx = leagueRows.findIndex((r) => r.clubId === save.contract.clubId);
  const clubRank = ctx?.clubRank ?? (clubIdx >= 0 ? clubIdx + 1 : undefined);
  const totalTeams = ctx?.totalTeams ?? (leagueRows.length > 0 ? leagueRows.length : undefined);

  let isNextMatchDerby = ctx?.isNextMatchDerby;
  let nextDerbyOpponentName = ctx?.nextDerbyOpponentName;
  if (
    isNextMatchDerby === undefined &&
    !ctx?.isInternational &&
    !ctx?.isEuropeanCup &&
    save.week < save.totalWeeksInSeason
  ) {
    const nextFixture = getScheduledMatchForClub(
      save.contract.leagueId,
      save.contract.clubId,
      save.season,
      save.week + 1
    );
    const nextIsDerby = DERBY_PAIR_LIST.some(
      ([a, b]) =>
        (a === save.contract.clubId && b === nextFixture.opponent.id) ||
        (b === save.contract.clubId && a === nextFixture.opponent.id)
    );
    if (nextIsDerby) {
      isNextMatchDerby = true;
      nextDerbyOpponentName = nextFixture.opponent.name;
    }
  }

  let rumorClubName = ctx?.rumorClubName;
  if (!rumorClubName) {
    const activeOffer = save.pendingOffers.find((o) => !o.isRenewal);
    const activeRumor = save.transferRumors?.find((r) => !r.convertedToOffer);
    const targetClubId = activeOffer?.clubId ?? activeRumor?.clubId;
    if (targetClubId) {
      rumorClubName = getClubById(targetClubId).name;
    }
  }

  return {
    ...ctx,
    clubRank,
    totalTeams,
    isNextMatchDerby,
    nextDerbyOpponentName,
    rumorClubName,
  };
}

export function generatePostMatchSocialFeed(
  save: CareerSave,
  match: MatchResult,
  ctx?: SocialPressContext
): PostMatchSocialPost[] {
  return buildPostMatchSocialFeed(save, match, buildRichSocialPressContext(save, ctx));
}

export function generateBigMatchPressQuestion(
  save: CareerSave,
  match: MatchResult,
  ctx?: SocialPressContext
): BigMatchPressQuestion | null {
  return buildBigMatchPressQuestion(save, match, buildRichSocialPressContext(save, ctx));
}

export function resolveBigMatchPressAnswer(
  save: CareerSave,
  optionId: BigMatchPressStyle
): {
  nextSave: CareerSave;
  option: BigMatchPressOption;
  appliedTeammate: number;
  appliedReputation: number;
  appliedMorale: number;
  appliedManager: number;
  appliedBoard: number;
  appliedFatigue: number;
  addedPressure: boolean;
  addedBenchRisk: boolean;
} {
  const press = save.lastMatch?.pressQuestion;
  const fallbackOption: BigMatchPressOption = {
    id: optionId,
    styleLabel: 'ให้สัมภาษณ์หลังเกม',
    quote: '-',
    effectHint: '-',
    teammateDelta: 0,
    reputationDelta: 0,
    moraleDelta: 0,
    managerDelta: 0,
    boardDelta: 0,
    fatigueDelta: 0,
    responseText: 'บันทึกบทสัมภาษณ์เรียบร้อย',
  };

  if (!press || press.answeredOptionId || !save.lastMatch) {
    return {
      nextSave: save,
      option: press?.options.find((o) => o.id === (press.answeredOptionId ?? optionId)) ?? fallbackOption,
      appliedTeammate: 0,
      appliedReputation: 0,
      appliedMorale: 0,
      appliedManager: 0,
      appliedBoard: 0,
      appliedFatigue: 0,
      addedPressure: false,
      addedBenchRisk: false,
    };
  }

  const chosen = press.options.find((o) => o.id === optionId) ?? press.options[0];
  const { player, contract } = save;
  const prevTeammate = player.teammateRelation ?? 40;
  const prevRep = player.reputation ?? 10;
  const prevMorale = player.morale;
  const prevManager = contract.managerRelation ?? 25;
  const prevBoard = contract.boardRelation ?? 30;
  const prevFatigue = player.fatigue;

  const teamRes = applyTeammateRelationChange(player, chosen.teammateDelta);
  const nextTeammate = teamRes.nextValue;
  const repRes = applyReputationChange(save, chosen.reputationDelta);
  const nextReputation = repRes.repAfter;
  const nextMorale = clamp(prevMorale + chosen.moraleDelta, 10, 100);
  const nextManager = clamp(prevManager + (chosen.managerDelta ?? 0), 0, 100);
  const nextBoard = clamp(prevBoard + (chosen.boardDelta ?? 0), 0, 100);
  const nextFatigue = clamp(prevFatigue + (chosen.fatigueDelta ?? 0), 0, 100);
  const addedPressure = Boolean(chosen.addsNextMatchPressure);
  const addedBenchRisk = Boolean(chosen.addsNextMatchBenchRisk);

  const updatedPress: BigMatchPressQuestion = {
    ...press,
    answeredOptionId: chosen.id,
    answerSummaryText: chosen.responseText,
  };

  const reactionPosts = buildPressReactionSocialPosts(
    save,
    save.lastMatch,
    chosen,
    press.triggerReason
  );
  const baseFeed = (save.lastMatch.socialFeed ?? []).filter(
    (p) => !p.id.startsWith('press_react_')
  );
  const updatedSocialFeed = [...reactionPosts, ...baseFeed].slice(0, 7);

  const logEntry: CareerLogEntry = {
    id: `bmp_log_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'MATCH',
    text: `สัมภาษณ์หลังเกม (${press.triggerBadgeLabel} · ${chosen.styleLabel}): "${chosen.quote}"`,
  };

  let nextSave: CareerSave = {
    ...save,
    player: {
      ...player,
      teammateRelation: nextTeammate,
      seasonTeammateRelationGain: teamRes.nextSeasonGain,
      reputation: nextReputation,
      morale: nextMorale,
      fatigue: nextFatigue,
      nextMatchPressure: addedPressure ? true : player.nextMatchPressure,
      nextMatchBenchRisk: addedBenchRisk ? true : player.nextMatchBenchRisk,
    },
    contract: {
      ...contract,
      managerRelation: nextManager,
      boardRelation: nextBoard,
    },
    lastMatch: {
      ...save.lastMatch,
      pressQuestion: updatedPress,
      socialFeed: updatedSocialFeed,
    },
    careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
  };

  nextSave = evaluateObjectiveProgress(nextSave, { kind: 'OFF_PITCH' });
  nextSave = evaluatePlayerTraits(nextSave);
  nextSave = syncLastMatchIntoHistory(nextSave);

  return {
    nextSave,
    option: chosen,
    appliedTeammate: nextTeammate - prevTeammate,
    appliedReputation: nextReputation - prevRep,
    appliedMorale: nextMorale - prevMorale,
    appliedManager: nextManager - prevManager,
    appliedBoard: nextBoard - prevBoard,
    appliedFatigue: nextFatigue - prevFatigue,
    addedPressure,
    addedBenchRisk,
  };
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
  ['eng_t1_mun', 'eng_t1_new'],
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
  ['ita_t1_nap', 'ita_t1_rom'],
  ['fra_t1_psg', 'fra_t1_om'],
  ['fra_t1_ol', 'fra_t1_om'],
  ['fra_t1_nic', 'fra_t1_asm'],
  ['ned_t1_aja', 'ned_t1_fey'],
  ['ned_t1_psv', 'ned_t1_aja'],
  ['tha_t1_bur', 'tha_t1_mtu'],
  ['tha_t1_mtu', 'tha_t1_prt'],
  ['tha_t1_bur', 'tha_t1_bku'],
  ['tha_t1_bur', 'tha_t1_bgp'],
  ['tha_t1_bku', 'tha_t1_prt'],
  ['tha_t1_bgp', 'tha_t1_prt'],
  ['tha_t1_cru', 'tha_t1_lpw'],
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

const DERBY_TITLE_MAP: Record<string, string> = {
  'eng_t1_mci::eng_t1_mun': 'Manchester Derby · ดาร์บีเมืองแมนเชสเตอร์',
  'eng_t1_liv::eng_t1_mun': 'แดงเดือด · North West Derby',
  'eng_t1_eve::eng_t1_liv': 'Merseyside Derby · ดาร์บีเมอร์ซีย์ไซด์',
  'eng_t1_ars::eng_t1_tot': 'North London Derby · ดาร์บีลอนดอนเหนือ',
  'eng_t1_ars::eng_t1_che': 'London Derby · ศึกแห่งลอนดอน',
  'eng_t1_che::eng_t1_tot': 'London Derby · ศึกเดือดเมืองหลวง',
  'esp_t1_fcb::esp_t1_rma': 'El Clásico · เอล กลาซิโก้',
  'esp_t1_atm::esp_t1_rma': 'El Derbi Madrileño · ดาร์บีกรุงมาดริด',
  'esp_t1_esp::esp_t1_fcb': 'Derbi Barceloní',
  'esp_t1_bet::esp_t1_sev': 'El Gran Derbi',
  'ger_t1_bvb::ger_t1_fcb': 'Der Klassiker · แดร์ คลาสสิเกอร์',
  'ita_t1_acm::ita_t1_int': 'Derby della Madonnina · ดาร์บีเมืองมิลาน',
  'ita_t1_int::ita_t1_juv': 'Derby d’Italia · ดาร์บีแห่งอิตาลี',
  'ita_t1_laz::ita_t1_rom': 'Derby della Capitale · ดาร์บีกรุงโรม',
  'ita_t1_nap::ita_t1_rom': 'Derby del Sole',
  'fra_t1_om::fra_t1_psg': 'Le Classique · เลอ กลาซิก',
  'ned_t1_aja::ned_t1_fey': 'De Klassieker',
  'tha_t1_bur::tha_t1_mtu': 'ศึกซูเปอร์บิ๊กแมตช์ · เมืองทอง vs บุรีรัมย์',
  'tha_t1_mtu::tha_t1_prt': 'ดาร์บีเมืองหลวง · เมืองทอง vs ท่าเรือ',
  'tha_t1_bku::tha_t1_bur': 'ศึกชิงบัลลังก์ไทยลีก · บุรีรัมย์ vs แบงค็อก',
  'tha_t1_bgp::tha_t1_bur': 'ศึกใหญ่ไทยลีก · บุรีรัมย์ vs บีจี ปทุม',
  'tha_t1_cru::tha_t1_lpw': 'Lanna Derby · ดาร์บีล้านนา',
  'arg_t1_boc::arg_t1_riv': 'Superclásico · ซูเปอร์กลาซิโก้',
  'usa_t1_laf::usa_t1_lag': 'El Tráfico · LA Derby',
};

function getDerbyPairKey(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

export function detectMatchSpotlight(
  save: CareerSave,
  clubOverride?: Club,
  opponentOverride?: Club
): MatchSpotlight | null {
  const club = clubOverride ?? getClubById(save.contract.clubId);
  const league = getLeagueById(save.contract.leagueId);
  if (save.isFreeAgent || club.id === 'free_agent' || league.id === 'free_agent') {
    return null;
  }
  const opponent =
    opponentOverride ??
    getScheduledMatchForClub(league.id, club.id, save.season, save.week).opponent;
  if (!opponent || opponent.id === 'free_agent') {
    return null;
  }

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
    const iconicName = DERBY_TITLE_MAP[getDerbyPairKey(club.id, opponent.id)];
    return {
      kind: 'derby',
      badgeLabel: 'DERBY MATCH',
      rivalryName: iconicName ?? `${club.name} vs ${opponent.name}`,
      title: iconicName ?? 'ศึกดาร์บีแมตช์แห่งศักดิ์ศรี',
      subtitle: `${club.name} vs ${opponent.name} · คู่ปรับตลอดกาล`,
      expectationText: 'เป้าหมาย: ชนะ/เสมอ 7.2+ · เรตติ้ง 8.0+ รับชื่อเสียง & ขวัญ x2',
      moraleBonus: 3,
      reputationBonus: 2,
      moneyBonus: moneyUnit * 2,
      accentTone: 'rose',
    };
  }

  if (save.week >= save.totalWeeksInSeason) {
    return {
      kind: 'season_finale',
      badgeLabel: 'BIG MATCH',
      rivalryName: `นัดปิดฤดูกาล ${save.week}/${save.totalWeeksInSeason}`,
      title: 'นัดปิดฤดูกาลชี้ชะตา',
      subtitle: `สัปดาห์สุดท้าย ${save.week}/${save.totalWeeksInSeason} · เดิมพันอันดับปลายซีซัน`,
      expectationText: 'เป้าหมาย: ชนะ/เสมอ 7.2+ · เรตติ้ง 8.0+ รับชื่อเสียง & ขวัญ x2',
      moraleBonus: 3,
      reputationBonus: 1,
      moneyBonus: Math.round((moneyUnit * 1.8) / 100) * 100,
      accentTone: 'gold',
    };
  }

  if (
    save.week >= Math.round(save.totalWeeksInSeason * 0.65) &&
    oppRank > 0 &&
    (oppRank <= 2 || (clubRank > 0 && clubRank <= 2 && oppRank <= 3))
  ) {
    return {
      kind: 'title_decider',
      badgeLabel: 'BIG MATCH',
      rivalryName:
        oppRank === 1
          ? `ปะทะจ่าฝูง (#1) โค้งสุดท้าย`
          : `ปะทะรองจ่าฝูง (#${oppRank}) โค้งสุดท้าย`,
      title:
        oppRank <= 2 && clubRank > 2
          ? `เกมหยุดโลกปะทะทีมอันดับ ${oppRank} ของตาราง`
          : 'เกมชี้ชะตาแชมป์โค้งสุดท้าย (6 แต้มสำคัญ)',
      subtitle: `อันดับ ${clubRank || '-'} ปะทะ อันดับ ${oppRank} ช่วงโค้งสุดท้ายลุ้นแชมป์`,
      expectationText: 'ปะทะทีมลุ้นแชมป์! ชนะ/เรต 7.2+ · เรตติ้ง 8.0+ รับชื่อเสียง & ขวัญ x2',
      moraleBonus: 3,
      reputationBonus: 2,
      moneyBonus: moneyUnit * 2,
      accentTone: 'gold',
    };
  }

  if (clubRank > 0 && oppRank > 0 && clubRank <= 4 && oppRank <= 4) {
    return {
      kind: 'top_clash',
      badgeLabel: 'BIG MATCH',
      rivalryName: `Top-4 Clash · #${clubRank} vs #${oppRank}`,
      title: 'บิ๊กแมตช์หัวตาราง (Top-4 Clash)',
      subtitle: `ทีมอันดับ ${clubRank} พบ อันดับ ${oppRank} · สื่อจับตาทั้งลีก`,
      expectationText: 'เป้าหมาย: ชนะ/เสมอ 7.2+ · เรตติ้ง 8.0+ รับชื่อเสียง & ขวัญ x2',
      moraleBonus: 2,
      reputationBonus: 1,
      moneyBonus: Math.round((moneyUnit * 1.5) / 100) * 100,
      accentTone: 'amber',
    };
  }

  if (
    save.week >= Math.round(save.totalWeeksInSeason * 0.6) &&
    totalTeams >= 8 &&
    clubRank >= totalTeams - 3 &&
    oppRank >= totalTeams - 3
  ) {
    return {
      kind: 'relegation_clash',
      badgeLabel: 'BIG MATCH',
      rivalryName: `Six-Pointer · อันดับ #${clubRank} vs #${oppRank}`,
      title: 'ศึกหนีตกชั้นเดิมพันสูง',
      subtitle: `อันดับ ${clubRank} พบ อันดับ ${oppRank} · ชี้ชะตาอยู่รอดในลีก`,
      expectationText: 'เป้าหมาย: คว้าชัยหรือเก็บแต้ม · เรตติ้ง 8.0+ รับชื่อเสียง & ขวัญ x2',
      moraleBonus: 2,
      reputationBonus: 1,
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
      managerDelta: 2,
      reputationDelta: 1,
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
      moraleDelta: 2,
      managerDelta: 1,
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

  const moraleShift = chosen.moraleDelta + (aggravated ? -5 : chosen.id === 'play_through' ? 2 : 0);
  const fatigueShift = chosen.fatigueDelta + (aggravated ? 5 : 0);

  const { player, contract } = save;
  const nextMorale = clamp(player.morale + moraleShift, 10, 100);
  const nextFatigue = clamp(player.fatigue + fatigueShift, 0, 100);
  const repRes = applyReputationChange(save, chosen.reputationDelta);
  const nextReputation = repRes.repAfter;
  const nextManagerRel = clamp((contract.managerRelation ?? 25) + chosen.managerDelta, 0, 100);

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
    managerDelta: nextManagerRel - (contract.managerRelation ?? 25),
    reputationDelta: repRes.appliedDelta,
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
      ? { bondGain: 2, teammateGain: 1, moraleGain: 1, fatigueShift: 4, label: 'ซ้อมเข้าขาร่วมกัน' }
      : action === 'hangout'
      ? { bondGain: 3, teammateGain: 2, moraleGain: 2, fatigueShift: -2, label: 'นัดทานมื้อค่ำผ่อนคลาย' }
      : { bondGain: 3, teammateGain: 2, moraleGain: 1, fatigueShift: 0, label: 'เปิดอกเคลียร์ใจ' };

  const currentBond = target.bond ?? 40;
  const nextBond = clamp(currentBond + config.bondGain, 5, 100);
  const bondDelta = nextBond - currentBond;

  const nextSquad = squad.map((t) => (t.id === teammateId ? { ...t, bond: nextBond } : t));
  const nextMorale = clamp(save.player.morale + config.moraleGain, 10, 100);
  const nextFatigue = clamp(save.player.fatigue + config.fatigueShift, 0, 100);
  const teamRes = applyTeammateRelationChange(save.player, config.teammateGain);
  const nextTeammateRel = teamRes.nextValue;

  const logEntry: CareerLogEntry = {
    id: `bond_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'TRAINING',
    text: `${config.label}กับ ${target.name} (${target.position}): ความสนิท +${bondDelta} (ปัจจุบัน ${nextBond}/100)${
      teamRes.cappedBySeasonLimit ? ' [ความสัมพันธ์ทีมถึงเพดาน +30/ฤดูกาลแล้ว]' : ''
    }`,
  };

  const nextSave = evaluateCaptaincyAppointment(
    evaluatePlayerTraits(
      evaluateObjectiveProgress(
        {
          ...save,
          player: {
            ...save.player,
            morale: nextMorale,
            fatigue: nextFatigue,
            teammateRelation: nextTeammateRel,
            seasonTeammateRelationGain: teamRes.nextSeasonGain,
          },
          clubSquad: nextSquad,
          weeklyBondUsed: true,
          careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
        },
        { kind: 'OFF_PITCH' }
      )
    )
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

const NATIONAL_TEAM_COLORS: Record<string, { primary: string; secondary: string }> = {
  THA: { primary: '#0F2B6B', secondary: '#DC2626' },
  JPN: { primary: '#002C77', secondary: '#FFFFFF' },
  KOR: { primary: '#C60C30', secondary: '#003478' },
  SAU: { primary: '#006C35', secondary: '#FFFFFF' },
  IRN: { primary: '#FFFFFF', secondary: '#DA0000' },
  VNM: { primary: '#DA251D', secondary: '#FFFF00' },
  IDN: { primary: '#CE1126', secondary: '#FFFFFF' },
  ENG: { primary: '#F8FAFC', secondary: '#1D4ED8' },
  ESP: { primary: '#AA151B', secondary: '#F1BF00' },
  GER: { primary: '#F8FAFC', secondary: '#111827' },
  FRA: { primary: '#002654', secondary: '#FFFFFF' },
  ITA: { primary: '#0066B2', secondary: '#FFFFFF' },
  POR: { primary: '#B91C1C', secondary: '#15803D' },
  NED: { primary: '#F97316', secondary: '#111827' },
  BEL: { primary: '#DC2626', secondary: '#FACC15' },
  CRO: { primary: '#FFFFFF', secondary: '#DC2626' },
  BRA: { primary: '#FACC15', secondary: '#15803D' },
  ARG: { primary: '#75AADB', secondary: '#FFFFFF' },
  COL: { primary: '#FACC15', secondary: '#1D4ED8' },
  URU: { primary: '#38BDF8', secondary: '#111827' },
  CHI: { primary: '#DC2626', secondary: '#1D4ED8' },
  USA: { primary: '#F8FAFC', secondary: '#1E3A8A' },
  MEX: { primary: '#006847', secondary: '#CE1126' },
  CAN: { primary: '#DC2626', secondary: '#FFFFFF' },
  MAR: { primary: '#C1272D', secondary: '#006233' },
  SEN: { primary: '#FFFFFF', secondary: '#00853F' },
  NGA: { primary: '#008751', secondary: '#FFFFFF' },
  EGY: { primary: '#CE1126', secondary: '#111827' },
  CIV: { primary: '#F97316', secondary: '#15803D' },
  RSA: { primary: '#FACC15', secondary: '#007A4D' },
  AUS: { primary: '#FACC15', secondary: '#006847' },
  NZL: { primary: '#111827', secondary: '#FFFFFF' },
  IRQ: { primary: '#15803D', secondary: '#111827' },
  UZB: { primary: '#0284C7', secondary: '#FFFFFF' },
  QAT: { primary: '#7F1D1D', secondary: '#FFFFFF' },
  KSA: { primary: '#006C35', secondary: '#FFFFFF' },
  MAS: { primary: '#FACC15', secondary: '#0F172A' },
  SGP: { primary: '#EF4444', secondary: '#FFFFFF' },
  PHI: { primary: '#1D4ED8', secondary: '#FACC15' },
  ECU: { primary: '#FACC15', secondary: '#1E3A8A' },
  CRC: { primary: '#DC2626', secondary: '#1D4ED8' },
  PAN: { primary: '#DC2626', secondary: '#1E3A8A' },
  JAM: { primary: '#FACC15', secondary: '#15803D' },
  FIJ: { primary: '#38BDF8', secondary: '#111827' },
  PNG: { primary: '#DC2626', secondary: '#FACC15' },
};

const INTL_OPPONENTS_POOL: Record<
  string,
  { code: string; nameTh: string; rating: number }[]
> = {
  asean: [
    { code: 'VNM', nameTh: 'ทีมชาติเวียดนาม', rating: 66 },
    { code: 'IDN', nameTh: 'ทีมชาติอินโดนีเซีย', rating: 65 },
    { code: 'MAS', nameTh: 'ทีมชาติมาเลเซีย', rating: 63 },
    { code: 'SGP', nameTh: 'ทีมชาติสิงคโปร์', rating: 60 },
    { code: 'PHI', nameTh: 'ทีมชาติฟิลิปปินส์', rating: 61 },
  ],
  asia: [
    { code: 'JPN', nameTh: 'ทีมชาติญี่ปุ่น', rating: 81 },
    { code: 'KOR', nameTh: 'ทีมชาติเกาหลีใต้', rating: 79 },
    { code: 'IRN', nameTh: 'ทีมชาติอิหร่าน', rating: 77 },
    { code: 'AUS', nameTh: 'ทีมชาติออสเตรเลีย', rating: 76 },
    { code: 'SAU', nameTh: 'ทีมชาติซาอุดีอาระเบีย', rating: 74 },
    { code: 'UZB', nameTh: 'ทีมชาติอุซเบกิสถาน', rating: 72 },
    { code: 'IRQ', nameTh: 'ทีมชาติอิรัก', rating: 72 },
    { code: 'VNM', nameTh: 'ทีมชาติเวียดนาม', rating: 68 },
  ],
  europe: [
    { code: 'FRA', nameTh: 'ทีมชาติฝรั่งเศส', rating: 86 },
    { code: 'ESP', nameTh: 'ทีมชาติสเปน', rating: 85 },
    { code: 'ENG', nameTh: 'ทีมชาติอังกฤษ', rating: 85 },
    { code: 'GER', nameTh: 'ทีมชาติเยอรมนี', rating: 84 },
    { code: 'POR', nameTh: 'ทีมชาติโปรตุเกส', rating: 83 },
    { code: 'NED', nameTh: 'ทีมชาติเนเธอร์แลนด์', rating: 82 },
    { code: 'ITA', nameTh: 'ทีมชาติอิตาลี', rating: 81 },
    { code: 'CRO', nameTh: 'ทีมชาติโครเอเชีย', rating: 79 },
  ],
  south_america: [
    { code: 'ARG', nameTh: 'ทีมชาติอาร์เจนตินา', rating: 86 },
    { code: 'BRA', nameTh: 'ทีมชาติบราซิล', rating: 85 },
    { code: 'COL', nameTh: 'ทีมชาติโคลอมเบีย', rating: 80 },
    { code: 'URU', nameTh: 'ทีมชาติอุรุกวัย', rating: 80 },
    { code: 'CHI', nameTh: 'ทีมชาติชิลี', rating: 74 },
    { code: 'ECU', nameTh: 'ทีมชาติเอกวาดอร์', rating: 75 },
  ],
  north_america: [
    { code: 'USA', nameTh: 'ทีมชาติสหรัฐอเมริกา', rating: 78 },
    { code: 'MEX', nameTh: 'ทีมชาติเม็กซิโก', rating: 77 },
    { code: 'CAN', nameTh: 'ทีมชาติแคนาดา', rating: 75 },
    { code: 'CRC', nameTh: 'ทีมชาติคอสตาริกา', rating: 70 },
    { code: 'PAN', nameTh: 'ทีมชาติปานามา', rating: 70 },
  ],
  africa: [
    { code: 'MAR', nameTh: 'ทีมชาติโมร็อกโก', rating: 81 },
    { code: 'SEN', nameTh: 'ทีมชาติเซเนกัล', rating: 79 },
    { code: 'CIV', nameTh: 'ทีมชาติไอวอรีโคสต์', rating: 78 },
    { code: 'EGY', nameTh: 'ทีมชาติอียิปต์', rating: 77 },
    { code: 'NGA', nameTh: 'ทีมชาติไนจีเรีย', rating: 77 },
    { code: 'RSA', nameTh: 'ทีมชาติแอฟริกาใต้', rating: 71 },
  ],
  oceania: [
    { code: 'AUS', nameTh: 'ทีมชาติออสเตรเลีย', rating: 76 },
    { code: 'NZL', nameTh: 'ทีมชาตินิวซีแลนด์', rating: 69 },
    { code: 'FIJ', nameTh: 'ทีมชาติฟิจิ', rating: 58 },
    { code: 'PNG', nameTh: 'ทีมชาติปาปัวนิวกินี', rating: 57 },
  ],
};

export function getNationalTeamColors(code: string): { primary: string; secondary: string } {
  return NATIONAL_TEAM_COLORS[code] ?? { primary: '#0F766E', secondary: '#FACC15' };
}

export function getInternationalBreakWeeks(totalWeeks: number): number[] {
  const safeTotal = Math.max(24, totalWeeks || 30);
  return [
    Math.max(4, Math.round(safeTotal * 0.25)),
    Math.max(10, Math.round(safeTotal * 0.5)),
    Math.max(16, Math.round(safeTotal * 0.75)),
  ];
}

function getAllIntlOpponentsFlat(): { code: string; nameTh: string; rating: number }[] {
  const map = new Map<string, { code: string; nameTh: string; rating: number }>();
  for (const list of Object.values(INTL_OPPONENTS_POOL)) {
    for (const item of list) {
      if (!map.has(item.code)) {
        map.set(item.code, item);
      }
    }
  }
  return Array.from(map.values());
}

function sortNationalGroupRows(rows: NationalTeamGroupRow[]): NationalTeamGroupRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return b.rating - a.rating;
  });
}

function simulateNationalNeutralScore(
  ratingA: number,
  ratingB: number,
  mustHaveWinner = false
): { scoreA: number; scoreB: number; winnerIsA: boolean; decidedByPenalties: boolean } {
  const diff = (ratingA - ratingB) / 14;
  const lambdaA = clamp(1.25 + diff * 0.65, 0.35, 3.2);
  const lambdaB = clamp(1.25 - diff * 0.65, 0.35, 3.2);
  const sampleGoals = (lam: number) => {
    let g = 0;
    for (let i = 0; i < 4; i++) {
      if (Math.random() < lam / 4) g++;
    }
    return g;
  };
  const scoreA = sampleGoals(lambdaA);
  const scoreB = sampleGoals(lambdaB);
  if (scoreA !== scoreB) {
    return { scoreA, scoreB, winnerIsA: scoreA > scoreB, decidedByPenalties: false };
  }
  const winProbA = clamp(0.5 + (ratingA - ratingB) * 0.015, 0.28, 0.72);
  const winnerIsA = Math.random() < winProbA;
  return {
    scoreA,
    scoreB,
    winnerIsA,
    decidedByPenalties: mustHaveWinner,
  };
}

function applyMatchToGroupMap(
  map: Map<string, NationalTeamGroupRow>,
  homeCode: string,
  awayCode: string,
  homeGoals: number,
  awayGoals: number
) {
  const h = map.get(homeCode);
  const a = map.get(awayCode);
  if (!h || !a) return;
  h.played += 1;
  a.played += 1;
  h.gf += homeGoals;
  h.ga += awayGoals;
  a.gf += awayGoals;
  a.ga += homeGoals;
  if (homeGoals > awayGoals) {
    h.won += 1;
    h.points += 3;
    a.lost += 1;
  } else if (homeGoals < awayGoals) {
    a.won += 1;
    a.points += 3;
    h.lost += 1;
  } else {
    h.drawn += 1;
    a.drawn += 1;
    h.points += 1;
    a.points += 1;
  }
}

export function getNationalTeamEligibilitySummary(player: PlayerProfile): {
  u23Eligible: boolean;
  seniorEligible: boolean;
  u23OvrReq: number;
  seniorOvrReq: number;
  currentAvgRating: number;
  minRatingReq: number;
  tierLabel: string;
} {
  const seasonAvg =
    player.seasonRatings.length > 0
      ? player.seasonRatings.reduce((a, b) => a + b, 0) / player.seasonRatings.length
      : 0;
  const careerAvg =
    (player.careerRatedApps ?? 0) > 0
      ? (player.careerRatingSum ?? 0) / (player.careerRatedApps ?? 1)
      : 0;
  const currentAvgRating = Number(Math.max(seasonAvg, careerAvg).toFixed(2));

  const seniorFormOk = currentAvgRating >= 6.95 || player.ovr >= 78;
  const u23FormOk = currentAvgRating >= 6.8 || player.seasonApps >= 3 || player.ovr >= 72;

  const seniorEligible = player.ovr >= 74 && seniorFormOk;
  const u23Eligible = player.age <= 23 && player.ovr >= 70 && u23FormOk;

  const tierLabel = seniorEligible
    ? 'ผ่านเกณฑ์ทีมชาติชุดใหญ่'
    : u23Eligible
    ? 'ผ่านเกณฑ์ทีมชาติชุด U23'
    : player.age <= 23
    ? `ต้องการ OVR 70+ (U23) หรือ 74+ (ชุดใหญ่) & ฟอร์ม ≥ 6.8`
    : `ต้องการ OVR 74+ & เรตติ้งเฉลี่ย ≥ 6.95 เพื่อติดชุดใหญ่`;

  return {
    u23Eligible,
    seniorEligible,
    u23OvrReq: 70,
    seniorOvrReq: 74,
    currentAvgRating,
    minRatingReq: player.age <= 23 && player.ovr < 74 ? 6.8 : 6.95,
    tierLabel,
  };
}

function getOpponentPoolForTournament(
  countryContinent: string,
  tournamentId: NationalTeamTournamentId,
  excludeCodes: string[]
): { code: string; nameTh: string; rating: number }[] {
  const poolKey =
    tournamentId === 'sea_games'
      ? 'asean'
      : tournamentId === 'world_cup'
      ? 'world'
      : countryContinent === 'Asia'
      ? 'asia'
      : countryContinent === 'Europe'
      ? 'europe'
      : countryContinent === 'South America'
      ? 'south_america'
      : countryContinent === 'North & Central America'
      ? 'north_america'
      : countryContinent === 'Africa'
      ? 'africa'
      : 'oceania';

  const base =
    poolKey === 'world'
      ? getAllIntlOpponentsFlat().filter((o) => o.rating >= 72)
      : INTL_OPPONENTS_POOL[poolKey] || INTL_OPPONENTS_POOL.asia;

  const excluded = new Set(excludeCodes.map((c) => c.toUpperCase()));
  const seen = new Set<string>();
  const uniquePool: { code: string; nameTh: string; rating: number }[] = [];

  for (const o of base) {
    const code = o.code.toUpperCase();
    if (excluded.has(code) || seen.has(code)) continue;
    seen.add(code);
    uniquePool.push({ ...o, code });
  }
  if (uniquePool.length >= 6) return uniquePool;

  for (const o of getAllIntlOpponentsFlat()) {
    const code = o.code.toUpperCase();
    if (excluded.has(code) || seen.has(code)) continue;
    seen.add(code);
    uniquePool.push({ ...o, code });
  }
  if (uniquePool.length >= 6) return uniquePool;

  for (const c of COUNTRIES) {
    const code = c.code.toUpperCase();
    if (excluded.has(code) || seen.has(code)) continue;
    seen.add(code);
    uniquePool.push({ code, nameTh: `ทีมชาติ${c.nameTh}`, rating: clamp(c.footballRank, 55, 89) });
  }
  return uniquePool;
}

function pickDistinctIntlOpponents(
  countryContinent: string,
  tournamentId: NationalTeamTournamentId,
  count: number,
  excludeCodes: string[]
): { code: string; nameTh: string; rating: number }[] {
  const excluded = new Set(excludeCodes.map((c) => c.toUpperCase()));
  const candidates = getOpponentPoolForTournament(countryContinent, tournamentId, Array.from(excluded));
  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  const picked: { code: string; nameTh: string; rating: number }[] = [];
  const used = new Set<string>(excluded);

  for (const cand of shuffled) {
    const code = cand.code.toUpperCase();
    if (used.has(code)) continue;
    used.add(code);
    picked.push({ ...cand, code });
    if (picked.length >= count) break;
  }

  if (picked.length < count) {
    for (const c of COUNTRIES) {
      const code = c.code.toUpperCase();
      if (used.has(code)) continue;
      used.add(code);
      picked.push({
        code,
        nameTh: `ทีมชาติ${c.nameTh}`,
        rating: clamp(c.footballRank, 55, 89),
      });
      if (picked.length >= count) break;
    }
  }

  return picked;
}

function sanitizeNationalTeamCallup(
  callup: NationalTeamCallup | null | undefined
): NationalTeamCallup | null {
  if (!callup) return null;
  const ownCode = (callup.countryCode || 'THA').toUpperCase();
  const country = getCountryByCode(ownCode);
  const tierShift = callup.tier === 'U23' ? -6 : 0;

  let nextStandings = callup.groupStandings
    ? callup.groupStandings.map((r) => ({ ...r, countryCode: r.countryCode.toUpperCase() }))
    : undefined;

  if (nextStandings && nextStandings.length > 0) {
    const seenCodes = new Set<string>();
    const deduped: NationalTeamGroupRow[] = [];
    for (const row of nextStandings) {
      const isPlayer = Boolean(row.isPlayerTeam) || row.countryCode === ownCode;
      if (row.countryCode === ownCode && !isPlayer) continue;
      if (seenCodes.has(row.countryCode)) continue;
      seenCodes.add(row.countryCode);
      const rowCountry = getCountryByCode(row.countryCode);
      deduped.push({
        ...row,
        teamNameTh:
          row.teamNameTh ||
          (callup.tier === 'U23' ? `ทีมชาติ${rowCountry.nameTh} U23` : `ทีมชาติ${rowCountry.nameTh}`),
        isPlayerTeam: isPlayer,
      });
    }
    if (deduped.length < 4) {
      const extras = pickDistinctIntlOpponents(
        country.continent,
        callup.tournamentId,
        4 - deduped.length,
        Array.from(seenCodes)
      );
      for (const opp of extras) {
        deduped.push({
          countryCode: opp.code,
          teamNameTh: callup.tier === 'U23' ? `${opp.nameTh} U23` : opp.nameTh,
          rating: clamp(opp.rating + tierShift, 55, 89),
          played: 0,
          won: 0,
          drawn: 0,
          lost: 0,
          gf: 0,
          ga: 0,
          points: 0,
          isPlayerTeam: false,
        });
      }
    }
    nextStandings = sortNationalGroupRows(deduped);
  }

  const usedFixtureOpps = new Set<string>([ownCode]);
  const nextFixtures = (callup.fixtures || []).map((fx) => {
    const oppCode = (fx.opponentCountryCode || '').toUpperCase();
    if (oppCode && oppCode !== ownCode && (!nextStandings || fx.matchIndex >= 3 || !usedFixtureOpps.has(oppCode))) {
      usedFixtureOpps.add(oppCode);
      return { ...fx, opponentCountryCode: oppCode };
    }
    const replacementFromGroup = nextStandings?.find(
      (r) => r.countryCode !== ownCode && !usedFixtureOpps.has(r.countryCode)
    );
    if (replacementFromGroup) {
      usedFixtureOpps.add(replacementFromGroup.countryCode);
      return {
        ...fx,
        opponentCountryCode: replacementFromGroup.countryCode,
        opponentNameTh: replacementFromGroup.teamNameTh,
        opponentRating: replacementFromGroup.rating,
      };
    }
    const [fallbackOpp] = pickDistinctIntlOpponents(
      country.continent,
      callup.tournamentId,
      1,
      Array.from(usedFixtureOpps)
    );
    usedFixtureOpps.add(fallbackOpp.code);
    return {
      ...fx,
      opponentCountryCode: fallbackOpp.code,
      opponentNameTh: callup.tier === 'U23' ? `${fallbackOpp.nameTh} U23` : fallbackOpp.nameTh,
      opponentRating: clamp(fallbackOpp.rating + tierShift, 55, 89),
    };
  });

  return {
    ...callup,
    countryCode: ownCode,
    groupStandings: nextStandings,
    fixtures: nextFixtures,
  };
}

export function evaluateNationalTeamCallup(
  save: CareerSave,
  triggerMode: 'break' | 'season_end',
  overrideSeasonAvg?: number
): CareerSave {
  if (save.activeIntlCallup || save.player.injuryWeeks > 0) {
    return save;
  }

  const { player } = save;
  const country = getCountryByCode(player.nationalityCode);
  const seasonAvg =
    overrideSeasonAvg && overrideSeasonAvg > 0
      ? overrideSeasonAvg
      : player.seasonRatings.length > 0
      ? player.seasonRatings.reduce((a, b) => a + b, 0) / player.seasonRatings.length
      : 0;
  const careerAvg =
    (player.careerRatedApps ?? 0) > 0
      ? (player.careerRatingSum ?? 0) / (player.careerRatedApps ?? 1)
      : 0;
  const bestAvg = Math.max(seasonAvg, careerAvg);

  const seniorQualifies =
    player.ovr >= 74 && (bestAvg >= 6.95 || player.ovr >= 78);
  const u23Qualifies =
    player.age <= 23 &&
    player.ovr >= 70 &&
    (bestAvg >= 6.8 || player.seasonApps >= 3 || player.ovr >= 72);

  if (!seniorQualifies && !u23Qualifies) {
    return save;
  }

  let tier: NationalTeamTier = seniorQualifies ? 'SENIOR' : 'U23';
  if (
    triggerMode === 'season_end' &&
    country.isASEAN &&
    player.age <= 23 &&
    player.ovr < 76 &&
    !(player.intlCareer?.tournamentsPlayed || []).includes('ซีเกมส์ (SEA Games Football)')
  ) {
    tier = 'U23';
  }

  let tournamentId: NationalTeamTournamentId = 'world_cup_qual';
  let tournamentNameTh = 'ฟุตบอลโลก รอบคัดเลือก (World Cup Qualifiers)';
  let tournamentSubtitle = 'รอบแบ่งกลุ่ม 4 ทีม · คัด 2 ทีมหัวตารางสู่รอบสุดท้ายฟุตบอลโลก';
  let hasKnockoutStage = false;

  if (tier === 'U23') {
    const seaGamesBreakWeek = Math.round((save.totalWeeksInSeason || 30) * 0.75);
    if (country.isASEAN && (triggerMode === 'season_end' || save.week >= seaGamesBreakWeek)) {
      tournamentId = 'sea_games';
      tournamentNameTh = 'ซีเกมส์ (SEA Games Football)';
      tournamentSubtitle = 'รอบแบ่งกลุ่ม 3 นัด -> รอบ 8 ทีม -> รอบรองฯ -> ชิงเหรียญทอง';
      hasKnockoutStage = true;
    } else if (country.continent === 'Asia') {
      tournamentId = 'u23_continental';
      tournamentNameTh = 'AFC U23 Asian Cup';
      tournamentSubtitle = 'ชิงแชมป์เอเชีย U23 (รอบแบ่งกลุ่ม 3 นัด + รอบน็อกเอาต์)';
      hasKnockoutStage = true;
    } else {
      tournamentId = 'u23_continental';
      tournamentNameTh = 'ศึก U23 ชิงแชมป์ทวีป';
      tournamentSubtitle = 'ทัวร์นาเมนต์เยาวชนระดับทวีป (รอบแบ่งกลุ่ม + รอบน็อกเอาต์)';
      hasKnockoutStage = true;
    }
  } else if (triggerMode === 'season_end') {
    const shouldPlayWorldCup =
      Boolean(player.intlCareer?.worldCupQualified) ||
      (save.season >= 2 && save.season % 2 === 0 && player.ovr >= 78);

    if (shouldPlayWorldCup) {
      tournamentId = 'world_cup';
      tournamentNameTh = 'ฟุตบอลโลก รอบสุดท้าย (FIFA World Cup)';
      tournamentSubtitle = 'มหกรรมลูกหนังโลก (รอบแบ่งกลุ่ม 4 ทีม + รอบน็อกเอาต์)';
      hasKnockoutStage = true;
    } else if (country.continent === 'Asia') {
      tournamentId = 'asian_cup';
      tournamentNameTh = 'เอเชียนคัพ (AFC Asian Cup)';
      tournamentSubtitle = 'ชิงแชมป์เอเชีย (รอบแบ่งกลุ่ม 3 นัด -> รอบ 8 ทีม -> ชิงชนะเลิศ)';
      hasKnockoutStage = true;
    } else {
      tournamentId = 'continental_cup';
      tournamentNameTh =
        country.continent === 'Europe'
          ? 'ยูโร (UEFA Euro Championship)'
          : country.continent === 'South America'
          ? 'โคปา อเมริกา (Copa América)'
          : country.continent === 'North & Central America'
          ? 'คอนคาเคฟ โกลด์ คัพ'
          : country.continent === 'Africa'
          ? 'แอฟริกา คัพ ออฟ เนชันส์ (AFCON)'
          : 'OFC Nations Cup';
      tournamentSubtitle = 'ชิงแชมป์ระดับทวีป (รอบแบ่งกลุ่ม 3 นัด + รอบน็อกเอาต์)';
      hasKnockoutStage = true;
    }
  } else {
    tournamentId = 'world_cup_qual';
    tournamentNameTh = 'คัดบอลโลก (World Cup Qualifiers)';
    tournamentSubtitle = 'รอบแบ่งกลุ่ม 4 ทีม (3 นัด) · ติด Top 2 เพื่อคว้าตั๋วสู่ฟุตบอลโลก';
    hasKnockoutStage = false;
  }

  const groupOpponents = pickDistinctIntlOpponents(country.continent, tournamentId, 3, [country.code]);

  const tierRatingShift = tier === 'U23' ? -6 : 0;
  const teamNameTh =
    tier === 'U23' ? `ทีมชาติ${country.nameTh} U23` : `ทีมชาติ${country.nameTh}`;
  const playerTeamRating = clamp(
    Math.round((country.footballRank + player.ovr) / 2) + tierRatingShift,
    56,
    89
  );

  const fixtures: NationalTeamMatchFixture[] = groupOpponents.map((opp, idx) => ({
    matchIndex: idx,
    roundLabel:
      tournamentId === 'world_cup_qual'
        ? `รอบคัดเลือก กลุ่ม · นัดที่ ${idx + 1}`
        : `รอบแบ่งกลุ่ม · นัดที่ ${idx + 1}`,
    opponentCountryCode: opp.code,
    opponentNameTh: tier === 'U23' ? `${opp.nameTh} U23` : opp.nameTh,
    opponentRating: clamp(opp.rating + tierRatingShift, 55, 89),
    isNeutralOrHome: idx % 2 === 0,
  }));

  const groupStandings: NationalTeamGroupRow[] = [
    {
      countryCode: country.code,
      teamNameTh,
      rating: playerTeamRating,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
      isPlayerTeam: true,
    },
    ...groupOpponents.map((opp) => ({
      countryCode: opp.code,
      teamNameTh: tier === 'U23' ? `${opp.nameTh} U23` : opp.nameTh,
      rating: clamp(opp.rating + tierRatingShift, 55, 89),
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
      isPlayerTeam: false,
    })),
  ];

  const groupLetters = ['กลุ่ม A', 'กลุ่ม B', 'กลุ่ม C', 'กลุ่ม D'];
  const groupName = groupLetters[(save.season + save.week) % groupLetters.length];
  const triggerLabel =
    triggerMode === 'season_end' ? 'ทัวร์นาเมนต์ปิดฤดูกาล' : 'ฟีฟ่าเดย์ พักเบรกทีมชาติ';

  const callup: NationalTeamCallup = {
    id: `intl_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    triggerLabel,
    countryCode: country.code,
    teamNameTh,
    tier,
    tournamentId,
    tournamentNameTh,
    tournamentSubtitle,
    status: 'pending',
    isKnockout: hasKnockoutStage,
    hasKnockoutStage,
    currentStage: 'group',
    groupName,
    groupStandings,
    knockoutBracket: hasKnockoutStage ? { qf: [], sf: [], final: null } : undefined,
    fixtures,
    currentFixtureIndex: 0,
  };

  return {
    ...save,
    activeIntlCallup: callup,
    lastIntlTournamentSnapshot: callup,
    careerLogs: [
      {
        id: `intl_call_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'NATIONAL' as const,
        text: `ติดโผรายชื่อทีมชาติ! ${teamNameTh} เรียกตัวลุยศึก ${tournamentNameTh} (${groupName})`,
      },
      ...save.careerLogs,
    ].slice(0, 60),
  };
}

export function acceptNationalTeamCallup(save: CareerSave): CareerSave {
  if (!save.activeIntlCallup) return save;
  const acceptedCamp: NationalTeamCallup = {
    ...save.activeIntlCallup,
    status: 'accepted',
  };
  const prevIntl = save.player.intlCareer ?? createEmptyIntlCareer();
  const nextTrust = clamp((prevIntl.coachTrust ?? 70) + 3, 10, 100);
  const nextSave: CareerSave = {
    ...save,
    player: {
      ...save.player,
      intlCareer: {
        ...prevIntl,
        coachTrust: nextTrust,
      },
    },
    activeIntlCallup: acceptedCamp,
    lastIntlTournamentSnapshot: acceptedCamp,
    lastIntlCampResult: null,
  };
  const hasNtEvent = (nextSave.weeklyEvents ?? []).some((e) =>
    (e.templateKey ?? extractOffPitchTemplateKeyFromId(e.id) ?? '').startsWith('nt_')
  );
  return hasNtEvent ? nextSave : refreshWeeklyOffPitchEvents(nextSave, { preserveResolved: true });
}

export function declineNationalTeamCallup(save: CareerSave): CareerSave {
  if (!save.activeIntlCallup) return save;
  const camp = save.activeIntlCallup;
  const prevIntl = save.player.intlCareer ?? createEmptyIntlCareer();
  const nextTrust = clamp((prevIntl.coachTrust ?? 70) - 8, 10, 100);
  const nextSave: CareerSave = {
    ...save,
    player: {
      ...save.player,
      reputation: applyReputationChange(save, -2).repAfter,
      intlCareer: {
        ...prevIntl,
        coachTrust: nextTrust,
      },
    },
    activeIntlCallup: null,
    careerLogs: [
      {
        id: `intl_dec_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'NATIONAL' as const,
        text: `ขอถอนตัวจาก ${camp.teamNameTh} (${camp.tournamentNameTh}) เพื่อพักฟื้นร่างกายให้สโมสร`,
      },
      ...save.careerLogs,
    ].slice(0, 60),
  };
  const hasPendingNtEvent = (nextSave.weeklyEvents ?? []).some(
    (e) =>
      !e.outcome &&
      (e.templateKey ?? extractOffPitchTemplateKeyFromId(e.id) ?? '').startsWith('nt_')
  );
  return hasPendingNtEvent
    ? refreshWeeklyOffPitchEvents(nextSave, { preserveResolved: true })
    : nextSave;
}

export function prepareNationalTeamLiveMatch(save: CareerSave): LiveMatchPlan | null {
  const camp = save.activeIntlCallup;
  if (!camp || camp.status !== 'accepted') return null;
  const rawFixture = camp.fixtures[camp.currentFixtureIndex];
  if (!rawFixture) return null;

  const { player } = save;
  const country = getCountryByCode(camp.countryCode);
  const safeOpponentCode =
    rawFixture.opponentCountryCode && rawFixture.opponentCountryCode !== camp.countryCode
      ? rawFixture.opponentCountryCode
      : pickDistinctIntlOpponents(country.continent, camp.tournamentId, 1, [camp.countryCode])[0]?.code ??
        'JPN';
  const safeOpponentCountry = getCountryByCode(safeOpponentCode);
  const fixture: NationalTeamMatchFixture =
    safeOpponentCode === rawFixture.opponentCountryCode
      ? rawFixture
      : {
          ...rawFixture,
          opponentCountryCode: safeOpponentCode,
          opponentNameTh:
            camp.tier === 'U23'
              ? `ทีมชาติ${safeOpponentCountry.nameTh} U23`
              : `ทีมชาติ${safeOpponentCountry.nameTh}`,
        };

  const myColors = getNationalTeamColors(camp.countryCode);
  const oppColors = getNationalTeamColors(fixture.opponentCountryCode);
  const effectiveProfile = getEffectivePlayerStats(player);

  const ntTeamRating = clamp(
    Math.round((country.footballRank + effectiveProfile.effectiveOvr) / 2),
    58,
    88
  );

  const ntClub: Club = {
    id: `nt_${camp.countryCode}`,
    name: camp.teamNameTh,
    shortCode: camp.countryCode,
    leagueId: save.contract.leagueId,
    prestige: ntTeamRating,
    attack: ntTeamRating + 1,
    defense: ntTeamRating,
    wageBudgetTier: 1,
    primaryColor: myColors.primary,
    secondaryColor: myColors.secondary,
    kitPattern: 'solid',
    foreignSlotsUsed: 0,
  };

  const oppClub: Club = {
    id: `nt_${fixture.opponentCountryCode}`,
    name: fixture.opponentNameTh,
    shortCode: fixture.opponentCountryCode,
    leagueId: save.contract.leagueId,
    prestige: fixture.opponentRating,
    attack: fixture.opponentRating + 1,
    defense: fixture.opponentRating,
    wageBudgetTier: 1,
    primaryColor: oppColors.primary,
    secondaryColor: oppColors.secondary,
    kitPattern: 'solid',
    foreignSlotsUsed: 0,
  };

  const virtualLeague: League = {
    ...getLeagueById(save.contract.leagueId),
    id: `intl_${camp.tournamentId}`,
    name: camp.tournamentNameTh,
    prestige: camp.tier === 'SENIOR' ? 88 : 74,
    difficulty: fixture.opponentRating,
  };

  const basePlan = createLiveMatchPlan({
    ...save,
    teamFormation: save.teamFormation ?? '4-3-3',
    teamTactic: save.teamTactic ?? 'possession',
  });

  const teamFormation: FormationType = save.teamFormation ?? '4-3-3';
  const teamTactic: TacticalStyle = save.teamTactic ?? 'possession';
  const oppTactics = getOpponentClubTactics(oppClub);
  const roleFit = resolvePlayerSlotInFormation(teamFormation, player.primaryPos, player.secondaryPos);

  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(player.primaryPos);
  const isMid = ['CM', 'CDM'].includes(player.primaryPos);
  const isGk = player.primaryPos === 'GK';
  const pool: MatchDecisionCategory[] = isGk
    ? ['GK_SAVE', 'GK_SAVE', 'DEFEND_DUEL', 'FINAL_PASS', 'FREE_KICK']
    : isAtk
    ? ['DRIBBLE_1V1', 'PENALTY', 'FINAL_PASS', 'FREE_KICK', 'FINAL_PASS']
    : isMid
    ? ['FINAL_PASS', 'DRIBBLE_1V1', 'DEFEND_DUEL', 'FREE_KICK', 'PENALTY']
    : ['DEFEND_DUEL', 'FINAL_PASS', 'FREE_KICK', 'DEFEND_DUEL', 'PENALTY'];
  const minutes = [15, 34, 53, 71, 84];
  const decisions = minutes.map((m, idx) =>
    buildDecisionPrompt(pool[idx % pool.length], m, idx, oppClub.name)
  );

  const { userRoster: ntUserRoster, oppRoster: ntOppRoster } = buildFormationTeamRosters({
    save,
    club: ntClub,
    opponent: oppClub,
    teamFormation,
    oppFormation: oppTactics.formation,
    startsOnBench: false,
    userCountryCodeOverride: camp.countryCode,
    oppCountryCodeOverride: fixture.opponentCountryCode,
  });

  const sim = simulateClubMatch(ntClub, oppClub);
  const ambientEvents: AmbientMatchEvent[] = [];
  if (sim.homeGoals > 0) {
    const { scorer, assist } = pickMatchActorPair(ntUserRoster, {
      excludeUser: true,
      allowAssist: true,
    });
    ambientEvents.push({
      minute: 23,
      side: 'user_team',
      teamGoalDelta: 1,
      opponentGoalDelta: 0,
      event: buildDetailedGoalEvent({
        minute: 23,
        team: ntClub,
        teamSide: 'user',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'GOAL',
        isPlayerHighlight: false,
      }),
    });
  }
  if (sim.awayGoals > 0) {
    const { scorer, assist } = pickMatchActorPair(ntOppRoster, {
      excludeUser: true,
      allowAssist: true,
    });
    ambientEvents.push({
      minute: 62,
      side: 'opponent',
      teamGoalDelta: 0,
      opponentGoalDelta: 1,
      event: buildDetailedGoalEvent({
        minute: 62,
        team: oppClub,
        teamSide: 'opp',
        scorer: {
          id: scorer.id,
          name: scorer.name,
          jerseyNumber: scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: assist
          ? {
              id: assist.id,
              name: assist.name,
              jerseyNumber: assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'CHANCE',
        isPlayerHighlight: false,
      }),
    });
  }

  return {
    ...basePlan,
    club: ntClub,
    opponent: oppClub,
    league: virtualLeague,
    isHome: fixture.isNeutralOrHome,
    startingChance: 92,
    teamFormation,
    teamTactic,
    opponentFormation: oppTactics.formation,
    opponentTactic: oppTactics.tactic,
    playerRoleLabel: roleFit.slot.roleTitleTh,
    decisions,
    ambientEvents,
    initialRating: 6.5,
    spotlight: {
      kind: 'title_decider',
      title: `${camp.tournamentNameTh} · ${fixture.roundLabel}`,
      subtitle: `ลงสนามในนาม ${camp.teamNameTh}`,
      expectationText:
        camp.currentStage && camp.currentStage !== 'group'
          ? 'เกมน็อกเอาต์ตัดสินเข้ารอบ — ห้ามพลาด!'
          : 'เก็บแต้มสำคัญในรอบแบ่งกลุ่มให้ทีมชาติ',
      moraleBonus: 6,
      reputationBonus: 5,
      moneyBonus: 0,
      accentTone: 'gold',
    },
    isInternational: true,
    isClubCaptain: false,
    intlTournamentName: camp.tournamentNameTh,
    intlRoundLabel: fixture.roundLabel,
    intlTier: camp.tier,
    userRoster: ntUserRoster,
    oppRoster: ntOppRoster,
  };
}

export function commitNationalTeamMatch(
  save: CareerSave,
  summary: InteractiveMatchSummary
): CareerSave {
  const camp = save.activeIntlCallup;
  if (!camp) return save;

  const { player } = save;
  const country = getCountryByCode(camp.countryCode);
  const { plan, teamScore, opponentScore, playerGoals, playerAssists, rating } = summary;
  const finalRating = Number(Math.max(5.0, Math.min(10.0, rating)).toFixed(1));
  const idx = camp.currentFixtureIndex;
  const currentFx = camp.fixtures[idx];
  if (!currentFx || currentFx.played) return save;

  const currentStage = camp.currentStage ?? (camp.isKnockout && !camp.groupStandings ? 'sf' : 'group');
  const isKnockoutMatch = currentStage !== 'group';

  let wonMatch = teamScore > opponentScore;
  let decidedByPenalties = false;
  if (isKnockoutMatch && teamScore === opponentScore) {
    decidedByPenalties = true;
    const penWinProb = clamp(0.5 + (finalRating - 6.8) * 0.12, 0.3, 0.8);
    wonMatch = Math.random() < penWinProb;
  }

  let updatedFixtures = camp.fixtures.map((fx, i) =>
    i === idx
      ? {
          ...fx,
          played: true,
          teamScore,
          opponentScore,
          playerGoals,
          playerAssists,
          rating: finalRating,
          decidedByPenalties,
        }
      : fx
  );

  // Decrement equipped gear matches on international match too
  const nextEquippedGear: EquippedGearBuff[] = [];
  for (const gear of player.equippedGear || []) {
    const rem = gear.remainingMatches - 1;
    if (rem > 0) nextEquippedGear.push({ ...gear, remainingMatches: rem });
  }

  const staffSummary = getPersonalStaffSummary(player);
  const prevIntl = player.intlCareer ?? createEmptyIntlCareer();
  const isSenior = camp.tier === 'SENIOR';

  let nextGroupStandings = camp.groupStandings
    ? camp.groupStandings.map((r) => ({ ...r }))
    : undefined;
  let nextKnockoutBracket: NationalTeamKnockoutBracket | undefined = camp.knockoutBracket
    ? {
        qf: camp.knockoutBracket.qf.map((m) => ({ ...m })),
        sf: camp.knockoutBracket.sf.map((m) => ({ ...m })),
        final: camp.knockoutBracket.final ? { ...camp.knockoutBracket.final } : null,
      }
    : undefined;
  let nextStage: 'group' | 'qf' | 'sf' | 'final' = currentStage;
  let nextFixtureIndex = idx + 1;
  let campFinished = false;
  let wonTournament = false;
  let trophyGain = 0;
  let repBonus = finalRating >= 7.5 ? 2 : 1;
  let worldCupQualifiedGain = Boolean(prevIntl.worldCupQualified);
  let eliminatedInStage = camp.eliminatedInStage;
  let finalSummaryText = '';
  let finishLabel = camp.tournamentNameTh;

  const lookupRating = (code: string): number => {
    const found =
      nextGroupStandings?.find((r) => r.countryCode === code)?.rating ??
      getAllIntlOpponentsFlat().find((o) => o.code === code)?.rating ??
      74;
    return camp.tier === 'U23' ? clamp(found - 6, 55, 86) : found;
  };

  if (currentStage === 'group' && nextGroupStandings) {
    const rowMap = new Map<string, NationalTeamGroupRow>(
      nextGroupStandings.map((r) => [r.countryCode, r])
    );
    if ((rowMap.get(camp.countryCode)?.played ?? 0) <= idx) {
      applyMatchToGroupMap(
        rowMap,
        camp.countryCode,
        currentFx.opponentCountryCode,
        teamScore,
        opponentScore
      );
    }

    // Simulate the parallel match in the 4-team group so all 4 teams stay synced
    const opponentsInOrder = updatedFixtures.slice(0, 3).map((f) => f.opponentCountryCode);
    const otherOppCodes = opponentsInOrder.filter((c) => c !== currentFx.opponentCountryCode);
    if (otherOppCodes.length === 2) {
      const [cA, cB] = otherOppCodes;
      if ((rowMap.get(cA)?.played ?? 0) <= idx && (rowMap.get(cB)?.played ?? 0) <= idx) {
        const rA = rowMap.get(cA)?.rating ?? 72;
        const rB = rowMap.get(cB)?.rating ?? 72;
        const simOther = simulateNationalNeutralScore(rA, rB, false);
        applyMatchToGroupMap(rowMap, cA, cB, simOther.scoreA, simOther.scoreB);
      }
    }

    nextGroupStandings = sortNationalGroupRows(Array.from(rowMap.values()));

    if (idx < 2) {
      campFinished = false;
      nextStage = 'group';
      nextFixtureIndex = idx + 1;
    } else {
      // Group stage finished! Determine placement (1..4)
      const rankIdx = nextGroupStandings.findIndex((r) => r.countryCode === camp.countryCode);
      const groupRank = rankIdx >= 0 ? rankIdx + 1 : 1;

      if (!camp.hasKnockoutStage) {
        campFinished = true;
        if (groupRank <= 2) {
          worldCupQualifiedGain = true;
          repBonus += 4;
          finishLabel = `ผ่านรอบคัดเลือก (อันดับ #${groupRank} ${camp.groupName ?? 'กลุ่ม'})`;
          finalSummaryText = `${camp.teamNameTh} คว้าอันดับ #${groupRank} ${camp.groupName ?? ''} ผ่านเข้าสู่ศึกฟุตบอลโลก รอบสุดท้ายสำเร็จ!`;
        } else {
          finishLabel = `อันดับ #${groupRank} รอบคัดเลือก`;
          finalSummaryText = `จบภารกิจ ${camp.tournamentNameTh}: ${camp.teamNameTh} จบอันดับ #${groupRank} ใน${camp.groupName ?? 'กลุ่ม'} พลาดตั๋วรอบสุดท้ายอย่างน่าเสียดาย`;
        }
      } else if (groupRank > 2) {
        campFinished = true;
        eliminatedInStage = 'รอบแบ่งกลุ่ม';
        finishLabel = `ตกรอบแบ่งกลุ่ม (อันดับ #${groupRank})`;
        finalSummaryText = `${camp.teamNameTh} จบอันดับ #${groupRank} ${camp.groupName ?? 'รอบแบ่งกลุ่ม'} (${nextGroupStandings[rankIdx]?.points ?? 0} คะแนน) หยุดเส้นทางไว้ที่รอบแบ่งกลุ่ม`;
      } else {
        // Qualified Top 2 -> Build 8-team Quarter-Finals!
        const otherQualifier =
          nextGroupStandings.find((r, rIdx) => rIdx < 2 && r.countryCode !== camp.countryCode) ??
          nextGroupStandings.find((r) => r.countryCode !== camp.countryCode) ??
          nextGroupStandings[1];
        const excludeCodes = Array.from(
          new Set([camp.countryCode, ...nextGroupStandings.map((r) => r.countryCode)])
        );
        const pickedOpps = pickDistinctIntlOpponents(
          country.continent,
          camp.tournamentId,
          6,
          excludeCodes
        );
        const qOpps = pickedOpps.map((picked) => ({
          code: picked.code,
          nameTh: camp.tier === 'U23' ? `${picked.nameTh} U23` : picked.nameTh,
          rating: clamp(picked.rating + (camp.tier === 'U23' ? -6 : 0), 55, 89),
        }));

        const qfOpp = qOpps[0];
        const qfMatches: NationalTeamBracketMatch[] = [
          {
            id: 'qf_1',
            round: 'qf',
            label: 'รอบ 8 ทีม คู่ที่ 1',
            homeCode: camp.countryCode,
            homeNameTh: camp.teamNameTh,
            awayCode: qfOpp.code,
            awayNameTh: qfOpp.nameTh,
            isPlayerMatch: true,
            played: false,
          },
          {
            id: 'qf_2',
            round: 'qf',
            label: 'รอบ 8 ทีม คู่ที่ 2',
            homeCode: qOpps[1].code,
            homeNameTh: qOpps[1].nameTh,
            awayCode: qOpps[2].code,
            awayNameTh: qOpps[2].nameTh,
            played: false,
          },
          {
            id: 'qf_3',
            round: 'qf',
            label: 'รอบ 8 ทีม คู่ที่ 3',
            homeCode: otherQualifier.countryCode,
            homeNameTh: otherQualifier.teamNameTh,
            awayCode: qOpps[3].code,
            awayNameTh: qOpps[3].nameTh,
            played: false,
          },
          {
            id: 'qf_4',
            round: 'qf',
            label: 'รอบ 8 ทีม คู่ที่ 4',
            homeCode: qOpps[4].code,
            homeNameTh: qOpps[4].nameTh,
            awayCode: qOpps[5].code,
            awayNameTh: qOpps[5].nameTh,
            played: false,
          },
        ];

        nextKnockoutBracket = { qf: qfMatches, sf: [], final: null };
        updatedFixtures = [
          ...updatedFixtures,
          {
            matchIndex: 3,
            roundLabel: 'รอบ 8 ทีมสุดท้าย (Quarter-Final)',
            opponentCountryCode: qfOpp.code,
            opponentNameTh: qfOpp.nameTh,
            opponentRating: qfOpp.rating,
            isNeutralOrHome: true,
          },
        ];
        nextStage = 'qf';
        nextFixtureIndex = 3;
        campFinished = false;
      }
    }
  } else if (currentStage === 'qf' && nextKnockoutBracket) {
    const resolvedQf = nextKnockoutBracket.qf.map((m) => {
      if (m.isPlayerMatch) {
        return {
          ...m,
          homeScore: teamScore,
          awayScore: opponentScore,
          winnerCode: wonMatch ? m.homeCode : m.awayCode,
          played: true,
          decidedByPenalties,
        };
      }
      const sim = simulateNationalNeutralScore(lookupRating(m.homeCode), lookupRating(m.awayCode), true);
      return {
        ...m,
        homeScore: sim.scoreA,
        awayScore: sim.scoreB,
        winnerCode: sim.winnerIsA ? m.homeCode : m.awayCode,
        played: true,
        decidedByPenalties: sim.decidedByPenalties,
      };
    });

    const getWinnerInfo = (m: NationalTeamBracketMatch) =>
      m.winnerCode === m.homeCode
        ? { code: m.homeCode, nameTh: m.homeNameTh }
        : { code: m.awayCode, nameTh: m.awayNameTh };

    const w1 = getWinnerInfo(resolvedQf[0]);
    const w2 = getWinnerInfo(resolvedQf[1]);
    const w3 = getWinnerInfo(resolvedQf[2]);
    const w4 = getWinnerInfo(resolvedQf[3]);

    const sfMatches: NationalTeamBracketMatch[] = [
      {
        id: 'sf_1',
        round: 'sf',
        label: 'รอบรองชนะเลิศ คู่ที่ 1',
        homeCode: w1.code,
        homeNameTh: w1.nameTh,
        awayCode: w2.code,
        awayNameTh: w2.nameTh,
        isPlayerMatch: wonMatch,
        played: false,
      },
      {
        id: 'sf_2',
        round: 'sf',
        label: 'รอบรองชนะเลิศ คู่ที่ 2',
        homeCode: w3.code,
        homeNameTh: w3.nameTh,
        awayCode: w4.code,
        awayNameTh: w4.nameTh,
        played: false,
      },
    ];

    nextKnockoutBracket = {
      ...nextKnockoutBracket,
      qf: resolvedQf,
      sf: sfMatches,
    };

    if (!wonMatch) {
      campFinished = true;
      eliminatedInStage = 'รอบ 8 ทีมสุดท้าย';
      finishLabel = 'รอบ 8 ทีมสุดท้าย (Quarter-Finalist)';
      finalSummaryText = `${camp.teamNameTh} หยุดเส้นทาง ${camp.tournamentNameTh} ที่รอบ 8 ทีมสุดท้าย หลังพ่าย ${currentFx.opponentNameTh} ${teamScore}-${opponentScore}${decidedByPenalties ? ' (ดวลจุดโทษ)' : ''}`;
    } else {
      updatedFixtures = [
        ...updatedFixtures,
        {
          matchIndex: 4,
          roundLabel: 'รอบรองชนะเลิศ (Semi-Final)',
          opponentCountryCode: w2.code,
          opponentNameTh: w2.nameTh,
          opponentRating: lookupRating(w2.code),
          isNeutralOrHome: true,
        },
      ];
      nextStage = 'sf';
      nextFixtureIndex = 4;
      campFinished = false;
    }
  } else if (currentStage === 'sf' && nextKnockoutBracket && nextKnockoutBracket.sf.length >= 2) {
    const resolvedSf = nextKnockoutBracket.sf.map((m) => {
      if (m.isPlayerMatch) {
        return {
          ...m,
          homeScore: teamScore,
          awayScore: opponentScore,
          winnerCode: wonMatch ? m.homeCode : m.awayCode,
          played: true,
          decidedByPenalties,
        };
      }
      const sim = simulateNationalNeutralScore(lookupRating(m.homeCode), lookupRating(m.awayCode), true);
      return {
        ...m,
        homeScore: sim.scoreA,
        awayScore: sim.scoreB,
        winnerCode: sim.winnerIsA ? m.homeCode : m.awayCode,
        played: true,
        decidedByPenalties: sim.decidedByPenalties,
      };
    });

    const w1 =
      resolvedSf[0].winnerCode === resolvedSf[0].homeCode
        ? { code: resolvedSf[0].homeCode, nameTh: resolvedSf[0].homeNameTh }
        : { code: resolvedSf[0].awayCode, nameTh: resolvedSf[0].awayNameTh };
    const w2 =
      resolvedSf[1].winnerCode === resolvedSf[1].homeCode
        ? { code: resolvedSf[1].homeCode, nameTh: resolvedSf[1].homeNameTh }
        : { code: resolvedSf[1].awayCode, nameTh: resolvedSf[1].awayNameTh };

    nextKnockoutBracket = {
      ...nextKnockoutBracket,
      sf: resolvedSf,
      final: {
        id: 'final_1',
        round: 'final',
        label: 'รอบชิงชนะเลิศ (Grand Final)',
        homeCode: w1.code,
        homeNameTh: w1.nameTh,
        awayCode: w2.code,
        awayNameTh: w2.nameTh,
        isPlayerMatch: wonMatch,
        played: false,
      },
    };

    if (!wonMatch) {
      campFinished = true;
      eliminatedInStage = 'รอบรองชนะเลิศ';
      repBonus += 2;
      finishLabel = 'รอบรองชนะเลิศ (Top 4)';
      finalSummaryText = `${camp.teamNameTh} เข้าถึงรอบรองชนะเลิศ ${camp.tournamentNameTh} ก่อนพ่าย ${currentFx.opponentNameTh} ${teamScore}-${opponentScore}${decidedByPenalties ? ' (ดวลจุดโทษ)' : ''}`;
    } else {
      updatedFixtures = [
        ...updatedFixtures,
        {
          matchIndex: 5,
          roundLabel: 'รอบชิงชนะเลิศ (Grand Final)',
          opponentCountryCode: w2.code,
          opponentNameTh: w2.nameTh,
          opponentRating: lookupRating(w2.code),
          isNeutralOrHome: true,
        },
      ];
      nextStage = 'final';
      nextFixtureIndex = 5;
      campFinished = false;
    }
  } else {
    // Final match OR legacy 2-match knockout fallback
    if (nextKnockoutBracket?.final) {
      nextKnockoutBracket = {
        ...nextKnockoutBracket,
        final: {
          ...nextKnockoutBracket.final,
          homeScore: teamScore,
          awayScore: opponentScore,
          winnerCode: wonMatch
            ? nextKnockoutBracket.final.homeCode
            : nextKnockoutBracket.final.awayCode,
          played: true,
          decidedByPenalties,
        },
      };
    }

    const isLegacyEarlyLoss = !camp.groupStandings && camp.isKnockout && idx === 0 && !wonMatch;
    if (!camp.groupStandings && idx + 1 < updatedFixtures.length && !isLegacyEarlyLoss) {
      campFinished = false;
      nextFixtureIndex = idx + 1;
    } else {
      campFinished = true;
      if (isLegacyEarlyLoss) {
        wonTournament = false;
        finishLabel = 'รอบรองชนะเลิศ';
        finalSummaryText = `${camp.teamNameTh} หยุดเส้นทาง ${camp.tournamentNameTh} ไว้ที่รอบรองชนะเลิศ`;
      } else if (camp.isKnockout) {
        if (wonMatch) {
          wonTournament = true;
          trophyGain = 1;
          repBonus += camp.tournamentId === 'world_cup' ? 10 : 6;
          finishLabel = `แชมป์ ${camp.tournamentNameTh}`;
          finalSummaryText = `คว้าแชมป์ ${camp.tournamentNameTh}! ${camp.teamNameTh} เอาชนะ ${currentFx.opponentNameTh} ${teamScore}-${opponentScore}${decidedByPenalties ? ' (ชนะดวลจุดโทษ)' : ''} ในรอบชิงชนะเลิศ!`;
        } else {
          wonTournament = false;
          repBonus += 3;
          finishLabel = `รองแชมป์ ${camp.tournamentNameTh}`;
          finalSummaryText = `${camp.teamNameTh} คว้ารองแชมป์ ${camp.tournamentNameTh} หลังพ่ายรอบชิง ${teamScore}-${opponentScore}${decidedByPenalties ? ' (แพ้ดวลจุดโทษ)' : ''}`;
        }
      } else {
        const totalWins = updatedFixtures.filter((f) => (f.teamScore ?? 0) > (f.opponentScore ?? 0)).length;
        finishLabel = `จบรอบคัดเลือก (ชนะ ${totalWins}/${updatedFixtures.length} นัด)`;
        finalSummaryText = `จบโปรแกรม ${camp.tournamentNameTh}: ชนะ ${totalWins}/${updatedFixtures.length} นัด`;
      }
    }
  }

  const trustGain =
    (wonMatch ? 4 : teamScore === opponentScore ? 2 : -1) +
    (finalRating >= 7.8 ? 3 : finalRating < 6.0 ? -3 : 0) +
    (wonTournament ? 5 : 0);
  const nextTrust = clamp((prevIntl.coachTrust ?? 70) + trustGain, 10, 100);

  const tournamentsPlayed = prevIntl.tournamentsPlayed.includes(camp.tournamentNameTh)
    ? prevIntl.tournamentsPlayed
    : [...prevIntl.tournamentsPlayed, camp.tournamentNameTh];

  const prevHonors = Array.isArray(prevIntl.honorsHistory) ? prevIntl.honorsHistory : [];
  let nextHonors = prevHonors;
  if (campFinished) {
    const playedFixtures = updatedFixtures.filter((f) => f.played);
    const honorEntry: NationalTeamHonorRecord = {
      id: `nth_${camp.id}`,
      season: save.season,
      tournamentId: camp.tournamentId,
      tournamentNameTh: camp.tournamentNameTh,
      tier: camp.tier,
      finishLabel,
      wonTitle: wonTournament,
      capsInTournament: playedFixtures.length,
      goalsInTournament: playedFixtures.reduce((s, f) => s + (f.playerGoals ?? 0), 0),
      assistsInTournament: playedFixtures.reduce((s, f) => s + (f.playerAssists ?? 0), 0),
    };
    nextHonors = [honorEntry, ...prevHonors.filter((h) => h.id !== honorEntry.id)];
  }

  const nextIntl: InternationalCareerRecord = {
    seniorCaps: prevIntl.seniorCaps + (isSenior ? 1 : 0),
    seniorGoals: prevIntl.seniorGoals + (isSenior ? playerGoals : 0),
    seniorAssists: prevIntl.seniorAssists + (isSenior ? playerAssists : 0),
    u23Caps: prevIntl.u23Caps + (!isSenior ? 1 : 0),
    u23Goals: prevIntl.u23Goals + (!isSenior ? playerGoals : 0),
    u23Assists: prevIntl.u23Assists + (!isSenior ? playerAssists : 0),
    totalCaps: prevIntl.totalCaps + 1,
    totalGoals: prevIntl.totalGoals + playerGoals,
    totalAssists: prevIntl.totalAssists + playerAssists,
    intlTrophies: prevIntl.intlTrophies + trophyGain,
    tournamentsPlayed,
    bestTournamentResult: wonTournament
      ? `แชมป์ ${camp.tournamentNameTh}`
      : prevIntl.bestTournamentResult ?? finishLabel,
    coachTrust: nextTrust,
    worldCupQualified: worldCupQualifiedGain,
    honorsHistory: nextHonors,
  };

  const hasPrivateJet = (player.ownedAssets || []).some((a) => a.tier === 'private_jet');
  const longevitySummary = getLongevitySummary(player);
  const veteranFatiguePenalty = getVeteranFatiguePenalty(player);
  const adaptationFatigueCut = player.lateCareerAdaptation?.postMatchFatigueReduction ?? 0;
  const intlMinutesScale = getPlayedMinutesFatigueScale(
    plan.startsOnBench,
    plan.subOnMinute,
    summary.subbedOffMinute ?? summary.tacticalReport?.subbedOffMinute
  );
  const intlExertion = Math.max(2, Math.round(9 * intlMinutesScale));
  const nextFatigue = clamp(
    player.fatigue +
      intlExertion +
      veteranFatiguePenalty -
      staffSummary.postMatchFatigueReduction -
      longevitySummary.postMatchFatigueReduction -
      adaptationFatigueCut -
      (hasPrivateJet ? 4 : 0),
    0,
    100
  );
  const nextMorale = clamp(
    player.morale + (wonMatch ? 5 : 1) + (wonTournament ? 8 : 0),
    15,
    100
  );
  const nextReputation = applyReputationChange(save, repBonus).repAfter;

  const isFinalKnockoutMatch = currentStage === 'final' && camp.isKnockout;
  const intlAppearanceAndResultBonus =
    Math.round(
      ((wonMatch ? 6000 : teamScore === opponentScore ? 3500 : 1500) * (isSenior ? 1.5 : 1) +
        playerGoals * (isSenior ? 3000 : 1800)) /
        100
    ) * 100;
  const intlStageOrTitleBonus = wonTournament
    ? camp.tournamentId === 'world_cup'
      ? 120000
      : isSenior
      ? 55000
      : 30000
    : isFinalKnockoutMatch
    ? camp.tournamentId === 'world_cup'
      ? 50000
      : isSenior
      ? 24000
      : 12000
    : isKnockoutMatch && wonMatch
    ? isSenior
      ? 18000
      : 10000
    : !camp.hasKnockoutStage &&
      campFinished &&
      worldCupQualifiedGain &&
      !prevIntl.worldCupQualified
    ? 25000
    : 0;
  const intlMatchBonus = intlAppearanceAndResultBonus + intlStageOrTitleBonus;

  const matchLog: CareerLogEntry = {
    id: `nt_m_${save.season}_${save.week}_${idx}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'NATIONAL',
    text: `${camp.tournamentNameTh} (${currentFx.roundLabel}): ${camp.teamNameTh} ${teamScore}-${opponentScore}${decidedByPenalties ? (wonMatch ? ' (ชนะจุดโทษ)' : ' (แพ้จุดโทษ)') : ''} ${currentFx.opponentNameTh} | ยิง ${playerGoals} จ่าย ${playerAssists} (เรต ${finalRating}) +€${intlMatchBonus.toLocaleString()}`,
  };

  const logs = [matchLog, ...save.careerLogs];
  if (campFinished && finalSummaryText) {
    logs.unshift({
      id: `nt_end_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: wonTournament ? 'TROPHY' : 'NATIONAL',
      text: finalSummaryText,
    });
  }

  const completedCampSnapshot: NationalTeamCallup = {
    ...camp,
    status: campFinished ? 'completed' : 'accepted',
    currentStage: nextStage,
    groupStandings: nextGroupStandings,
    knockoutBracket: nextKnockoutBracket,
    eliminatedInStage,
    fixtures: updatedFixtures,
    currentFixtureIndex: campFinished ? idx : nextFixtureIndex,
    wonTournament: campFinished ? wonTournament : undefined,
    finalSummaryText: campFinished ? finalSummaryText : undefined,
  };

  const hasRedCard = didUserPlayerGetRedCard({
    userPlayerId: player.name,
    hasRedCard: summary.hasRedCard,
    tacticalReport: summary.tacticalReport,
    events: summary.events,
  });
  const hadNextMatchPressure = Boolean(player.nextMatchPressure);
  const competitionLabel = `${camp.tournamentNameTh} · ${currentFx.roundLabel}`;

  const intlBaseResult: MatchResult = {
    week: save.week,
    season: save.season,
    clubId: plan.club.id,
    opponentId: plan.opponent.id,
    opponentName: plan.opponent.name,
    isHome: plan.isHome,
    teamScore,
    opponentScore,
    playerGoals,
    playerAssists,
    rating: finalRating,
    motm: finalRating >= 8.3 || playerGoals >= 2,
    events: summary.events,
    statGrowth: {},
    ovrBefore: player.ovr,
    ovrAfter: player.ovr,
    fatigueAfter: nextFatigue,
    moraleAfter: nextMorale,
    bonusEarned: intlMatchBonus,
    spotlightTitle: competitionLabel,
    spotlightMetExpectation:
      wonMatch || (currentStage === 'group' && teamScore === opponentScore && finalRating >= 7.2),
    spotlightBonusEarned: intlMatchBonus,
    competitionLabel,
    isInternational: true,
    hasRedCard,
    hadNextMatchPressure,
  };

  const intlMatchResult: MatchResult = {
    ...intlBaseResult,
    socialFeed: generatePostMatchSocialFeed(save, intlBaseResult, {
      isInternational: true,
      competitionLabel,
      hasRedCard,
    }),
    pressQuestion: generateBigMatchPressQuestion(save, intlBaseResult, {
      isInternational: true,
      competitionLabel,
      hasRedCard,
    }),
  };

  if (hadNextMatchPressure) {
    logs.unshift({
      id: `nt_press_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: 'NATIONAL',
      text:
        finalRating >= 7.5
          ? `พิสูจน์ตัวเองท่ามกลางแรงกดดันสื่อในเกมทีมชาติได้สำเร็จ! (เรตติ้ง ${finalRating})`
          : `ลงสนามเกมทีมชาติภายใต้แรงกดดันจากสื่อหลังคำท้าทายก่อนหน้า (เรตติ้ง ${finalRating})`,
    });
  }

  let nextSave: CareerSave = {
    ...save,
    player: {
      ...player,
      fatigue: nextFatigue,
      morale: nextMorale,
      reputation: nextReputation,
      careerTrophies: player.careerTrophies + trophyGain,
      careerMotm: (player.careerMotm ?? 0) + (intlMatchResult.motm ? 1 : 0),
      recentMatchRatings: [...(player.recentMatchRatings ?? player.seasonRatings).slice(-9), finalRating],
      equippedGear: nextEquippedGear,
      intlCareer: nextIntl,
      nextMatchPressure: false,
      nextMatchBenchRisk: false,
    },
    bankBalance: save.bankBalance + intlMatchBonus,
    lastMatch: intlMatchResult,
    activeIntlCallup: campFinished ? null : completedCampSnapshot,
    lastIntlCampResult: campFinished ? completedCampSnapshot : save.lastIntlCampResult,
    lastIntlTournamentSnapshot: completedCampSnapshot,
    careerLogs: logs.slice(0, 60),
  };

  let intlTitleBonus = 0;
  if (wonTournament) {
    const spTitle = applySponsorTitleBonus(nextSave, camp.tournamentNameTh);
    nextSave = spTitle.nextSave;
    intlTitleBonus = spTitle.titleBonusPaid;
  }

  const spIntlPost = evaluateSponsorPostMatch(nextSave, {
    playerGoals,
    playerAssists,
    cleanSheet: opponentScore === 0,
    motm: intlMatchResult.motm,
    rating: finalRating,
    hasRedCard,
    titleBonusPaid: intlTitleBonus,
  });
  nextSave = {
    ...spIntlPost.nextSave,
    lastMatch: spIntlPost.nextSave.lastMatch
      ? {
          ...spIntlPost.nextSave.lastMatch,
          sponsorReport: spIntlPost.report,
        }
      : null,
  };

  nextSave = evaluateCareerMilestones(nextSave);
  nextSave = evaluatePlayerTraits(nextSave);
  nextSave = evaluateTransferMarketActivity(nextSave, {
    strongForm: finalRating >= 7.5 || wonTournament || playerGoals >= 1,
    matchRating: finalRating,
    motm: intlMatchResult.motm,
  });

  return syncLastMatchIntoHistory(nextSave);
}

// ============================================================
// EUROPEAN CLUB COMPETITIONS ENGINE (UEFA Champions Cup / Europa Cup)
// ============================================================

const EURO_TIER1_LEAGUES = ['eng_t1', 'esp_t1', 'ger_t1', 'ita_t1', 'fra_t1', 'ned_t1'] as const;
const EURO_GROUP_NAMES = [
  'กลุ่ม A',
  'กลุ่ม B',
  'กลุ่ม C',
  'กลุ่ม D',
  'กลุ่ม E',
  'กลุ่ม F',
  'กลุ่ม G',
  'กลุ่ม H',
] as const;

// Double round-robin matchdays for a 4-club group (indices 0..3)
const EURO_GROUP_MD_PAIRINGS: readonly (readonly [[number, number], [number, number]])[] = [
  [[0, 1], [2, 3]],
  [[3, 0], [1, 2]],
  [[0, 2], [1, 3]],
  [[1, 0], [3, 2]],
  [[0, 3], [2, 1]],
  [[2, 0], [3, 1]],
];

export function getEuropeanScheduleWeeks(totalWeeks: number): number[] {
  const safeTotal = Math.max(24, totalWeeks || 34);
  const breaks = new Set(getInternationalBreakWeeks(safeTotal));
  const ratios = [0.08, 0.17, 0.28, 0.37, 0.47, 0.58, 0.69, 0.79, 0.88, 0.96];
  const weeks: number[] = [];
  let prev = 1;
  for (let i = 0; i < ratios.length; i++) {
    const remainingSlots = ratios.length - 1 - i;
    let w = Math.max(prev + 1, Math.round(safeTotal * ratios[i]));
    while ((breaks.has(w) || w <= prev) && w < safeTotal - remainingSlots) {
      w++;
    }
    w = Math.min(safeTotal - remainingSlots, Math.max(prev + 1, w));
    weeks.push(w);
    prev = w;
  }
  return weeks;
}

function getRankedClubIdsForEuroLeague(
  leagueId: string,
  standingsByLeague: Record<string, LeagueStandingRow[]>
): string[] {
  const rows = normalizeLeagueStandings(leagueId, standingsByLeague?.[leagueId]);
  const hasPlayed = rows.some((r) => r.played > 0);
  if (hasPlayed) {
    return sortStandingsRows(rows).map((r) => r.clubId);
  }
  const clubs = getClubsInLeague(leagueId);
  return [...clubs]
    .sort((a, b) => {
      const scoreA = a.prestige * 0.72 + (a.attack + a.defense) * 0.14;
      const scoreB = b.prestige * 0.72 + (b.attack + b.defense) * 0.14;
      return scoreB - scoreA;
    })
    .map((c) => c.id);
}

function isEuroTier1Club(clubId: string): boolean {
  const c = getClubById(resolveClubId(clubId));
  return (EURO_TIER1_LEAGUES as readonly string[]).includes(c.leagueId);
}

function selectEuropeanQualifiers(
  standingsByLeague: Record<string, LeagueStandingRow[]>,
  options?: { prevChampionsWinnerId?: string; prevEuropaWinnerId?: string }
): { championsIds: string[]; europaIds: string[] } {
  const rankedByLeague = new Map<string, string[]>();
  for (const lgId of EURO_TIER1_LEAGUES) {
    rankedByLeague.set(lgId, getRankedClubIdsForEuroLeague(lgId, standingsByLeague));
  }

  const championsSet = new Set<string>();
  const addToChampions = (clubId?: string) => {
    if (!clubId) return;
    const resolved = resolveClubId(clubId);
    if (!isEuroTier1Club(resolved) || championsSet.has(resolved) || championsSet.size >= 32) return;
    championsSet.add(resolved);
  };

  // Title holders auto-berth if valid Euro Tier-1 club
  addToChampions(options?.prevChampionsWinnerId);
  addToChampions(options?.prevEuropaWinnerId);

  // Top 4 from eng_t1, esp_t1, ger_t1, ita_t1
  for (const lgId of ['eng_t1', 'esp_t1', 'ger_t1', 'ita_t1'] as const) {
    const list = rankedByLeague.get(lgId) || [];
    for (let r = 0; r < 4; r++) addToChampions(list[r]);
  }
  // Top 3 from fra_t1, ned_t1
  for (const lgId of ['fra_t1', 'ned_t1'] as const) {
    const list = rankedByLeague.get(lgId) || [];
    for (let r = 0; r < 3; r++) addToChampions(list[r]);
  }
  // Coefficient & extra top spots (5th from top-4, 4th from fra/ned, 6th from top-4)
  for (const lgId of ['eng_t1', 'esp_t1', 'ger_t1', 'ita_t1'] as const) {
    addToChampions((rankedByLeague.get(lgId) || [])[4]);
  }
  for (const lgId of ['fra_t1', 'ned_t1'] as const) {
    addToChampions((rankedByLeague.get(lgId) || [])[3]);
  }
  for (const lgId of ['eng_t1', 'esp_t1', 'ger_t1', 'ita_t1'] as const) {
    addToChampions((rankedByLeague.get(lgId) || [])[5]);
  }
  // Safety fill up to 32
  for (let rankIdx = 0; rankIdx < 20 && championsSet.size < 32; rankIdx++) {
    for (const lgId of EURO_TIER1_LEAGUES) {
      addToChampions((rankedByLeague.get(lgId) || [])[rankIdx]);
    }
  }

  // Europa Cup: next 32 highest-ranked European Tier-1 clubs not in Champions Cup
  const europaSet = new Set<string>();
  for (let rankIdx = 3; rankIdx < 20 && europaSet.size < 32; rankIdx++) {
    for (const lgId of EURO_TIER1_LEAGUES) {
      if (europaSet.size >= 32) break;
      const cid = (rankedByLeague.get(lgId) || [])[rankIdx];
      if (!cid || championsSet.has(cid) || europaSet.has(cid)) continue;
      europaSet.add(cid);
    }
  }

  return {
    championsIds: Array.from(championsSet).slice(0, 32),
    europaIds: Array.from(europaSet).slice(0, 32),
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createSeededEuropeanGroups(clubIds: string[]): EuropeanGroup[] {
  const sorted = [...clubIds].sort(
    (a, b) => getClubById(b).prestige - getClubById(a).prestige
  );
  const pots = [
    shuffleArray(sorted.slice(0, 8)),
    shuffleArray(sorted.slice(8, 16)),
    shuffleArray(sorted.slice(16, 24)),
    shuffleArray(sorted.slice(24, 32)),
  ];

  return EURO_GROUP_NAMES.map((name, gIdx) => {
    const memberIds = [pots[0][gIdx], pots[1][gIdx], pots[2][gIdx], pots[3][gIdx]].filter(Boolean);
    return {
      name,
      rows: memberIds.map((clubId) => ({
        clubId,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        gf: 0,
        ga: 0,
        points: 0,
      })),
    };
  });
}

export function sortEuropeanGroupRows(rows: EuropeanGroupRow[]): EuropeanGroupRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return getClubById(b.clubId).prestige - getClubById(a.clubId).prestige;
  });
}

function buildSingleEuropeanTournament(
  id: EuropeanCompetitionId,
  season: number,
  clubIds: string[],
  scheduleWeeks: number[]
): EuropeanTournamentState {
  const isChamp = id === 'champions_cup';
  return {
    id,
    nameTh: isChamp ? 'European Champions Cup' : 'European Europa Cup',
    nameEn: isChamp ? 'European Champions Cup' : 'European Europa Cup',
    season,
    completedRounds: 0,
    scheduleWeeks,
    groups: createSeededEuropeanGroups(clubIds),
    knockout: {
      r16: [],
      qf: [],
      sf: [],
      final: null,
    },
  };
}

export function createEuropeanSeasonState(
  season: number,
  standingsByLeague: Record<string, LeagueStandingRow[]>,
  totalWeeks: number,
  options?: { prevChampionsWinnerId?: string; prevEuropaWinnerId?: string }
): {
  season: number;
  championsCup: EuropeanTournamentState;
  europaCup: EuropeanTournamentState;
} {
  const { championsIds, europaIds } = selectEuropeanQualifiers(standingsByLeague, options);
  const scheduleWeeks = getEuropeanScheduleWeeks(totalWeeks);
  return {
    season,
    championsCup: buildSingleEuropeanTournament('champions_cup', season, championsIds, scheduleWeeks),
    europaCup: buildSingleEuropeanTournament('europa_cup', season, europaIds, scheduleWeeks),
  };
}

export function tournamentContainsClub(t: EuropeanTournamentState, clubId: string): boolean {
  const resolved = resolveClubId(clubId);
  return t.groups.some((g) => g.rows.some((r) => resolveClubId(r.clubId) === resolved));
}

function simulateEuroKnockoutDecider(
  home: Club,
  away: Club
): { homeScore: number; awayScore: number; winnerClubId: string; decidedByPenalties: boolean } {
  const sim = simulateClubMatch(home, away);
  if (sim.homeGoals !== sim.awayGoals) {
    return {
      homeScore: sim.homeGoals,
      awayScore: sim.awayGoals,
      winnerClubId: sim.homeGoals > sim.awayGoals ? home.id : away.id,
      decidedByPenalties: false,
    };
  }
  const homePenProb = Math.max(0.32, Math.min(0.68, 0.5 + (home.prestige - away.prestige) * 0.012));
  const homeWinsPen = Math.random() < homePenProb;
  return {
    homeScore: sim.homeGoals,
    awayScore: sim.awayGoals,
    winnerClubId: homeWinsPen ? home.id : away.id,
    decidedByPenalties: true,
  };
}

function buildR16MatchesFromGroups(groups: EuropeanGroup[]): EuropeanKnockoutMatch[] {
  const sortedGroups = groups.map((g) => sortEuropeanGroupRows(g.rows));
  const first = (idx: number) => sortedGroups[idx]?.[0]?.clubId || groups[0].rows[0].clubId;
  const second = (idx: number) => sortedGroups[idx]?.[1]?.clubId || groups[0].rows[1].clubId;

  const pairs: [string, string, string][] = [
    ['r16_1', first(0), second(1)],
    ['r16_2', first(2), second(3)],
    ['r16_3', first(4), second(5)],
    ['r16_4', first(6), second(7)],
    ['r16_5', first(1), second(0)],
    ['r16_6', first(3), second(2)],
    ['r16_7', first(5), second(4)],
    ['r16_8', first(7), second(6)],
  ];

  return pairs.map(([id, homeClubId, awayClubId], idx) => ({
    id,
    round: 'r16',
    label: `รอบ 16 ทีม คู่ที่ ${idx + 1}`,
    homeClubId,
    awayClubId,
    played: false,
  }));
}

function buildNextKnockoutRound(
  matches: EuropeanKnockoutMatch[],
  nextRound: 'qf' | 'sf' | 'final'
): EuropeanKnockoutMatch[] {
  const nextMatches: EuropeanKnockoutMatch[] = [];
  for (let i = 0; i + 1 < matches.length; i += 2) {
    const w1 = matches[i].winnerClubId || matches[i].homeClubId;
    const w2 = matches[i + 1].winnerClubId || matches[i + 1].homeClubId;
    const pairIdx = Math.floor(i / 2) + 1;
    nextMatches.push({
      id: nextRound === 'final' ? 'final_1' : `${nextRound}_${pairIdx}`,
      round: nextRound,
      label:
        nextRound === 'qf'
          ? `รอบ 8 ทีม คู่ที่ ${pairIdx}`
          : nextRound === 'sf'
          ? `รอบรองชนะเลิศ คู่ที่ ${pairIdx}`
          : 'รอบชิงชนะเลิศ (Grand Final)',
      homeClubId: w1,
      awayClubId: w2,
      played: false,
    });
  }
  return nextMatches;
}

function getEuroRoundMeta(
  compId: EuropeanCompetitionId,
  roundIndex: number,
  groupName?: string
): {
  round: 'group' | EuropeanKnockoutRound;
  roundLabel: string;
  bonusMoney: number;
  reputationBonus: number;
} {
  const isChamp = compId === 'champions_cup';
  if (roundIndex <= 5) {
    return {
      round: 'group',
      roundLabel: `รอบแบ่งกลุ่ม นัดที่ ${roundIndex + 1}/6${groupName ? ` (${groupName})` : ''}`,
      bonusMoney: isChamp ? 22000 : 14000,
      reputationBonus: 1,
    };
  }
  if (roundIndex === 6) {
    return {
      round: 'r16',
      roundLabel: 'รอบ 16 ทีมสุดท้าย (Round of 16)',
      bonusMoney: isChamp ? 36000 : 22000,
      reputationBonus: isChamp ? 2 : 1,
    };
  }
  if (roundIndex === 7) {
    return {
      round: 'qf',
      roundLabel: 'รอบ 8 ทีมสุดท้าย (Quarter-Final)',
      bonusMoney: isChamp ? 52000 : 32000,
      reputationBonus: isChamp ? 2 : 1,
    };
  }
  if (roundIndex === 8) {
    return {
      round: 'sf',
      roundLabel: 'รอบรองชนะเลิศ (Semi-Final)',
      bonusMoney: isChamp ? 78000 : 48000,
      reputationBonus: 2,
    };
  }
  return {
    round: 'final',
    roundLabel: 'รอบชิงชนะเลิศ (European Final)',
    bonusMoney: isChamp ? 130000 : 85000,
    reputationBonus: 2,
  };
}

function findPlayerMatchInEuropeanRound(
  tournament: EuropeanTournamentState,
  playerClubId: string,
  roundIndex: number
): {
  opponentClubId: string;
  isHome: boolean;
  groupName?: string;
} | null {
  const resolved = resolveClubId(playerClubId);
  if (roundIndex <= 5) {
    const pairings = EURO_GROUP_MD_PAIRINGS[roundIndex];
    for (const grp of tournament.groups) {
      const idx = grp.rows.findIndex((r) => resolveClubId(r.clubId) === resolved);
      if (idx === -1) continue;
      for (const [hIdx, aIdx] of pairings) {
        if (hIdx === idx) {
          return {
            opponentClubId: grp.rows[aIdx].clubId,
            isHome: true,
            groupName: grp.name,
          };
        }
        if (aIdx === idx) {
          return {
            opponentClubId: grp.rows[hIdx].clubId,
            isHome: false,
            groupName: grp.name,
          };
        }
      }
    }
    return null;
  }

  const list: EuropeanKnockoutMatch[] =
    roundIndex === 6
      ? tournament.knockout.r16
      : roundIndex === 7
      ? tournament.knockout.qf
      : roundIndex === 8
      ? tournament.knockout.sf
      : tournament.knockout.final
      ? [tournament.knockout.final]
      : [];

  for (const m of list) {
    if (resolveClubId(m.homeClubId) === resolved) {
      return { opponentClubId: m.awayClubId, isHome: true };
    }
    if (resolveClubId(m.awayClubId) === resolved) {
      return { opponentClubId: m.homeClubId, isHome: false };
    }
  }
  return null;
}

function simulateEuropeanRound(
  tournament: EuropeanTournamentState,
  roundIndex: number,
  playerOverride?: {
    clubId: string;
    opponentClubId: string;
    teamScore: number;
    opponentScore: number;
    decidedByPenalties?: boolean;
    playerWon?: boolean;
  }
): EuropeanTournamentState {
  if (roundIndex >= 10 || roundIndex < tournament.completedRounds) return tournament;

  const pClub = playerOverride ? resolveClubId(playerOverride.clubId) : null;
  const pOpp = playerOverride ? resolveClubId(playerOverride.opponentClubId) : null;

  if (roundIndex <= 5) {
    const pairings = EURO_GROUP_MD_PAIRINGS[roundIndex];
    const nextGroups: EuropeanGroup[] = tournament.groups.map((grp) => {
      const clonedRows = grp.rows.map((r) => ({ ...r }));
      for (const [hIdx, aIdx] of pairings) {
        const homeRow = clonedRows[hIdx];
        const awayRow = clonedRows[aIdx];
        if (!homeRow || !awayRow) continue;

        let homeGoals: number;
        let awayGoals: number;
        if (
          playerOverride &&
          resolveClubId(homeRow.clubId) === pClub &&
          resolveClubId(awayRow.clubId) === pOpp
        ) {
          homeGoals = playerOverride.teamScore;
          awayGoals = playerOverride.opponentScore;
        } else if (
          playerOverride &&
          resolveClubId(awayRow.clubId) === pClub &&
          resolveClubId(homeRow.clubId) === pOpp
        ) {
          homeGoals = playerOverride.opponentScore;
          awayGoals = playerOverride.teamScore;
        } else {
          const sim = simulateClubMatch(getClubById(homeRow.clubId), getClubById(awayRow.clubId));
          homeGoals = sim.homeGoals;
          awayGoals = sim.awayGoals;
        }

        homeRow.played += 1;
        awayRow.played += 1;
        homeRow.gf += homeGoals;
        homeRow.ga += awayGoals;
        awayRow.gf += awayGoals;
        awayRow.ga += homeGoals;
        if (homeGoals > awayGoals) {
          homeRow.won += 1;
          homeRow.points += 3;
          awayRow.lost += 1;
        } else if (awayGoals > homeGoals) {
          awayRow.won += 1;
          awayRow.points += 3;
          homeRow.lost += 1;
        } else {
          homeRow.drawn += 1;
          awayRow.drawn += 1;
          homeRow.points += 1;
          awayRow.points += 1;
        }
      }
      return {
        ...grp,
        rows: roundIndex === 5 ? sortEuropeanGroupRows(clonedRows) : clonedRows,
      };
    });

    return {
      ...tournament,
      completedRounds: roundIndex + 1,
      groups: nextGroups,
      knockout:
        roundIndex === 5
          ? {
              ...tournament.knockout,
              r16: buildR16MatchesFromGroups(nextGroups),
            }
          : tournament.knockout,
    };
  }

  const resolveKoMatch = (m: EuropeanKnockoutMatch): EuropeanKnockoutMatch => {
    const hId = resolveClubId(m.homeClubId);
    const aId = resolveClubId(m.awayClubId);
    if (playerOverride && (hId === pClub || aId === pClub)) {
      const playerIsHome = hId === pClub;
      const homeScore = playerIsHome ? playerOverride.teamScore : playerOverride.opponentScore;
      const awayScore = playerIsHome ? playerOverride.opponentScore : playerOverride.teamScore;
      let winnerClubId: string;
      let decidedByPenalties = Boolean(playerOverride.decidedByPenalties);
      if (homeScore !== awayScore) {
        winnerClubId = homeScore > awayScore ? m.homeClubId : m.awayClubId;
      } else {
        decidedByPenalties = true;
        const pWon =
          typeof playerOverride.playerWon === 'boolean'
            ? playerOverride.playerWon
            : Math.random() < 0.54;
        winnerClubId = pWon
          ? playerIsHome
            ? m.homeClubId
            : m.awayClubId
          : playerIsHome
          ? m.awayClubId
          : m.homeClubId;
      }
      return {
        ...m,
        homeScore,
        awayScore,
        winnerClubId,
        decidedByPenalties,
        played: true,
      };
    }

    const res = simulateEuroKnockoutDecider(getClubById(m.homeClubId), getClubById(m.awayClubId));
    return {
      ...m,
      homeScore: res.homeScore,
      awayScore: res.awayScore,
      winnerClubId: res.winnerClubId,
      decidedByPenalties: res.decidedByPenalties,
      played: true,
    };
  };

  if (roundIndex === 6) {
    const r16 = tournament.knockout.r16.map(resolveKoMatch);
    return {
      ...tournament,
      completedRounds: 7,
      knockout: {
        ...tournament.knockout,
        r16,
        qf: buildNextKnockoutRound(r16, 'qf'),
      },
    };
  }

  if (roundIndex === 7) {
    const qf = tournament.knockout.qf.map(resolveKoMatch);
    return {
      ...tournament,
      completedRounds: 8,
      knockout: {
        ...tournament.knockout,
        qf,
        sf: buildNextKnockoutRound(qf, 'sf'),
      },
    };
  }

  if (roundIndex === 8) {
    const sf = tournament.knockout.sf.map(resolveKoMatch);
    const finalArr = buildNextKnockoutRound(sf, 'final');
    return {
      ...tournament,
      completedRounds: 9,
      knockout: {
        ...tournament.knockout,
        sf,
        final: finalArr[0] ?? null,
      },
    };
  }

  // roundIndex === 9 (Final)
  const finalMatch = tournament.knockout.final ? resolveKoMatch(tournament.knockout.final) : null;
  const champId = finalMatch?.winnerClubId;
  const runnerUpId =
    finalMatch && champId
      ? champId === finalMatch.homeClubId
        ? finalMatch.awayClubId
        : finalMatch.homeClubId
      : undefined;

  return {
    ...tournament,
    completedRounds: 10,
    knockout: {
      ...tournament.knockout,
      final: finalMatch,
    },
    championClubId: champId,
    runnerUpClubId: runnerUpId,
  };
}

function finalizeEuropeanSeasonAtYearEnd(
  euroState: CareerSave['europeanCompetitions'],
  season: number,
  standingsByLeague: Record<string, LeagueStandingRow[]>,
  totalWeeks: number
): {
  season: number;
  championsCup: EuropeanTournamentState;
  europaCup: EuropeanTournamentState;
} {
  let state = euroState
    ? {
        season: euroState.season,
        championsCup: euroState.championsCup,
        europaCup: euroState.europaCup,
      }
    : createEuropeanSeasonState(season, standingsByLeague, totalWeeks);

  let cCup = state.championsCup;
  while (cCup.completedRounds < 10) {
    cCup = simulateEuropeanRound(cCup, cCup.completedRounds);
  }
  let eCup = state.europaCup;
  while (eCup.completedRounds < 10) {
    eCup = simulateEuropeanRound(eCup, eCup.completedRounds);
  }
  return {
    season: state.season,
    championsCup: cCup,
    europaCup: eCup,
  };
}

function syncEuropeanCompetitionsToWeek(
  save: CareerSave,
  targetWeek: number,
  skipPlayerPending = false
): CareerSave {
  const playerClubId = resolveClubId(save.contract.clubId);
  const euroState =
    save.europeanCompetitions && save.europeanCompetitions.season === save.season
      ? { ...save.europeanCompetitions }
      : createEuropeanSeasonState(save.season, save.standingsByLeague, save.totalWeeksInSeason || 34);

  let champs = euroState.championsCup;
  let europa = euroState.europaCup;
  let pendingEuro = save.pendingEuropeanMatch ?? null;

  const advanceOneTournament = (
    t: EuropeanTournamentState
  ): { next: EuropeanTournamentState; pending: PendingEuropeanMatch | null } => {
    let curr = t;
    while (
      curr.completedRounds < 10 &&
      targetWeek >= (curr.scheduleWeeks[curr.completedRounds] ?? 999)
    ) {
      const r = curr.completedRounds;
      const pMatch = findPlayerMatchInEuropeanRound(curr, playerClubId, r);
      if (!skipPlayerPending && pMatch && (!pendingEuro || pendingEuro.competitionId === curr.id)) {
        const meta = getEuroRoundMeta(curr.id, r, pMatch.groupName);
        return {
          next: curr,
          pending: {
            id: `eu_${curr.id}_s${save.season}_r${r}`,
            competitionId: curr.id,
            competitionNameTh: curr.nameTh,
            roundIndex: r,
            round: meta.round,
            roundLabel: meta.roundLabel,
            groupName: pMatch.groupName,
            week: targetWeek,
            opponentClubId: pMatch.opponentClubId,
            isHome: pMatch.isHome,
            bonusMoney: meta.bonusMoney,
            reputationBonus: meta.reputationBonus,
          },
        };
      }
      curr = simulateEuropeanRound(curr, r);
    }
    return { next: curr, pending: null };
  };

  const resChamps = advanceOneTournament(champs);
  champs = resChamps.next;
  if (resChamps.pending && !pendingEuro) {
    pendingEuro = resChamps.pending;
  }

  const resEuropa = advanceOneTournament(europa);
  europa = resEuropa.next;
  if (resEuropa.pending && !pendingEuro) {
    pendingEuro = resEuropa.pending;
  }

  return {
    ...save,
    europeanCompetitions: {
      season: save.season,
      championsCup: champs,
      europaCup: europa,
    },
    pendingEuropeanMatch: pendingEuro,
  };
}

export function prepareEuropeanLiveMatch(save: CareerSave): LiveMatchPlan | null {
  const pending = save.pendingEuropeanMatch;
  if (!pending) return null;

  const club = getClubById(save.contract.clubId);
  const opponent = getClubById(pending.opponentClubId);
  const oppLeague = getLeagueById(opponent.leagueId);
  const effectiveProfile = getEffectivePlayerStats(save.player);
  const startingChance = calculateStartingChance(
    effectiveProfile.effectiveOvr,
    club.prestige,
    save.contract.role,
    save.contract.managerTrust ?? save.contract.managerRelation ?? 20,
    save.player.lateCareerAdaptation?.startingChanceBonus ?? 0
  );

  const virtualLeague: League = {
    ...oppLeague,
    id: pending.competitionId,
    name: pending.competitionNameTh,
    prestige: pending.competitionId === 'champions_cup' ? 96 : 86,
    difficulty: Math.max(76, opponent.prestige),
  };

  const teamFormation: FormationType = save.teamFormation ?? '4-3-3';
  const teamTactic: TacticalStyle = save.teamTactic ?? 'possession';
  const oppTactics = getOpponentClubTactics(opponent);
  const effMatchPos = getEffectiveMatchPosition(save);
  const roleFit = resolvePlayerSlotInFormation(
    teamFormation,
    effMatchPos.primary,
    effMatchPos.secondary
  );

  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(effMatchPos.primary);
  const isMid = ['CM', 'CDM'].includes(effMatchPos.primary);
  const isGk = effMatchPos.primary === 'GK';
  const pool: MatchDecisionCategory[] = isGk
    ? ['GK_SAVE', 'GK_SAVE', 'DEFEND_DUEL', 'FINAL_PASS', 'FREE_KICK']
    : isAtk
    ? ['DRIBBLE_1V1', 'PENALTY', 'FINAL_PASS', 'FREE_KICK', 'DRIBBLE_1V1']
    : isMid
    ? ['FINAL_PASS', 'DRIBBLE_1V1', 'DEFEND_DUEL', 'FREE_KICK', 'PENALTY']
    : ['DEFEND_DUEL', 'FINAL_PASS', 'FREE_KICK', 'DEFEND_DUEL', 'PENALTY'];
  const minutes = [14, 33, 52, 70, 84];
  const decisions = minutes.map((m, idx) =>
    buildDecisionPrompt(pool[idx % pool.length], m, idx, opponent.name)
  );

  const sim = simulateClubMatch(pending.isHome ? club : opponent, pending.isHome ? opponent : club);
  const teamBase = pending.isHome ? sim.homeGoals : sim.awayGoals;
  const oppBase = pending.isHome ? sim.awayGoals : sim.homeGoals;
  const { userRoster, oppRoster } = buildFormationTeamRosters({
    save,
    club,
    opponent,
    teamFormation,
    oppFormation: oppTactics.formation,
    startsOnBench: false,
  });
  const ambientEvents: AmbientMatchEvent[] = [];
  if (teamBase > 0) {
    const userActor = pickMatchActorPair(userRoster, {
      excludeUser: true,
      allowAssist: Math.random() < 0.7,
    });
    ambientEvents.push({
      minute: 22,
      side: 'user_team',
      teamGoalDelta: 1,
      opponentGoalDelta: 0,
      event: buildDetailedGoalEvent({
        minute: 22,
        team: club,
        teamSide: 'user',
        scorer: {
          id: userActor.scorer.id,
          name: userActor.scorer.name,
          jerseyNumber: userActor.scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: userActor.assist
          ? {
              id: userActor.assist.id,
              name: userActor.assist.name,
              jerseyNumber: userActor.assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'GOAL',
        isPlayerHighlight: false,
      }),
    });
  }
  if (oppBase > 0) {
    const oppActor = pickMatchActorPair(oppRoster, {
      excludeUser: true,
      allowAssist: Math.random() < 0.7,
    });
    ambientEvents.push({
      minute: 63,
      side: 'opponent',
      teamGoalDelta: 0,
      opponentGoalDelta: 1,
      event: buildDetailedGoalEvent({
        minute: 63,
        team: opponent,
        teamSide: 'opp',
        scorer: {
          id: oppActor.scorer.id,
          name: oppActor.scorer.name,
          jerseyNumber: oppActor.scorer.jerseyNumber,
          isUserPlayer: false,
        },
        assist: oppActor.assist
          ? {
              id: oppActor.assist.id,
              name: oppActor.assist.name,
              jerseyNumber: oppActor.assist.jerseyNumber,
              isUserPlayer: false,
            }
          : undefined,
        eventType: 'CHANCE',
        isPlayerHighlight: false,
      }),
    });
  }

  const chemistry = getTeamChemistrySummary(save.player, save.clubSquad ?? []);
  const managerInstruction = getPreMatchManagerInstruction(save, opponent);

  return {
    week: save.week,
    season: save.season,
    club,
    opponent,
    league: virtualLeague,
    isHome: pending.isHome,
    startingChance,
    teamFormation,
    teamTactic,
    opponentFormation: oppTactics.formation,
    opponentTactic: oppTactics.tactic,
    playerRoleLabel: roleFit.slot.roleTitleTh,
    decisions,
    ambientEvents,
    initialRating: 6.5,
    chemistryBonusPct: Math.round(chemistry.decisionSuccessBonus * 100),
    spotlight: {
      kind: pending.round === 'final' ? 'title_decider' : 'top_clash',
      title: `${pending.competitionNameTh} · ${pending.roundLabel}`,
      subtitle: pending.isHome ? `เปิดรังต้อนรับ ${opponent.name}` : `บุกเยือนรัง ${opponent.name}`,
      expectationText: `ชื่อเสียงทวีป +${pending.reputationBonus} · โบนัสยุโรป €${pending.bonusMoney.toLocaleString()}`,
      moraleBonus: 5,
      reputationBonus: pending.reputationBonus,
      moneyBonus: pending.bonusMoney,
      accentTone: 'gold',
    },
    isEuropeanCup: true,
    isClubCaptain: Boolean(save.player.isClubCaptain),
    euroCompetitionId: pending.competitionId,
    euroCompetitionName: pending.competitionNameTh,
    euroRoundLabel: pending.roundLabel,
    euroBonusMoney: pending.bonusMoney,
    euroReputationBonus: pending.reputationBonus,
    managerInstruction,
    userRoster,
    oppRoster,
  };
}

export function resolveInjuredEuropeanMatch(save: CareerSave): CareerSave {
  const pending = save.pendingEuropeanMatch;
  if (!pending || !save.europeanCompetitions) return save;

  const club = getClubById(save.contract.clubId);
  const opponent = getClubById(pending.opponentClubId);
  const sim = simulateClubMatch(pending.isHome ? club : opponent, pending.isHome ? opponent : club);
  const teamScore = pending.isHome ? sim.homeGoals : sim.awayGoals;
  const opponentScore = pending.isHome ? sim.awayGoals : sim.homeGoals;
  const won = teamScore > opponentScore;

  const targetComp =
    pending.competitionId === 'champions_cup'
      ? save.europeanCompetitions.championsCup
      : save.europeanCompetitions.europaCup;
  const updatedComp = simulateEuropeanRound(targetComp, pending.roundIndex, {
    clubId: club.id,
    opponentClubId: opponent.id,
    teamScore,
    opponentScore,
  });

  const nextEuro =
    pending.competitionId === 'champions_cup'
      ? { ...save.europeanCompetitions, championsCup: updatedComp }
      : { ...save.europeanCompetitions, europaCup: updatedComp };

  const teamFormation: FormationType = save.teamFormation ?? '4-3-3';
  const oppTactics = getOpponentClubTactics(opponent);
  const { userRoster, oppRoster } = buildFormationTeamRosters({
    save,
    club,
    opponent,
    teamFormation,
    oppFormation: oppTactics.formation,
    startsOnBench: true,
  });

  const competitionLabel = `${pending.competitionNameTh} · ${pending.roundLabel}`;
  const injuredBaseMatch: MatchResult = {
    week: save.week,
    season: save.season,
    clubId: club.id,
    opponentId: opponent.id,
    opponentName: opponent.name,
    isHome: pending.isHome,
    teamScore,
    opponentScore,
    playerGoals: 0,
    playerAssists: 0,
    rating: 0,
    motm: false,
    events: buildSimulatedNonPlayingMatchEvents({
      club,
      opponent,
      teamScore,
      opponentScore,
      userRoster,
      oppRoster,
      kickoffEvent: {
        minute: 1,
        type: 'KICKOFF',
        eventKind: 'kickoff',
        teamId: club.id,
        teamName: club.name,
        teamShortCode: club.shortCode,
        teamSide: 'user',
        isUserPlayer: false,
        text: `พักรักษาอาการบาดเจ็บ (อดช่วยทีมใน ${pending.competitionNameTh} ${pending.roundLabel})`,
        isPlayerHighlight: false,
      },
      fulltimeText: `จบเกม ${pending.competitionNameTh}: ${club.name} ${teamScore}-${opponentScore} ${opponent.name}`,
    }),
    statGrowth: {},
    ovrBefore: save.player.ovr,
    ovrAfter: save.player.ovr,
    fatigueAfter: save.player.fatigue,
    moraleAfter: save.player.morale,
    spotlightTitle: competitionLabel,
    spotlightMetExpectation: won,
    competitionLabel,
    isEuropeanCup: true,
  };
  const injuredMatch: MatchResult = {
    ...injuredBaseMatch,
    socialFeed: generatePostMatchSocialFeed(save, injuredBaseMatch, {
      isEuropeanCup: true,
      competitionLabel,
    }),
    pressQuestion: null,
  };

  const log: CareerLogEntry = {
    id: `eu_inj_${save.season}_${pending.roundIndex}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'EURO',
    text: `${pending.competitionNameTh} (${pending.roundLabel}): ${club.name} ${teamScore}-${opponentScore} ${opponent.name} (พักอาการบาดเจ็บ)`,
  };

  return syncLastMatchIntoHistory({
    ...save,
    player: {
      ...save.player,
      nextMatchPressure: false,
      nextMatchBenchRisk: false,
    },
    europeanCompetitions: nextEuro,
    pendingEuropeanMatch: null,
    lastMatch: injuredMatch,
    careerLogs: [log, ...save.careerLogs].slice(0, 60),
  });
}

export function commitEuropeanMatch(
  save: CareerSave,
  summary: InteractiveMatchSummary
): CareerSave {
  const pending = save.pendingEuropeanMatch;
  if (!pending || !save.europeanCompetitions) {
    if (summary.plan.isEuropeanCup) return save;
    return commitInteractiveMatch(save, summary);
  }

  const { player, contract } = save;
  const { plan, teamScore, opponentScore, playerGoals, playerAssists, rating } = summary;
  const euroInstruction =
    summary.tacticalReport?.finalInstruction ?? summary.finalInstruction ?? plan.managerInstruction ?? null;
  const baseEuroRating = Number(Math.max(5.0, Math.min(10.0, rating)).toFixed(1));
  const preEuroInstr = euroInstruction
    ? evaluateManagerInstructionProgress(euroInstruction, {
        rating: baseEuroRating,
        playerGoals,
        playerAssists,
        goalsConceded: opponentScore,
        teamScore,
        opponentScore,
        hasRedCard: summary.hasRedCard,
        tacticalReport: summary.tacticalReport,
        events: summary.events,
        isClubCaptain: Boolean(player.isClubCaptain),
        userPlayerId: player.name,
      })
    : null;
  const euroInstrRatingBonus =
    !summary.instructionRatingApplied && preEuroInstr?.completed
      ? euroInstruction?.ratingReward ?? 0.3
      : 0;
  const finalRating = Number(
    Math.max(5.0, Math.min(10.0, baseEuroRating + euroInstrRatingBonus)).toFixed(1)
  );
  const club = plan.club;
  const opponent = plan.opponent;
  const isKnockout = pending.round !== 'group';

  let wonMatch = teamScore > opponentScore;
  let decidedByPenalties = false;
  if (isKnockout && teamScore === opponentScore) {
    decidedByPenalties = true;
    const penProb = Math.max(
      0.34,
      Math.min(0.72, 0.5 + (club.prestige - opponent.prestige) * 0.012 + (finalRating - 6.8) * 0.08)
    );
    wonMatch = Math.random() < penProb;
  }

  const isChampCup = pending.competitionId === 'champions_cup';
  const targetComp = isChampCup
    ? save.europeanCompetitions.championsCup
    : save.europeanCompetitions.europaCup;

  if (pending.roundIndex < targetComp.completedRounds) {
    return save;
  }

  const updatedComp = simulateEuropeanRound(targetComp, pending.roundIndex, {
    clubId: club.id,
    opponentClubId: opponent.id,
    teamScore,
    opponentScore,
    decidedByPenalties,
    playerWon: wonMatch,
  });

  const nextEuroState = isChampCup
    ? { ...save.europeanCompetitions, championsCup: updatedComp }
    : { ...save.europeanCompetitions, europaCup: updatedComp };

  // Check if player's club was eliminated or won the title in this round
  const resolvedClubId = resolveClubId(club.id);
  let wonEuropeanTitle = false;
  let campaignEnded = false;
  let finishLabel = '';

  if (pending.round === 'final') {
    campaignEnded = true;
    wonEuropeanTitle = wonMatch;
    finishLabel = wonMatch
      ? `แชมป์ ${pending.competitionNameTh}!`
      : `รองแชมป์ ${pending.competitionNameTh}`;
  } else if (isKnockout && !wonMatch) {
    campaignEnded = true;
    finishLabel =
      pending.round === 'r16'
        ? 'รอบ 16 ทีมสุดท้าย'
        : pending.round === 'qf'
        ? 'รอบ 8 ทีมสุดท้าย'
        : 'รอบรองชนะเลิศ';
  } else if (pending.round === 'group' && pending.roundIndex === 5) {
    // Check if club failed to finish Top 2 in its group
    const groupAfter = updatedComp.groups.find((g) =>
      g.rows.some((r) => resolveClubId(r.clubId) === resolvedClubId)
    );
    const sortedRows = groupAfter ? sortEuropeanGroupRows(groupAfter.rows) : [];
    const posIdx = sortedRows.findIndex((r) => resolveClubId(r.clubId) === resolvedClubId);
    if (posIdx >= 2) {
      campaignEnded = true;
      finishLabel = `รอบแบ่งกลุ่ม (อันดับ ${posIdx + 1} ${groupAfter?.name ?? ''})`;
    }
  }

  const prevEuroCareer = player.europeanCareer ?? createEmptyEuropeanCareer();
  const nextApps =
    (isChampCup ? prevEuroCareer.championsCupApps : prevEuroCareer.europaCupApps) + 1;
  const nextGoals =
    (isChampCup ? prevEuroCareer.championsCupGoals : prevEuroCareer.europaCupGoals) + playerGoals;
  const nextAssists =
    (isChampCup ? prevEuroCareer.championsCupAssists : prevEuroCareer.europaCupAssists) +
    playerAssists;
  const nextTitles =
    (isChampCup ? prevEuroCareer.championsCupTitles : prevEuroCareer.europaCupTitles) +
    (wonEuropeanTitle ? 1 : 0);

  let nextHonors = Array.isArray(prevEuroCareer.honorsHistory)
    ? [...prevEuroCareer.honorsHistory]
    : [];
  if (campaignEnded) {
    const honorEntry: EuropeanHonorRecord = {
      id: `euh_${pending.competitionId}_s${save.season}_${resolvedClubId}`,
      season: save.season,
      competitionId: pending.competitionId,
      competitionNameTh: pending.competitionNameTh,
      clubId: resolvedClubId,
      finishLabel,
      wonTitle: wonEuropeanTitle,
      apps: nextApps,
      goals: playerGoals,
      assists: playerAssists,
    };
    nextHonors = [honorEntry, ...nextHonors.filter((h) => h.id !== honorEntry.id)];
  }

  const nextEuroCareer: EuropeanCareerRecord = isChampCup
    ? {
        ...prevEuroCareer,
        championsCupApps: nextApps,
        championsCupGoals: nextGoals,
        championsCupAssists: nextAssists,
        championsCupTitles: nextTitles,
        bestFinish: wonEuropeanTitle
          ? `แชมป์ ${pending.competitionNameTh}`
          : finishLabel || prevEuroCareer.bestFinish,
        honorsHistory: nextHonors,
      }
    : {
        ...prevEuroCareer,
        europaCupApps: nextApps,
        europaCupGoals: nextGoals,
        europaCupAssists: nextAssists,
        europaCupTitles: nextTitles,
        bestFinish: wonEuropeanTitle
          ? `แชมป์ ${pending.competitionNameTh}`
          : prevEuroCareer.bestFinish || finishLabel || undefined,
        honorsHistory: nextHonors,
      };

  const staffSummary = getPersonalStaffSummary(player);
  const nextEquippedGear: EquippedGearBuff[] = [];
  for (const gear of player.equippedGear || []) {
    const rem = gear.remainingMatches - 1;
    if (rem > 0) nextEquippedGear.push({ ...gear, remainingMatches: rem });
  }

  const motm = finalRating >= 8.4 || (playerGoals >= 2 && wonMatch);
  const winPrizeBonus = wonMatch ? (isChampCup ? 10000 : 6000) : 0;
  const euroChampionBonus = wonEuropeanTitle ? (isChampCup ? 100000 : 50000) : 0;
  const totalEuroMoney =
    pending.bonusMoney +
    winPrizeBonus +
    euroChampionBonus +
    (contract.appearanceBonus ?? 0) +
    playerGoals * (contract.goalBonus ?? 0);
  const repGain = Math.min(
    wonEuropeanTitle ? 3 : 2,
    pending.reputationBonus + (wonEuropeanTitle ? 1 : 0)
  );

  const hasPrivateJet = (player.ownedAssets || []).some((a) => a.tier === 'private_jet');
  const longevitySummary = getLongevitySummary(player);
  const veteranFatiguePenalty = getVeteranFatiguePenalty(player);
  const adaptationFatigueCut = player.lateCareerAdaptation?.postMatchFatigueReduction ?? 0;
  const euroMinutesScale = getPlayedMinutesFatigueScale(
    plan.startsOnBench,
    plan.subOnMinute,
    summary.subbedOffMinute ?? summary.tacticalReport?.subbedOffMinute
  );
  const euroExertion = Math.max(2, Math.round(7 * euroMinutesScale));
  const nextFatigue = clamp(
    player.fatigue +
      euroExertion +
      veteranFatiguePenalty -
      staffSummary.postMatchFatigueReduction -
      longevitySummary.postMatchFatigueReduction -
      adaptationFatigueCut -
      (hasPrivateJet ? 3 : 0),
    0,
    100
  );
  const nextMorale = clamp(
    player.morale + (wonMatch ? 2 : teamScore === opponentScore ? 1 : -2) + (wonEuropeanTitle ? 3 : 0),
    15,
    100
  );
  const nextReputation = applyReputationChange(save, repGain).repAfter;

  const hasRedCard = didUserPlayerGetRedCard({
    userPlayerId: player.name,
    hasRedCard: summary.hasRedCard,
    tacticalReport: summary.tacticalReport,
    events: summary.events,
  });
  const hadNextMatchPressure = Boolean(player.nextMatchPressure);
  const competitionLabel = `${pending.competitionNameTh} · ${pending.roundLabel}`;

  const baseEuroResult: MatchResult = {
    week: save.week,
    season: save.season,
    clubId: club.id,
    opponentId: opponent.id,
    opponentName: opponent.name,
    isHome: pending.isHome,
    teamScore,
    opponentScore,
    playerGoals,
    playerAssists,
    rating: finalRating,
    motm,
    events: summary.events,
    statGrowth: {},
    ovrBefore: player.ovr,
    ovrAfter: player.ovr,
    fatigueAfter: nextFatigue,
    moraleAfter: nextMorale,
    bonusEarned: totalEuroMoney,
    spotlightTitle: competitionLabel,
    spotlightMetExpectation:
      wonMatch || (pending.round === 'group' && teamScore === opponentScore && finalRating >= 7.2),
    spotlightBonusEarned: pending.bonusMoney + winPrizeBonus + euroChampionBonus,
    competitionLabel,
    isEuropeanCup: true,
    hasRedCard,
    hadNextMatchPressure,
  };

  const matchResult: MatchResult = {
    ...baseEuroResult,
    socialFeed: generatePostMatchSocialFeed(save, baseEuroResult, {
      isEuropeanCup: true,
      competitionLabel,
      hasRedCard,
    }),
    pressQuestion: generateBigMatchPressQuestion(save, baseEuroResult, {
      isEuropeanCup: true,
      competitionLabel,
      hasRedCard,
    }),
    halfTimeTacticUsed: summary.halfTimeTactic,
  };

  const logs: CareerLogEntry[] = [
    {
      id: `eu_m_${save.season}_${pending.roundIndex}_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: wonEuropeanTitle ? 'TROPHY' : 'EURO',
      text: `${pending.competitionNameTh} (${pending.roundLabel}): ${club.name} ${teamScore}-${opponentScore}${
        decidedByPenalties ? (wonMatch ? ' (ชนะจุดโทษ)' : ' (แพ้จุดโทษ)') : ''
      } ${opponent.name} | ยิง ${playerGoals} จ่าย ${playerAssists} (เรต ${finalRating}) +€${totalEuroMoney.toLocaleString()}`,
    },
    ...save.careerLogs,
  ];
  if (hadNextMatchPressure) {
    logs.unshift({
      id: `eu_press_${save.season}_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: 'EURO',
      text:
        finalRating >= 7.5
          ? `ฟอร์มเฉียบคมท่ามกลางแรงกดดันสื่อบนเวทียุโรป! (เรตติ้ง ${finalRating})`
          : `ลงเล่นฟุตบอลยุโรปภายใต้ความคาดหวังสูงจากสื่อ (เรตติ้ง ${finalRating})`,
    });
  }
  if (wonEuropeanTitle) {
    logs.unshift({
      id: `eu_champ_${save.season}_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: 'TROPHY',
      text: `คว้าแชมป์ ${pending.competitionNameTh}! ร่วมกับ ${club.name} อย่างยิ่งใหญ่!`,
    });
  }

  const euroTrustRaw = finalRating >= 7.8 ? 2 : wonMatch || finalRating >= 6.8 ? 1 : 0;
  const euroTrustEval = applyManagerTrustChange(save, euroTrustRaw);

  let nextSave: CareerSave = {
    ...save,
    player: {
      ...player,
      fatigue: nextFatigue,
      morale: nextMorale,
      reputation: nextReputation,
      careerApps: player.careerApps + 1,
      careerGoals: player.careerGoals + playerGoals,
      careerAssists: player.careerAssists + playerAssists,
      careerTrophies: player.careerTrophies + (wonEuropeanTitle ? 1 : 0),
      careerMotm: (player.careerMotm ?? 0) + (motm ? 1 : 0),
      careerWins: (player.careerWins ?? 0) + (wonMatch ? 1 : 0),
      careerRatingSum: Number(((player.careerRatingSum ?? 0) + finalRating).toFixed(2)),
      careerRatedApps: (player.careerRatedApps ?? 0) + 1,
      careerBestRating: Math.max(player.careerBestRating ?? 0, finalRating),
      careerHatTricks: (player.careerHatTricks ?? 0) + (playerGoals >= 3 ? 1 : 0),
      careerBigMatchWins: (player.careerBigMatchWins ?? 0) + (wonMatch ? 1 : 0),
      recentMatchRatings: [...(player.recentMatchRatings ?? player.seasonRatings).slice(-9), finalRating],
      equippedGear: nextEquippedGear,
      europeanCareer: nextEuroCareer,
      nextMatchPressure: false,
      nextMatchBenchRisk: false,
    },
    contract: {
      ...contract,
      managerTrust: euroTrustEval.trustAfter,
      managerTrustHalfProgress: euroTrustEval.nextHalfProgress,
      managerRelation: clamp(
        (contract.managerRelation ?? 25) + (wonMatch && finalRating >= 7.2 ? 1 : 0),
        0,
        100
      ),
      boardRelation: clamp(
        (contract.boardRelation ?? 30) + (wonEuropeanTitle ? 3 : wonMatch ? 1 : 0),
        0,
        100
      ),
      tacticalFreedomUnlocked:
        Boolean(contract.tacticalFreedomUnlocked) || euroTrustEval.trustAfter >= 100,
    },
    bankBalance: save.bankBalance + totalEuroMoney,
    lastMatch: matchResult,
    europeanCompetitions: nextEuroState,
    pendingEuropeanMatch: null,
    careerLogs: logs.slice(0, 60),
  };

  let euroTitleBonus = 0;
  if (wonEuropeanTitle) {
    const spTitle = applySponsorTitleBonus(nextSave, pending.competitionNameTh);
    nextSave = spTitle.nextSave;
    euroTitleBonus = spTitle.titleBonusPaid;
  }

  const spEuroPost = evaluateSponsorPostMatch(nextSave, {
    playerGoals,
    playerAssists,
    cleanSheet: opponentScore === 0,
    motm,
    rating: finalRating,
    hasRedCard,
    titleBonusPaid: euroTitleBonus,
  });
  nextSave = {
    ...spEuroPost.nextSave,
    lastMatch: spEuroPost.nextSave.lastMatch
      ? {
          ...spEuroPost.nextSave.lastMatch,
          sponsorReport: spEuroPost.report,
        }
      : null,
  };

  const euroInstrEval = evaluateManagerInstructionResult(
    nextSave,
    euroInstruction,
    {
      rating: finalRating,
      playerGoals,
      playerAssists,
      goalsConceded: opponentScore,
      teamScore,
      opponentScore,
      hasRedCard,
      tacticalReport: summary.tacticalReport,
      events: summary.events,
      ratingAlreadyAdjusted: summary.instructionRatingApplied,
    }
  );
  nextSave = {
    ...euroInstrEval.nextSave,
    lastMatch: euroInstrEval.nextSave.lastMatch
      ? {
          ...euroInstrEval.nextSave.lastMatch,
          managerInstructionResult: euroInstrEval.result,
        }
      : null,
  };

  nextSave = recordClubMatchPerformance(nextSave, club.id, {
    apps: 1,
    goals: playerGoals,
    assists: playerAssists,
    motm: motm ? 1 : 0,
    bigMatchPoint: wonMatch ? 1 : 0,
    titlesWon: wonEuropeanTitle ? 1 : 0,
  });

  nextSave = evaluateCareerMilestones(nextSave);
  nextSave = evaluatePlayerTraits(nextSave);
  nextSave = evaluateTransferMarketActivity(nextSave, {
    strongForm: finalRating >= 7.5 || wonEuropeanTitle || playerGoals >= 2,
    matchRating: finalRating,
    motm,
  });

  return syncLastMatchIntoHistory(nextSave);
}

// =====================================================================
// MARKET VALUE, END-OF-SEASON INDIVIDUAL AWARDS & BALLON D'OR SYSTEM
// =====================================================================

function hashAwardSeed(seedStr: string): () => number {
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

export function formatMarketValueEur(value: number): string {
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `€${m >= 100 ? m.toFixed(0) : m >= 10 ? m.toFixed(1) : m.toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `€${Math.round(value / 1_000)}K`;
  }
  return `€${value.toLocaleString()}`;
}

export function calculatePlayerMarketValueFromParts(
  player: PlayerProfile,
  leaguePrestige: number,
  totalWeeksInSeason = 34
): number {
  const ovr = clamp(player.ovr || 60, 45, 99);
  const baseValue = Math.pow(1.178, Math.max(0, ovr - 55)) * 220_000;

  let ageMultiplier = 1.0;
  if (player.age <= 20) {
    ageMultiplier = player.potential >= 86 ? 1.3 : 1.2;
  } else if (player.age === 21) {
    ageMultiplier = 1.18;
  } else if (player.age <= 24) {
    ageMultiplier = 1.12;
  } else if (player.age <= 27) {
    ageMultiplier = 1.06;
  } else if (player.age <= 29) {
    ageMultiplier = 0.96;
  } else if (player.age <= 32) {
    ageMultiplier = 0.78;
  } else {
    ageMultiplier = 0.56;
  }

  const leagueMult = 0.78 + (clamp(leaguePrestige, 40, 100) / 100) * 0.34;
  const repMult = 0.85 + (clamp(player.reputation ?? 40, 15, 100) / 100) * 0.36;
  const formContrib =
    (player.seasonGoals * 0.9 + player.seasonAssists * 0.7) /
    Math.max(12, totalWeeksInSeason);
  const formMult = 1 + Math.min(0.22, formContrib * 0.16);
  const awardBoostMult = 1 + Math.min(2.5, (player.marketValueBoostPct ?? 0) / 100);

  const raw = baseValue * ageMultiplier * leagueMult * repMult * formMult * awardBoostMult;
  if (raw >= 1_000_000) {
    return Math.round(raw / 50_000) * 50_000;
  }
  return Math.max(100_000, Math.round(raw / 10_000) * 10_000);
}

export function calculatePlayerMarketValue(save: CareerSave): number {
  const league = getLeagueById(save.contract.leagueId);
  return calculatePlayerMarketValueFromParts(
    save.player,
    league.prestige,
    save.totalWeeksInSeason || 34
  );
}

interface WorldStarTemplate {
  id: string;
  name: string;
  clubId: string;
  nationalityCode: string;
  position: Position;
  ovr: number;
  baseGoalRate: number;
  baseAssistRate: number;
}

const WORLD_BALLON_DOR_STARS: WorldStarTemplate[] = [
  { id: 'ws_mbappe', name: 'Kylian Mbappé', clubId: 'esp_t1_rma', nationalityCode: 'FRA', position: 'ST', ovr: 92, baseGoalRate: 1.0, baseAssistRate: 0.36 },
  { id: 'ws_vini', name: 'Vinícius Júnior', clubId: 'esp_t1_rma', nationalityCode: 'BRA', position: 'LW', ovr: 91, baseGoalRate: 0.74, baseAssistRate: 0.52 },
  { id: 'ws_bellingham', name: 'Jude Bellingham', clubId: 'esp_t1_rma', nationalityCode: 'ENG', position: 'CAM', ovr: 90, baseGoalRate: 0.58, baseAssistRate: 0.45 },
  { id: 'ws_yamal', name: 'Lamine Yamal', clubId: 'esp_t1_fcb', nationalityCode: 'ESP', position: 'RW', ovr: 89, baseGoalRate: 0.48, baseAssistRate: 0.62 },
  { id: 'ws_raphinha', name: 'Raphinha', clubId: 'esp_t1_fcb', nationalityCode: 'BRA', position: 'LW', ovr: 89, baseGoalRate: 0.66, baseAssistRate: 0.50 },
  { id: 'ws_rodri', name: 'Rodri Hernández', clubId: 'eng_t1_mci', nationalityCode: 'ESP', position: 'CDM', ovr: 91, baseGoalRate: 0.24, baseAssistRate: 0.42 },
  { id: 'ws_haaland', name: 'Erling Haaland', clubId: 'eng_t1_mci', nationalityCode: 'ENG', position: 'ST', ovr: 91, baseGoalRate: 1.04, baseAssistRate: 0.22 },
  { id: 'ws_salah', name: 'Mohamed Salah', clubId: 'eng_t1_liv', nationalityCode: 'EGY', position: 'RW', ovr: 90, baseGoalRate: 0.82, baseAssistRate: 0.54 },
  { id: 'ws_saka', name: 'Bukayo Saka', clubId: 'eng_t1_ars', nationalityCode: 'ENG', position: 'RW', ovr: 88, baseGoalRate: 0.52, baseAssistRate: 0.55 },
  { id: 'ws_palmer', name: 'Cole Palmer', clubId: 'eng_t1_che', nationalityCode: 'ENG', position: 'CAM', ovr: 88, baseGoalRate: 0.64, baseAssistRate: 0.48 },
  { id: 'ws_kane', name: 'Harry Kane', clubId: 'ger_t1_fcb', nationalityCode: 'ENG', position: 'ST', ovr: 90, baseGoalRate: 0.96, baseAssistRate: 0.34 },
  { id: 'ws_musiala', name: 'Jamal Musiala', clubId: 'ger_t1_fcb', nationalityCode: 'GER', position: 'CAM', ovr: 89, baseGoalRate: 0.54, baseAssistRate: 0.48 },
  { id: 'ws_wirtz', name: 'Florian Wirtz', clubId: 'ger_t1_b04', nationalityCode: 'GER', position: 'CAM', ovr: 89, baseGoalRate: 0.48, baseAssistRate: 0.58 },
  { id: 'ws_lautaro', name: 'Lautaro Martínez', clubId: 'ita_t1_int', nationalityCode: 'ARG', position: 'ST', ovr: 89, baseGoalRate: 0.80, baseAssistRate: 0.28 },
  { id: 'ws_dembele', name: 'Ousmane Dembélé', clubId: 'fra_t1_psg', nationalityCode: 'FRA', position: 'RW', ovr: 88, baseGoalRate: 0.62, baseAssistRate: 0.50 },
  { id: 'ws_messi', name: 'Lionel Messi', clubId: 'usa_t1_mia', nationalityCode: 'ARG', position: 'RW', ovr: 88, baseGoalRate: 0.72, baseAssistRate: 0.60 },
];

function buildLeagueSeasonCandidates(
  save: CareerSave,
  tickedPlayer: PlayerProfile,
  standings: LeagueStandingRow[],
  userLeagueRank: number,
  userAvgRating: number
): LeagueAwardCandidate[] {
  const league = getLeagueById(save.contract.leagueId);
  const userClubId = resolveClubId(save.contract.clubId);
  const totalWeeks = Math.max(12, save.totalWeeksInSeason || standings[0]?.played || 34);
  const candidates: LeagueAwardCandidate[] = [];
  const usedNames = new Set<string>([tickedPlayer.name.toLowerCase()]);

  // 1. User's own stats for the completed season
  candidates.push({
    playerId: 'user_player',
    playerName: tickedPlayer.name,
    clubId: userClubId,
    nationalityCode: tickedPlayer.nationalityCode,
    position: tickedPlayer.primaryPos,
    age: tickedPlayer.age,
    ovr: tickedPlayer.ovr,
    apps: tickedPlayer.seasonApps,
    goals: tickedPlayer.seasonGoals,
    assists: tickedPlayer.seasonAssists,
    motm: tickedPlayer.seasonMotm ?? 0,
    avgRating: Number(userAvgRating.toFixed(2)),
    leagueRank: userLeagueRank,
    awardScore: 0,
    isUser: true,
  });

  // 2. User's teammates (using actual clubSquad & remaining club goals in standings)
  const userRow = standings.find((r) => resolveClubId(r.clubId) === userClubId);
  const clubTotalGoals = Math.max(tickedPlayer.seasonGoals, userRow?.gf ?? totalWeeks * 1.4);
  const remainingGoals = Math.max(0, clubTotalGoals - tickedPlayer.seasonGoals);
  const matePool = (save.clubSquad ?? [])
    .filter((m) => m.position !== 'GK')
    .sort((a, b) => b.ovr - a.ovr || (b.isStarter ? 1 : 0) - (a.isStarter ? 1 : 0));

  const selectedMates = matePool.slice(0, 4);
  const mateRng = hashAwardSeed(`mates_${save.season}_${userClubId}`);
  let allocatedMateGoals = 0;
  selectedMates.forEach((mate, idx) => {
    usedNames.add(mate.name.toLowerCase());
    const isAtt = mate.position === 'ST' || mate.position === 'LW' || mate.position === 'RW';
    const isMid = mate.position === 'CAM' || mate.position === 'CM';
    const rawShare = isAtt ? 0.34 - idx * 0.05 : isMid ? 0.22 : 0.1;
    const g =
      idx === selectedMates.length - 1
        ? Math.max(1, Math.min(remainingGoals - allocatedMateGoals, Math.round(remainingGoals * rawShare)))
        : Math.max(1, Math.round(remainingGoals * rawShare * (0.85 + mateRng() * 0.3)));
    allocatedMateGoals += g;
    const a = Math.max(
      1,
      Math.round((isMid ? 0.26 : isAtt ? 0.16 : 0.1) * clubTotalGoals * (0.78 + mateRng() * 0.4))
    );
    const apps = Math.min(totalWeeks, Math.max(18, Math.round(totalWeeks * (mate.isStarter ? 0.88 : 0.62) - mateRng() * 3)));
    const avgRat = clamp(
      Number((6.75 + (g * 0.025 + a * 0.022) + (10 - Math.min(10, userLeagueRank)) * 0.03 + (mate.ovr - 70) * 0.014).toFixed(2)),
      6.4,
      8.15
    );
    candidates.push({
      playerId: mate.id,
      playerName: mate.name,
      clubId: userClubId,
      nationalityCode: mate.nationalityCode,
      position: mate.position,
      age: mate.age,
      ovr: mate.ovr,
      apps,
      goals: Math.max(0, Math.min(remainingGoals, g)),
      assists: a,
      motm: Math.max(0, Math.round((g + a) / 7)),
      avgRating: avgRat,
      leagueRank: userLeagueRank,
      awardScore: 0,
      isUser: false,
    });
  });

  // 3. Rival clubs across the league grounded to their actual standings row (gf, won, rank)
  const rolesBlueprint: { position: Position; ageMin: number; ageMax: number; goalShare: number; assistShare: number }[] = [
    { position: 'ST', ageMin: 22, ageMax: 30, goalShare: 0.35, assistShare: 0.13 },
    { position: 'CAM', ageMin: 22, ageMax: 29, goalShare: 0.17, assistShare: 0.28 },
    { position: 'LW', ageMin: 21, ageMax: 28, goalShare: 0.22, assistShare: 0.2 },
    { position: 'CM', ageMin: 18, ageMax: 21, goalShare: 0.12, assistShare: 0.17 },
  ];

  standings.forEach((row, idx) => {
    const clubId = resolveClubId(row.clubId);
    if (clubId === userClubId) return;
    const club = getClubById(clubId);
    const rank = idx + 1;
    const teamGf = Math.max(18, row.gf || Math.round(totalWeeks * (1.55 - rank * 0.035)));
    const rng = hashAwardSeed(`league_award_${save.season}_${league.id}_${clubId}`);
    const winRatio = row.played > 0 ? row.won / row.played : 0.45;

    rolesBlueprint.forEach((bp, roleIdx) => {
      let picked = pickLocalizedPlayerName(
        league.countryCode,
        league.continent,
        `${save.season}_${clubId}_${roleIdx}`,
        {
          position: bp.position,
          avoidNames: usedNames,
          avoidExactTokensOf: [tickedPlayer.name],
          clubId,
        }
      );
      if (usedNames.has(picked.name.toLowerCase())) {
        picked = pickLocalizedPlayerName(
          league.countryCode,
          league.continent,
          `${save.season}_${clubId}_${roleIdx}_alt`,
          {
            position: bp.position,
            avoidNames: usedNames,
            avoidExactTokensOf: [tickedPlayer.name],
            clubId,
          }
        );
      }
      usedNames.add(picked.name.toLowerCase());

      // Ensure realistic mix of U21 attackers/wingers too for Golden Boy competition
      const age =
        roleIdx === 3
          ? 18 + Math.floor(rng() * 4) // strictly 18..21
          : roleIdx === 2 && rng() < 0.4
          ? 19 + Math.floor(rng() * 3) // 19..21 young winger
          : bp.ageMin + Math.floor(rng() * (bp.ageMax - bp.ageMin + 1));

      const clubBaseline = getClubBaselineStarterOvr(club.prestige);
      const ovr = clamp(
        Math.round(clubBaseline + (roleIdx === 0 ? 3 : roleIdx === 3 ? -3 : 0.5) + (rng() - 0.45) * 5),
        52,
        91
      );
      const formSpike = rank <= 3 ? 1.08 + rng() * 0.18 : 0.85 + rng() * 0.3;
      const goals = Math.max(1, Math.round(teamGf * bp.goalShare * formSpike));
      const assists = Math.max(1, Math.round(teamGf * bp.assistShare * (0.85 + rng() * 0.34)));
      const apps = clamp(
        Math.round(totalWeeks * (roleIdx === 3 ? 0.72 + rng() * 0.24 : 0.84 + rng() * 0.14)),
        Math.min(18, totalWeeks),
        totalWeeks
      );
      const avgRating = clamp(
        Number(
          (
            6.62 +
            winRatio * 0.46 +
            (goals / apps) * 0.92 +
            (assists / apps) * 0.75 +
            Math.max(0, 5 - rank) * 0.04 +
            rng() * 0.18
          ).toFixed(2)
        ),
        6.35,
        8.28
      );
      const motm = Math.max(0, Math.min(11, Math.round((goals * 0.45 + assists * 0.3 + winRatio * 4) / 3)));

      candidates.push({
        playerId: `${clubId}_p${roleIdx}`,
        playerName: picked.name,
        clubId,
        nationalityCode: picked.nationalityCode,
        position: roleIdx === 3 && rng() < 0.5 ? 'RW' : bp.position,
        age,
        ovr,
        apps,
        goals,
        assists,
        motm,
        avgRating,
        leagueRank: rank,
        awardScore: 0,
        isUser: false,
      });
    });
  });

  return candidates;
}

function buildLeagueAwardWinner(
  awardId: Exclude<IndividualAwardId, 'ballon_dor'>,
  titleTh: string,
  titleEn: string,
  subtitleTh: string,
  scoredCandidates: LeagueAwardCandidate[],
  userEligibility: { eligible: boolean; ineligibleReason?: string; statsLine: string }
): LeagueAwardWinner {
  const sorted = [...scoredCandidates].sort((a, b) => b.awardScore - a.awardScore);
  const winner = sorted[0];
  const runnersUp = sorted.slice(1, 4);
  const userIdx = sorted.findIndex((c) => c.isUser);
  return {
    awardId,
    titleTh,
    titleEn,
    subtitleTh,
    winner,
    runnersUp,
    userRank: userIdx >= 0 ? userIdx + 1 : null,
    userEligible: userEligibility.eligible,
    userIneligibleReason: userEligibility.ineligibleReason,
    userStatsLine: userEligibility.statsLine,
  };
}

function getClubStandingsFinish(
  standingsByLeague: Record<string, LeagueStandingRow[]>,
  clubId: string
): { rank: number; gf: number; played: number; wonTitle: boolean } {
  const resolved = resolveClubId(clubId);
  const club = getClubById(resolved);
  const rows = standingsByLeague[club.leagueId] || [];
  const idx = rows.findIndex((r) => resolveClubId(r.clubId) === resolved);
  const row = idx >= 0 ? rows[idx] : rows[0];
  return {
    rank: idx >= 0 ? idx + 1 : 4,
    gf: row?.gf ?? 58,
    played: row?.played ?? 34,
    wonTitle: idx === 0,
  };
}

function getEuroTournamentStageBonus(
  euroComp: EuropeanTournamentState | undefined,
  clubId: string,
  isChampionsCup: boolean
): { scoreBonus: number; label: string } {
  if (!euroComp) return { scoreBonus: 0, label: '' };
  const resolved = resolveClubId(clubId);
  const scale = isChampionsCup ? 1.0 : 0.58;
  if (euroComp.championClubId && resolveClubId(euroComp.championClubId) === resolved) {
    return {
      scoreBonus: Math.round(38 * scale),
      label: isChampionsCup ? 'แชมป์ Champions Cup' : 'แชมป์ Europa Cup',
    };
  }
  const finalMatch = euroComp.knockout?.final;
  if (
    (euroComp.runnerUpClubId && resolveClubId(euroComp.runnerUpClubId) === resolved) ||
    (finalMatch &&
      (resolveClubId(finalMatch.homeClubId) === resolved ||
        resolveClubId(finalMatch.awayClubId) === resolved))
  ) {
    return {
      scoreBonus: Math.round(23 * scale),
      label: isChampionsCup ? 'รองแชมป์ Champions Cup' : 'รองแชมป์ Europa Cup',
    };
  }
  const sfMatch = (euroComp.knockout?.sf ?? []).find(
    (m) =>
      resolveClubId(m.homeClubId) === resolved || resolveClubId(m.awayClubId) === resolved
  );
  if (sfMatch) {
    return {
      scoreBonus: Math.round(14 * scale),
      label: isChampionsCup ? 'รอบรองฯ Champions Cup' : 'รอบรองฯ Europa Cup',
    };
  }
  if (tournamentContainsClub(euroComp, resolved)) {
    return {
      scoreBonus: Math.round(6 * scale),
      label: isChampionsCup ? 'เล่น Champions Cup' : 'เล่น Europa Cup',
    };
  }
  return { scoreBonus: 0, label: '' };
}

function buildSeasonAwardsCeremony(params: {
  save: CareerSave;
  tickedPlayer: PlayerProfile;
  standings: LeagueStandingRow[];
  finishedEuro: { championsCup: EuropeanTournamentState; europaCup: EuropeanTournamentState };
  leagueRank: number;
  wonTitle: boolean;
  seasonAvgRating: number;
}): SeasonAwardsCeremony {
  const {
    save,
    tickedPlayer,
    standings,
    finishedEuro,
    leagueRank,
    wonTitle,
    seasonAvgRating,
  } = params;
  const league = getLeagueById(save.contract.leagueId);
  const userClubId = resolveClubId(save.contract.clubId);
  const totalWeeks = Math.max(12, save.totalWeeksInSeason || 34);
  const minPotsApps = Math.max(8, Math.floor(totalWeeks * 0.35));
  const minGoldenBoyApps = Math.max(6, Math.floor(totalWeeks * 0.25));

  const candidates = buildLeagueSeasonCandidates(
    save,
    tickedPlayer,
    standings,
    leagueRank,
    seasonAvgRating
  );

  // 1. Golden Boot (Top Goalscorer)
  const goldenBootScored = candidates.map((c) => ({
    ...c,
    awardScore: c.goals * 1000 + c.assists * 10 + c.avgRating - c.apps * 0.01,
  }));
  const goldenBoot = buildLeagueAwardWinner(
    'golden_boot',
    'รางวัลดาวซัลโว (Golden Boot)',
    'Golden Boot',
    'ผู้ทำประตูสูงสุดประจำฤดูกาลในลีก',
    goldenBootScored,
    {
      eligible: tickedPlayer.seasonApps > 0,
      statsLine: `${tickedPlayer.seasonGoals} ประตู (${tickedPlayer.seasonApps} นัด)`,
    }
  );

  // 2. Playmaker Award (Top Assists)
  const playmakerScored = candidates.map((c) => ({
    ...c,
    awardScore: c.assists * 1000 + c.avgRating * 10 + c.goals,
  }));
  const playmaker = buildLeagueAwardWinner(
    'playmaker',
    'รางวัลจอมแอสซิสต์ (Playmaker Award)',
    'Playmaker Award',
    'ผู้ทำแอสซิสต์สูงสุดประจำฤดูกาลในลีก',
    playmakerScored,
    {
      eligible: tickedPlayer.seasonApps > 0,
      statsLine: `${tickedPlayer.seasonAssists} แอสซิสต์ (${tickedPlayer.seasonApps} นัด)`,
    }
  );

  // 3. League Player of the Season (Rating + Goals + Assists + Team Standing)
  const potsPool = candidates.filter((c) => c.apps >= minPotsApps);
  const effectivePotsPool = potsPool.length > 0 ? potsPool : candidates;
  const potsScored = effectivePotsPool.map((c) => {
    const rankBonus = Math.max(0, 15 - c.leagueRank * 1.35);
    const score =
      c.avgRating * 10.5 +
      c.goals * 1.45 +
      c.assists * 1.25 +
      c.motm * 1.15 +
      rankBonus;
    return { ...c, awardScore: Number(score.toFixed(2)) };
  });
  const potsEligible = tickedPlayer.seasonApps >= minPotsApps && seasonAvgRating > 0;
  const playerOfSeason = buildLeagueAwardWinner(
    'league_pots',
    'รางวัลนักเตะยอดเยี่ยมประจำลีก',
    'League Player of the Season',
    'คำนวณจากเรตติ้งเฉลี่ย ประตู แอสซิสต์ และอันดับทีม',
    potsScored,
    {
      eligible: potsEligible,
      ineligibleReason: potsEligible
        ? undefined
        : `ต้องลงสนามอย่างน้อย ${minPotsApps} นัด (คุณลง ${tickedPlayer.seasonApps} นัด)`,
      statsLine: `เรต ${seasonAvgRating > 0 ? seasonAvgRating.toFixed(2) : '-'} · ${tickedPlayer.seasonGoals}G ${tickedPlayer.seasonAssists}A · ทีมอันดับ #${leagueRank}`,
    }
  );

  // 4. Golden Boy (U21 Best Performer)
  const u21EligiblePool = candidates.filter((c) => c.age <= 21 && c.apps >= minGoldenBoyApps);
  const fallbackU21 =
    u21EligiblePool.length > 0
      ? u21EligiblePool
      : candidates.filter((c) => c.age <= 21);
  const finalGoldenBoyPool = fallbackU21.length > 0 ? fallbackU21 : candidates.slice(0, 5);
  const goldenBoyScored = finalGoldenBoyPool.map((c) => {
    const rankBonus = Math.max(0, 10 - c.leagueRank * 0.9);
    const score =
      c.avgRating * 9.5 +
      c.goals * 1.35 +
      c.assists * 1.25 +
      Math.max(0, c.ovr - 62) * 0.45 +
      rankBonus;
    return { ...c, awardScore: Number(score.toFixed(2)) };
  });
  const userIsU21 = tickedPlayer.age <= 21;
  const userGbEligible = userIsU21 && tickedPlayer.seasonApps >= minGoldenBoyApps;
  const goldenBoy = buildLeagueAwardWinner(
    'golden_boy',
    'รางวัลนักเตะดาวรุ่งยอดเยี่ยม (Golden Boy)',
    'Golden Boy',
    'นักเตะอายุไม่เกิน 21 ปี ที่ผลงานยอดเยี่ยมที่สุดในลีก',
    goldenBoyScored,
    {
      eligible: userGbEligible,
      ineligibleReason: !userIsU21
        ? `คุณอายุ ${tickedPlayer.age} ปี (เกินเกณฑ์ไม่เกิน 21 ปี)`
        : !userGbEligible
        ? `ต้องลงสนามอย่างน้อย ${minGoldenBoyApps} นัด`
        : undefined,
      statsLine: userIsU21
        ? `อายุ ${tickedPlayer.age} ปี · เรต ${seasonAvgRating > 0 ? seasonAvgRating.toFixed(2) : '-'} · ${tickedPlayer.seasonGoals}G ${tickedPlayer.seasonAssists}A`
        : `อายุ ${tickedPlayer.age} ปี (พ้นเกณฑ์ U21)`,
    }
  );

  const userWonAwardIds: IndividualAwardId[] = [];
  if (goldenBoot.winner.isUser) userWonAwardIds.push('golden_boot');
  if (playmaker.winner.isUser) userWonAwardIds.push('playmaker');
  if (playerOfSeason.winner.isUser) userWonAwardIds.push('league_pots');
  if (goldenBoy.winner.isUser) userWonAwardIds.push('golden_boy');

  // 5. World Best / Ballon d'Or Top 10
  const worldPoolEntries: (BallonDorNominee & { rawScore: number })[] = WORLD_BALLON_DOR_STARS
    .filter((star) => star.name.toLowerCase() !== tickedPlayer.name.toLowerCase())
    .map((star) => {
      const club = getClubById(star.clubId);
      const starLeague = getLeagueById(club.leagueId);
      const rng = hashAwardSeed(`bd_${save.season}_${star.id}`);
      const finish = getClubStandingsFinish(save.standingsByLeague, star.clubId);
      const champProgress = getEuroTournamentStageBonus(finishedEuro.championsCup, star.clubId, true);
      const europaProgress = getEuroTournamentStageBonus(finishedEuro.europaCup, star.clubId, false);
      const euroBonus = Math.max(champProgress.scoreBonus, europaProgress.scoreBonus);
      const euroLabel = champProgress.scoreBonus >= europaProgress.scoreBonus ? champProgress.label : europaProgress.label;

      const leagueMatches = Math.max(26, finish.played || 34);
      const formFactor = 0.8 + rng() * 0.42;
      const goals = Math.max(
        6,
        Math.round(leagueMatches * star.baseGoalRate * 0.72 * formFactor + (finish.wonTitle ? 4 : 0))
      );
      const assists = Math.max(
        4,
        Math.round(leagueMatches * star.baseAssistRate * 0.68 * (0.85 + rng() * 0.35))
      );
      const avgRat = clamp(
        Number(
          (
            7.22 +
            (star.ovr - 86) * 0.08 +
            (finish.wonTitle ? 0.22 : 0) +
            (euroBonus >= 20 ? 0.24 : 0) +
            rng() * 0.28
          ).toFixed(2)
        ),
        7.05,
        8.55
      );

      const leagueWeight =
        starLeague.prestige >= 85 ? 1.0 : starLeague.prestige >= 76 ? 0.78 : 0.68;
      const titleTags: string[] = [];
      if (finish.wonTitle) titleTags.push(`แชมป์ ${starLeague.name}`);
      if (euroLabel) titleTags.push(euroLabel);
      if (titleTags.length === 0) titleTags.push(`อันดับ #${finish.rank} ${starLeague.name}`);

      const rawScore =
        star.ovr * 1.15 +
        (goals * 1.9 + assists * 1.55) * leagueWeight +
        (avgRat - 6.7) * 28 * leagueWeight +
        (finish.wonTitle ? 17 * leagueWeight : Math.max(0, 8 - finish.rank * 1.5) * leagueWeight) +
        euroBonus +
        rng() * 11;

      return {
        rank: 0,
        playerId: star.id,
        playerName: star.name,
        clubId: star.clubId,
        leagueId: club.leagueId,
        nationalityCode: star.nationalityCode,
        position: star.position,
        ovr: star.ovr,
        seasonGoals: goals,
        seasonAssists: assists,
        avgRating: avgRat,
        trophiesSummary: titleTags.slice(0, 2).join(' · '),
        votePoints: 0,
        voteSharePct: 0,
        isUser: false,
        rawScore,
      };
    });

  // Compute user's World Ballon d'Or score using League prestige, stats, European cups & National Team!
  const userLeagueWeight =
    league.prestige >= 85
      ? 1.0
      : league.prestige >= 76
      ? 0.8
      : league.tier === 1
      ? 0.62
      : 0.42;

  const userChampProgress = getEuroTournamentStageBonus(finishedEuro.championsCup, userClubId, true);
  const userEuropaProgress = getEuroTournamentStageBonus(finishedEuro.europaCup, userClubId, false);
  const userEuroHonor = (tickedPlayer.europeanCareer?.honorsHistory ?? []).find(
    (h) => h.season === save.season
  );
  const userEuroStageBonus = Math.max(userChampProgress.scoreBonus, userEuropaProgress.scoreBonus);
  const userEuroGoals = userEuroHonor?.goals ?? 0;
  const userEuroAssists = userEuroHonor?.assists ?? 0;

  const userIntlHonors = (tickedPlayer.intlCareer?.honorsHistory ?? []).filter(
    (h) => h.season === save.season
  );
  let userIntlBonus = 0;
  const userHonorTags: string[] = [];
  if (wonTitle) userHonorTags.push(`แชมป์ ${league.name}`);
  if (userWonAwardIds.includes('league_pots')) userHonorTags.push('MVP ลีก');
  if (userWonAwardIds.includes('golden_boot')) userHonorTags.push('ดาวซัลโวลีก');

  if (userChampProgress.label || userEuropaProgress.label) {
    userHonorTags.push(
      userChampProgress.scoreBonus >= userEuropaProgress.scoreBonus
        ? userChampProgress.label
        : userEuropaProgress.label
    );
  }
  userIntlHonors.forEach((ih) => {
    const isWc = ih.tournamentId === 'world_cup';
    if (ih.wonTitle) {
      userIntlBonus += isWc ? 44 : 26;
      userHonorTags.push(`แชมป์ ${ih.tournamentNameTh}`);
    } else {
      userIntlBonus += isWc ? 14 : 7;
    }
    userIntlBonus += ih.goalsInTournament * 1.8 + ih.assistsInTournament * 1.3;
  });

  if (userHonorTags.length === 0) {
    userHonorTags.push(`อันดับ #${leagueRank} ${league.name}`);
  }

  const userRawScore =
    tickedPlayer.ovr * 1.15 +
    (tickedPlayer.seasonGoals * 2.05 + tickedPlayer.seasonAssists * 1.65) * userLeagueWeight +
    (seasonAvgRating >= 6.8 ? (seasonAvgRating - 6.65) * 28 * userLeagueWeight : 0) +
    (tickedPlayer.seasonMotm ?? 0) * 1.35 * userLeagueWeight +
    (wonTitle ? 18 * userLeagueWeight : Math.max(0, 7 - leagueRank * 1.2) * userLeagueWeight) +
    (userWonAwardIds.length * 7.5 * userLeagueWeight) +
    userEuroStageBonus +
    userEuroGoals * 2.2 +
    userEuroAssists * 1.5 +
    userIntlBonus +
    (tickedPlayer.reputation ?? 40) * 0.22;

  const userBallonEntry: BallonDorNominee & { rawScore: number } = {
    rank: 0,
    playerId: 'user_player',
    playerName: tickedPlayer.name,
    clubId: userClubId,
    leagueId: league.id,
    nationalityCode: tickedPlayer.nationalityCode,
    position: tickedPlayer.primaryPos,
    ovr: tickedPlayer.ovr,
    seasonGoals: tickedPlayer.seasonGoals + userEuroGoals,
    seasonAssists: tickedPlayer.seasonAssists + userEuroAssists,
    avgRating: Number((seasonAvgRating > 0 ? seasonAvgRating : 6.5).toFixed(2)),
    trophiesSummary: userHonorTags.slice(0, 2).join(' · '),
    votePoints: 0,
    voteSharePct: 0,
    isUser: true,
    rawScore: Number(userRawScore.toFixed(2)),
  };

  const fullRanking = [...worldPoolEntries, userBallonEntry].sort(
    (a, b) => b.rawScore - a.rawScore
  );

  // Convert rawScores into realistic Ballon d'Or voting points & Top 10 percentage share
  const top10Slice = fullRanking.slice(0, 10);
  const minRef = Math.max(60, (top10Slice[top10Slice.length - 1]?.rawScore ?? 100) * 0.72);
  const weightedTop10 = top10Slice.map((n) => Math.max(10, Math.pow(Math.max(1, n.rawScore - minRef), 1.35)));
  const totalWeightTop10 = weightedTop10.reduce((a, b) => a + b, 0) || 1;
  const totalBallonPointsPool = 2350;

  const ballonDorTop10: BallonDorNominee[] = top10Slice.map((n, idx) => {
    const share = (weightedTop10[idx] / totalWeightTop10) * 100;
    const voteSharePct = Number(share.toFixed(1));
    const votePoints = Math.max(25, Math.round((share / 100) * totalBallonPointsPool));
    return {
      rank: idx + 1,
      playerId: n.playerId,
      playerName: n.playerName,
      clubId: n.clubId,
      leagueId: n.leagueId,
      nationalityCode: n.nationalityCode,
      position: n.position,
      ovr: n.ovr,
      seasonGoals: n.seasonGoals,
      seasonAssists: n.seasonAssists,
      avgRating: n.avgRating,
      trophiesSummary: n.trophiesSummary,
      votePoints,
      voteSharePct,
      isUser: n.isUser,
    };
  });

  const userRankIdx = fullRanking.findIndex((n) => n.isUser);
  const userBallonDorRank = userRankIdx >= 0 ? userRankIdx + 1 : fullRanking.length;
  const userTop10Entry = ballonDorTop10.find((n) => n.isUser);
  const userMadeBallonDorTop10 = Boolean(userTop10Entry);
  const userBallonDorPodium = userBallonDorRank <= 3;

  if (userBallonDorRank === 1) {
    userWonAwardIds.push('ballon_dor');
  }

  const userBallonDorPoints = userTop10Entry
    ? userTop10Entry.votePoints
    : Math.max(2, Math.round(Math.max(2, 26 - userBallonDorRank)));
  const userBallonDorVoteSharePct = userTop10Entry
    ? userTop10Entry.voteSharePct
    : Number(Math.max(0.1, (userBallonDorPoints / totalBallonPointsPool) * 100).toFixed(1));

  let userBallonDorNote = '';
  if (userBallonDorRank === 1) {
    userBallonDorNote = 'คว้ารางวัล Ballon d’Or! คุณถูกจารึกชื่อเป็นนักเตะยอดเยี่ยมอันดับ 1 ของโลกประจำปี';
  } else if (userBallonDorRank <= 3) {
    userBallonDorNote = `ขึ้นโพเดียม Ballon d’Or อันดับ #${userBallonDorRank} ของโลก!`;
  } else if (userMadeBallonDorTop10) {
    userBallonDorNote = `ติดโผ Top 10 Ballon d’Or ในอันดับ #${userBallonDorRank} ของโลก`;
  } else if (league.prestige < 82) {
    userBallonDorNote = `อยู่อันดับ #${userBallonDorRank} ของโลก — ย้ายสู่ลีกใหญ่ยุโรปหรือคว้าถ้วยยุโรป/ทีมชาติเพื่อลุ้น Top 10 Ballon d’Or`;
  } else {
    userBallonDorNote = `อยู่อันดับ #${userBallonDorRank} ของโลก — เพิ่มผลงานประตู แอสซิสต์ และแชมป์ถ้วยใหญ่เพื่อเบียดเข้า Top 10`;
  }

  // Reputation & Market Value rewards calculation
  let reputationGained = 0;
  let marketValueBoostPctGained = 0;
  if (userWonAwardIds.includes('golden_boot')) {
    reputationGained += 5;
    marketValueBoostPctGained += 12;
  }
  if (userWonAwardIds.includes('playmaker')) {
    reputationGained += 4;
    marketValueBoostPctGained += 10;
  }
  if (userWonAwardIds.includes('league_pots')) {
    reputationGained += 7;
    marketValueBoostPctGained += 18;
  }
  if (userWonAwardIds.includes('golden_boy')) {
    reputationGained += 6;
    marketValueBoostPctGained += 20;
  }
  if (userBallonDorRank === 1) {
    reputationGained += 14;
    marketValueBoostPctGained += 35;
  } else if (userBallonDorPodium) {
    reputationGained += 6;
    marketValueBoostPctGained += 18;
  } else if (userMadeBallonDorTop10) {
    reputationGained += 3;
    marketValueBoostPctGained += 8;
  }

  const repEval = applyReputationChange({ ...save, player: tickedPlayer }, reputationGained);
  const reputationBefore = tickedPlayer.reputation ?? 40;
  const reputationAfter = repEval.repAfter;
  const appliedReputationGained = repEval.appliedDelta;
  const marketValueBefore = calculatePlayerMarketValueFromParts(
    tickedPlayer,
    league.prestige,
    totalWeeks
  );
  const projectedPlayerAfter: PlayerProfile = {
    ...tickedPlayer,
    reputation: reputationAfter,
    marketValueBoostPct: (tickedPlayer.marketValueBoostPct ?? 0) + marketValueBoostPctGained,
  };
  const marketValueAfter = calculatePlayerMarketValueFromParts(
    projectedPlayerAfter,
    league.prestige,
    totalWeeks
  );

  return {
    id: `ceremony_s${save.season}_${league.id}`,
    season: save.season,
    leagueId: league.id,
    leagueName: league.name,
    userClubId,
    userAgeInSeason: tickedPlayer.age,
    userApps: tickedPlayer.seasonApps,
    userGoals: tickedPlayer.seasonGoals,
    userAssists: tickedPlayer.seasonAssists,
    userAvgRating: Number(seasonAvgRating.toFixed(2)),
    userLeagueRank: leagueRank,
    userWonLeagueTitle: wonTitle,
    goldenBoot,
    playmaker,
    playerOfSeason,
    goldenBoy,
    ballonDorTop10,
    userBallonDorRank,
    userBallonDorPoints,
    userBallonDorVoteSharePct,
    userBallonDorNote,
    userWonAwardIds,
    userMadeBallonDorTop10,
    userBallonDorPodium,
    reputationGained: appliedReputationGained,
    marketValueBoostPctGained,
    reputationBefore,
    reputationAfter,
    marketValueBefore,
    marketValueAfter,
    claimed: false,
  };
}

export function claimSeasonAwardsCeremony(save: CareerSave): CareerSave {
  const ceremony = save.pendingAwardsCeremony;
  if (!ceremony) return save;

  const existingAwards = Array.isArray(save.player.individualAwards)
    ? [...save.player.individualAwards]
    : [];
  const newAwardRecords: IndividualAwardRecord[] = [];
  const newLogs: CareerLogEntry[] = [];

  const pushAward = (
    awardId: IndividualAwardId,
    titleTh: string,
    titleEn: string,
    statSummary: string,
    repBonus: number,
    mvBoostPct: number,
    extra?: { ballonDorRank?: number; voteSharePct?: number }
  ) => {
    const recordId = `awd_s${ceremony.season}_${awardId}`;
    if (existingAwards.some((a) => a.id === recordId)) return;
    newAwardRecords.push({
      id: recordId,
      season: ceremony.season,
      awardId,
      titleTh,
      titleEn,
      clubId: ceremony.userClubId,
      leagueId: ceremony.leagueId,
      statSummary,
      reputationBonus: repBonus,
      marketValueBoostPct: mvBoostPct,
      ballonDorRank: extra?.ballonDorRank,
      voteSharePct: extra?.voteSharePct,
    });
    newLogs.push({
      id: `log_${recordId}_${Date.now()}`,
      season: ceremony.season,
      week: save.week,
      type: 'TROPHY',
      text: `คว้ารางวัล ${titleTh} ฤดูกาลที่ ${ceremony.season} (${statSummary})! ชื่อเสียง +${repBonus}, มูลค่าตลาด +${mvBoostPct}%`,
    });
  };

  if (ceremony.userWonAwardIds.includes('golden_boot')) {
    pushAward(
      'golden_boot',
      'รางวัลดาวซัลโว (Golden Boot)',
      'Golden Boot',
      `${ceremony.userGoals} ประตูใน ${ceremony.leagueName}`,
      5,
      12
    );
  }
  if (ceremony.userWonAwardIds.includes('playmaker')) {
    pushAward(
      'playmaker',
      'รางวัลจอมแอสซิสต์ (Playmaker Award)',
      'Playmaker Award',
      `${ceremony.userAssists} แอสซิสต์ใน ${ceremony.leagueName}`,
      4,
      10
    );
  }
  if (ceremony.userWonAwardIds.includes('league_pots')) {
    pushAward(
      'league_pots',
      'นักเตะยอดเยี่ยมประจำลีก',
      'League Player of the Season',
      `เรต ${ceremony.userAvgRating.toFixed(2)} · ${ceremony.userGoals}G ${ceremony.userAssists}A`,
      7,
      18
    );
  }
  if (ceremony.userWonAwardIds.includes('golden_boy')) {
    pushAward(
      'golden_boy',
      'ดาวรุ่งยอดเยี่ยม (Golden Boy)',
      'Golden Boy',
      `U21 (อายุ ${ceremony.userAgeInSeason}) · เรต ${ceremony.userAvgRating.toFixed(2)}`,
      6,
      20
    );
  }
  if (ceremony.userWonAwardIds.includes('ballon_dor')) {
    pushAward(
      'ballon_dor',
      'บัลลงดอร์ (Ballon d’Or)',
      "Ballon d'Or Winner",
      `อันดับ #1 ของโลก (${ceremony.userBallonDorPoints} คะแนน · ${ceremony.userBallonDorVoteSharePct}%)`,
      14,
      35,
      {
        ballonDorRank: 1,
        voteSharePct: ceremony.userBallonDorVoteSharePct,
      }
    );
  } else if (ceremony.userMadeBallonDorTop10 && ceremony.userBallonDorRank > 1) {
    newLogs.push({
      id: `log_bd_top10_s${ceremony.season}_${Date.now()}`,
      season: ceremony.season,
      week: save.week,
      type: 'TROPHY',
      text: `ติดโผ Top 10 Ballon d’Or ฤดูกาลที่ ${ceremony.season} ในอันดับ #${ceremony.userBallonDorRank} (${ceremony.userBallonDorPoints} คะแนน)`,
    });
  }

  const nextRep = applyReputationChange(save, ceremony.reputationGained).repAfter;
  const nextMvBoost =
    (save.player.marketValueBoostPct ?? 0) + ceremony.marketValueBoostPctGained;
  const claimedCeremony: SeasonAwardsCeremony = {
    ...ceremony,
    claimed: true,
  };
  const prevHistory = Array.isArray(save.awardCeremonyHistory)
    ? save.awardCeremonyHistory.filter((h) => h.id !== ceremony.id)
    : [];

  const nextSave: CareerSave = {
    ...save,
    player: {
      ...save.player,
      reputation: nextRep,
      marketValueBoostPct: nextMvBoost,
      careerTrophies:
        save.player.careerTrophies +
        (ceremony.userWonAwardIds.includes('ballon_dor') ? 1 : 0),
      individualAwards: [...newAwardRecords, ...existingAwards],
    },
    contract: {
      ...save.contract,
      releaseClause:
        ceremony.marketValueBoostPctGained > 0
          ? Math.round(
              (save.contract.releaseClause *
                (1 + ceremony.marketValueBoostPctGained / 160)) /
                1000
            ) * 1000
          : save.contract.releaseClause,
    },
    pendingAwardsCeremony: null,
    awardCeremonyHistory: [claimedCeremony, ...prevHistory],
    careerLogs: [...newLogs, ...save.careerLogs].slice(0, 60),
  };

  const evaluated = evaluateCareerMilestones(nextSave);
  if (evaluated.pendingRetirement) {
    return finalizeCareerRetirement(evaluated);
  }
  return evaluated;
}

export function generateCareerRival(
  player: Pick<
    PlayerProfile,
    'name' | 'primaryPos' | 'age' | 'ovr' | 'potential' | 'careerApps' | 'seasonApps'
  >,
  contract: Pick<Contract, 'clubId' | 'leagueId'>,
  season = 1
): CareerRival {
  const userClub = getClubById(resolveClubId(contract.clubId));
  const sameLeagueCandidates = getClubsInLeague(userClub.leagueId).filter(
    (c) => c.id !== userClub.id
  );
  const closePrestigePool = sameLeagueCandidates.filter(
    (c) => Math.abs(c.prestige - userClub.prestige) <= 8
  );
  const clubPool = closePrestigePool.length > 0 ? closePrestigePool : sameLeagueCandidates;
  const fallbackPool = CLUBS.filter((c) => c.id !== userClub.id);
  const pickedPool = clubPool.length > 0 ? clubPool : fallbackPool;
  const rivalClub =
    pickedPool[Math.floor(Math.random() * pickedPool.length)] ?? userClub;
  const rivalLeague = getLeagueById(rivalClub.leagueId);

  let pickedIdentity = pickLocalizedPlayerName(
    rivalLeague.countryCode,
    rivalLeague.continent,
    `career_rival_${player.name}_${rivalClub.id}_s${season}`,
    {
      position: player.primaryPos,
      avoidNames: [player.name],
      avoidExactTokensOf: [player.name],
      clubId: rivalClub.id,
    }
  );
  if (pickedIdentity.name.trim().toLowerCase() === player.name.trim().toLowerCase()) {
    pickedIdentity = pickLocalizedPlayerName(
      rivalLeague.countryCode,
      rivalLeague.continent,
      `career_rival_alt_${player.name}_${rivalClub.id}_${Date.now()}`,
      {
        position: player.primaryPos,
        avoidNames: [player.name],
        avoidExactTokensOf: [player.name],
        clubId: rivalClub.id,
      }
    );
  }

  const ovrOffset = Math.random() < 0.55 ? 1 : -1;
  const rivalOvr = clamp(player.ovr + ovrOffset, 54, 91);
  const rivalPot = clamp(
    Math.max(player.potential - 1, rivalOvr + 9),
    82,
    95
  );

  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(player.primaryPos);
  const isMid = ['CM', 'CDM'].includes(player.primaryPos);
  const isGk = player.primaryPos === 'GK';

  const gRate = isAtk ? 0.44 : isMid ? 0.16 : isGk ? 0 : 0.04;
  const aRate = isAtk ? 0.21 : isMid ? 0.28 : isGk ? 0.01 : 0.09;

  const seededSeasonApps = Math.max(0, player.seasonApps || 0);
  const seededSeasonGoals = Math.round(seededSeasonApps * gRate);
  const seededSeasonAssists = Math.round(seededSeasonApps * aRate);
  const seededSeasonAvg =
    seededSeasonApps > 0
      ? Number(clamp(6.55 + (rivalOvr - 62) * 0.028, 6.3, 7.95).toFixed(2))
      : 0;

  const seededCareerApps = Math.max(
    seededSeasonApps,
    player.careerApps > 0
      ? Math.max(seededSeasonApps, Math.round(player.careerApps * 0.94))
      : 0
  );
  const seededCareerGoals = Math.round(seededCareerApps * gRate);
  const seededCareerAssists = Math.round(seededCareerApps * aRate);
  const pastSeasons = Math.max(0, season - 1);
  const seededTrophies =
    pastSeasons > 0
      ? Math.min(pastSeasons, Math.floor(pastSeasons * (rivalClub.prestige >= 78 ? 0.45 : 0.22)))
      : 0;
  const seededAwardsCount =
    pastSeasons > 0 ? Math.min(pastSeasons, Math.floor(pastSeasons * 0.3)) : 0;
  const seededAwardTitles =
    seededAwardsCount > 0 ? ['รางวัลดาวรุ่งน่าจับตามองประจำลีก'] : [];

  return {
    id: `rival_${rivalClub.id}_${Date.now()}`,
    name: pickedIdentity.name,
    nationalityCode: pickedIdentity.nationalityCode,
    position: player.primaryPos,
    age: player.age,
    clubId: rivalClub.id,
    leagueId: rivalClub.leagueId,
    ovr: rivalOvr,
    potential: rivalPot,
    seasonApps: seededSeasonApps,
    seasonGoals: seededSeasonGoals,
    seasonAssists: seededSeasonAssists,
    seasonAvgRating: seededSeasonAvg,
    careerApps: seededCareerApps,
    careerGoals: seededCareerGoals,
    careerAssists: seededCareerAssists,
    careerTrophies: seededTrophies,
    individualAwardsCount: seededAwardsCount,
    individualAwardTitles: seededAwardTitles,
    lastSeasonSummary:
      pastSeasons > 0
        ? `ฤดูกาลก่อนโชว์ฟอร์มสม่ำเสมอกับ ${rivalClub.name}`
        : undefined,
  };
}

function advanceCareerRivalMatchWeek(save: CareerSave): CareerRival | null | undefined {
  const rival = save.careerRival;
  if (!rival) return rival;
  const leagueTotalWeeks = Math.max(20, getLeagueTotalMatches(rival.leagueId));
  if (rival.seasonApps >= leagueTotalWeeks) return rival;

  // Rival plays ~88% of league weeks to simulate realistic rotation/minor knocks
  if (Math.random() > 0.88) return rival;

  const isAtk = ['ST', 'LW', 'RW', 'CAM'].includes(rival.position);
  const isMid = ['CM', 'CDM'].includes(rival.position);
  const isGk = rival.position === 'GK';

  const skillFactor = clamp((rival.ovr - 58) / 36, 0.08, 1.05);
  const goalChance = isAtk
    ? 0.28 + skillFactor * 0.36
    : isMid
    ? 0.09 + skillFactor * 0.14
    : isGk
    ? 0
    : 0.02 + skillFactor * 0.04;
  const assistChance = isAtk
    ? 0.13 + skillFactor * 0.18
    : isMid
    ? 0.18 + skillFactor * 0.24
    : isGk
    ? 0.01
    : 0.05 + skillFactor * 0.09;

  let goals = Math.random() < goalChance ? 1 : 0;
  if (goals === 1 && isAtk && Math.random() < 0.16 + skillFactor * 0.14) {
    goals += 1;
  }
  let assists = Math.random() < assistChance ? 1 : 0;
  if (assists === 1 && isMid && Math.random() < 0.14) {
    assists += 1;
  }

  const matchRating = Number(
    clamp(
      6.35 +
        skillFactor * 0.95 +
        goals * 0.65 +
        assists * 0.42 +
        (Math.random() * 0.9 - 0.45),
      5.5,
      9.6
    ).toFixed(2)
  );

  const nextSeasonApps = rival.seasonApps + 1;
  const prevTotalRating = rival.seasonAvgRating * rival.seasonApps;
  const nextSeasonAvgRating = Number(
    ((prevTotalRating + matchRating) / nextSeasonApps).toFixed(2)
  );

  return {
    ...rival,
    seasonApps: nextSeasonApps,
    seasonGoals: rival.seasonGoals + goals,
    seasonAssists: rival.seasonAssists + assists,
    seasonAvgRating: nextSeasonAvgRating,
    careerApps: rival.careerApps + 1,
    careerGoals: rival.careerGoals + goals,
    careerAssists: rival.careerAssists + assists,
  };
}

function advanceCareerRivalSeasonEnd(
  rival: CareerRival,
  finishedSeason: number,
  nextAge: number,
  standingsByLeague: Record<string, LeagueStandingRow[]>,
  userWonAwardIds: IndividualAwardId[]
): CareerRival {
  const rivalStandings = standingsByLeague[rival.leagueId] || [];
  const wonLeague = rivalStandings[0]?.clubId === rival.clubId;
  const currentClub = getClubById(rival.clubId);

  let ovrDelta = 0;
  if (rival.age <= 20) {
    ovrDelta = rival.ovr < rival.potential ? (Math.random() < 0.72 ? 3 : 2) : 0;
  } else if (rival.age <= 24) {
    ovrDelta = rival.ovr < rival.potential ? (Math.random() < 0.65 ? 2 : 1) : 0;
  } else if (rival.age <= 29) {
    ovrDelta = rival.ovr < rival.potential && Math.random() < 0.55 ? 1 : 0;
  } else if (rival.age >= 33) {
    ovrDelta = -1;
  }

  const nextOvr = clamp(rival.ovr + ovrDelta, 55, Math.max(rival.ovr, rival.potential));

  const newTitles: string[] = [];
  if (
    !userWonAwardIds.includes('golden_boy') &&
    rival.age <= 21 &&
    rival.ovr >= 74 &&
    rival.seasonAvgRating >= 7.12 &&
    Math.random() < 0.46
  ) {
    newTitles.push(`Golden Boy (ซีซัน ${finishedSeason})`);
  } else if (rival.seasonGoals >= 17 && Math.random() < 0.42) {
    newTitles.push(`ดาวซัลโว (${rival.seasonGoals}G · ซีซัน ${finishedSeason})`);
  } else if (rival.seasonAssists >= 12 && Math.random() < 0.4) {
    newTitles.push(`จอมแอสซิสต์ (${rival.seasonAssists}A · ซีซัน ${finishedSeason})`);
  } else if (
    !userWonAwardIds.includes('ballon_dor') &&
    rival.ovr >= 86 &&
    rival.seasonAvgRating >= 7.5 &&
    Math.random() < 0.45
  ) {
    newTitles.push(`Top 10 Ballon d’Or (ซีซัน ${finishedSeason})`);
  } else if (rival.seasonAvgRating >= 7.35 && Math.random() < 0.35) {
    newTitles.push(`ทีมยอดเยี่ยมประจำฤดูกาล (ซีซัน ${finishedSeason})`);
  }

  let nextClub = currentClub;
  if (nextOvr >= currentClub.prestige + 5 && currentClub.prestige < 90) {
    const stepUpCandidates = CLUBS.filter(
      (c) =>
        c.id !== currentClub.id &&
        c.prestige >= nextOvr - 2 &&
        c.prestige <= nextOvr + 6
    );
    if (stepUpCandidates.length > 0) {
      nextClub = stepUpCandidates[Math.floor(Math.random() * stepUpCandidates.length)];
    }
  }

  const trophyText = wonLeague ? ' · คว้าแชมป์ลีก!' : '';
  const awardText = newTitles.length > 0 ? ` · ${newTitles[0]}` : '';
  const summary = `ซีซัน ${finishedSeason} (${currentClub.shortCode}): ${rival.seasonApps} นัด ${rival.seasonGoals}G ${rival.seasonAssists}A (เรต ${rival.seasonAvgRating.toFixed(2)})${trophyText}${awardText}`;

  return {
    ...rival,
    age: nextAge,
    ovr: nextOvr,
    clubId: nextClub.id,
    leagueId: nextClub.leagueId,
    careerTrophies: rival.careerTrophies + (wonLeague ? 1 : 0),
    individualAwardsCount: rival.individualAwardsCount + newTitles.length,
    individualAwardTitles: [...newTitles, ...rival.individualAwardTitles].slice(0, 8),
    seasonApps: 0,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonAvgRating: 0,
    lastSeasonSummary: summary,
  };
}

export function announceRetirement(save: CareerSave): CareerSave {
  if (save.player.age < 34 || save.retireAtSeasonEnd) return save;
  const logEntry: CareerLogEntry = {
    id: `retire_announce_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'TROPHY',
    text: `${save.player.name} ประกาศอำลาสนามอย่างเป็นทางการหลังจบฤดูกาลที่ ${save.season}!`,
  };
  return {
    ...save,
    retireAtSeasonEnd: true,
    careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
  };
}

export function cancelRetirementAnnouncement(save: CareerSave): CareerSave {
  if (!save.retireAtSeasonEnd) return save;
  const logEntry: CareerLogEntry = {
    id: `retire_cancel_${save.season}_${save.week}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'TROPHY',
    text: `${save.player.name} เปลี่ยนใจยกเลิกแผนแขวนสตั๊ดชั่วคราว ขอสู้ต่อในสนามอีกอย่างน้อย 1 ฤดูกาล`,
  };
  return {
    ...save,
    retireAtSeasonEnd: false,
    careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
  };
}

export function computeLegacyTier(
  player: PlayerProfile,
  ballonDorWins: number
): { tier: LegacyTier; titleTh: string; quote: string } {
  const peakOvr = Math.max(player.peakOvr ?? player.ovr, player.ovr);
  const euroTitles =
    (player.europeanCareer?.championsCupTitles ?? 0) +
    (player.europeanCareer?.europaCupTitles ?? 0);
  const intlTrophies = player.intlCareer?.intlTrophies ?? 0;
  const legacyScore =
    player.careerTrophies * 14 +
    ballonDorWins * 32 +
    (player.individualAwards?.length ?? 0) * 8 +
    euroTitles * 12 +
    intlTrophies * 15 +
    Math.floor(player.careerApps / 15) +
    Math.floor((player.careerGoals + player.careerAssists) / 12) +
    Math.max(0, peakOvr - 75);

  if (ballonDorWins >= 1 || legacyScore >= 125) {
    return {
      tier: 'Legend of Football',
      titleTh: 'ตำนานลูกหนังตลอดกาล (Legend of Football)',
      quote: 'ชื่อของเขาถูกจารึกไว้บนหน้าประวัติศาสตร์ฟุตบอลโลกในฐานะหนึ่งในผู้ยิ่งใหญ่ที่สุดตลอดกาล',
    };
  }
  if (legacyScore >= 80 || (player.careerTrophies >= 4 && peakOvr >= 85)) {
    return {
      tier: 'World Icon',
      titleTh: 'ซูเปอร์สตาร์ระดับโลก (World Icon)',
      quote: 'เส้นทางค้าแข้งอันเจิดจรัสที่สร้างแรงบันดาลใจให้แฟนบอลทั่วทุกมุมโลก',
    };
  }
  if (legacyScore >= 42 || player.careerTrophies >= 2 || player.careerApps >= 160) {
    return {
      tier: 'Club Legend',
      titleTh: 'ตำนานสโมสร (Club Legend)',
      quote: 'ความทุ่มเท ความภักดี และผลงานในสนามทำให้เขาเป็นที่รักของแฟนบอลไม่มีวันลืม',
    };
  }
  return {
    tier: 'Rising Cult Hero',
    titleTh: 'ขวัญใจแฟนบอล (Cult Hero)',
    quote: 'นักสู้ผู้สร้างช่วงเวลาอันน่าจดจำและปิดฉากอาชีพนักเตะด้วยความภาคภูมิใจ',
  };
}

export function loadHallOfFame(): HallOfFameEntry[] {
  try {
    const raw = localStorage.getItem(HALL_OF_FAME_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HallOfFameEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHallOfFameEntry(entry: HallOfFameEntry): HallOfFameEntry[] {
  const existing = loadHallOfFame();
  const filtered = existing.filter((e) => e.id !== entry.id);
  const next = [entry, ...filtered].slice(0, 30);
  try {
    localStorage.setItem(HALL_OF_FAME_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

export function finalizeCareerRetirement(save: CareerSave): CareerSave {
  if (save.retirementSummary) return save;
  const pending = save.pendingRetirement;
  const player = save.player;
  const awards = player.individualAwards ?? [];
  const ballonDorWins = awards.filter((a) => a.awardId === 'ballon_dor').length;
  const legacy = computeLegacyTier(player, ballonDorWins);
  const clubsPlayedIds = Array.from(
    new Set([
      ...(player.careerClubsPlayed ?? []).map((id) => resolveClubId(id)),
      resolveClubId(save.contract.clubId),
    ])
  );
  const entry: HallOfFameEntry = {
    id: `hof_${player.name.replace(/\s+/g, '_')}_${Date.now()}`,
    retiredAtIso: new Date().toISOString(),
    playerName: player.name,
    nationalityCode: player.nationalityCode,
    primaryPos: player.primaryPos,
    secondaryPos: player.secondaryPos,
    avatar: player.avatar,
    retiredAge: pending?.retiredAge ?? player.age,
    seasonsPlayed: Math.max(1, save.seasonHistory?.length ?? pending?.finalSeason ?? save.season),
    finalClubId: resolveClubId(save.contract.clubId),
    peakOvr: Math.max(player.peakOvr ?? player.ovr, player.ovr),
    finalOvr: player.ovr,
    careerApps: player.careerApps,
    careerGoals: player.careerGoals,
    careerAssists: player.careerAssists,
    careerTrophies: player.careerTrophies,
    careerMotm: player.careerMotm ?? 0,
    ballonDorWins,
    individualAwardsCount: awards.length,
    intlCaps: player.intlCareer?.totalCaps ?? 0,
    intlGoals: player.intlCareer?.totalGoals ?? 0,
    intlTrophies: player.intlCareer?.intlTrophies ?? 0,
    championsCupTitles: player.europeanCareer?.championsCupTitles ?? 0,
    europaCupTitles: player.europeanCareer?.europaCupTitles ?? 0,
    clubsPlayedIds,
    careerBestRating: player.careerBestRating ?? 0,
    reputation: player.reputation ?? 40,
    legacyTier: legacy.tier,
    legacyTitleTh: legacy.titleTh,
    legacyQuote: legacy.quote,
    forcedByMaxAge: Boolean(pending?.forcedByMaxAge),
  };

  saveHallOfFameEntry(entry);

  return {
    ...save,
    retireAtSeasonEnd: false,
    pendingRetirement: null,
    retirementSummary: entry,
  };
}

// ============================================================
// CLUB CAPTAINCY & LOCKER ROOM LEADERSHIP
// ============================================================

export interface CaptaincyCriteriaStatus {
  seasonsAtClub: number;
  seasonsRequired: number;
  seasonsMet: boolean;
  teammateRelation: number;
  teammateRequired: number;
  teammateMet: boolean;
  reputation: number;
  reputationRequired: number;
  reputationMet: boolean;
  ovr: number;
  coreOvrRequired: number;
  coreOvrMet: boolean;
  managerRelation: number;
  managerRequired: number;
  managerMet: boolean;
  allMet: boolean;
}

export function getCaptaincyCriteriaStatus(save: CareerSave): CaptaincyCriteriaStatus {
  const club = getClubById(save.contract.clubId);
  const seasonsAtClub = save.contract.seasonsAtCurrentClub ?? 0;
  const teammateRelation = save.player.teammateRelation ?? 40;
  const reputation = save.player.reputation ?? 10;
  const managerRelation = save.contract.managerRelation ?? 25;
  const ovr = save.player.ovr;
  const coreOvrRequired = Math.max(66, club.prestige - 2);

  const seasonsMet = seasonsAtClub >= 1;
  const teammateMet = teammateRelation >= 80;
  const reputationMet = reputation >= 50;
  const coreOvrMet = ovr >= coreOvrRequired || save.contract.role === 'Key Player';
  const managerMet = managerRelation >= 65;

  return {
    seasonsAtClub,
    seasonsRequired: 1,
    seasonsMet,
    teammateRelation,
    teammateRequired: 80,
    teammateMet,
    reputation,
    reputationRequired: 50,
    reputationMet,
    ovr,
    coreOvrRequired,
    coreOvrMet,
    managerRelation,
    managerRequired: 65,
    managerMet,
    allMet: seasonsMet && teammateMet && reputationMet && coreOvrMet && managerMet,
  };
}

export function evaluateCaptaincyAppointment(save: CareerSave): CareerSave {
  if (
    save.player.isClubCaptain ||
    save.pendingCaptaincyEvent ||
    save.pendingRetirement ||
    save.retirementSummary
  ) {
    return save;
  }

  const status = getCaptaincyCriteriaStatus(save);
  if (!status.allMet) return save;

  const club = getClubById(save.contract.clubId);
  const event: PendingCaptaincyEvent = {
    id: `cap_${club.id}_${save.season}_${save.week}`,
    clubId: club.id,
    season: save.season,
    week: save.week,
    seasonsAtClub: status.seasonsAtClub,
    teammateRelationAtAppointment: status.teammateRelation,
    reputationAtAppointment: status.reputation,
    ovrAtAppointment: status.ovr,
    managerMessage: `"${save.player.name} ตลอด ${status.seasonsAtClub} ฤดูกาลที่ผ่านมา คุณพิสูจน์ทั้งฝีเท้าระดับแกนหลักและหัวใจที่ทุกคนในห้องแต่งตัวเคารพ ผมและบอร์ดบริหารมีมติแต่งตั้งคุณเป็น 'กัปตันทีม' คนใหม่ของ ${club.name} อย่างเป็นทางการ จงนำทีมลงสนามด้วยความภาคภูมิใจ!"`,
  };

  return {
    ...save,
    pendingCaptaincyEvent: event,
  };
}

export function resolveCaptaincyAppointment(
  save: CareerSave,
  responseStyle: 'proud' | 'humble'
): CareerSave {
  const club = getClubById(save.contract.clubId);
  const moraleBoost = responseStyle === 'proud' ? 3 : 2;
  const repBoost = responseStyle === 'proud' ? 2 : 1;
  const teammateBoost = 2;
  const managerBoost = 2;
  const boardBoost = 2;

  const capRepRes = applyReputationChange(save, repBoost);
  const capTeamRes = applyTeammateRelationChange(save.player, teammateBoost);

  const nextPlayer: PlayerProfile = {
    ...save.player,
    isClubCaptain: true,
    captaincyAppointedSeason: save.season,
    morale: clamp(save.player.morale + moraleBoost, 10, 100),
    reputation: capRepRes.repAfter,
    teammateRelation: capTeamRes.nextValue,
    seasonTeammateRelationGain: capTeamRes.nextSeasonGain,
  };

  const nextSquad = ensureSquadBonds(nextPlayer, save.clubSquad ?? []).map((tm) => ({
    ...tm,
    bond: tm.isStarter ? clamp((tm.bond ?? 40) + 2, 5, 100) : tm.bond,
  }));

  const speechNote =
    responseStyle === 'proud'
      ? `คุณตอบรับปลอกแขนกัปตันทีม ${club.name} อย่างภาคภูมิใจ พร้อมประกาศเป้าหมายพาทีมล่าความสำเร็จ`
      : `คุณน้อมรับปลอกแขนกัปตันทีม ${club.name} และให้คำมั่นว่าจะเสียสละเพื่อเพื่อนร่วมทีมทุกคน`;

  const logEntry: CareerLogEntry = {
    id: `captain_${club.id}_${save.season}_${Date.now()}`,
    season: save.season,
    week: save.week,
    type: 'TROPHY',
    text: `ได้รับการแต่งตั้งเป็น "กัปตันทีม (Club Captain)" ของ ${club.name} อย่างเป็นทางการ! — ${speechNote}`,
  };

  const updated: CareerSave = {
    ...save,
    player: nextPlayer,
    contract: {
      ...save.contract,
      managerRelation: clamp((save.contract.managerRelation ?? 25) + managerBoost, 0, 100),
      boardRelation: clamp((save.contract.boardRelation ?? 30) + boardBoost, 0, 100),
    },
    clubSquad: nextSquad,
    pendingCaptaincyEvent: null,
    careerLogs: [logEntry, ...save.careerLogs].slice(0, 60),
  };

  return evaluatePlayerTraits(evaluateCareerMilestones(updated));
}

// =====================================================================
// CLUB RECORDS & CLUB LEGEND STATUS SYSTEM
// =====================================================================

const RECORD_ERA_LABELS = [
  'ฤดูกาล 2011/12',
  'ฤดูกาล 2014/15',
  'ฤดูกาล 2017/18',
  'ฤดูกาล 2019/20',
  'ยุค 1998–2009',
  'ยุค 2004–2016',
  'ยุค 2007–2019',
  'ยุค 2010–2022',
];

export function createEmptyClubCareerStats(clubId: string, seasonNumber = 1): ClubCareerStats {
  const resolved = resolveClubId(clubId);
  return {
    clubId: resolved,
    apps: 0,
    goals: 0,
    assists: 0,
    motm: 0,
    bigMatchGoalsAndWins: 0,
    titlesWon: 0,
    currentSeasonNumber: seasonNumber,
    currentSeasonApps: 0,
    currentSeasonGoals: 0,
    currentSeasonAssists: 0,
    bestSeasonGoals: 0,
    bestSeasonAssists: 0,
  };
}

function generateClubRecordBook(clubId: string, avoidName?: string): ClubRecordBook {
  const resolvedId = resolveClubId(clubId);
  const club = getClubById(resolvedId);
  const league = getLeagueById(club.leagueId);
  const leagueMatches = getLeagueTotalMatches(club.leagueId);
  const seasonScale = clamp(leagueMatches / 34, 0.88, 1.14);
  const rng = hashAwardSeed(`club_records_v1_${club.id}`);

  const usedNames = new Set<string>();
  if (avoidName) {
    usedNames.add(avoidName.trim().toLowerCase());
  }

  const pickLegend = (slotKey: string): { name: string; nationalityCode: string } => {
    for (let attempt = 0; attempt < 12; attempt++) {
      const picked = pickLocalizedPlayerName(
        league.countryCode,
        league.continent,
        `club_rec_${club.id}_${slotKey}_${attempt}`,
        {
          avoidNames: usedNames,
          avoidExactTokensOf: avoidName ? [avoidName] : [],
          clubId: club.id,
        }
      );
      if (!usedNames.has(picked.name.toLowerCase())) {
        usedNames.add(picked.name.toLowerCase());
        return picked;
      }
    }
    const fallback = pickLocalizedPlayerName(
      league.countryCode,
      league.continent,
      `club_rec_${club.id}_${slotKey}_fb`,
      {
        avoidNames: usedNames,
        avoidExactTokensOf: avoidName ? [avoidName] : [],
        clubId: club.id,
      }
    );
    return fallback;
  };

  const randRange = (min: number, max: number): number =>
    Math.round(min + rng() * (max - min));

  const baseSeasonGoals =
    club.prestige >= 80
      ? randRange(29, 34)
      : club.prestige >= 65
      ? randRange(25, 30)
      : randRange(21, 26);
  const seasonGoalsTarget = Math.max(18, Math.round(baseSeasonGoals * seasonScale));

  const baseSeasonAssists =
    club.prestige >= 80
      ? randRange(16, 20)
      : club.prestige >= 65
      ? randRange(14, 17)
      : randRange(11, 15);
  const seasonAssistsTarget = Math.max(10, Math.round(baseSeasonAssists * seasonScale));

  const rawAllTimeGoals =
    club.prestige >= 80
      ? randRange(118, 162)
      : club.prestige >= 65
      ? randRange(82, 114)
      : randRange(56, 78);
  const allTimeGoalsTarget = Math.max(seasonGoalsTarget * 2 + 12, rawAllTimeGoals);

  const allTimeAppsTarget =
    club.prestige >= 80
      ? randRange(165, 212)
      : club.prestige >= 65
      ? randRange(126, 162)
      : randRange(92, 124);

  const sgHolder = pickLegend('season_goals');
  const saHolder = pickLegend('season_assists');
  const agHolder = pickLegend('all_time_goals');
  const aaHolder = pickLegend('all_time_apps');

  const pickSeasonEra = (idxOffset: number, allTime = false): string => {
    const sliceStart = allTime ? 4 : 0;
    const pool = RECORD_ERA_LABELS.slice(sliceStart, sliceStart + 4);
    const idx = Math.floor((rng() * 10 + idxOffset) % pool.length);
    return pool[idx];
  };

  return {
    clubId: club.id,
    records: {
      season_goals: {
        id: 'season_goals',
        titleTh: 'ยิงประตูสูงสุดใน 1 ฤดูกาล',
        subtitleTh: 'Club Single-Season Goal Record',
        unitTh: 'ประตู',
        value: seasonGoalsTarget,
        holderName: sgHolder.name,
        holderIsUser: false,
        holderNationalityCode: sgHolder.nationalityCode,
        recordedSeasonLabel: pickSeasonEra(0, false),
      },
      season_assists: {
        id: 'season_assists',
        titleTh: 'แอสซิสต์สูงสุดใน 1 ฤดูกาล',
        subtitleTh: 'Club Single-Season Assist Record',
        unitTh: 'แอสซิสต์',
        value: seasonAssistsTarget,
        holderName: saHolder.name,
        holderIsUser: false,
        holderNationalityCode: saHolder.nationalityCode,
        recordedSeasonLabel: pickSeasonEra(1, false),
      },
      all_time_goals: {
        id: 'all_time_goals',
        titleTh: 'ดาวซัลโวสูงสุดตลอดกาลของสโมสร',
        subtitleTh: 'Club All-Time Top Scorer',
        unitTh: 'ประตู',
        value: allTimeGoalsTarget,
        holderName: agHolder.name,
        holderIsUser: false,
        holderNationalityCode: agHolder.nationalityCode,
        recordedSeasonLabel: pickSeasonEra(2, true),
      },
      all_time_apps: {
        id: 'all_time_apps',
        titleTh: 'ลงสนามสูงสุดตลอดกาลของสโมสร',
        subtitleTh: 'Club All-Time Appearances',
        unitTh: 'นัด',
        value: allTimeAppsTarget,
        holderName: aaHolder.name,
        holderIsUser: false,
        holderNationalityCode: aaHolder.nationalityCode,
        recordedSeasonLabel: pickSeasonEra(3, true),
      },
    },
  };
}

export function getClubRecordBook(save: CareerSave, clubId?: string): ClubRecordBook {
  const targetClubId = resolveClubId(clubId ?? save.contract.clubId);
  const existing = save.clubRecordsByClub?.[targetClubId];
  if (existing && existing.records?.season_goals && existing.records?.all_time_apps) {
    return existing;
  }
  return generateClubRecordBook(targetClubId, save.player.name);
}

export function getClubCareerStats(save: CareerSave, clubId?: string): ClubCareerStats {
  const targetClubId = resolveClubId(clubId ?? save.contract.clubId);
  const existing = save.clubStatsByClub?.[targetClubId];
  if (existing) {
    return existing;
  }
  return createEmptyClubCareerStats(targetClubId, save.season);
}

function syncClubRecordsWithStats(
  save: CareerSave,
  clubId: string,
  stats: ClubCareerStats,
  options?: { silent?: boolean; season?: number; week?: number }
): {
  book: ClubRecordBook;
  alerts: ClubRecordBreakEvent[];
  logs: CareerLogEntry[];
} {
  const resolvedId = resolveClubId(clubId);
  const club = getClubById(resolvedId);
  const baseBook = getClubRecordBook(save, resolvedId);
  const currentSeason = options?.season ?? save.season;
  const currentWeek = options?.week ?? save.week;

  const candidateValues: Record<ClubRecordId, number> = {
    season_goals: Math.max(stats.currentSeasonGoals, stats.bestSeasonGoals),
    season_assists: Math.max(stats.currentSeasonAssists, stats.bestSeasonAssists),
    all_time_goals: stats.goals,
    all_time_apps: stats.apps,
  };

  const nextRecords: Record<ClubRecordId, ClubRecordHolder> = {
    season_goals: { ...baseBook.records.season_goals },
    season_assists: { ...baseBook.records.season_assists },
    all_time_goals: { ...baseBook.records.all_time_goals },
    all_time_apps: { ...baseBook.records.all_time_apps },
  };

  const alerts: ClubRecordBreakEvent[] = [];
  const logs: CareerLogEntry[] = [];

  (Object.keys(candidateValues) as ClubRecordId[]).forEach((recId) => {
    const rec = nextRecords[recId];
    const candidate = candidateValues[recId];
    const isSeasonRecord = recId === 'season_goals' || recId === 'season_assists';

    if (candidate > rec.value) {
      const isBreakingOwnPastSeasonRecord =
        rec.holderIsUser && isSeasonRecord && rec.brokenSeason !== currentSeason;
      const shouldCelebrate = !options?.silent && (!rec.holderIsUser || isBreakingOwnPastSeasonRecord);

      const prevHolder = rec.holderIsUser
        ? rec.previousHolderName ?? rec.holderName
        : rec.holderName;
      const prevVal = rec.holderIsUser ? rec.previousValue ?? rec.value : rec.value;

      if (shouldCelebrate) {
        alerts.push({
          id: `clubrec_${resolvedId}_${recId}_${currentSeason}_${currentWeek}_${candidate}`,
          clubId: resolvedId,
          recordId: recId,
          titleTh: rec.titleTh,
          unitTh: rec.unitTh,
          newValue: candidate,
          previousValue: rec.value,
          previousHolderName: rec.holderName,
          holderName: save.player.name,
          season: currentSeason,
          week: currentWeek,
        });
        logs.push({
          id: `rec_log_${resolvedId}_${recId}_${currentSeason}_${currentWeek}_${Date.now()}`,
          season: currentSeason,
          week: currentWeek,
          type: 'TROPHY',
          text: `ทำลายสถิติสโมสร ${club.name}! "${rec.titleTh}" ทำได้ ${candidate} ${rec.unitTh} (แซงหน้า ${rec.holderName} เจ้าของสถิติเดิม ${rec.value} ${rec.unitTh})`,
        });
      }

      nextRecords[recId] = {
        ...rec,
        value: candidate,
        holderName: save.player.name,
        holderIsUser: true,
        holderNationalityCode: save.player.nationalityCode,
        recordedSeasonLabel: `ฤดูกาลที่ ${currentSeason}`,
        brokenSeason: currentSeason,
        previousHolderName: shouldCelebrate ? rec.holderName : prevHolder,
        previousValue: shouldCelebrate ? rec.value : prevVal,
      };
    } else if (rec.holderIsUser && rec.holderName !== save.player.name) {
      nextRecords[recId] = {
        ...rec,
        holderName: save.player.name,
      };
    }
  });

  return {
    book: {
      clubId: resolvedId,
      records: nextRecords,
    },
    alerts,
    logs,
  };
}

function recordClubMatchPerformance(
  save: CareerSave,
  clubId: string,
  delta: {
    apps?: number;
    goals?: number;
    assists?: number;
    motm?: number;
    bigMatchPoint?: number;
    titlesWon?: number;
  },
  options?: { silent?: boolean }
): CareerSave {
  const resolvedId = resolveClubId(clubId);
  const existing = getClubCareerStats(save, resolvedId);
  const sameSeason = existing.currentSeasonNumber === save.season;

  const nextSeasonApps = (sameSeason ? existing.currentSeasonApps : 0) + (delta.apps ?? 0);
  const nextSeasonGoals = (sameSeason ? existing.currentSeasonGoals : 0) + (delta.goals ?? 0);
  const nextSeasonAssists = (sameSeason ? existing.currentSeasonAssists : 0) + (delta.assists ?? 0);

  const nextBestSeasonGoals =
    nextSeasonGoals > existing.bestSeasonGoals ? nextSeasonGoals : existing.bestSeasonGoals;
  const nextBestSeasonGoalsYear =
    nextSeasonGoals > existing.bestSeasonGoals ? save.season : existing.bestSeasonGoalsYear;

  const nextBestSeasonAssists =
    nextSeasonAssists > existing.bestSeasonAssists ? nextSeasonAssists : existing.bestSeasonAssists;
  const nextBestSeasonAssistsYear =
    nextSeasonAssists > existing.bestSeasonAssists ? save.season : existing.bestSeasonAssistsYear;

  const updatedStats: ClubCareerStats = {
    ...existing,
    clubId: resolvedId,
    apps: existing.apps + (delta.apps ?? 0),
    goals: existing.goals + (delta.goals ?? 0),
    assists: existing.assists + (delta.assists ?? 0),
    motm: existing.motm + (delta.motm ?? 0),
    bigMatchGoalsAndWins: existing.bigMatchGoalsAndWins + (delta.bigMatchPoint ?? 0),
    titlesWon: existing.titlesWon + (delta.titlesWon ?? 0),
    currentSeasonNumber: save.season,
    currentSeasonApps: nextSeasonApps,
    currentSeasonGoals: nextSeasonGoals,
    currentSeasonAssists: nextSeasonAssists,
    bestSeasonGoals: nextBestSeasonGoals,
    bestSeasonGoalsYear: nextBestSeasonGoalsYear,
    bestSeasonAssists: nextBestSeasonAssists,
    bestSeasonAssistsYear: nextBestSeasonAssistsYear,
  };

  const syncRes = syncClubRecordsWithStats(save, resolvedId, updatedStats, options);
  const prevAlerts = save.pendingClubRecordAlerts ?? [];
  const mergedAlerts = [...prevAlerts];
  for (const al of syncRes.alerts) {
    const existingIdx = mergedAlerts.findIndex(
      (item) => item.clubId === al.clubId && item.recordId === al.recordId
    );
    if (existingIdx >= 0) {
      mergedAlerts[existingIdx] = al;
    } else {
      mergedAlerts.push(al);
    }
  }

  return {
    ...save,
    clubStatsByClub: {
      ...(save.clubStatsByClub ?? {}),
      [resolvedId]: updatedStats,
    },
    clubRecordsByClub: {
      ...(save.clubRecordsByClub ?? {}),
      [resolvedId]: syncRes.book,
    },
    pendingClubRecordAlerts: mergedAlerts,
    careerLogs:
      syncRes.logs.length > 0
        ? [...syncRes.logs, ...save.careerLogs].slice(0, 60)
        : save.careerLogs,
  };
}

function hydrateClubRecordsAndStats(save: CareerSave): CareerSave {
  const currentClubId = resolveClubId(save.contract.clubId);
  if (save.isFreeAgent || currentClubId === 'free_agent') {
    return save;
  }
  const statsMap: Record<string, ClubCareerStats> = {};

  if (save.clubStatsByClub && Object.keys(save.clubStatsByClub).length > 0) {
    for (const [cid, st] of Object.entries(save.clubStatsByClub)) {
      const resolved = resolveClubId(cid);
      statsMap[resolved] = {
        ...createEmptyClubCareerStats(resolved, save.season),
        ...st,
        clubId: resolved,
      };
    }
  } else {
    for (const hist of save.seasonHistory ?? []) {
      const cid = resolveClubId(hist.clubId);
      const prev = statsMap[cid] ?? createEmptyClubCareerStats(cid, save.season);
      const nextBestG = Math.max(prev.bestSeasonGoals, hist.goals ?? 0);
      const nextBestA = Math.max(prev.bestSeasonAssists, hist.assists ?? 0);
      statsMap[cid] = {
        ...prev,
        apps: prev.apps + (hist.apps ?? 0),
        goals: prev.goals + (hist.goals ?? 0),
        assists: prev.assists + (hist.assists ?? 0),
        motm: prev.motm + (hist.motm ?? 0),
        titlesWon: prev.titlesWon + (hist.wonTitle ? 1 : 0),
        bestSeasonGoals: nextBestG,
        bestSeasonGoalsYear:
          (hist.goals ?? 0) >= prev.bestSeasonGoals ? hist.season : prev.bestSeasonGoalsYear,
        bestSeasonAssists: nextBestA,
        bestSeasonAssistsYear:
          (hist.assists ?? 0) >= prev.bestSeasonAssists ? hist.season : prev.bestSeasonAssistsYear,
      };
    }

    const curPrev = statsMap[currentClubId] ?? createEmptyClubCareerStats(currentClubId, save.season);
    const curBestG = Math.max(curPrev.bestSeasonGoals, save.player.seasonGoals ?? 0);
    const curBestA = Math.max(curPrev.bestSeasonAssists, save.player.seasonAssists ?? 0);
    statsMap[currentClubId] = {
      ...curPrev,
      apps: curPrev.apps + (save.player.seasonApps ?? 0),
      goals: curPrev.goals + (save.player.seasonGoals ?? 0),
      assists: curPrev.assists + (save.player.seasonAssists ?? 0),
      motm: curPrev.motm + (save.player.seasonMotm ?? 0),
      currentSeasonNumber: save.season,
      currentSeasonApps: save.player.seasonApps ?? 0,
      currentSeasonGoals: save.player.seasonGoals ?? 0,
      currentSeasonAssists: save.player.seasonAssists ?? 0,
      bestSeasonGoals: curBestG,
      bestSeasonGoalsYear:
        (save.player.seasonGoals ?? 0) >= curPrev.bestSeasonGoals
          ? save.season
          : curPrev.bestSeasonGoalsYear,
      bestSeasonAssists: curBestA,
      bestSeasonAssistsYear:
        (save.player.seasonAssists ?? 0) >= curPrev.bestSeasonAssists
          ? save.season
          : curPrev.bestSeasonAssistsYear,
    };

    const clubKeys = Object.keys(statsMap);
    if (clubKeys.length === 1 && clubKeys[0] === currentClubId) {
      const nonIntlTrophies = Math.max(
        0,
        (save.player.careerTrophies ?? 0) - (save.player.intlCareer?.intlTrophies ?? 0)
      );
      statsMap[currentClubId] = {
        ...statsMap[currentClubId],
        apps: Math.max(statsMap[currentClubId].apps, save.player.careerApps ?? 0),
        goals: Math.max(statsMap[currentClubId].goals, save.player.careerGoals ?? 0),
        assists: Math.max(statsMap[currentClubId].assists, save.player.careerAssists ?? 0),
        motm: Math.max(statsMap[currentClubId].motm, save.player.careerMotm ?? 0),
        bigMatchGoalsAndWins: Math.max(
          statsMap[currentClubId].bigMatchGoalsAndWins,
          save.player.careerBigMatchWins ?? 0
        ),
        titlesWon: Math.max(statsMap[currentClubId].titlesWon, nonIntlTrophies),
      };
    }
  }

  if (!statsMap[currentClubId]) {
    statsMap[currentClubId] = createEmptyClubCareerStats(currentClubId, save.season);
  }

  const recordsMap: Record<string, ClubRecordBook> = {};
  if (save.clubRecordsByClub) {
    for (const [cid, bk] of Object.entries(save.clubRecordsByClub)) {
      const resolved = resolveClubId(cid);
      recordsMap[resolved] = { ...bk, clubId: resolved };
    }
  }

  const clubsToEnsure = new Set<string>([...Object.keys(statsMap), currentClubId]);
  let workingSave: CareerSave = {
    ...save,
    clubStatsByClub: statsMap,
    clubRecordsByClub: recordsMap,
  };

  for (const cid of clubsToEnsure) {
    const st = statsMap[cid] ?? createEmptyClubCareerStats(cid, save.season);
    const syncRes = syncClubRecordsWithStats(workingSave, cid, st, { silent: true });
    recordsMap[cid] = syncRes.book;
    workingSave = {
      ...workingSave,
      clubRecordsByClub: recordsMap,
    };
  }

  return {
    ...workingSave,
    clubStatsByClub: statsMap,
    clubRecordsByClub: recordsMap,
    pendingClubRecordAlerts: Array.isArray(save.pendingClubRecordAlerts)
      ? save.pendingClubRecordAlerts
      : [],
  };
}

export const CLUB_STATUS_TIERS: Array<{
  tierIndex: 1 | 2 | 3 | 4 | 5;
  tierId: ClubStatusTierId;
  minScore: number;
  minSeasons: number;
  minApps: number;
  titleTh: string;
  titleEn: string;
  descriptionTh: string;
}> = [
  {
    tierIndex: 1,
    tierId: 'newcomer',
    minScore: 0,
    minSeasons: 0,
    minApps: 0,
    titleTh: 'นักเตะใหม่',
    titleEn: 'Newcomer',
    descriptionTh: 'เพิ่งเริ่มต้นเส้นทางกับสโมสร กำลังสร้างความประทับใจให้โค้ชและแฟนบอล',
  },
  {
    tierIndex: 2,
    tierId: 'regular',
    minScore: 100,
    minSeasons: 0,
    minApps: 0,
    titleTh: 'กำลังหลักสโมสร',
    titleEn: 'First-Team Regular',
    descriptionTh: 'ลงสนามสม่ำเสมอและเป็นส่วนสำคัญในแผนการเล่นของทีมชุดใหญ่',
  },
  {
    tierIndex: 3,
    tierId: 'favoured_personnel',
    minScore: 260,
    minSeasons: 1,
    minApps: 30,
    titleTh: 'ขวัญใจแฟนบอล',
    titleEn: 'Favoured Personnel',
    descriptionTh: 'กองเชียร์ต่างร้องเรียกชื่อคุณบนอัฒจันทร์จากผลงานและประตูสำคัญ (อย่างน้อย 1 ฤดูกาล · 30 นัด)',
  },
  {
    tierIndex: 4,
    tierId: 'club_icon',
    minScore: 500,
    minSeasons: 3,
    minApps: 100,
    titleTh: 'ผู้เล่นทรงคุณค่า',
    titleEn: 'Club Icon',
    descriptionTh: 'หนึ่งในนักเตะที่ทรงอิทธิพลที่สุดของยุคนี้ในประวัติศาสตร์สโมสร (อย่างน้อย 3 ฤดูกาล · 100 นัด)',
  },
  {
    tierIndex: 5,
    tierId: 'club_legend',
    minScore: 850,
    minSeasons: 5,
    minApps: 180,
    titleTh: 'ตำนานสโมสร',
    titleEn: 'Club Legend',
    descriptionTh: 'จารึกชื่อบนทำเนียบเกียรติยศตลอดกาลของสโมสรอย่างสมภาคภูมิ (อย่างน้อย 5 ฤดูกาล · 180 นัด)',
  },
];

export function evaluateClubStatusTier(save: CareerSave, clubId?: string): ClubStatusEvaluation {
  const targetClubId = resolveClubId(clubId ?? save.contract.clubId);
  const currentClubId = resolveClubId(save.contract.clubId);
  const stats = getClubCareerStats(save, targetClubId);
  const book = getClubRecordBook(save, targetClubId);

  const isCurrentClub = targetClubId === currentClubId;
  const isCaptain = isCurrentClub && Boolean(save.player.isClubCaptain);
  const seasonsAtClub = isCurrentClub
    ? save.contract.seasonsAtCurrentClub ?? 0
    : (save.seasonHistory ?? []).filter((h) => resolveClubId(h.clubId) === targetClubId).length;

  const recordsHeldCount = (Object.values(book.records) as ClubRecordHolder[]).filter(
    (r) => r.holderIsUser
  ).length;

  const score = Math.round(
    stats.apps * 3 +
      stats.goals * 4 +
      stats.assists * 3 +
      stats.motm * 10 +
      stats.bigMatchGoalsAndWins * 12 +
      seasonsAtClub * 55 +
      stats.titlesWon * 90 +
      recordsHeldCount * 75 +
      (isCaptain ? 140 : 0)
  );

  let scoreTierIdx = 0;
  for (let i = CLUB_STATUS_TIERS.length - 1; i >= 0; i--) {
    if (score >= CLUB_STATUS_TIERS[i].minScore) {
      scoreTierIdx = i;
      break;
    }
  }

  let prereqTierIdx = 0;
  for (let i = CLUB_STATUS_TIERS.length - 1; i >= 0; i--) {
    if (
      seasonsAtClub >= CLUB_STATUS_TIERS[i].minSeasons &&
      stats.apps >= CLUB_STATUS_TIERS[i].minApps
    ) {
      prereqTierIdx = i;
      break;
    }
  }

  const tierIdx = Math.min(scoreTierIdx, prereqTierIdx);
  const lockedByRequirements = prereqTierIdx < scoreTierIdx;

  const currentTier = CLUB_STATUS_TIERS[tierIdx];
  const nextTier =
    tierIdx < CLUB_STATUS_TIERS.length - 1 ? CLUB_STATUS_TIERS[tierIdx + 1] : null;
  const nextNeedsPrereq = Boolean(
    nextTier && (seasonsAtClub < nextTier.minSeasons || stats.apps < nextTier.minApps)
  );
  const nextTierLockHintTh =
    nextTier && nextNeedsPrereq
      ? `ล็อกขั้นต่ำ "${nextTier.titleTh}": ต้องอยู่ ${seasonsAtClub}/${nextTier.minSeasons} ฤดูกาล และลงเล่น ${stats.apps}/${nextTier.minApps} นัด`
      : null;

  const rawProgressPct = nextTier
    ? clamp(
        Math.round(
          ((score - currentTier.minScore) / (nextTier.minScore - currentTier.minScore)) * 100
        ),
        0,
        100
      )
    : 100;
  const progressPct = lockedByRequirements ? Math.min(99, rawProgressPct) : rawProgressPct;

  return {
    clubId: targetClubId,
    tierIndex: currentTier.tierIndex,
    tierId: currentTier.tierId,
    titleTh: currentTier.titleTh,
    titleEn: currentTier.titleEn,
    descriptionTh: currentTier.descriptionTh,
    score,
    nextTierMinScore: nextTier ? nextTier.minScore : null,
    nextTierTitleTh: nextTier ? nextTier.titleTh : null,
    progressPct,
    apps: stats.apps,
    goals: stats.goals,
    assists: stats.assists,
    seasonsAtClub,
    titlesWon: stats.titlesWon,
    recordsHeldCount,
    isCaptain,
    lockedByRequirements,
    nextTierMinSeasons: nextTier ? nextTier.minSeasons : null,
    nextTierMinApps: nextTier ? nextTier.minApps : null,
    nextTierLockHintTh,
  };
}

export function dismissClubRecordAlerts(save: CareerSave): CareerSave {
  if (!save.pendingClubRecordAlerts || save.pendingClubRecordAlerts.length === 0) {
    return save;
  }
  return {
    ...save,
    pendingClubRecordAlerts: [],
  };
}

export function clearActiveCareerSave() {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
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
