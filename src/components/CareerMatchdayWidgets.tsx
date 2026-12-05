import React, { useId } from 'react';
import {
  Award,
  ChevronRight,
  Dumbbell,
  FastForward,
  Flame,
  HeartPulse,
  MessageSquareQuote,
  Shield,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  Club,
  FormationType,
  MatchEvent,
  MatchResult,
  MiniObjective,
  PlayerProfile,
  PlayerStats,
  SmartTrainingRecommendation,
  TacticalStyle,
  TrainingFocus,
  TrainingIntensity,
  TrainingOutcome,
} from '../types/game';
import { getClubById } from '../data/worldData';
import { TACTICS_META } from '../utils/engine';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';
import { TacticalMiniPitch } from './TacticalMiniPitch';

interface StadiumHeroBackdropProps {
  homeColor: string;
  awayColor: string;
}

export const StadiumHeroBackdrop: React.FC<StadiumHeroBackdropProps> = ({
  homeColor,
  awayColor,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 1200 620"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#060C13" />
          <stop offset="48%" stopColor="#0B1824" />
          <stop offset="100%" stopColor="#081C13" />
        </linearGradient>
        <radialGradient id={`beam-l-${uid}`} cx="22%" cy="22%" r="58%">
          <stop offset="0%" stopColor={homeColor} stopOpacity="0.32" />
          <stop offset="50%" stopColor={homeColor} stopOpacity="0.09" />
          <stop offset="100%" stopColor={homeColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`beam-r-${uid}`} cx="78%" cy="22%" r="58%">
          <stop offset="0%" stopColor={awayColor} stopOpacity="0.30" />
          <stop offset="50%" stopColor={awayColor} stopOpacity="0.08" />
          <stop offset="100%" stopColor={awayColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`turf-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#124E32" stopOpacity="0.82" />
          <stop offset="55%" stopColor="#0D3422" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#071710" stopOpacity="1" />
        </linearGradient>
        <linearGradient id={`flood-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`center-spot-${uid}`} cx="50%" cy="66%" r="44%">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Deep Arena Sky & Club Tinted Atmosphere */}
      <rect width="1200" height="620" fill={`url(#sky-${uid})`} />
      <rect width="1200" height="620" fill={`url(#beam-l-${uid})`} />
      <rect width="1200" height="620" fill={`url(#beam-r-${uid})`} />

      {/* Upper & Lower Stadium Bowl Roof & Stands */}
      <path
        d="M-30,275 Q600,150 1230,275 L1230,365 L-30,365 Z"
        fill="#0D1621"
        stroke="rgba(148,163,184,0.16)"
        strokeWidth="1.8"
      />
      <path
        d="M-30,222 Q600,104 1230,222"
        fill="none"
        stroke="rgba(226,232,240,0.15)"
        strokeWidth="3.5"
      />
      <path
        d="M-30,308 Q600,208 1230,308"
        fill="none"
        stroke="rgba(16,185,129,0.14)"
        strokeWidth="1.5"
      />

      {/* Stadium Crowd Light Specks */}
      <g fill="#E2E8F0" opacity="0.22">
        <circle cx="110" cy="245" r="1.8" />
        <circle cx="195" cy="228" r="1.5" />
        <circle cx="290" cy="212" r="1.8" />
        <circle cx="385" cy="200" r="1.6" />
        <circle cx="490" cy="192" r="1.8" />
        <circle cx="600" cy="189" r="2.0" />
        <circle cx="710" cy="192" r="1.8" />
        <circle cx="815" cy="200" r="1.6" />
        <circle cx="910" cy="212" r="1.8" />
        <circle cx="1005" cy="228" r="1.5" />
        <circle cx="1090" cy="245" r="1.8" />
      </g>

      {/* Dual Floodlight Pylons + Volumetric Cones */}
      <g>
        <rect x="168" y="28" width="54" height="16" rx="2" fill="#F1F5F9" fillOpacity="0.86" />
        <polygon points="172,44 218,44 480,410 20,410" fill={`url(#flood-${uid})`} opacity="0.46" />
        <rect x="978" y="28" width="54" height="16" rx="2" fill="#F1F5F9" fillOpacity="0.86" />
        <polygon points="982,44 1028,44 1180,410 720,410" fill={`url(#flood-${uid})`} opacity="0.46" />
      </g>

      {/* Illuminated Pitch Turf Perspective Floor */}
      <polygon points="0,342 1200,342 1200,620 0,620" fill={`url(#turf-${uid})`} />
      <rect width="1200" height="620" fill={`url(#center-spot-${uid})`} />

      {/* Mowed Turf Stripes */}
      <polygon points="150,342 290,342 190,620 0,620" fill="rgba(255,255,255,0.032)" />
      <polygon points="440,342 580,342 560,620 390,620" fill="rgba(255,255,255,0.032)" />
      <polygon points="730,342 870,342 940,620 770,620" fill="rgba(255,255,255,0.032)" />

      {/* Perspective Pitch Markings + Goal Silhouette */}
      <g stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" fill="none">
        <line x1="0" y1="342" x2="1200" y2="342" />
        <line x1="600" y1="342" x2="600" y2="620" />
        <ellipse cx="600" cy="458" rx="165" ry="50" />
        <circle cx="600" cy="458" r="3.5" fill="rgba(255,255,255,0.45)" />
        {/* Penalty Arc Hints */}
        <path d="M90,342 L30,455 L0,455" opacity="0.6" />
        <path d="M1110,342 L1170,455 L1200,455" opacity="0.6" />
      </g>

      {/* Distant Stadium Advertising Perimeter Glow */}
      <line x1="0" y1="341" x2="1200" y2="341" stroke="rgba(52,211,153,0.34)" strokeWidth="2" />

      {/* Subtle Overall Vignette Scrim */}
      <rect width="1200" height="620" fill="url(#sky-${uid})" opacity="0.34" />
    </svg>
  );
};

interface PlayerStageHudProps {
  player: PlayerProfile;
  club: Club;
  avgRating: string;
  onInspectProfile: () => void;
}

export const PlayerStageHud: React.FC<PlayerStageHudProps> = ({
  player,
  club,
  avgRating,
  onInspectProfile,
}) => {
  const fitness = Math.max(0, Math.min(100, 100 - player.fatigue));
  const fitnessStatus =
    fitness >= 65 ? 'พร้อมลุย' : fitness >= 35 ? 'เริ่มล้า' : 'เสี่ยงเจ็บ';
  const fitnessBarColor =
    fitness >= 65
      ? 'from-emerald-400 to-teal-300'
      : fitness >= 35
      ? 'from-amber-400 to-yellow-300'
      : 'from-rose-500 to-orange-400';

  const morale = Math.max(0, Math.min(100, player.morale));
  const moraleStatus =
    morale >= 75 ? 'มั่นใจสูง' : morale >= 50 ? 'ปกติ' : 'ตึงเครียด';
  const moraleBarColor =
    morale >= 75
      ? 'from-sky-400 to-cyan-300'
      : morale >= 50
      ? 'from-amber-400 to-amber-300'
      : 'from-rose-500 to-rose-400';

  return (
    <section className="relative overflow-hidden rounded-xl border border-slate-600/50 bg-[#0B141E]/72 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.08)] p-3.5 sm:p-4">
      <div
        className="pointer-events-none absolute -top-10 -left-10 w-28 h-28 rounded-full opacity-20 blur-2xl"
        style={{ backgroundColor: club.primaryColor }}
      />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        {/* Identity + OVR */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onInspectProfile}
            title="เปิดการ์ดนักเตะ & ค่าพลัง"
            className="relative shrink-0 rounded-xl overflow-hidden border border-slate-500/70 bg-[#091017] hover:border-emerald-400 transition-colors cursor-pointer"
          >
            <PlayerAvatar avatar={player.avatar} size={62} />
            <span className="absolute bottom-0 inset-x-0 bg-[#080E15]/90 text-[10px] font-mono-num font-bold text-emerald-400 text-center py-0.5 border-t border-slate-700/70">
              {player.primaryPos} · #{player.avatar.squadNumber}
            </span>
          </button>

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-baseline gap-2.5">
              <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                {player.name}
              </h3>
              <span className="font-mono-num text-lg font-black text-emerald-400 shrink-0">
                {player.ovr} <span className="text-[10px] font-semibold text-slate-400">OVR</span>
              </span>
              <span className="font-mono-num text-[11px] text-slate-400 shrink-0 hidden sm:inline">
                POT {player.potential}
              </span>
            </div>
            <div className="text-xs font-mono-num text-slate-300">
              {player.seasonApps} นัด · {player.seasonGoals}G {player.seasonAssists}A ·{' '}
              <span className="text-amber-300 font-semibold">เรต {avgRating}</span>
            </div>
            <button
              type="button"
              onClick={onInspectProfile}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer pt-0.5"
            >
              <Sparkles className="w-3 h-3" />
              <span>เปิดการ์ดนักเตะ &amp; ค่าพลัง</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Dual Power Bars: Fitness & Morale */}
        <div className="grid grid-cols-2 sm:w-[270px] gap-3 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                <HeartPulse className="w-3 h-3 text-emerald-400 shrink-0" />
                ความฟิต
              </span>
              <span className="font-mono-num font-bold text-white">{fitness}%</span>
            </div>
            <div className="h-2 bg-[#070C12] border border-slate-700/80 rounded-full overflow-hidden p-[1px]">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${fitnessBarColor} transition-all duration-300`}
                style={{ width: `${fitness}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400">{fitnessStatus}</div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                <Flame className="w-3 h-3 text-sky-400 shrink-0" />
                ขวัญกำลังใจ
              </span>
              <span className="font-mono-num font-bold text-white">{morale}%</span>
            </div>
            <div className="h-2 bg-[#070C12] border border-slate-700/80 rounded-full overflow-hidden p-[1px]">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${moraleBarColor} transition-all duration-300`}
                style={{ width: `${morale}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400">{moraleStatus}</div>
          </div>
        </div>
      </div>
    </section>
  );
};

interface LastMatchCompactBarProps {
  lastMatch: MatchResult | null;
  isSimulating: boolean;
  hasPendingInterview?: boolean;
  hasPendingInjury?: boolean;
  onOpenInterview?: () => void;
  onOpenInjury?: () => void;
  onSkipPlayback: () => void;
  onOpenReport: () => void;
  currentClub: Club;
}

export const LastMatchCompactBar: React.FC<LastMatchCompactBarProps> = ({
  lastMatch,
  isSimulating,
  hasPendingInterview,
  hasPendingInjury,
  onOpenInterview,
  onOpenInjury,
  onSkipPlayback,
  onOpenReport,
  currentClub,
}) => {
  if (!lastMatch) {
    return (
      <section className="rounded-xl border border-slate-600/45 bg-[#0B141E]/68 backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <ClubBadge club={currentClub} size={22} showCode={false} />
          <span className="text-slate-200 truncate">
            นัดเปิดสนามกำลังรอคุณอยู่ · ปรับแผนการเล่นหรือกดลงสนามเพื่อเริ่มเกมแรก
          </span>
        </div>
        {hasPendingInjury && onOpenInjury ? (
          <button
            type="button"
            onClick={onOpenInjury}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-xs font-bold text-rose-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <HeartPulse className="w-3.5 h-3.5 text-rose-300 shrink-0" />
            <span>เลือกรักษาบาดเจ็บ</span>
          </button>
        ) : (
          <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
        )}
      </section>
    );
  }

  const homeClub = getClubById(lastMatch.clubId);
  const oppClub = getClubById(lastMatch.opponentId);
  const won = lastMatch.teamScore > lastMatch.opponentScore;
  const draw = lastMatch.teamScore === lastMatch.opponentScore;

  return (
    <section className="rounded-xl border border-slate-600/50 bg-[#0B141E]/72 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`text-[11px] font-extrabold uppercase tracking-wide shrink-0 ${
            won ? 'text-emerald-400' : draw ? 'text-amber-300' : 'text-rose-400'
          }`}
        >
          {won ? 'ชนะ' : draw ? 'เสมอ' : 'แพ้'} · W{lastMatch.week}
        </span>

        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white min-w-0">
          <ClubBadge club={homeClub} size={22} showCode={false} />
          <span className="truncate max-w-[92px] sm:max-w-[140px]">{homeClub.name}</span>
          <span className="font-mono-num text-emerald-400 px-1 shrink-0">
            {lastMatch.teamScore}-{lastMatch.opponentScore}
          </span>
          <span className="truncate max-w-[92px] sm:max-w-[140px]">{oppClub.name}</span>
          <ClubBadge club={oppClub} size={22} showCode={false} />
        </div>
      </div>

      <div className="flex items-center gap-2.5 ml-auto shrink-0">
        {lastMatch.rating > 0 && (
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono-num text-slate-300">
            <span>{lastMatch.playerGoals}G</span>
            <span className="text-slate-600">·</span>
            <span>{lastMatch.playerAssists}A</span>
            <span className="text-slate-600">·</span>
            <span className="text-amber-400 font-bold">
              {lastMatch.rating.toFixed(1)}
              {lastMatch.motm ? ' MOTM' : ''}
            </span>
          </div>
        )}

        {isSimulating && (
          <button
            type="button"
            onClick={onSkipPlayback}
            className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1A2634] border border-slate-600 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <FastForward className="w-3.5 h-3.5" />
            ข้าม
          </button>
        )}

        {hasPendingInjury && onOpenInjury && !isSimulating && (
          <button
            type="button"
            onClick={onOpenInjury}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-xs font-bold text-rose-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <HeartPulse className="w-3.5 h-3.5 text-rose-300 shrink-0" />
            <span>เลือกรักษาบาดเจ็บ</span>
          </button>
        )}

        {hasPendingInterview && onOpenInterview && !isSimulating && (
          <button
            type="button"
            onClick={onOpenInterview}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-xs font-bold text-sky-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <MessageSquareQuote className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>ตอบสื่อ</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenReport}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#152331]/90 hover:bg-[#1E3144] border border-slate-500/70 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>รายงานแมตช์</span>
          <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />
        </button>
      </div>
    </section>
  );
};

interface MiniObjectiveStripProps {
  objective: MiniObjective;
  completedCount: number;
}

export const MiniObjectiveStrip: React.FC<MiniObjectiveStripProps> = ({
  objective,
  completedCount,
}) => {
  const remainingMatches = Math.max(0, objective.matchesWindow - objective.matchesElapsed);
  const isAvgRating = objective.type === 'AVG_RATING';
  const currentAvg = objective.matchesElapsed > 0 ? (objective.progress / 10).toFixed(1) : '-';
  const targetAvg = (objective.targetRating ?? 7.2).toFixed(1);

  const ratio = isAvgRating
    ? Math.min(
        100,
        Math.round(
          ((objective.matchesElapsed / Math.max(1, objective.matchesWindow)) * 60) +
            (objective.matchesElapsed > 0 && objective.progress >= objective.target ? 40 : 15)
        )
      )
    : Math.min(100, Math.round((objective.progress / Math.max(1, objective.target)) * 100));

  const progressText = isAvgRating
    ? `เฉลี่ย ${currentAvg} / ${targetAvg} (${objective.matchesElapsed}/${objective.matchesWindow} นัด)`
    : objective.type === 'TRAIN_CONSISTENT'
    ? `${objective.progress}/${objective.target} สัปดาห์`
    : `${objective.progress}/${objective.target} · เหลือ ${remainingMatches} นัด`;

  return (
    <section className="rounded-xl border border-amber-400/35 bg-[#0F1722]/76 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3.5 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Target className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-[11px] font-bold text-amber-300 shrink-0">ภารกิจระยะสั้น</span>
            <span className="text-slate-500 text-[11px]" aria-hidden="true">·</span>
            <span className="text-xs font-extrabold text-white truncate">{objective.title}</span>
          </div>
          {completedCount > 0 && (
            <span className="font-mono-num text-[10px] font-bold text-emerald-300 shrink-0">
              สำเร็จ {completedCount}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
          <span className="truncate text-slate-400">{objective.description}</span>
          <span className="font-mono-num font-bold text-amber-300 shrink-0">{progressText}</span>
        </div>

        <div className="h-1.5 bg-[#070C12] border border-slate-700/80 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${Math.max(4, ratio)}%` }}
          />
        </div>
      </div>

      <div className="sm:border-l sm:border-slate-700/70 sm:pl-3 shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1">
        <span className="text-[10px] text-slate-400">รางวัลโบนัส</span>
        <span className="font-mono-num text-[11px] font-bold text-emerald-300 whitespace-nowrap">
          {objective.rewardLabel}
        </span>
      </div>
    </section>
  );
};

interface TacticsModalProps {
  formation: FormationType;
  tactic: TacticalStyle;
  playerSlotIndex: number;
  playerRoleTitleTh: string;
  squadNumber: number;
  isExactFit: boolean;
  primaryColor: string;
  oppFormation: FormationType;
  oppTactic: TacticalStyle;
  tacticsMeta: typeof TACTICS_META;
  onChangeFormation: (fmt: FormationType) => void;
  onChangeTactic: (tac: TacticalStyle) => void;
  onClose: () => void;
}

export const TacticsModal: React.FC<TacticsModalProps> = ({
  formation,
  tactic,
  playerSlotIndex,
  playerRoleTitleTh,
  squadNumber,
  isExactFit,
  primaryColor,
  oppFormation,
  oppTactic,
  tacticsMeta,
  onChangeFormation,
  onChangeTactic,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#101822] border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-5 my-auto shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs text-emerald-400 font-semibold">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              บอร์ดวางแผนก่อนลงสนาม
            </div>
            <h3 className="text-lg font-extrabold text-white">
              แท็กติก &amp; ตำแหน่งของคุณ: #{squadNumber} {playerRoleTitleTh}
            </h3>
            <p className="text-xs text-slate-400">
              คาดการณ์คู่แข่ง: <strong className="font-mono-num text-slate-200">{oppFormation}</strong> ·{' '}
              <span className="text-slate-200">{tacticsMeta[oppTactic].shortLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างแท็กติก"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#18222D] hover:bg-[#223040] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_205px] gap-5 items-center">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">ระบบทีม (Formation)</label>
              <div className="grid grid-cols-4 gap-2">
                {(['4-3-3', '4-2-3-1', '3-5-2', '4-4-2'] as FormationType[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onChangeFormation(fmt)}
                    className={`min-h-[44px] rounded-lg font-mono-num text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      formation === fmt
                        ? 'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-300 text-slate-950 shadow-[0_4px_14px_rgba(16,185,129,0.28)]'
                        : 'bg-[#0B1117] border-slate-700/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">สไตล์การเล่น (Playstyle)</label>
              <div className="grid grid-cols-3 gap-2">
                {(['high_press', 'possession', 'counter'] as TacticalStyle[]).map((tac) => (
                  <button
                    key={tac}
                    type="button"
                    onClick={() => onChangeTactic(tac)}
                    className={`min-h-[44px] px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      tactic === tac
                        ? 'bg-gradient-to-b from-amber-300 to-amber-400 border-amber-200 text-slate-950 shadow-[0_4px_14px_rgba(245,158,11,0.25)]'
                        : 'bg-[#0B1117] border-slate-700/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {tacticsMeta[tac].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#0B1117] border border-slate-800 rounded-xl p-3 space-y-1 text-xs">
              <div className="text-slate-200 leading-relaxed">{tacticsMeta[tactic].summary}</div>
              {!isExactFit && (
                <div className="text-amber-400 font-medium">
                  หมายเหตุ: ตำแหน่งในแผนนี้ต่างจากตำแหน่งถนัดหลักของคุณเล็กน้อย
                </div>
              )}
            </div>
          </div>

          <div className="max-w-[210px] sm:max-w-none mx-auto w-full">
            <TacticalMiniPitch
              formation={formation}
              playerSlotIndex={playerSlotIndex}
              squadNumber={squadNumber}
              primaryColor={primaryColor}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
        >
          ยืนยันแผนการเล่น
        </button>
      </div>
    </div>
  );
};

interface TrainingCampModalProps {
  player: PlayerProfile;
  trainingOptions: { id: TrainingFocus; label: string; desc: string }[];
  trainingFocus: TrainingFocus;
  trainingIntensity: TrainingIntensity;
  autoTrainingEnabled: boolean;
  smartPlan: SmartTrainingRecommendation;
  projectedFatigueDelta: number;
  projectedInjuryRisk: number;
  trainingOutcome: TrainingOutcome | null;
  onToggleAuto: () => void;
  onSelectFocus: (focus: TrainingFocus) => void;
  onSelectIntensity: (intensity: TrainingIntensity) => void;
  onOpenShop?: () => void;
  onTrain: () => void;
  onClose: () => void;
}

export const TrainingCampModal: React.FC<TrainingCampModalProps> = ({
  player,
  trainingOptions,
  trainingFocus,
  trainingIntensity,
  autoTrainingEnabled,
  smartPlan,
  projectedFatigueDelta,
  projectedInjuryRisk,
  trainingOutcome,
  onToggleAuto,
  onSelectFocus,
  onSelectIntensity,
  onOpenShop,
  onTrain,
  onClose,
}) => {
  const activeOption = trainingOptions.find((o) => o.id === trainingFocus);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#101822] border border-emerald-500/35 rounded-2xl max-w-lg w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-4 my-auto shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs text-emerald-400 font-semibold">
              <Dumbbell className="w-3.5 h-3.5" />
              ศูนย์ฝึกซ้อมสโมสร
            </div>
            <h3 className="text-lg font-extrabold text-white">เลือกโปรแกรมฝึกซ้อมประจำสัปดาห์</h3>
            <p className="text-xs text-slate-400">
              ความฟิตปัจจุบัน{' '}
              <strong className="font-mono-num text-white">{100 - player.fatigue}%</strong> ·{' '}
              ขวัญกำลังใจ{' '}
              <strong className="font-mono-num text-emerald-300">{player.morale}%</strong> ·{' '}
              {player.trainedThisWeek ? 'ซ้อมแล้ว' : 'ซ้อมได้ 1 ครั้ง/สัปดาห์'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างฝึกซ้อม"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#18222D] hover:bg-[#223040] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Smart Auto-Training Card */}
        <div
          className={`rounded-xl p-3 border transition-colors space-y-2 ${
            autoTrainingEnabled
              ? 'bg-emerald-950/35 border-emerald-500/50'
              : 'bg-[#0B1117] border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles
                className={`w-4 h-4 shrink-0 ${
                  autoTrainingEnabled ? 'text-emerald-400' : 'text-amber-400'
                }`}
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  ระบบฝึกซ้อมอัตโนมัติอัจฉริยะ (Auto)
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {autoTrainingEnabled
                    ? 'เปิดใช้งาน: โค้ชจัดแผนตามความฟิตและขวัญกำลังใจอัตโนมัติ'
                    : 'โหมดกำหนดเอง (Manual) · เปิดสวิตช์เพื่อให้โค้ชเลือกให้'}
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoTrainingEnabled}
              aria-label="เปิด-ปิดโหมดฝึกซ้อมอัตโนมัติ"
              onClick={onToggleAuto}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                autoTrainingEnabled
                  ? 'bg-emerald-500 border-emerald-300'
                  : 'bg-slate-800 border-slate-600'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  autoTrainingEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-[11px]">
            <span className="text-emerald-200/95 leading-snug">{smartPlan.coachMessage}</span>
            <span className="font-mono-num shrink-0 font-bold text-slate-300">
              เสี่ยงเจ็บ{' '}
              <span
                className={
                  smartPlan.projectedInjuryRisk >= 18
                    ? 'text-rose-400'
                    : smartPlan.projectedInjuryRisk >= 6
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }
              >
                {smartPlan.projectedInjuryRisk}%
              </span>
            </span>
          </div>
        </div>

        {/* Focus Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
            <span>ทักษะที่ต้องการพัฒนา</span>
            <span className="text-[11px] font-normal text-slate-400">
              {autoTrainingEnabled ? 'กดเลือกเองเพื่อสลับเป็น Manual' : 'โหมดเลือกเอง (Manual)'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {trainingOptions.map((opt) => {
              const isRecovery = opt.id === 'recovery';
              const active = trainingFocus === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectFocus(opt.id)}
                  className={`min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                    isRecovery ? 'col-span-2' : ''
                  } ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_14px_rgba(16,185,129,0.2)]'
                      : 'bg-[#0B1117] border-slate-800 text-slate-300 hover:border-slate-600'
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
          {activeOption && (
            <p className="text-xs text-slate-400 pt-0.5">{activeOption.desc}</p>
          )}
        </div>

        {/* Intensity Selector */}
        {trainingFocus !== 'recovery' && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">ความเข้มข้นในการซ้อม</div>
            <div className="grid grid-cols-3 gap-2">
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
                  onClick={() => onSelectIntensity(level)}
                  className={`min-h-[42px] py-1.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                    trainingIntensity === level
                      ? 'bg-gradient-to-b from-amber-300 to-amber-400 border-amber-200 text-slate-950'
                      : 'bg-[#0B1117] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {(player.trainingBoostActive || player.injuryShieldActive) && (
          <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/40 px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-emerald-200">
            {player.trainingBoostActive && (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                โปรโภชนาการพร้อมใช้ (+1 พลังซ้อม)
              </span>
            )}
            {player.injuryShieldActive && (
              <span className="inline-flex items-center gap-1 font-semibold text-sky-200">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                Prehab ลดเสี่ยงเจ็บ 75%
              </span>
            )}
          </div>
        )}

        {/* Impact Line */}
        <div className="flex items-center justify-between gap-4 py-2.5 px-3.5 rounded-xl bg-[#0B1117] border border-slate-800 text-xs">
          <span className="text-slate-400">
            ความล้าที่คาดการณ์{' '}
            <strong className="font-mono-num text-slate-100 ml-1">
              {projectedFatigueDelta <= 0
                ? `${projectedFatigueDelta}%`
                : `+${projectedFatigueDelta}%`}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
            <span>เสี่ยงบาดเจ็บ</span>
            <strong
              className={`font-mono-num ${
                projectedInjuryRisk >= 18
                  ? 'text-rose-400'
                  : projectedInjuryRisk >= 6
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              {projectedInjuryRisk}%
            </strong>
          </span>
        </div>

        {trainingOutcome && (
          <div
            className={`rounded-xl p-3 text-xs border leading-relaxed ${
              trainingOutcome.injured
                ? 'bg-rose-950/50 border-rose-700 text-rose-200'
                : 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200'
            }`}
          >
            {trainingOutcome.message}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16202A] hover:bg-[#1E2B38] border border-amber-500/45 text-xs font-bold text-amber-200 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>ร้านค้า</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            ปิด
          </button>
          <button
            type="button"
            onClick={onTrain}
            disabled={player.trainedThisWeek || player.injuryWeeks > 0}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-sm transition-all cursor-pointer whitespace-nowrap"
          >
            {player.injuryWeeks > 0
              ? `พักฟื้นอาการบาดเจ็บ (${player.injuryWeeks} สัปดาห์)`
              : player.trainedThisWeek
              ? 'ฝึกซ้อมสัปดาห์นี้แล้ว'
              : 'เริ่มฝึกซ้อมทันที'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface MatchReportModalProps {
  match: MatchResult;
  eventMeta: Record<MatchEvent['type'], { label: string; toneClass: string }>;
  visibleCount?: number;
  onClose: () => void;
}

export const MatchReportModal: React.FC<MatchReportModalProps> = ({
  match,
  eventMeta,
  visibleCount,
  onClose,
}) => {
  const club = getClubById(match.clubId);
  const opp = getClubById(match.opponentId);
  const highlights = match.events.filter(
    (ev) => ev.isPlayerHighlight || ev.type === 'FULLTIME' || (match.rating === 0 && ev.type === 'KICKOFF')
  );
  const allShownEvents = highlights.length > 0 ? highlights : match.events;
  const shownEvents =
    typeof visibleCount === 'number' ? allShownEvents.slice(0, visibleCount) : allShownEvents;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#111922] border border-slate-700 rounded-2xl max-w-xl w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 space-y-5 my-auto shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs text-slate-400">
              รายงานหลังเกม · ฤดูกาลที่ {match.season} สัปดาห์ที่ {match.week} ({match.isHome ? 'เหย้า' : 'เยือน'})
            </div>
            <div className="flex items-center gap-2.5 flex-wrap text-base sm:text-xl font-bold text-white">
              <ClubBadge club={club} size={28} />
              <span>{club.name}</span>
              <span className="font-mono-num text-emerald-400">
                {match.teamScore} - {match.opponentScore}
              </span>
              <span>{opp.name}</span>
              <ClubBadge club={opp} size={28} />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดรายงาน"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#18222D] hover:bg-[#223040] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {match.spotlightTitle && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
              match.spotlightMetExpectation
                ? 'bg-amber-950/35 border-amber-400/50 text-amber-100'
                : 'bg-[#0E151D] border-slate-700 text-slate-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              {match.spotlightTitle}
            </span>
            <span className="font-mono-num font-semibold">
              {match.spotlightMetExpectation
                ? `ทำได้ตามเป้า (+€${(match.spotlightBonusEarned ?? 0).toLocaleString()})`
                : 'พลาดเป้าหมายเกมใหญ่'}
            </span>
          </div>
        )}

        {match.rating > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0E151D] border border-slate-800 rounded-xl p-3.5">
            <div>
              <div className="text-[11px] text-slate-400">เรตติ้ง</div>
              <div className="font-mono-num text-xl font-black text-amber-400 flex items-center gap-1 mt-0.5">
                {match.rating.toFixed(1)}
                {match.motm && <Award className="w-4 h-4 text-amber-300" />}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">ประตู / แอสซิสต์</div>
              <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                {match.playerGoals}G · {match.playerAssists}A
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">พัฒนาค่าพลัง</div>
              <div className="font-mono-num text-xs font-semibold text-emerald-400 mt-1.5">
                {Object.keys(match.statGrowth).length > 0
                  ? Object.entries(match.statGrowth)
                      .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                      .join(', ')
                  : '-'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">โบนัสแมตช์</div>
              <div className="font-mono-num text-xs font-semibold text-amber-400 mt-1.5">
                {typeof match.bonusEarned === 'number' && match.bonusEarned > 0
                  ? `+€${match.bonusEarned.toLocaleString()}`
                  : '-'}
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-300">ไฮไลต์สำคัญในเกม</div>
          <div className="divide-y divide-slate-800/70 max-h-64 overflow-y-auto pr-1 bg-[#0E151D] border border-slate-800 rounded-xl px-3.5 py-2">
            {shownEvents.map((ev, idx) => {
              const meta = eventMeta[ev.type];
              return (
                <div key={idx} className="flex items-baseline gap-3 py-2.5 text-xs">
                  <span className="font-mono-num font-bold text-slate-400 w-8 shrink-0">
                    {ev.minute}&apos;
                  </span>
                  <span className={`font-semibold w-20 shrink-0 ${meta.toneClass}`}>
                    {meta.label}
                  </span>
                  <span className="text-slate-200 leading-relaxed">{ev.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
        >
          ปิดรายงาน
        </button>
      </div>
    </div>
  );
};
