import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Download,
  Dumbbell,
  Globe,
  Handshake,
  HeartPulse,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Upload,
  User,
  Users,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  CONTINENTS,
  LEAGUES,
  getClubById,
  getClubsInLeague,
  getCountryByCode,
  getLeagueById,
  resolveClubId,
} from '../data/worldData';
import {
  ActionFeedbackChip,
  ActionFeedbackItem,
  CareerSave,
  Club,
  Continent,
  FormationType,
  InjuryTreatmentId,
  InteractiveMatchSummary,
  LiveMatchPlan,
  MatchEvent,
  NegotiationProposal,
  OffPitchOutcome,
  PlayerStats,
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
import {
  TACTICS_META,
  acceptTransferOffer,
  applyTrainingToSave,
  calculateSmartAutoTraining,
  calculateStartingChance,
  commitInteractiveMatch,
  createDirectClubOffer,
  detectMatchSpotlight,
  ensureSquadBonds,
  evaluateWorkPermit,
  findDirectPositionRival,
  generateClubSquad,
  generateTransferOffers,
  getClubReputationLabel,
  getOpponentClubTactics,
  getScheduledMatchForClub,
  getTeamChemistrySummary,
  getTrainingProjection,
  interactWithTeammate,
  migrateSave,
  negotiateOffer,
  normalizeLeagueStandings,
  prepareLiveMatch,
  processTransferRequest,
  purchaseLifestyleItem,
  resolveInjuryEvent,
  resolvePlayerSlotInFormation,
  resolvePostMatchInterview,
  solveStartingXI,
} from '../utils/engine';
import { ActionFeedbackOverlay } from './ActionFeedbackOverlay';
import {
  LastMatchCompactBar,
  MatchReportModal,
  MiniObjectiveStrip,
  PlayerStageHud,
  StadiumHeroBackdrop,
  TacticsModal,
  TrainingCampModal,
} from './CareerMatchdayWidgets';
import { ClubBadge } from './ClubBadge';
import { InjuryChoiceModal } from './InjuryChoiceModal';
import { LifestyleShopModal } from './LifestyleShopModal';
import { LiveMatchModal } from './LiveMatchModal';
import { OffPitchEventModal } from './OffPitchEventModal';
import { OffPitchSceneArt, PlayerCard, TrainingPitchArt } from './PlayerCard';
import { PostMatchInterviewModal } from './PostMatchInterviewModal';
import { SquadFormationPitch } from './TacticalMiniPitch';

interface CareerHubProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onStartNewCareer: () => void;
  onBackToTitle: () => void;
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
  FULLTIME: { label: 'จบเกม', toneClass: 'text-slate-200' },
};

function getKeyMatchEvents(events: MatchEvent[], rating: number): MatchEvent[] {
  const highlights = events.filter(
    (ev) => ev.isPlayerHighlight || ev.type === 'FULLTIME' || (rating === 0 && ev.type === 'KICKOFF')
  );
  return highlights.length > 0 ? highlights : events;
}

export const CareerHub: React.FC<CareerHubProps> = ({
  save,
  onUpdateSave,
  onStartNewCareer,
  onBackToTitle,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('matchday');
  const [muted, setMuted] = useState(sfx.muted);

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
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [showInjuryModal, setShowInjuryModal] = useState(false);
  const [feedbackQueue, setFeedbackQueue] = useState<ActionFeedbackItem[]>([]);
  const simTimerRef = useRef<number | null>(null);
  const feedbackTimersRef = useRef<number[]>([]);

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
  });

  // Global League Explorer state
  const [worldContinent, setWorldContinent] = useState<Continent>(
    getLeagueById(save.contract.leagueId).continent
  );
  const [worldTierFilter, setWorldTierFilter] = useState<'all' | 1 | 2>('all');
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(save.contract.leagueId);
  const [worldNotice, setWorldNotice] = useState<string | null>(null);

  // Save/Import controls
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const { player, contract } = save;
  const managerRelation = contract.managerRelation ?? 75;
  const boardRelation = contract.boardRelation ?? 75;
  const currentClub = getClubById(contract.clubId);
  const currentLeague = getLeagueById(contract.leagueId);
  const nationality = getCountryByCode(player.nationalityCode);
  const currentStartingChance = calculateStartingChance(
    player.ovr,
    currentClub.prestige,
    contract.role,
    managerRelation
  );

  const { opponent: nextOpponent, isHome: isNextHome } = useMemo(
    () => getScheduledMatchForClub(currentLeague.id, currentClub.id, save.season, save.week),
    [currentLeague.id, currentClub.id, save.season, save.week]
  );

  const teamFormation: FormationType = save.teamFormation ?? '4-3-3';
  const teamTactic: TacticalStyle = save.teamTactic ?? 'possession';
  const nextOppTactics = useMemo(() => getOpponentClubTactics(nextOpponent), [nextOpponent]);
  const playerRoleFit = useMemo(
    () => resolvePlayerSlotInFormation(teamFormation, player.primaryPos, player.secondaryPos),
    [teamFormation, player.primaryPos, player.secondaryPos]
  );

  const clubSquad = useMemo(
    () =>
      ensureSquadBonds(
        player,
        save.clubSquad && save.clubSquad.length >= 15
          ? save.clubSquad
          : generateClubSquad(currentClub.id, player, currentStartingChance)
      ),
    [save.clubSquad, currentClub.id, player, currentStartingChance]
  );

  const startingXI = useMemo(
    () =>
      solveStartingXI(
        player,
        clubSquad,
        teamFormation,
        contract.role,
        managerRelation,
        currentClub.prestige
      ),
    [player, clubSquad, teamFormation, contract.role, managerRelation, currentClub.prestige]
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

  useEffect(() => {
    return () => {
      if (simTimerRef.current) window.clearInterval(simTimerRef.current);
      feedbackTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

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
    if (completed.reward.managerRelation) {
      chips.push({ label: `+${completed.reward.managerRelation} ผจก.ทีม`, tone: 'emerald' });
    }
    pushFeedback({
      kind: 'objective',
      title: `ภารกิจสำเร็จ! ${completed.title}`,
      chips,
    });
  };

  const emitMatchFeedback = (prevSave: CareerSave, nextSave: CareerSave) => {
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

    const fatigueDiff = nextSave.player.fatigue - prevSave.player.fatigue;
    if (fatigueDiff !== 0) {
      chips.push({
        label: `${fatigueDiff > 0 ? '+' : ''}${fatigueDiff}% ความล้า`,
        tone: fatigueDiff > 0 ? 'amber' : 'emerald',
      });
    }

    pushFeedback({
      kind: 'match',
      title: match.motm ? 'จบเกม · Man of the Match!' : 'จบการแข่งขันประจำสัปดาห์',
      chips,
    });
  };

  const toggleMute = () => {
    sfx.muted = !muted;
    setMuted(!muted);
    if (!sfx.muted) sfx.playTap();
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
    if (outcome.injured && nextSave.pendingInjuryEvent && !nextSave.pendingInjuryEvent.outcome) {
      setShowTrainingModal(false);
      setShowInjuryModal(true);
    }
  };

  const handleSimulateMatch = () => {
    if (isSimulating || activeLiveMatch) return;
    sfx.playWhistle();
    setTrainingOutcome(null);

    const prepared = prepareLiveMatch(save);
    if (prepared.mode === 'interactive') {
      setActiveLiveMatch(prepared.plan);
      return;
    }

    const nextSave = prepared.nextSave;
    onUpdateSave(nextSave);
    emitMatchFeedback(save, nextSave);
    maybeCelebrateObjective(save, nextSave);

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
            if (nextSave.pendingInterview && !nextSave.pendingInterview.outcome) {
              setShowInterviewModal(true);
            }
          }
          return next;
        });
      }, 340);
    } else if (nextSave.pendingInterview && !nextSave.pendingInterview.outcome) {
      setShowInterviewModal(true);
    }
  };

  const handleCompleteLiveMatch = (summary: InteractiveMatchSummary) => {
    const nextSave = commitInteractiveMatch(save, summary);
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
    if (nextSave.pendingInterview && !nextSave.pendingInterview.outcome) {
      setShowInterviewModal(true);
    }
  };

  const handleSkipPlayback = () => {
    if (simTimerRef.current) window.clearInterval(simTimerRef.current);
    setIsSimulating(false);
    if (save.lastMatch) {
      setVisibleEventCount(getKeyMatchEvents(save.lastMatch.events, save.lastMatch.rating).length);
    }
    if (save.pendingInterview && !save.pendingInterview.outcome) {
      setShowInterviewModal(true);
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

    pushFeedback({
      kind: 'shop',
      title: res.result.item.name,
      chips,
    });
    maybeCelebrateObjective(save, res.nextSave);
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

    pushFeedback({
      kind: 'interview',
      title: `สัมภาษณ์หลังเกม: ${outcome.styleLabel}`,
      chips,
    });
    maybeCelebrateObjective(save, nextSave);
  };

  const handleCloseInterview = () => {
    sfx.playTap();
    setShowInterviewModal(false);
    const shouldPromptInjury = Boolean(
      save.pendingInjuryEvent && !save.pendingInjuryEvent.outcome
    );
    if (save.pendingInterview?.outcome) {
      onUpdateSave({
        ...save,
        pendingInterview: null,
      });
    }
    if (shouldPromptInjury) {
      setShowInjuryModal(true);
    }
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
    if (save.pendingInjuryEvent?.outcome) {
      onUpdateSave({
        ...save,
        pendingInjuryEvent: null,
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
    });
  };

  const handleSubmitCounterOffer = () => {
    if (!negotiatingOfferId) return;
    const target = save.pendingOffers.find((o) => o.id === negotiatingOfferId);
    if (!target) return;
    const updatedOffer = negotiateOffer(target, proposal, player.ovr);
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
    });
    onUpdateSave({
      ...save,
      pendingOffers: save.pendingOffers.map((o) => (o.id === updatedOffer.id ? updatedOffer : o)),
    });
  };

  const handleAcceptOffer = (offer: TransferOffer) => {
    if (!offer.workPermit.eligible || offer.negotiationStatus === 'walked_away') return;
    sfx.playSign();
    const nextSave = acceptTransferOffer(save, offer);
    setNegotiatingOfferId(null);
    onUpdateSave(nextSave);
  };

  const handleRejectOffer = (offerId: string) => {
    sfx.playTap();
    if (negotiatingOfferId === offerId) setNegotiatingOfferId(null);
    onUpdateSave({
      ...save,
      pendingOffers: save.pendingOffers.filter((o) => o.id !== offerId),
    });
  };

  const handleApplyToClub = (club: Club) => {
    sfx.playTap();
    if (save.pendingOffers.some((o) => resolveClubId(o.clubId) === club.id)) {
      setActiveTab('contract');
      return;
    }
    const newOffer = createDirectClubOffer(save, club);
    onUpdateSave({
      ...save,
      transferWindowOpen: true,
      pendingOffers: [newOffer, ...save.pendingOffers],
    });
    setWorldNotice(`ส่งโปรไฟล์ถึง ${club.name} แล้ว! สโมสรได้ยื่นข้อเสนอสัญญาเบื้องต้นเข้ามาในหน้า "สัญญา & ย้ายทีม"`);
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

  const trainingProjection = useMemo(
    () =>
      getTrainingProjection(
        player.fatigue,
        effectiveTrainingFocus,
        effectiveTrainingIntensity,
        {
          injuryShieldActive: player.injuryShieldActive,
          trainingBoostActive: player.trainingBoostActive,
        }
      ),
    [
      player.fatigue,
      effectiveTrainingFocus,
      effectiveTrainingIntensity,
      player.injuryShieldActive,
      player.trainingBoostActive,
    ]
  );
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
      if (seen.has(cid) || cid === currentClub.id) return false;
      seen.add(cid);
      return true;
    });
  }, [save.pendingOffers, currentClub.id]);

  const interestedClubsInWorld = useMemo(() => {
    return getClubsInLeague(displayedLeague.id).map((club) => {
      const wp = evaluateWorkPermit(
        player.nationalityCode,
        player.ovr,
        contract.leagueId,
        displayedLeague,
        club.foreignSlotsUsed
      );
      const estimatedRole: SquadRole =
        player.ovr >= club.prestige + 4
          ? 'Key Player'
          : player.ovr >= club.prestige - 4
          ? 'Rotation'
          : 'Prospect';
      const startingChance = calculateStartingChance(player.ovr, club.prestige, estimatedRole, 75);
      const interested =
        club.id !== currentClub.id &&
        club.prestige - player.ovr <= 11 &&
        player.ovr - club.prestige <= 18 &&
        wp.eligible;
      return { club, wp, interested, startingChance, estimatedRole };
    });
  }, [displayedLeague, player.nationalityCode, player.ovr, contract.leagueId, currentClub.id]);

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
            <div className="truncate text-xs sm:text-sm text-slate-300 min-w-0">
              <span className="font-semibold text-white">{player.name}</span>
              <span className="text-slate-400 hidden sm:inline">
                {' '}
                · {currentClub.name} · S{save.season} W{save.week}/{save.totalWeeksInSeason}
              </span>
              <span className="text-slate-400 sm:hidden font-mono-num">
                {' '}
                · S{save.season} W{save.week}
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
                {tabKey === 'contract' && uniquePendingOffers.length > 0 && (
                  <span className="ml-1.5 font-mono-num text-xs text-amber-400">
                    ({uniquePendingOffers.length})
                  </span>
                )}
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

            <button
              type="button"
              onClick={toggleMute}
              title={muted ? 'เปิดเสียงเอฟเฟกต์ (Web Audio)' : 'ปิดเสียงเอฟเฟกต์'}
              aria-label={muted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
              aria-pressed={!muted}
              className={`min-h-[44px] px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                muted
                  ? 'bg-[#16202A] hover:bg-[#1E2B38] border-slate-800 text-slate-400'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/45 text-emerald-200'
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0 text-emerald-400" />}
              <span className="hidden sm:inline">{muted ? 'ปิดเสียง' : 'เสียง'}</span>
            </button>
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
            ? 'relative flex-1 flex flex-col overflow-hidden pb-16 md:pb-0'
            : 'flex-1 max-w-7xl w-full mx-auto px-3 sm:px-8 py-2 sm:py-3 pb-16 md:pb-3'
        }
      >
        {/* TAB 1: MATCHDAY & TRAINING (Full-Screen Career Mode Game Stage) */}
        {activeTab === 'matchday' && (() => {
          const homeClub = isNextHome ? currentClub : nextOpponent;
          const awayClub = isNextHome ? nextOpponent : currentClub;
          const activeTrainingOpt =
            TRAINING_OPTIONS.find((opt) => opt.id === effectiveTrainingFocus) ?? TRAINING_OPTIONS[0];
          const intensityLabel =
            effectiveTrainingIntensity === 'light'
              ? 'เบา'
              : effectiveTrainingIntensity === 'intense'
              ? 'หนัก'
              : 'ปกติ';

          return (
            <>
              {/* Full-Screen Stadium Backdrop Layer */}
              <StadiumHeroBackdrop
                homeColor={homeClub.primaryColor}
                awayColor={awayClub.primaryColor}
              />
              <div
                className="absolute inset-0 bg-gradient-to-b from-[#070D14]/70 via-[#08121B]/30 to-[#060C12]/88 pointer-events-none"
                aria-hidden="true"
              />

              {/* Layered Floating Game Stage */}
              <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3 sm:px-8 py-3 sm:py-5 flex flex-col justify-center">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
                  {/* Center / Left Arena Stage (8 cols): Open Hero Match Showcase + Floating Glass Bottom HUD */}
                  <div className="lg:col-span-8 flex flex-col justify-between gap-4 sm:gap-5">
                    {/* 1. Open Hero Match Showcase (Floats over Stadium & Floodlights without card walls) */}
                    <section className="relative pt-1 sm:pt-3 pb-1 flex flex-col justify-between gap-4">
                      {/* Competition & Venue Header Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                        <div className="flex items-center gap-2 min-w-0 text-slate-100 drop-shadow">
                          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                          <span className="font-bold truncate">{currentLeague.name}</span>
                          <span className="text-slate-400" aria-hidden="true">·</span>
                          <span className="font-mono-num font-bold text-emerald-300 shrink-0">
                            นัดที่ {save.week}/{save.totalWeeksInSeason}
                          </span>
                        </div>
                        <span className="font-semibold text-slate-200 shrink-0 drop-shadow">
                          {isNextHome ? 'สนามเหย้า · เปิดบ้านรับมือ' : 'เกมเยือน · ออกไปเยือน'}
                        </span>
                      </div>

                      {nextMatchSpotlight && (
                        <div
                          className={`rounded-lg px-3 py-1.5 backdrop-blur-md border flex flex-wrap items-center justify-between gap-2 text-xs ${
                            nextMatchSpotlight.accentTone === 'rose'
                              ? 'bg-rose-950/55 border-rose-400/55 text-rose-100'
                              : nextMatchSpotlight.accentTone === 'gold'
                              ? 'bg-amber-950/55 border-amber-400/60 text-amber-100'
                              : 'bg-amber-950/45 border-amber-400/45 text-amber-100'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span className="font-extrabold shrink-0">{nextMatchSpotlight.title}</span>
                            <span className="text-white/40 hidden sm:inline" aria-hidden="true">·</span>
                            <span className="text-[11px] opacity-90 truncate hidden sm:inline">
                              {nextMatchSpotlight.expectationText}
                            </span>
                          </div>
                          <span className="font-mono-num text-[11px] font-bold text-amber-300 shrink-0">
                            โบนัส +€{nextMatchSpotlight.moneyBonus.toLocaleString()}
                          </span>
                        </div>
                      )}

                      {/* Giant Floating Home vs Away Showdown */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 py-1">
                        <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-6 min-w-0">
                          {/* Home Club */}
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative shrink-0">
                              <div
                                className="pointer-events-none absolute -inset-3 rounded-full opacity-35 blur-xl"
                                style={{ backgroundColor: homeClub.primaryColor }}
                              />
                              <div className="relative drop-shadow-[0_10px_22px_rgba(0,0,0,0.75)]">
                                <ClubBadge club={homeClub} size={64} showCode={false} />
                              </div>
                            </div>
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-300 font-mono-num">
                                เหย้า · {homeClub.prestige} OVR
                              </div>
                              <h2 className="text-base sm:text-2xl font-extrabold text-white tracking-tight truncate max-w-[125px] sm:max-w-[205px] drop-shadow">
                                {homeClub.name}
                              </h2>
                            </div>
                          </div>

                          {/* Dramatic VS Emblem */}
                          <div className="font-display text-2xl sm:text-3xl font-black italic tracking-widest text-amber-400 drop-shadow-[0_4px_12px_rgba(245,158,11,0.35)] shrink-0 px-1">
                            VS
                          </div>

                          {/* Away Club */}
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative shrink-0">
                              <div
                                className="pointer-events-none absolute -inset-3 rounded-full opacity-35 blur-xl"
                                style={{ backgroundColor: awayClub.primaryColor }}
                              />
                              <div className="relative drop-shadow-[0_10px_22px_rgba(0,0,0,0.75)]">
                                <ClubBadge club={awayClub} size={64} showCode={false} />
                              </div>
                            </div>
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-300 font-mono-num">
                                เยือน · {awayClub.prestige} OVR
                              </div>
                              <h2 className="text-base sm:text-2xl font-extrabold text-white tracking-tight truncate max-w-[125px] sm:max-w-[205px] drop-shadow">
                                {awayClub.name}
                              </h2>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Clean Unboxed Pre-Match Intel */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-200 drop-shadow">
                        <span>
                          บทบาท:{' '}
                          <strong className="text-emerald-300 font-semibold">
                            #{player.avatar.squadNumber} {playerRoleFit.slot.roleTitleTh}
                          </strong>
                        </span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span>
                          โอกาสตัวจริง{' '}
                          <strong className="font-mono-num text-emerald-400">
                            {currentStartingChance}%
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
                        {directRival && (
                          <>
                            <span className="text-slate-500" aria-hidden="true">·</span>
                            <span>
                              คู่แข่งตำแหน่ง{' '}
                              <strong className="text-amber-300 font-semibold">
                                {directRival.name}
                              </strong>{' '}
                              <span className="font-mono-num text-slate-300">
                                (OVR {directRival.ovr})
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
                      </div>

                      {/* Primary Sports Action Bar */}
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleSimulateMatch}
                          disabled={isSimulating || Boolean(activeLiveMatch)}
                          className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 active:translate-y-[1px] disabled:opacity-50 text-slate-950 font-extrabold text-sm sm:text-base shadow-[0_10px_28px_rgba(16,185,129,0.38),inset_0_1px_0_rgba(255,255,255,0.48)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current shrink-0" />
                          <span>
                            {player.injuryWeeks > 0
                              ? 'ข้ามสัปดาห์ (พักฟื้น)'
                              : 'ลงสนาม / จำลองการแข่งขัน'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            sfx.playTap();
                            setShowTacticsModal(true);
                          }}
                          className="flex-1 sm:flex-initial min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B141E]/75 hover:bg-[#142232]/85 backdrop-blur-md border border-slate-500/60 hover:border-emerald-400/70 text-xs sm:text-sm font-bold text-white transition-all whitespace-nowrap cursor-pointer"
                        >
                          <SlidersHorizontal className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>
                            แท็กติก ({teamFormation} · {TACTICS_META[teamTactic].shortLabel})
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            sfx.playTap();
                            setActiveTab('squad');
                          }}
                          className="flex-1 sm:flex-initial min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B141E]/75 hover:bg-[#142232]/85 backdrop-blur-md border border-slate-500/60 hover:border-sky-400/70 text-xs sm:text-sm font-bold text-slate-100 transition-all whitespace-nowrap cursor-pointer"
                        >
                          <Users className="w-4 h-4 text-sky-400 shrink-0" />
                          <span>11 ตัวจริง</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            sfx.playTap();
                            setShowShopModal(true);
                          }}
                          className="flex-1 sm:flex-initial min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B141E]/75 hover:bg-[#142232]/85 backdrop-blur-md border border-amber-400/50 hover:border-amber-300 text-xs sm:text-sm font-bold text-amber-200 transition-all whitespace-nowrap cursor-pointer"
                        >
                          <ShoppingBag className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>
                            ร้านค้า · <span className="font-mono-num">€{save.bankBalance.toLocaleString()}</span>
                          </span>
                        </button>
                      </div>
                    </section>

                    {/* 2. Floating Bottom Translucent Console Dock */}
                    <div className="space-y-2">
                      <PlayerStageHud
                        player={player}
                        club={currentClub}
                        avgRating={avgRating}
                        onInspectProfile={() => {
                          sfx.playTap();
                          setActiveTab('profile');
                        }}
                      />

                      {save.miniObjective && (
                        <MiniObjectiveStrip
                          objective={save.miniObjective}
                          completedCount={save.completedObjectivesCount ?? 0}
                        />
                      )}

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
                    </div>
                  </div>

                  {/* Right Mission & Activity Rail (4 cols): Illustrated Game Action Cards */}
                  <div className="lg:col-span-4 flex flex-col justify-between gap-3.5">
                    {/* Action Card 1: Daily Off-Pitch Story */}
                    {weeklyEvents.length > 0 && (
                      <section className="group rounded-2xl border border-amber-400/35 hover:border-amber-300/65 bg-[#0C1621]/78 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.08)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col">
                        <div className="relative">
                          <OffPitchSceneArt
                            category={nextOffPitchEvent?.category}
                            className="h-20 rounded-none border-0"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0C1621] via-[#0C1621]/35 to-transparent" />
                          <div className="absolute bottom-2 inset-x-3.5 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white drop-shadow">
                              <CalendarDays className="w-4 h-4 text-amber-400 shrink-0" />
                              ชีวิตประจำวันนอกสนาม
                            </span>
                            <span className="font-mono-num text-xs font-extrabold text-amber-300 drop-shadow">
                              {weeklyResolvedCount}/{weeklyEvents.length} วัน
                            </span>
                          </div>
                        </div>

                        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                          <div className="space-y-2">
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

                            <div className="flex items-center justify-between text-[11px] text-slate-300 pt-0.5">
                              <span>
                                เพื่อน{' '}
                                <strong className="font-mono-num text-sky-400">
                                  {player.teammateRelation ?? 75}
                                </strong>
                              </span>
                              <span>
                                ชื่อเสียง{' '}
                                <strong className="font-mono-num text-amber-400">
                                  {player.reputation ?? 40}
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
                            className="w-full min-h-[42px] py-2 px-4 rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 active:translate-y-[1px] text-slate-950 font-extrabold text-xs sm:text-sm shadow-[0_6px_18px_rgba(245,158,11,0.28),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all cursor-pointer"
                          >
                            {nextOffPitchEvent ? 'ดำเนินวันต่อไป' : 'ดูสรุปเหตุการณ์สัปดาห์นี้'}
                          </button>
                        </div>
                      </section>
                    )}

                    {/* Action Card 2: Weekly Training Camp */}
                    <aside className="group rounded-2xl border border-emerald-400/35 hover:border-emerald-300/65 bg-[#0A1918]/78 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.08)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col">
                      <div className="relative">
                        <TrainingPitchArt className="h-16 rounded-none border-0" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1918] via-[#0A1918]/35 to-transparent" />
                        <div className="absolute bottom-2 inset-x-3.5 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white drop-shadow">
                            <Dumbbell className="w-4 h-4 text-emerald-400 shrink-0" />
                            สนามซ้อมประจำสัปดาห์
                          </span>
                          <span
                            className={`text-xs font-extrabold drop-shadow ${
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
                                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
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
                                <span>Auto</span>
                                <span
                                  className={`inline-block w-2 h-2 rounded-full ${
                                    autoTrainingEnabled ? 'bg-emerald-400' : 'bg-slate-600'
                                  }`}
                                />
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
                            className="min-h-[40px] py-1.5 px-3 rounded-xl bg-[#0C1719]/90 hover:bg-[#14272A] border border-emerald-500/40 text-xs font-bold text-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            เลือกโปรแกรม
                          </button>

                          <button
                            type="button"
                            onClick={handleTrain}
                            disabled={player.trainedThisWeek || player.injuryWeeks > 0}
                            className="min-h-[40px] py-1.5 px-3 rounded-xl bg-gradient-to-b from-white to-slate-200 hover:from-white hover:to-white active:translate-y-[1px] disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] transition-all cursor-pointer whitespace-nowrap"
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Starting XI Tactical Formation Pitch & Teammate Chemistry */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClubBadge club={currentClub} size={34} />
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
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-400 shrink-0" />
                  <h3 className="text-sm sm:text-base font-bold text-white">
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
                                {row.isUser && (
                                  <span className="text-[10px] text-emerald-400 font-bold shrink-0">
                                    (คุณ)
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
          </div>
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
                <div className="flex justify-between">
                  <span className="text-slate-400">ความสัมพันธ์เพื่อนร่วมทีม</span>
                  <span className="font-mono-num font-semibold text-sky-400">
                    {player.teammateRelation ?? 75}/100
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">ชื่อเสียง (Reputation)</span>
                  <span className="font-mono-num font-semibold text-amber-400">
                    {player.reputation ?? 40}/100
                  </span>
                </div>
              </div>
            </div>

            {/* Attributes & Career History */}
            <div className="lg:col-span-8 space-y-6">
              <section className="bg-[#131C24] border border-slate-800 rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-base font-bold text-white">ค่าพลังหลัก (Attributes)</h3>
                  </div>
                  <div className="text-sm text-slate-300">
                    OVR <span className="font-mono-num text-xl font-bold text-emerald-400 ml-1">{player.ovr}</span>
                    <span className="text-slate-500 mx-1.5">/</span>
                    <span className="text-xs text-slate-400">POT {player.potential}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(
                    [
                      ['Pace (ความเร็ว)', player.stats.pace],
                      ['Shooting (การยิง)', player.stats.shooting],
                      ['Passing (การจ่ายบอล)', player.stats.passing],
                      ['Dribbling (การเลี้ยงบอล)', player.stats.dribbling],
                      ['Defending (เกมรับ)', player.stats.defending],
                      ['Physical (กายภาพ)', player.stats.physical],
                    ] as const
                  ).map(([label, val]) => (
                    <div key={label} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-medium">{label}</span>
                        <span className="font-mono-num font-bold text-white">{val}</span>
                      </div>
                      <div className="h-2 bg-[#0E151D] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            val >= 80 ? 'bg-emerald-400' : val >= 65 ? 'bg-sky-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Career Totals */}
              <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
                  <div className="text-xs text-slate-400 flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    ถ้วยแชมป์
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-amber-400 mt-1">{player.careerTrophies}</div>
                </div>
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
          </div>
        )}

        {/* TAB 3: CONTRACTS & TRANSFER REQUESTS */}
        {activeTab === 'contract' && (
          <div className="space-y-7">
            {/* Current Contract Details */}
            <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <ClubBadge club={currentClub} size={42} />
                  <div>
                    <div className="text-xs text-slate-400">สัญญาฉบับปัจจุบัน</div>
                    <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5">
                      {currentClub.name} · {currentLeague.name}
                    </h2>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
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
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">สโมสร</div>
                  <div className="text-sm font-semibold text-white mt-1 truncate">{currentClub.name}</div>
                </div>
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">ค่าเหนื่อย / สัปดาห์</div>
                  <div className="font-mono-num text-base font-bold text-emerald-400 mt-1">
                    €{contract.wageWeekly.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono-num">
                    โบนัสลง €{(contract.appearanceBonus ?? 0).toLocaleString()} · ยิง €{(contract.goalBonus ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">ระยะเวลาสัญญา</div>
                  <div className="font-mono-num text-base font-bold text-white mt-1">
                    {contract.yearsLeft} ปี
                  </div>
                </div>
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">บทบาท · โอกาสตัวจริง</div>
                  <div className="text-sm font-semibold text-amber-400 mt-1">
                    {contract.role} ({currentStartingChance}%)
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
                  <div className="text-xs text-slate-400">ค่าฉีกสัญญา (Release Clause)</div>
                  <div className="font-mono-num text-base font-bold text-white mt-1">
                    €{contract.releaseClause.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Manager & Board Relationship Meters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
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
                          : managerRelation >= 40
                          ? 'text-amber-400'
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
                          : managerRelation >= 40
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${managerRelation}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {managerRelation < 35
                      ? 'ความสัมพันธ์ตึงเครียด: เสี่ยงถูกดรอปเป็นตัวสำรองในวันแข่ง'
                      : managerRelation < 55
                      ? 'ผู้จัดการทีมเริ่มไม่พอใจ อาจลดโอกาสลงสนามของคุณ'
                      : 'ได้รับความไว้วางใจจากผู้จัดการทีมอย่างเต็มที่'}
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
                          : boardRelation >= 40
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
                          : boardRelation >= 40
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
                  onClick={() => {
                    sfx.playTap();
                    const freshOffers = generateTransferOffers(save, contract.requestReason);
                    onUpdateSave({ ...save, pendingOffers: freshOffers, transferWindowOpen: true });
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  เช็กตลาดหาข้อเสนอใหม่
                </button>
              </div>

              {uniquePendingOffers.length === 0 ? (
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-8 text-center space-y-2">
                  <div className="text-sm font-medium text-slate-300">ยังไม่มีข้อเสนอใหม่เข้ามาในขณะนี้</div>
                  <p className="text-xs text-slate-400">
                    คุณสามารถกดขอย้ายทีม, เช็กตลาด หรือไปที่แท็บ &quot;ลีกทั่วโลก&quot; เพื่อส่งโปรไฟล์ให้สโมสรที่สนใจ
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
                    return (
                      <div
                        key={offer.id}
                        className={`bg-[#0E151D] border rounded-xl p-4 sm:p-5 space-y-4 flex flex-col justify-between ${
                          walkedAway ? 'border-rose-800/70 opacity-75' : 'border-slate-800'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <ClubBadge club={offerClub} size={36} className="mt-0.5" />
                              <div className="min-w-0">
                                <div className="text-xs text-slate-400">
                                  {leagueCountry.flag} {offerLeague.name} · Tier {offerLeague.tier} (Strength {offerLeague.difficulty})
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
                              <span className="font-semibold text-amber-400">{offer.role}</span>
                              <span className="text-slate-400"> · {offer.contractYears} ปี</span>
                            </div>
                            <div className="bg-[#131C24] border border-slate-800 rounded-lg p-2.5">
                              <span className="text-slate-400 block">โบนัสลงสนาม / ยิงประตู</span>
                              <span className="font-mono-num font-semibold text-emerald-400">
                                €{offer.appearanceBonus.toLocaleString()} / €{offer.goalBonus.toLocaleString()}
                              </span>
                            </div>
                            <div className="bg-[#131C24] border border-slate-800 rounded-lg p-2.5">
                              <span className="text-slate-400 block">โบนัสเซ็น · ค่าฉีก</span>
                              <span className="font-mono-num font-semibold text-slate-200">
                                €{offer.signingBonus.toLocaleString()} · €{offer.releaseClause.toLocaleString()}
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
                            เซ็นสัญญาทันที
                          </button>
                          {!walkedAway && offer.workPermit.eligible && (
                            <button
                              type="button"
                              onClick={() => handleOpenNegotiation(offer)}
                              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Handshake className="w-3.5 h-3.5" />
                              เจรจาสัญญา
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

        {/* TAB 4: GLOBAL LEAGUES SYSTEM */}
        {activeTab === 'world' && (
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
                            {lgCountry.flag} Tier {lg.tier}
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
                    {interestedClubsInWorld.map(({ club, wp, interested, startingChance, estimatedRole }) => (
                      <div
                        key={club.id}
                        className="bg-[#0E151D] border border-slate-800 rounded-lg p-3 text-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <ClubBadge club={club} size={28} />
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
                              ? 'ระดับทีมต่างกันมาก'
                              : 'ติดกฎ Work Permit/โควตา'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>
                            โอกาสลงตัวจริง:{' '}
                            <strong className="font-mono-num text-slate-200">{startingChance}%</strong> ({estimatedRole})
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
                            ส่งโปรไฟล์ขอรับข้อเสนอสัญญา
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Standings Table (Horizontal scroll scoped cleanly inside table wrapper on mobile) */}
              <section className="lg:col-span-7 bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-400 shrink-0" />
                    <span>ตารางคะแนน {displayedLeague.name} ({displayedStandings.length} ทีม)</span>
                  </h3>
                  <span className="text-xs text-slate-400 font-mono-num">
                    สัปดาห์ที่ {save.week}/{save.totalWeeksInSeason}
                  </span>
                </div>

                <div className="sm:hidden text-[11px] text-slate-400">
                  เลื่อนซ้าย-ขวาในตารางเพื่อดูสถิติครบทุกคอลัมน์
                </div>

                <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                  <table className="w-full min-w-[520px] text-xs text-left border-collapse">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-800">
                        <th className="py-2 pr-2 sticky left-0 z-10 bg-[#131C24] w-7">#</th>
                        <th className="py-2 pr-3 sticky left-7 z-10 bg-[#131C24] min-w-[140px]">สโมสร</th>
                        <th className="py-2 px-2 text-right font-mono-num">แข่ง</th>
                        <th className="py-2 px-2 text-right font-mono-num">ชนะ</th>
                        <th className="py-2 px-2 text-right font-mono-num">เสมอ</th>
                        <th className="py-2 px-2 text-right font-mono-num">แพ้</th>
                        <th className="py-2 px-2 text-right font-mono-num">ได้:เสีย</th>
                        <th className="py-2 px-2 text-right font-mono-num">ต่าง</th>
                        <th className="py-2 pl-2 text-right font-mono-num">คะแนน</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedStandings.map((row, idx) => {
                        const c = getClubById(row.clubId);
                        const isMine = c.id === currentClub.id;
                        const gd = row.gf - row.ga;
                        const stickyBg = isMine ? 'bg-[#162925]' : 'bg-[#131C24]';
                        return (
                          <tr
                            key={row.clubId}
                            className={`border-b border-slate-800/60 last:border-0 ${
                              isMine ? 'bg-emerald-500/10 text-emerald-300 font-semibold' : 'text-slate-200'
                            }`}
                          >
                            <td className={`py-2.5 pr-2 font-mono-num text-slate-400 sticky left-0 z-10 ${stickyBg}`}>
                              {idx + 1}
                            </td>
                            <td className={`py-2.5 pr-3 sticky left-7 z-10 max-w-[180px] ${stickyBg}`}>
                              <div className="flex items-center gap-2 min-w-0">
                                <ClubBadge club={c} size={20} showCode={false} />
                                <span className="truncate">{c.name}</span>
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
                            <td className="py-2.5 pl-2 text-right font-mono-num font-bold text-white">
                              {row.points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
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
                  {tabKey === 'contract' && uniquePendingOffers.length > 0 && (
                    <span className="font-mono-num text-amber-400 ml-0.5">({uniquePendingOffers.length})</span>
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
              return (
                <>
                  <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <div className="text-xs text-slate-400">
                        เจรจาสัญญา · {negLeague.name} (รอบที่ {negotiatingOffer.negotiationRound}/3)
                      </div>
                      <h3 className="text-xl font-bold text-white mt-0.5">{negClub.name}</h3>
                      <div className="text-xs text-slate-300 mt-0.5">
                        Rep {negClub.prestige} · โอกาสลงตัวจริงกับบทบาทที่เลือก: <strong className="text-emerald-400 font-mono-num">{startingProb}%</strong>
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
                        max={Math.round(negotiatingOffer.wageWeekly * 1.7)}
                        step={100}
                        value={proposal.wageWeekly}
                        onChange={(e) => setProposal({ ...proposal, wageWeekly: Number(e.target.value) })}
                        className="w-full accent-emerald-500 cursor-pointer disabled:opacity-50"
                      />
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
                          <span className="text-slate-300">โบนัสยิงประตู / ลูก</span>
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

                    {/* Squad Role */}
                    <div className="space-y-1.5">
                      <label className="block text-xs text-slate-300">บทบาทในทีม</label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['Key Player', 'Rotation', 'Prospect'] as SquadRole[]).map((r) => (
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
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Contract Years */}
                    <div className="space-y-1.5">
                      <label className="block text-xs text-slate-300">ระยะเวลาสัญญา (1–5 ปี)</label>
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
      {/* Tactics Board Modal */}
      {showTacticsModal && (
        <TacticsModal
          formation={teamFormation}
          tactic={teamTactic}
          playerSlotIndex={playerRoleFit.slotIndex}
          playerRoleTitleTh={playerRoleFit.slot.roleTitleTh}
          squadNumber={player.avatar.squadNumber}
          isExactFit={playerRoleFit.isExactFit}
          primaryColor={currentClub.primaryColor}
          oppFormation={nextOppTactics.formation}
          oppTactic={nextOppTactics.tactic}
          tacticsMeta={TACTICS_META}
          onChangeFormation={(fmt) => {
            sfx.playTap();
            onUpdateSave({ ...save, teamFormation: fmt });
          }}
          onChangeTactic={(tac) => {
            sfx.playTap();
            onUpdateSave({ ...save, teamTactic: tac });
          }}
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
            setShowShopModal(true);
          }}
          onTrain={handleTrain}
          onClose={() => setShowTrainingModal(false)}
        />
      )}
      {/* Full Match Report Modal */}
      {showMatchReport && save.lastMatch && (
        <MatchReportModal
          match={save.lastMatch}
          eventMeta={EVENT_META}
          visibleCount={isSimulating ? visibleEventCount : undefined}
          onClose={() => setShowMatchReport(false)}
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
            if (outcome.gainedStat) {
              chips.push({
                label: `+${outcome.gainedStat.amount} ${outcome.gainedStat.stat.toUpperCase()}`,
                tone: 'emerald',
              });
            }
            pushFeedback({
              kind: 'day',
              title: `ผ่านวัน: ${dayLabel}`,
              chips,
            });
            maybeCelebrateObjective(save, nextSave);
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
          onPurchase={handlePurchaseShopItem}
          onClose={() => {
            sfx.playTap();
            setShowShopModal(false);
          }}
        />
      )}
      {/* Animated Floating Action Feedback */}
      <ActionFeedbackOverlay items={feedbackQueue} />
    </div>
  );
};
