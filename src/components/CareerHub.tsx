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
  FastForward,
  Globe,
  Handshake,
  HeartPulse,
  Play,
  RotateCcw,
  Shield,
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
  CareerSave,
  Club,
  Continent,
  FormationType,
  InteractiveMatchSummary,
  LiveMatchPlan,
  MatchEvent,
  NegotiationProposal,
  PlayerStats,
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
  calculateStartingChance,
  commitInteractiveMatch,
  createDirectClubOffer,
  evaluateWorkPermit,
  generateTransferOffers,
  getClubReputationLabel,
  getOpponentClubTactics,
  getScheduledMatchForClub,
  migrateSave,
  negotiateOffer,
  normalizeLeagueStandings,
  performTraining,
  prepareLiveMatch,
  processTransferRequest,
  resolvePlayerSlotInFormation,
} from '../utils/engine';
import { LiveMatchModal } from './LiveMatchModal';
import { OffPitchEventModal } from './OffPitchEventModal';
import { PlayerAvatar } from './PlayerAvatar';

interface CareerHubProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onStartNewCareer: () => void;
  onBackToTitle: () => void;
}

type HubTab = 'matchday' | 'profile' | 'contract' | 'world';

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

  // Match playback state
  const [isSimulating, setIsSimulating] = useState(false);
  const [visibleEventCount, setVisibleEventCount] = useState(0);
  const [activeLiveMatch, setActiveLiveMatch] = useState<LiveMatchPlan | null>(null);
  const [showOffPitchModal, setShowOffPitchModal] = useState(false);
  const simTimerRef = useRef<number | null>(null);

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
    };
  }, []);

  const toggleMute = () => {
    sfx.muted = !muted;
    setMuted(!muted);
    if (!sfx.muted) sfx.playTap();
  };

  const handleTrain = () => {
    if (player.trainedThisWeek || player.injuryWeeks > 0) return;
    sfx.playTap();
    const { updatedPlayer, outcome } = performTraining(player, trainingFocus, trainingIntensity);
    setTrainingOutcome(outcome);
    onUpdateSave({
      ...save,
      player: updatedPlayer,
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
    });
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
          }
          return next;
        });
      }, 340);
    }
  };

  const handleCompleteLiveMatch = (summary: InteractiveMatchSummary) => {
    const nextSave = commitInteractiveMatch(save, summary);
    setActiveLiveMatch(null);
    setIsSimulating(false);
    onUpdateSave(nextSave);
    if (nextSave.lastMatch) {
      setVisibleEventCount(getKeyMatchEvents(nextSave.lastMatch.events, nextSave.lastMatch.rating).length);
    }
  };

  const handleSkipPlayback = () => {
    if (simTimerRef.current) window.clearInterval(simTimerRef.current);
    setIsSimulating(false);
    if (save.lastMatch) {
      setVisibleEventCount(getKeyMatchEvents(save.lastMatch.events, save.lastMatch.rating).length);
    }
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

  const projectedTrainingFatigueGain =
    trainingFocus === 'recovery'
      ? 0
      : trainingIntensity === 'light'
      ? 8
      : trainingIntensity === 'normal'
      ? 15
      : 25;

  const projectedTrainingInjuryRisk = useMemo(() => {
    if (trainingFocus === 'recovery') return 0;
    const proj = player.fatigue + projectedTrainingFatigueGain;
    if (trainingIntensity === 'intense') return proj > 78 ? 42 : proj > 60 ? 18 : 6;
    return proj > 88 ? 22 : 2;
  }, [trainingFocus, trainingIntensity, player.fatigue, projectedTrainingFatigueGain]);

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
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {(
              [
                ['matchday', 'ลงสนาม & ฝึกซ้อม'],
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
              onClick={toggleMute}
              title={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-800 text-slate-300 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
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

      {/* Main Content (with bottom padding on mobile so fixed bottom tab bar never covers content) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-8 py-2 sm:py-3 pb-16 md:pb-3">
        {/* TAB 1: MATCHDAY & TRAINING */}
        {activeTab === 'matchday' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left / Primary Column: Next Match & Match Report */}
              <div className="lg:col-span-7 space-y-3">
                {/* Next Match Banner Card */}
                <section className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#131C24] min-h-[212px] sm:min-h-[208px] flex flex-col justify-between">
                  <img
                    src={`${import.meta.env.BASE_URL}src/assets/images/matchday_pitch_banner_1796382359257.jpg`}
                    alt="Matchday Pitch"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#131C24] via-[#131C24]/80 to-[#131C24]/30" />
                  <div className="relative z-10 p-4 sm:p-7 flex-1 flex flex-col justify-between gap-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                      <span className="truncate">
                        {currentLeague.name} · นัดที่ {save.week}/{save.totalWeeksInSeason}
                      </span>
                      <span className="text-slate-300 shrink-0">
                        {isNextHome ? 'เกมเหย้า' : 'เกมเยือน'}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <h2 className="text-lg sm:text-2xl font-bold text-white leading-snug">
                          {isNextHome
                            ? `${currentClub.name} vs ${nextOpponent.name}`
                            : `${nextOpponent.name} vs ${currentClub.name}`}
                        </h2>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300">
                          <span>
                            ความแกร่งคู่แข่ง{' '}
                            <strong className="font-mono-num text-white">{nextOpponent.prestige}</strong>
                          </span>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span>
                            โอกาสตัวจริง{' '}
                            <strong className="font-mono-num text-emerald-400">{currentStartingChance}%</strong>
                          </span>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="font-mono-num text-slate-200">
                            {teamFormation} vs {nextOppTactics.formation}
                          </span>
                          {player.injuryWeeks > 0 && (
                            <>
                              <span className="text-slate-600" aria-hidden="true">·</span>
                              <span className="text-rose-400 font-medium">
                                พักฟื้น {player.injuryWeeks} สัปดาห์
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={handleSimulateMatch}
                        disabled={isSimulating || Boolean(activeLiveMatch)}
                        className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-50 text-slate-950 font-bold text-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        {player.injuryWeeks > 0 ? 'ข้ามสัปดาห์ (พักฟื้น)' : 'จำลองการแข่งขัน'}
                      </button>
                    </div>
                  </div>
                </section>

                {/* Pre-Match Tactics & Formation Bar */}
                <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-white">
                      แท็กติกและแผนการเล่น ·{' '}
                      <span className="text-emerald-400 font-semibold">
                        #{player.avatar.squadNumber} {playerRoleFit.slot.roleTitleTh}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      คู่แข่งใช้{' '}
                      <strong className="font-mono-num text-slate-200">{nextOppTactics.formation}</strong> ·{' '}
                      <span className="text-slate-200">{TACTICS_META[nextOppTactics.tactic].shortLabel}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-slate-400">ระบบทีม (Formation)</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['4-3-3', '4-2-3-1', '3-5-2', '4-4-2'] as FormationType[]).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => {
                              sfx.playTap();
                              onUpdateSave({ ...save, teamFormation: fmt });
                            }}
                            className={`min-h-[44px] rounded-lg font-mono-num text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                              teamFormation === fmt
                                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {fmt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] text-slate-400">สไตล์การเล่น (Playstyle)</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['high_press', 'possession', 'counter'] as TacticalStyle[]).map((tac) => (
                          <button
                            key={tac}
                            type="button"
                            onClick={() => {
                              sfx.playTap();
                              onUpdateSave({ ...save, teamTactic: tac });
                            }}
                            className={`min-h-[44px] px-2 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                              teamTactic === tac
                                ? 'bg-amber-400 border-amber-300 text-slate-950'
                                : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {TACTICS_META[tac].shortLabel}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-slate-300 pt-2 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2">
                    <span>{TACTICS_META[teamTactic].summary}</span>
                    {!playerRoleFit.isExactFit && (
                      <span className="text-amber-400">เล่นนอกตำแหน่งถนัดเล็กน้อยในแผนนี้</span>
                    )}
                  </div>
                </section>

                {/* Match Result & Key Highlights */}
                {save.lastMatch && (
                  <section className="bg-[#131C24] border border-slate-800 rounded-xl p-6 sm:p-7 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-400">
                          ผลแข่งล่าสุด · สัปดาห์ที่ {save.lastMatch.week}
                        </div>
                        <div className="text-lg sm:text-xl font-bold text-white mt-1">
                          {getClubById(save.lastMatch.clubId).name}{' '}
                          <span className="font-mono-num text-emerald-400 mx-1.5">
                            {save.lastMatch.teamScore} - {save.lastMatch.opponentScore}
                          </span>{' '}
                          {getClubById(save.lastMatch.opponentId).name}
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        {isSimulating && (
                          <button
                            onClick={handleSkipPlayback}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16202A] border border-slate-700 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
                          >
                            <FastForward className="w-3.5 h-3.5" />
                            ข้ามไปจบเกม
                          </button>
                        )}
                        {save.lastMatch.rating > 0 && (
                          <div className="text-right">
                            <div className="text-[11px] text-slate-400">
                              เรตติ้ง{save.lastMatch.motm ? ' · MOTM' : ''}
                            </div>
                            <div className="font-mono-num text-2xl font-bold text-amber-400 leading-tight">
                              {save.lastMatch.rating.toFixed(1)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Key Stat Highlights */}
                    {save.lastMatch.rating > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-800/80">
                        <div>
                          <div className="text-[11px] text-slate-400">ประตู</div>
                          <div
                            className={`font-mono-num text-xl font-bold mt-0.5 ${
                              save.lastMatch.playerGoals > 0 ? 'text-emerald-400' : 'text-white'
                            }`}
                          >
                            {save.lastMatch.playerGoals}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">แอสซิสต์</div>
                          <div
                            className={`font-mono-num text-xl font-bold mt-0.5 ${
                              save.lastMatch.playerAssists > 0 ? 'text-sky-400' : 'text-white'
                            }`}
                          >
                            {save.lastMatch.playerAssists}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">พัฒนาพลัง</div>
                          <div className="font-mono-num text-sm font-semibold text-emerald-400 mt-1.5">
                            {Object.keys(save.lastMatch.statGrowth).length > 0
                              ? Object.entries(save.lastMatch.statGrowth)
                                  .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                                  .join(', ')
                              : '-'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">โบนัสแมตช์</div>
                          <div className="font-mono-num text-sm font-semibold text-amber-400 mt-1.5">
                            {typeof save.lastMatch.bonusEarned === 'number' && save.lastMatch.bonusEarned > 0
                              ? `+€${save.lastMatch.bonusEarned.toLocaleString()}`
                              : '-'}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Concise Key Events */}
                    <div className="divide-y divide-slate-800/60 max-h-56 overflow-y-auto pr-1">
                      {(() => {
                        const keyEvents = getKeyMatchEvents(save.lastMatch.events, save.lastMatch.rating);
                        return keyEvents
                          .slice(0, isSimulating ? visibleEventCount : keyEvents.length)
                          .map((ev, idx) => {
                            const meta = EVENT_META[ev.type];
                            return (
                              <div
                                key={idx}
                                className="flex items-baseline gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
                              >
                                <span className="font-mono-num font-bold text-slate-400 w-8 shrink-0">
                                  {ev.minute}&apos;
                                </span>
                                <span className={`font-semibold w-20 shrink-0 ${meta.toneClass}`}>
                                  {meta.label}
                                </span>
                                <span className="text-slate-300 leading-relaxed">{ev.text}</span>
                              </div>
                            );
                          });
                      })()}
                    </div>
                  </section>
                )}
              </div>

              {/* Right Column: Weekly Off-Pitch Events & Training Panel */}
              <div className="lg:col-span-5 space-y-6">
                {/* Weekly Off-Pitch Events Card */}
                {weeklyEvents.length > 0 && (
                  <section className="bg-[#131C24] border border-slate-800 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CalendarDays className="w-5 h-5 text-amber-400" />
                        <h3 className="text-base font-bold text-white">เหตุการณ์นอกสนาม</h3>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-emerald-400">
                        {weeklyResolvedCount}/{weeklyEvents.length} วัน
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5">
                      {weeklyEvents.map((ev, idx) => (
                        <div
                          key={ev.id}
                          title={ev.title}
                          className={`h-2 rounded-sm ${
                            ev.outcome
                              ? 'bg-emerald-400'
                              : idx === weeklyResolvedCount
                              ? 'bg-amber-400'
                              : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5 space-y-1">
                      <div className="text-[11px] text-slate-400">
                        {nextOffPitchEvent
                          ? `${nextOffPitchEvent.dayLabel} · เหตุการณ์ถัดไป`
                          : 'ดำเนินกิจวัตรครบทั้งสัปดาห์แล้ว'}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-white truncate">
                        {nextOffPitchEvent
                          ? nextOffPitchEvent.title
                          : 'สามารถทบทวนผลหรือเตรียมตัวลงแข่งได้ทันที'}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>
                        เพื่อนร่วมทีม{' '}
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
                        <strong className="font-mono-num text-emerald-400">{managerRelation}</strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        sfx.playTap();
                        setShowOffPitchModal(true);
                      }}
                      className="w-full min-h-[48px] py-2.5 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-slate-950 font-bold text-xs sm:text-sm transition-all cursor-pointer"
                    >
                      {nextOffPitchEvent ? 'ดำเนินวันต่อไป' : 'ดูสรุปเหตุการณ์สัปดาห์นี้'}
                    </button>
                  </section>
                )}

                <aside className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-7 space-y-5 sm:space-y-6">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Dumbbell className="w-5 h-5 text-emerald-400" />
                      <h3 className="text-base font-bold text-white">ฝึกซ้อมประจำสัปดาห์</h3>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        player.trainedThisWeek ? 'text-slate-400' : 'text-emerald-400'
                      }`}
                    >
                      {player.trainedThisWeek ? 'ซ้อมแล้ว' : 'พร้อมซ้อม'}
                    </span>
                  </div>

                {/* Compact Skill Grid (Tooltip holds detailed description) */}
                <div className="space-y-2.5">
                  <label className="block text-xs text-slate-400">เลือกทักษะ</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {TRAINING_OPTIONS.map((opt) => {
                      const isRecovery = opt.id === 'recovery';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.desc}
                          onClick={() => {
                            sfx.playTap();
                            setTrainingFocus(opt.id);
                          }}
                          className={`min-h-[46px] flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                            isRecovery ? 'col-span-2' : ''
                          } ${
                            trainingFocus === opt.id
                              ? 'bg-emerald-500/15 border-emerald-500 text-white'
                              : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span className="text-xs font-semibold truncate">{opt.label}</span>
                          {!isRecovery && (
                            <span className="font-mono-num text-sm font-bold text-emerald-400 shrink-0">
                              {player.stats[opt.id as keyof PlayerStats]}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Short Intensity Toggle */}
                {trainingFocus !== 'recovery' && (
                  <div className="space-y-2.5">
                    <label className="block text-xs text-slate-400">ระดับความเข้มข้น</label>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          ['light', 'เบา'],
                          ['normal', 'ปกติ'],
                          ['intense', 'หนัก'],
                        ] as const
                      ).map(([level, label]) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => {
                            sfx.playTap();
                            setTrainingIntensity(level);
                          }}
                          className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            trainingIntensity === level
                              ? 'bg-amber-400 border-amber-300 text-slate-950'
                              : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Compact Fatigue & Injury Metric Line */}
                <div className="flex items-center justify-between gap-4 py-3 border-y border-slate-800/80 text-xs">
                  <div className="text-slate-400">
                    ความล้า{' '}
                    <span className="font-mono-num font-bold text-slate-200 ml-1">
                      {trainingFocus === 'recovery' ? '-24 ถึง -40%' : `+${projectedTrainingFatigueGain}%`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
                    <span>เสี่ยงบาดเจ็บ</span>
                    <span
                      className={`font-mono-num font-bold ${
                        projectedTrainingInjuryRisk >= 18
                          ? 'text-rose-400'
                          : projectedTrainingInjuryRisk >= 6
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {projectedTrainingInjuryRisk}%
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleTrain}
                  disabled={player.trainedThisWeek || player.injuryWeeks > 0}
                  className="w-full min-h-[48px] py-3 px-4 rounded-lg bg-slate-100 hover:bg-white active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-semibold text-sm transition-all cursor-pointer"
                >
                  {player.injuryWeeks > 0
                    ? `พักฟื้นอาการบาดเจ็บ (${player.injuryWeeks} สัปดาห์)`
                    : player.trainedThisWeek
                    ? 'ฝึกซ้อมสัปดาห์นี้แล้ว'
                    : 'เริ่มฝึกซ้อม'}
                </button>

                {trainingOutcome && (
                  <div
                    className={`rounded-lg p-3.5 text-xs border ${
                      trainingOutcome.injured
                        ? 'bg-rose-950/50 border-rose-700 text-rose-200'
                        : 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200'
                    }`}
                  >
                    {trainingOutcome.message}
                  </div>
                )}
              </aside>
            </div>
            </div>

            {/* Organized Full-Width Bottom Summary Cards */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              <div className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-2">
                <div className="text-xs text-slate-400">OVR ปัจจุบัน</div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-num text-2xl sm:text-3xl font-bold text-emerald-400">
                    {player.ovr}
                  </span>
                  <span className="font-mono-num text-xs text-slate-400">
                    POT {player.potential}
                  </span>
                </div>
              </div>

              <div className="bg-[#131C24] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-2">
                <div className="text-xs text-slate-400">ความเหนื่อยล้า</div>
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={`font-mono-num text-2xl sm:text-3xl font-bold ${
                      player.fatigue > 75
                        ? 'text-rose-400'
                        : player.fatigue > 50
                        ? 'text-amber-400'
                        : 'text-white'
                    }`}
                  >
                    {player.fatigue}%
                  </span>
                  <span className="text-xs text-slate-400">
                    {player.fatigue > 75 ? 'เสี่ยงบาดเจ็บ' : player.fatigue > 50 ? 'ปานกลาง' : 'สดชื่น'}
                  </span>
                </div>
              </div>

              <div className="bg-[#131C24] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-2">
                <div className="text-xs text-slate-400">ขวัญกำลังใจ</div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-num text-2xl sm:text-3xl font-bold text-white">
                    {player.morale}%
                  </span>
                  <span className="text-xs text-slate-400">
                    {player.morale >= 75 ? 'มั่นใจสูง' : player.morale >= 50 ? 'ปานกลาง' : 'ต่ำ'}
                  </span>
                </div>
              </div>

              <div className="bg-[#131C24] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-2">
                <div className="text-xs text-slate-400">สถิติฤดูกาลนี้</div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-num text-xl sm:text-2xl font-bold text-white">
                    {player.seasonGoals}G · {player.seasonAssists}A
                  </span>
                  <span className="font-mono-num text-xs text-slate-400">
                    {player.seasonApps} นัด · {avgRating}
                  </span>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: PLAYER PROFILE & ATTRIBUTES */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Avatar & Bio Card */}
            <div className="lg:col-span-4 bg-[#131C24] border border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex flex-col items-center text-center space-y-3">
                <PlayerAvatar avatar={player.avatar} size={200} />
                <div>
                  <h2 className="text-xl font-bold text-white">{player.name}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {nationality.flag} {nationality.nameTh} · อายุ {player.age} ปี · ตำแหน่ง {player.primaryPos}
                    {player.secondaryPos ? ` / ${player.secondaryPos}` : ''}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">สโมสรปัจจุบัน</span>
                  <span className="font-medium text-white">{currentClub.name}</span>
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
                <div>
                  <div className="text-xs text-slate-400">สัญญาฉบับปัจจุบัน</div>
                  <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5">
                    {currentClub.name} · {currentLeague.name}
                  </h2>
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
                            <div>
                              <div className="text-xs text-slate-400">
                                {leagueCountry.flag} {offerLeague.name} · Tier {offerLeague.tier} (Strength {offerLeague.difficulty})
                              </div>
                              <h4 className="text-lg font-bold text-white mt-0.5">{offerClub.name}</h4>
                              <div className="text-[11px] text-slate-400">
                                {getClubReputationLabel(offerClub.prestige)} · โอกาสลงตัวจริง {startingChance}%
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
                          <div>
                            <div className="font-semibold text-white">{club.name}</div>
                            <div className="text-[11px] text-slate-400">
                              Rep <span className="font-mono-num text-amber-400">{club.prestige}</span> ·{' '}
                              {getClubReputationLabel(club.prestige)}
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
                            <td className={`py-2.5 pr-3 sticky left-7 z-10 truncate max-w-[170px] ${stickyBg}`}>
                              {c.name}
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
        <div className="grid grid-cols-4 items-center">
          {(
            [
              ['matchday', 'ลงสนาม', Play],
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
                className={`min-h-[56px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 transition-colors cursor-pointer ${
                  active ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <Icon className={`w-5 h-5 ${active && tabKey === 'matchday' ? 'fill-current' : ''}`} />
                </div>
                <span className="text-[11px] font-medium whitespace-nowrap leading-none">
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
      {/* Weekly Off-Pitch Events Modal */}
      {showOffPitchModal && (
        <OffPitchEventModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setShowOffPitchModal(false)}
        />
      )}
      {/* 2D Interactive Live Match Modal */}
      {activeLiveMatch && (
        <LiveMatchModal save={save} plan={activeLiveMatch} onComplete={handleCompleteLiveMatch} />
      )}
    </div>
  );
};
