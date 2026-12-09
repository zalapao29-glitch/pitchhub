import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Crown,
  Download,
  Dumbbell,
  Flag,
  Flame,
  Globe,
  Handshake,
  HeartPulse,
  Home,
  Lock,
  Newspaper,
  Play,
  RotateCcw,
  Shield,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Upload,
  User,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CONTINENTS,
  LEAGUES,
  getClubById,
  getClubsInLeague,
  getCountryByCode,
  getLeagueById,
  getLeagueStandingsZones,
  getLeagueTotalMatches,
  getRankZone,
  resolveClubId,
} from '../data/worldData';
import {
  ActionFeedbackChip,
  ActionFeedbackItem,
  BigMatchPressStyle,
  CareerSave,
  Club,
  Continent,
  FormationType,
  InjuryTreatmentId,
  InteractiveMatchSummary,
  InvestmentCategoryId,
  LiveMatchPlan,
  MatchEvent,
  NegotiationProposal,
  OffPitchOutcome,
  PersonalAgentTier,
  PlayerProfile,
  PlayerStats,
  PlayerTraitDef,
  PlayerTraitId,
  SeasonAwardsCeremony,
  ShopItemCategory,
  ShopPurchaseResult,
  SquadRole,
  TacticalStyle,
  TrainingFocus,
  TrainingIntensity,
  TrainingOutcome,
  TransferOffer,
  TransferReason,
} from '../types/game';
import { sfx } from '../utils/audio';
import { AudioControlButton } from './AudioControlButton';
import {
  AI_TACTICS_DISPLAY_LABELS,
  CAREER_MILESTONES,
  MAX_TEAMMATE_RELATION_GAIN_PER_SEASON,
  PERSONAL_AGENTS,
  PLAYER_TRAITS,
  PreSeasonRoutineId,
  TACTICS_META,
  acceptNationalTeamCallup,
  acceptTransferOffer,
  advancePreSeasonWeek,
  applyLateCareerAdaptation,
  applyTrainingToSave,
  announceRetirement,
  calculatePlayerMarketValue,
  calculateSmartAutoTraining,
  calculateStartingChance,
  cancelRetirementAnnouncement,
  checkTransferMarketNow,
  claimSeasonAwardsCeremony,
  commitEuropeanMatch,
  commitInteractiveMatch,
  commitNationalTeamMatch,
  commitPreSeasonTrialMatch,
  computeNetWeeklyWage,
  convertRumorToOffer,
  createCurrentClubRenewalOffer,
  declineNationalTeamCallup,
  detectMatchSpotlight,
  dismissClubRecordAlerts,
  dismissPersonalAgent,
  dismissTransferRumor,
  ensureSquadBonds,
  estimateNegotiationAcceptanceChance,
  evaluateClubStatusTier,
  evaluateClubTransferEligibility,
  evaluateWorkPermit,
  finalizeCareerRetirement,
  findDirectPositionRival,
  formatMarketValueEur,
  generateClubSquad,
  getAgeCurveProfile,
  getAiManagerPreMatchTactics,
  getAvailableLateCareerAdaptations,
  getCaptaincyCriteriaStatus,
  getClubReputationLabel,
  getEffectiveMatchPosition,
  getEffectivePlayerStats,
  getLongevitySummary,
  getNationalTeamColors,
  getNationalTeamEligibilitySummary,
  getOpponentClubTactics,
  getPersonalAgentDef,
  getPersonalStaffSummary,
  getPlayerMaxPlayingAge,
  getPreMatchManagerInstruction,
  getRecentMatchForm,
  getReputationCap,
  getScheduledMatchForClub,
  getMaxSponsorSlots,
  getSponsorPortfolioSummary,
  getSquadRoleLabelTh,
  getTeamChemistrySummary,
  getTrainingProjection,
  getTransferWindowStatus,
  getVeteranComposureProfile,
  getVeteranFatiguePenalty,
  getWeeklyAssetReputationBonus,
  hasActiveFitnessCoach,
  hirePersonalAgent,
  interactWithTeammate,
  migrateSave,
  negotiateOffer,
  normalizeLeagueStandings,
  performPreSeasonRoutine,
  prepareEuropeanLiveMatch,
  prepareLiveMatch,
  prepareNationalTeamLiveMatch,
  preparePreSeasonTrialMatch,
  previewLateCareerAdaptationOvr,
  processTransferRequest,
  purchaseLifestyleItem,
  requestScoutWatchOrDirectOffer,
  resolveBigMatchPressAnswer,
  resolveCaptaincyAppointment,
  resolveInjuredEuropeanMatch,
  resolveInjuryEvent,
  resolvePlayerSlotInFormation,
  resolvePostMatchInterview,
  signSponsorContract,
  simulatePreSeasonTrialMatch,
  solveStartingXI,
  terminateSponsorContract,
} from '../utils/engine';
import { ActionFeedbackOverlay } from './ActionFeedbackOverlay';
import { AwardsCeremonyModal } from './AwardsCeremonyModal';
import { CaptaincyAppointmentModal } from './CaptaincyAppointmentModal';
import {
  LastMatchCompactBar,
  MatchReportModal,
  MiniObjectiveStrip,
  SquadRoleProgressionStrip,
  StadiumHeroBackdrop,
  TacticsModal,
  TrainingCampModal,
} from './CareerMatchdayWidgets';
import { CareerMilestonesBook } from './CareerMilestonesBook';
import { ClubBadge } from './ClubBadge';
import { ClubRecordsAndLegendPanel, NewClubRecordBanner } from './ClubRecordsAndLegendPanel';
import { EuropeanCupView } from './EuropeanCupView';
import { InjuryChoiceModal } from './InjuryChoiceModal';
import { InternationalTournamentView } from './InternationalTournamentView';
import { InvestmentEventModal } from './InvestmentEventModal';
import { InvestmentsModal } from './InvestmentsModal';
import { LifestyleShopModal } from './LifestyleShopModal';
import { LiveMatchModal } from './LiveMatchModal';
import { NationalTeamModal } from './NationalTeamModal';
import { OffPitchEventModal } from './OffPitchEventModal';
import {
  CaptainArmbandBadge,
  HeroLobbyPlayerCard,
  OffPitchSceneArt,
  PlayerCard,
  TrainingPitchArt,
} from './PlayerCard';
import { PostMatchInterviewModal } from './PostMatchInterviewModal';
import { RetirementLegacyModal } from './RetirementLegacyModal';
import { EuropeanNightBanner, PreMatchAtmosphereBanner } from './SceneArtBanners';
import { SeasonRecapModal } from './SeasonRecapModal';
import { SponsorsPanel } from './SponsorsPanel';
import { SquadFormationPitch } from './TacticalMiniPitch';
import { PlayerTraitsPanel, TraitUnlockModal } from './TraitsPanel';
import {
  buyInvestment,
  getInvestmentCategoryDef,
  resolveInvestmentEvent,
  sellInvestment,
} from '../utils/investments';

interface CareerHubProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onStartNewCareer: () => void;
  onBackToTitle: () => void;
  onFinishRetirement?: (target: 'new' | 'title') => void;
}

type HubTab = 'matchday' | 'squad' | 'profile' | 'contract' | 'world';

const TRANSFER_REASONS: TransferReason[] = [
  'ต้องการลงเล่นมากขึ้น',
  'อยากลุ้นแชมป์ระดับสูง',
  'ค่าเหนื่อยไม่พอใจ',
  'อยากย้ายไปท้าทายลีกใหม่',
];

const TRAINING_OPTIONS: { id: TrainingFocus; label: string; desc: string }[] = [
  { id: 'pace', label: 'สปีด (Pace)', desc: 'เน้นสปรินต์ระยะสั้นและการเร่งความเร็ว' },
  { id: 'shooting', label: 'ยิงประตู (Shooting)', desc: 'ฝึกยิงประตูในกรอบเขตโทษและลูกตั้งเตะ' },
  { id: 'passing', label: 'จ่ายบอล (Passing)', desc: 'ฝึกคิลเลอร์พาสและเปิดบอลแม่นยำ' },
  { id: 'dribbling', label: 'เลี้ยงบอล (Dribbling)', desc: 'ควบคุมบอลในพื้นที่แคบและดวล 1v1' },
  { id: 'defending', label: 'เกมรับ (Defending)', desc: 'ฝึกยืนตำแหน่ง อ่านทางบอล และสกัดแม่นยำ' },
  { id: 'physical', label: 'กายภาพ (Physical)', desc: 'สร้างกล้ามเนื้อ ความอึด และการเบียดปะทะ' },
  { id: 'recovery', label: 'ฟื้นฟูร่างกาย (Recovery)', desc: 'ลดความล้า ฟื้นขวัญกำลังใจ ไร้ความเสี่ยงบาดเจ็บ' },
];

const EVENT_META: Record<MatchEvent['type'], { label: string; toneClass: string }> = {
  KICKOFF: { label: 'เริ่มเกม', toneClass: 'text-slate-400' },
  GOAL: { label: 'ประตู', toneClass: 'text-emerald-400' },
  ASSIST: { label: 'แอสซิสต์', toneClass: 'text-sky-400' },
  KEY_PASS: { label: 'สร้างโอกาส', toneClass: 'text-emerald-300' },
  TACKLE: { label: 'สกัดบอล', toneClass: 'text-emerald-300' },
  SAVE: { label: 'ซูเปอร์เซฟ', toneClass: 'text-emerald-300' },
  YELLOW: { label: 'ใบเหลือง', toneClass: 'text-amber-400' },
  CHANCE: { label: 'เสียประตู', toneClass: 'text-rose-400' },
  SUB: { label: 'เปลี่ยนตัว', toneClass: 'text-amber-300' },
  FULLTIME: { label: 'จบเกม', toneClass: 'text-slate-200' },
};

function getKeyMatchEvents(events: MatchEvent[], rating: number): MatchEvent[] {
  const highlights = events.filter(
    (ev) =>
      ev.isPlayerHighlight ||
      ev.eventKind === 'red_card' ||
      ev.cardType === 'red' ||
      ev.eventKind === 'goal' ||
      ev.type === 'GOAL' ||
      ev.type === 'FULLTIME' ||
      (rating === 0 && ev.type === 'KICKOFF')
  );
  return highlights.length > 0 ? highlights : events;
}

export const CareerHub: React.FC<CareerHubProps> = ({
  save,
  onUpdateSave,
  onStartNewCareer,
  onBackToTitle,
  onFinishRetirement,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('matchday');
  const [profileSubTab, setProfileSubTab] = useState<'overview' | 'honors'>('overview');
  const [contractSubTab, setContractSubTab] = useState<'club_market' | 'sponsors'>('club_market');
  const [worldSubTab, setWorldSubTab] = useState<'leagues' | 'europe' | 'intl'>('leagues');

  // Training local UI state
  const [trainingFocus, setTrainingFocus] = useState<TrainingFocus>('shooting');
  const [trainingIntensity, setTrainingIntensity] = useState<TrainingIntensity>('normal');
  const [trainingOutcome, setTrainingOutcome] = useState<TrainingOutcome | null>(null);

  // Match playback & drawer/modal state
  const [isSimulating, setIsSimulating] = useState(false);
  const [visibleEventCount, setVisibleEventCount] = useState(0);
  const [showMatchReport, setShowMatchReport] = useState(false);
  const [showTacticsModal, setShowTacticsModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [activeLiveMatch, setActiveLiveMatch] = useState<LiveMatchPlan | null>(null);
  const [showOffPitchModal, setShowOffPitchModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [showInvestmentsModal, setShowInvestmentsModal] = useState(false);
  const [showInvestmentEventModal, setShowInvestmentEventModal] = useState(false);
  const [shopInitialCategory, setShopInitialCategory] = useState<'all' | ShopItemCategory>('equipment');
  const [adaptModePromote, setAdaptModePromote] = useState<boolean>(true);
  const [adaptFeedback, setAdaptFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [showInjuryModal, setShowInjuryModal] = useState(false);
  const [showIntlModal, setShowIntlModal] = useState(false);
  const [showAwardsModal, setShowAwardsModal] = useState(false);
  const [showCaptaincyModal, setShowCaptaincyModal] = useState(false);
  const [reviewAwardsCeremony, setReviewAwardsCeremony] = useState<SeasonAwardsCeremony | null>(null);
  const [seasonRecapCeremony, setSeasonRecapCeremony] = useState<SeasonAwardsCeremony | null>(null);
  const [newlyUnlockedTraitsPopup, setNewlyUnlockedTraitsPopup] = useState<PlayerTraitDef[]>([]);
  const [feedbackQueue, setFeedbackQueue] = useState<ActionFeedbackItem[]>([]);
  const [trainFlashKey, setTrainFlashKey] = useState(0);
  const simTimerRef = useRef<number | null>(null);
  const feedbackTimersRef = useRef<number[]>([]);
  const shownCeremonyIdRef = useRef<string | null>(null);
  const shownCaptaincyIdRef = useRef<string | null>(null);
  const pendingIntlCampSummaryOpenRef = useRef(false);
  const matchCompleteLockRef = useRef(false);

  useEffect(() => {
    if (activeLiveMatch) {
      matchCompleteLockRef.current = false;
    }
  }, [activeLiveMatch]);

  // Transfer request modal state
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedReason, setSelectedReason] = useState<TransferReason>('ต้องการลงเล่นมากขึ้น');
  const [requestMode, setRequestMode] = useState<'request' | 'list'>('request');

  // Contract negotiation modal state
  const [negotiatingOfferId, setNegotiatingOfferId] = useState<string | null>(null);
  const [proposal, setProposal] = useState<NegotiationProposal>({
    wageWeekly: 5000,
    appearanceBonus: 500,
    goalBonus: 800,
    contractYears: 3,
    role: 'Rotation',
    releaseClause: 1500000,
  });
  const [agentNotice, setAgentNotice] = useState<{ text: string; tone: 'emerald' | 'rose' } | null>(
    null
  );
  const [marketNotice, setMarketNotice] = useState<{ text: string; tone: 'emerald' | 'amber' | 'rose' } | null>(
    null
  );

  // Global League Explorer state
  const initialExplorerLeague =
    save.contract.leagueId === 'free_agent'
      ? LEAGUES.find((l) => l.countryCode === save.player.nationalityCode && l.tier === 2) ||
        LEAGUES.find((l) => l.countryCode === save.player.nationalityCode) ||
        LEAGUES[0]
      : getLeagueById(save.contract.leagueId);
  const [worldContinent, setWorldContinent] = useState<Continent>(
    initialExplorerLeague.continent
  );
  const [worldTierFilter, setWorldTierFilter] = useState<'all' | 1 | 2>('all');
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(initialExplorerLeague.id);
  const [worldNotice, setWorldNotice] = useState<string | null>(null);

  // Save/Import controls
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const { player, contract } = save;
  const isFreeAgent = Boolean(save.isFreeAgent || contract.clubId === 'free_agent');
  const preSeasonWeek = save.preSeasonWeek ?? -3;
  const managerRelation = contract.managerRelation ?? 25;
  const managerTrust = contract.managerTrust ?? managerRelation;
  const boardRelation = contract.boardRelation ?? 30;
  const currentClub = getClubById(contract.clubId);
  const currentLeague = getLeagueById(contract.leagueId);
  const nationality = getCountryByCode(player.nationalityCode);
  const currentStartingChance = calculateStartingChance(
    player.ovr,
    currentClub.prestige,
    contract.role,
    managerTrust,
    player.lateCareerAdaptation?.startingChanceBonus ?? 0,
    player.matchSharpness
  );

  const { opponent: nextOpponent, isHome: isNextHome } = useMemo(
    () => getScheduledMatchForClub(currentLeague.id, currentClub.id, save.season, save.week),
    [currentLeague.id, currentClub.id, save.season, save.week]
  );

  const teamFormation: FormationType = save.teamFormation ?? '4-3-3';
  const teamTactic: TacticalStyle = save.teamTactic ?? 'possession';
  const effectiveMatchPos = useMemo(() => getEffectiveMatchPosition(save), [save]);
  const activeEuroOppClub = save.pendingEuropeanMatch
    ? getClubById(save.pendingEuropeanMatch.opponentClubId)
    : null;
  const preMatchInstruction = useMemo(
    () => getPreMatchManagerInstruction(save, activeEuroOppClub ?? nextOpponent),
    [save, activeEuroOppClub, nextOpponent]
  );
  const preMatchAiTactics = useMemo(
    () => getAiManagerPreMatchTactics(save, activeEuroOppClub ?? nextOpponent),
    [save, activeEuroOppClub, nextOpponent]
  );
  const nextOppTactics = useMemo(() => getOpponentClubTactics(nextOpponent), [nextOpponent]);
  const playerRoleFit = useMemo(
    () =>
      resolvePlayerSlotInFormation(
        teamFormation,
        effectiveMatchPos.primary,
        effectiveMatchPos.secondary
      ),
    [teamFormation, effectiveMatchPos.primary, effectiveMatchPos.secondary]
  );

  const clubSquad = useMemo(
    () =>
      isFreeAgent
        ? []
        : ensureSquadBonds(
            player,
            save.clubSquad && save.clubSquad.length >= 15
              ? save.clubSquad
              : generateClubSquad(currentClub.id, player, currentStartingChance)
          ),
    [isFreeAgent, save.clubSquad, currentClub.id, player, currentStartingChance]
  );

  const clubStatus = useMemo(() => evaluateClubStatusTier(save), [save]);
  const shownRecordAlertKeyRef = useRef<string>('');

  const startingXI = useMemo(
    () =>
      solveStartingXI(
        player,
        clubSquad,
        teamFormation,
        contract.role,
        managerTrust,
        currentClub.prestige
      ),
    [player, clubSquad, teamFormation, contract.role, managerTrust, currentClub.prestige]
  );

  const directRival = useMemo(
    () => startingXI.rival ?? findDirectPositionRival(player, clubSquad),
    [startingXI.rival, player, clubSquad]
  );

  const teamChemistry = useMemo(
    () => getTeamChemistrySummary(player, clubSquad),
    [player, clubSquad]
  );

  const nextMatchSpotlight = useMemo(
    () => detectMatchSpotlight(save, currentClub, nextOpponent),
    [save, currentClub, nextOpponent]
  );

  const hasPendingInjury = Boolean(save.pendingInjuryEvent && !save.pendingInjuryEvent.outcome);

  const weeklyEvents = save.weeklyEvents ?? [];
  const weeklyResolvedCount = useMemo(
    () => weeklyEvents.filter((e) => Boolean(e.outcome)).length,
    [weeklyEvents]
  );
  const nextOffPitchEvent = useMemo(
    () => weeklyEvents.find((e) => !e.outcome) || null,
    [weeklyEvents]
  );

  const avgRating = useMemo(() => {
    if (player.seasonRatings.length === 0) return '-';
    const sum = player.seasonRatings.reduce((a, b) => a + b, 0);
    return (sum / player.seasonRatings.length).toFixed(2);
  }, [player.seasonRatings]);

  const currentMarketValue = useMemo(() => calculatePlayerMarketValue(save), [save]);

  useEffect(() => {
    const ceremony = save.pendingAwardsCeremony;
    if (
      ceremony &&
      !ceremony.claimed &&
      shownCeremonyIdRef.current !== ceremony.id &&
      !activeLiveMatch &&
      !isSimulating &&
      !showInterviewModal &&
      !showInjuryModal &&
      !showIntlModal
    ) {
      shownCeremonyIdRef.current = ceremony.id;
      if (ceremony.userWonAwardIds.length > 0 || ceremony.userMadeBallonDorTop10) {
        sfx.playFanfare();
      }
      setShowAwardsModal(true);
    } else if (
      save.pendingRetirement &&
      (!ceremony || ceremony.claimed) &&
      !seasonRecapCeremony &&
      !save.retirementSummary &&
      !activeLiveMatch &&
      !isSimulating &&
      !showInterviewModal &&
      !showInjuryModal &&
      !showIntlModal
    ) {
      onUpdateSave(finalizeCareerRetirement(save));
    }
  }, [
    save,
    onUpdateSave,
    seasonRecapCeremony,
    activeLiveMatch,
    isSimulating,
    showInterviewModal,
    showInjuryModal,
    showIntlModal,
  ]);

  useEffect(() => {
    const capEvent = save.pendingCaptaincyEvent;
    if (
      capEvent &&
      !save.player.isClubCaptain &&
      shownCaptaincyIdRef.current !== capEvent.id &&
      !activeLiveMatch &&
      !isSimulating &&
      !showMatchReport &&
      !showInterviewModal &&
      !showInjuryModal &&
      !showIntlModal &&
      !showAwardsModal &&
      !showOffPitchModal &&
      !showTrainingModal
    ) {
      shownCaptaincyIdRef.current = capEvent.id;
      sfx.playFanfare();
      setShowCaptaincyModal(true);
    }
  }, [
    save.pendingCaptaincyEvent,
    save.player.isClubCaptain,
    activeLiveMatch,
    isSimulating,
    showMatchReport,
    showInterviewModal,
    showInjuryModal,
    showIntlModal,
    showAwardsModal,
    showOffPitchModal,
    showTrainingModal,
  ]);

  useEffect(() => {
    if (!activeLiveMatch) {
      sfx.setBgmMode(isSimulating ? 'matchday' : 'ambient');
    }
  }, [activeLiveMatch, isSimulating]);

  useEffect(() => {
    const alerts = save.pendingClubRecordAlerts ?? [];
    const key = alerts.map((a) => a.id).join('|');
    if (alerts.length > 0 && shownRecordAlertKeyRef.current !== key) {
      shownRecordAlertKeyRef.current = key;
      sfx.playFanfare();
      const lead = alerts[0];
      pushFeedback({
        kind: 'record',
        title: `ทำลายสถิติสโมสร! · ${lead.titleTh}`,
        chips: [
          { label: `${lead.newValue.toLocaleString()} ${lead.unitTh}`, tone: 'gold' },
          { label: `แซงหน้า ${lead.previousHolderName}`, tone: 'emerald' },
        ],
      });
    } else if (alerts.length === 0) {
      shownRecordAlertKeyRef.current = '';
    }
  }, [save.pendingClubRecordAlerts]);

  useEffect(() => {
    return () => {
      if (simTimerRef.current) window.clearInterval(simTimerRef.current);
      feedbackTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const handleDismissClubRecordBanner = () => {
    sfx.playTap();
    onUpdateSave(dismissClubRecordAlerts(save));
  };

  const pushFeedback = (item: Omit<ActionFeedbackItem, 'id'>) => {
    const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setFeedbackQueue((prev) => [...prev.slice(-2), { ...item, id }]);
    const timer = window.setTimeout(() => {
      setFeedbackQueue((prev) => prev.filter((f) => f.id !== id));
    }, 3300);
    feedbackTimersRef.current.push(timer);
  };

  const maybeCelebrateObjective = (prevSave: CareerSave, nextSave: CareerSave) => {
    const completed = nextSave.lastCompletedObjective;
    if (!completed || completed.id === prevSave.lastCompletedObjective?.id) return;
    sfx.playObjectiveComplete();
    const chips: ActionFeedbackChip[] = [];
    if (completed.reward.money) {
      chips.push({ label: `+€${completed.reward.money.toLocaleString()}`, tone: 'gold' });
    }
    if (completed.reward.morale) {
      chips.push({ label: `+${completed.reward.morale} ขวัญกำลังใจ`, tone: 'sky' });
    }
    if (completed.reward.reputation) {
      chips.push({ label: `+${completed.reward.reputation} ชื่อเสียง`, tone: 'emerald' });
    }
    if (completed.reward.managerTrust) {
      chips.push({ label: `+${completed.reward.managerTrust} ไว้ใจโค้ช`, tone: 'emerald' });
    }
    if (completed.reward.managerRelation) {
      chips.push({ label: `+${completed.reward.managerRelation} ผจก.ทีม`, tone: 'emerald' });
    }
    pushFeedback({
      kind: 'objective',
      title: `ภารกิจสำเร็จ! ${completed.title}`,
      chips,
    });
  };

  const maybeCelebrateMilestonesAndMarket = (
    prevSave: CareerSave,
    nextSave: CareerSave,
    options?: { showTraitPopup?: boolean }
  ) => {
    const prevTraitIds = new Set<PlayerTraitId>(
      prevSave.player.unlockedTraitIds ?? (prevSave.unlockedTraits || []).map((t) => t.id)
    );
    const nextTraitIds = Array.from(
      new Set<PlayerTraitId>([
        ...(nextSave.player.unlockedTraitIds ?? []),
        ...(nextSave.unlockedTraits || []).map((t) => t.id),
      ])
    );
    const newTraitDefs = PLAYER_TRAITS.filter(
      (def) => nextTraitIds.includes(def.id) && !prevTraitIds.has(def.id)
    );
    if (newTraitDefs.length > 0) {
      sfx.playFanfare();
      const lead = newTraitDefs[0];
      pushFeedback({
        kind: 'trait',
        title: `ปลดล็อกสกิลติดตัวใหม่! · ${lead.nameTh}`,
        chips: [
          { label: lead.effectText, tone: 'gold' },
          ...(newTraitDefs.length > 1
            ? [{ label: `+อีก ${newTraitDefs.length - 1} สกิล`, tone: 'emerald' as const }]
            : []),
        ],
      });
      if (options?.showTraitPopup) {
        setNewlyUnlockedTraitsPopup(newTraitDefs);
      }
    }

    const prevMsIds = new Set((prevSave.unlockedMilestones || []).map((m) => m.id));
    const newlyUnlocked = (nextSave.unlockedMilestones || []).filter((m) => !prevMsIds.has(m.id));
    if (newlyUnlocked.length > 0) {
      sfx.playObjectiveComplete();
      const firstDef = CAREER_MILESTONES.find((d) => d.id === newlyUnlocked[0].id);
      if (firstDef) {
        pushFeedback({
          kind: 'milestone',
          title: `ปลดล็อกเกียรติประวัติ: ${firstDef.title}`,
          chips: [
            { label: firstDef.description, tone: 'gold' },
            ...(newlyUnlocked.length > 1
              ? [{ label: `+อีก ${newlyUnlocked.length - 1} ป้าย`, tone: 'emerald' as const }]
              : []),
          ],
        });
      }
    }

    const prevOfferIds = new Set((prevSave.pendingOffers || []).map((o) => o.id));
    const newOffer = (nextSave.pendingOffers || []).find(
      (o) => !prevOfferIds.has(o.id) && resolveClubId(o.clubId) !== resolveClubId(nextSave.contract.clubId)
    );
    if (newOffer) {
      const offerClub = getClubById(newOffer.clubId);
      pushFeedback({
        kind: 'transfer',
        title: `ข้อเสนอย้ายทีมใหม่จาก ${offerClub.name}!`,
        chips: [
          { label: `€${newOffer.wageWeekly.toLocaleString()}/สัปดาห์`, tone: 'gold' },
          { label: newOffer.role, tone: 'sky' },
        ],
      });
      return;
    }

    const prevRumorIds = new Set((prevSave.transferRumors || []).map((r) => r.id));
    const newRumor = (nextSave.transferRumors || []).find(
      (r) => !prevRumorIds.has(r.id) && resolveClubId(r.clubId) !== resolveClubId(nextSave.contract.clubId)
    );
    if (newRumor) {
      const rumorClub = getClubById(newRumor.clubId);
      pushFeedback({
        kind: 'transfer',
        title: `ข่าวลือย้ายทีม: ${rumorClub.name} สนใจคุณ`,
        chips: [
          {
            label:
              newRumor.trigger === 'ovr_up'
                ? 'OVR เพิ่มขึ้น'
                : newRumor.trigger === 'form'
                ? 'ฟอร์มยอดเยี่ยม'
                : 'โค้งท้ายฤดูกาล',
            tone: 'amber',
          },
          { label: `คาดการณ์ €${newRumor.estimatedWageWeekly.toLocaleString()}/wk`, tone: 'sky' },
        ],
      });
    }
  };

  const maybeCelebrateIntlCallup = (
    prevSave: CareerSave,
    nextSave: CareerSave,
    deferModalUntilInterviewClosed = false
  ) => {
    const callup = nextSave.activeIntlCallup;
    if (
      callup &&
      callup.status === 'pending' &&
      callup.id !== prevSave.activeIntlCallup?.id
    ) {
      sfx.playObjectiveComplete();
      pushFeedback({
        kind: 'intl',
        title: 'ติดโผรายชื่อทีมชาติ!',
        chips: [
          { label: callup.teamNameTh, tone: 'gold' },
          { label: callup.tournamentNameTh, tone: 'emerald' },
        ],
      });
      if (!deferModalUntilInterviewClosed) {
        setShowIntlModal(true);
      }
    }
  };

  const maybeNotifyMonthlyInvestments = (
    prevSave: CareerSave,
    nextSave: CareerSave,
    deferEventModal = false
  ) => {
    const prevUpd = prevSave.lastInvestmentUpdate;
    const nextUpd = nextSave.lastInvestmentUpdate;
    if (
      nextUpd &&
      (nextUpd.season !== prevUpd?.season || nextUpd.week !== prevUpd?.week) &&
      nextUpd.changes.length > 0
    ) {
      const sign = nextUpd.netChangePct > 0 ? '+' : '';
      const diffEur = nextUpd.totalValueAfter - nextUpd.totalValueBefore;
      pushFeedback({
        kind: 'invest',
        title: `อัปเดตตลาดลงทุนสิ้นเดือน (S${nextUpd.season} W${nextUpd.week})`,
        chips: [
          {
            label: `${sign}${nextUpd.netChangePct.toFixed(1)}%`,
            tone: nextUpd.netChangePct >= 0 ? 'emerald' : 'rose',
          },
          {
            label: `${diffEur >= 0 ? '+' : '-'}€${Math.abs(diffEur).toLocaleString()}`,
            tone: diffEur >= 0 ? 'gold' : 'rose',
          },
          {
            label: `ค่าดูแล €${nextUpd.holdingFeesPaid.toLocaleString()}`,
            tone: 'amber',
          },
        ],
      });
    }
    const nextEv = nextSave.pendingInvestmentEvent;
    if (
      !deferEventModal &&
      nextEv &&
      !nextEv.outcome &&
      nextEv.id !== prevSave.pendingInvestmentEvent?.id
    ) {
      setShowInvestmentEventModal(true);
    }
  };

  const emitMatchFeedback = (prevSave: CareerSave, nextSave: CareerSave) => {
    if (nextSave.player.careerTrophies > prevSave.player.careerTrophies) {
      sfx.playFanfare();
    }
    const match = nextSave.lastMatch;
    if (!match) return;

    const chips: ActionFeedbackChip[] = [];
    if (match.rating > 0) {
      const resultLabel =
        match.teamScore > match.opponentScore
          ? 'ชนะ'
          : match.teamScore === match.opponentScore
          ? 'เสมอ'
          : 'แพ้';
      chips.push({
        label: `${resultLabel} ${match.teamScore}-${match.opponentScore} · เรต ${match.rating.toFixed(1)}`,
        tone: match.teamScore > match.opponentScore ? 'emerald' : match.teamScore === match.opponentScore ? 'sky' : 'amber',
      });
    } else {
      chips.push({
        label: `${match.teamScore}-${match.opponentScore} (ไม่ได้ลงสนาม)`,
        tone: 'amber',
      });
    }

    if (match.playerGoals > 0) {
      chips.push({ label: `+${match.playerGoals} ประตู`, tone: 'gold' });
    }
    if (match.playerAssists > 0) {
      chips.push({ label: `+${match.playerAssists} แอสซิสต์`, tone: 'sky' });
    }

    const earned = nextSave.bankBalance - prevSave.bankBalance - (nextSave.lastCompletedObjective && nextSave.lastCompletedObjective.id !== prevSave.lastCompletedObjective?.id ? nextSave.lastCompletedObjective.reward.money ?? 0 : 0);
    if (earned > 0) {
      chips.push({ label: `+€${earned.toLocaleString()}`, tone: 'gold' });
    }

    Object.entries(match.statGrowth).forEach(([stat, delta]) => {
      if (delta && delta > 0) {
        chips.push({ label: `+${delta} ${stat.toUpperCase()}`, tone: 'emerald' });
      }
    });

    if (match.ovrAfter > match.ovrBefore) {
      chips.push({ label: `+${match.ovrAfter - match.ovrBefore} OVR!`, tone: 'gold' });
    }

    if (match.spotlightDoubleBonus) {
      chips.push({ label: 'ชื่อเสียง & ขวัญ x2 (8.0+)', tone: 'gold' });
    }

    const fatigueDiff = nextSave.player.fatigue - prevSave.player.fatigue;
    if (fatigueDiff !== 0) {
      chips.push({
        label: `${fatigueDiff > 0 ? '+' : ''}${fatigueDiff}% ความล้า`,
        tone: fatigueDiff > 0 ? 'amber' : 'emerald',
      });
    }

    const feedbackTitle =
      match.spotlightDoubleBonus && match.spotlightTitle
        ? `ฟอร์มเทพ 8.0+ เกมใหญ่! · รับโบนัส x2`
        : match.playerGoals > 0
        ? `ยิงประตู! (${match.playerGoals}G)${match.motm ? ' · Man of the Match!' : ''}`
        : match.spotlightMetExpectation && match.spotlightTitle
        ? `ชนะภารกิจเกมใหญ่! · ${match.spotlightTitle}`
        : match.motm
        ? 'จบเกม · Man of the Match!'
        : 'จบการแข่งขันประจำสัปดาห์';

    pushFeedback({
      kind: 'match',
      title: feedbackTitle,
      chips,
    });

    const sr = match.sponsorReport;
    if (
      sr &&
      (sr.goalBonusPaid > 0 ||
        (sr.assistBonusPaid ?? 0) > 0 ||
        (sr.cleanSheetBonusPaid ?? 0) > 0 ||
        sr.motmBonusPaid > 0 ||
        sr.titleBonusPaid > 0 ||
        sr.warningsIssued.length > 0 ||
        sr.terminatedBrands.length > 0)
    ) {
      const sponsorChips: ActionFeedbackChip[] = [];
      if (sr.weeklyRetainerPaid > 0) {
        sponsorChips.push({
          label: `รายสัปดาห์ +€${sr.weeklyRetainerPaid.toLocaleString()}`,
          tone: 'emerald',
        });
      }
      if (sr.goalBonusPaid > 0) {
        sponsorChips.push({
          label: `โบนัสยิงประตู +€${sr.goalBonusPaid.toLocaleString()}`,
          tone: 'gold',
        });
      }
      if ((sr.assistBonusPaid ?? 0) > 0) {
        sponsorChips.push({
          label: `โบนัสแอสซิสต์ +€${(sr.assistBonusPaid ?? 0).toLocaleString()}`,
          tone: 'gold',
        });
      }
      if ((sr.cleanSheetBonusPaid ?? 0) > 0) {
        sponsorChips.push({
          label: `โบนัสคลีนชีต +€${(sr.cleanSheetBonusPaid ?? 0).toLocaleString()}`,
          tone: 'emerald',
        });
      }
      if (sr.motmBonusPaid > 0) {
        sponsorChips.push({
          label: `โบนัส MOTM +€${sr.motmBonusPaid.toLocaleString()}`,
          tone: 'gold',
        });
      }
      if (sr.titleBonusPaid > 0) {
        sponsorChips.push({
          label: `โบนัสแชมป์ +€${sr.titleBonusPaid.toLocaleString()}`,
          tone: 'gold',
        });
      }
      for (const w of sr.warningsIssued) {
        sponsorChips.push({
          label: `${w.brandName} เตือน (${w.warningsCount}/${w.maxWarnings})`,
          tone: 'amber',
        });
      }
      for (const t of sr.terminatedBrands) {
        sponsorChips.push({
          label: `${t.brandName} ยกเลิกสัญญา`,
          tone: 'rose',
        });
      }
      if (sr.terminatedBrands.length > 0 || sr.warningsIssued.length > 0) {
        sfx.playFoul();
      } else if (sr.titleBonusPaid > 0 || sr.motmBonusPaid > 0) {
        sfx.playObjectiveComplete();
      }
      pushFeedback({
        kind: 'sponsor',
        title:
          sr.terminatedBrands.length > 0
            ? 'แบรนด์สปอนเซอร์ยกเลิกสัญญา!'
            : sr.warningsIssued.length > 0
            ? 'คำเตือนจากแบรนด์สปอนเซอร์'
            : 'โบนัสแบรนด์สปอนเซอร์เข้าบัญชี!',
        chips: sponsorChips,
      });
    }

    const mir = match.managerInstructionResult;
    if (mir) {
      if (mir.completed) {
        if (mir.unlockedTacticalProposalNow) {
          sfx.playFanfare();
        } else {
          sfx.playObjectiveComplete();
        }
        pushFeedback({
          kind: 'objective',
          title: mir.unlockedTacticalProposalNow
            ? 'เชื่อใจโค้ช 100%! · ปลดล็อกสิทธิ์เสนอแผน'
            : `ทำตามคำสั่งโค้ชสำเร็จ! · ${mir.instruction.titleTh}`,
          chips: [
            { label: `+${mir.trustDelta} ความไว้ใจโค้ช`, tone: 'emerald' },
            ...(mir.ratingDelta && mir.ratingDelta > 0
              ? [{ label: `+${mir.ratingDelta.toFixed(1)} เรตติ้ง`, tone: 'gold' as const }]
              : []),
            ...(mir.moraleDelta > 0
              ? [{ label: `+${mir.moraleDelta} ขวัญกำลังใจ`, tone: 'gold' as const }]
              : []),
            ...(mir.progressSummaryTh
              ? [{ label: mir.progressSummaryTh, tone: 'sky' as const }]
              : []),
          ],
        });
      } else if (mir.violated || mir.trustDelta < 0) {
        sfx.playFoul();
        pushFeedback({
          kind: 'objective',
          title: mir.subbedOffMinute
            ? `โค้ชเปลี่ยนตัวออก น.${mir.subbedOffMinute}' · ${mir.instruction.titleTh}`
            : `ถูกผู้จัดการทีมตำหนิหลังเกม · ${mir.instruction.titleTh}`,
          chips: [
            ...(mir.trustDelta < 0
              ? [{ label: `${mir.trustDelta} ความไว้ใจโค้ช`, tone: 'rose' as const }]
              : []),
            ...(mir.subbedOffMinute
              ? [{ label: `เปลี่ยนตัวออก น.${mir.subbedOffMinute}'`, tone: 'rose' as const }]
              : []),
            ...(mir.captainProtected
              ? [{ label: 'ผ่อนปรนสถานะกัปตัน', tone: 'amber' as const }]
              : []),
            ...(mir.violationReasonTh || mir.progressSummaryTh
              ? [{ label: mir.violationReasonTh ?? mir.progressSummaryTh, tone: 'amber' as const }]
              : []),
          ],
        });
      }
    }
  };

  const autoTrainingEnabled = Boolean(save.autoTrainingEnabled);
  const smartTrainingPlan = useMemo(() => calculateSmartAutoTraining(player), [player]);
  const effectiveTrainingFocus = autoTrainingEnabled ? smartTrainingPlan.focus : trainingFocus;
  const effectiveTrainingIntensity = autoTrainingEnabled
    ? smartTrainingPlan.intensity
    : trainingIntensity;

  const handleToggleAutoTraining = () => {
    sfx.playTap();
    const nextEnabled = !autoTrainingEnabled;
    setTrainingFocus(smartTrainingPlan.focus);
    setTrainingIntensity(smartTrainingPlan.intensity);
    onUpdateSave({
      ...save,
      autoTrainingEnabled: nextEnabled,
    });
  };

  const handleTrain = () => {
    if (player.trainedThisWeek || player.injuryWeeks > 0) return;
    const { nextSave, outcome, ovrBefore } = applyTrainingToSave(
      save,
      effectiveTrainingFocus,
      effectiveTrainingIntensity
    );
    setTrainingOutcome(outcome);
    setTrainFlashKey((k) => k + 1);
    onUpdateSave(nextSave);

    if (outcome.injured) {
      sfx.playInjury();
    } else if (outcome.focus === 'recovery') {
      sfx.playRecovery();
    } else {
      sfx.playTrainSuccess();
    }

    const chips: ActionFeedbackChip[] = [];
    Object.entries(outcome.statDelta).forEach(([stat, amount]) => {
      if (amount && amount > 0) {
        chips.push({
          label: `+${amount} ${stat.charAt(0).toUpperCase()}${stat.slice(1)}`,
          tone: 'emerald',
        });
      }
    });
    if (outcome.expDelta) {
      Object.entries(outcome.expDelta).forEach(([stat, expAmt]) => {
        const hadIntPop = (outcome.statDelta[stat as keyof PlayerStats] ?? 0) > 0;
        if (!hadIntPop && expAmt && expAmt > 0) {
          const progressAfter = outcome.expProgressAfter?.[stat as keyof PlayerStats] ?? expAmt;
          chips.push({
            label: `+${expAmt} EXP ${stat.charAt(0).toUpperCase()}${stat.slice(1)} (${progressAfter}/100)`,
            tone: 'emerald',
          });
        }
      });
    }
    if (nextSave.player.ovr > ovrBefore) {
      chips.push({ label: `+${nextSave.player.ovr - ovrBefore} OVR!`, tone: 'gold' });
    }
    if (outcome.fatigueDelta !== 0) {
      chips.push({
        label: `${outcome.fatigueDelta > 0 ? '+' : ''}${outcome.fatigueDelta}% ความล้า`,
        tone: outcome.fatigueDelta < 0 ? 'emerald' : 'amber',
      });
    }
    if (outcome.moraleDelta !== 0) {
      chips.push({
        label: `${outcome.moraleDelta > 0 ? '+' : ''}${outcome.moraleDelta} ขวัญกำลังใจ`,
        tone: outcome.moraleDelta > 0 ? 'sky' : 'rose',
      });
    }
    if (outcome.managerTrustDelta && outcome.managerTrustDelta > 0) {
      chips.push({
        label: `+${outcome.managerTrustDelta} ไว้ใจโค้ช`,
        tone: 'emerald',
      });
    }
    if (outcome.injured) {
      chips.push({ label: `บาดเจ็บ ${outcome.injuryWeeks} สัปดาห์`, tone: 'rose' });
    }

    pushFeedback({
      kind: 'train',
      title: outcome.injured
        ? 'ซ้อมหนักเกินพิกัด!'
        : outcome.focus === 'recovery'
        ? 'ฟื้นฟูร่างกายสำเร็จ'
        : 'ฝึกซ้อมประจำสัปดาห์สำเร็จ',
      chips,
    });
    maybeCelebrateObjective(save, nextSave);
    maybeCelebrateMilestonesAndMarket(save, nextSave);
    if (outcome.injured && nextSave.pendingInjuryEvent && !nextSave.pendingInjuryEvent.outcome) {
      setShowTrainingModal(false);
      setShowInjuryModal(true);
    }
  };

  const handlePreSeasonRoutine = (routine: PreSeasonRoutineId) => {
    const res = performPreSeasonRoutine(save, routine);
    if (routine === 'recovery') {
      sfx.playRecovery();
    } else {
      sfx.playTrainSuccess();
    }
    onUpdateSave(res.nextSave);
    pushFeedback({
      kind: routine === 'agent_meeting' ? 'transfer' : 'train',
      title: res.headline,
      chips: [
        {
          label: `Sharp ${Math.round(res.nextSave.player.matchSharpness ?? 50)}%`,
          tone: 'emerald',
        },
        {
          label: `แมวมอง ${res.nextSave.preSeasonStats?.scoutScore ?? 45}/100`,
          tone: 'amber',
        },
      ],
    });
  };

  const handlePlayPreSeasonTrial = () => {
    if (isSimulating || activeLiveMatch) return;
    sfx.playWhistle();
    setTrainingOutcome(null);
    const plan = preparePreSeasonTrialMatch(save);
    setActiveLiveMatch(plan);
  };

  const handleQuickSimPreSeasonTrial = () => {
    if (isSimulating || activeLiveMatch) return;
    const nextSave = simulatePreSeasonTrialMatch(save);
    onUpdateSave(nextSave);
    if (nextSave.lastMatch) {
      if (nextSave.lastMatch.playerGoals > 0) sfx.playGoal();
      else sfx.playWhistle();
      setVisibleEventCount(getKeyMatchEvents(nextSave.lastMatch.events, nextSave.lastMatch.rating).length);
      setShowMatchReport(true);
    }
    pushFeedback({
      kind: 'match',
      title: 'จบแมตช์คัดตัวปรีซีซั่น',
      chips: [
        {
          label: `เรตติ้ง ${(nextSave.lastMatch?.rating ?? 6.8).toFixed(1)}`,
          tone: 'gold',
        },
        {
          label: `แมวมอง ${nextSave.preSeasonStats?.scoutScore ?? 55}/100`,
          tone: 'emerald',
        },
      ],
    });
  };

  const handleAdvancePreSeasonWeek = () => {
    const nextSave = advancePreSeasonWeek(save);
    if ((nextSave.preSeasonWeek ?? -3) === 0) {
      sfx.playFanfare();
      pushFeedback({
        kind: 'transfer',
        title: `จบปรีซีซั่น! ได้รับ ${nextSave.pendingOffers.length} ข้อเสนอสัญญาอาชีพ`,
        chips: nextSave.pendingOffers.map((o) => ({
          label: `${getClubById(o.clubId).name} (${getSquadRoleLabelTh(o.role)})`,
          tone: 'emerald' as const,
        })),
      });
    } else {
      sfx.playTap();
      pushFeedback({
        kind: 'train',
        title: `เข้าสู่ปรีซีซั่นสัปดาห์ W${nextSave.preSeasonWeek}`,
        chips: [
          { label: `Sharp ${Math.round(nextSave.player.matchSharpness ?? 45)}%`, tone: 'emerald' },
        ],
      });
    }
    onUpdateSave(nextSave);
  };

  const handleSimulateMatch = () => {
    if (isSimulating || activeLiveMatch) return;

    if (save.activeIntlCallup?.status === 'pending') {
      sfx.playTap();
      setShowIntlModal(true);
      return;
    }

    if (save.activeIntlCallup?.status === 'accepted' && player.injuryWeeks === 0) {
      const ntPlan = prepareNationalTeamLiveMatch(save);
      if (ntPlan) {
        sfx.playWhistle();
        setTrainingOutcome(null);
        setActiveLiveMatch(ntPlan);
        return;
      }
    }

    if (save.pendingEuropeanMatch) {
      if (player.injuryWeeks > 0) {
        const nextSave = resolveInjuredEuropeanMatch(save);
        sfx.playWhistle();
        setTrainingOutcome(null);
        onUpdateSave(nextSave);
        emitMatchFeedback(save, nextSave);
        if (nextSave.lastMatch) {
          setVisibleEventCount(getKeyMatchEvents(nextSave.lastMatch.events, nextSave.lastMatch.rating).length);
          setShowMatchReport(true);
        }
        return;
      }
      const euPlan = prepareEuropeanLiveMatch(save);
      if (euPlan) {
        sfx.playWhistle();
        setTrainingOutcome(null);
        setActiveLiveMatch(euPlan);
        return;
      }
    }

    sfx.playWhistle();
    setTrainingOutcome(null);

    const prepared = prepareLiveMatch(save);
    if (prepared.mode === 'interactive') {
      setActiveLiveMatch(prepared.plan);
      return;
    }

    const nextSave = prepared.nextSave;
    const hasInterview = Boolean(nextSave.pendingInterview && !nextSave.pendingInterview.outcome);
    const hasPendingAwards = Boolean(nextSave.pendingAwardsCeremony && !nextSave.pendingAwardsCeremony.claimed);
    const hasPendingInvEvent = Boolean(nextSave.pendingInvestmentEvent && !nextSave.pendingInvestmentEvent.outcome);
    onUpdateSave(nextSave);
    emitMatchFeedback(save, nextSave);
    maybeCelebrateObjective(save, nextSave);
    maybeCelebrateMilestonesAndMarket(save, nextSave, { showTraitPopup: true });
    maybeCelebrateIntlCallup(save, nextSave, Boolean(nextSave.lastMatch) || hasInterview || hasPendingAwards);
    maybeNotifyMonthlyInvestments(
      save,
      nextSave,
      Boolean(nextSave.lastMatch) || hasInterview || hasPendingAwards
    );

    if (nextSave.lastMatch) {
      setIsSimulating(true);
      setVisibleEventCount(1);
      const total = getKeyMatchEvents(nextSave.lastMatch.events, nextSave.lastMatch.rating).length;
      if (simTimerRef.current) window.clearInterval(simTimerRef.current);
      simTimerRef.current = window.setInterval(() => {
        setVisibleEventCount((prev) => {
          const next = prev + 1;
          if (next >= total) {
            if (simTimerRef.current) window.clearInterval(simTimerRef.current);
            setIsSimulating(false);
            if (nextSave.lastMatch && nextSave.lastMatch.playerGoals > 0) {
              sfx.playGoal();
            }
            setShowMatchReport(true);
          }
          return next;
        });
      }, 340);
    } else if (hasInterview) {
      setShowInterviewModal(true);
    } else if (hasPendingAwards && nextSave.pendingAwardsCeremony) {
      shownCeremonyIdRef.current = nextSave.pendingAwardsCeremony.id;
      setShowAwardsModal(true);
    } else if (hasPendingInvEvent) {
      setShowInvestmentEventModal(true);
    }
  };

  const handleCompleteLiveMatch = (summary: InteractiveMatchSummary) => {
    if (matchCompleteLockRef.current || !activeLiveMatch) return;
    matchCompleteLockRef.current = true;
    if (summary.plan.isPreSeasonTrial) {
      const nextSave = commitPreSeasonTrialMatch(save, summary);
      setActiveLiveMatch(null);
      setIsSimulating(false);
      onUpdateSave(nextSave);
      if (nextSave.lastMatch) {
        setVisibleEventCount(getKeyMatchEvents(nextSave.lastMatch.events, nextSave.lastMatch.rating).length);
        if (nextSave.lastMatch.playerGoals > 0 || nextSave.lastMatch.teamScore > nextSave.lastMatch.opponentScore) {
          sfx.playGoal();
        } else {
          sfx.playWhistle();
        }
        setShowMatchReport(true);
      }
      pushFeedback({
        kind: 'match',
        title: 'บันทึกผลงานแมตช์คัดตัวแล้ว!',
        chips: [
          { label: `เรตติ้ง ${summary.rating.toFixed(1)}`, tone: 'gold' },
          { label: `Sharp ${Math.round(nextSave.player.matchSharpness ?? 60)}%`, tone: 'emerald' },
          { label: `แมวมอง ${nextSave.preSeasonStats?.scoutScore ?? 55}/100`, tone: 'sky' },
        ],
      });
      return;
    }

    if (summary.plan.isInternational) {
      const nextSave = commitNationalTeamMatch(save, summary);
      setActiveLiveMatch(null);
      setIsSimulating(false);
      onUpdateSave(nextSave);
      if (nextSave.lastMatch) {
        setVisibleEventCount(getKeyMatchEvents(nextSave.lastMatch.events, nextSave.lastMatch.rating).length);
        if (nextSave.lastMatch.playerGoals > 0 || nextSave.lastMatch.teamScore > nextSave.lastMatch.opponentScore) {
          sfx.playGoal();
        } else {
          sfx.playWhistle();
        }
      }
      emitMatchFeedback(save, nextSave);
      maybeCelebrateObjective(save, nextSave);
      maybeCelebrateMilestonesAndMarket(save, nextSave, { showTraitPopup: true });
      if (!nextSave.activeIntlCallup && nextSave.lastIntlCampResult) {
        if (nextSave.lastIntlCampResult.wonTournament) {
          sfx.playFanfare();
          pushFeedback({
            kind: 'intl',
            title: `คว้าแชมป์ ${nextSave.lastIntlCampResult.tournamentNameTh}!`,
            chips: [
              { label: nextSave.lastIntlCampResult.teamNameTh, tone: 'gold' },
              { label: '+ถ้วยแชมป์ทีมชาติ', tone: 'emerald' },
            ],
          });
        }
        pendingIntlCampSummaryOpenRef.current = true;
      }
      if (nextSave.lastMatch) {
        setShowMatchReport(true);
      } else if (pendingIntlCampSummaryOpenRef.current) {
        pendingIntlCampSummaryOpenRef.current = false;
        setShowIntlModal(true);
      }
      return;
    }

    if (summary.plan.isEuropeanCup) {
      const nextSave = commitEuropeanMatch(save, summary);
      setActiveLiveMatch(null);
      setIsSimulating(false);
      onUpdateSave(nextSave);
      if (nextSave.lastMatch) {
        setVisibleEventCount(getKeyMatchEvents(nextSave.lastMatch.events, nextSave.lastMatch.rating).length);
        if (nextSave.lastMatch.playerGoals > 0 || nextSave.lastMatch.teamScore > nextSave.lastMatch.opponentScore) {
          sfx.playGoal();
        } else {
          sfx.playWhistle();
        }
      }
      emitMatchFeedback(save, nextSave);
      maybeCelebrateObjective(save, nextSave);
      maybeCelebrateMilestonesAndMarket(save, nextSave, { showTraitPopup: true });
      const prevEuroTitles =
        (save.player.europeanCareer?.championsCupTitles ?? 0) +
        (save.player.europeanCareer?.europaCupTitles ?? 0);
      const nextEuroTitles =
        (nextSave.player.europeanCareer?.championsCupTitles ?? 0) +
        (nextSave.player.europeanCareer?.europaCupTitles ?? 0);
      if (nextEuroTitles > prevEuroTitles) {
        sfx.playFanfare();
        pushFeedback({
          kind: 'euro',
          title: `คว้าแชมป์ ${summary.plan.euroCompetitionName ?? 'ถ้วยสโมสรยุโรป'}!`,
          chips: [
            { label: currentClub.name, tone: 'gold' },
            { label: '+ถ้วยยุโรปใบประวัติศาสตร์', tone: 'emerald' },
          ],
        });
      }
      if (nextSave.lastMatch) {
        setShowMatchReport(true);
      }
      return;
    }

    const nextSave = commitInteractiveMatch(save, summary);
    const hasInterview = Boolean(nextSave.pendingInterview && !nextSave.pendingInterview.outcome);
    const hasPendingAwards = Boolean(nextSave.pendingAwardsCeremony && !nextSave.pendingAwardsCeremony.claimed);
    const hasPendingInvEvent = Boolean(nextSave.pendingInvestmentEvent && !nextSave.pendingInvestmentEvent.outcome);
    setActiveLiveMatch(null);
    setIsSimulating(false);
    onUpdateSave(nextSave);
    if (nextSave.lastMatch) {
      setVisibleEventCount(getKeyMatchEvents(nextSave.lastMatch.events, nextSave.lastMatch.rating).length);
      if (nextSave.lastMatch.playerGoals > 0 || nextSave.lastMatch.teamScore > nextSave.lastMatch.opponentScore) {
        sfx.playGoal();
      } else {
        sfx.playWhistle();
      }
    }
    emitMatchFeedback(save, nextSave);
    maybeCelebrateObjective(save, nextSave);
    maybeCelebrateMilestonesAndMarket(save, nextSave, { showTraitPopup: true });
    maybeCelebrateIntlCallup(save, nextSave, Boolean(nextSave.lastMatch) || hasInterview || hasPendingAwards);
    maybeNotifyMonthlyInvestments(
      save,
      nextSave,
      Boolean(nextSave.lastMatch) || hasInterview || hasPendingAwards
    );
    if (nextSave.lastMatch) {
      setShowMatchReport(true);
    } else if (hasInterview) {
      setShowInterviewModal(true);
    } else if (hasPendingAwards && nextSave.pendingAwardsCeremony) {
      shownCeremonyIdRef.current = nextSave.pendingAwardsCeremony.id;
      setShowAwardsModal(true);
    } else if (hasPendingInvEvent) {
      setShowInvestmentEventModal(true);
    }
  };

  const handleSkipPlayback = () => {
    if (simTimerRef.current) window.clearInterval(simTimerRef.current);
    setIsSimulating(false);
    if (save.lastMatch) {
      setVisibleEventCount(getKeyMatchEvents(save.lastMatch.events, save.lastMatch.rating).length);
      setShowMatchReport(true);
      return;
    }
    if (save.pendingInterview && !save.pendingInterview.outcome) {
      setShowInterviewModal(true);
    } else if (save.pendingAwardsCeremony && !save.pendingAwardsCeremony.claimed) {
      shownCeremonyIdRef.current = save.pendingAwardsCeremony.id;
      setShowAwardsModal(true);
    } else if (save.pendingInvestmentEvent && !save.pendingInvestmentEvent.outcome) {
      setShowInvestmentEventModal(true);
    }
  };

  const handlePurchaseShopItem = (
    itemId: string
  ): { ok: true; result: ShopPurchaseResult } | { ok: false; error: string } => {
    const res = purchaseLifestyleItem(save, itemId);
    if (!res.ok) {
      sfx.playFoul();
      return { ok: false, error: res.error };
    }
    if (res.result.fatigueDelta < 0 || res.result.injuryWeeksDelta < 0) {
      sfx.playRecovery();
    } else {
      sfx.playSign();
    }
    onUpdateSave(res.nextSave);

    const chips: ActionFeedbackChip[] = [
      { label: `-€${res.result.item.price.toLocaleString()}`, tone: 'amber' },
    ];
    if (res.result.fatigueDelta < 0) {
      chips.push({ label: `${res.result.fatigueDelta}% ความล้า`, tone: 'emerald' });
    }
    if (res.result.moraleDelta > 0) {
      chips.push({ label: `+${res.result.moraleDelta} ขวัญกำลังใจ`, tone: 'sky' });
    }
    if (res.result.teammateDelta > 0) {
      chips.push({ label: `+${res.result.teammateDelta} เพื่อนร่วมทีม`, tone: 'sky' });
    }
    if (res.result.reputationDelta > 0) {
      chips.push({ label: `+${res.result.reputationDelta} ชื่อเสียง`, tone: 'gold' });
    }
    if (res.result.injuryWeeksDelta < 0) {
      chips.push({ label: `ลดพักเจ็บ ${Math.abs(res.result.injuryWeeksDelta)} สัปดาห์`, tone: 'emerald' });
    }
    if (res.result.activatedBoost) {
      chips.push({ label: 'เปิดบัฟซ้อม +1', tone: 'gold' });
    }
    if (res.result.activatedShield) {
      chips.push({ label: 'เกราะกันเจ็บ -75%', tone: 'emerald' });
    }
    if (res.result.equippedGear) {
      chips.push({
        label: `สวมใส่ ${res.result.equippedGear.maxMatches} นัด`,
        tone: 'gold',
      });
    }
    if (res.result.hiredStaff) {
      chips.push({
        label: `จ้างงาน ${res.result.hiredStaff.totalWeeks} สัปดาห์`,
        tone: 'sky',
      });
    }
    if (res.result.activatedLongevity) {
      chips.push({
        label: `Bio-Hacking ${res.result.activatedLongevity.remainingWeeks}W`,
        tone: 'emerald',
      });
    }
    if (res.result.purchasedAsset) {
      chips.push({
        label: `+${res.result.purchasedAsset.weeklyReputationGain} ชื่อเสียง/สัปดาห์`,
        tone: 'emerald',
      });
    }

    pushFeedback({
      kind: 'shop',
      title: res.result.item.name,
      chips,
    });
    maybeCelebrateObjective(save, res.nextSave);
    maybeCelebrateMilestonesAndMarket(save, res.nextSave);
    return { ok: true, result: res.result };
  };

  const handleSelectInterviewOption = (optionId: string) => {
    const { nextSave, outcome } = resolvePostMatchInterview(save, optionId);
    sfx.playSign();
    onUpdateSave(nextSave);

    const chips: ActionFeedbackChip[] = [];
    if (outcome.moraleDelta !== 0) {
      chips.push({
        label: `${outcome.moraleDelta > 0 ? '+' : ''}${outcome.moraleDelta} ขวัญกำลังใจ`,
        tone: outcome.moraleDelta > 0 ? 'sky' : 'rose',
      });
    }
    if (outcome.fatigueDelta !== 0) {
      chips.push({
        label: `${outcome.fatigueDelta > 0 ? '+' : ''}${outcome.fatigueDelta}% ความล้า`,
        tone: outcome.fatigueDelta < 0 ? 'emerald' : 'amber',
      });
    }
    if (outcome.reputationDelta !== 0) {
      chips.push({
        label: `${outcome.reputationDelta > 0 ? '+' : ''}${outcome.reputationDelta} ชื่อเสียง`,
        tone: outcome.reputationDelta > 0 ? 'gold' : 'rose',
      });
    }
    if (outcome.managerDelta !== 0) {
      chips.push({
        label: `${outcome.managerDelta > 0 ? '+' : ''}${outcome.managerDelta} ผจก.ทีม`,
        tone: outcome.managerDelta > 0 ? 'emerald' : 'rose',
      });
    }
    if (outcome.teammateDelta !== 0) {
      chips.push({
        label: `${outcome.teammateDelta > 0 ? '+' : ''}${outcome.teammateDelta} เพื่อนร่วมทีม`,
        tone: outcome.teammateDelta > 0 ? 'sky' : 'rose',
      });
    }
    if (outcome.boardDelta !== 0) {
      chips.push({
        label: `${outcome.boardDelta > 0 ? '+' : ''}${outcome.boardDelta} บอร์ดบริหาร`,
        tone: outcome.boardDelta > 0 ? 'sky' : 'rose',
      });
    }
    if (outcome.addedPressure) {
      chips.push({
        label: 'ความกดดันนัดถัดไป +',
        tone: 'amber',
      });
    }
    if (outcome.addedBenchRisk) {
      chips.push({
        label: 'เสี่ยงโดนดรอปสำรองนัดหน้า!',
        tone: 'rose',
      });
    }

    pushFeedback({
      kind: 'interview',
      title: `สัมภาษณ์หลังเกม: ${outcome.styleLabel}`,
      chips,
    });
    maybeCelebrateObjective(save, nextSave);
    maybeCelebrateMilestonesAndMarket(save, nextSave);
  };

  const handleCloseInterview = () => {
    sfx.playTap();
    setShowInterviewModal(false);
    const shouldPromptAwards = Boolean(
      save.pendingAwardsCeremony && !save.pendingAwardsCeremony.claimed
    );
    const shouldPromptInjury = Boolean(
      save.pendingInjuryEvent && !save.pendingInjuryEvent.outcome
    );
    const shouldPromptIntl = Boolean(save.activeIntlCallup?.status === 'pending');
    const shouldPromptInvEvent = Boolean(
      save.pendingInvestmentEvent && !save.pendingInvestmentEvent.outcome
    );
    if (save.pendingInterview?.outcome) {
      onUpdateSave({
        ...save,
        pendingInterview: null,
      });
    }
    if (shouldPromptAwards && save.pendingAwardsCeremony) {
      shownCeremonyIdRef.current = save.pendingAwardsCeremony.id;
      setShowAwardsModal(true);
    } else if (shouldPromptInjury) {
      setShowInjuryModal(true);
    } else if (shouldPromptIntl) {
      setShowIntlModal(true);
    } else if (shouldPromptInvEvent) {
      setShowInvestmentEventModal(true);
    }
  };

  const handleAnswerBigMatchPress = (optionId: BigMatchPressStyle) => {
    const res = resolveBigMatchPressAnswer(save, optionId);
    sfx.playSign();
    onUpdateSave(res.nextSave);

    const chips: ActionFeedbackChip[] = [];
    if (res.appliedTeammate !== 0) {
      chips.push({
        label: `${res.appliedTeammate > 0 ? '+' : ''}${res.appliedTeammate} เพื่อนร่วมทีม`,
        tone: res.appliedTeammate > 0 ? 'sky' : 'rose',
      });
    }
    if (res.appliedReputation !== 0) {
      chips.push({
        label: `${res.appliedReputation > 0 ? '+' : ''}${res.appliedReputation} ชื่อเสียง`,
        tone: res.appliedReputation > 0 ? 'gold' : 'rose',
      });
    }
    if (res.appliedMorale !== 0) {
      chips.push({
        label: `${res.appliedMorale > 0 ? '+' : ''}${res.appliedMorale}% ขวัญกำลังใจ`,
        tone: res.appliedMorale > 0 ? 'emerald' : 'rose',
      });
    }
    if (res.appliedManager !== 0) {
      chips.push({
        label: `${res.appliedManager > 0 ? '+' : ''}${res.appliedManager} ผจก.ทีม`,
        tone: res.appliedManager > 0 ? 'emerald' : 'rose',
      });
    }
    if (res.appliedBoard !== 0) {
      chips.push({
        label: `${res.appliedBoard > 0 ? '+' : ''}${res.appliedBoard} บอร์ดบริหาร`,
        tone: res.appliedBoard > 0 ? 'sky' : 'rose',
      });
    }
    if (res.appliedFatigue !== 0) {
      chips.push({
        label: `${res.appliedFatigue > 0 ? '+' : ''}${res.appliedFatigue}% ความล้า`,
        tone: res.appliedFatigue < 0 ? 'emerald' : 'amber',
      });
    }
    if (res.addedPressure) {
      chips.push({
        label: 'ความกดดันนัดถัดไป +',
        tone: 'amber',
      });
    }
    if (res.addedBenchRisk) {
      chips.push({
        label: 'เสี่ยงโดนดรอปสำรองนัดหน้า!',
        tone: 'rose',
      });
    }

    pushFeedback({
      kind: 'interview',
      title: `สัมภาษณ์หลังเกม: ${res.option.styleLabel}`,
      chips,
    });
    maybeCelebrateObjective(save, res.nextSave);
    maybeCelebrateMilestonesAndMarket(save, res.nextSave);
  };

  const handleCloseMatchReport = () => {
    sfx.playTap();
    setShowMatchReport(false);

    if (save.pendingInterview && !save.pendingInterview.outcome) {
      setShowInterviewModal(true);
      return;
    }
    if (pendingIntlCampSummaryOpenRef.current) {
      pendingIntlCampSummaryOpenRef.current = false;
      if (!save.activeIntlCallup && save.lastIntlCampResult) {
        setShowIntlModal(true);
        return;
      }
    }
    if (save.pendingAwardsCeremony && !save.pendingAwardsCeremony.claimed) {
      shownCeremonyIdRef.current = save.pendingAwardsCeremony.id;
      setShowAwardsModal(true);
      return;
    }
    if (save.pendingInjuryEvent && !save.pendingInjuryEvent.outcome) {
      setShowInjuryModal(true);
      return;
    }
    if (save.activeIntlCallup?.status === 'pending') {
      setShowIntlModal(true);
      return;
    }
    if (save.pendingInvestmentEvent && !save.pendingInvestmentEvent.outcome) {
      setShowInvestmentEventModal(true);
    }
  };

  const handleClaimAwardsCeremony = () => {
    if (!save.pendingAwardsCeremony) {
      setShowAwardsModal(false);
      return;
    }
    const ceremony = save.pendingAwardsCeremony;
    const nextSave = claimSeasonAwardsCeremony(save);
    if (ceremony.userWonAwardIds.length > 0 || ceremony.userMadeBallonDorTop10) {
      sfx.playFanfare();
    } else {
      sfx.playSign();
    }
    setShowAwardsModal(false);
    onUpdateSave(nextSave);

    const chips: ActionFeedbackChip[] = [];
    if (ceremony.userWonAwardIds.length > 0) {
      chips.push({
        label: `คว้า ${ceremony.userWonAwardIds.length} รางวัลประจำปี`,
        tone: 'gold',
      });
    } else {
      chips.push({
        label: `Ballon d’Or อันดับ #${ceremony.userBallonDorRank}`,
        tone: ceremony.userMadeBallonDorTop10 ? 'gold' : 'sky',
      });
    }
    if (ceremony.reputationGained > 0) {
      chips.push({
        label: `+${ceremony.reputationGained} ชื่อเสียง`,
        tone: 'amber',
      });
    }
    if (ceremony.marketValueBoostPctGained > 0) {
      chips.push({
        label: `มูลค่าตลาด +${ceremony.marketValueBoostPctGained}% (${formatMarketValueEur(ceremony.marketValueAfter)})`,
        tone: 'emerald',
      });
    }

    pushFeedback({
      kind: 'award',
      title: `สรุปรางวัลฤดูกาลที่ ${ceremony.season}`,
      chips,
    });
    maybeCelebrateMilestonesAndMarket(save, nextSave);
    setSeasonRecapCeremony(ceremony);
  };

  const handleCloseSeasonRecap = () => {
    sfx.playTap();
    setSeasonRecapCeremony(null);
    if (save.pendingInjuryEvent && !save.pendingInjuryEvent.outcome) {
      setShowInjuryModal(true);
    } else if (save.activeIntlCallup?.status === 'pending') {
      setShowIntlModal(true);
    } else if (save.pendingInvestmentEvent && !save.pendingInvestmentEvent.outcome) {
      setShowInvestmentEventModal(true);
    }
  };

  const handleAnnounceRetirement = () => {
    if (player.age < 34) return;
    sfx.playSign();
    onUpdateSave(announceRetirement(save));
    pushFeedback({
      kind: 'milestone',
      title: `ประกาศอำลาสนามหลังจบฤดูกาลที่ ${save.season}`,
      chips: [{ label: 'ฤดูกาลอำลาสนาม', tone: 'gold' }],
    });
  };

  const handleCancelRetirement = () => {
    sfx.playTap();
    onUpdateSave(cancelRetirementAnnouncement(save));
    pushFeedback({
      kind: 'milestone',
      title: 'ยกเลิกการประกาศแขวนสตั๊ดชั่วคราว',
      chips: [{ label: 'ค้าแข้งต่อ', tone: 'emerald' }],
    });
  };

  const handleSelectInjuryOption = (optionId: InjuryTreatmentId) => {
    const res = resolveInjuryEvent(save, optionId);
    if (!res.ok) {
      sfx.playFoul();
      return;
    }
    if (res.outcome.aggravated) {
      sfx.playInjury();
    } else if (res.outcome.finalInjuryWeeks === 0) {
      sfx.playRecovery();
    } else {
      sfx.playTap();
    }
    onUpdateSave(res.nextSave);

    const chips: ActionFeedbackChip[] = [
      {
        label:
          res.outcome.finalInjuryWeeks === 0
            ? 'พร้อมลงสนามทันที'
            : `พัก ${res.outcome.finalInjuryWeeks} สัปดาห์`,
        tone: res.outcome.aggravated
          ? 'rose'
          : res.outcome.finalInjuryWeeks === 0
          ? 'emerald'
          : 'amber',
      },
    ];
    if (res.outcome.fatigueDelta !== 0) {
      chips.push({
        label: `${res.outcome.fatigueDelta > 0 ? '+' : ''}${res.outcome.fatigueDelta}% ความล้า`,
        tone: res.outcome.fatigueDelta < 0 ? 'emerald' : 'amber',
      });
    }
    if (res.outcome.moraleDelta !== 0) {
      chips.push({
        label: `${res.outcome.moraleDelta > 0 ? '+' : ''}${res.outcome.moraleDelta} ขวัญกำลังใจ`,
        tone: res.outcome.moraleDelta > 0 ? 'sky' : 'rose',
      });
    }
    if (res.outcome.costPaid > 0) {
      chips.push({ label: `-€${res.outcome.costPaid.toLocaleString()}`, tone: 'amber' });
    }
    pushFeedback({
      kind: 'injury',
      title: res.outcome.aggravated
        ? 'อาการบาดเจ็บกำเริบ!'
        : res.outcome.finalInjuryWeeks === 0
        ? 'พร้อมลงสนามต่อทันที'
        : `วางแผนพักฟื้น ${res.outcome.finalInjuryWeeks} สัปดาห์`,
      chips,
    });
  };

  const handleCloseInjuryModal = () => {
    sfx.playTap();
    setShowInjuryModal(false);
    const shouldPromptInv = Boolean(
      save.pendingInvestmentEvent && !save.pendingInvestmentEvent.outcome
    );
    if (save.pendingInjuryEvent?.outcome) {
      onUpdateSave({
        ...save,
        pendingInjuryEvent: null,
      });
    }
    if (shouldPromptInv) {
      setShowInvestmentEventModal(true);
    }
  };

  const handleBuyInvestment = (
    categoryId: InvestmentCategoryId,
    amount: number
  ): { ok: true; message: string } | { ok: false; error: string } => {
    const res = buyInvestment(save, categoryId, amount);
    if (!res.ok) {
      sfx.playFoul();
      return { ok: false, error: res.error };
    }
    sfx.playSign();
    onUpdateSave(res.nextSave);
    const cat = getInvestmentCategoryDef(categoryId);
    const message = `ลงทุนใน ${res.holding.name} (€${amount.toLocaleString()} · ค่าธรรมเนียม €${res.feePaid.toLocaleString()})`;
    pushFeedback({
      kind: 'invest',
      title: `เปิดพอร์ต${cat.shortLabelTh}`,
      chips: [
        { label: `-€${amount.toLocaleString()}`, tone: 'amber' },
        { label: res.holding.name, tone: 'emerald' },
      ],
    });
    return { ok: true, message };
  };

  const handleSellInvestment = (
    holdingId: string
  ): { ok: true; message: string } | { ok: false; error: string } => {
    const res = sellInvestment(save, holdingId);
    if (!res.ok) {
      sfx.playFoul();
      return { ok: false, error: res.error };
    }
    if (res.netProfit >= 0) {
      sfx.playObjectiveComplete();
    } else {
      sfx.playTap();
    }
    onUpdateSave(res.nextSave);
    const profitSign = res.netProfit >= 0 ? '+' : '-';
    const message = `ขาย "${res.soldHolding.name}" รับเงินเข้าบัญชี €${res.netProceeds.toLocaleString()} (${profitSign}€${Math.abs(res.netProfit).toLocaleString()})`;
    pushFeedback({
      kind: 'invest',
      title: `ขายสินทรัพย์: ${res.soldHolding.name}`,
      chips: [
        { label: `+€${res.netProceeds.toLocaleString()}`, tone: 'gold' },
        {
          label: `สุทธิ ${profitSign}€${Math.abs(res.netProfit).toLocaleString()}`,
          tone: res.netProfit >= 0 ? 'emerald' : 'rose',
        },
      ],
    });
    return { ok: true, message };
  };

  const handleSelectInvestmentEventChoice = (
    choice: 'A' | 'B'
  ): { ok: boolean; error?: string } => {
    const res = resolveInvestmentEvent(save, choice);
    if (!res.ok) {
      sfx.playFoul();
      return { ok: false, error: res.error };
    }
    const outcome = res.nextSave.pendingInvestmentEvent?.outcome;
    if (outcome && outcome.cashDelta >= 0 && outcome.holdingValueDelta >= 0) {
      sfx.playObjectiveComplete();
    } else {
      sfx.playSign();
    }
    onUpdateSave(res.nextSave);
    return { ok: true };
  };

  const handleCloseInvestmentEventModal = () => {
    sfx.playTap();
    setShowInvestmentEventModal(false);
    if (save.pendingInvestmentEvent?.outcome) {
      onUpdateSave({
        ...save,
        pendingInvestmentEvent: null,
      });
    }
  };

  const handleInteractTeammate = (
    teammateId: string,
    action: 'train_together' | 'hangout' | 'clear_air'
  ) => {
    const res = interactWithTeammate(save, teammateId, action);
    if (!res.ok) {
      sfx.playFoul();
      return;
    }
    sfx.playRecovery();
    onUpdateSave(res.nextSave);

    const chips: ActionFeedbackChip[] = [
      { label: `+${res.bondDelta} ความสนิท`, tone: 'sky' },
    ];
    if (res.moraleDelta !== 0) {
      chips.push({
        label: `${res.moraleDelta > 0 ? '+' : ''}${res.moraleDelta} ขวัญกำลังใจ`,
        tone: 'emerald',
      });
    }
    if (res.fatigueDelta !== 0) {
      chips.push({
        label: `${res.fatigueDelta > 0 ? '+' : ''}${res.fatigueDelta}% ความล้า`,
        tone: res.fatigueDelta < 0 ? 'emerald' : 'amber',
      });
    }

    pushFeedback({
      kind: 'bond',
      title: `สานสัมพันธ์กับ ${res.teammateName}`,
      chips,
    });
    maybeCelebrateObjective(save, res.nextSave);
    maybeCelebrateMilestonesAndMarket(save, res.nextSave);
  };

  const handleAcceptCaptaincy = (style: 'proud' | 'humble') => {
    const nextSave = resolveCaptaincyAppointment(save, style);
    sfx.playFanfare();
    setShowCaptaincyModal(false);
    onUpdateSave(nextSave);
    pushFeedback({
      kind: 'captain',
      title: `แต่งตั้งเป็นกัปตันทีม ${currentClub.name}!`,
      chips: [
        { label: 'ปลอกแขนตัว C สีทอง', tone: 'gold' },
        { label: 'เคมีทีม +5%', tone: 'emerald' },
        { label: 'เพื่อนร่วมทีม +10%', tone: 'sky' },
      ],
    });
    maybeCelebrateMilestonesAndMarket(save, nextSave, { showTraitPopup: true });
  };

  const handleSubmitTransferRequest = () => {
    sfx.playTap();
    const { nextSave } = processTransferRequest(save, requestMode, selectedReason);
    onUpdateSave(nextSave);
    setShowRequestModal(false);
  };

  const handleOpenNegotiation = (offer: TransferOffer) => {
    sfx.playTap();
    setNegotiatingOfferId(offer.id);
    setProposal({
      wageWeekly: offer.wageWeekly,
      appearanceBonus: offer.appearanceBonus,
      goalBonus: offer.goalBonus,
      contractYears: offer.contractYears,
      role: offer.role,
      releaseClause: offer.releaseClause,
    });
  };

  const handleSubmitCounterOffer = () => {
    if (!negotiatingOfferId) return;
    const target = save.pendingOffers.find((o) => o.id === negotiatingOfferId);
    if (!target) return;
    const updatedOffer = negotiateOffer(target, proposal, player.ovr, save.personalAgent?.tier);
    if (updatedOffer.negotiationStatus === 'accepted') {
      sfx.playSign();
    } else {
      sfx.playTap();
    }
    setProposal({
      wageWeekly: updatedOffer.wageWeekly,
      appearanceBonus: updatedOffer.appearanceBonus,
      goalBonus: updatedOffer.goalBonus,
      contractYears: updatedOffer.contractYears,
      role: updatedOffer.role,
      releaseClause: updatedOffer.releaseClause,
    });
    onUpdateSave({
      ...save,
      pendingOffers: save.pendingOffers.map((o) => (o.id === updatedOffer.id ? updatedOffer : o)),
    });
  };

  const handleHireAgent = (tier: PersonalAgentTier) => {
    const res = hirePersonalAgent(save, tier);
    if (!res.ok) {
      sfx.playTap();
      setAgentNotice({ text: res.error || 'ไม่สามารถจ้างเอเย่นต์ได้', tone: 'rose' });
      return;
    }
    sfx.playSign();
    const def = getPersonalAgentDef(tier);
    setAgentNotice({
      text: `เซ็นสัญญาจ้าง ${def?.nameTh} เรียบร้อยแล้ว (ส่วนแบ่งค่าเหนื่อย ${def?.commissionPct}%)`,
      tone: 'emerald',
    });
    onUpdateSave(res.nextSave);
    pushFeedback({
      kind: 'transfer',
      title: `จ้าง ${def?.nameTh} สำเร็จ`,
      chips: [
        { label: `ค่านายหน้า ${def?.commissionPct}%`, tone: 'amber' },
        { label: `เจรจา +${def?.negotiationCeilingBoostPct}%`, tone: 'emerald' },
      ],
    });
  };

  const handleDismissAgent = () => {
    if (!save.personalAgent) return;
    sfx.playTap();
    const prevName = save.personalAgent.nameTh;
    onUpdateSave(dismissPersonalAgent(save));
    setAgentNotice({
      text: `ยกเลิกสัญญากับ ${prevName} แล้ว (ไม่มีการหักส่วนแบ่งค่าเหนื่อย)`,
      tone: 'emerald',
    });
  };

  const handleRequestClubRenewal = () => {
    sfx.playTap();
    const res = createCurrentClubRenewalOffer(save);
    onUpdateSave(res.nextSave);
    setNegotiatingOfferId(res.offer.id);
    setProposal({
      wageWeekly: res.offer.wageWeekly,
      appearanceBonus: res.offer.appearanceBonus,
      goalBonus: res.offer.goalBonus,
      contractYears: res.offer.contractYears,
      role: res.offer.role,
      releaseClause: res.offer.releaseClause,
    });
  };

  const handleAcceptOffer = (offer: TransferOffer) => {
    if (!offer.workPermit.eligible || offer.negotiationStatus === 'walked_away') return;
    sfx.playSign();
    const wasFreeAgent = isFreeAgent;
    const nextSave = acceptTransferOffer(save, offer);
    const newClub = getClubById(nextSave.contract.clubId);
    const newLeague = getLeagueById(nextSave.contract.leagueId);
    setNegotiatingOfferId(null);
    setWorldContinent(newLeague.continent);
    setSelectedLeagueId(newLeague.id);
    if (wasFreeAgent) {
      setActiveTab('matchday');
    }
    onUpdateSave(nextSave);
    pushFeedback({
      kind: 'transfer',
      title: offer.isRenewal
        ? `ต่อสัญญากับ ${newClub.name} สำเร็จ!`
        : wasFreeAgent
        ? `เซ็นสัญญาอาชีพฉบับแรกกับ ${newClub.name}!`
        : `ย้ายร่วมทีม ${newClub.name} สำเร็จ!`,
      chips: [
        { label: newLeague.name, tone: 'emerald' },
        { label: `€${offer.wageWeekly.toLocaleString()}/สัปดาห์`, tone: 'gold' },
        { label: getSquadRoleLabelTh(offer.role), tone: 'sky' },
      ],
    });
    maybeCelebrateMilestonesAndMarket(save, nextSave);
  };

  const handleRejectOffer = (offerId: string) => {
    sfx.playTap();
    if (negotiatingOfferId === offerId) setNegotiatingOfferId(null);
    onUpdateSave({
      ...save,
      pendingOffers: save.pendingOffers.filter((o) => o.id !== offerId),
    });
  };

  const handleRequestOfferFromRumor = (rumorId: string) => {
    sfx.playTap();
    const { nextSave, offer, blockedReason } = convertRumorToOffer(save, rumorId);
    if (!offer) {
      setMarketNotice({
        text: blockedReason || 'ยังไม่สามารถยื่นข้อเสนอทางการได้ในขณะนี้',
        tone: 'amber',
      });
      return;
    }
    onUpdateSave(nextSave);
    setMarketNotice(null);
    const club = getClubById(offer.clubId);
    pushFeedback({
      kind: 'transfer',
      title: `ได้รับ${offer.offerType === 'loan' ? 'ข้อเสนอยืมตัว' : 'ข้อเสนอ'}จาก ${club.name}`,
      chips: [
        { label: `€${offer.wageWeekly.toLocaleString()}/สัปดาห์`, tone: 'gold' },
        { label: offer.offerType === 'loan' ? 'ยืมตัว 1 ปี' : offer.role, tone: 'sky' },
      ],
    });
  };

  const handleCheckTransferMarket = () => {
    sfx.playTap();
    const res = checkTransferMarketNow(save);
    onUpdateSave(res.nextSave);
    setMarketNotice({
      text: res.statusMessage,
      tone: res.spawnedOffers.length > 0 ? 'emerald' : 'amber',
    });
    if (res.spawnedOffers.length > 0) {
      const lead = res.spawnedOffers[0];
      pushFeedback({
        kind: 'transfer',
        title: `ข้อเสนอใหม่จาก ${getClubById(lead.clubId).name}!`,
        chips: [
          { label: `€${lead.wageWeekly.toLocaleString()}/สัปดาห์`, tone: 'gold' },
          { label: lead.offerType === 'loan' ? 'ยืมตัว 1 ปี' : lead.role, tone: 'sky' },
        ],
      });
    }
  };

  const handleDismissRumor = (rumorId: string) => {
    sfx.playTap();
    onUpdateSave(dismissTransferRumor(save, rumorId));
  };

  const handleSignSponsor = (
    brandId: string,
    replaceExisting: boolean,
    replaceBrandId?: string
  ): { ok: true; message: string } | { ok: false; error: string } => {
    const res = signSponsorContract(save, brandId, { replaceExisting, replaceBrandId });
    if (!res.ok) {
      sfx.playTap();
      return { ok: false, error: res.error };
    }
    sfx.playSign();
    onUpdateSave(res.nextSave);
    pushFeedback({
      kind: 'sponsor',
      title: res.replacedBrand
        ? `เปลี่ยนสปอนเซอร์เป็น ${res.brand.name}`
        : `เซ็นสัญญาสปอนเซอร์ ${res.brand.name}!`,
      chips: [
        { label: `+€${res.brand.weeklyRetainer.toLocaleString()}/สัปดาห์`, tone: 'gold' },
        ...(res.brand.weeklyRepGain > 0
          ? [{ label: `+${res.brand.weeklyRepGain} ชื่อเสียง/W`, tone: 'amber' as const }]
          : []),
        { label: res.brand.categoryLabelTh, tone: 'emerald' },
      ],
    });
    return {
      ok: true,
      message: res.replacedBrand
        ? `สลับจาก ${res.replacedBrand.name} มาเซ็นสัญญากับ ${res.brand.name} เรียบร้อยแล้ว`
        : `เซ็นสัญญาสปอนเซอร์กับ ${res.brand.name} เรียบร้อยแล้ว!`,
    };
  };

  const handleTerminateSponsor = (
    brandId: string
  ): { ok: true; message: string } | { ok: false; error: string } => {
    const res = terminateSponsorContract(save, brandId);
    if (!res.ok) {
      sfx.playTap();
      return { ok: false, error: res.error };
    }
    sfx.playTap();
    onUpdateSave(res.nextSave);
    pushFeedback({
      kind: 'sponsor',
      title: `ยกเลิกสัญญากับ ${res.brand.name}`,
      chips: [{ label: res.brand.categoryLabelTh, tone: 'amber' }],
    });
    return {
      ok: true,
      message: `ยกเลิกสัญญาสปอนเซอร์กับ ${res.brand.name} เรียบร้อยแล้ว`,
    };
  };

  const handleApplyToClub = (club: Club) => {
    sfx.playTap();
    const res = requestScoutWatchOrDirectOffer(save, club);
    onUpdateSave(res.nextSave);
    setWorldNotice(res.message);
  };

  const handleExportSave = () => {
    sfx.playTap();
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pitchpro_${player.name.toLowerCase().replace(/\s+/g, '_')}_s${save.season}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as CareerSave;
        if (parsed && parsed.player && parsed.contract) {
          sfx.playSign();
          onUpdateSave(migrateSave(parsed));
        }
      } catch {
        // Ignore bad JSON
      }
    };
    reader.readAsText(file);
  };

  const trainingProjection = useMemo(() => {
    const staffSummary = getPersonalStaffSummary(player);
    const longevitySummary = getLongevitySummary(player);
    return getTrainingProjection(
      player.fatigue,
      effectiveTrainingFocus,
      effectiveTrainingIntensity,
      {
        injuryShieldActive: player.injuryShieldActive,
        trainingBoostActive: player.trainingBoostActive,
        staffFatigueReduction: staffSummary.trainingFatigueReduction,
        staffInjuryReductionPct: staffSummary.trainingInjuryReductionPct,
        playerAge: player.age,
        chronicInjuryReductionPct: longevitySummary.chronicInjuryReductionPct,
      }
    );
  }, [
    player,
    effectiveTrainingFocus,
    effectiveTrainingIntensity,
  ]);
  const projectedTrainingFatigueDelta = trainingProjection.fatigueDelta;
  const projectedTrainingInjuryRisk = trainingProjection.injuryRisk;

  const displayedLeague = getLeagueById(selectedLeagueId);
  const continentLeagues = useMemo(
    () =>
      LEAGUES.filter(
        (l) => l.continent === worldContinent && (worldTierFilter === 'all' || l.tier === worldTierFilter)
      ),
    [worldContinent, worldTierFilter]
  );

  const displayedStandings = useMemo(
    () => normalizeLeagueStandings(displayedLeague.id, save.standingsByLeague[displayedLeague.id]),
    [displayedLeague.id, save.standingsByLeague]
  );

  const uniquePendingOffers = useMemo(() => {
    const seen = new Set<string>();
    return save.pendingOffers.filter((offer) => {
      const cid = resolveClubId(offer.clubId);
      const isRenewal = Boolean(offer.isRenewal && cid === currentClub.id);
      const key = isRenewal ? `renewal_${cid}` : cid;
      if (seen.has(key) || (!isRenewal && cid === currentClub.id)) return false;
      seen.add(key);
      return true;
    });
  }, [save.pendingOffers, currentClub.id]);

  const activeRumors = useMemo(() => {
    const seen = new Set<string>();
    return (save.transferRumors || []).filter((rumor) => {
      const cid = resolveClubId(rumor.clubId);
      if (seen.has(cid) || cid === currentClub.id) return false;
      seen.add(cid);
      return true;
    });
  }, [save.transferRumors, currentClub.id]);

  const transferWindowStatus = useMemo(() => getTransferWindowStatus(save), [save]);
  const recentMatchForm = useMemo(() => getRecentMatchForm(save), [save]);

  const unlockedMilestonesCount = (save.unlockedMilestones || []).length;

  const interestedClubsInWorld = useMemo(() => {
    return getClubsInLeague(displayedLeague.id).map((club) => {
      const wp = evaluateWorkPermit(
        player.nationalityCode,
        player.ovr,
        contract.leagueId,
        displayedLeague,
        club.foreignSlotsUsed,
        save.personalAgent?.tier
      );
      const eligibility = evaluateClubTransferEligibility(save, club, displayedLeague);
      const estimatedRole: SquadRole =
        player.ovr >= club.prestige + 4
          ? 'Key Player'
          : player.ovr >= club.prestige
          ? 'Starter'
          : player.ovr >= club.prestige - 5
          ? 'Rotation'
          : 'Reserve';
      const startingChance = calculateStartingChance(player.ovr, club.prestige, estimatedRole, 75);
      return {
        club,
        wp,
        interested: eligibility.eligible,
        blockReason: eligibility.blockReason,
        startingChance,
        estimatedRole,
      };
    });
  }, [save, displayedLeague, player.nationalityCode, player.ovr, contract.leagueId]);

  const negotiatingOffer = useMemo(
    () => uniquePendingOffers.find((o) => o.id === negotiatingOfferId) || null,
    [uniquePendingOffers, negotiatingOfferId]
  );

  return (
    <div className="min-h-screen bg-[#0B1117] text-slate-100 flex flex-col">
      {/* Compact Top HUD Header */}
      <header className="sticky top-0 z-30 bg-[#0E151D]/95 backdrop-blur-md border-b border-slate-800 px-3 sm:px-8 py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand + Player Identity */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={onBackToTitle}
              className="min-h-[44px] flex items-center font-display text-lg sm:text-xl font-extrabold tracking-wide text-white hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              PITCHPRO
            </button>
            <span className="text-slate-600" aria-hidden="true">
              /
            </span>
            <div className="truncate text-xs sm:text-sm text-slate-300 min-w-0 flex items-center gap-1.5">
              {player.isClubCaptain && (
                <CaptainArmbandBadge size={16} className="shrink-0" />
              )}
              <span className="font-semibold text-white truncate">{player.name}</span>
              <span className="text-slate-400 hidden sm:inline-flex items-center gap-1.5">
                <span>·</span>
                {isFreeAgent ? (
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                    ไร้สังกัด · {preSeasonWeek < 0 ? `ปรีซีซั่น W${preSeasonWeek}` : 'รอเซ็นสัญญา'}
                  </span>
                ) : (
                  <>
                    <ClubBadge club={currentClub} size={20} showCode={false} />
                    <span>
                      {currentClub.name} · S{save.season} W{save.week}/{save.totalWeeksInSeason}
                    </span>
                  </>
                )}
              </span>
              <span className="text-slate-400 sm:hidden font-mono-num">
                {isFreeAgent ? `· ${preSeasonWeek < 0 ? `W${preSeasonWeek}` : 'FA'}` : `· S${save.season} W${save.week}`}
              </span>
            </div>
          </div>

          {/* Primary Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
            {(
              [
                ['matchday', 'ลงสนาม & ฝึกซ้อม'],
                ['squad', 'รายชื่อทีม'],
                ['profile', 'ข้อมูลนักเตะ'],
                ['contract', 'สัญญา & ย้ายทีม'],
                ['world', 'ลีกทั่วโลก'],
              ] as [HubTab, string][]
            ).map(([tabKey, label]) => (
              <button
                key={tabKey}
                onClick={() => {
                  sfx.playTap();
                  setActiveTab(tabKey);
                }}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeTab === tabKey
                    ? 'text-emerald-400 border-emerald-400'
                    : 'text-slate-400 border-transparent hover:text-white'
                }`}
              >
                {label}
                {tabKey === 'contract' && (uniquePendingOffers.length > 0 || activeRumors.length > 0) && (
                  <span
                    className={`ml-1.5 font-mono-num text-xs ${
                      uniquePendingOffers.length > 0 ? 'text-amber-400' : 'text-sky-400'
                    }`}
                  >
                    ({uniquePendingOffers.length > 0 ? uniquePendingOffers.length : `${activeRumors.length} ข่าว`})
                  </span>
                )}
                {tabKey === 'world' && save.activeIntlCallup ? (
                  <span className="ml-1.5 font-mono-num text-[11px] text-amber-300 font-bold">
                    (ทีมชาติ)
                  </span>
                ) : tabKey === 'world' && save.pendingEuropeanMatch ? (
                  <span className="ml-1.5 font-mono-num text-[11px] text-sky-300 font-bold">
                    (ถ้วยยุโรป)
                  </span>
                ) : null}
              </button>
            ))}
          </nav>

          {/* Compact Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-3 text-xs text-slate-300 mr-2 font-mono-num">
              <span>OVR {player.ovr}</span>
              <span className="text-slate-600">·</span>
              <span className={player.fatigue > 70 ? 'text-amber-400' : 'text-slate-300'}>
                ล้า {player.fatigue}%
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-emerald-400">ขวัญ {player.morale}%</span>
            </div>

            <AudioControlButton />
            <button
              onClick={handleExportSave}
              title="ส่งออกเซฟ (JSON)"
              aria-label="ส่งออกเซฟ (JSON)"
              className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-800 text-slate-300 cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={() => importInputRef.current?.click()}
              title="นำเข้าเซฟ (JSON)"
              aria-label="นำเข้าเซฟ (JSON)"
              className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-800 text-slate-300 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              onClick={() => setShowResetConfirm(true)}
              aria-label="เริ่มอาชีพใหม่"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 rounded-lg bg-[#16202A] hover:bg-rose-950/60 border border-slate-800 hover:border-rose-700/60 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">เริ่มใหม่</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content (full-bleed Game Stage on matchday; structured container on secondary tabs) */}
      <main
        className={
          activeTab === 'matchday'
            ? 'relative flex-1 flex flex-col overflow-x-hidden pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-0'
            : 'flex-1 max-w-7xl w-full mx-auto px-3 sm:px-8 py-2 sm:py-3 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-4'
        }
      >
        {/* TAB 1: MATCHDAY & TRAINING (Modern Broadcast Hero-Stage Lobby) */}
        {activeTab === 'matchday' && (() => {
          const intlCamp = save.activeIntlCallup;
          const activeIntlFixture =
            intlCamp?.status === 'accepted'
              ? intlCamp.fixtures[intlCamp.currentFixtureIndex] ?? null
              : null;
          const isIntlStage = Boolean(intlCamp && activeIntlFixture && player.injuryWeeks === 0);
          const pendingEuro = save.pendingEuropeanMatch ?? null;
          const isEuroStage = !isIntlStage && Boolean(pendingEuro && player.injuryWeeks === 0);
          const euroOpp = pendingEuro ? getClubById(pendingEuro.opponentClubId) : null;
          const homeClub =
            isIntlStage && intlCamp
              ? getClubById(`nt_${intlCamp.countryCode}`)
              : isEuroStage && pendingEuro && euroOpp
              ? pendingEuro.isHome
                ? currentClub
                : euroOpp
              : isNextHome
              ? currentClub
              : nextOpponent;
          const awayClub =
            isIntlStage && activeIntlFixture
              ? getClubById(`nt_${activeIntlFixture.opponentCountryCode}`)
              : isEuroStage && pendingEuro && euroOpp
              ? pendingEuro.isHome
                ? euroOpp
                : currentClub
              : isNextHome
              ? nextOpponent
              : currentClub;
          const activeTrainingOpt =
            TRAINING_OPTIONS.find((opt) => opt.id === effectiveTrainingFocus) ?? TRAINING_OPTIONS[0];
          const intensityLabel =
            effectiveTrainingIntensity === 'light'
              ? 'เบา'
              : effectiveTrainingIntensity === 'intense'
              ? 'หนัก'
              : 'ปกติ';

          const displayCardClub =
            isIntlStage && intlCamp ? getClubById(`nt_${intlCamp.countryCode}`) : currentClub;
          const ntKitColors =
            isIntlStage && intlCamp ? getNationalTeamColors(intlCamp.countryCode) : null;
          const displayCardPlayer: PlayerProfile =
            isIntlStage && ntKitColors
              ? {
                  ...player,
                  avatar: {
                    ...player.avatar,
                    kitPrimary: ntKitColors.primary,
                    kitSecondary: ntKitColors.secondary,
                    kitPattern: 'solid',
                  },
                }
              : player;
          const isBigMatchBanner =
            !isIntlStage && !isEuroStage && Boolean(nextMatchSpotlight);

          return (
            <>
              {/* Full-Screen Stadium Spotlight Backdrop */}
              <StadiumHeroBackdrop
                homeColor={isEuroStage ? '#1D4ED8' : homeClub.primaryColor}
                awayColor={isEuroStage ? '#F59E0B' : awayClub.primaryColor}
                isSpotlight={Boolean(nextMatchSpotlight) || isIntlStage || isEuroStage}
                theme={isBigMatchBanner ? 'derby' : 'default'}
              />
              <div
                className="absolute inset-0 bg-gradient-to-b from-[#060B12]/58 via-[#071019]/18 to-[#050A10]/76 pointer-events-none"
                aria-hidden="true"
              />

              {/* 3-Zone Hero-Stage Lobby */}
              <div className="relative z-10 flex-1 max-w-[1400px] w-full mx-auto px-3 sm:px-6 xl:px-8 py-2.5 sm:py-3.5 flex flex-col justify-center">
                <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)_300px] xl:grid-cols-[330px_minmax(0,1fr)_345px] gap-4 xl:gap-5 items-stretch">
                  {/* ZONE 1 (Left): Hero Player Showcase Card */}
                  <HeroLobbyPlayerCard
                    player={displayCardPlayer}
                    club={displayCardClub}
                    nationality={nationality}
                    avgRating={avgRating}
                    isIntlActive={isIntlStage}
                    intlTeamName={intlCamp?.teamNameTh}
                    onInspectProfile={() => {
                      sfx.playTap();
                      setActiveTab('profile');
                    }}
                  />

                  {/* ZONE 2 (Center): Broadcast Match Stage + Compact 2-Tile Bottom Dock */}
                  <div className="flex flex-col justify-between gap-3 min-w-0">
                    {/* Pending End-of-Season Awards Ceremony Banner */}
                    {save.pendingAwardsCeremony && !save.pendingAwardsCeremony.claimed && (
                      <section className="rounded-xl border border-amber-300/80 bg-gradient-to-r from-[#241A06]/95 via-[#171B24]/92 to-[#0F1722]/92 backdrop-blur-md px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-[0_12px_30px_rgba(251,191,36,0.24)]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-amber-300 truncate">
                              พิธีประกาศรางวัลจบฤดูกาลที่ {save.pendingAwardsCeremony.season} &amp; Ballon d’Or!
                            </div>
                            <div className="text-[11px] text-slate-200 truncate">
                              {save.pendingAwardsCeremony.userWonAwardIds.length > 0
                                ? `คุณได้รับ ${save.pendingAwardsCeremony.userWonAwardIds.length} รางวัล · กดเพื่อรับถ้วยและโบนัสมูลค่าตลาด`
                                : `ตรวจผลรางวัลดาวซัลโว MVP ลีก และ 10 อันดับ Ballon d’Or`}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.playTap();
                            setShowAwardsModal(true);
                          }}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer whitespace-nowrap shrink-0"
                        >
                          เปิดงานประกาศรางวัล
                        </button>
                      </section>
                    )}

                    {/* Pending National Team Call-up Banner */}
                    {intlCamp && intlCamp.status === 'pending' && (
                      <section className="rounded-xl border border-amber-400/75 bg-gradient-to-r from-[#1A2618]/92 via-[#181B12]/92 to-[#141C24]/92 backdrop-blur-md px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-[0_12px_28px_rgba(245,158,11,0.22)]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Flag className="w-4 h-4 text-amber-300 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-amber-300 truncate">
                              ติดโผรายชื่อทีมชาติ! · {intlCamp.teamNameTh}
                            </div>
                            <div className="text-[11px] text-slate-200 truncate">
                              {intlCamp.tournamentNameTh} ({intlCamp.fixtures.length} นัด)
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.playTap();
                            setShowIntlModal(true);
                          }}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer whitespace-nowrap shrink-0"
                        >
                          เปิดหมายเรียก
                        </button>
                      </section>
                    )}

                    {/* European Qualification Early-Season Notice */}
                    {save.europeanQualificationNote && save.week <= 4 && !isIntlStage && !isEuroStage && (
                      <section className="rounded-xl border border-sky-400/50 bg-gradient-to-r from-[#09193A]/90 via-[#0C214A]/85 to-[#0D1A2B]/90 backdrop-blur-md px-3.5 py-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <Star className="w-4 h-4 text-amber-300 shrink-0" />
                          <span className="text-[11px] sm:text-xs font-semibold text-sky-100 truncate">
                            {save.europeanQualificationNote}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.playTap();
                            setActiveTab('world');
                            setWorldSubTab('europe');
                          }}
                          className="text-[11px] font-bold text-amber-300 hover:text-amber-200 underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          ดูสายถ้วยยุโรป
                        </button>
                      </section>
                    )}

                    {isFreeAgent ? (
                      <section className="relative overflow-hidden rounded-2xl border border-emerald-400/45 bg-[#09131E]/88 backdrop-blur-md p-4 xl:p-5 flex-1 flex flex-col justify-between gap-4 shadow-[0_22px_54px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)]">
                        {preSeasonWeek < 0 ? (
                          <>
                            {/* Pre-Season Header & 4-Step Timeline */}
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/50 text-amber-300 font-mono-num text-xs font-extrabold shrink-0">
                                    FREE AGENT · ปรีซีซั่น W{preSeasonWeek}
                                  </span>
                                  <span className="text-xs sm:text-sm font-bold text-white truncate">
                                    แคมป์นักเตะไร้สังกัดก่อนเปิดฤดูกาล
                                  </span>
                                </div>
                                <span
                                  className={`text-[11px] font-bold shrink-0 ${
                                    save.preSeasonRoutineDoneThisWeek
                                      ? 'text-emerald-300'
                                      : 'text-amber-300'
                                  }`}
                                >
                                  {save.preSeasonRoutineDoneThisWeek
                                    ? 'ทำภารกิจสัปดาห์นี้แล้ว'
                                    : 'เลือกกิจกรรม 1 อย่างประจำสัปดาห์'}
                                </span>
                              </div>

                              {/* 4-Step Timeline */}
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                {[
                                  { week: -3, label: 'W-3 · เรียกความฟิต' },
                                  { week: -2, label: 'W-2 · โชว์ฟอร์มคัดตัว' },
                                  { week: -1, label: 'W-1 · สัปดาห์สุดท้าย' },
                                  { week: 0, label: 'เปิดลีก · ข้อเสนอเข้า' },
                                ].map((step) => {
                                  const isCurrent = preSeasonWeek === step.week;
                                  const isDone = preSeasonWeek > step.week;
                                  return (
                                    <div
                                      key={step.week}
                                      className={`rounded-lg border px-2 py-1.5 text-center text-[10px] sm:text-[11px] font-bold transition-colors ${
                                        isCurrent
                                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                          : isDone
                                          ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-400'
                                          : 'bg-[#0C1722] border-slate-800 text-slate-500'
                                      }`}
                                    >
                                      {step.label}
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Match Sharpness & Scout Score Meters */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div className="rounded-xl bg-[#0C1722]/90 border border-slate-800 p-3 space-y-1.5">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-300 font-semibold">
                                      ความพร้อมก่อนเปิดลีก (Sharpness)
                                    </span>
                                    <span className="font-mono-num font-black text-emerald-400">
                                      {Math.round(player.matchSharpness ?? 42)}%
                                    </span>
                                  </div>
                                  <div className="h-2 bg-[#070D14] rounded-full overflow-hidden border border-slate-800">
                                    <div
                                      className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all"
                                      style={{
                                        width: `${Math.min(100, Math.max(6, Math.round(player.matchSharpness ?? 42)))}%`,
                                      }}
                                    />
                                  </div>
                                </div>

                                <div className="rounded-xl bg-[#0C1722]/90 border border-slate-800 p-3 space-y-1.5">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-300 font-semibold">
                                      ความเข้าตาแมวมอง (Scout Score)
                                    </span>
                                    <span className="font-mono-num font-black text-amber-300">
                                      {save.preSeasonStats?.scoutScore ?? 45}/100
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono-num">
                                    <span>
                                      คัดตัว {save.preSeasonStats?.matchesPlayed ?? 0} นัด ·{' '}
                                      {save.preSeasonStats?.goals ?? 0}G {save.preSeasonStats?.assists ?? 0}A
                                    </span>
                                    <span>
                                      ซ้อม {save.preSeasonStats?.trainingsDone ?? 0} · เอเย่นต์{' '}
                                      {save.preSeasonStats?.agentMeetings ?? 0}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Pre-Season Trial Matches & Weekly Routines */}
                            <div className="space-y-2.5">
                              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                                <button
                                  type="button"
                                  disabled={
                                    Boolean(save.preSeasonRoutineDoneThisWeek) ||
                                    isSimulating ||
                                    Boolean(activeLiveMatch)
                                  }
                                  onClick={handlePlayPreSeasonTrial}
                                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-black text-xs sm:text-sm shadow-[0_10px_24px_rgba(16,185,129,0.32)] transition-all cursor-pointer"
                                >
                                  <Play className="w-4 h-4 fill-current shrink-0" />
                                  <span>ลงเตะแมตช์คัดตัว / อุ่นเครื่องโชว์ฟอร์ม (2D Live)</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    Boolean(save.preSeasonRoutineDoneThisWeek) ||
                                    isSimulating ||
                                    Boolean(activeLiveMatch)
                                  }
                                  onClick={handleQuickSimPreSeasonTrial}
                                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0D1926] hover:bg-[#15273B] disabled:opacity-45 disabled:cursor-not-allowed border border-emerald-400/45 text-emerald-200 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  จำลองแมตช์คัดตัวเร็ว
                                </button>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <button
                                  type="button"
                                  disabled={Boolean(save.preSeasonRoutineDoneThisWeek)}
                                  onClick={() => handlePreSeasonRoutine('fitness_drill')}
                                  className="rounded-xl bg-[#0C1722] hover:bg-[#132333] disabled:opacity-45 disabled:cursor-not-allowed border border-slate-700/80 hover:border-emerald-400/60 p-3 text-left transition-colors cursor-pointer space-y-1"
                                >
                                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                                    <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                                    <span>ฝึกซ้อมเรียกความฟิต</span>
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    +Sharpness มาก · ลุ้นเพิ่ม Pace/Physical &amp; คะแนนแมวมอง
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  disabled={Boolean(save.preSeasonRoutineDoneThisWeek)}
                                  onClick={() => handlePreSeasonRoutine('agent_meeting')}
                                  className="rounded-xl bg-[#0C1722] hover:bg-[#132333] disabled:opacity-45 disabled:cursor-not-allowed border border-slate-700/80 hover:border-amber-400/60 p-3 text-left transition-colors cursor-pointer space-y-1"
                                >
                                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                                    <UserCheck className="w-3.5 h-3.5 shrink-0" />
                                    <span>พบเอเย่นต์ &amp; ส่งโปรไฟล์</span>
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    +คะแนนแมวมองสูง · เพิ่มโอกาสได้ค่าเหนื่อย &amp; บทบาท Rotation
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  disabled={Boolean(save.preSeasonRoutineDoneThisWeek)}
                                  onClick={() => handlePreSeasonRoutine('recovery')}
                                  className="rounded-xl bg-[#0C1722] hover:bg-[#132333] disabled:opacity-45 disabled:cursor-not-allowed border border-slate-700/80 hover:border-sky-400/60 p-3 text-left transition-colors cursor-pointer space-y-1"
                                >
                                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-300">
                                    <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                                    <span>พักผ่อนฟื้นฟูร่างกาย</span>
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    ลดความล้า -28% · เพิ่มขวัญกำลังใจ &amp; Sharpness +5%
                                  </div>
                                </button>
                              </div>

                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                                <span className="text-[11px] text-slate-300">
                                  {save.preSeasonRoutineDoneThisWeek
                                    ? 'ทำกิจกรรมสัปดาห์นี้แล้ว กดจบสัปดาห์เพื่อเดินหน้าสู่สัปดาห์ถัดไป'
                                    : 'ทำกิจกรรมได้สัปดาห์ละ 1 อย่าง (หรือกดข้ามสัปดาห์ได้ทันที)'}
                                </span>
                                <button
                                  type="button"
                                  onClick={handleAdvancePreSeasonWeek}
                                  className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  {preSeasonWeek === -1
                                    ? 'จบปรีซีซั่น · รับข้อเสนอสัญญาอาชีพ'
                                    : `จบสัปดาห์ W${preSeasonWeek} → W${preSeasonWeek + 1}`}
                                </button>
                              </div>
                            </div>
                          </>
                        ) : (
                          /* Pre-Season Finished (W0): First Pro Contract Offers */
                          <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                              <div>
                                <div className="text-[11px] font-mono-num font-bold text-emerald-400 uppercase tracking-wider">
                                  PRE-SEASON COMPLETE · FIRST CONTRACT OFFERS
                                </div>
                                <h2 className="text-base sm:text-lg font-extrabold text-white mt-0.5">
                                  จบปรีซีซั่น 3 สัปดาห์ · ข้อเสนอสัญญาอาชีพฉบับแรก ({uniquePendingOffers.length} สโมสร)
                                </h2>
                                <p className="text-xs text-slate-300 mt-0.5">
                                  สโมสรระดับลีกรองและทีมหนีตกชั้นประเมินฟอร์มของคุณ (Scout {save.preSeasonStats?.scoutScore ?? 45}/100 · Sharpness{' '}
                                  {Math.round(player.matchSharpness ?? 50)}%) และพร้อมให้โอกาสพิสูจน์ตัวเองจากบทบาทตัวสำรอง/หมุนเวียน
                                </p>
                              </div>
                            </div>

                            {uniquePendingOffers.length === 0 ? (
                              <div className="rounded-xl bg-[#0C1722] border border-slate-800 p-4 text-center space-y-3">
                                <div className="text-xs text-slate-300">
                                  ยังไม่มีข้อเสนอที่รอตัดสินใจ กดรับข้อเสนอใหม่หรือไปที่หน้าสัญญา
                                </div>
                                <div className="flex justify-center gap-2">
                                  <button
                                    type="button"
                                    onClick={handleAdvancePreSeasonWeek}
                                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                                  >
                                    เรียกดูข้อเสนอจากแมวมองอีกครั้ง
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab('contract')}
                                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#16202A] border border-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                                  >
                                    ไปหน้าสัญญา
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {uniquePendingOffers.map((offer) => {
                                  const offerClub = getClubById(offer.clubId);
                                  const offerLeague = getLeagueById(offer.leagueId);
                                  const offerCountry = getCountryByCode(offerLeague.countryCode);
                                  return (
                                    <div
                                      key={offer.id}
                                      className="rounded-xl bg-[#0C1722] border border-emerald-500/40 p-3.5 space-y-3 flex flex-col justify-between"
                                    >
                                      <div className="space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            <ClubBadge club={offerClub} size={38} />
                                            <div className="min-w-0">
                                              <div className="text-[11px] text-slate-400 truncate">
                                                {offerCountry.flag} {offerLeague.name} · Rep {offerClub.prestige}
                                              </div>
                                              <div className="text-sm font-extrabold text-white truncate">
                                                {offerClub.name}
                                              </div>
                                            </div>
                                          </div>
                                          <span className="px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold shrink-0">
                                            {getSquadRoleLabelTh(offer.role)}
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-slate-300 leading-relaxed">
                                          {offer.pitchNote}
                                        </p>
                                        <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
                                          <div className="rounded-lg bg-[#09121B] border border-slate-800 px-2.5 py-1.5">
                                            <span className="text-[10px] text-slate-400 block font-sans">ค่าเหนื่อย</span>
                                            <strong className="text-emerald-400">
                                              €{offer.wageWeekly.toLocaleString()}/สัปดาห์
                                            </strong>
                                          </div>
                                          <div className="rounded-lg bg-[#09121B] border border-slate-800 px-2.5 py-1.5">
                                            <span className="text-[10px] text-slate-400 block font-sans">ระยะเวลา</span>
                                            <strong className="text-white">{offer.contractYears} ปี</strong>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2 pt-1">
                                        <button
                                          type="button"
                                          onClick={() => handleAcceptOffer(offer)}
                                          className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-colors cursor-pointer"
                                        >
                                          ตกลงเซ็นสัญญา
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleOpenNegotiation(offer)}
                                          className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                                        >
                                          เจรจาต่อรอง
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </section>
                    ) : (
                    /* Broadcast Match Banner Card */
                    <section
                      className={`relative overflow-hidden rounded-2xl border backdrop-blur-md p-4 xl:p-5 flex-1 flex flex-col justify-between gap-3.5 ${
                        isIntlStage
                          ? 'bg-[#09131E]/74 border-amber-400/65 shadow-[0_22px_54px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)]'
                          : isEuroStage
                          ? 'bg-[#07112B]/84 border-sky-400/65 shadow-[0_24px_60px_rgba(30,64,175,0.35),inset_0_1px_0_rgba(251,191,36,0.2)]'
                          : isBigMatchBanner
                          ? 'bg-gradient-to-b from-[#2A0812]/88 via-[#190910]/86 to-[#0E070B]/92 border-amber-400/80 shadow-[0_24px_64px_rgba(220,38,38,0.4),inset_0_1px_0_rgba(251,191,36,0.32)]'
                          : 'bg-[#09131E]/74 border-slate-500/45 shadow-[0_22px_54px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)]'
                      }`}
                    >
                      {/* Atmospheric Pre-Match Stadium Backdrop Layer */}
                      <div
                        className={`pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden ${
                          isBigMatchBanner ? 'opacity-50' : 'opacity-35'
                        }`}
                      >
                        {isEuroStage && pendingEuro ? (
                          <EuropeanNightBanner
                            variant={pendingEuro.competitionId}
                            className="h-44 rounded-none border-0"
                          />
                        ) : (
                          <PreMatchAtmosphereBanner
                            homeColor={homeClub.primaryColor}
                            awayColor={awayClub.primaryColor}
                            isSpotlight={Boolean(nextMatchSpotlight) || isIntlStage}
                            theme={isBigMatchBanner ? 'derby' : 'default'}
                            className="h-44 rounded-none border-0"
                          />
                        )}
                        <div
                          className={`absolute inset-0 bg-gradient-to-b from-transparent ${
                            isBigMatchBanner
                              ? 'via-[#1D080E]/55 to-[#12070B]'
                              : 'via-[#09131E]/60 to-[#09131E]'
                          }`}
                        />
                      </div>

                      {/* Broadcast League & Venue Strip */}
                      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                        <div className="flex items-center gap-2 min-w-0 text-slate-100 drop-shadow">
                          {isIntlStage && intlCamp && activeIntlFixture ? (
                            <>
                              <Flag className="w-4 h-4 text-amber-400 shrink-0" />
                              <span className="font-bold text-amber-200 truncate">
                                {intlCamp.tournamentNameTh}
                              </span>
                              <span className="text-slate-400" aria-hidden="true">·</span>
                              <span className="font-mono-num font-bold text-emerald-300 shrink-0">
                                {activeIntlFixture.roundLabel}
                              </span>
                            </>
                          ) : isEuroStage && pendingEuro ? (
                            <>
                              <Star className="w-4 h-4 text-amber-300 shrink-0" />
                              <span className="font-bold text-sky-200 truncate">
                                {pendingEuro.competitionNameTh}
                              </span>
                              <span className="text-slate-400" aria-hidden="true">·</span>
                              <span className="font-mono-num font-bold text-amber-300 shrink-0">
                                {pendingEuro.roundLabel}
                              </span>
                            </>
                          ) : (
                            <>
                              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                              <span className="font-bold truncate">{currentLeague.name}</span>
                              <span className="text-slate-400" aria-hidden="true">·</span>
                              <span className="font-mono-num font-bold text-emerald-300 shrink-0">
                                นัดที่ {save.week}/{save.totalWeeksInSeason}
                              </span>
                            </>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-slate-200 shrink-0 drop-shadow">
                          {isIntlStage && intlCamp
                            ? `ภารกิจทีมชาติ (${intlCamp.currentFixtureIndex + 1}/${intlCamp.fixtures.length})`
                            : isEuroStage && pendingEuro
                            ? pendingEuro.isHome
                              ? 'เกมยุโรปกลางสัปดาห์ · เจ้าบ้าน'
                              : 'เกมยุโรปกลางสัปดาห์ · ทีมเยือน'
                            : isNextHome
                            ? 'สนามเหย้า · เปิดบ้านรับมือ'
                            : 'เกมเยือน · ออกไปเยือน'}
                        </span>
                      </div>

                      {isIntlStage && intlCamp && activeIntlFixture ? (
                        <div className="relative z-10 overflow-hidden rounded-xl px-3 py-1.5 backdrop-blur-md border bg-amber-950/55 border-amber-400/60 text-amber-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span className="font-extrabold shrink-0">
                              ลงรับใช้ชาติ · {intlCamp.teamNameTh}
                            </span>
                            <span className="text-white/40 hidden sm:inline" aria-hidden="true">·</span>
                            <span className="text-[11px] opacity-90 truncate hidden sm:inline">
                              {intlCamp.tournamentSubtitle}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                sfx.playTap();
                                setActiveTab('world');
                                setWorldSubTab('intl');
                              }}
                              className="font-mono-num text-[11px] font-bold text-emerald-300 hover:text-emerald-200 underline cursor-pointer"
                            >
                              ตาราง &amp; สายแข่ง
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sfx.playTap();
                                setShowIntlModal(true);
                              }}
                              className="font-mono-num text-[11px] font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                            >
                              ดูตารางแคมป์
                            </button>
                          </div>
                        </div>
                      ) : isEuroStage && pendingEuro ? (
                        <div className="relative z-10 overflow-hidden rounded-xl px-3 py-1.5 backdrop-blur-md border bg-[#0B1E4A]/75 border-amber-400/60 text-sky-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <Star className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span className="font-extrabold shrink-0 text-amber-200">
                              European Night · {pendingEuro.roundLabel}
                            </span>
                            <span className="text-white/40 hidden sm:inline" aria-hidden="true">·</span>
                            <span className="text-[11px] opacity-90 truncate hidden sm:inline">
                              ชื่อเสียงทวีป +{pendingEuro.reputationBonus} · โบนัส +€{pendingEuro.bonusMoney.toLocaleString()}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              sfx.playTap();
                              setActiveTab('world');
                              setWorldSubTab('europe');
                            }}
                            className="font-mono-num text-[11px] font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer shrink-0"
                          >
                            ดูสายถ้วยยุโรป
                          </button>
                        </div>
                      ) : nextMatchSpotlight && (
                        <div className="relative z-10 overflow-hidden rounded-xl px-3 py-2 backdrop-blur-md border bg-gradient-to-r from-[#530A18]/92 via-[#7F1D1D]/80 to-[#451A03]/88 border-amber-400/75 text-amber-50 flex flex-wrap items-center justify-between gap-2 text-xs shadow-[0_8px_24px_rgba(220,38,38,0.3)]">
                          <div
                            className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-amber-200/24 to-transparent animate-card-sheen"
                            aria-hidden="true"
                          />
                          <div className="relative z-10 flex items-center gap-2 min-w-0 flex-wrap">
                            <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 bg-gradient-to-r from-red-600 to-amber-500 text-white font-black text-[10px] tracking-widest uppercase shadow-sm shrink-0">
                              <Flame className="w-3 h-3 fill-current shrink-0" />
                              {nextMatchSpotlight.badgeLabel ??
                                (nextMatchSpotlight.kind === 'derby' ? 'DERBY MATCH' : 'BIG MATCH')}
                            </span>
                            <span className="font-extrabold text-amber-200 truncate">
                              {nextMatchSpotlight.title}
                            </span>
                            <span className="text-amber-300/45 hidden sm:inline" aria-hidden="true">·</span>
                            <span className="text-[11px] text-amber-100/90 truncate hidden sm:inline">
                              เรตติ้ง 8.0+ รับชื่อเสียง &amp; ขวัญ x2
                            </span>
                          </div>
                          <span className="relative z-10 font-mono-num text-[11px] font-bold text-amber-300 shrink-0">
                            โบนัส +€{nextMatchSpotlight.moneyBonus.toLocaleString()}
                          </span>
                        </div>
                      )}

                      {/* Centerpiece Home vs Away Broadcast Matchup */}
                      <div className="relative z-10 flex items-center justify-between gap-3 sm:gap-5 py-1 sm:py-2">
                        {/* Home Club / National Team */}
                        <div className="flex-1 flex flex-col items-center text-center min-w-0 gap-2">
                          <div className="relative shrink-0">
                            <div
                              className="pointer-events-none absolute -inset-4 rounded-full opacity-40 blur-xl"
                              style={{ backgroundColor: homeClub.primaryColor }}
                            />
                            <div className="relative drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)]">
                              <ClubBadge club={homeClub} size={74} />
                            </div>
                          </div>
                          <div className="min-w-0 w-full">
                            <div className="text-[10px] font-mono-num font-bold uppercase tracking-wider text-slate-300">
                              {isIntlStage ? 'ทีมชาติ · ' : 'เหย้า · '}
                              {homeClub.prestige} OVR
                            </div>
                            <h2 className="text-sm sm:text-lg xl:text-xl font-extrabold text-white tracking-tight truncate drop-shadow">
                              {homeClub.name}
                            </h2>
                          </div>
                        </div>

                        {/* Dramatic VS & Tactical Matchup */}
                        <div className="flex flex-col items-center justify-center shrink-0 px-1 sm:px-2">
                          <div
                            className={`font-display text-2xl sm:text-4xl font-black italic tracking-widest leading-none ${
                              isBigMatchBanner
                                ? 'text-amber-300 drop-shadow-[0_4px_18px_rgba(239,68,68,0.7)]'
                                : 'text-amber-400 drop-shadow-[0_4px_14px_rgba(245,158,11,0.45)]'
                            }`}
                          >
                            VS
                          </div>
                          <div className="mt-1.5 font-mono-num text-[10px] sm:text-[11px] font-bold text-slate-300 whitespace-nowrap">
                            {isIntlStage
                              ? `${teamFormation} · 2D LIVE`
                              : isEuroStage && pendingEuro && euroOpp
                              ? `${pendingEuro.isHome ? teamFormation : getOpponentClubTactics(euroOpp).formation} · ${
                                  pendingEuro.isHome ? getOpponentClubTactics(euroOpp).formation : teamFormation
                                }`
                              : `${isNextHome ? teamFormation : nextOppTactics.formation} · ${
                                  isNextHome ? nextOppTactics.formation : teamFormation
                                }`}
                          </div>
                        </div>

                        {/* Away Club / Opponent Nation */}
                        <div className="flex-1 flex flex-col items-center text-center min-w-0 gap-2">
                          <div className="relative shrink-0">
                            <div
                              className="pointer-events-none absolute -inset-4 rounded-full opacity-40 blur-xl"
                              style={{ backgroundColor: awayClub.primaryColor }}
                            />
                            <div className="relative drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)]">
                              <ClubBadge club={awayClub} size={74} />
                            </div>
                          </div>
                          <div className="min-w-0 w-full">
                            <div className="text-[10px] font-mono-num font-bold uppercase tracking-wider text-slate-300">
                              {isIntlStage ? 'คู่แข่ง · ' : 'เยือน · '}
                              {awayClub.prestige} OVR
                            </div>
                            <h2 className="text-sm sm:text-lg xl:text-xl font-extrabold text-white tracking-tight truncate drop-shadow">
                              {awayClub.name}
                            </h2>
                          </div>
                        </div>
                      </div>

                      {/* Clean Unboxed Pre-Match Intel */}
                      <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-slate-200 border-t border-white/10 pt-2.5">
                        <span>
                          บทบาท:{' '}
                          <strong className="text-emerald-300 font-semibold">
                            #{player.avatar.squadNumber} {playerRoleFit.slot.roleTitleTh}
                          </strong>
                        </span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span>
                          ตัวจริง{' '}
                          <strong className="font-mono-num text-emerald-400">
                            {isIntlStage ? 92 : currentStartingChance}%
                          </strong>
                        </span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span>
                          เคมีทีม{' '}
                          <strong className="font-mono-num text-sky-300">
                            {teamChemistry.averageBond}%
                          </strong>{' '}
                          <span className="text-slate-300">({teamChemistry.chemistryLabel})</span>
                        </span>
                        {!isIntlStage && !isEuroStage && directRival && (
                          <>
                            <span className="text-slate-500 hidden sm:inline" aria-hidden="true">·</span>
                            <span className="hidden sm:inline">
                              คู่แข่ง{' '}
                              <strong className="text-amber-300 font-semibold">
                                {directRival.name}
                              </strong>{' '}
                              <span className="font-mono-num text-slate-300">
                                ({directRival.ovr})
                              </span>
                            </span>
                          </>
                        )}
                        {player.injuryWeeks > 0 && (
                          <>
                            <span className="text-slate-500" aria-hidden="true">·</span>
                            <span className="text-rose-400 font-bold">
                              พักฟื้นอีก {player.injuryWeeks} สัปดาห์
                            </span>
                          </>
                        )}
                        {player.nextMatchPressure && (
                          <>
                            <span className="text-slate-500" aria-hidden="true">·</span>
                            <span className="text-amber-300 font-bold">
                              แรงกดดันสื่อ (คำท้าทายก่อนเกม)
                            </span>
                          </>
                        )}
                        {player.nextMatchBenchRisk && (
                          <>
                            <span className="text-slate-500" aria-hidden="true">·</span>
                            <span className="text-rose-400 font-bold">
                              เสี่ยงโดนโค้ชดรอปสำรอง (ผลจากบทสัมภาษณ์)
                            </span>
                          </>
                        )}
                      </div>

                      {/* Pre-Match Manager Instruction Card */}
                      {!isIntlStage && player.injuryWeeks === 0 && (
                        <div className="relative z-10 rounded-xl border border-amber-400/35 bg-[#0A1624]/88 backdrop-blur-md px-3.5 py-2.5 flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <Target className="w-4 h-4 text-amber-400 shrink-0" />
                              <span className="font-bold text-amber-300 truncate">
                                คำสั่งโค้ช · {preMatchInstruction.titleTh}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 text-[11px]">
                              <span className="font-mono-num text-slate-300">
                                ไว้ใจโค้ช{' '}
                                <strong
                                  className={
                                    managerTrust >= 100
                                      ? 'text-amber-300'
                                      : managerTrust >= 58
                                      ? 'text-emerald-400'
                                      : managerTrust >= 38
                                      ? 'text-sky-300'
                                      : 'text-slate-200'
                                  }
                                >
                                  {managerTrust}/100
                                </strong>
                              </span>
                            </div>
                          </div>
                          <div className="text-[11px] sm:text-xs text-slate-200 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-semibold text-emerald-300">
                              {preMatchInstruction.conditionLabelTh}
                            </span>
                            <span className="text-slate-500 hidden sm:inline" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-slate-300">
                              {preMatchInstruction.managerReasonTh}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Read-Only Current Manager Tactics Display */}
                      {!isIntlStage && (
                        <div className="relative z-10 rounded-xl border border-sky-400/30 bg-[#0A1624]/85 backdrop-blur-md px-3.5 py-2.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1.5 font-bold text-sky-300">
                              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                              แท็กติกปัจจุบันของโค้ช (Current Manager Tactics)
                            </span>
                            <span className="font-mono-num text-[10px] font-bold text-slate-300">
                              AI โค้ชคุมแผนอัตโนมัติ · Read-Only
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                            <div className="rounded-lg bg-[#0D1A29] border border-slate-800/90 px-2.5 py-1.5">
                              <div className="text-[10px] text-slate-400">Formation</div>
                              <div className="font-mono-num font-extrabold text-emerald-300">
                                {teamFormation}
                              </div>
                            </div>
                            <div className="rounded-lg bg-[#0D1A29] border border-slate-800/90 px-2.5 py-1.5">
                              <div className="text-[10px] text-slate-400">Mentality</div>
                              <div className="font-bold text-white truncate">
                                {
                                  AI_TACTICS_DISPLAY_LABELS.mentality[
                                    preMatchAiTactics.plan.liveTactics.mentality
                                  ].labelTh
                                }
                              </div>
                            </div>
                            <div className="rounded-lg bg-[#0D1A29] border border-slate-800/90 px-2.5 py-1.5">
                              <div className="text-[10px] text-slate-400">Style</div>
                              <div className="font-bold text-amber-300 truncate">
                                {
                                  AI_TACTICS_DISPLAY_LABELS.passing[
                                    preMatchAiTactics.plan.liveTactics.passing
                                  ].labelTh
                                }
                              </div>
                            </div>
                            <div className="rounded-lg bg-[#0D1A29] border border-slate-800/90 px-2.5 py-1.5">
                              <div className="text-[10px] text-slate-400">Pressing</div>
                              <div className="font-bold text-sky-200 truncate">
                                {
                                  AI_TACTICS_DISPLAY_LABELS.pressing[
                                    preMatchAiTactics.plan.liveTactics.pressing ?? 'mid_block'
                                  ].labelTh
                                }
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 4-Tier Squad Role Progression Strip */}
                      {!isIntlStage && (
                        <div className="relative z-10">
                          <SquadRoleProgressionStrip
                            save={save}
                            startingChance={currentStartingChance}
                            rival={directRival}
                            compact
                          />
                        </div>
                      )}

                      {/* Primary Matchday CTA & 3-Button Sports Dock */}
                      <div className="relative z-10 space-y-2">
                        <button
                          type="button"
                          onClick={handleSimulateMatch}
                          disabled={isSimulating || Boolean(activeLiveMatch)}
                          className={`w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 rounded-xl active:translate-y-[1px] disabled:opacity-50 font-black text-sm sm:text-base transition-all text-center leading-tight sm:whitespace-nowrap cursor-pointer ${
                            isIntlStage
                              ? 'text-slate-950 bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 shadow-[0_12px_32px_rgba(245,158,11,0.42),inset_0_1px_0_rgba(255,255,255,0.52)]'
                              : isEuroStage
                              ? 'text-slate-950 bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 shadow-[0_12px_36px_rgba(251,191,36,0.45),inset_0_1px_0_rgba(255,255,255,0.55)]'
                              : isBigMatchBanner
                              ? 'text-white bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 hover:from-red-500 hover:via-rose-500 hover:to-amber-400 border border-amber-300/65 shadow-[0_12px_34px_rgba(220,38,38,0.48),inset_0_1px_0_rgba(255,255,255,0.28)]'
                              : 'text-slate-950 bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 shadow-[0_12px_32px_rgba(16,185,129,0.42),inset_0_1px_0_rgba(255,255,255,0.52)]'
                          }`}
                        >
                          <Play className="w-4 h-4 fill-current shrink-0" />
                          <span>
                            {player.injuryWeeks > 0
                              ? pendingEuro
                                ? 'ข้ามเกมยุโรปกลางสัปดาห์ (พักฟื้น)'
                                : 'ข้ามสัปดาห์ (พักฟื้น)'
                              : isIntlStage && activeIntlFixture
                              ? `ลงสนามในนามทีมชาติ (${activeIntlFixture.roundLabel})`
                              : intlCamp?.status === 'pending'
                              ? 'ตอบรับ/จัดการหมายเรียกทีมชาติ'
                              : isEuroStage && pendingEuro
                              ? `ลงสนามฟุตบอลยุโรปกลางสัปดาห์ (${pendingEuro.competitionNameTh})`
                              : 'ลงสนาม / จำลองการแข่งขัน'}
                          </span>
                        </button>

                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              sfx.playTap();
                              setShowTacticsModal(true);
                            }}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-2 rounded-xl bg-[#0D1926]/85 hover:bg-[#15273B] border border-slate-500/55 hover:border-emerald-400/70 text-[10px] sm:text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all whitespace-nowrap cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            <span className="truncate">แผนโค้ช ({teamFormation})</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              sfx.playTap();
                              setActiveTab('squad');
                            }}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-2 rounded-xl bg-[#0D1926]/85 hover:bg-[#15273B] border border-slate-500/55 hover:border-sky-400/70 text-[10px] sm:text-xs font-bold text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all whitespace-nowrap cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            <span>11 ตัวจริง</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              sfx.playTap();
                              setShopInitialCategory('equipment');
                              setShowShopModal(true);
                            }}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-2 rounded-xl bg-[#0D1926]/85 hover:bg-[#15273B] border border-amber-400/45 hover:border-amber-300 text-[10px] sm:text-xs font-bold text-amber-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all whitespace-nowrap cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span className="truncate font-mono-num">
                              <span className="hidden sm:inline font-sans">ไลฟ์สไตล์ · </span>€{save.bankBalance.toLocaleString()}
                            </span>
                          </button>
                        </div>
                      </div>
                    </section>
                    )}

                    {/* Compact Bottom 2-Tile Dock + Corner Transfer Alert */}
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <LastMatchCompactBar
                          lastMatch={save.lastMatch}
                          isSimulating={isSimulating}
                          hasPendingInterview={Boolean(
                            save.pendingInterview && !save.pendingInterview.outcome
                          )}
                          hasPendingInjury={hasPendingInjury}
                          onOpenInterview={() => {
                            sfx.playTap();
                            setShowInterviewModal(true);
                          }}
                          onOpenInjury={() => {
                            sfx.playTap();
                            setShowInjuryModal(true);
                          }}
                          onSkipPlayback={handleSkipPlayback}
                          onOpenReport={() => {
                            sfx.playTap();
                            setShowMatchReport(true);
                          }}
                          currentClub={currentClub}
                        />

                        {save.miniObjective && (
                          <MiniObjectiveStrip
                            objective={save.miniObjective}
                            completedCount={save.completedObjectivesCount ?? 0}
                          />
                        )}
                      </div>

                      {(uniquePendingOffers.length > 0 || activeRumors.length > 0) && (() => {
                        const leadOffer = uniquePendingOffers[0];
                        const leadRumor = activeRumors[0];
                        const targetClub = getClubById(leadOffer ? leadOffer.clubId : leadRumor.clubId);
                        return (
                          <section className="rounded-xl border border-amber-400/45 bg-[#12161E]/84 backdrop-blur-md px-3 py-1.5 flex items-center justify-between gap-2.5 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              {leadOffer ? (
                                <Briefcase className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              ) : (
                                <Newspaper className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                              )}
                              <ClubBadge club={targetClub} size={18} showCode={false} />
                              <span className="truncate text-[11px] text-slate-200">
                                {leadOffer ? (
                                  <>
                                    <strong className="text-amber-300">
                                      {leadOffer.offerType === 'loan' ? 'ข้อเสนอยืมตัว' : 'ข้อเสนอย้ายทีม'}
                                    </strong>{' '}
                                    · {targetClub.name}{' '}
                                    <span className="font-mono-num text-emerald-300">
                                      (€{leadOffer.wageWeekly.toLocaleString()}/wk)
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <strong className="text-sky-300">ข่าวลือย้ายทีม</strong> · {leadRumor.headline}
                                  </>
                                )}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                sfx.playTap();
                                setActiveTab('contract');
                              }}
                              className="min-h-[30px] px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              {leadOffer
                                ? `ดูข้อเสนอ (${uniquePendingOffers.length})`
                                : `ดูข่าวลือ (${activeRumors.length})`}
                            </button>
                          </section>
                        );
                      })()}
                    </div>
                  </div>

                  {/* ZONE 3 (Right): Compact Daily Life & Weekly Training Rail */}
                  <div className="flex flex-col justify-between gap-3">
                    {/* Action Card 1: Daily Off-Pitch Story */}
                    {weeklyEvents.length > 0 && (
                      <section className="group rounded-2xl border border-amber-400/35 hover:border-amber-300/65 bg-[#0C1621]/80 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.08)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col">
                        <div className="relative">
                          <OffPitchSceneArt
                            category={nextOffPitchEvent?.category}
                            sceneVariant={nextOffPitchEvent?.sceneVariant}
                            className="h-14 rounded-none border-0"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0C1621] via-[#0C1621]/35 to-transparent" />
                          <div className="absolute bottom-1.5 inset-x-3.5 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white drop-shadow">
                              <CalendarDays className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              ชีวิตประจำวันนอกสนาม
                            </span>
                            <span className="font-mono-num text-[11px] font-extrabold text-amber-300 drop-shadow">
                              {weeklyResolvedCount}/{weeklyEvents.length} วัน
                            </span>
                          </div>
                        </div>

                        <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <div className="grid grid-cols-5 gap-1.5">
                              {weeklyEvents.map((ev, idx) => (
                                <div
                                  key={ev.id}
                                  title={ev.title}
                                  className={`h-1.5 rounded-full transition-colors ${
                                    ev.outcome
                                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.45)]'
                                      : idx === weeklyResolvedCount
                                      ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                                      : 'bg-slate-700/80'
                                  }`}
                                />
                              ))}
                            </div>

                            <div>
                              <div className="text-[11px] text-slate-400">
                                {nextOffPitchEvent
                                  ? `${nextOffPitchEvent.dayLabel} · เหตุการณ์ถัดไป`
                                  : 'ดำเนินกิจวัตรครบทั้งสัปดาห์แล้ว'}
                              </div>
                              <div className="text-xs sm:text-sm font-bold text-white truncate">
                                {nextOffPitchEvent
                                  ? nextOffPitchEvent.title
                                  : 'ดูสรุปเหตุการณ์หรือเตรียมตัวลงแข่งได้ทันที'}
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-300">
                              <span>
                                เพื่อน{' '}
                                <strong className="font-mono-num text-sky-400">
                                  {player.teammateRelation ?? 40}
                                </strong>
                              </span>
                              <span>
                                ชื่อเสียง{' '}
                                <strong className="font-mono-num text-amber-400">
                                  {player.reputation ?? 10}
                                </strong>
                              </span>
                              <span>
                                ผจก.{' '}
                                <strong className="font-mono-num text-emerald-400">
                                  {managerRelation}
                                </strong>
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              sfx.playTap();
                              setShowOffPitchModal(true);
                            }}
                            className="w-full min-h-[38px] py-1.5 px-4 rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 active:translate-y-[1px] text-slate-950 font-extrabold text-xs sm:text-sm shadow-[0_6px_18px_rgba(245,158,11,0.28),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all cursor-pointer"
                          >
                            {nextOffPitchEvent ? 'ดำเนินวันต่อไป' : 'ดูสรุปเหตุการณ์สัปดาห์นี้'}
                          </button>
                        </div>
                      </section>
                    )}

                    {/* Action Card 2: Weekly Training Camp */}
                    <aside className="relative group rounded-2xl border border-emerald-400/35 hover:border-emerald-300/65 bg-[#0A1918]/80 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.08)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col">
                      {trainFlashKey > 0 && (
                        <div
                          key={trainFlashKey}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-transparent via-emerald-300/20 to-transparent animate-[card-sheen_0.65s_ease-out_1]"
                        />
                      )}
                      <div className="relative">
                        <TrainingPitchArt className="h-14 rounded-none border-0" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1918] via-[#0A1918]/35 to-transparent" />
                        <div className="absolute bottom-1.5 inset-x-3.5 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white drop-shadow">
                            <Dumbbell className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            สนามซ้อมประจำสัปดาห์
                          </span>
                          <span
                            className={`text-[11px] font-extrabold drop-shadow ${
                              player.trainedThisWeek ? 'text-slate-300' : 'text-emerald-300'
                            }`}
                          >
                            {player.trainedThisWeek ? 'ซ้อมแล้ว' : 'พร้อมซ้อม'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          {/* Smart Auto-Training Toggle & Program Summary */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                <span>โปรแกรมที่เลือก</span>
                                {autoTrainingEnabled && (
                                  <span className="text-emerald-300 font-semibold">· Auto</span>
                                )}
                              </div>
                              <div className="text-xs sm:text-sm font-bold text-white truncate">
                                {activeTrainingOpt.label} · ระดับ{intensityLabel}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {effectiveTrainingFocus !== 'recovery' ? (
                                <span className="font-mono-num text-base font-black text-emerald-400">
                                  {player.stats[effectiveTrainingFocus as keyof PlayerStats]}
                                </span>
                              ) : (
                                <HeartPulse className="w-4 h-4 text-emerald-400" />
                              )}
                              <button
                                type="button"
                                role="switch"
                                aria-checked={autoTrainingEnabled}
                                aria-label="เปิด-ปิดโหมดฝึกซ้อมอัตโนมัติ (Auto)"
                                onClick={handleToggleAutoTraining}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                                  autoTrainingEnabled
                                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                                    : 'bg-[#060D10]/90 border-slate-700 text-slate-300 hover:border-slate-500'
                                }`}
                              >
                                <Sparkles
                                  className={`w-3 h-3 ${
                                    autoTrainingEnabled ? 'text-emerald-300' : 'text-amber-400'
                                  }`}
                                />
                                <span>{autoTrainingEnabled ? 'Auto: เปิด' : 'Auto: ปิด'}</span>
                              </button>
                            </div>
                          </div>

                          {/* Fitness & Injury Risk Meter */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] text-slate-300">
                              <span>
                                ความล้า{' '}
                                <strong className="font-mono-num text-white">
                                  {projectedTrainingFatigueDelta <= 0
                                    ? `${projectedTrainingFatigueDelta}%`
                                    : `+${projectedTrainingFatigueDelta}%`}
                                </strong>
                                {(player.trainingBoostActive || player.injuryShieldActive) && (
                                  <span className="text-amber-300 font-semibold ml-1.5">
                                    · บัฟพร้อมใช้
                                  </span>
                                )}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <HeartPulse className="w-3 h-3 text-rose-400" />
                                เสี่ยงเจ็บ{' '}
                                <strong
                                  className={`font-mono-num ${
                                    projectedTrainingInjuryRisk >= 18
                                      ? 'text-rose-400'
                                      : projectedTrainingInjuryRisk >= 6
                                      ? 'text-amber-400'
                                      : 'text-emerald-400'
                                  }`}
                                >
                                  {projectedTrainingInjuryRisk}%
                                </strong>
                              </span>
                            </div>
                            <div className="h-1.5 bg-[#060D10] border border-slate-700/80 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full transition-all duration-300"
                                style={{ width: `${Math.max(8, 100 - player.fatigue)}%` }}
                              />
                            </div>
                          </div>

                          {/* Coach Advice (pre-training) or Outcome (post-training) */}
                          {trainingOutcome ? (
                            <div
                              className={`rounded-lg px-2.5 py-1.5 text-[11px] border leading-snug ${
                                trainingOutcome.injured
                                  ? 'bg-rose-950/60 border-rose-700 text-rose-200'
                                  : 'bg-emerald-950/50 border-emerald-700/70 text-emerald-200'
                              }`}
                            >
                              {trainingOutcome.message}
                            </div>
                          ) : (
                            <div
                              className={`rounded-lg px-2.5 py-1.5 text-[11px] border leading-snug ${
                                autoTrainingEnabled
                                  ? 'bg-emerald-950/45 border-emerald-600/45 text-emerald-200'
                                  : 'bg-[#060D10]/85 border-slate-800 text-slate-300'
                              }`}
                            >
                              {autoTrainingEnabled
                                ? smartTrainingPlan.coachMessage
                                : `แนะนำ: ${smartTrainingPlan.coachMessage.replace(
                                    'โค้ชจัดให้: ',
                                    ''
                                  )} (เสี่ยงเจ็บ ${smartTrainingPlan.projectedInjuryRisk}%)`}
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              sfx.playTap();
                              setShowTrainingModal(true);
                            }}
                            className="min-h-[38px] py-1.5 px-3 rounded-xl bg-[#0C1719]/90 hover:bg-[#14272A] border border-emerald-500/40 text-xs font-bold text-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            เลือกโปรแกรม
                          </button>

                          <button
                            type="button"
                            onClick={handleTrain}
                            disabled={player.trainedThisWeek || player.injuryWeeks > 0}
                            className="min-h-[38px] py-1.5 px-3 rounded-xl bg-gradient-to-b from-white to-slate-200 hover:from-white hover:to-white active:translate-y-[1px] disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] transition-all cursor-pointer whitespace-nowrap"
                          >
                            {player.injuryWeeks > 0
                              ? `พักฟื้น (${player.injuryWeeks}W)`
                              : player.trainedThisWeek
                              ? 'ซ้อมแล้ว'
                              : 'ซ้อมทันที'}
                          </button>
                        </div>
                      </div>
                    </aside>
                  </div>
                </div>
              </div>
            </>
          );
        })()}

        {/* TAB: SQUAD & STARTING XI */}
        {activeTab === 'squad' && (
          isFreeAgent ? (
            <section className="bg-[#131C24] border border-slate-800 rounded-2xl p-6 sm:p-10 text-center space-y-4">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                <Users className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-lg mx-auto">
                <div className="text-xs font-mono-num font-bold text-amber-300 uppercase tracking-wider">
                  FREE AGENT STATUS
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-white">
                  สถานะ: นักเตะไร้สังกัด — ยังไม่มีสโมสรหรือเพื่อนร่วมทีม
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  คุณกำลังอยู่ในช่วงเตรียมความพร้อมปรีซีซั่น (W{preSeasonWeek < 0 ? preSeasonWeek : 0})
                  เมื่อครบ 3 สัปดาห์และเซ็นสัญญาอาชีพฉบับแรกกับสโมสร ระบบผัง 11 ตัวจริง คู่แข่งตำแหน่ง และอันดับบทบาทในทีม 4 ระดับจะปลดล็อกให้ใช้งานทันที
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 text-xs font-mono-num">
                <span className="px-3 py-1.5 rounded-lg bg-[#0E151D] border border-slate-800 text-emerald-300 font-bold">
                  Sharpness {Math.round(player.matchSharpness ?? 42)}%
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-[#0E151D] border border-slate-800 text-amber-300 font-bold">
                  Scout Score {save.preSeasonStats?.scoutScore ?? 45}/100
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sfx.playTap();
                    setActiveTab(preSeasonWeek === 0 ? 'contract' : 'matchday');
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  {preSeasonWeek === 0 ? 'ดูข้อเสนอสัญญาอาชีพ' : 'กลับไปหน้าปรีซีซั่น'}
                </button>
              </div>
            </section>
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-12">
              <SquadRoleProgressionStrip
                save={save}
                startingChance={currentStartingChance}
                rival={directRival}
              />
            </div>
            {/* Starting XI Tactical Formation Pitch & Teammate Chemistry */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ClubBadge club={currentClub} size={42} />
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-white truncate">{currentClub.name}</h2>
                      <div className="text-xs text-slate-400">
                        ผัง 11 ตัวจริง · แผน <strong className="font-mono-num text-emerald-400">{teamFormation}</strong>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      startingXI.userIsStarter ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {startingXI.userIsStarter ? 'คุณติด 11 ตัวจริง' : 'คุณเป็นตัวสำรอง'}
                  </span>
                </div>

                <div className="max-w-[360px] mx-auto w-full">
                  <SquadFormationPitch
                    formation={teamFormation}
                    assignments={startingXI.assignments}
                    rivalName={directRival?.name}
                    primaryColor={currentClub.primaryColor}
                    club={currentClub}
                    userIsCaptain={Boolean(player.isClubCaptain)}
                  />
                </div>

                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">คู่แข่งแย่งตำแหน่งโดยตรง</span>
                    {directRival ? (
                      <span className="font-semibold text-amber-300">
                        {directRival.name} ({directRival.position} · OVR {directRival.ovr})
                      </span>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      <span className="text-emerald-400 font-semibold">สีเขียว</span> = ตัวคุณ ·{' '}
                      <span className="text-amber-400 font-semibold">สีเหลือง</span> = คู่แข่งตำแหน่ง
                    </span>
                    <span className="font-mono-num text-slate-200">
                      โอกาสตัวจริง {currentStartingChance}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Teammate Bond & Chemistry Card */}
              <div className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Handshake className="w-5 h-5 text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white truncate">
                        มิตรภาพ &amp; เคมีห้องแต่งตัว
                      </h3>
                      <div className="text-[11px] text-slate-400">
                        เคมีเฉลี่ย{' '}
                        <strong className="font-mono-num text-sky-300">
                          {teamChemistry.averageBond}%
                        </strong>{' '}
                        · {teamChemistry.chemistryLabel}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] font-semibold text-emerald-300 shrink-0">
                    ในเกม{' '}
                    {teamChemistry.decisionSuccessBonus >= 0
                      ? `+${Math.round(teamChemistry.decisionSuccessBonus * 100)}%`
                      : `${Math.round(teamChemistry.decisionSuccessBonus * 100)}%`}
                  </span>
                </div>

                {teamChemistry.isUserCaptain ? (
                  <div className="rounded-xl bg-amber-950/30 border border-amber-400/50 p-3 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <CaptainArmbandBadge size={22} className="shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-amber-200">
                          กัปตันทีม {currentClub.name}
                        </div>
                        <div className="text-[11px] text-slate-300 truncate">
                          เคมีทีม +5% · เพื่อนร่วมทีม +10% (มีผล {teamChemistry.effectiveTeammateRelation ?? player.teammateRelation}/100)
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (() => {
                  const capStatus = getCaptaincyCriteriaStatus(save);
                  return (
                    <div className="rounded-xl bg-[#0E151D] border border-slate-800 p-2.5 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between text-amber-300 font-bold">
                        <span>เส้นทางสู่ปลอกแขนกัปตันทีม (C)</span>
                        <span className="font-mono-num text-slate-400">
                          {
                            [
                              capStatus.seasonsMet,
                              capStatus.teammateMet,
                              capStatus.reputationMet,
                              capStatus.coreOvrMet,
                              capStatus.managerMet,
                            ].filter(Boolean).length
                          }
                          /5
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-mono-num">
                        <span className={capStatus.seasonsMet ? 'text-emerald-400' : 'text-slate-400'}>
                          สโมสร {capStatus.seasonsAtClub}/1 ฤดูกาล
                        </span>
                        <span className={capStatus.teammateMet ? 'text-emerald-400' : 'text-slate-400'}>
                          เพื่อน {capStatus.teammateRelation}/80
                        </span>
                        <span className={capStatus.reputationMet ? 'text-emerald-400' : 'text-slate-400'}>
                          ชื่อเสียง {capStatus.reputation}/50
                        </span>
                        <span className={capStatus.coreOvrMet ? 'text-emerald-400' : 'text-slate-400'}>
                          OVR {capStatus.ovr}/{capStatus.coreOvrRequired}
                        </span>
                        <span className={capStatus.managerMet ? 'text-emerald-400' : 'text-slate-400'}>
                          ผจก. {capStatus.managerRelation}/65
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div className="text-[11px] text-slate-400 flex items-center justify-between border-b border-slate-800 pb-2">
                  <span>สานสัมพันธ์แบบตัวต่อตัว (1 ครั้ง/สัปดาห์)</span>
                  <span
                    className={`font-semibold ${
                      save.weeklyBondUsed ? 'text-slate-500' : 'text-emerald-400'
                    }`}
                  >
                    {save.weeklyBondUsed ? 'ใช้สิทธิ์สัปดาห์นี้แล้ว' : 'พร้อมสานสัมพันธ์'}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {teamChemistry.keyAllies.map((teammate) => {
                    const bond = teammate.bond ?? 65;
                    const roleLabel =
                      teammate.bondRole === 'captain'
                        ? 'กัปตันทีม'
                        : teammate.bondRole === 'zone_partner'
                        ? 'คู่หูโซนเดียวกัน'
                        : teammate.bondRole === 'rival'
                        ? 'คู่แข่งร่วมตำแหน่ง'
                        : 'เพื่อนร่วมทีม';
                    const actionType =
                      teammate.bondRole === 'rival'
                        ? 'clear_air'
                        : teammate.bondRole === 'zone_partner'
                        ? 'train_together'
                        : 'hangout';
                    const actionLabel =
                      actionType === 'clear_air'
                        ? 'เคลียร์ใจ'
                        : actionType === 'train_together'
                        ? 'ซ้อมคู่'
                        : 'ชวนทานข้าว';

                    return (
                      <div
                        key={teammate.id}
                        className="rounded-xl bg-[#0E151D] border border-slate-800 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[10px] text-sky-300 font-semibold">{roleLabel}</div>
                            <div className="text-xs font-bold text-white truncate">
                              #{teammate.squadNumber} {teammate.name}{' '}
                              <span className="font-mono-num text-slate-400 font-normal">
                                ({teammate.position} · OVR {teammate.ovr})
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={Boolean(save.weeklyBondUsed)}
                            onClick={() => handleInteractTeammate(teammate.id, actionType)}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-40 disabled:cursor-not-allowed border border-sky-400/50 text-[11px] font-bold text-sky-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {actionLabel}
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-[#070C12] border border-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                bond >= 75
                                  ? 'bg-emerald-400'
                                  : bond >= 50
                                  ? 'bg-sky-400'
                                  : 'bg-amber-400'
                              }`}
                              style={{ width: `${bond}%` }}
                            />
                          </div>
                          <span className="font-mono-num text-[11px] font-bold text-slate-200 w-9 text-right">
                            {bond}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Full Club Roster Table (User + 19 Teammates) */}
            <section className="lg:col-span-7 bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ClubBadge club={currentClub} size={30} />
                  <h3 className="text-sm sm:text-base font-bold text-white truncate">
                    รายชื่อนักเตะชุดใหญ่ ({clubSquad.length + 1} คน)
                  </h3>
                </div>
                <span className="text-xs text-slate-400 font-mono-num">
                  ตัวจริง 11 · สำรอง {clubSquad.length + 1 - 11}
                </span>
              </div>

              <div className="sm:hidden text-[11px] text-slate-400">
                เลื่อนซ้าย-ขวาในตารางเพื่อดูรายละเอียดครบทุกคอลัมน์
              </div>

              <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[600px] text-xs text-left border-collapse">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-800">
                      <th className="py-2 pr-2 font-mono-num w-9">#</th>
                      <th className="py-2 pr-3 min-w-[165px]">นักเตะ</th>
                      <th className="py-2 px-2 text-center">ตำแหน่ง</th>
                      <th className="py-2 px-2 text-right font-mono-num">อายุ</th>
                      <th className="py-2 px-2 text-right font-mono-num">OVR</th>
                      <th className="py-2 px-2 text-right font-mono-num">ฟอร์มล่าสุด</th>
                      <th className="py-2 px-2 text-right font-mono-num">ความสนิท</th>
                      <th className="py-2 pl-2 text-right">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const avgUserForm =
                        player.seasonRatings.length > 0
                          ? Number(
                              (
                                player.seasonRatings.slice(-5).reduce((a, b) => a + b, 0) /
                                Math.min(5, player.seasonRatings.length)
                              ).toFixed(1)
                            )
                          : 7.0;

                      const rows = [
                        {
                          id: 'user_player',
                          isUser: true,
                          isRival: false,
                          bondRole: undefined as string | undefined,
                          bond: null as number | null,
                          squadNumber: player.avatar.squadNumber,
                          name: player.name,
                          nationalityCode: player.nationalityCode,
                          position: player.primaryPos,
                          age: player.age,
                          ovr: player.ovr,
                          recentForm: avgUserForm,
                          isStarter: startingXI.userIsStarter,
                        },
                        ...clubSquad.map((tm) => ({
                          id: tm.id,
                          isUser: false,
                          isRival: directRival?.id === tm.id,
                          bondRole: tm.bondRole,
                          bond: tm.bond ?? 65,
                          squadNumber: tm.squadNumber,
                          name: tm.name,
                          nationalityCode: tm.nationalityCode,
                          position: tm.position,
                          age: tm.age,
                          ovr: tm.ovr,
                          recentForm: tm.recentForm,
                          isStarter: startingXI.starterTeammateIds.has(tm.id),
                        })),
                      ];

                      const posOrder: Record<string, number> = {
                        GK: 0,
                        LB: 1,
                        CB: 2,
                        RB: 3,
                        CDM: 4,
                        CM: 5,
                        CAM: 6,
                        LW: 7,
                        RW: 8,
                        ST: 9,
                      };

                      rows.sort(
                        (a, b) =>
                          Number(b.isStarter) - Number(a.isStarter) ||
                          (posOrder[a.position] ?? 9) - (posOrder[b.position] ?? 9) ||
                          b.ovr - a.ovr
                      );

                      return rows.map((row) => {
                        const nat = getCountryByCode(row.nationalityCode);
                        return (
                          <tr
                            key={row.id}
                            className={`border-b border-slate-800/60 last:border-0 ${
                              row.isUser
                                ? 'bg-emerald-500/12 text-emerald-200 font-semibold'
                                : row.isRival
                                ? 'bg-amber-500/5 text-slate-100'
                                : 'text-slate-200'
                            }`}
                          >
                            <td className="py-2.5 pr-2 font-mono-num text-slate-400">
                              {row.squadNumber}
                            </td>
                            <td className="py-2.5 pr-3">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="shrink-0" title={nat.nameTh}>
                                  {nat.flag}
                                </span>
                                <span className="truncate">{row.name}</span>
                                {row.isUser && player.isClubCaptain && (
                                  <CaptainArmbandBadge size={16} className="shrink-0" />
                                )}
                                {row.isUser && (
                                  <span className="text-[10px] text-emerald-400 font-bold shrink-0">
                                    {player.isClubCaptain ? '(คุณ · กัปตัน)' : '(คุณ)'}
                                  </span>
                                )}
                                {!row.isUser && row.bondRole === 'captain' && (
                                  <span className="text-[10px] text-sky-400 font-semibold shrink-0">
                                    · กัปตัน
                                  </span>
                                )}
                                {row.isRival && (
                                  <span className="text-[10px] text-amber-400 font-semibold shrink-0">
                                    · คู่แข่ง
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono-num font-semibold text-slate-300">
                              {row.position}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">
                              {row.age}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono-num font-bold text-white">
                              {row.ovr}
                            </td>
                            <td
                              className={`py-2.5 px-2 text-right font-mono-num font-semibold ${
                                row.recentForm >= 7.5
                                  ? 'text-emerald-400'
                                  : row.recentForm >= 6.6
                                  ? 'text-slate-200'
                                  : 'text-amber-400'
                              }`}
                            >
                              {row.recentForm.toFixed(1)}
                            </td>
                            <td
                              className={`py-2.5 px-2 text-right font-mono-num font-semibold ${
                                row.bond === null
                                  ? 'text-slate-500'
                                  : row.bond >= 75
                                  ? 'text-emerald-400'
                                  : row.bond >= 55
                                  ? 'text-sky-300'
                                  : 'text-amber-400'
                              }`}
                            >
                              {row.bond === null ? '-' : row.bond}
                            </td>
                            <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                              <span
                                className={
                                  row.isStarter
                                    ? 'text-emerald-400 font-semibold'
                                    : 'text-slate-400'
                                }
                              >
                                {row.isStarter ? 'ตัวจริง' : 'สำรอง'}
                              </span>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Club Records & Legend Status Board */}
            <div className="lg:col-span-12">
              <ClubRecordsAndLegendPanel save={save} />
            </div>
          </div>
          )
        )}

        {/* TAB 2: PLAYER PROFILE & ATTRIBUTES */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* FUT-Style Player Card & Bio */}
            <div className="lg:col-span-4 space-y-4">
              <PlayerCard player={player} club={currentClub} nationality={nationality} />

              <div className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">อายุ / ตำแหน่ง</span>
                  <span className="font-medium text-white">
                    {player.age} ปี · {player.primaryPos}
                    {player.secondaryPos ? ` / ${player.secondaryPos}` : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">สโมสรปัจจุบัน</span>
                  <span className="font-medium text-white inline-flex items-center gap-1.5">
                    <ClubBadge club={currentClub} size={18} showCode={false} />
                    {currentClub.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">ลีก</span>
                  <span className="font-medium text-slate-200">{currentLeague.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">เงินสะสมส่วนตัว</span>
                  <span className="font-mono-num font-semibold text-emerald-400">
                    €{save.bankBalance.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">ความสัมพันธ์เพื่อนร่วมทีม</span>
                  <span className="font-mono-num font-semibold text-sky-400 text-right">
                    {player.teammateRelation ?? 40}/100
                    <span className="text-[11px] text-slate-400 ml-1.5 font-normal">
                      (+{player.seasonTeammateRelationGain ?? 0}/{MAX_TEAMMATE_RELATION_GAIN_PER_SEASON} ซีซันนี้)
                    </span>
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">ชื่อเสียง (Reputation)</span>
                  <span className="font-mono-num font-semibold text-amber-400 text-right">
                    {player.reputation ?? 40}/100
                    {!getReputationCap(save).isGlobalStage && (
                      <span className="text-[11px] text-slate-400 ml-1.5 font-normal">
                        (เพดานลีก {getReputationCap(save).maxReputation})
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">มูลค่าตลาด (Market Value)</span>
                  <span className="font-mono-num font-semibold text-emerald-400">
                    {formatMarketValueEur(currentMarketValue)}
                    {(player.marketValueBoostPct ?? 0) > 0 && (
                      <span className="text-[11px] text-amber-300 ml-1">
                        (+{player.marketValueBoostPct}%)
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">OVR สูงสุดในอาชีพ</span>
                  <span className="font-mono-num font-semibold text-amber-300">
                    {Math.max(player.peakOvr ?? player.ovr, player.ovr)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">สถานะในสโมสร</span>
                  <span className="font-semibold text-amber-300">
                    {clubStatus.titleTh}
                  </span>
                </div>
              </div>

              {(() => {
                const ageCurve = getAgeCurveProfile(player.age);
                const fitnessProtected = hasActiveFitnessCoach(player);
                const longevitySummary = getLongevitySummary(player);
                const composureProfile = getVeteranComposureProfile(player);
                const veteranFatigueExtra = getVeteranFatiguePenalty(player);
                const maxPlayingAge = getPlayerMaxPlayingAge(player);
                return (
                  <div className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
                        วงจรพัฒนาการตามวัย
                      </span>
                      <span
                        className={`font-semibold ${
                          ageCurve.phase === 'prospect'
                            ? 'text-sky-300'
                            : ageCurve.phase === 'prime'
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                        }`}
                      >
                        {ageCurve.ageRangeLabel}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-white">{ageCurve.titleTh}</div>
                    <p className="text-slate-400 leading-relaxed">{ageCurve.growthHintTh}</p>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                      <div className="rounded-lg bg-[#0E151D] border border-slate-800 px-2.5 py-2">
                        <div className="text-slate-400">ความนิ่ง (Mental)</div>
                        <div className="font-mono-num font-bold text-emerald-400 mt-0.5">
                          {composureProfile.composureScore}/99
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#0E151D] border border-slate-800 px-2.5 py-2">
                        <div className="text-slate-400">ความล้า/นัด</div>
                        <div className="font-mono-num font-bold text-amber-300 mt-0.5">
                          {veteranFatigueExtra > 0 ? `+${veteranFatigueExtra}` : 'ปกติ'}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#0E151D] border border-slate-800 px-2.5 py-2">
                        <div className="text-slate-400">อายุสูงสุด</div>
                        <div className="font-mono-num font-bold text-sky-300 mt-0.5">
                          {maxPlayingAge} ปี
                        </div>
                      </div>
                    </div>

                    {player.age >= 30 && (
                      <div
                        className={`rounded-lg px-3 py-2 border ${
                          fitnessProtected || longevitySummary.activePrograms.length > 0
                            ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                            : 'bg-amber-950/35 border-amber-500/35 text-amber-200'
                        }`}
                      >
                        {longevitySummary.activePrograms.length > 0
                          ? `Bio-Hacking ทำงานอยู่ (${longevitySummary.activePrograms.length} โปรแกรม) · กันเจ็บเรื้อรัง -${longevitySummary.chronicInjuryReductionPct}%`
                          : fitnessProtected
                          ? 'โค้ชฟิตเนสส่วนตัวทำงานอยู่ · ช่วยชะลอค่าพลัง PAC/PHY ตกช่วงจบฤดูกาล'
                          : 'วัย 30+: PAC/DRI จะค่อยๆ ลดลงทุกซีซัน — แนะนำใช้โปรแกรม Bio-Hacking เพื่อชะลอ'}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        sfx.playTap();
                        setShopInitialCategory('longevity');
                        setShowShopModal(true);
                      }}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/45 text-cyan-200 font-bold text-xs cursor-pointer"
                    >
                      เวชศาสตร์การกีฬา &amp; Bio-Hacking ({player.age >= 28 ? 'ปลดล็อกแล้ว' : '28+ หรือ Early Access'})
                    </button>

                    {player.age >= 34 && (
                      <div className="pt-2 border-t border-slate-800 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                            <Crown className="w-4 h-4 shrink-0" />
                            แผนอำลาสนามอาชีพ
                          </span>
                          <span className="text-slate-400 font-mono-num">
                            สูงสุด {maxPlayingAge} ปี
                          </span>
                        </div>
                        {save.retireAtSeasonEnd ? (
                          <div className="space-y-2">
                            <div className="rounded-lg bg-amber-950/40 border border-amber-400/40 px-3 py-2 text-amber-200">
                              ยืนยันแล้ว: จะแขวนสตั๊ดและบันทึกเข้าหอเกียรติยศหลังจบฤดูกาลที่ {save.season}
                            </div>
                            <button
                              type="button"
                              onClick={handleCancelRetirement}
                              className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
                            >
                              ยกเลิกการประกาศแขวนสตั๊ด
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={handleAnnounceRetirement}
                            className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                          >
                            ประกาศแขวนสตั๊ดหลังจบฤดูกาล
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Attributes, Career History & Milestones Book */}
            <div className="lg:col-span-8 space-y-5">
              {/* Sub-tab Switcher */}
              <div className="flex flex-wrap items-center gap-2 bg-[#131C24] border border-slate-800 rounded-xl p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sfx.playTap();
                    setProfileSubTab('overview');
                  }}
                  className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    profileSubTab === 'overview'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-[#19242E]'
                  }`}
                >
                  <User className="w-4 h-4 shrink-0" />
                  <span>ค่าพลัง &amp; เส้นทางค้าแข้ง</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.playTap();
                    setProfileSubTab('honors');
                  }}
                  className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    profileSubTab === 'honors'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-[#19242E]'
                  }`}
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>
                    สมุดเกียรติประวัติ ({unlockedMilestonesCount}/{CAREER_MILESTONES.length})
                  </span>
                </button>
              </div>

              {profileSubTab === 'honors' ? (
                <CareerMilestonesBook
                  save={save}
                  onInspectSeasonAwards={(ceremony) => {
                    sfx.playTap();
                    setReviewAwardsCeremony(ceremony);
                  }}
                />
              ) : (
                <div className="space-y-6">
                  {(() => {
                    const effectiveProfile = getEffectivePlayerStats(player);
                    const intlEligibility = getNationalTeamEligibilitySummary(player);
                    const intlCareer = player.intlCareer ?? {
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
                    };
                    const activeGear = (player.equippedGear || []).filter((g) => g.remainingMatches > 0);
                    const staffSummary = getPersonalStaffSummary(player);
                    const ownedAssets = player.ownedAssets || [];
                    const weeklyAssetRep = getWeeklyAssetReputationBonus(player);

                    return (
                      <>
                        <section className="bg-[#131C24] border border-slate-800 rounded-xl p-6 space-y-5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <User className="w-5 h-5 text-emerald-400" />
                              <h3 className="text-base font-bold text-white">ค่าพลังหลัก (Attributes)</h3>
                            </div>
                            <div className="text-sm text-slate-300">
                              OVR{' '}
                              <span className="font-mono-num text-xl font-bold text-emerald-400 ml-1">
                                {effectiveProfile.effectiveOvr}
                              </span>
                              {effectiveProfile.effectiveOvr > player.ovr && (
                                <span className="font-mono-num text-xs font-bold text-amber-300 ml-1">
                                  (+{effectiveProfile.effectiveOvr - player.ovr})
                                </span>
                              )}
                              <span className="text-slate-500 mx-1.5">/</span>
                              <span className="text-xs text-slate-400">POT {player.potential}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {(
                              [
                                ['Pace (ความเร็ว)', 'pace', effectiveProfile.stats.pace],
                                ['Shooting (การยิง)', 'shooting', effectiveProfile.stats.shooting],
                                ['Passing (การจ่ายบอล)', 'passing', effectiveProfile.stats.passing],
                                ['Dribbling (การเลี้ยงบอล)', 'dribbling', effectiveProfile.stats.dribbling],
                                ['Defending (เกมรับ)', 'defending', effectiveProfile.stats.defending],
                                ['Physical (กายภาพ)', 'physical', effectiveProfile.stats.physical],
                              ] as const
                            ).map(([label, statKey, val]) => {
                              const bonus = effectiveProfile.bonuses[statKey] ?? 0;
                              return (
                                <div key={label} className="space-y-1.5">
                                  <div className="flex justify-between text-xs">
                                    <span className="text-slate-300 font-medium">{label}</span>
                                    <span className="font-mono-num font-bold text-white">
                                      {val}
                                      {bonus > 0 && (
                                        <span className="text-amber-300 ml-1">(+{bonus} อุปกรณ์)</span>
                                      )}
                                    </span>
                                  </div>
                                  <div className="h-2 bg-[#0E151D] rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all duration-300 ${
                                        bonus > 0
                                          ? 'bg-amber-400'
                                          : val >= 80
                                          ? 'bg-emerald-400'
                                          : val >= 65
                                          ? 'bg-sky-400'
                                          : 'bg-amber-400'
                                      }`}
                                      style={{ width: `${val}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </section>

                        {/* Late-Career Role Adaptation & Evolution (31+) */}
                        <section className="bg-[#131C24] border border-slate-800 rounded-xl p-6 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-base font-bold text-white flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-cyan-400 shrink-0" />
                                ปรับบทบาท &amp; ตำแหน่งช่วงปลายอาชีพ (Late-Career Evolution)
                              </h3>
                              <p className="text-xs text-slate-400 mt-0.5">
                                อายุ 31+ ปรับเปลี่ยนตำแหน่งและสไตล์การเล่นเพื่อชดเชยความเร็วที่ลดลง และยืดอายุตัวจริงถึง 40 ปี
                              </p>
                            </div>
                            <span className="font-mono-num text-xs font-semibold text-cyan-300">
                              {player.age >= 31
                                ? `ปลดล็อกแล้ว · อายุ ${player.age} ปี`
                                : `ปลดล็อกเมื่ออายุ 31 ปี (${player.age}/31)`}
                            </span>
                          </div>

                          {player.lateCareerAdaptation && (
                            <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/40 px-4 py-3 text-xs space-y-1">
                              <div className="font-bold text-emerald-300">
                                บทบาทปัจจุบัน: {player.lateCareerAdaptation.titleTh}
                              </div>
                              <div className="text-slate-200 font-mono-num">
                                ตำแหน่งหลัก {player.primaryPos}
                                {player.secondaryPos ? ` · รอง ${player.secondaryPos}` : ''} ·
                                ลดความล้าหลังเกม -{player.lateCareerAdaptation.postMatchFatigueReduction} ·
                                โอกาสตัวจริง +{player.lateCareerAdaptation.startingChanceBonus}% · เพดานอายุ 40 ปี
                              </div>
                            </div>
                          )}

                          {adaptFeedback && (
                            <div
                              className={`rounded-lg px-3.5 py-2.5 text-xs border ${
                                adaptFeedback.type === 'success'
                                  ? 'bg-emerald-950/45 border-emerald-500/50 text-emerald-200'
                                  : 'bg-rose-950/50 border-rose-500/50 text-rose-200'
                              }`}
                            >
                              {adaptFeedback.text}
                            </div>
                          )}

                          {player.age < 31 ? (
                            <div className="rounded-lg bg-[#0E151D] border border-slate-800 p-4 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                              <span>
                                เมื่อคุณอายุครบ 31 ปี สามารถฝึกปรับบทบาท (เช่น ปีก → เพลย์เมกเกอร์ CAM/CM หรือ กองหน้า → หน้าต่ำ/ตัวพักบอล) ได้ที่นี่
                              </span>
                              <span className="font-mono-num text-slate-400">
                                อีก {31 - player.age} ฤดูกาล
                              </span>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center gap-2 bg-[#0E151D] border border-slate-800 rounded-lg p-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    sfx.playTap();
                                    setAdaptModePromote(true);
                                  }}
                                  className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                                    adaptModePromote
                                      ? 'bg-cyan-400 text-slate-950'
                                      : 'text-slate-300 hover:text-white'
                                  }`}
                                >
                                  เปลี่ยนเป็นตำแหน่งหลักใหม่ (คำนวณ OVR ใหม่)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sfx.playTap();
                                    setAdaptModePromote(false);
                                  }}
                                  className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                                    !adaptModePromote
                                      ? 'bg-cyan-400 text-slate-950'
                                      : 'text-slate-300 hover:text-white'
                                  }`}
                                >
                                  เพิ่มเป็นตำแหน่งรอง &amp; บทบาทใหม่
                                </button>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {getAvailableLateCareerAdaptations(player).map((opt) => {
                                  const preview = previewLateCareerAdaptationOvr(
                                    player,
                                    opt,
                                    adaptModePromote
                                  );
                                  const isActiveChoice =
                                    player.lateCareerAdaptation?.roleId === opt.id &&
                                    player.lateCareerAdaptation?.promotedToPrimary ===
                                      (adaptModePromote &&
                                        opt.canPromoteToPrimary &&
                                        opt.targetPos !== player.primaryPos);
                                  const ovrDiff = preview.projectedOvr - player.ovr;

                                  return (
                                    <div
                                      key={opt.id}
                                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                                        isActiveChoice
                                          ? 'bg-emerald-950/30 border-emerald-400/60'
                                          : 'bg-[#0E151D] border-slate-800'
                                      }`}
                                    >
                                      <div className="space-y-1.5">
                                        <div className="text-sm font-bold text-white">
                                          {opt.titleTh}
                                        </div>
                                        <div className="text-xs text-slate-400 leading-relaxed">
                                          {opt.subtitleTh}
                                        </div>
                                        <div className="text-[11px] font-mono-num text-cyan-300 pt-1">
                                          ตำแหน่ง {preview.nextPrimaryPos}
                                          {preview.nextSecondaryPos
                                            ? ` / ${preview.nextSecondaryPos}`
                                            : ''}{' '}
                                          · OVR คาดการณ์{' '}
                                          <strong
                                            className={
                                              ovrDiff >= 0 ? 'text-emerald-400' : 'text-amber-300'
                                            }
                                          >
                                            {preview.projectedOvr}
                                            {ovrDiff !== 0
                                              ? ` (${ovrDiff > 0 ? '+' : ''}${ovrDiff})`
                                              : ''}
                                          </strong>
                                        </div>
                                        <div className="text-[11px] font-mono-num text-slate-300">
                                          ลดล้า -{opt.postMatchFatigueReduction}/นัด · ตัวจริง +
                                          {opt.startingChanceBonus}% · เล่นได้ถึง 40 ปี
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        disabled={isActiveChoice}
                                        onClick={() => {
                                          const res = applyLateCareerAdaptation(
                                            save,
                                            opt.id,
                                            adaptModePromote
                                          );
                                          if (!res.ok) {
                                            sfx.playFoul();
                                            setAdaptFeedback({ type: 'error', text: res.error });
                                            return;
                                          }
                                          sfx.playObjectiveComplete();
                                          onUpdateSave(res.nextSave);
                                          setAdaptFeedback({
                                            type: 'success',
                                            text: `ปรับบทบาทเป็น "${opt.titleTh}" สำเร็จ! ยืดอายุค้าแข้งได้ถึง 40 ปี`,
                                          });
                                          pushFeedback({
                                            kind: 'objective',
                                            title: `ปรับบทบาทสำเร็จ · ${opt.targetPos}`,
                                            chips: [
                                              {
                                                label: `ลดล้า -${opt.postMatchFatigueReduction}/นัด`,
                                                tone: 'emerald',
                                              },
                                              {
                                                label: `ตัวจริง +${opt.startingChanceBonus}%`,
                                                tone: 'sky',
                                              },
                                              { label: 'เล่นได้ถึง 40 ปี', tone: 'gold' },
                                            ],
                                          });
                                        }}
                                        className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                          isActiveChoice
                                            ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 cursor-default'
                                            : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                                        }`}
                                      >
                                        {isActiveChoice ? 'ใช้งานบทบาทนี้แล้ว' : 'ฝึกปรับบทบาทนี้'}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </section>

                        {/* Playstyles & Traits Category */}
                        <PlayerTraitsPanel save={save} />

                        {/* Career Totals */}
                        <section className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
                          <div className="bg-[#131C24] border border-slate-800 rounded-xl p-4">
                            <div className="text-xs text-slate-400">ลงสนามอาชีพ</div>
                            <div className="font-mono-num text-2xl font-bold text-white mt-1">{player.careerApps}</div>
                          </div>
                          <div className="bg-[#131C24] border border-slate-800 rounded-xl p-4">
                            <div className="text-xs text-slate-400">ประตูรวม</div>
                            <div className="font-mono-num text-2xl font-bold text-emerald-400 mt-1">{player.careerGoals}</div>
                          </div>
                          <div className="bg-[#131C24] border border-slate-800 rounded-xl p-4">
                            <div className="text-xs text-slate-400">แอสซิสต์รวม</div>
                            <div className="font-mono-num text-2xl font-bold text-sky-400 mt-1">{player.careerAssists}</div>
                          </div>
                          <div className="bg-[#131C24] border border-slate-800 rounded-xl p-4">
                            <div className="text-xs text-slate-400">MOTM รวม</div>
                            <div className="font-mono-num text-2xl font-bold text-amber-300 mt-1">
                              {player.careerMotm ?? 0}
                            </div>
                          </div>
                          <div className="col-span-2 sm:col-span-1 bg-[#131C24] border border-slate-800 rounded-xl p-4">
                            <div className="text-xs text-slate-400 flex items-center gap-1">
                              <Trophy className="w-3.5 h-3.5 text-amber-400" />
                              ถ้วยแชมป์
                            </div>
                            <div className="font-mono-num text-2xl font-bold text-amber-400 mt-1">{player.careerTrophies}</div>
                          </div>
                        </section>

                        {/* Club Records & Club Legend Progression */}
                        <ClubRecordsAndLegendPanel save={save} compact />

                        {/* Career Rival Head-to-Head Comparison */}
                        {save.careerRival && (() => {
                          const rival = save.careerRival;
                          const rivalClub = getClubById(rival.clubId);
                          const rivalLeague = getLeagueById(rival.leagueId);
                          const rivalNat = getCountryByCode(rival.nationalityCode);
                          const playerIndivAwards = player.individualAwards?.length ?? 0;
                          const playerHonorsTotal = player.careerTrophies + playerIndivAwards;
                          const rivalHonorsTotal = rival.careerTrophies + rival.individualAwardsCount;

                          const metrics = [
                            {
                              key: 'ovr',
                              label: 'ค่าพลัง (OVR)',
                              youVal: effectiveProfile.effectiveOvr,
                              rivalVal: rival.ovr,
                              youSub: `POT ${player.potential}`,
                              rivalSub: `POT ${rival.potential}`,
                            },
                            {
                              key: 'goals',
                              label: 'ประตู (อาชีพ)',
                              youVal: player.careerGoals,
                              rivalVal: rival.careerGoals,
                              youSub: `ซีซันนี้ ${player.seasonGoals}`,
                              rivalSub: `ซีซันนี้ ${rival.seasonGoals}`,
                            },
                            {
                              key: 'assists',
                              label: 'แอสซิสต์ (อาชีพ)',
                              youVal: player.careerAssists,
                              rivalVal: rival.careerAssists,
                              youSub: `ซีซันนี้ ${player.seasonAssists}`,
                              rivalSub: `ซีซันนี้ ${rival.seasonAssists}`,
                            },
                            {
                              key: 'honors',
                              label: 'ถ้วย & รางวัล',
                              youVal: playerHonorsTotal,
                              rivalVal: rivalHonorsTotal,
                              youSub: `${player.careerTrophies} แชมป์ · ${playerIndivAwards} รางวัล`,
                              rivalSub: `${rival.careerTrophies} แชมป์ · ${rival.individualAwardsCount} รางวัล`,
                            },
                          ];

                          const youScoreLeads = metrics.filter((m) => m.youVal > m.rivalVal).length;
                          const rivalScoreLeads = metrics.filter((m) => m.rivalVal > m.youVal).length;

                          return (
                            <section className="relative overflow-hidden bg-gradient-to-br from-[#1C0B13] via-[#131C24] to-[#1A130B] border border-amber-500/40 rounded-xl p-5 space-y-4 shadow-[0_14px_34px_rgba(0,0,0,0.35)]">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                                <div className="flex items-center gap-2">
                                  <Swords className="w-4 h-4 text-rose-400 shrink-0" />
                                  <h3 className="text-sm sm:text-base font-bold text-white">
                                    คู่ปรับรุ่นราวคราวเดียวกัน (Career Rival · Head-to-Head)
                                  </h3>
                                </div>
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold font-mono-num border ${
                                    youScoreLeads > rivalScoreLeads
                                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                                      : rivalScoreLeads > youScoreLeads
                                      ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                                      : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                                  }`}
                                >
                                  {youScoreLeads > rivalScoreLeads
                                    ? `คุณนำอยู่ ${youScoreLeads}-${rivalScoreLeads}`
                                    : rivalScoreLeads > youScoreLeads
                                    ? `คู่ปรับนำ ${rivalScoreLeads}-${youScoreLeads}`
                                    : 'สูสีเท่ากัน'}
                                </span>
                              </div>

                              {/* Head-to-Head Duel Header */}
                              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 bg-[#0C131A]/85 border border-slate-800 rounded-xl p-3.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <ClubBadge club={currentClub} size={40} />
                                  <div className="min-w-0">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                                      YOU · {player.primaryPos} · อายุ {player.age}
                                    </div>
                                    <div className="text-sm font-extrabold text-white truncate">
                                      {nationality.flag} {player.name}
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate">
                                      {currentClub.name} · {currentLeague.name}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-center px-2">
                                  <span className="font-display text-lg font-black italic text-amber-400 tracking-wider">
                                    VS
                                  </span>
                                </div>

                                <div className="flex items-center sm:flex-row-reverse sm:text-right gap-3 min-w-0">
                                  <ClubBadge club={rivalClub} size={40} />
                                  <div className="min-w-0">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400">
                                      RIVAL · {rival.position} · อายุ {rival.age}
                                    </div>
                                    <div className="text-sm font-extrabold text-white truncate">
                                      {rivalNat.flag} {rival.name}
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate">
                                      {rivalClub.name} · {rivalLeague.name}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* 4 Key Head-to-Head Metrics */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {metrics.map((m) => {
                                  const total = Math.max(1, m.youVal + m.rivalVal);
                                  const youPct =
                                    m.youVal === m.rivalVal
                                      ? 50
                                      : Math.max(16, Math.min(84, Math.round((m.youVal / total) * 100)));
                                  const youLeads = m.youVal > m.rivalVal;
                                  const rivalLeads = m.rivalVal > m.youVal;
                                  return (
                                    <div
                                      key={m.key}
                                      className="rounded-lg bg-[#0D151D] border border-slate-800/90 p-3 space-y-2"
                                    >
                                      <div className="flex items-center justify-between text-[11px]">
                                        <span className="text-slate-300 font-semibold">{m.label}</span>
                                        <span className="font-mono-num text-[10px] text-slate-400">
                                          {youLeads ? 'คุณเหนือกว่า' : rivalLeads ? 'คู่ปรับนำ' : 'เสมอกัน'}
                                        </span>
                                      </div>
                                      <div className="flex items-baseline justify-between gap-2">
                                        <div>
                                          <div
                                            className={`font-mono-num text-xl font-black ${
                                              youLeads
                                                ? 'text-emerald-400'
                                                : rivalLeads
                                                ? 'text-slate-200'
                                                : 'text-amber-300'
                                            }`}
                                          >
                                            {m.youVal}
                                          </div>
                                          <div className="text-[10px] text-slate-400 font-mono-num">
                                            {m.youSub}
                                          </div>
                                        </div>
                                        <div className="text-right">
                                          <div
                                            className={`font-mono-num text-xl font-black ${
                                              rivalLeads
                                                ? 'text-rose-400'
                                                : youLeads
                                                ? 'text-slate-300'
                                                : 'text-amber-300'
                                            }`}
                                          >
                                            {m.rivalVal}
                                          </div>
                                          <div className="text-[10px] text-slate-400 font-mono-num">
                                            {m.rivalSub}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="h-1.5 w-full rounded-full overflow-hidden bg-rose-500/75 flex">
                                        <div
                                          className="h-full bg-emerald-400 transition-all duration-300"
                                          style={{ width: `${youPct}%` }}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>

                              {(rival.lastSeasonSummary || rival.individualAwardTitles.length > 0) && (
                                <div className="rounded-lg bg-[#0B1218]/90 border border-slate-800 px-3 py-2 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2">
                                  <span>
                                    <strong className="text-amber-300">ฟอร์มล่าสุดคู่ปรับ:</strong>{' '}
                                    {rival.lastSeasonSummary ??
                                      `ลงเล่น ${rival.seasonApps} นัด (${rival.seasonGoals}G ${rival.seasonAssists}A)`}
                                  </span>
                                  {rival.individualAwardTitles.length > 0 && (
                                    <span className="text-amber-200 font-semibold">
                                      เกียรติยศ: {rival.individualAwardTitles[0]}
                                    </span>
                                  )}
                                </div>
                              )}
                            </section>
                          );
                        })()}

                        {/* National Team Career Card */}
                        <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                            <div className="flex items-center gap-2">
                              <Flag className="w-4 h-4 text-amber-400 shrink-0" />
                              <h3 className="text-sm sm:text-base font-bold text-white">
                                เส้นทางทีมชาติ ({nationality.flag} ทีมชาติ{nationality.nameTh})
                              </h3>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span
                                className={`text-xs font-semibold ${
                                  intlEligibility.seniorEligible
                                    ? 'text-emerald-400'
                                    : intlEligibility.u23Eligible
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                                }`}
                              >
                                {intlEligibility.tierLabel} · ไว้ใจโค้ช{' '}
                                <span className="font-mono-num text-white">
                                  {intlCareer.coachTrust ?? 70}/100
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  sfx.playTap();
                                  setActiveTab('world');
                                  setWorldSubTab('intl');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#0E151D] hover:bg-[#172330] border border-amber-400/40 text-[11px] font-bold text-amber-200 cursor-pointer"
                              >
                                ดูทัวร์นาเมนต์ทีมชาติ
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div className="rounded-lg bg-[#0E151D] border border-slate-800 p-3">
                              <div className="text-slate-400">ชุดใหญ่ (Senior)</div>
                              <div className="font-mono-num text-base font-extrabold text-white mt-1">
                                {intlCareer.seniorCaps} นัด
                              </div>
                              <div className="font-mono-num text-[11px] text-emerald-400">
                                {intlCareer.seniorGoals}G · {intlCareer.seniorAssists}A
                              </div>
                            </div>
                            <div className="rounded-lg bg-[#0E151D] border border-slate-800 p-3">
                              <div className="text-slate-400">ชุดเยาวชน (U23)</div>
                              <div className="font-mono-num text-base font-extrabold text-white mt-1">
                                {intlCareer.u23Caps} นัด
                              </div>
                              <div className="font-mono-num text-[11px] text-sky-400">
                                {intlCareer.u23Goals}G · {intlCareer.u23Assists}A
                              </div>
                            </div>
                            <div className="rounded-lg bg-[#0E151D] border border-slate-800 p-3">
                              <div className="text-slate-400">แชมป์ทีมชาติ</div>
                              <div className="font-mono-num text-base font-extrabold text-amber-300 mt-1">
                                {intlCareer.intlTrophies} รายการ
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {intlCareer.bestTournamentResult ?? 'ยังไม่มีแชมป์'}
                              </div>
                            </div>
                            <div className="rounded-lg bg-[#0E151D] border border-slate-800 p-3">
                              <div className="text-slate-400">เกณฑ์ติดธงปัจจุบัน</div>
                              <div className="font-mono-num text-xs font-bold text-slate-200 mt-1">
                                U23: {intlEligibility.u23OvrReq}+ · ใหญ่: {intlEligibility.seniorOvrReq}+
                              </div>
                              <div className="font-mono-num text-[11px] text-slate-400">
                                เรตฟอร์ม {intlEligibility.currentAvgRating > 0 ? intlEligibility.currentAvgRating.toFixed(2) : '-'}
                              </div>
                            </div>
                          </div>

                          {intlCareer.tournamentsPlayed.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="text-slate-400">ทัวร์นาเมนต์ที่เข้าร่วม:</span>
                              {intlCareer.tournamentsPlayed.map((tName) => (
                                <span
                                  key={tName}
                                  className="px-2.5 py-1 rounded-md bg-amber-400/12 border border-amber-400/35 text-[11px] font-semibold text-amber-200"
                                >
                                  {tName}
                                </span>
                              ))}
                            </div>
                          )}
                        </section>

                        {/* European Club Competitions Career Card */}
                        {(() => {
                          const euCar = player.europeanCareer;
                          const ccApps = euCar?.championsCupApps ?? 0;
                          const ccGoals = euCar?.championsCupGoals ?? 0;
                          const ccAssists = euCar?.championsCupAssists ?? 0;
                          const ccTitles = euCar?.championsCupTitles ?? 0;
                          const elApps = euCar?.europaCupApps ?? 0;
                          const elGoals = euCar?.europaCupGoals ?? 0;
                          const elAssists = euCar?.europaCupAssists ?? 0;
                          const elTitles = euCar?.europaCupTitles ?? 0;
                          return (
                            <section className="bg-gradient-to-r from-[#0A1429] via-[#0F1B33] to-[#131C24] border border-sky-500/35 rounded-xl p-5 space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/20 pb-3">
                                <div className="flex items-center gap-2">
                                  <Star className="w-4 h-4 text-amber-300 shrink-0" />
                                  <h3 className="text-sm sm:text-base font-bold text-white">
                                    เส้นทางถ้วยสโมสรยุโรป (Champions Cup &amp; Europa Cup)
                                  </h3>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sfx.playTap();
                                    setActiveTab('world');
                                    setWorldSubTab('europe');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#081022] hover:bg-[#102042] border border-sky-400/40 text-[11px] font-bold text-sky-200 cursor-pointer"
                                >
                                  ดูตารางถ้วยยุโรป
                                </button>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                <div className="rounded-lg bg-[#091224] border border-amber-400/30 p-3">
                                  <div className="text-amber-200 font-semibold">European Champions Cup</div>
                                  <div className="font-mono-num text-base font-extrabold text-white mt-1">
                                    {ccApps} นัด · {ccTitles} แชมป์
                                  </div>
                                  <div className="font-mono-num text-[11px] text-emerald-400">
                                    {ccGoals}G · {ccAssists}A
                                  </div>
                                </div>
                                <div className="rounded-lg bg-[#091224] border border-sky-400/30 p-3">
                                  <div className="text-sky-200 font-semibold">European Europa Cup</div>
                                  <div className="font-mono-num text-base font-extrabold text-white mt-1">
                                    {elApps} นัด · {elTitles} แชมป์
                                  </div>
                                  <div className="font-mono-num text-[11px] text-sky-300">
                                    {elGoals}G · {elAssists}A
                                  </div>
                                </div>
                                <div className="rounded-lg bg-[#091224] border border-slate-700 p-3">
                                  <div className="text-slate-400">ผลงานดีที่สุดในยุโรป</div>
                                  <div className="text-sm font-extrabold text-amber-300 mt-1 truncate">
                                    {euCar?.bestFinish ?? 'ยังไม่มีสถิติถ้วยยุโรป'}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    รวมทั้งหมด {ccApps + elApps} นัด ({ccGoals + elGoals} ประตู)
                                  </div>
                                </div>
                              </div>
                            </section>
                          );
                        })()}

                        {/* Lifestyle & Personal Investment Summary Card */}
                        <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                            <div className="flex items-center gap-2">
                              <ShoppingBag className="w-4 h-4 text-emerald-400 shrink-0" />
                              <div>
                                <h3 className="text-sm sm:text-base font-bold text-white">
                                  ไลฟ์สไตล์ &amp; การลงทุนส่วนตัว
                                </h3>
                                <p className="text-[11px] text-slate-400">
                                  เงินสะสม €{save.bankBalance.toLocaleString()} · ชื่อเสียงรายสัปดาห์จากทรัพย์สิน +{weeklyAssetRep}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  sfx.playTap();
                                  setShowInvestmentsModal(true);
                                }}
                                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0E151D] hover:bg-[#172330] border border-emerald-400/50 text-emerald-300 font-bold text-xs cursor-pointer whitespace-nowrap"
                              >
                                พอร์ตลงทุน{(save.investments?.length ?? 0) > 0 ? ` (${save.investments?.length})` : ''}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  sfx.playTap();
                                  setShopInitialCategory('equipment');
                                  setShowShopModal(true);
                                }}
                                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                              >
                                จัดการไลฟ์สไตล์
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div className="rounded-lg bg-[#0E151D] border border-slate-800 p-3 space-y-1.5">
                              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                                <Shirt className="w-3.5 h-3.5" />
                                <span>อุปกรณ์กีฬา ({activeGear.length})</span>
                              </div>
                              {activeGear.length > 0 ? (
                                activeGear.map((g) => (
                                  <div key={g.id} className="text-[11px] text-slate-200 font-mono-num">
                                    {g.name.split('(')[0].trim()} · เหลือ {g.remainingMatches} นัด
                                  </div>
                                ))
                              ) : (
                                <div className="text-[11px] text-slate-400">ยังไม่ได้สวมใส่อุปกรณ์เสริม</div>
                              )}
                            </div>

                            <div className="rounded-lg bg-[#0E151D] border border-slate-800 p-3 space-y-1.5">
                              <div className="flex items-center gap-1.5 font-bold text-sky-300">
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>ทีมงานส่วนตัว ({staffSummary.activeStaff.length})</span>
                              </div>
                              {staffSummary.activeStaff.length > 0 ? (
                                staffSummary.activeStaff.map((s) => (
                                  <div key={s.id} className="text-[11px] text-slate-200 font-mono-num">
                                    {s.name.split('(')[0].trim()} · {s.remainingWeeks}W
                                  </div>
                                ))
                              ) : (
                                <div className="text-[11px] text-slate-400">ยังไม่ได้จ้างโค้ชหรือกายภาพส่วนตัว</div>
                              )}
                            </div>

                            <div className="rounded-lg bg-[#0E151D] border border-slate-800 p-3 space-y-1.5">
                              <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                                <Home className="w-3.5 h-3.5" />
                                <span>ที่พัก &amp; ยานพาหนะ ({ownedAssets.length})</span>
                              </div>
                              {ownedAssets.length > 0 ? (
                                ownedAssets.map((a) => (
                                  <div key={a.id} className="text-[11px] text-slate-200 font-mono-num">
                                    {a.name.split('(')[0].trim()} (+{a.weeklyReputationGain} Rep/wk)
                                  </div>
                                ))
                              ) : (
                                <div className="text-[11px] text-slate-400">ยังไม่มีทรัพย์สินระดับโปร</div>
                              )}
                            </div>
                          </div>
                        </section>
                      </>
                    );
                  })()}

                  {/* Quick Honors Preview Strip */}
                  <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Award className="w-5 h-5 text-amber-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white">
                          ปลดล็อกป้ายเกียรติประวัติแล้ว {unlockedMilestonesCount} จาก {CAREER_MILESTONES.length} รายการ
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          เรตติ้งเฉลี่ยอาชีพ{' '}
                          <span className="font-mono-num text-amber-300 font-semibold">
                            {(player.careerRatedApps ?? 0) > 0
                              ? ((player.careerRatingSum ?? 0) / (player.careerRatedApps ?? 1)).toFixed(2)
                              : '-'}
                          </span>{' '}
                          · สูงสุด{' '}
                          <span className="font-mono-num text-emerald-300 font-semibold">
                            {(player.careerBestRating ?? 0) > 0 ? (player.careerBestRating ?? 0).toFixed(1) : '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sfx.playTap();
                        setProfileSubTab('honors');
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-xs font-bold text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      เปิดสมุดเกียรติประวัติ
                    </button>
                  </section>

                  {/* Career Log */}
                  <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-400" />
                      บันทึกเส้นทางค้าแข้ง
                    </h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {save.careerLogs.map((log) => (
                        <div
                          key={log.id}
                          className="flex items-start gap-3 text-xs py-2 border-b border-slate-800/70 last:border-0"
                        >
                          <span className="font-mono-num text-slate-400 shrink-0">
                            S{log.season}·W{log.week}
                          </span>
                          <span className="text-slate-200">{log.text}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CONTRACTS, TRANSFER REQUESTS & PERSONAL SPONSORS */}
        {activeTab === 'contract' && (
          <div className="space-y-6">
            {(() => {
              const sponsorSummary = getSponsorPortfolioSummary(save);
              return (
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playTap();
                      setContractSubTab('club_market');
                    }}
                    className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-2 ${
                      contractSubTab === 'club_market'
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                        : 'bg-[#131C24] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <Briefcase className="w-4 h-4 shrink-0" />
                    <span>สัญญา &amp; ตลาดย้ายทีม</span>
                    {(uniquePendingOffers.length > 0 || activeRumors.length > 0) && (
                      <span className="font-mono-num">
                        ({uniquePendingOffers.length > 0 ? uniquePendingOffers.length : activeRumors.length})
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playTap();
                      setContractSubTab('sponsors');
                    }}
                    className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-2 ${
                      contractSubTab === 'sponsors'
                        ? 'bg-amber-400 border-amber-300 text-slate-950'
                        : 'bg-[#131C24] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <Crown className="w-4 h-4 shrink-0" />
                    <span>แบรนด์สปอนเซอร์ส่วนตัว</span>
                    <span className="font-mono-num">
                      ({sponsorSummary.activeCount}/{sponsorSummary.maxSlots})
                    </span>
                    {sponsorSummary.activeWithWarnings > 0 && (
                      <span
                        className={`font-mono-num text-[11px] font-extrabold ${
                          contractSubTab === 'sponsors' ? 'text-rose-800' : 'text-amber-300'
                        }`}
                      >
                        · เตือน {sponsorSummary.activeWithWarnings}
                      </span>
                    )}
                  </button>
                </div>
              );
            })()}

            {contractSubTab === 'sponsors' ? (
              <SponsorsPanel
                save={save}
                onSignSponsor={handleSignSponsor}
                onTerminateSponsor={handleTerminateSponsor}
                onOpenShop={() => {
                  sfx.playTap();
                  setShowShopModal(true);
                }}
              />
            ) : (
              <div className="space-y-7">
            {/* Current Contract Details */}
            <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <ClubBadge club={currentClub} size={46} />
                  <div>
                    <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                      <span>{isFreeAgent ? 'สถานะปัจจุบัน' : 'สัญญาฉบับปัจจุบัน'}</span>
                      {!isFreeAgent && contract.loanFromClubId && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-semibold">
                          สัญญายืมตัว (ต้นสังกัด: {getClubById(contract.loanFromClubId).name})
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5">
                      {isFreeAgent
                        ? `นักเตะไร้สังกัด (Free Agent) · ${
                            preSeasonWeek < 0
                              ? `กำลังฝึกซ้อมช่วงปรีซีซั่น (W${preSeasonWeek})`
                              : 'มีข้อเสนอสัญญาอาชีพฉบับแรกเข้ามาแล้ว'
                          }`
                        : `${currentClub.name} · ${currentLeague.name}`}
                    </h2>
                  </div>
                </div>
                {!isFreeAgent && (
                  <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleRequestClubRenewal}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      ขอเจรจาต่อสัญญาใหม่
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRequestMode('request');
                        setShowRequestModal(true);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      ขอย้ายทีม (Request Transfer)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRequestMode('list');
                        setShowRequestModal(true);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-200 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      ขึ้นบัญชีย้ายทีม (Transfer List)
                    </button>
                  </div>
                )}
              </div>

              {!isFreeAgent && (
                <SquadRoleProgressionStrip
                  save={save}
                  startingChance={currentStartingChance}
                  rival={directRival}
                />
              )}

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">สโมสร</div>
                  <div className="text-sm font-semibold text-white mt-1 truncate">
                    {isFreeAgent ? 'ไร้สังกัด (Free Agent)' : currentClub.name}
                  </div>
                </div>
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">ค่าเหนื่อย / สัปดาห์</div>
                  <div className="font-mono-num text-base font-bold text-emerald-400 mt-1">
                    €{contract.wageWeekly.toLocaleString()}
                  </div>
                  {save.personalAgent ? (
                    <div className="text-[11px] text-amber-300 font-mono-num mt-0.5">
                      รับจริง €{computeNetWeeklyWage(contract.wageWeekly, save.personalAgent).netWage.toLocaleString()} (หัก {save.personalAgent.commissionPct}%)
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      โบนัสลง €{(contract.appearanceBonus ?? 0).toLocaleString()} · ยิง €{(contract.goalBonus ?? 0).toLocaleString()}
                    </div>
                  )}
                </div>
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">ระยะเวลาสัญญา</div>
                  <div className="font-mono-num text-base font-bold text-white mt-1">
                    {isFreeAgent ? 'ยังไม่เซ็นสัญญา' : `${contract.yearsLeft} ปี`}
                  </div>
                </div>
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">
                    {isFreeAgent ? 'สถานะ · Sharpness' : 'บทบาท · โอกาสตัวจริง'}
                  </div>
                  <div className="text-sm font-semibold text-amber-400 mt-1">
                    {isFreeAgent
                      ? `ไร้สังกัด (${Math.round(player.matchSharpness ?? 42)}%)`
                      : `${getSquadRoleLabelTh(contract.role)} (${currentStartingChance}%)`}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">มูลค่าตลาด · ค่าฉีกสัญญา</div>
                  <div className="font-mono-num text-base font-bold text-emerald-400 mt-1">
                    {formatMarketValueEur(currentMarketValue)}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono-num">
                    {isFreeAgent ? 'ย้ายฟรี (Free Transfer)' : `ฉีกสัญญา €${contract.releaseClause.toLocaleString()}`}
                  </div>
                </div>
              </div>

              {/* Coach Trust, Manager & Board Relationship Meters */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium inline-flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-amber-400" />
                      ความไว้ใจโค้ช
                    </span>
                    <span
                      className={`font-mono-num font-bold ${
                        managerTrust >= 78
                          ? 'text-emerald-400'
                          : managerTrust >= 58
                          ? 'text-sky-400'
                          : managerTrust >= 38
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {managerTrust}/100
                    </span>
                  </div>
                  <div className="h-2 bg-[#131C24] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        managerTrust >= 78
                          ? 'bg-emerald-400'
                          : managerTrust >= 58
                          ? 'bg-sky-400'
                          : managerTrust >= 38
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${managerTrust}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {Boolean(contract.tacticalFreedomUnlocked) || managerTrust >= 100
                        ? 'ความไว้ใจเต็ม 100%! โค้ชยกให้คุณเป็นแกนหลักในแผนการเล่นของสโมสร'
                        : 'เพดานตามบทบาท: สำรอง 40 · หมุนเวียน 65 · ตัวจริง 85 · ตัวหลัก 100 (40+ นัด)'}
                    </span>
                  </div>
                </div>

                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium inline-flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-emerald-400" />
                      ความสัมพันธ์ผู้จัดการทีม
                    </span>
                    <span
                      className={`font-mono-num font-bold ${
                        managerRelation >= 65
                          ? 'text-emerald-400'
                          : managerRelation >= 35
                          ? 'text-amber-400'
                          : managerRelation >= 18
                          ? 'text-slate-200'
                          : 'text-rose-400'
                      }`}
                    >
                      {managerRelation}/100
                    </span>
                  </div>
                  <div className="h-2 bg-[#131C24] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        managerRelation >= 65
                          ? 'bg-emerald-400'
                          : managerRelation >= 35
                          ? 'bg-amber-400'
                          : managerRelation >= 18
                          ? 'bg-slate-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${managerRelation}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {managerRelation < 18
                      ? 'ความสัมพันธ์ตึงเครียด: เสี่ยงถูกดรอปเป็นตัวสำรองในวันแข่ง'
                      : managerRelation < 35
                      ? 'เพิ่งเริ่มต้นร่วมงาน: โค้ชกำลังจับตาดูวินัยและทัศนคติของคุณ'
                      : managerRelation < 65
                      ? 'ความสัมพันธ์ระดับปานกลาง (ถึง 65+ ช่วยเพิ่มโอกาสลุ้นปลอกแขนกัปตัน)'
                      : 'ความสัมพันธ์ยอดเยี่ยมกับผู้จัดการทีม'}
                  </div>
                </div>

                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium inline-flex items-center gap-1.5">
                      <Shield className="w-4 h-4 text-sky-400" />
                      ความสัมพันธ์บอร์ดบริหาร
                    </span>
                    <span
                      className={`font-mono-num font-bold ${
                        boardRelation >= 65
                          ? 'text-emerald-400'
                          : boardRelation >= 35
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {boardRelation}/100
                    </span>
                  </div>
                  <div className="h-2 bg-[#131C24] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        boardRelation >= 65
                          ? 'bg-sky-400'
                          : boardRelation >= 35
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${boardRelation}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {contract.yearsLeft >= 2
                      ? `สัญญาเหลือ ${contract.yearsLeft} ปี หากขอย้ายทีมตอนนี้อาจถูกปฏิเสธหรือตั้งค่าตัวสูง`
                      : 'สัญญาเข้าสู่ปีสุดท้าย บอร์ดเปิดกว้างต่อการรับฟังข้อเสนอ'}
                  </div>
                </div>
              </div>

              {player.age >= 34 && (
                <div className="bg-[#0E151D] border border-amber-400/35 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Crown className="w-4 h-4 shrink-0" />
                      สถานะช่วงปลายอาชีพ · อายุ {player.age} ปี (บังคับแขวนสตั๊ดเมื่อครบ{' '}
                      {getPlayerMaxPlayingAge(player)} ปี)
                    </div>
                    <p className="text-xs text-slate-300">
                      {save.retireAtSeasonEnd
                        ? `ประกาศอำลาสนามแล้ว · ระบบจะเปิดโปสเตอร์สรุปเกียรติยศและบันทึกเข้าหอเกียรติยศเมื่อจบฤดูกาลที่ ${save.season}`
                        : 'คุณมีสิทธิ์ประกาศแขวนสตั๊ดหลังจบฤดูกาลนี้ เพื่อปิดฉากอาชีพอย่างสมเกียรติและจารึกชื่อใน Hall of Fame'}
                    </p>
                  </div>
                  {save.retireAtSeasonEnd ? (
                    <button
                      type="button"
                      onClick={handleCancelRetirement}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-200 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      ยกเลิกประกาศแขวนสตั๊ด
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAnnounceRetirement}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      ประกาศแขวนสตั๊ดหลังจบฤดูกาล
                    </button>
                  )}
                </div>
              )}

              {(contract.transferRequested || contract.transferListed || contract.lastRequestVerdict) && (
                <div
                  className={`rounded-lg px-4 py-3 text-xs border ${
                    contract.transferRequested || contract.transferListed
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      : 'bg-rose-950/40 border-rose-700/60 text-rose-200'
                  }`}
                >
                  {contract.lastRequestVerdict ? (
                    <div>{contract.lastRequestVerdict}</div>
                  ) : (
                    <span>
                      สถานะปัจจุบัน:{' '}
                      <strong>
                        {contract.transferRequested ? 'ยื่นเรื่องขอย้ายทีมแล้ว' : 'อยู่ในบัญชีย้ายทีม'}
                      </strong>
                      {contract.requestReason ? ` · เหตุผล: ${contract.requestReason}` : ''}
                    </span>
                  )}
                </div>
              )}
            </section>

            {/* Personal Agent Selection Section */}
            <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-amber-400" />
                    เอเย่นต์ส่วนตัว (Personal Agent · 3 ระดับ)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    เอเย่นต์ระดับสูงช่วยเพิ่มโอกาสได้ข้อเสนอจากสโมสรใหญ่ ดันเพดานต่อรองค่าเหนื่อย และผ่อนปรนเกณฑ์ Work Permit โดยหักส่วนแบ่ง % จากค่าเหนื่อยรายสัปดาห์
                  </p>
                </div>
                {save.personalAgent && (
                  <button
                    type="button"
                    onClick={handleDismissAgent}
                    className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#0E151D] hover:bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                  >
                    ยกเลิกสัญญาเอเย่นต์ (รับค่าเหนื่อย 100%)
                  </button>
                )}
              </div>

              {/* Current Active Agent Summary */}
              {(() => {
                const activeAgentDef = getPersonalAgentDef(save.personalAgent?.tier);
                const netCalc = computeNetWeeklyWage(contract.wageWeekly, save.personalAgent);
                return (
                  <div
                    className={`rounded-lg border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      activeAgentDef
                        ? 'bg-amber-500/10 border-amber-500/35'
                        : 'bg-[#0E151D] border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-white flex flex-wrap items-center gap-2">
                        <span>
                          สถานะปัจจุบัน:{' '}
                          {activeAgentDef ? (
                            <span className="text-amber-300">{activeAgentDef.nameTh}</span>
                          ) : (
                            <span className="text-slate-300">ไม่มีเอเย่นต์ (เจรจาด้วยตัวเอง)</span>
                          )}
                        </span>
                        {activeAgentDef && (
                          <span className="font-mono-num text-[11px] bg-amber-400/15 border border-amber-400/30 text-amber-300 px-2 py-0.5 rounded">
                            ส่วนแบ่ง {activeAgentDef.commissionPct}%
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-300 font-mono-num">
                        {activeAgentDef
                          ? `ค่าเหนื่อยเต็ม €${netCalc.gross.toLocaleString()} − ค่านายหน้า €${netCalc.commissionFee.toLocaleString()} = รับสุทธิ €${netCalc.netWage.toLocaleString()}/สัปดาห์`
                          : `รับค่าเหนื่อยเต็มจำนวน €${netCalc.gross.toLocaleString()}/สัปดาห์ ไม่มีค่าธรรมเนียมรายสัปดาห์`}
                      </div>
                    </div>
                    {activeAgentDef && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
                        <span className="px-2.5 py-1 rounded bg-[#0E151D] border border-slate-700 text-emerald-300">
                          เพดานสโมสร +{activeAgentDef.bigClubPrestigeBoost} Rep
                        </span>
                        <span className="px-2.5 py-1 rounded bg-[#0E151D] border border-slate-700 text-sky-300">
                          ต่อรอง +{activeAgentDef.negotiationCeilingBoostPct}%
                        </span>
                        <span className="px-2.5 py-1 rounded bg-[#0E151D] border border-slate-700 text-amber-300">
                          Work Permit +{activeAgentDef.workPermitPointsBonus}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {agentNotice && (
                <div
                  className={`rounded-lg px-3.5 py-2.5 text-xs border ${
                    agentNotice.tone === 'emerald'
                      ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-700/60 text-rose-200'
                  }`}
                >
                  {agentNotice.text}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {PERSONAL_AGENTS.map((agent) => {
                  const isHired = save.personalAgent?.tier === agent.tier;
                  const canAfford = save.bankBalance >= agent.retainerFee;
                  return (
                    <div
                      key={agent.tier}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                        isHired
                          ? 'bg-[#0E151D] border-amber-400/70 shadow-lg shadow-amber-950/20'
                          : 'bg-[#0E151D] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                              {agent.nameEn}
                            </div>
                            <h4 className="text-sm font-bold text-white mt-0.5">{agent.nameTh}</h4>
                          </div>
                          <span
                            className={`font-mono-num text-xs font-bold px-2 py-1 rounded border shrink-0 ${
                              agent.tier === 'super_agent'
                                ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                                : agent.tier === 'continental'
                                ? 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                                : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                            }`}
                          >
                            หัก {agent.commissionPct}%
                          </span>
                        </div>

                        <p className="text-xs text-slate-400 leading-relaxed">{agent.taglineTh}</p>

                        <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-mono-num">
                          <div className="bg-[#131C24] border border-slate-800 rounded p-1.5">
                            <span className="text-slate-400 block text-[10px]">ทีมใหญ่</span>
                            <span className="text-emerald-400 font-bold">+{agent.bigClubPrestigeBoost} Rep</span>
                          </div>
                          <div className="bg-[#131C24] border border-slate-800 rounded p-1.5">
                            <span className="text-slate-400 block text-[10px]">เพดานเจรจา</span>
                            <span className="text-sky-400 font-bold">+{agent.negotiationCeilingBoostPct}%</span>
                          </div>
                          <div className="bg-[#131C24] border border-slate-800 rounded p-1.5">
                            <span className="text-slate-400 block text-[10px]">ใบอนุญาต</span>
                            <span className="text-amber-400 font-bold">+{agent.workPermitPointsBonus} แต้ม</span>
                          </div>
                        </div>

                        <ul className="space-y-1.5 text-[11px] text-slate-300">
                          {agent.perks.map((perk) => (
                            <li key={perk} className="flex items-start gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">ค่าเซ็นสัญญาแรกเข้า</span>
                          <span
                            className={`font-mono-num font-bold ${
                              agent.retainerFee === 0
                                ? 'text-emerald-400'
                                : canAfford
                                ? 'text-white'
                                : 'text-rose-400'
                            }`}
                          >
                            {agent.retainerFee === 0 ? 'ฟรี (€0)' : `€${agent.retainerFee.toLocaleString()}`}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isHired || !canAfford}
                          onClick={() => handleHireAgent(agent.tier)}
                          className={`w-full min-h-[44px] py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            isHired
                              ? 'bg-amber-400/20 border border-amber-400/50 text-amber-300'
                              : canAfford
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 border border-slate-700'
                          }`}
                        >
                          {isHired
                            ? 'กำลังดูแลสัญญาของคุณ'
                            : !canAfford
                            ? 'ยอดเงินคงเหลือไม่พอ'
                            : save.personalAgent
                            ? `เปลี่ยนมาจ้าง (${agent.commissionPct}%)`
                            : `จ้างเอเย่นต์นี้ (${agent.commissionPct}%)`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Transfer Window & Scouting Eligibility Status */}
            <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${
                        transferWindowStatus.canReceiveOffers
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                          : transferWindowStatus.isWindowOpen
                          ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {transferWindowStatus.windowLabelTh}
                    </span>
                    <span className="text-xs text-slate-400 font-mono-num">
                      ตลาดหน้าหนาว W18–22 · ตลาดซัมเมอร์หลังจบฤดูกาล
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    {transferWindowStatus.canReceiveOffers
                      ? 'ตลาดเปิดและลงสนามครบเกณฑ์แล้ว — สโมสรที่ผ่านเงื่อนไขสามารถยื่นข้อเสนอเข้ามาได้ (สุ่มรายสัปดาห์ ~20–30%)'
                      : transferWindowStatus.blockReasonTh}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 shrink-0 text-xs">
                  <div className="bg-[#0E151D] border border-slate-800 rounded-lg px-3 py-2">
                    <div className="text-[10px] text-slate-400">ลงสนามเกณฑ์ตลาด</div>
                    <div
                      className={`font-mono-num font-bold ${
                        transferWindowStatus.meetsAppsRequirement ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {transferWindowStatus.appsCount}/{transferWindowStatus.minAppsRequired} นัด
                    </div>
                  </div>
                  <div className="bg-[#0E151D] border border-slate-800 rounded-lg px-3 py-2">
                    <div className="text-[10px] text-slate-400">ฟอร์ม 10 นัดล่าสุด</div>
                    <div
                      className={`font-mono-num font-bold ${
                        recentMatchForm.hasOutstandingForm ? 'text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      {recentMatchForm.ratedCount > 0 ? recentMatchForm.avgRating10.toFixed(2) : '-'} / 7.5+
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Transfer Rumors Feed */}
            <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Newspaper className="w-5 h-5 text-sky-400" />
                    ข่าวลือความสนใจจากแมวมอง (Scout Rumors · {activeRumors.length})
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    ช่วงตลาดปิดจะแสดงเฉพาะข่าวลือแมวมอง ส่วนช่วงตลาดเปิด &amp; ลงสนามครบ 12 นัดจึงจะยื่นข้อเสนอจริงได้
                  </p>
                </div>
              </div>

              {activeRumors.length === 0 ? (
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-5 text-xs text-slate-400 text-center">
                  ยังไม่มีข่าวลือย้ายทีมในขณะนี้ — โชว์ฟอร์มเด่นในสนามหรืออัปเกรด OVR เพื่อดึงดูดความสนใจจากแมวมอง
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {activeRumors.map((rumor) => {
                    const rumorClub = getClubById(rumor.clubId);
                    const rumorLeague = getLeagueById(rumor.leagueId);
                    const rumorCountry = getCountryByCode(rumorLeague.countryCode);
                    const estDiff = rumor.estimatedWageWeekly - contract.wageWeekly;
                    const alreadyOffered = uniquePendingOffers.some(
                      (o) => resolveClubId(o.clubId) === rumorClub.id
                    );
                    const interestText =
                      rumor.interestLevel === 'imminent_bid'
                        ? 'เตรียมยื่นข้อเสนอ'
                        : rumor.interestLevel === 'strong_interest'
                        ? 'สนใจจริงจัง'
                        : 'กำลังจับตามอง';

                    return (
                      <div
                        key={rumor.id}
                        className="bg-[#0E151D] border border-slate-800 rounded-xl p-4 space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ClubBadge club={rumorClub} size={38} />
                              <div className="min-w-0">
                                <div className="text-[11px] text-slate-400 truncate">
                                  {rumorCountry.flag} {rumorLeague.name} · Rep {rumorClub.prestige}
                                </div>
                                <div className="text-sm font-bold text-white truncate">{rumorClub.name}</div>
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-bold shrink-0 ${
                                rumor.interestLevel === 'imminent_bid'
                                  ? 'text-emerald-400'
                                  : rumor.interestLevel === 'strong_interest'
                                  ? 'text-amber-400'
                                  : 'text-sky-400'
                              }`}
                            >
                              {interestText}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="text-[11px] text-slate-500 font-mono-num">
                              {rumor.sourceName} · S{rumor.season} W{rumor.week}
                            </div>
                            <div className="text-xs font-bold text-slate-100 leading-snug">
                              {rumor.headline}
                            </div>
                            <p className="text-[11px] text-slate-400 leading-relaxed">{rumor.reasonText}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs pt-0.5">
                            <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2">
                              <span className="text-[10px] text-slate-400 block">ค่าเหนื่อยคาดการณ์</span>
                              <span className="font-mono-num font-bold text-white">
                                €{rumor.estimatedWageWeekly.toLocaleString()}
                              </span>
                              <span
                                className={`ml-1 font-mono-num text-[10px] ${
                                  estDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                ({estDiff >= 0 ? '+' : ''}
                                {estDiff.toLocaleString()})
                              </span>
                            </div>
                            <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2">
                              <span className="text-[10px] text-slate-400 block">บทบาทที่คาดว่าจะได้รับ</span>
                              <span className="font-semibold text-amber-400">
                                {getSquadRoleLabelTh(rumor.estimatedRole)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          {alreadyOffered || rumor.convertedToOffer ? (
                            <span className="flex-1 text-center py-2 px-3 rounded-lg bg-emerald-950/40 border border-emerald-700/50 text-emerald-300 text-xs font-semibold">
                              ยื่นข้อเสนอแล้วด้านล่าง
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!transferWindowStatus.canReceiveOffers}
                              onClick={() => handleRequestOfferFromRumor(rumor.id)}
                              className="flex-1 min-h-[40px] py-2 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-400 disabled:border disabled:border-slate-700 text-slate-950 font-bold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                            >
                              {transferWindowStatus.canReceiveOffers
                                ? 'ติดต่อรับข้อเสนอทางการ'
                                : transferWindowStatus.isWindowOpen
                                ? `ต้องลงครบ 12 นัด (${transferWindowStatus.appsCount}/12)`
                                : 'รอตลาดเปิด (W18–22 / ซัมเมอร์)'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDismissRumor(rumor.id)}
                            className="min-h-[40px] py-2 px-3 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-300 font-medium text-xs transition-colors cursor-pointer"
                          >
                            ไม่สนใจ
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Incoming Transfer Offers */}
            <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-emerald-400" />
                    ข้อเสนอจากสโมสรต่างๆ ({uniquePendingOffers.length})
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    กดเจรจาสัญญาเพื่อต่อรองค่าเหนื่อย โบนัส บทบาท และระยะเวลาสัญญาได้เอง
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!transferWindowStatus.canReceiveOffers}
                  onClick={handleCheckTransferMarket}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] disabled:opacity-45 disabled:cursor-not-allowed border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {transferWindowStatus.canReceiveOffers
                    ? 'เช็กตลาดหาข้อเสนอใหม่'
                    : transferWindowStatus.isWindowOpen
                    ? `รอลงครบ 12 นัด (${transferWindowStatus.appsCount}/12)`
                    : 'ตลาดปิด (รอ W18–22 / ซัมเมอร์)'}
                </button>
              </div>

              {marketNotice && (
                <div
                  className={`rounded-lg px-3.5 py-2.5 text-xs border ${
                    marketNotice.tone === 'emerald'
                      ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200'
                      : marketNotice.tone === 'amber'
                      ? 'bg-amber-950/40 border-amber-700/60 text-amber-200'
                      : 'bg-rose-950/40 border-rose-700/60 text-rose-200'
                  }`}
                >
                  {marketNotice.text}
                </div>
              )}

              {uniquePendingOffers.length === 0 ? (
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-8 text-center space-y-2">
                  <div className="text-sm font-medium text-slate-300">
                    {transferWindowStatus.canReceiveOffers
                      ? 'ยังไม่มีข้อเสนอใหม่เข้ามาในขณะนี้'
                      : 'ยังไม่เปิดรับข้อเสนอเซ็นสัญญาในขณะนี้'}
                  </div>
                  <p className="text-xs text-slate-400">
                    {transferWindowStatus.canReceiveOffers
                      ? 'ระบบจะสุ่มโอกาสเกิดข้อเสนอรายสัปดาห์ 20–30% เมื่อมีสโมสรที่ผ่านเกณฑ์ หรือสามารถกดเช็กตลาด / ต่อสัญญาสโมสรเดิมได้'
                      : transferWindowStatus.blockReasonTh}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {uniquePendingOffers.map((offer) => {
                    const offerClub = getClubById(offer.clubId);
                    const offerLeague = getLeagueById(offer.leagueId);
                    const leagueCountry = getCountryByCode(offerLeague.countryCode);
                    const wageDiff = offer.wageWeekly - contract.wageWeekly;
                    const startingChance = calculateStartingChance(player.ovr, offerClub.prestige, offer.role, 78);
                    const walkedAway = offer.negotiationStatus === 'walked_away';
                    const isLoanOffer = offer.offerType === 'loan';
                    return (
                      <div
                        key={offer.id}
                        className={`bg-[#0E151D] border rounded-xl p-4 sm:p-5 space-y-4 flex flex-col justify-between ${
                          walkedAway
                            ? 'border-rose-800/70 opacity-75'
                            : offer.isRenewal
                            ? 'border-emerald-500/50'
                            : isLoanOffer
                            ? 'border-amber-500/45'
                            : 'border-slate-800'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <ClubBadge club={offerClub} size={42} className="mt-0.5" />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                      offer.isRenewal
                                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                        : isLoanOffer
                                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                        : 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                                    }`}
                                  >
                                    {offer.isRenewal
                                      ? 'ต่อสัญญาฉบับใหม่'
                                      : isLoanOffer
                                      ? 'ข้อเสนอยืมตัว (Loan · 1 ปี)'
                                      : 'ข้อเสนอย้ายทีมถาวร'}
                                  </span>
                                  <span>
                                    {leagueCountry.flag} {offerLeague.name}
                                  </span>
                                </div>
                                <h4 className="text-lg font-bold text-white mt-0.5 truncate">{offerClub.name}</h4>
                                <div className="text-[11px] text-slate-400">
                                  {getClubReputationLabel(offerClub.prestige)} · โอกาสลงตัวจริง {startingChance}%
                                </div>
                              </div>
                            </div>
                            <span className="font-mono-num text-xs font-semibold text-amber-400 shrink-0">
                              Rep {offerClub.prestige}
                            </span>
                          </div>

                          <p className="text-xs text-slate-300">{offer.pitchNote}</p>

                          <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="bg-[#131C24] border border-slate-800 rounded-lg p-2.5">
                              <span className="text-slate-400 block">ค่าเหนื่อย/สัปดาห์</span>
                              <span className="font-mono-num font-bold text-white text-sm">
                                €{offer.wageWeekly.toLocaleString()}
                              </span>
                              <span
                                className={`ml-1.5 font-mono-num text-[11px] ${
                                  wageDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                ({wageDiff >= 0 ? '+' : ''}
                                {wageDiff.toLocaleString()})
                              </span>
                            </div>
                            <div className="bg-[#131C24] border border-slate-800 rounded-lg p-2.5">
                              <span className="text-slate-400 block">บทบาท · สัญญา</span>
                              <span className="font-semibold text-amber-400">
                                {getSquadRoleLabelTh(offer.role)}
                              </span>
                              <span className="text-slate-400">
                                {' '}
                                · {isLoanOffer ? 'ยืมตัว 1 ปี' : `${offer.contractYears} ปี`}
                              </span>
                            </div>
                            <div className="bg-[#131C24] border border-slate-800 rounded-lg p-2.5">
                              <span className="text-slate-400 block">โบนัสลงสนาม / ยิงประตู</span>
                              <span className="font-mono-num font-semibold text-emerald-400">
                                €{offer.appearanceBonus.toLocaleString()} / €{offer.goalBonus.toLocaleString()}
                              </span>
                            </div>
                            <div className="bg-[#131C24] border border-slate-800 rounded-lg p-2.5">
                              <span className="text-slate-400 block">
                                {isLoanOffer ? 'ค่ายืมตัว · โบนัสย้าย' : 'โบนัสเซ็น · ค่าฉีก'}
                              </span>
                              <span className="font-mono-num font-semibold text-slate-200">
                                {isLoanOffer
                                  ? `€0 · €${offer.signingBonus.toLocaleString()}`
                                  : `€${offer.signingBonus.toLocaleString()} · €${offer.releaseClause.toLocaleString()}`}
                              </span>
                            </div>
                          </div>

                          {offer.clubFeedback && (
                            <div
                              className={`rounded-lg p-2.5 text-xs border ${
                                walkedAway
                                  ? 'bg-rose-950/50 border-rose-700 text-rose-200'
                                  : offer.negotiationStatus === 'accepted'
                                  ? 'bg-emerald-950/40 border-emerald-700 text-emerald-200'
                                  : 'bg-amber-950/30 border-amber-700/50 text-amber-200'
                              }`}
                            >
                              {offer.clubFeedback}
                            </div>
                          )}

                          {/* Work Permit / Foreign Quota Result */}
                          <div
                            className={`rounded-lg p-3 text-xs border flex items-start gap-2 ${
                              offer.workPermit.eligible
                                ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-200'
                                : 'bg-rose-950/40 border-rose-700/60 text-rose-200'
                            }`}
                          >
                            {offer.workPermit.eligible ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="font-semibold">{offer.workPermit.statusLabel}</div>
                              <div className="text-[11px] opacity-90 mt-0.5">{offer.workPermit.reason}</div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          <button
                            type="button"
                            disabled={!offer.workPermit.eligible || walkedAway}
                            onClick={() => handleAcceptOffer(offer)}
                            className="flex-1 min-h-[44px] py-2.5 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {offer.isRenewal
                              ? 'ตกลงต่อสัญญา'
                              : isLoanOffer
                              ? 'ตกลงย้ายแบบยืมตัว'
                              : 'ตกลงเซ็นสัญญา'}
                          </button>
                          {!walkedAway && offer.workPermit.eligible && (
                            <button
                              type="button"
                              onClick={() => handleOpenNegotiation(offer)}
                              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Handshake className="w-3.5 h-3.5" />
                              เจรจาต่อรอง
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRejectOffer(offer.id)}
                            className="min-h-[44px] py-2.5 px-3 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-300 font-medium text-xs transition-colors cursor-pointer"
                          >
                            {walkedAway ? 'ปิดดีลนี้' : 'ปฏิเสธ'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: GLOBAL LEAGUES & INTERNATIONAL SYSTEM */}
        {activeTab === 'world' && (
          <div className="space-y-6">
            {/* Sub-tab Switcher: Club Leagues vs European Cups vs National Team Tournaments */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#131C24] border border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    sfx.playTap();
                    setWorldSubTab('leagues');
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    worldSubTab === 'leagues'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>ลีกสโมสรทั่วโลก ({LEAGUES.length} ลีก)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.playTap();
                    setWorldSubTab('europe');
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    worldSubTab === 'europe'
                      ? 'bg-gradient-to-r from-sky-400 to-amber-300 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Star className="w-4 h-4 shrink-0" />
                  <span>ถ้วยยุโรป (Champions / Europa)</span>
                  {save.pendingEuropeanMatch && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-black ${
                        worldSubTab === 'europe'
                          ? 'bg-slate-950/20 text-slate-950'
                          : 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                      }`}
                    >
                      กลางสัปดาห์
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.playTap();
                    setWorldSubTab('intl');
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    worldSubTab === 'intl'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Flag className="w-4 h-4 shrink-0" />
                  <span>ทัวร์นาเมนต์ทีมชาติ</span>
                  {save.activeIntlCallup && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-black ${
                        worldSubTab === 'intl'
                          ? 'bg-slate-950/20 text-slate-950'
                          : 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                      }`}
                    >
                      {save.activeIntlCallup.status === 'pending' ? 'หมายเรียก' : 'กำลังแข่ง'}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {worldSubTab === 'intl' ? (
              <InternationalTournamentView
                save={save}
                onOpenCallupModal={() => {
                  sfx.playTap();
                  setShowIntlModal(true);
                }}
                onPlayIntlMatch={() => {
                  const ntPlan = prepareNationalTeamLiveMatch(save);
                  if (ntPlan) {
                    sfx.playWhistle();
                    setActiveLiveMatch(ntPlan);
                  } else {
                    setShowIntlModal(true);
                  }
                }}
              />
            ) : worldSubTab === 'europe' ? (
              <EuropeanCupView
                save={save}
                onPlayEuropeanMatch={() => {
                  if (save.pendingEuropeanMatch && player.injuryWeeks > 0) {
                    const nextSave = resolveInjuredEuropeanMatch(save);
                    sfx.playWhistle();
                    onUpdateSave(nextSave);
                    emitMatchFeedback(save, nextSave);
                    if (nextSave.lastMatch) {
                      setVisibleEventCount(getKeyMatchEvents(nextSave.lastMatch.events, nextSave.lastMatch.rating).length);
                      setShowMatchReport(true);
                    }
                    return;
                  }
                  const euPlan = prepareEuropeanLiveMatch(save);
                  if (euPlan) {
                    sfx.playWhistle();
                    setActiveLiveMatch(euPlan);
                  }
                }}
              />
            ) : (
              <div className="space-y-7">
            {/* Continent Selector */}
            <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-emerald-400 shrink-0" />
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    โครงสร้างลีกทั่วโลก ({LEAGUES.length} ลีก · 6 ทวีป)
                  </h2>
                </div>

                {/* Tier Filter */}
                <div className="flex items-center gap-1 p-1 bg-[#0E151D] border border-slate-800 rounded-lg">
                  {(
                    [
                      ['all', 'ทุกระดับ'],
                      [1, 'Tier 1'],
                      [2, 'Tier 2'],
                    ] as const
                  ).map(([tierVal, label]) => (
                    <button
                      key={String(tierVal)}
                      type="button"
                      onClick={() => {
                        sfx.playTap();
                        setWorldTierFilter(tierVal);
                        const match = LEAGUES.find(
                          (l) => l.continent === worldContinent && (tierVal === 'all' || l.tier === tierVal)
                        );
                        if (match) setSelectedLeagueId(match.id);
                      }}
                      className={`min-h-[38px] px-3 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                        worldTierFilter === tierVal ? 'bg-slate-100 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex overflow-x-auto sm:flex-wrap gap-2 pb-1 sm:pb-0">
                {CONTINENTS.map((cont) => (
                  <button
                    key={cont.id}
                    type="button"
                    onClick={() => {
                      sfx.playTap();
                      setWorldContinent(cont.id);
                      setWorldNotice(null);
                      const first =
                        LEAGUES.find(
                          (l) => l.continent === cont.id && (worldTierFilter === 'all' || l.tier === worldTierFilter)
                        ) || LEAGUES.find((l) => l.continent === cont.id);
                      if (first) setSelectedLeagueId(first.id);
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      worldContinent === cont.id
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                        : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {cont.labelTh}
                  </button>
                ))}
              </div>

              {worldContinent === 'Europe' && (
                <div className="rounded-xl border border-sky-500/40 bg-gradient-to-r from-[#081533] via-[#0B1E47] to-[#0D1A2B] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Star className="w-4 h-4 text-amber-300 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-white truncate">
                        ฟุตบอลถ้วยสโมสรยุโรป · European Champions Cup &amp; Europa Cup
                      </div>
                      <div className="text-[11px] text-sky-200 truncate">
                        64 สโมสรชั้นนำจากลีกยุโรป (แบ่งกลุ่ม 8 กลุ่ม + รอบน็อกเอาต์ถึงนัดชิงชนะเลิศ)
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playTap();
                      setWorldSubTab('europe');
                    }}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-sky-400 to-amber-300 hover:from-sky-300 hover:to-amber-200 text-slate-950 font-extrabold text-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    เปิดหน้าถ้วยยุโรป
                  </button>
                </div>
              )}

              {/* Leagues in Selected Continent */}
              {continentLeagues.length === 0 ? (
                <div className="text-xs text-slate-400 py-4">
                  ไม่มีลีกในระดับที่เลือกสำหรับทวีปนี้ ลองเลือก &quot;ทุกระดับ&quot; เพื่อดูลีกทั้งหมด
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {continentLeagues.map((lg) => {
                    const lgCountry = getCountryByCode(lg.countryCode);
                    const isCurrent = lg.id === currentLeague.id;
                    return (
                      <button
                        key={lg.id}
                        type="button"
                        onClick={() => {
                          sfx.playTap();
                          setSelectedLeagueId(lg.id);
                          setWorldNotice(null);
                        }}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                          selectedLeagueId === lg.id
                            ? 'bg-emerald-500/10 border-emerald-500'
                            : 'bg-[#0E151D] border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span>
                            {lgCountry.flag} Tier {lg.tier} · {getClubsInLeague(lg.id).length} ทีม ({getLeagueTotalMatches(lg.id)} นัด)
                          </span>
                          <span className="font-mono-num text-amber-400">
                            Strength {lg.difficulty} · Rep {lg.prestige}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white mt-1">
                          {lg.name} {isCurrent ? '(ลีกของคุณ)' : ''}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          ค่าเหนื่อยเฉลี่ย €{lg.avgWeeklyWage.toLocaleString()}/สัปดาห์ · โควตาต่างชาติ {lg.foreignQuotaMax}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {worldNotice && (
                <div className="bg-emerald-950/40 border border-emerald-700/60 rounded-lg px-4 py-3 text-xs text-emerald-200 flex items-center justify-between gap-3">
                  <span>{worldNotice}</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('contract')}
                    className="px-3 py-1 rounded bg-emerald-500 text-slate-950 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    ไปหน้าเจรจา
                  </button>
                </div>
              )}
            </section>

            {/* Selected League Details, Quota & Standings */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* League Rules & Interested Clubs */}
              <div className="lg:col-span-5 space-y-5">
                <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-white">{displayedLeague.name}</h3>
                    <span className="font-mono-num text-xs text-emerald-400">
                      Tier {displayedLeague.tier}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 space-y-2">
                    <div className="flex justify-between py-1.5 border-b border-slate-800">
                      <span className="text-slate-400">โครงสร้างลีก (เหย้า-เยือน 2 รอบ)</span>
                      <span className="font-mono-num font-semibold text-emerald-300">
                        {displayedStandings.length} ทีม · {getLeagueTotalMatches(displayedLeague.id)} นัด/ฤดูกาล
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-800">
                      <span className="text-slate-400">ความแข็งแกร่งลีก / ความนิยม</span>
                      <span className="font-mono-num font-semibold">
                        {displayedLeague.difficulty} / {displayedLeague.prestige}
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-800">
                      <span className="text-slate-400">ความเข้มงวด Work Permit</span>
                      <span className="font-semibold text-amber-400">
                        {displayedLeague.workPermitStrictness === 'Strict'
                          ? 'เข้มงวดสูง (GBE)'
                          : displayedLeague.workPermitStrictness === 'Moderate'
                          ? 'ปานกลาง'
                          : 'ยืดหยุ่น / ไม่มี'}
                      </span>
                    </div>
                    <div className="pt-1 text-slate-300 leading-relaxed">
                      <span className="text-slate-400 block mb-0.5">กฎโควตาต่างชาติ:</span>
                      {displayedLeague.foreignQuotaNote}
                    </div>
                  </div>
                </section>

                <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-400" />
                    สโมสร ความน่าสนใจ และโอกาสลงตัวจริง
                  </h3>
                  <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {interestedClubsInWorld.map(({ club, wp, interested, blockReason, startingChance, estimatedRole }) => (
                      <div
                        key={club.id}
                        className="bg-[#0E151D] border border-slate-800 rounded-lg p-3 text-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <ClubBadge club={club} size={34} />
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">{club.name}</div>
                              <div className="text-[11px] text-slate-400">
                                Rep <span className="font-mono-num text-amber-400">{club.prestige}</span> ·{' '}
                                {getClubReputationLabel(club.prestige)}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`font-medium shrink-0 ${
                              club.id === currentClub.id
                                ? 'text-sky-400'
                                : interested
                                ? 'text-emerald-400'
                                : wp.eligible
                                ? 'text-slate-400'
                                : 'text-rose-400'
                            }`}
                          >
                            {club.id === currentClub.id
                              ? 'สโมสรปัจจุบัน'
                              : interested
                              ? 'พร้อมเปิดเจรจา'
                              : wp.eligible
                              ? 'ยังไม่ผ่านเกณฑ์ย้ายทีม'
                              : 'ติดกฎ Work Permit/โควตา'}
                          </span>
                        </div>
                        {!interested && club.id !== currentClub.id && blockReason && (
                          <div className="text-[11px] text-amber-300/90 leading-snug">
                            {blockReason}
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>
                            โอกาสลงตัวจริง:{' '}
                            <strong className="font-mono-num text-slate-200">{startingChance}%</strong> (
                            {getSquadRoleLabelTh(estimatedRole)})
                          </span>
                          <span>
                            ต่างชาติ {club.foreignSlotsUsed}/{displayedLeague.foreignQuotaMax}
                          </span>
                        </div>
                        {interested && (
                          <button
                            type="button"
                            onClick={() => handleApplyToClub(club)}
                            className="w-full min-h-[44px] py-2 px-3 rounded-md bg-[#16202A] hover:bg-emerald-500 hover:text-slate-950 border border-slate-700 hover:border-emerald-400 text-emerald-300 font-medium transition-colors cursor-pointer"
                          >
                            {transferWindowStatus.canReceiveOffers
                              ? 'ส่งโปรไฟล์ขอรับข้อเสนอสัญญา'
                              : 'ส่งโปรไฟล์ให้แมวมองติดตาม (ตลาดปิด)'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Standings Table (Hidden while Free Agent during Pre-Season) */}
              {isFreeAgent ? (
                <section className="lg:col-span-7 bg-[#131C24] border border-slate-800 rounded-xl p-6 sm:p-10 text-center flex flex-col items-center justify-center gap-4 min-h-[340px]">
                  <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5 max-w-md">
                    <div className="text-xs font-mono-num font-bold text-amber-300 uppercase tracking-wider">
                      STANDINGS LOCKED · FREE AGENT
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-white">
                      ซ่อนตารางคะแนนลีกชั่วคราวระหว่างปรีซีซั่น
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      คุณยังอยู่ในสถานะนักเตะไร้สังกัด ระบบจะซ่อนตารางคะแนนลีกไว้ชั่วคราวจนกว่าจะจบปรีซีซั่น 3 สัปดาห์และเซ็นสัญญาอาชีพฉบับแรกกับสโมสร
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playTap();
                      setActiveTab(preSeasonWeek === 0 ? 'contract' : 'matchday');
                    }}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-colors cursor-pointer"
                  >
                    {preSeasonWeek === 0 ? 'ดูข้อเสนอสัญญาอาชีพ' : 'กลับไปหน้าปรีซีซั่น'}
                  </button>
                </section>
              ) : (() => {
                const zones = getLeagueStandingsZones(displayedLeague, displayedStandings.length);
                const maxPlayedInView = Math.max(0, ...displayedStandings.map((r) => r.played));
                return (
                  <section className="lg:col-span-7 bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-400 shrink-0" />
                        <span>
                          ตารางคะแนน {displayedLeague.name} ({displayedStandings.length} ทีม)
                        </span>
                      </h3>
                      <span className="text-xs text-slate-400 font-mono-num">
                        {displayedLeague.id === currentLeague.id
                          ? `นัดที่ ${save.week}/${save.totalWeeksInSeason}`
                          : `แข่งแล้ว ${maxPlayedInView}/${zones.totalMatches} นัด`}
                      </span>
                    </div>

                    {/* Zone Legend */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 bg-[#0E151D] border border-slate-800/80 rounded-lg px-3 py-2 text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" />
                        <span>อันดับ 1 จ่าฝูง/แชมป์</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" />
                        <span>{zones.topZoneLabel}</span>
                      </span>
                      {zones.playoffLabel && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block" />
                          <span>{zones.playoffLabel}</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" />
                        <span>{zones.relegationLabel}</span>
                      </span>
                    </div>

                    <div className="sm:hidden text-[11px] text-slate-400">
                      เลื่อนซ้าย-ขวาในตารางเพื่อดูสถิติครบทุกคอลัมน์
                    </div>

                    <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                      <table className="w-full min-w-[540px] text-xs text-left border-collapse">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-800">
                            <th className="py-2 pl-2 pr-2 sticky left-0 z-10 bg-[#131C24] w-9">#</th>
                            <th className="py-2 pr-3 sticky left-9 z-10 bg-[#131C24] min-w-[155px]">สโมสร</th>
                            <th className="py-2 px-2 text-right font-mono-num">แข่ง</th>
                            <th className="py-2 px-2 text-right font-mono-num">ชนะ</th>
                            <th className="py-2 px-2 text-right font-mono-num">เสมอ</th>
                            <th className="py-2 px-2 text-right font-mono-num">แพ้</th>
                            <th className="py-2 px-2 text-right font-mono-num">ได้:เสีย</th>
                            <th className="py-2 px-2 text-right font-mono-num">ต่าง</th>
                            <th className="py-2 pl-2 pr-1 text-right font-mono-num">คะแนน</th>
                          </tr>
                        </thead>
                        <tbody>
                          {displayedStandings.map((row, idx) => {
                            const rank = idx + 1;
                            const c = getClubById(row.clubId);
                            const isMine = c.id === currentClub.id;
                            const gd = row.gf - row.ga;
                            const zone = getRankZone(rank, zones);
                            const prevZone = idx > 0 ? getRankZone(rank - 1, zones) : zone;
                            const hasZoneDivider = idx > 0 && zone !== prevZone;

                            const zoneBarClass =
                              zone === 'champion'
                                ? 'border-l-[3px] border-l-amber-400'
                                : zone === 'promotion' || zone === 'continental'
                                ? 'border-l-[3px] border-l-emerald-400'
                                : zone === 'playoff'
                                ? 'border-l-[3px] border-l-sky-400'
                                : zone === 'relegation'
                                ? 'border-l-[3px] border-l-rose-500'
                                : 'border-l-[3px] border-l-transparent';

                            const rankTextClass =
                              zone === 'champion'
                                ? 'text-amber-300 font-bold'
                                : zone === 'promotion' || zone === 'continental'
                                ? 'text-emerald-300 font-semibold'
                                : zone === 'playoff'
                                ? 'text-sky-300 font-semibold'
                                : zone === 'relegation'
                                ? 'text-rose-400 font-semibold'
                                : 'text-slate-400';

                            const rowZoneBg = isMine
                              ? 'bg-emerald-500/15 text-emerald-200 font-semibold'
                              : zone === 'champion'
                              ? 'bg-amber-500/[0.05] text-slate-100'
                              : zone === 'promotion' || zone === 'continental'
                              ? 'bg-emerald-500/[0.04] text-slate-200'
                              : zone === 'playoff'
                              ? 'bg-sky-500/[0.04] text-slate-200'
                              : zone === 'relegation'
                              ? 'bg-rose-500/[0.05] text-slate-200'
                              : 'text-slate-200';

                            const stickyBg = isMine
                              ? 'bg-[#173028]'
                              : zone === 'champion'
                              ? 'bg-[#1b1f22]'
                              : zone === 'relegation'
                              ? 'bg-[#1b1922]'
                              : 'bg-[#131C24]';

                            const dividerClass = !hasZoneDivider
                              ? 'border-b border-slate-800/50 last:border-0'
                              : zone === 'relegation'
                              ? 'border-t-2 border-t-rose-500/55 border-dashed border-b border-b-slate-800/50 last:border-b-0'
                              : prevZone === 'champion'
                              ? 'border-t-2 border-t-amber-400/45 border-dashed border-b border-b-slate-800/50 last:border-b-0'
                              : prevZone === 'promotion' || prevZone === 'continental'
                              ? 'border-t-2 border-t-emerald-500/45 border-dashed border-b border-b-slate-800/50 last:border-b-0'
                              : 'border-t-2 border-t-sky-400/45 border-dashed border-b border-b-slate-800/50 last:border-b-0';

                            return (
                              <tr key={row.clubId} className={`${rowZoneBg} ${dividerClass}`}>
                                <td
                                  className={`py-2.5 pl-2 pr-2 font-mono-num sticky left-0 z-10 ${stickyBg} ${zoneBarClass} ${rankTextClass}`}
                                >
                                  {rank}
                                </td>
                                <td className={`py-2.5 pr-3 sticky left-9 z-10 max-w-[190px] ${stickyBg}`}>
                                  <div className="flex items-center gap-2 min-w-0">
                                    <ClubBadge club={c} size={22} showCode={false} />
                                    <span className="truncate">{c.name}</span>
                                    {isMine && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 shrink-0">
                                        คุณ
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono-num">{row.played}</td>
                                <td className="py-2.5 px-2 text-right font-mono-num">{row.won}</td>
                                <td className="py-2.5 px-2 text-right font-mono-num">{row.drawn}</td>
                                <td className="py-2.5 px-2 text-right font-mono-num">{row.lost}</td>
                                <td className="py-2.5 px-2 text-right font-mono-num whitespace-nowrap">
                                  {row.gf}:{row.ga}
                                </td>
                                <td
                                  className={`py-2.5 px-2 text-right font-mono-num ${
                                    gd > 0 ? 'text-emerald-400' : gd < 0 ? 'text-rose-400' : 'text-slate-400'
                                  }`}
                                >
                                  {gd > 0 ? `+${gd}` : gd}
                                </td>
                                <td className="py-2.5 pl-2 pr-1 text-right font-mono-num font-bold text-white">
                                  {row.points}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })()}
            </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Navigation Bar */}
      <nav
        aria-label="เมนูหลัก"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0E151D]/95 backdrop-blur-md border-t border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 items-center">
          {(
            [
              ['matchday', 'ลงสนาม', Play],
              ['squad', 'รายชื่อทีม', Users],
              ['profile', 'นักเตะ', User],
              ['contract', 'สัญญา', Briefcase],
              ['world', 'ลีกโลก', Globe],
            ] as const
          ).map(([tabKey, label, Icon]) => {
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => {
                  sfx.playTap();
                  setActiveTab(tabKey);
                }}
                className={`min-h-[56px] flex flex-col items-center justify-center gap-1 px-0.5 py-1.5 transition-colors cursor-pointer ${
                  active ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <Icon className={`w-5 h-5 ${active && tabKey === 'matchday' ? 'fill-current' : ''}`} />
                </div>
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap leading-none">
                  {label}
                  {tabKey === 'contract' && (uniquePendingOffers.length > 0 || activeRumors.length > 0) && (
                    <span
                      className={`font-mono-num ml-0.5 ${
                        uniquePendingOffers.length > 0 ? 'text-amber-400' : 'text-sky-400'
                      }`}
                    >
                      ({uniquePendingOffers.length > 0 ? uniquePendingOffers.length : activeRumors.length})
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Contract Negotiation Modal */}
      {negotiatingOffer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-[#131C24] border border-slate-700 rounded-xl max-w-lg w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-5 my-auto">
            {(() => {
              const negClub = getClubById(negotiatingOffer.clubId);
              const negLeague = getLeagueById(negotiatingOffer.leagueId);
              const startingProb = calculateStartingChance(player.ovr, negClub.prestige, proposal.role, 78);
              const walkedAway = negotiatingOffer.negotiationStatus === 'walked_away';
              const accepted = negotiatingOffer.negotiationStatus === 'accepted';
              const liveEstimate = estimateNegotiationAcceptanceChance(
                negotiatingOffer,
                proposal,
                player.ovr,
                save.personalAgent?.tier
              );
              const baseClause = Math.max(
                10000,
                negotiatingOffer.initialReleaseClause ?? negotiatingOffer.releaseClause
              );
              const minClauseSlider = Math.max(10000, Math.round((baseClause * 0.45) / 5000) * 5000);
              const maxClauseSlider = Math.max(
                minClauseSlider + 50000,
                Math.round((baseClause * 1.15) / 5000) * 5000
              );
              const proposalNetWage = computeNetWeeklyWage(proposal.wageWeekly, save.personalAgent);

              return (
                <>
                  <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <ClubBadge club={negClub} size={44} />
                      <div className="min-w-0">
                        <div className="text-xs text-slate-400">
                          {negotiatingOffer.isRenewal ? 'เจรจาต่อสัญญาใหม่' : 'เจรจาสัญญาย้ายทีม'} · {negLeague.name} (รอบที่{' '}
                          {negotiatingOffer.negotiationRound}/3)
                        </div>
                        <h3 className="text-xl font-bold text-white mt-0.5 truncate">{negClub.name}</h3>
                        <div className="text-xs text-slate-300 mt-0.5">
                          Rep {negClub.prestige} · โอกาสลงตัวจริงกับบทบาทที่เลือก:{' '}
                          <strong className="text-emerald-400 font-mono-num">{startingProb}%</strong>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] text-slate-400">ความอดทนสโมสร</div>
                      <div
                        className={`font-mono-num text-lg font-bold ${
                          negotiatingOffer.clubPatience >= 50
                            ? 'text-emerald-400'
                            : negotiatingOffer.clubPatience > 0
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {negotiatingOffer.clubPatience}%
                      </div>
                    </div>
                  </div>

                  {/* Live Club Acceptance Chance Meter */}
                  {!walkedAway && !accepted && (
                    <div className="bg-[#0E151D] border border-slate-800 rounded-xl p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-200">โอกาสที่สโมสรจะยอมรับ</span>
                          {liveEstimate.agentBoostPct > 0 && (
                            <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300">
                              เอเย่นต์ช่วย +{liveEstimate.agentBoostPct}%
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 font-mono-num">
                          <span
                            className={`font-bold text-base ${
                              liveEstimate.tone === 'emerald'
                                ? 'text-emerald-400'
                                : liveEstimate.tone === 'amber'
                                ? 'text-amber-400'
                                : 'text-rose-400'
                            }`}
                          >
                            {liveEstimate.acceptancePct}%
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              liveEstimate.tone === 'emerald'
                                ? 'text-emerald-300'
                                : liveEstimate.tone === 'amber'
                                ? 'text-amber-300'
                                : 'text-rose-300'
                            }`}
                          >
                            ({liveEstimate.statusLabel})
                          </span>
                        </div>
                      </div>
                      <div className="h-2.5 bg-[#131C24] border border-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${
                            liveEstimate.tone === 'emerald'
                              ? 'bg-emerald-500'
                              : liveEstimate.tone === 'amber'
                              ? 'bg-amber-400'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${liveEstimate.acceptancePct}%` }}
                        />
                      </div>
                      {liveEstimate.walkAwayRiskPct >= 40 && (
                        <div className="flex items-center gap-1.5 text-[11px] text-rose-300 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          <span>
                            คำเตือน: ข้อเรียกร้องตึงเกินเพดาน (เสี่ยงล้มโต๊ะเจรจา{' '}
                            <span className="font-mono-num font-bold">{liveEstimate.walkAwayRiskPct}%</span>)
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {negotiatingOffer.clubFeedback && (
                    <div
                      className={`rounded-lg p-3 text-xs border ${
                        walkedAway
                          ? 'bg-rose-950/50 border-rose-700 text-rose-200'
                          : accepted
                          ? 'bg-emerald-950/40 border-emerald-700 text-emerald-200'
                          : 'bg-amber-950/30 border-amber-700/50 text-amber-200'
                      }`}
                    >
                      {negotiatingOffer.clubFeedback}
                    </div>
                  )}

                  <div className="space-y-4">
                    {/* Weekly Wage */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300">ค่าเหนื่อย / สัปดาห์</span>
                        <span className="font-mono-num font-bold text-emerald-400">
                          €{proposal.wageWeekly.toLocaleString()}
                        </span>
                      </div>
                      <input
                        type="range"
                        disabled={walkedAway || accepted}
                        min={Math.max(800, Math.round(negotiatingOffer.wageWeekly * 0.7))}
                        max={Math.round(negotiatingOffer.wageWeekly * 1.85)}
                        step={100}
                        value={proposal.wageWeekly}
                        onChange={(e) => setProposal({ ...proposal, wageWeekly: Number(e.target.value) })}
                        className="w-full accent-emerald-500 cursor-pointer disabled:opacity-50"
                      />
                      {save.personalAgent && (
                        <div className="text-[11px] text-amber-300/90 font-mono-num">
                          รับจริงหลังหักส่วนแบ่งเอเย่นต์ {save.personalAgent.commissionPct}%: €
                          {proposalNetWage.netWage.toLocaleString()}/สัปดาห์
                        </div>
                      )}
                    </div>

                    {/* Appearance & Goal Bonuses */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300">โบนัสลงสนาม / นัด</span>
                          <span className="font-mono-num font-semibold text-white">
                            €{proposal.appearanceBonus.toLocaleString()}
                          </span>
                        </div>
                        <input
                          type="range"
                          disabled={walkedAway || accepted}
                          min={0}
                          max={Math.max(2000, negotiatingOffer.appearanceBonus * 2.5)}
                          step={50}
                          value={proposal.appearanceBonus}
                          onChange={(e) => setProposal({ ...proposal, appearanceBonus: Number(e.target.value) })}
                          className="w-full accent-emerald-500 cursor-pointer disabled:opacity-50"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300">โบนัสทำประตู / ลูก</span>
                          <span className="font-mono-num font-semibold text-white">
                            €{proposal.goalBonus.toLocaleString()}
                          </span>
                        </div>
                        <input
                          type="range"
                          disabled={walkedAway || accepted}
                          min={0}
                          max={Math.max(3000, negotiatingOffer.goalBonus * 2.5)}
                          step={50}
                          value={proposal.goalBonus}
                          onChange={(e) => setProposal({ ...proposal, goalBonus: Number(e.target.value) })}
                          className="w-full accent-emerald-500 cursor-pointer disabled:opacity-50"
                        />
                      </div>
                    </div>

                    {/* Lower Release Clause */}
                    <div className="space-y-2 bg-[#0E151D] border border-slate-800 rounded-lg p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-300 font-medium">ค่าฉีกสัญญา (Release Clause)</span>
                        <div className="flex items-center gap-2 font-mono-num">
                          <span className="font-bold text-white">
                            €{proposal.releaseClause.toLocaleString()}
                          </span>
                          {liveEstimate.releaseClauseDiscountPct > 0 && (
                            <span className="text-[11px] font-semibold text-sky-400">
                              (ขอลด -{liveEstimate.releaseClauseDiscountPct}%)
                            </span>
                          )}
                        </div>
                      </div>
                      <input
                        type="range"
                        disabled={walkedAway || accepted}
                        min={minClauseSlider}
                        max={maxClauseSlider}
                        step={5000}
                        value={Math.min(maxClauseSlider, Math.max(minClauseSlider, proposal.releaseClause))}
                        onChange={(e) => setProposal({ ...proposal, releaseClause: Number(e.target.value) })}
                        className="w-full accent-sky-400 cursor-pointer disabled:opacity-50"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { label: 'ขอลด -25%', mult: 0.75 },
                          { label: 'ขอลด -12%', mult: 0.88 },
                          { label: 'ตามข้อเสนอเดิม', mult: 1.0 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            disabled={walkedAway || accepted}
                            onClick={() =>
                              setProposal({
                                ...proposal,
                                releaseClause: Math.max(
                                  10000,
                                  Math.round((baseClause * preset.mult) / 5000) * 5000
                                ),
                              })
                            }
                            className="min-h-[34px] px-2.5 py-1 rounded bg-[#131C24] hover:bg-[#1B2734] border border-slate-700 text-[11px] text-slate-300 cursor-pointer disabled:opacity-40"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Squad Role */}
                    <div className="space-y-1.5">
                      <label className="block text-xs text-slate-300">บทบาทในทีม</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(['Key Player', 'Starter', 'Rotation', 'Reserve'] as SquadRole[]).map((r) => (
                          <button
                            key={r}
                            type="button"
                            disabled={walkedAway || accepted}
                            onClick={() => setProposal({ ...proposal, role: r })}
                            className={`min-h-[44px] py-2 px-2 rounded-lg text-xs font-medium border cursor-pointer disabled:opacity-50 ${
                              proposal.role === r
                                ? 'bg-amber-400 border-amber-300 text-slate-950 font-semibold'
                                : 'bg-[#0E151D] border-slate-800 text-slate-300'
                            }`}
                          >
                            {getSquadRoleLabelTh(r)}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Contract Years */}
                    <div className="space-y-1.5">
                      <label className="block text-xs text-slate-300">
                        {negotiatingOffer.offerType === 'loan'
                          ? 'ระยะเวลายืมตัว (กำหนด 1 ฤดูกาล)'
                          : 'ระยะเวลาสัญญา (1–5 ปี)'}
                      </label>
                      {negotiatingOffer.offerType === 'loan' ? (
                        <div className="px-3 py-2.5 rounded-lg bg-[#0E151D] border border-amber-500/40 text-xs font-semibold text-amber-300">
                          สัญญายืมตัว 1 ฤดูกาล (หลังจบฤดูกาลกลับสู่สโมสรต้นสังกัด)
                        </div>
                      ) : (
                        <div className="grid grid-cols-5 gap-2">
                          {[1, 2, 3, 4, 5].map((yr) => (
                            <button
                              key={yr}
                              type="button"
                              disabled={walkedAway || accepted}
                              onClick={() => setProposal({ ...proposal, contractYears: yr })}
                              className={`min-h-[44px] py-2 rounded-lg text-xs font-mono-num font-semibold border cursor-pointer disabled:opacity-50 ${
                                proposal.contractYears === yr
                                  ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                  : 'bg-[#0E151D] border-slate-800 text-slate-300'
                              }`}
                            >
                              {yr} ปี
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setNegotiatingOfferId(null)}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16202A] border border-slate-700 text-xs font-medium text-slate-300 cursor-pointer"
                    >
                      ปิดหน้าต่าง
                    </button>
                    {!walkedAway && !accepted && (
                      <button
                        type="button"
                        onClick={handleSubmitCounterOffer}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs cursor-pointer"
                      >
                        ยื่นข้อเสนอโต้กลับ
                      </button>
                    )}
                    {!walkedAway && (
                      <button
                        type="button"
                        onClick={() => handleAcceptOffer(negotiatingOffer)}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                      >
                        {accepted ? 'เซ็นสัญญาปิดดีล' : 'ยอมรับเงื่อนไขสโมสร'}
                      </button>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Transfer Request / Transfer List Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#131C24] border border-slate-700 rounded-xl max-w-md w-full p-5 sm:p-6 space-y-5 my-auto">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">
                {requestMode === 'request'
                  ? 'ยื่นเรื่องขอย้ายทีม (Request Transfer)'
                  : 'ขอขึ้นบัญชีย้ายทีม (Transfer List)'}
              </h3>
              <p className="text-xs text-slate-400">
                เลือกเหตุผลเพื่อแจ้งบอร์ดบริหาร (ความสัมพันธ์ ผจก.ทีม {managerRelation}/100 · บอร์ด {boardRelation}/100)
              </p>
            </div>

            <div className="space-y-2">
              {TRANSFER_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setSelectedReason(reason)}
                  className={`w-full min-h-[46px] text-left px-4 py-3 rounded-lg text-xs sm:text-sm border transition-colors cursor-pointer ${
                    selectedReason === reason
                      ? 'bg-emerald-500/15 border-emerald-500 text-white font-medium'
                      : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16202A] border border-slate-700 text-xs font-medium text-slate-300 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSubmitTransferRequest}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                ยืนยันส่งคำขอ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Career Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[#131C24] border border-slate-700 rounded-xl max-w-sm w-full p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-bold text-white">เริ่มอาชีพใหม่?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              การสร้างนักเตะใหม่จะแทนที่เซฟปัจจุบันในเบราว์เซอร์ (คุณสามารถกดส่งออกไฟล์เซฟสำรองไว้ก่อนได้)
            </p>
            <div className="flex sm:hidden items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleExportSave}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg bg-[#16202A] border border-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                ส่งออกเซฟ
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg bg-[#16202A] border border-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                นำเข้าเซฟ
              </button>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16202A] border border-slate-700 text-xs font-medium text-slate-300 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResetConfirm(false);
                  onStartNewCareer();
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs cursor-pointer"
              >
                สร้างนักเตะใหม่
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Read-Only AI Manager Tactics Board Modal */}
      {showTacticsModal && (
        <TacticsModal
          formation={teamFormation}
          tactic={teamTactic}
          aiPlan={preMatchAiTactics.plan}
          playerSlotIndex={playerRoleFit.slotIndex}
          playerRoleTitleTh={playerRoleFit.slot.roleTitleTh}
          squadNumber={player.avatar.squadNumber}
          isExactFit={playerRoleFit.isExactFit}
          primaryColor={currentClub.primaryColor}
          oppFormation={nextOppTactics.formation}
          oppTactic={nextOppTactics.tactic}
          tacticsMeta={TACTICS_META}
          managerTrust={managerTrust}
          tacticalFreedomUnlocked={
            Boolean(contract.tacticalFreedomUnlocked) || managerTrust >= 100
          }
          preferredProposedPos={contract.preferredProposedPos ?? null}
          playerPrimaryPos={player.primaryPos}
          onClose={() => setShowTacticsModal(false)}
        />
      )}
      {/* Training Camp Modal */}
      {showTrainingModal && (
        <TrainingCampModal
          player={player}
          trainingOptions={TRAINING_OPTIONS}
          trainingFocus={effectiveTrainingFocus}
          trainingIntensity={effectiveTrainingIntensity}
          autoTrainingEnabled={autoTrainingEnabled}
          smartPlan={smartTrainingPlan}
          projectedFatigueDelta={projectedTrainingFatigueDelta}
          projectedInjuryRisk={projectedTrainingInjuryRisk}
          trainingOutcome={trainingOutcome}
          onToggleAuto={handleToggleAutoTraining}
          onSelectFocus={(focus) => {
            sfx.playTap();
            setTrainingFocus(focus);
            setTrainingIntensity(effectiveTrainingIntensity);
            if (autoTrainingEnabled) {
              onUpdateSave({ ...save, autoTrainingEnabled: false });
            }
          }}
          onSelectIntensity={(level) => {
            sfx.playTap();
            setTrainingFocus(effectiveTrainingFocus);
            setTrainingIntensity(level);
            if (autoTrainingEnabled) {
              onUpdateSave({ ...save, autoTrainingEnabled: false });
            }
          }}
          onOpenShop={() => {
            sfx.playTap();
            setShowTrainingModal(false);
            setShopInitialCategory('equipment');
            setShowShopModal(true);
          }}
          onOpenLongevityShop={() => {
            sfx.playTap();
            setShowTrainingModal(false);
            setShopInitialCategory('longevity');
            setShowShopModal(true);
          }}
          onTrain={handleTrain}
          onClose={() => setShowTrainingModal(false)}
        />
      )}
      {/* Full Match Report Modal */}
      {showMatchReport && (save.lastMatch ?? save.matchHistory?.[0]) && (
        <MatchReportModal
          match={(save.lastMatch ?? save.matchHistory![0])!}
          matchHistory={save.matchHistory}
          eventMeta={EVENT_META}
          visibleCount={isSimulating ? visibleEventCount : undefined}
          playerName={player.name}
          onAnswerPressQuestion={handleAnswerBigMatchPress}
          onClose={handleCloseMatchReport}
        />
      )}
      {/* Weekly Off-Pitch Events Modal */}
      {showOffPitchModal && (
        <OffPitchEventModal
          save={save}
          onUpdateSave={onUpdateSave}
          onDayResolved={(dayLabel, outcome, nextSave) => {
            const chips: ActionFeedbackChip[] = [];
            if (outcome.moraleDelta !== 0) {
              chips.push({
                label: `${outcome.moraleDelta > 0 ? '+' : ''}${outcome.moraleDelta} ขวัญกำลังใจ`,
                tone: outcome.moraleDelta > 0 ? 'sky' : 'rose',
              });
            }
            if (outcome.fatigueDelta !== 0) {
              chips.push({
                label: `${outcome.fatigueDelta > 0 ? '+' : ''}${outcome.fatigueDelta}% ความล้า`,
                tone: outcome.fatigueDelta < 0 ? 'emerald' : 'amber',
              });
            }
            if (outcome.teammateDelta !== 0) {
              chips.push({
                label: `${outcome.teammateDelta > 0 ? '+' : ''}${outcome.teammateDelta} เพื่อนร่วมทีม`,
                tone: outcome.teammateDelta > 0 ? 'sky' : 'rose',
              });
            }
            if (outcome.bondDelta && outcome.bondDelta !== 0) {
              chips.push({
                label: `${outcome.bondDelta > 0 ? '+' : ''}${outcome.bondDelta} ความสนิท (${
                  outcome.targetTeammateName ?? 'เพื่อน'
                })`,
                tone: outcome.bondDelta > 0 ? 'sky' : 'rose',
              });
            }
            if (outcome.managerDelta !== 0) {
              chips.push({
                label: `${outcome.managerDelta > 0 ? '+' : ''}${outcome.managerDelta} ผจก.ทีม`,
                tone: outcome.managerDelta > 0 ? 'emerald' : 'rose',
              });
            }
            if (outcome.reputationDelta !== 0) {
              chips.push({
                label: `${outcome.reputationDelta > 0 ? '+' : ''}${outcome.reputationDelta} ชื่อเสียง`,
                tone: outcome.reputationDelta > 0 ? 'amber' : 'rose',
              });
            }
            if (outcome.moneyDelta !== 0) {
              chips.push({
                label: `${outcome.moneyDelta > 0 ? '+' : '-'}€${Math.abs(outcome.moneyDelta).toLocaleString()}`,
                tone: outcome.moneyDelta > 0 ? 'gold' : 'rose',
              });
            }
            if (outcome.triggeredRisk) {
              chips.push({
                label: 'เกิดเหตุไม่คาดคิดระหว่างวัน',
                tone: 'rose',
              });
            }
            if (outcome.injuryWeeksAdded && outcome.injuryWeeksAdded > 0) {
              chips.push({
                label: `บาดเจ็บ +${outcome.injuryWeeksAdded} สัปดาห์`,
                tone: 'rose',
              });
            }
            if (outcome.gainedStat) {
              chips.push({
                label: `+${outcome.gainedStat.amount} ${outcome.gainedStat.stat.toUpperCase()}`,
                tone: 'emerald',
              });
            }
            pushFeedback({
              kind: 'day',
              title: outcome.triggeredRisk ? `ดราม่าระหว่างวัน: ${dayLabel}` : `ผ่านวัน: ${dayLabel}`,
              chips,
            });
            maybeCelebrateObjective(save, nextSave);
            maybeCelebrateMilestonesAndMarket(save, nextSave);
          }}
          onClose={() => setShowOffPitchModal(false)}
        />
      )}
      {/* 2D Interactive Live Match Modal */}
      {activeLiveMatch && (
        <LiveMatchModal save={save} plan={activeLiveMatch} onComplete={handleCompleteLiveMatch} />
      )}
      {/* Post-Match Press Interview Modal */}
      {showInterviewModal && save.pendingInterview && (
        <PostMatchInterviewModal
          interview={save.pendingInterview}
          playerName={player.name}
          onSelectOption={handleSelectInterviewOption}
          onClose={handleCloseInterview}
        />
      )}
      {/* Choice-based Injury Event Modal */}
      {showInjuryModal && save.pendingInjuryEvent && (
        <InjuryChoiceModal
          injuryEvent={save.pendingInjuryEvent}
          bankBalance={save.bankBalance}
          onSelectOption={handleSelectInjuryOption}
          onClose={handleCloseInjuryModal}
        />
      )}
      {/* Lifestyle & Recovery Shop Modal */}
      {showShopModal && (
        <LifestyleShopModal
          player={player}
          bankBalance={save.bankBalance}
          activeSponsorCount={(save.activeSponsors || []).length}
          maxSponsorSlots={getMaxSponsorSlots(player.reputation ?? 40)}
          investmentsCount={(save.investments || []).length}
          hasPendingInvestmentEvent={Boolean(
            save.pendingInvestmentEvent && !save.pendingInvestmentEvent.outcome
          )}
          initialCategory={shopInitialCategory}
          onOpenSponsors={() => {
            sfx.playTap();
            setShowShopModal(false);
            setActiveTab('contract');
            setContractSubTab('sponsors');
          }}
          onOpenInvestments={() => {
            sfx.playTap();
            setShowShopModal(false);
            setShowInvestmentsModal(true);
          }}
          onPurchase={handlePurchaseShopItem}
          onClose={() => {
            sfx.playTap();
            setShowShopModal(false);
          }}
        />
      )}
      {/* Personal Investments Portfolio Modal */}
      {showInvestmentsModal && (
        <InvestmentsModal
          save={save}
          onBuy={handleBuyInvestment}
          onSell={handleSellInvestment}
          onOpenPendingEvent={() => {
            sfx.playTap();
            setShowInvestmentEventModal(true);
          }}
          onClose={() => {
            sfx.playTap();
            setShowInvestmentsModal(false);
          }}
        />
      )}
      {/* High-Stakes Investment Decision Event Modal */}
      {showInvestmentEventModal && save.pendingInvestmentEvent && (
        <InvestmentEventModal
          event={save.pendingInvestmentEvent}
          bankBalance={save.bankBalance}
          holdingCurrentValue={
            (save.investments ?? []).find((h) => h.id === save.pendingInvestmentEvent?.holdingId)
              ?.currentValue
          }
          onSelectChoice={handleSelectInvestmentEventChoice}
          onClose={handleCloseInvestmentEventModal}
        />
      )}
      {/* Newly Unlocked Trait Celebration Popup */}
      {newlyUnlockedTraitsPopup.length > 0 && (
        <TraitUnlockModal
          traits={newlyUnlockedTraitsPopup}
          onViewProfile={() => {
            sfx.playTap();
            setNewlyUnlockedTraitsPopup([]);
            setShowInterviewModal(false);
            setActiveTab('profile');
            setProfileSubTab('overview');
          }}
          onClose={() => {
            sfx.playTap();
            setNewlyUnlockedTraitsPopup([]);
          }}
        />
      )}
      {/* National Team Call-up & Camp Summary Modal */}
      {showIntlModal && (save.activeIntlCallup || save.lastIntlCampResult) && (
        <NationalTeamModal
          callup={save.activeIntlCallup ?? null}
          campResult={save.lastIntlCampResult ?? null}
          intlCareer={player.intlCareer}
          onAcceptCallup={() => {
            sfx.playSign();
            const next = acceptNationalTeamCallup(save);
            onUpdateSave(next);
            setShowIntlModal(false);
            pushFeedback({
              kind: 'intl',
              title: `รายงานตัวเข้าแคมป์ ${next.activeIntlCallup?.teamNameTh ?? 'ทีมชาติ'}`,
              chips: [
                {
                  label: next.activeIntlCallup?.tournamentNameTh ?? 'ทัวร์นาเมนต์ทีมชาติ',
                  tone: 'gold',
                },
                { label: 'พร้อมลงสนามทีมชาติ', tone: 'emerald' },
              ],
            });
          }}
          onDeclineCallup={() => {
            sfx.playTap();
            const next = declineNationalTeamCallup(save);
            onUpdateSave(next);
            setShowIntlModal(false);
          }}
          onPlayIntlMatch={() => {
            const ntPlan = prepareNationalTeamLiveMatch(save);
            setShowIntlModal(false);
            if (ntPlan) {
              sfx.playWhistle();
              setActiveLiveMatch(ntPlan);
            }
          }}
          onDismissResult={() => {
            sfx.playTap();
            onUpdateSave({
              ...save,
              lastIntlCampResult: null,
            });
            setShowIntlModal(false);
          }}
          onClose={() => {
            sfx.playTap();
            setShowIntlModal(false);
          }}
        />
      )}
      {/* End-of-Season Individual Awards & Ballon d'Or Ceremony Modal */}
      {showAwardsModal && save.pendingAwardsCeremony && (
        <AwardsCeremonyModal
          ceremony={save.pendingAwardsCeremony}
          onClaim={handleClaimAwardsCeremony}
          onClose={() => {
            if (save.pendingRetirement) {
              handleClaimAwardsCeremony();
              return;
            }
            sfx.playTap();
            setShowAwardsModal(false);
          }}
        />
      )}
      {/* Compact End-of-Season Recap Modal */}
      {seasonRecapCeremony && (
        <SeasonRecapModal
          ceremony={seasonRecapCeremony}
          europeanTitlesWon={(player.europeanCareer?.honorsHistory ?? [])
            .filter((h) => h.season === seasonRecapCeremony.season && h.wonTitle)
            .map((h) => h.competitionNameTh)}
          intlTitlesWon={(player.intlCareer?.honorsHistory ?? [])
            .filter((h) => h.season === seasonRecapCeremony.season && h.wonTitle)
            .map((h) => h.tournamentNameTh)}
          isRetiring={Boolean(save.pendingRetirement)}
          onContinue={handleCloseSeasonRecap}
        />
      )}
      {/* Career Retirement & Legacy Poster Modal */}
      {save.retirementSummary && (
        <RetirementLegacyModal
          entry={save.retirementSummary}
          mode="retirement"
          onStartNewCareer={() => {
            sfx.playTap();
            if (onFinishRetirement) onFinishRetirement('new');
            else onStartNewCareer();
          }}
          onBackToTitle={() => {
            sfx.playTap();
            if (onFinishRetirement) onFinishRetirement('title');
            else onBackToTitle();
          }}
        />
      )}
      {/* Read-only Review of Past Season Awards Ceremony from Honors Book */}
      {reviewAwardsCeremony && (
        <AwardsCeremonyModal
          ceremony={reviewAwardsCeremony}
          readOnly
          onClaim={() => {
            sfx.playTap();
            setReviewAwardsCeremony(null);
          }}
          onClose={() => {
            sfx.playTap();
            setReviewAwardsCeremony(null);
          }}
        />
      )}
      {/* Club Captain Appointment Ceremony Modal */}
      {showCaptaincyModal && save.pendingCaptaincyEvent && (
        <CaptaincyAppointmentModal
          event={save.pendingCaptaincyEvent}
          club={currentClub}
          playerName={player.name}
          onAccept={handleAcceptCaptaincy}
        />
      )}
      {/* Club Record Break Celebration Banner */}
      <NewClubRecordBanner
        alerts={save.pendingClubRecordAlerts ?? []}
        onDismiss={handleDismissClubRecordBanner}
      />
      {/* Animated Floating Action Feedback */}
      <ActionFeedbackOverlay items={feedbackQueue} />
    </div>
  );
};
