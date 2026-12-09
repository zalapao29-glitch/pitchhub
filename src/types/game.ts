export type GameScreen = 'TITLE_MENU' | 'CREATOR' | 'PLAYING' | 'CAREER_END';

export type Position =
  | 'ST'
  | 'LW'
  | 'RW'
  | 'CAM'
  | 'CM'
  | 'CDM'
  | 'LB'
  | 'CB'
  | 'RB'
  | 'GK';

export type FormationType = '4-3-3' | '4-2-3-1' | '3-5-2' | '4-4-2';

export type TacticalStyle = 'high_press' | 'possession' | 'counter';

export type LiveMatchMentality = 'defensive' | 'balanced' | 'attacking';
export type LiveMatchTackling = 'safe' | 'normal' | 'aggressive';
export type LiveMatchPassing = 'short' | 'balanced' | 'long_counter';
export type LiveMatchPressing = 'high_press' | 'mid_block' | 'low_block';

export interface LiveMatchTactics {
  mentality: LiveMatchMentality;
  tackling: LiveMatchTackling;
  passing: LiveMatchPassing;
  pressing?: LiveMatchPressing;
  modeKey?: string;
  headlineTh?: string;
  reasonTh?: string;
}

export type SubbedOffReason = 'neglect' | 'fatigue' | 'card_risk' | 'poor_form' | 'injury';

export type Continent =
  | 'Europe'
  | 'South America'
  | 'North & Central America'
  | 'Asia'
  | 'Africa'
  | 'Oceania';

export interface Country {
  code: string;
  nameTh: string;
  nameEn: string;
  flag: string;
  continent: Continent;
  isEU: boolean;
  isASEAN: boolean;
  /** 1-100 football reputation affecting work permit points */
  footballRank: number;
}

export type FaceShape = 'oval' | 'square' | 'round' | 'angular';
export type HairStyle =
  | 'short'
  | 'fade'
  | 'curly'
  | 'long'
  | 'buzz'
  | 'mohawk'
  | 'sidepart'
  | 'bald';
export type EyebrowStyle = 'natural' | 'thick' | 'arched' | 'sharp';
export type EyeStyle = 'focused' | 'calm' | 'intense' | 'wide';
export type FacialHairStyle = 'none' | 'stubble' | 'goatee' | 'fullbeard' | 'mustache';
export type KitPattern =
  | 'solid'
  | 'stripes'
  | 'hoops'
  | 'sash'
  | 'halves'
  | 'checkered'
  | 'camo'
  | 'raglan'
  | 'chevron'
  | 'side_stripes'
  | 'gradient';

export interface AvatarConfig {
  skinTone: string;
  faceShape: FaceShape;
  hairStyle: HairStyle;
  hairColor: string;
  eyebrows: EyebrowStyle;
  eyes: EyeStyle;
  facialHair: FacialHairStyle;
  kitPattern: KitPattern;
  kitPrimary: string;
  kitSecondary: string;
  squadNumber: number;
}

export interface PlayerStats {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
}

export type SquadRole = 'Key Player' | 'Starter' | 'Rotation' | 'Reserve' | 'Prospect';

export interface PlayerProfile {
  name: string;
  age: number;
  nationalityCode: string;
  primaryPos: Position;
  secondaryPos: Position | null;
  avatar: AvatarConfig;
  stats: PlayerStats;
  ovr: number;
  potential: number;
  /** 0 (fresh) to 100 (exhausted) */
  fatigue: number;
  /** 0 to 100 */
  morale: number;
  injuryWeeks: number;
  /** Career totals */
  careerApps: number;
  careerGoals: number;
  careerAssists: number;
  careerTrophies: number;
  careerMotm?: number;
  careerWins?: number;
  careerRatingSum?: number;
  careerRatedApps?: number;
  careerBestRating?: number;
  careerHatTricks?: number;
  careerBigMatchWins?: number;
  careerClubsPlayed?: string[];
  /** Current season totals */
  seasonApps: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonMotm?: number;
  seasonRatings: number[];
  trainedThisWeek: boolean;
  /** 0 to 100 */
  teammateRelation?: number;
  /** 0 to 100 */
  reputation?: number;
  /** Buffs purchased from Lifestyle & Recovery Shop */
  trainingBoostActive?: boolean;
  injuryShieldActive?: boolean;
  /** Permanently unlocked playstyle traits */
  unlockedTraitIds?: PlayerTraitId[];
  /** Active sports gear granting temporary stat boosts */
  equippedGear?: EquippedGearBuff[];
  /** Active personal staff contracts reducing fatigue & boosting training */
  personalStaff?: PersonalStaffContract[];
  /** Permanently owned real estate & vehicles granting weekly reputation & special events */
  ownedAssets?: OwnedLifestyleAsset[];
  /** National team career stats & tournament honors */
  intlCareer?: InternationalCareerRecord;
  /** European club competitions career stats & honors */
  europeanCareer?: EuropeanCareerRecord;
  /** Permanent percentage bonus to market value from individual & world awards */
  marketValueBoostPct?: number;
  /** Recorded individual league & Ballon d'Or awards won */
  individualAwards?: IndividualAwardRecord[];
  /** Highest OVR achieved across career */
  peakOvr?: number;
  /** True when player made a bold/confident press challenge adding pressure to the next match */
  nextMatchPressure?: boolean;
  /** True when critical press remarks upset the manager and risk being benched in the next match */
  nextMatchBenchRisk?: boolean;
  /** True when appointed official Club Captain at current club */
  isClubCaptain?: boolean;
  /** Season number when appointed Club Captain at current club */
  captaincyAppointedSeason?: number;
  /** Active Pro Longevity & Sports Science bio-hacking protocols */
  longevityPrograms?: ActiveLongevityProgram[];
  /** Late-career role/position adaptation chosen at age 31+ */
  lateCareerAdaptation?: LateCareerAdaptation | null;
  /** Last 10 match ratings across recent games/seasons for transfer scouting evaluation */
  recentMatchRatings?: number[];
  /** 0 to 100 pre-season & match fitness sharpness */
  matchSharpness?: number;
  /** 0 to 99 EXP accumulator per attribute (100 EXP = +1 attribute point) */
  statExp?: Partial<Record<keyof PlayerStats, number>>;
  /** Total positive teammateRelation points gained in current season (capped at +30/season) */
  seasonTeammateRelationGain?: number;
}

export interface Club {
  id: string;
  name: string;
  shortCode: string;
  leagueId: string;
  prestige: number; // Club Reputation 45-95
  attack: number;
  defense: number;
  wageBudgetTier: number; // multiplier for weekly wage
  primaryColor: string;
  secondaryColor: string;
  kitPattern: KitPattern;
  foreignSlotsUsed: number;
}

export interface League {
  id: string;
  name: string;
  countryCode: string;
  continent: Continent;
  tier: 1 | 2;
  prestige: number; // 1-100
  difficulty: number; // League Strength 1-100
  foreignQuotaMax: number;
  foreignQuotaNote: string;
  workPermitStrictness: 'None' | 'Moderate' | 'Strict';
  euExempt: boolean;
  aseanBonus: boolean;
  avgWeeklyWage: number; // EUR
}

export interface LeagueStandingRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export interface Contract {
  clubId: string;
  leagueId: string;
  wageWeekly: number; // EUR per week
  appearanceBonus?: number; // EUR per match played
  goalBonus?: number; // EUR per goal scored
  yearsLeft: number;
  role: SquadRole;
  releaseClause: number; // EUR
  transferListed: boolean;
  transferRequested: boolean;
  requestReason?: TransferReason;
  /** 0 to 100 — personal relationship with the manager */
  managerRelation: number;
  /** 0 to 100 — tactical trust from the coach (starts at 20 for LV.1 Reserve) */
  managerTrust?: number;
  /** 0 to 100 */
  boardRelation: number;
  lastRequestVerdict?: string;
  /** Number of completed seasons played at current club */
  seasonsAtCurrentClub?: number;
  /** Unlocked when Manager Trust (managerTrust) reaches 100% at current club */
  tacticalFreedomUnlocked?: boolean;
  /** Preferred tactical position proposed to & approved by the coach once Trust reaches 100% */
  preferredProposedPos?: Position | null;
  /** Parent club ID when player is currently on a loan spell */
  loanFromClubId?: string | null;
  /** Accumulator tracking half-point increments for -50% Manager Trust gain speed */
  managerTrustHalfProgress?: number;
}

export type TransferReason =
  | 'ต้องการลงเล่นมากขึ้น'
  | 'อยากลุ้นแชมป์ระดับสูง'
  | 'ค่าเหนื่อยไม่พอใจ'
  | 'อยากย้ายไปท้าทายลีกใหม่';

export interface WorkPermitCheck {
  eligible: boolean;
  statusLabel: string;
  reason: string;
}

export type NegotiationStatus = 'initial' | 'countered' | 'accepted' | 'walked_away';

export type PersonalAgentTier = 'local' | 'continental' | 'super_agent';

export interface PersonalAgentDef {
  tier: PersonalAgentTier;
  nameTh: string;
  nameEn: string;
  taglineTh: string;
  commissionPct: number;
  retainerFee: number;
  bigClubPrestigeBoost: number;
  offerSpawnBonusPct: number;
  negotiationCeilingBoostPct: number;
  workPermitPointsBonus: number;
  perks: string[];
}

export interface ActivePersonalAgent {
  tier: PersonalAgentTier;
  nameTh: string;
  commissionPct: number;
  hiredSeason: number;
  hiredWeek: number;
}

export type TransferOfferType = 'transfer' | 'loan';

export interface TransferWindowStatus {
  isWindowOpen: boolean;
  windowPhase: 'winter' | 'summer' | 'closed';
  windowLabelTh: string;
  appsCount: number;
  minAppsRequired: number;
  meetsAppsRequirement: boolean;
  canReceiveOffers: boolean;
  blockReasonTh: string | null;
}

export interface TransferOffer {
  id: string;
  clubId: string;
  leagueId: string;
  isRenewal?: boolean;
  offerType?: TransferOfferType;
  loanParentClubId?: string;
  loanDurationSeasons?: number;
  createdSeason?: number;
  createdWeek?: number;
  wageWeekly: number;
  appearanceBonus: number;
  goalBonus: number;
  contractYears: number;
  role: SquadRole;
  signingBonus: number;
  releaseClause: number;
  initialReleaseClause?: number;
  transferFee: number;
  workPermit: WorkPermitCheck;
  pitchNote: string;
  /** Negotiation state */
  negotiationStatus: NegotiationStatus;
  negotiationRound: number;
  clubPatience: number; // 0-100
  clubFeedback?: string;
  maxWageCeiling: number;
}

export interface NegotiationProposal {
  wageWeekly: number;
  appearanceBonus: number;
  goalBonus: number;
  contractYears: number;
  role: SquadRole;
  releaseClause: number;
}

export type TransferRumorTrigger = 'form' | 'ovr_up' | 'late_season' | 'market';
export type TransferInterestLevel = 'monitoring' | 'strong_interest' | 'imminent_bid';

export interface TransferRumor {
  id: string;
  clubId: string;
  leagueId: string;
  season: number;
  week: number;
  headline: string;
  reasonText: string;
  sourceName: string;
  trigger: TransferRumorTrigger;
  interestLevel: TransferInterestLevel;
  estimatedWageWeekly: number;
  estimatedRole: SquadRole;
  convertedToOffer?: boolean;
}

export type MilestoneCategory = 'scoring' | 'consistency' | 'development' | 'honors';

export interface CareerMilestoneDef {
  id: string;
  category: MilestoneCategory;
  title: string;
  description: string;
  badgeTone: 'emerald' | 'sky' | 'amber' | 'gold' | 'rose';
  targetValue: number;
  unitLabel: string;
}

export interface UnlockedMilestone {
  id: string;
  unlockedSeason: number;
  unlockedWeek: number;
  clubId: string;
}

export type PlayerTraitId =
  | 'clinical_finisher'
  | 'killer_pass'
  | 'speedster'
  | 'team_leader'
  | 'pressing_machine'
  | 'shot_stopper';

export interface PlayerTraitDef {
  id: PlayerTraitId;
  nameTh: string;
  nameEn: string;
  conditionText: string;
  effectText: string;
  bonusPct: number;
  category: 'attack' | 'playmaking' | 'physical' | 'mental' | 'defense';
}

export interface UnlockedTrait {
  id: PlayerTraitId;
  unlockedSeason: number;
  unlockedWeek: number;
  clubId: string;
}

export interface SeasonSummaryRecord {
  season: number;
  clubId: string;
  leagueId: string;
  apps: number;
  goals: number;
  assists: number;
  motm: number;
  avgRating: number;
  leagueRank: number;
  wonTitle: boolean;
  awardsWon?: IndividualAwardId[];
}

export type TrainingFocus = keyof PlayerStats | 'recovery';
export type TrainingIntensity = 'light' | 'normal' | 'intense';

export interface TrainingOutcome {
  focus: TrainingFocus;
  intensity: TrainingIntensity;
  statDelta: Partial<PlayerStats>;
  expDelta?: Partial<Record<keyof PlayerStats, number>>;
  expProgressAfter?: Partial<Record<keyof PlayerStats, number>>;
  fatigueDelta: number;
  moraleDelta: number;
  managerTrustDelta?: number;
  injured: boolean;
  injuryWeeks: number;
  message: string;
}

export interface SmartTrainingRecommendation {
  focus: TrainingFocus;
  intensity: TrainingIntensity;
  projectedFatigueDelta: number;
  projectedInjuryRisk: number;
  mode: 'recovery' | 'balanced' | 'push';
  coachMessage: string;
}

export type MiniObjectiveType =
  | 'SCORE_GOALS'
  | 'ASSIST_GOALS'
  | 'AVG_RATING'
  | 'KEEP_MORALE'
  | 'MATCH_WIN_STREAK'
  | 'TRAIN_CONSISTENT';

export interface MiniObjectiveReward {
  morale?: number;
  reputation?: number;
  money?: number;
  managerRelation?: number;
  managerTrust?: number;
}

export interface MiniObjective {
  id: string;
  type: MiniObjectiveType;
  title: string;
  description: string;
  progress: number;
  target: number;
  targetRating?: number;
  targetMorale?: number;
  matchesElapsed: number;
  matchesWindow: number;
  ratingSum?: number;
  reward: MiniObjectiveReward;
  rewardLabel: string;
}

export interface CompletedObjectiveSummary {
  id: string;
  title: string;
  rewardLabel: string;
  reward: MiniObjectiveReward;
}

export interface ActionFeedbackChip {
  label: string;
  tone: 'emerald' | 'amber' | 'rose' | 'sky' | 'gold';
}

export interface ActionFeedbackItem {
  id: string;
  kind:
    | 'train'
    | 'day'
    | 'match'
    | 'objective'
    | 'interview'
    | 'shop'
    | 'injury'
    | 'bond'
    | 'transfer'
    | 'milestone'
    | 'trait'
    | 'intl'
    | 'euro'
    | 'award'
    | 'sponsor'
    | 'captain'
    | 'record'
    | 'invest';
  title: string;
  chips: ActionFeedbackChip[];
}

export type InterviewStyle = 'humble' | 'confident' | 'rally';

export interface PostMatchInterviewOption {
  id: string;
  style: InterviewStyle;
  styleLabel: string;
  quote: string;
  effectHint: string;
  moraleDelta: number;
  fatigueDelta: number;
  reputationDelta: number;
  managerDelta: number;
  boardDelta: number;
  teammateDelta: number;
  addsNextMatchPressure?: boolean;
  addsNextMatchBenchRisk?: boolean;
  responseText: string;
}

export interface PostMatchInterviewOutcome {
  chosenOptionId: string;
  styleLabel: string;
  quote: string;
  summaryText: string;
  moraleDelta: number;
  fatigueDelta: number;
  reputationDelta: number;
  managerDelta: number;
  boardDelta: number;
  teammateDelta: number;
  addedPressure?: boolean;
  addedBenchRisk?: boolean;
}

export interface PostMatchInterview {
  id: string;
  season: number;
  week: number;
  matchHeadline: string;
  matchTone: 'win_star' | 'win' | 'draw' | 'loss' | 'sideline';
  reporterLabel: string;
  question: string;
  options: [PostMatchInterviewOption, PostMatchInterviewOption, PostMatchInterviewOption];
  outcome?: PostMatchInterviewOutcome;
}

export type GearSlot = 'boots' | 'pro_kit' | 'tracker' | 'accessory';

export interface EquippedGearBuff {
  id: string;
  name: string;
  slot: GearSlot;
  statBonuses: Partial<PlayerStats>;
  trainingBonusChance?: number;
  remainingMatches: number;
  maxMatches: number;
}

export type PersonalStaffRole = 'fitness' | 'physio' | 'performance' | 'nutrition' | 'medical_team';

export interface PersonalStaffContract {
  id: string;
  name: string;
  role: PersonalStaffRole;
  remainingWeeks: number;
  totalWeeks: number;
  postMatchFatigueReduction: number;
  trainingFatigueReduction: number;
  trainingInjuryReductionPct: number;
  trainingBonusStatChance: number;
}

export type LifestyleAssetTier =
  | 'condo'
  | 'sportscar'
  | 'pool_house'
  | 'supercar'
  | 'villa'
  | 'private_jet';

export interface OwnedLifestyleAsset {
  id: string;
  name: string;
  tier: LifestyleAssetTier;
  weeklyReputationGain: number;
  purchasedSeason: number;
  purchasedWeek: number;
}

export type ShopItemCategory =
  | 'equipment'
  | 'staff'
  | 'assets'
  | 'recovery'
  | 'longevity'
  | 'training'
  | 'lifestyle';

export interface ActiveLongevityProgram {
  id: string;
  name: string;
  remainingWeeks: number;
  totalWeeks: number;
  postMatchFatigueReduction: number;
  weeklyRecoveryBonus: number;
  chronicInjuryReductionPct: number;
  declineShieldPoints: number;
  maxAgeExtension: number;
}

export interface LateCareerAdaptationOption {
  id: string;
  titleTh: string;
  subtitleTh: string;
  descriptionTh: string;
  suitableFromPositions: Position[];
  targetPos: Position;
  canPromoteToPrimary: boolean;
  statShift: Partial<PlayerStats>;
  postMatchFatigueReduction: number;
  startingChanceBonus: number;
  maxAgeExtension: number;
}

export interface LateCareerAdaptation {
  roleId: string;
  titleTh: string;
  subtitleTh: string;
  originalPrimaryPos: Position;
  adaptedTargetPos: Position;
  promotedToPrimary: boolean;
  postMatchFatigueReduction: number;
  startingChanceBonus: number;
  maxAgeExtension: number;
  adaptedSeason: number;
  adaptedAge: number;
}

export interface LifestyleShopItem {
  id: string;
  category: ShopItemCategory;
  name: string;
  subtitle: string;
  price: number;
  /** Early-access wealth price when player is under minUnlockAge (e.g. < 28) */
  earlyAccessPrice?: number;
  minUnlockAge?: number;
  effectSummary: string;
  luxuryTier?: 1 | 2 | 3 | 4;
  fatigueDelta?: number;
  moraleDelta?: number;
  reputationDelta?: number;
  teammateDelta?: number;
  injuryWeeksDelta?: number;
  grantTrainingBoost?: boolean;
  grantInjuryShield?: boolean;
  /** Equipment fields */
  gearSlot?: GearSlot;
  statBonuses?: Partial<PlayerStats>;
  trainingBonusChance?: number;
  durationMatches?: number;
  /** Personal Staff fields */
  staffRole?: PersonalStaffRole;
  durationWeeks?: number;
  postMatchFatigueReduction?: number;
  trainingFatigueReduction?: number;
  trainingInjuryReductionPct?: number;
  trainingBonusStatChance?: number;
  slowsVeteranDecline?: boolean;
  /** Pro Longevity & Bio-Hacking fields */
  isLongevityProgram?: boolean;
  weeklyRecoveryBonus?: number;
  chronicInjuryReductionPct?: number;
  declineShieldPoints?: number;
  maxAgeExtension?: number;
  /** Real estate & vehicle asset fields */
  assetTier?: LifestyleAssetTier;
  weeklyReputationGain?: number;
  weeklyFatigueRecoveryBonus?: number;
  weeklyTeammateGain?: number;
  sponsorTriggerBonus?: boolean;
  travelFatigueReduction?: number;
}

export interface ShopPurchaseResult {
  item: LifestyleShopItem;
  moraleDelta: number;
  fatigueDelta: number;
  reputationDelta: number;
  teammateDelta: number;
  injuryWeeksDelta: number;
  activatedBoost: boolean;
  activatedShield: boolean;
  equippedGear?: EquippedGearBuff;
  hiredStaff?: PersonalStaffContract;
  activatedLongevity?: ActiveLongevityProgram;
  purchasedAsset?: OwnedLifestyleAsset;
  message: string;
}

export type NationalTeamTier = 'U23' | 'SENIOR';

export type NationalTeamTournamentId =
  | 'sea_games'
  | 'u23_continental'
  | 'asian_cup'
  | 'world_cup_qual'
  | 'world_cup'
  | 'continental_cup';

export interface NationalTeamMatchFixture {
  matchIndex: number;
  roundLabel: string;
  opponentCountryCode: string;
  opponentNameTh: string;
  opponentRating: number;
  isNeutralOrHome: boolean;
  played?: boolean;
  teamScore?: number;
  opponentScore?: number;
  playerGoals?: number;
  playerAssists?: number;
  rating?: number;
  decidedByPenalties?: boolean;
}

export interface NationalTeamGroupRow {
  countryCode: string;
  teamNameTh: string;
  rating: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
  isPlayerTeam?: boolean;
}

export type NationalTeamBracketRound = 'qf' | 'sf' | 'final';

export interface NationalTeamBracketMatch {
  id: string;
  round: NationalTeamBracketRound;
  label: string;
  homeCode: string;
  homeNameTh: string;
  awayCode: string;
  awayNameTh: string;
  homeScore?: number;
  awayScore?: number;
  winnerCode?: string;
  isPlayerMatch?: boolean;
  played: boolean;
  decidedByPenalties?: boolean;
}

export interface NationalTeamKnockoutBracket {
  qf: NationalTeamBracketMatch[];
  sf: NationalTeamBracketMatch[];
  final: NationalTeamBracketMatch | null;
}

export interface NationalTeamHonorRecord {
  id: string;
  season: number;
  tournamentId: NationalTeamTournamentId;
  tournamentNameTh: string;
  tier: NationalTeamTier;
  finishLabel: string;
  wonTitle: boolean;
  capsInTournament: number;
  goalsInTournament: number;
  assistsInTournament: number;
}

export interface NationalTeamCallup {
  id: string;
  season: number;
  week: number;
  triggerLabel: string;
  countryCode: string;
  teamNameTh: string;
  tier: NationalTeamTier;
  tournamentId: NationalTeamTournamentId;
  tournamentNameTh: string;
  tournamentSubtitle: string;
  status: 'pending' | 'accepted' | 'completed';
  isKnockout: boolean;
  hasKnockoutStage?: boolean;
  currentStage?: 'group' | 'qf' | 'sf' | 'final';
  groupName?: string;
  groupStandings?: NationalTeamGroupRow[];
  knockoutBracket?: NationalTeamKnockoutBracket;
  eliminatedInStage?: string;
  fixtures: NationalTeamMatchFixture[];
  currentFixtureIndex: number;
  wonTournament?: boolean;
  finalSummaryText?: string;
}

export interface InternationalCareerRecord {
  seniorCaps: number;
  seniorGoals: number;
  seniorAssists: number;
  u23Caps: number;
  u23Goals: number;
  u23Assists: number;
  totalCaps: number;
  totalGoals: number;
  totalAssists: number;
  intlTrophies: number;
  tournamentsPlayed: string[];
  bestTournamentResult?: string;
  coachTrust?: number;
  worldCupQualified?: boolean;
  honorsHistory?: NationalTeamHonorRecord[];
}

export type EuropeanCompetitionId = 'champions_cup' | 'europa_cup';
export type EuropeanKnockoutRound = 'r16' | 'qf' | 'sf' | 'final';

export interface EuropeanGroupRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export interface EuropeanGroup {
  name: string; // e.g. 'กลุ่ม A' .. 'กลุ่ม H'
  rows: EuropeanGroupRow[];
}

export interface EuropeanKnockoutMatch {
  id: string;
  round: EuropeanKnockoutRound;
  label: string;
  homeClubId: string;
  awayClubId: string;
  homeScore?: number;
  awayScore?: number;
  winnerClubId?: string;
  decidedByPenalties?: boolean;
  played: boolean;
}

export interface EuropeanTournamentState {
  id: EuropeanCompetitionId;
  nameTh: string;
  nameEn: string;
  season: number;
  /** 0..5 = Group MD1..MD6, 6 = R16, 7 = QF, 8 = SF, 9 = Final, 10 = Completed */
  completedRounds: number;
  scheduleWeeks: number[];
  groups: EuropeanGroup[];
  knockout: {
    r16: EuropeanKnockoutMatch[];
    qf: EuropeanKnockoutMatch[];
    sf: EuropeanKnockoutMatch[];
    final: EuropeanKnockoutMatch | null;
  };
  championClubId?: string;
  runnerUpClubId?: string;
}

export interface PendingEuropeanMatch {
  id: string;
  competitionId: EuropeanCompetitionId;
  competitionNameTh: string;
  roundIndex: number;
  round: 'group' | EuropeanKnockoutRound;
  roundLabel: string;
  groupName?: string;
  week: number;
  opponentClubId: string;
  isHome: boolean;
  bonusMoney: number;
  reputationBonus: number;
}

export interface EuropeanHonorRecord {
  id: string;
  season: number;
  competitionId: EuropeanCompetitionId;
  competitionNameTh: string;
  clubId: string;
  finishLabel: string;
  wonTitle: boolean;
  apps: number;
  goals: number;
  assists: number;
}

export interface EuropeanCareerRecord {
  championsCupApps: number;
  championsCupGoals: number;
  championsCupAssists: number;
  championsCupTitles: number;
  europaCupApps: number;
  europaCupGoals: number;
  europaCupAssists: number;
  europaCupTitles: number;
  bestFinish?: string;
  honorsHistory?: EuropeanHonorRecord[];
}

export type IndividualAwardId =
  | 'golden_boot'
  | 'playmaker'
  | 'league_pots'
  | 'golden_boy'
  | 'ballon_dor';

export interface LeagueAwardCandidate {
  playerId: string;
  playerName: string;
  clubId: string;
  nationalityCode: string;
  position: Position;
  age: number;
  ovr: number;
  apps: number;
  goals: number;
  assists: number;
  motm: number;
  avgRating: number;
  leagueRank: number;
  awardScore: number;
  isUser: boolean;
}

export interface LeagueAwardWinner {
  awardId: Exclude<IndividualAwardId, 'ballon_dor'>;
  titleTh: string;
  titleEn: string;
  subtitleTh: string;
  winner: LeagueAwardCandidate;
  runnersUp: LeagueAwardCandidate[];
  userRank: number | null;
  userEligible: boolean;
  userIneligibleReason?: string;
  userStatsLine?: string;
}

export interface BallonDorNominee {
  rank: number;
  playerId: string;
  playerName: string;
  clubId: string;
  leagueId: string;
  nationalityCode: string;
  position: Position;
  ovr: number;
  seasonGoals: number;
  seasonAssists: number;
  avgRating: number;
  trophiesSummary: string;
  votePoints: number;
  voteSharePct: number;
  isUser: boolean;
}

export interface IndividualAwardRecord {
  id: string;
  season: number;
  awardId: IndividualAwardId;
  titleTh: string;
  titleEn: string;
  clubId: string;
  leagueId: string;
  statSummary: string;
  reputationBonus: number;
  marketValueBoostPct: number;
  ballonDorRank?: number;
  voteSharePct?: number;
}

export interface SeasonAwardsCeremony {
  id: string;
  season: number;
  leagueId: string;
  leagueName: string;
  userClubId: string;
  userAgeInSeason: number;
  userApps: number;
  userGoals: number;
  userAssists: number;
  userAvgRating: number;
  userLeagueRank: number;
  userWonLeagueTitle: boolean;
  goldenBoot: LeagueAwardWinner;
  playmaker: LeagueAwardWinner;
  playerOfSeason: LeagueAwardWinner;
  goldenBoy: LeagueAwardWinner;
  ballonDorTop10: BallonDorNominee[];
  userBallonDorRank: number;
  userBallonDorPoints: number;
  userBallonDorVoteSharePct: number;
  userBallonDorNote: string;
  userWonAwardIds: IndividualAwardId[];
  userMadeBallonDorTop10: boolean;
  userBallonDorPodium: boolean;
  reputationGained: number;
  marketValueBoostPctGained: number;
  reputationBefore: number;
  reputationAfter: number;
  marketValueBefore: number;
  marketValueAfter: number;
  claimed: boolean;
}

export type MatchEventKind =
  | 'kickoff'
  | 'halftime'
  | 'stoppage'
  | 'goal'
  | 'assist'
  | 'key_pass'
  | 'tackle'
  | 'save'
  | 'yellow_card'
  | 'red_card'
  | 'substitution'
  | 'foul'
  | 'offside'
  | 'chance'
  | 'coach_note'
  | 'fulltime';

export interface MatchSubstitutionDetail {
  inPlayerId?: string;
  inPlayerName?: string;
  inJersey?: number;
  inIsUserPlayer?: boolean;
  outPlayerId?: string;
  outPlayerName?: string;
  outJersey?: number;
  outIsUserPlayer?: boolean;
  reason?: string;
}

export interface MatchEvent {
  minute: number;
  type: 'KICKOFF' | 'GOAL' | 'ASSIST' | 'KEY_PASS' | 'TACKLE' | 'SAVE' | 'YELLOW' | 'CHANCE' | 'SUB' | 'FULLTIME';
  text: string;
  isPlayerHighlight: boolean;
  playerId?: string;
  playerName?: string;
  jerseyNumber?: number;
  teamId?: string;
  teamName?: string;
  teamShortCode?: string;
  teamSide?: 'user' | 'opp';
  isUserPlayer?: boolean;
  assistPlayerId?: string;
  assistPlayerName?: string;
  assistJerseyNumber?: number;
  assistIsUserPlayer?: boolean;
  cardType?: 'yellow' | 'red';
  eventKind?: MatchEventKind;
  substitution?: MatchSubstitutionDetail;
}

export interface MatchSpotlight {
  kind: 'derby' | 'title_decider' | 'top_clash' | 'relegation_clash' | 'season_finale';
  badgeLabel?: 'DERBY MATCH' | 'BIG MATCH';
  rivalryName?: string;
  title: string;
  subtitle: string;
  expectationText: string;
  moraleBonus: number;
  reputationBonus: number;
  moneyBonus: number;
  accentTone: 'gold' | 'rose' | 'amber';
}

export type SocialPostSentiment = 'hype' | 'praise' | 'neutral' | 'critical';

export type SocialRoleBadge =
  | 'สื่อกีฬา'
  | 'แฟนบอล'
  | 'กูรูฟุตบอล'
  | 'แฟนคลับทีมชาติ'
  | 'สายมีม/กองเชียร์'
  | 'สถิติ & แท็กติก'
  | 'แฟนบอลคู่แข่ง'
  | 'แฟนบอลท้องถิ่นยุโรป'
  | 'สื่อต่างประเทศ';

export interface PostMatchSocialPost {
  id: string;
  authorName: string;
  handle: string;
  roleBadge: SocialRoleBadge;
  isMedia?: boolean;
  verified?: boolean;
  sentiment: SocialPostSentiment;
  text: string;
  likes: number;
  reposts: number;
  timeAgo: string;
}

export type BigMatchPressTrigger =
  | 'DERBY'
  | 'EUROPEAN'
  | 'NATIONAL'
  | 'HAT_TRICK'
  | 'BIG_MATCH'
  | 'GOAL_BLITZ'
  | 'LATE_WINNER'
  | 'PLAYMAKER'
  | 'TITLE_RACE'
  | 'RELEGATION'
  | 'TRANSFER_RUMOR'
  | 'NEXT_DERBY'
  | 'DISCIPLINE_CRISIS'
  | 'LOSS_PRESSURE'
  | 'POOR_PERFORMANCE'
  | 'PRESSURE_RESPONSE'
  | 'GK_WALL';

export type BigMatchPressStyle = 'humble' | 'confident' | 'professional';

export interface BigMatchPressOption {
  id: BigMatchPressStyle;
  styleLabel: string;
  quote: string;
  effectHint: string;
  teammateDelta: number;
  reputationDelta: number;
  moraleDelta: number;
  managerDelta?: number;
  boardDelta?: number;
  fatigueDelta?: number;
  addsNextMatchPressure?: boolean;
  addsNextMatchBenchRisk?: boolean;
  responseText: string;
}

export interface BigMatchPressQuestion {
  id: string;
  triggerReason: BigMatchPressTrigger;
  triggerBadgeLabel: string;
  reporterName: string;
  outletName: string;
  question: string;
  options: [BigMatchPressOption, BigMatchPressOption, BigMatchPressOption];
  answeredOptionId?: BigMatchPressStyle;
  answerSummaryText?: string;
}

export interface MatchResult {
  matchId?: string;
  week: number;
  season: number;
  clubId: string;
  opponentId: string;
  opponentName: string;
  isHome: boolean;
  teamScore: number;
  opponentScore: number;
  playerGoals: number;
  playerAssists: number;
  rating: number;
  motm: boolean;
  events: MatchEvent[];
  statGrowth: Partial<PlayerStats>;
  ovrBefore: number;
  ovrAfter: number;
  fatigueAfter: number;
  moraleAfter: number;
  bonusEarned?: number;
  spotlightTitle?: string;
  spotlightMetExpectation?: boolean;
  spotlightBonusEarned?: number;
  spotlightDoubleBonus?: boolean;
  competitionLabel?: string;
  isDerby?: boolean;
  isEuropeanCup?: boolean;
  isInternational?: boolean;
  hasRedCard?: boolean;
  hadNextMatchPressure?: boolean;
  socialFeed?: PostMatchSocialPost[];
  pressQuestion?: BigMatchPressQuestion | null;
  sponsorReport?: SponsorMatchReport;
  managerInstructionResult?: ManagerInstructionResult | null;
  halfTimeTacticUsed?: HalfTimeTacticId;
  startsOnBench?: boolean;
  subOnMinute?: number;
  isPreSeasonTrial?: boolean;
}

export type MatchDecisionCategory =
  | 'PENALTY'
  | 'DRIBBLE_1V1'
  | 'DEFEND_DUEL'
  | 'FREE_KICK'
  | 'FINAL_PASS'
  | 'GK_SAVE';

export type MatchDecisionRisk = 'safe' | 'balanced' | 'risky';

export type MatchDecisionActionKind =
  | 'shoot'
  | 'pass'
  | 'dribble'
  | 'tackle'
  | 'intercept'
  | 'save';

export interface MatchDecisionOption {
  id: string;
  label: string;
  hint: string;
  primaryStat: keyof PlayerStats;
  secondaryStat: keyof PlayerStats;
  riskLevel: MatchDecisionRisk;
  actionKind: MatchDecisionActionKind;
}

export interface MatchDecisionPrompt {
  id: string;
  minute: number;
  category: MatchDecisionCategory;
  title: string;
  situation: string;
  ballZone: 'attack_box' | 'attack_wing' | 'midfield' | 'defend_box';
  options: [MatchDecisionOption, MatchDecisionOption];
}

export interface MatchDecisionOutcome {
  promptId: string;
  minute: number;
  chosenOptionId: string;
  success: boolean;
  outcomeType: 'GOAL' | 'ASSIST' | 'SAVE' | 'TACKLE' | 'KEY_PASS' | 'CHANCE' | 'YELLOW';
  teamGoalDelta: number;
  opponentGoalDelta: number;
  playerGoalDelta: number;
  playerAssistDelta: number;
  ratingDelta: number;
  headline: string;
  detail: string;
  event: MatchEvent;
}

export interface AmbientMatchEvent {
  minute: number;
  side: 'user_team' | 'opponent';
  teamGoalDelta: number;
  opponentGoalDelta: number;
  event: MatchEvent;
}

export interface MatchRosterPlayer {
  id: string;
  name: string;
  jerseyNumber: number;
  position: Position;
  role: 'gk' | 'def' | 'mid' | 'att';
  isUserPlayer: boolean;
}

export interface MatchTeamRoster {
  starters: MatchRosterPlayer[];
  bench: MatchRosterPlayer[];
}

export interface LiveMatchPlan {
  week: number;
  season: number;
  club: Club;
  opponent: Club;
  league: League;
  isHome: boolean;
  startingChance: number;
  teamFormation: FormationType;
  teamTactic: TacticalStyle;
  opponentFormation: FormationType;
  opponentTactic: TacticalStyle;
  playerRoleLabel: string;
  decisions: MatchDecisionPrompt[];
  ambientEvents: AmbientMatchEvent[];
  initialRating: number;
  spotlight?: MatchSpotlight | null;
  chemistryBonusPct?: number;
  isInternational?: boolean;
  intlTournamentName?: string;
  intlRoundLabel?: string;
  intlTier?: NationalTeamTier;
  isEuropeanCup?: boolean;
  euroCompetitionId?: EuropeanCompetitionId;
  euroCompetitionName?: string;
  euroRoundLabel?: string;
  euroBonusMoney?: number;
  euroReputationBonus?: number;
  isClubCaptain?: boolean;
  managerInstruction?: ManagerInstruction | null;
  isPreSeasonTrial?: boolean;
  startsOnBench?: boolean;
  subOnMinute?: number;
  preSubScore?: {
    team: number;
    opp: number;
    events: MatchEvent[];
  };
  userRoster?: MatchTeamRoster;
  oppRoster?: MatchTeamRoster;
}

export type ManagerInstructionContext = 'drawing' | 'leading_late' | 'trailing';

export type ManagerInstructionPosGroup = 'attacker' | 'midfielder' | 'defender' | 'gk';

export type TouchlinePitchMovementBias =
  | 'balanced'
  | 'drop_deep_defend'
  | 'hold_possession'
  | 'cautious_tackle'
  | 'wing_cover'
  | 'hold_up_front'
  | 'high_press'
  | 'box_crash'
  | 'shoot_on_sight'
  | 'wide_overlap'
  | 'vertical_pass'
  | 'through_ball'
  | 'dribble_foul'
  | 'draw_markers';

export interface TouchlinePitchBehavior {
  lineHeightShift: number;
  pressIntensityShift: number;
  passTempoBias: 'short_safe' | 'through_vertical' | 'balanced' | 'hold_up';
  movementBias: TouchlinePitchMovementBias;
  shootUrgencyShift: number;
  foulRiskMultiplier: number;
  dribbleTimerMultiplier: number;
}

export type ManagerInstructionId =
  // Leading 65'+
  | 'defend_deep_block'
  | 'hold_possession_tempo'
  | 'midfield_tackle_cautious'
  | 'compact_wing_cover'
  | 'counter_outlet_hold'
  // Trailing
  | 'high_press_front'
  | 'crash_penalty_box'
  | 'shoot_on_sight'
  | 'overlap_attack_cross'
  | 'all_out_vertical_pass'
  | 'win_ball_fast_transition'
  // Drawing / Opening
  | 'through_ball_playmaker'
  | 'dribble_draw_foul'
  | 'draw_markers_space'
  | 'half_space_finish'
  | 'midfield_tempo'
  | 'win_aerial_duels_box'
  | 'disciplined_play'
  | 'press_trap_sideline'
  | 'box_to_box_support';

export interface ManagerInstruction {
  id: ManagerInstructionId;
  context?: ManagerInstructionContext;
  posGroups?: ManagerInstructionPosGroup[];
  exactPositions?: Position[];
  titleTh: string;
  subtitleTh: string;
  conditionLabelTh: string;
  managerReasonTh: string;
  targetCount?: number;
  ratingTarget?: number;
  trustReward: number;
  ratingReward?: number;
  moraleReward: number;
  trustPenalty?: number;
  pitchBehavior?: TouchlinePitchBehavior;
}

export type HalfTimeTacticId = 'all_out_attack' | 'balanced' | 'counter_attack';

export interface MatchTacticalReport {
  shotsOnTarget: number;
  userShots?: number;
  passesCompleted: number;
  tacklesWon: number;
  interceptions?: number;
  keyPasses?: number;
  boxEntries?: number;
  turnovers?: number;
  foulsCommitted?: number;
  userYellows: number;
  userReds: number;
  playerYellows: number;
  playerReds: number;
  goalsConceded: number;
  goalsConcededSinceSwitch?: number;
  neglectStrikes?: number;
  subbedOffMinute?: number | null;
  subbedOffReason?: SubbedOffReason;
  finalInstruction?: ManagerInstruction | null;
  liveTactics?: LiveMatchTactics;
}

export interface ManagerInstructionResult {
  instruction: ManagerInstruction;
  completed: boolean;
  violated?: boolean;
  progressSummaryTh: string;
  violationReasonTh?: string;
  trustDelta: number;
  ratingDelta?: number;
  moraleDelta: number;
  trustBefore: number;
  trustAfter: number;
  subbedOffMinute?: number | null;
  captainProtected?: boolean;
  unlockedTacticalProposalNow: boolean;
}

export interface InteractiveMatchSummary {
  plan: LiveMatchPlan;
  teamScore: number;
  opponentScore: number;
  playerGoals: number;
  playerAssists: number;
  rating: number;
  events: MatchEvent[];
  hasRedCard?: boolean;
  halfTimeTactic?: HalfTimeTacticId;
  tacticalReport?: MatchTacticalReport;
  finalInstruction?: ManagerInstruction | null;
  subbedOffMinute?: number | null;
  subbedOffReason?: SubbedOffReason;
  matchInjuryWeeks?: number;
  liveTactics?: LiveMatchTactics;
  instructionRatingApplied?: boolean;
}

export interface CareerLogEntry {
  id: string;
  season: number;
  week: number;
  type:
    | 'MATCH'
    | 'TRANSFER'
    | 'TROPHY'
    | 'INJURY'
    | 'TRAINING'
    | 'OBJECTIVE'
    | 'NATIONAL'
    | 'EURO'
    | 'SPONSOR';
  text: string;
}

export type OffPitchEventCategory =
  | 'TEAMMATE'
  | 'COACH'
  | 'MEDIA'
  | 'LIFESTYLE'
  | 'FITNESS'
  | 'FANS';

export type OffPitchSceneVariant =
  | 'tactics_room'
  | 'locker_room'
  | 'training_pitch'
  | 'nightclub'
  | 'press_social'
  | 'physio_lab';

export interface OffPitchRiskOutcome {
  moraleDelta?: number;
  fatigueDelta?: number;
  teammateDelta?: number;
  managerDelta?: number;
  boardDelta?: number;
  reputationDelta?: number;
  moneyDelta?: number;
  bondDelta?: number;
  injuryWeeksDelta?: number;
  resultText: string;
}

export interface OffPitchOption {
  id: string;
  label: string;
  effectHint: string;
  moraleDelta: number;
  fatigueDelta: number;
  teammateDelta: number;
  managerDelta: number;
  boardDelta: number;
  reputationDelta: number;
  moneyDelta?: number;
  bondDelta?: number;
  bonusStat?: keyof PlayerStats;
  bonusStatChance?: number;
  riskChance?: number;
  riskOutcome?: OffPitchRiskOutcome;
  resultText: string;
}

export interface OffPitchOutcome {
  chosenOptionId: string;
  chosenLabel: string;
  summaryText: string;
  moraleDelta: number;
  fatigueDelta: number;
  teammateDelta: number;
  managerDelta: number;
  boardDelta: number;
  reputationDelta: number;
  moneyDelta: number;
  bondDelta?: number;
  targetTeammateName?: string;
  triggeredRisk?: boolean;
  injuryWeeksAdded?: number;
  gainedStat?: { stat: keyof PlayerStats; amount: number } | null;
}

export interface WeeklyOffPitchEvent {
  id: string;
  templateKey?: string;
  dayLabel: string;
  category: OffPitchEventCategory;
  sceneVariant?: OffPitchSceneVariant;
  title: string;
  description: string;
  targetTeammateId?: string;
  targetTeammateName?: string;
  options: OffPitchOption[];
  outcome?: OffPitchOutcome;
}

export type TeammateBondRole = 'captain' | 'zone_partner' | 'rival' | 'squad';

export interface SquadTeammate {
  id: string;
  name: string;
  age: number;
  nationalityCode: string;
  position: Position;
  ovr: number;
  recentForm: number; // e.g. 5.5 - 9.2 match rating form
  squadNumber: number;
  isStarter: boolean;
  /** 0 to 100 personal friendship / on-pitch chemistry with user */
  bond?: number;
  bondRole?: TeammateBondRole;
}

export interface TeamChemistrySummary {
  averageBond: number;
  chemistryLabel: string;
  decisionSuccessBonus: number;
  moraleMatchBonus: number;
  keyAllies: SquadTeammate[];
  isUserCaptain?: boolean;
  captainChemistryBonusPct?: number;
  captainTeammateBonusPct?: number;
  effectiveTeammateRelation?: number;
}

export interface PendingCaptaincyEvent {
  id: string;
  clubId: string;
  season: number;
  week: number;
  seasonsAtClub: number;
  teammateRelationAtAppointment: number;
  reputationAtAppointment: number;
  ovrAtAppointment: number;
  managerMessage: string;
  accepted?: boolean;
}

export type InjuryTreatmentId = 'play_through' | 'standard_rest' | 'intensive_rehab';

export interface InjuryChoiceOption {
  id: InjuryTreatmentId;
  label: string;
  subtitle: string;
  effectHint: string;
  cost: number;
  resultingWeeks: number;
  setbackChance: number; // 0..100
  fatigueDelta: number;
  moraleDelta: number;
  managerDelta: number;
  reputationDelta: number;
}

export interface InjuryChoiceOutcome {
  chosenId: InjuryTreatmentId;
  chosenLabel: string;
  finalInjuryWeeks: number;
  aggravated: boolean;
  costPaid: number;
  fatigueDelta: number;
  moraleDelta: number;
  managerDelta: number;
  reputationDelta: number;
  summaryText: string;
}

export interface PendingInjuryEvent {
  id: string;
  season: number;
  week: number;
  source: 'training' | 'match';
  injuryName: string;
  baseWeeks: number;
  description: string;
  options: [InjuryChoiceOption, InjuryChoiceOption, InjuryChoiceOption];
  outcome?: InjuryChoiceOutcome;
}

export interface CareerRival {
  id: string;
  name: string;
  nationalityCode: string;
  position: Position;
  age: number;
  clubId: string;
  leagueId: string;
  ovr: number;
  potential: number;
  seasonApps: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonAvgRating: number;
  careerApps: number;
  careerGoals: number;
  careerAssists: number;
  careerTrophies: number;
  individualAwardsCount: number;
  individualAwardTitles: string[];
  lastSeasonSummary?: string;
}

export interface PreSeasonStats {
  matchesPlayed: number;
  goals: number;
  assists: number;
  ratings: number[];
  trainingsDone: number;
  agentMeetings: number;
  scoutScore: number;
}

export interface CareerSave {
  version: number;
  season: number;
  week: number; // 1..24 per season
  totalWeeksInSeason: number;
  transferWindowOpen: boolean;
  isFreeAgent?: boolean;
  preSeasonWeek?: number; // -3, -2, -1 during pre-season; 0 when pre-season completes awaiting first signing
  preSeasonRoutineDoneThisWeek?: boolean;
  preSeasonStats?: PreSeasonStats;
  player: PlayerProfile;
  contract: Contract;
  standingsByLeague: Record<string, LeagueStandingRow[]>;
  pendingOffers: TransferOffer[];
  lastMatch: MatchResult | null;
  matchHistory?: MatchResult[];
  careerLogs: CareerLogEntry[];
  bankBalance: number;
  teamFormation?: FormationType;
  teamTactic?: TacticalStyle;
  weeklyEvents?: WeeklyOffPitchEvent[];
  recentOffPitchEventKeys?: string[];
  clubSquad?: SquadTeammate[];
  autoTrainingEnabled?: boolean;
  miniObjective?: MiniObjective;
  completedObjectivesCount?: number;
  lastCompletedObjective?: CompletedObjectiveSummary | null;
  pendingInterview?: PostMatchInterview | null;
  pendingInjuryEvent?: PendingInjuryEvent | null;
  weeklyBondUsed?: boolean;
  lastMarketScanSeason?: number;
  lastMarketScanWeek?: number;
  lastManagerInstructionId?: ManagerInstructionId | null;
  recentManagerInstructionIds?: ManagerInstructionId[];
  transferRumors?: TransferRumor[];
  unlockedMilestones?: UnlockedMilestone[];
  unlockedTraits?: UnlockedTrait[];
  seasonHistory?: SeasonSummaryRecord[];
  activeIntlCallup?: NationalTeamCallup | null;
  lastIntlCampResult?: NationalTeamCallup | null;
  lastIntlTournamentSnapshot?: NationalTeamCallup | null;
  europeanCompetitions?: {
    season: number;
    championsCup: EuropeanTournamentState;
    europaCup: EuropeanTournamentState;
  } | null;
  pendingEuropeanMatch?: PendingEuropeanMatch | null;
  europeanQualificationNote?: string | null;
  pendingAwardsCeremony?: SeasonAwardsCeremony | null;
  awardCeremonyHistory?: SeasonAwardsCeremony[];
  personalAgent?: ActivePersonalAgent | null;
  activeSponsors?: ActiveSponsorContract[];
  pendingCaptaincyEvent?: PendingCaptaincyEvent | null;
  clubStatsByClub?: Record<string, ClubCareerStats>;
  clubRecordsByClub?: Record<string, ClubRecordBook>;
  pendingClubRecordAlerts?: ClubRecordBreakEvent[];
  careerRival?: CareerRival | null;
  retireAtSeasonEnd?: boolean;
  pendingRetirement?: PendingRetirement | null;
  retirementSummary?: HallOfFameEntry | null;
  investments?: InvestmentHolding[];
  lastInvestmentUpdate?: InvestmentMonthlySummary | null;
  pendingInvestmentEvent?: InvestmentDecisionEvent | null;
  lastInvestmentUpdateWeekKey?: string;
}

export type InvestmentCategoryId =
  | 'luxury_watches'
  | 'hospitality'
  | 'tech_startup'
  | 'crypto'
  | 'real_estate';

export interface InvestmentHolding {
  id: string;
  categoryId: InvestmentCategoryId;
  name: string;
  investedAmount: number;
  currentValue: number;
  totalFeesPaid: number;
  openedSeason: number;
  openedWeek: number;
  monthsHeld: number;
  lastChangePct: number;
}

export interface InvestmentCategoryChange {
  holdingId: string;
  name: string;
  categoryId: InvestmentCategoryId;
  valueBefore: number;
  valueAfter: number;
  feePaid: number;
  changePct: number;
}

export interface InvestmentMonthlySummary {
  season: number;
  week: number;
  totalInvested: number;
  totalValueBefore: number;
  totalValueAfter: number;
  holdingFeesPaid: number;
  netChangePct: number;
  changes: InvestmentCategoryChange[];
}

export interface InvestmentEventOption {
  label: string;
  hint: string;
  cashCost?: number;
}

export interface InvestmentEventOutcome {
  chosenChoice: 'A' | 'B';
  summaryText: string;
  cashDelta: number;
  holdingValueDelta: number;
  liquidated: boolean;
}

export interface InvestmentDecisionEvent {
  id: string;
  holdingId: string;
  categoryId: InvestmentCategoryId;
  holdingName: string;
  kind: 'buyout' | 'hype' | 'setback';
  title: string;
  description: string;
  buyoutMultiplier?: number;
  doubleDownCost?: number;
  cutLossReturnRate?: number;
  optionA: InvestmentEventOption;
  optionB: InvestmentEventOption;
  outcome?: InvestmentEventOutcome;
}

export type ClubRecordId =
  | 'season_goals'
  | 'season_assists'
  | 'all_time_goals'
  | 'all_time_apps';

export interface ClubRecordHolder {
  id: ClubRecordId;
  titleTh: string;
  subtitleTh: string;
  unitTh: string;
  value: number;
  holderName: string;
  holderIsUser: boolean;
  holderNationalityCode?: string;
  recordedSeasonLabel: string;
  brokenSeason?: number;
  previousHolderName?: string;
  previousValue?: number;
}

export interface ClubRecordBook {
  clubId: string;
  records: Record<ClubRecordId, ClubRecordHolder>;
}

export interface ClubCareerStats {
  clubId: string;
  apps: number;
  goals: number;
  assists: number;
  motm: number;
  bigMatchGoalsAndWins: number;
  titlesWon: number;
  currentSeasonNumber: number;
  currentSeasonApps: number;
  currentSeasonGoals: number;
  currentSeasonAssists: number;
  bestSeasonGoals: number;
  bestSeasonGoalsYear?: number;
  bestSeasonAssists: number;
  bestSeasonAssistsYear?: number;
}

export interface ClubRecordBreakEvent {
  id: string;
  clubId: string;
  recordId: ClubRecordId;
  titleTh: string;
  unitTh: string;
  newValue: number;
  previousValue: number;
  previousHolderName: string;
  holderName: string;
  season: number;
  week: number;
}

export type ClubStatusTierId =
  | 'newcomer'
  | 'regular'
  | 'favoured_personnel'
  | 'club_icon'
  | 'club_legend';

export interface ClubStatusEvaluation {
  clubId: string;
  tierIndex: 1 | 2 | 3 | 4 | 5;
  tierId: ClubStatusTierId;
  titleTh: string;
  titleEn: string;
  descriptionTh: string;
  score: number;
  nextTierMinScore: number | null;
  nextTierTitleTh: string | null;
  progressPct: number;
  apps: number;
  goals: number;
  assists: number;
  seasonsAtClub: number;
  titlesWon: number;
  recordsHeldCount: number;
  isCaptain: boolean;
  lockedByRequirements?: boolean;
  nextTierMinSeasons?: number | null;
  nextTierMinApps?: number | null;
  nextTierLockHintTh?: string | null;
}

export type CareerPhase = 'prospect' | 'prime' | 'veteran';

export type LegacyTier =
  | 'Rising Cult Hero'
  | 'Club Legend'
  | 'World Icon'
  | 'Legend of Football';

export interface PendingRetirement {
  forcedByMaxAge: boolean;
  finalSeason: number;
  retiredAge: number;
}

export interface HallOfFameEntry {
  id: string;
  retiredAtIso: string;
  playerName: string;
  nationalityCode: string;
  primaryPos: Position;
  secondaryPos: Position | null;
  avatar: AvatarConfig;
  retiredAge: number;
  seasonsPlayed: number;
  finalClubId: string;
  peakOvr: number;
  finalOvr: number;
  careerApps: number;
  careerGoals: number;
  careerAssists: number;
  careerTrophies: number;
  careerMotm: number;
  ballonDorWins: number;
  individualAwardsCount: number;
  intlCaps: number;
  intlGoals: number;
  intlTrophies: number;
  championsCupTitles: number;
  europaCupTitles: number;
  clubsPlayedIds: string[];
  careerBestRating: number;
  reputation: number;
  legacyTier: LegacyTier;
  legacyTitleTh: string;
  legacyQuote: string;
  forcedByMaxAge: boolean;
}

// ============================================================
// PERSONAL BRAND & SPONSOR ENDORSEMENTS
// ============================================================

export type SponsorCategory = 'sportswear' | 'lifestyle' | 'automotive_tech';

export type SponsorTier = 'local' | 'pro' | 'global_elite';

export interface SponsorBrandDef {
  id: string;
  name: string;
  shortName: string;
  category: SponsorCategory;
  categoryLabelTh: string;
  tier: SponsorTier;
  tierLabelTh: string;
  taglineTh: string;
  minReputation: number;
  minOvr?: number;
  minAvgRating?: number;
  weeklyRetainer: number;
  weeklyRepGain: number;
  goalBonus: number;
  assistBonus?: number;
  cleanSheetBonus?: number;
  motmBonus: number;
  titleBonus: number;
  /** Minimum match rating before counting toward a poor-form streak */
  minMatchRatingWarning: number;
  /** Maximum formal warnings allowed before sponsor terminates contract */
  maxWarnings: number;
  accentPrimary: string;
  accentSecondary: string;
}

export interface ActiveSponsorContract {
  brandId: string;
  category: SponsorCategory;
  signedSeason: number;
  signedWeek: number;
  warningsCount: number;
  poorFormStreak: number;
  redCardStrikes: number;
  disciplineVerified?: boolean;
  lastWarningText?: string;
  totalEarned: number;
}

export interface SponsorMatchWarningItem {
  brandId: string;
  brandName: string;
  reason: string;
  warningsCount: number;
  maxWarnings: number;
}

export interface SponsorTerminatedItem {
  brandId: string;
  brandName: string;
  reason: string;
}

export interface SponsorMatchReport {
  weeklyRetainerPaid: number;
  weeklyRepGain: number;
  goalBonusPaid: number;
  assistBonusPaid?: number;
  cleanSheetBonusPaid?: number;
  motmBonusPaid: number;
  titleBonusPaid: number;
  totalCashEarned: number;
  warningsIssued: SponsorMatchWarningItem[];
  terminatedBrands: SponsorTerminatedItem[];
}

