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
export type KitPattern = 'solid' | 'stripes' | 'hoops' | 'sash' | 'halves';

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

export type SquadRole = 'Key Player' | 'Rotation' | 'Prospect';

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
  /** Current season totals */
  seasonApps: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonRatings: number[];
  trainedThisWeek: boolean;
  /** 0 to 100 */
  teammateRelation?: number;
  /** 0 to 100 */
  reputation?: number;
  /** Buffs purchased from Lifestyle & Recovery Shop */
  trainingBoostActive?: boolean;
  injuryShieldActive?: boolean;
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
  /** 0 to 100 */
  managerRelation: number;
  /** 0 to 100 */
  boardRelation: number;
  lastRequestVerdict?: string;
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

export interface TransferOffer {
  id: string;
  clubId: string;
  leagueId: string;
  wageWeekly: number;
  appearanceBonus: number;
  goalBonus: number;
  contractYears: number;
  role: SquadRole;
  signingBonus: number;
  releaseClause: number;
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
}

export type TrainingFocus = keyof PlayerStats | 'recovery';
export type TrainingIntensity = 'light' | 'normal' | 'intense';

export interface TrainingOutcome {
  focus: TrainingFocus;
  intensity: TrainingIntensity;
  statDelta: Partial<PlayerStats>;
  fatigueDelta: number;
  moraleDelta: number;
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
  kind: 'train' | 'day' | 'match' | 'objective' | 'interview' | 'shop' | 'injury' | 'bond';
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

export type ShopItemCategory = 'recovery' | 'training' | 'lifestyle';

export interface LifestyleShopItem {
  id: string;
  category: ShopItemCategory;
  name: string;
  subtitle: string;
  price: number;
  effectSummary: string;
  fatigueDelta?: number;
  moraleDelta?: number;
  reputationDelta?: number;
  teammateDelta?: number;
  injuryWeeksDelta?: number;
  grantTrainingBoost?: boolean;
  grantInjuryShield?: boolean;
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
  message: string;
}

export interface MatchEvent {
  minute: number;
  type: 'KICKOFF' | 'GOAL' | 'ASSIST' | 'KEY_PASS' | 'TACKLE' | 'SAVE' | 'YELLOW' | 'CHANCE' | 'FULLTIME';
  text: string;
  isPlayerHighlight: boolean;
}

export interface MatchSpotlight {
  kind: 'derby' | 'title_decider' | 'top_clash' | 'relegation_clash' | 'season_finale';
  title: string;
  subtitle: string;
  expectationText: string;
  moraleBonus: number;
  reputationBonus: number;
  moneyBonus: number;
  accentTone: 'gold' | 'rose' | 'amber';
}

export interface MatchResult {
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
}

export interface InteractiveMatchSummary {
  plan: LiveMatchPlan;
  teamScore: number;
  opponentScore: number;
  playerGoals: number;
  playerAssists: number;
  rating: number;
  events: MatchEvent[];
}

export interface CareerLogEntry {
  id: string;
  season: number;
  week: number;
  type: 'MATCH' | 'TRANSFER' | 'TROPHY' | 'INJURY' | 'TRAINING' | 'OBJECTIVE';
  text: string;
}

export type OffPitchEventCategory =
  | 'TEAMMATE'
  | 'COACH'
  | 'MEDIA'
  | 'LIFESTYLE'
  | 'FITNESS'
  | 'FANS';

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
  gainedStat?: { stat: keyof PlayerStats; amount: number } | null;
}

export interface WeeklyOffPitchEvent {
  id: string;
  dayLabel: string;
  category: OffPitchEventCategory;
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

export interface CareerSave {
  version: number;
  season: number;
  week: number; // 1..24 per season
  totalWeeksInSeason: number;
  transferWindowOpen: boolean;
  player: PlayerProfile;
  contract: Contract;
  standingsByLeague: Record<string, LeagueStandingRow[]>;
  pendingOffers: TransferOffer[];
  lastMatch: MatchResult | null;
  careerLogs: CareerLogEntry[];
  bankBalance: number;
  teamFormation?: FormationType;
  teamTactic?: TacticalStyle;
  weeklyEvents?: WeeklyOffPitchEvent[];
  clubSquad?: SquadTeammate[];
  autoTrainingEnabled?: boolean;
  miniObjective?: MiniObjective;
  completedObjectivesCount?: number;
  lastCompletedObjective?: CompletedObjectiveSummary | null;
  pendingInterview?: PostMatchInterview | null;
  pendingInjuryEvent?: PendingInjuryEvent | null;
  weeklyBondUsed?: boolean;
}
