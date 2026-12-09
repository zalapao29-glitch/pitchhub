import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Crown,
  Dumbbell,
  FastForward,
  Flame,
  Heart,
  HeartHandshake,
  HeartPulse,
  History,
  Lock,
  MessageCircle,
  MessageSquareQuote,
  Mic,
  Repeat2,
  Shield,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  BigMatchPressStyle,
  CareerSave,
  Club,
  FormationType,
  MatchEvent,
  MatchResult,
  MiniObjective,
  PlayerProfile,
  PlayerStats,
  Position,
  PostMatchSocialPost,
  SmartTrainingRecommendation,
  TacticalStyle,
  TrainingFocus,
  TrainingIntensity,
  TrainingOutcome,
} from '../types/game';
import { getClubById } from '../data/worldData';
import {
  AI_TACTICS_DISPLAY_LABELS,
  AiManagerTacticalPlan,
  HALF_TIME_TACTIC_META,
  SQUAD_ROLE_TIERS,
  TACTICS_META,
  getAgeCurveProfile,
  getLongevitySummary,
  getPlayerMaxPlayingAge,
  getSquadRoleProgressionInfo,
  getVeteranComposureProfile,
  resolvePlayerSlotInFormation,
} from '../utils/engine';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';
import { CaptainArmbandBadge, TrainingPitchArt } from './PlayerCard';
import { PreMatchAtmosphereBanner } from './SceneArtBanners';
import { TacticalMiniPitch } from './TacticalMiniPitch';

interface StadiumHeroBackdropProps {
  homeColor: string;
  awayColor: string;
  isSpotlight?: boolean;
  theme?: 'default' | 'derby';
}

export const StadiumHeroBackdrop: React.FC<StadiumHeroBackdropProps> = ({
  homeColor,
  awayColor,
  isSpotlight = false,
  theme = 'default',
}) => {
  const uid = useId().replace(/:/g, '');
  const isDerbyTheme = theme === 'derby';
  const centerGlowColor = isDerbyTheme ? '#F59E0B' : isSpotlight ? '#FBBF24' : '#34D399';

  return (
    <svg
      viewBox="0 0 1440 760"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isDerbyTheme ? '#18050A' : '#050A10'} />
          <stop offset="44%" stopColor={isDerbyTheme ? '#2C0A14' : '#091522'} />
          <stop offset="100%" stopColor={isDerbyTheme ? '#140808' : '#061710'} />
        </linearGradient>
        <radialGradient id={`beam-l-${uid}`} cx="18%" cy="22%" r="54%">
          <stop offset="0%" stopColor={isDerbyTheme ? '#DC2626' : homeColor} stopOpacity={isDerbyTheme ? '0.45' : '0.36'} />
          <stop offset="48%" stopColor={isDerbyTheme ? '#991B1B' : homeColor} stopOpacity="0.14" />
          <stop offset="100%" stopColor={homeColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`beam-r-${uid}`} cx="82%" cy="22%" r="54%">
          <stop offset="0%" stopColor={isDerbyTheme ? '#F59E0B' : awayColor} stopOpacity={isDerbyTheme ? '0.38' : '0.36'} />
          <stop offset="48%" stopColor={isDerbyTheme ? '#B45309' : awayColor} stopOpacity="0.12" />
          <stop offset="100%" stopColor={awayColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`turf-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isDerbyTheme ? '#2E1A14' : '#145637'} stopOpacity="0.88" />
          <stop offset="50%" stopColor={isDerbyTheme ? '#1B0D0F' : '#0C3522'} stopOpacity="0.95" />
          <stop offset="100%" stopColor={isDerbyTheme ? '#0D0608' : '#06150E'} stopOpacity="1" />
        </linearGradient>
        <linearGradient id={`flood-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isDerbyTheme ? '#FDE68A' : '#F8FAFC'} stopOpacity={isSpotlight || isDerbyTheme ? '0.44' : '0.34'} />
          <stop offset="55%" stopColor={centerGlowColor} stopOpacity="0.14" />
          <stop offset="100%" stopColor={centerGlowColor} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`center-spot-${uid}`} cx="50%" cy="62%" r="46%">
          <stop offset="0%" stopColor={centerGlowColor} stopOpacity={isSpotlight || isDerbyTheme ? '0.28' : '0.20'} />
          <stop offset="60%" stopColor={isDerbyTheme ? '#DC2626' : '#10B981'} stopOpacity="0.08" />
          <stop offset="100%" stopColor={isDerbyTheme ? '#DC2626' : '#10B981'} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Deep Night Stadium Sky & Dual Club Spotlight Wash */}
      <rect width="1440" height="760" fill={`url(#sky-${uid})`} />
      <rect width="1440" height="760" fill={`url(#beam-l-${uid})`} />
      <rect width="1440" height="760" fill={`url(#beam-r-${uid})`} />

      {/* Distant Stadium Roof Truss & Bowl Seating Silhouette */}
      <path
        d="M-40,340 Q720,170 1480,340 L1480,445 L-40,445 Z"
        fill={isDerbyTheme ? '#16070B' : '#0B131E'}
        stroke={isDerbyTheme ? 'rgba(251,191,36,0.28)' : 'rgba(148,163,184,0.18)'}
        strokeWidth="2"
      />
      <path
        d="M-40,268 Q720,108 1480,268"
        fill="none"
        stroke="rgba(226,232,240,0.16)"
        strokeWidth="4"
      />
      <path
        d="M-40,310 Q720,148 1480,310"
        fill="none"
        stroke="rgba(148,163,184,0.10)"
        strokeWidth="1.5"
      />
      <path
        d="M-40,378 Q720,248 1480,378"
        fill="none"
        stroke={centerGlowColor}
        strokeOpacity="0.18"
        strokeWidth="1.6"
      />

      {/* Stadium Crowd Tier Ambient Lights */}
      <g fill="#F1F5F9" opacity="0.26">
        <circle cx="120" cy="312" r="2.0" />
        <circle cx="215" cy="288" r="1.6" />
        <circle cx="315" cy="268" r="2.1" />
        <circle cx="425" cy="250" r="1.7" />
        <circle cx="540" cy="238" r="2.0" />
        <circle cx="655" cy="232" r="2.2" />
        <circle cx="785" cy="232" r="2.2" />
        <circle cx="900" cy="238" r="2.0" />
        <circle cx="1015" cy="250" r="1.7" />
        <circle cx="1125" cy="268" r="2.1" />
        <circle cx="1225" cy="288" r="1.6" />
        <circle cx="1320" cy="312" r="2.0" />
      </g>

      {/* Four Stadium Floodlight Towers + Intersecting Volumetric Light Cones */}
      <g>
        {/* Far Left Tower */}
        <rect x="132" y="34" width="66" height="18" rx="3" fill="#F8FAFC" fillOpacity="0.9" />
        <polygon points="136,52 194,52 560,540 -30,540" fill={`url(#flood-${uid})`} opacity="0.52" />

        {/* Inner Left Truss Spotlight */}
        <rect x="430" y="62" width="44" height="12" rx="2" fill="#E2E8F0" fillOpacity="0.72" />
        <polygon points="434,74 470,74 820,560 220,560" fill={`url(#flood-${uid})`} opacity="0.34" />

        {/* Inner Right Truss Spotlight */}
        <rect x="966" y="62" width="44" height="12" rx="2" fill="#E2E8F0" fillOpacity="0.72" />
        <polygon points="970,74 1006,74 1220,560 620,560" fill={`url(#flood-${uid})`} opacity="0.34" />

        {/* Far Right Tower */}
        <rect x="1242" y="34" width="66" height="18" rx="3" fill="#F8FAFC" fillOpacity="0.9" />
        <polygon points="1246,52 1304,52 1470,540 880,540" fill={`url(#flood-${uid})`} opacity="0.52" />
      </g>

      {/* Illuminated Pitch Turf Perspective Floor */}
      <polygon points="0,420 1440,420 1440,760 0,760" fill={`url(#turf-${uid})`} />
      <rect width="1440" height="760" fill={`url(#center-spot-${uid})`} />

      {/* Mowed Turf Alternating Perspective Stripes */}
      <polygon points="120,420 270,420 140,760 -40,760" fill="rgba(255,255,255,0.036)" />
      <polygon points="430,420 580,420 520,760 330,760" fill="rgba(255,255,255,0.036)" />
      <polygon points="860,420 1010,420 1110,760 920,760" fill="rgba(255,255,255,0.036)" />
      <polygon points="1170,420 1320,420 1480,760 1300,760" fill="rgba(255,255,255,0.036)" />

      {/* Perspective Pitch Markings & Center Circle */}
      <g stroke="rgba(255,255,255,0.24)" strokeWidth="2" fill="none">
        <line x1="0" y1="420" x2="1440" y2="420" />
        <line x1="720" y1="420" x2="720" y2="760" />
        <ellipse cx="720" cy="562" rx="210" ry="64" />
        <ellipse cx="720" cy="562" rx="204" ry="61" stroke={centerGlowColor} strokeOpacity="0.16" />
        <circle cx="720" cy="562" r="4.5" fill="rgba(255,255,255,0.5)" />
        {/* Penalty Boxes Left & Right */}
        <path d="M125,420 L36,568 L0,568" opacity="0.65" />
        <path d="M1315,420 L1404,568 L1440,568" opacity="0.65" />
      </g>

      {/* Distant Stadium LED Perimeter Glow */}
      <line x1="0" y1="418" x2="1440" y2="418" stroke={centerGlowColor} strokeOpacity="0.42" strokeWidth="2.4" />
      <line x1="0" y1="422" x2="720" y2="422" stroke={homeColor} strokeOpacity="0.32" strokeWidth="1.6" />
      <line x1="720" y1="422" x2="1440" y2="422" stroke={awayColor} strokeOpacity="0.32" strokeWidth="1.6" />

      {/* Soft Stadium Broadcast Vignette */}
      <rect width="1440" height="760" fill={`url(#sky-${uid})`} opacity="0.28" />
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
            <div className="flex items-baseline gap-2">
              {player.isClubCaptain && <CaptainArmbandBadge size={18} className="self-center" />}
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
    const isFreeAgent = currentClub.id === 'free_agent';
    return (
      <section className="rounded-xl border border-slate-700/60 bg-[#0A131D]/78 backdrop-blur-md px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <ClubBadge club={currentClub} size={22} showCode={false} />
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide">
              {isFreeAgent ? 'ปรีซีซั่นนักเตะไร้สังกัด' : 'นัดเปิดสนาม'}
            </div>
            <div className="text-[11px] text-slate-200 truncate">
              {isFreeAgent
                ? 'ลงซ้อมเรียกความฟิต & แมตช์คัดตัวเพื่อล่าสัญญาฉบับแรก'
                : 'พร้อมประเดิมเกมแรกของฤดูกาล'}
            </div>
          </div>
        </div>
        {hasPendingInjury && onOpenInjury ? (
          <button
            type="button"
            onClick={onOpenInjury}
            className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-[11px] font-bold text-rose-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <HeartPulse className="w-3.5 h-3.5 text-rose-300 shrink-0" />
            <span>รักษาบาดเจ็บ</span>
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
    <section className="rounded-xl border border-slate-700/65 bg-[#0A131D]/80 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3.5 py-2.5 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span
          className={`font-extrabold tracking-wide shrink-0 truncate ${
            won ? 'text-emerald-400' : draw ? 'text-amber-300' : 'text-rose-400'
          }`}
        >
          {lastMatch.isPreSeasonTrial
            ? `คัดตัวปรีซีซั่น · ${won ? 'ชนะ' : draw ? 'เสมอ' : 'แพ้'}`
            : `ผลนัดล่าสุด · ${won ? 'ชนะ' : draw ? 'เสมอ' : 'แพ้'} W${lastMatch.week}`}
          {lastMatch.startsOnBench && lastMatch.subOnMinute && (
            <span className="ml-1.5 text-[10px] text-amber-300 font-bold">
              (สำรอง น.{lastMatch.subOnMinute}&apos;)
            </span>
          )}
        </span>
        {lastMatch.rating > 0 && (
          <span className="font-mono-num text-slate-300 truncate shrink-0">
            {lastMatch.playerGoals}G {lastMatch.playerAssists}A ·{' '}
            <strong className="text-amber-300">
              {lastMatch.rating.toFixed(1)}
              {lastMatch.motm ? ' MOTM' : ''}
            </strong>
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white min-w-0">
          <ClubBadge club={homeClub} size={20} showCode={false} />
          <span className="truncate max-w-[68px]">{homeClub.shortCode}</span>
          <span className="font-mono-num text-emerald-400 px-1 shrink-0">
            {lastMatch.teamScore}-{lastMatch.opponentScore}
          </span>
          <span className="truncate max-w-[68px]">{oppClub.shortCode}</span>
          <ClubBadge club={oppClub} size={20} showCode={false} />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isSimulating && (
            <button
              type="button"
              onClick={onSkipPlayback}
              className="min-h-[32px] inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1A2634] border border-slate-600 text-[11px] text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <FastForward className="w-3 h-3" />
              ข้าม
            </button>
          )}

          {hasPendingInjury && onOpenInjury && !isSimulating && (
            <button
              type="button"
              onClick={onOpenInjury}
              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-[11px] font-bold text-rose-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <HeartPulse className="w-3 h-3 text-rose-300 shrink-0" />
              <span>บาดเจ็บ</span>
            </button>
          )}

          {hasPendingInterview && onOpenInterview && !isSimulating && (
            <button
              type="button"
              onClick={onOpenInterview}
              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-[11px] font-bold text-sky-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquareQuote className="w-3 h-3 text-sky-300 shrink-0" />
              <span>ตอบสื่อ</span>
            </button>
          )}

          {lastMatch.pressQuestion && !lastMatch.pressQuestion.answeredOptionId && !isSimulating && (
            <button
              type="button"
              onClick={onOpenReport}
              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-[11px] font-bold text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mic className="w-3 h-3 text-amber-300 shrink-0" />
              <span>สัมภาษณ์</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenReport}
            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#152331]/90 hover:bg-[#1E3144] border border-slate-500/70 text-[11px] font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>รายงาน</span>
            <ChevronRight className="w-3 h-3 text-emerald-400" />
          </button>
        </div>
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
    ? `${currentAvg}/${targetAvg} (${objective.matchesElapsed}/${objective.matchesWindow})`
    : objective.type === 'TRAIN_CONSISTENT'
    ? `${objective.progress}/${objective.target} สัปดาห์`
    : `${objective.progress}/${objective.target} · เหลือ ${remainingMatches} นัด`;

  return (
    <section className="rounded-xl border border-amber-400/35 bg-[#0F1722]/80 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3.5 py-2.5 flex flex-col justify-between gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Target className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-[11px] font-bold text-amber-300 shrink-0">ภารกิจ</span>
          <span className="text-slate-500 text-[11px]" aria-hidden="true">·</span>
          <span className="text-xs font-extrabold text-white truncate">{objective.title}</span>
        </div>
        <span className="font-mono-num text-[10px] font-bold text-emerald-300 whitespace-nowrap shrink-0">
          {objective.rewardLabel}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="truncate text-slate-400">{objective.description}</span>
        <span className="font-mono-num font-bold text-amber-300 shrink-0">{progressText}</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-[#070C12] border border-slate-700/80 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${Math.max(4, ratio)}%` }}
          />
        </div>
        {completedCount > 0 && (
          <span className="font-mono-num text-[10px] font-bold text-emerald-300 shrink-0">
            สำเร็จ {completedCount}
          </span>
        )}
      </div>
    </section>
  );
};

interface TacticsModalProps {
  formation: FormationType;
  tactic: TacticalStyle;
  aiPlan?: AiManagerTacticalPlan;
  playerSlotIndex: number;
  playerRoleTitleTh: string;
  squadNumber: number;
  isExactFit: boolean;
  primaryColor: string;
  oppFormation: FormationType;
  oppTactic: TacticalStyle;
  tacticsMeta: typeof TACTICS_META;
  managerTrust?: number;
  tacticalFreedomUnlocked?: boolean;
  preferredProposedPos?: Position | null;
  playerPrimaryPos?: Position;
  onClose: () => void;
}

export const TacticsModal: React.FC<TacticsModalProps> = ({
  formation,
  tactic,
  aiPlan,
  playerSlotIndex,
  playerRoleTitleTh,
  squadNumber,
  isExactFit,
  primaryColor,
  oppFormation,
  oppTactic,
  tacticsMeta,
  managerTrust = 75,
  tacticalFreedomUnlocked = false,
  onClose,
}) => {
  const trustUnlocked = Boolean(tacticalFreedomUnlocked) || managerTrust >= 100;
  const liveTac = aiPlan?.liveTactics;
  const mentalityMeta =
    AI_TACTICS_DISPLAY_LABELS.mentality[
      liveTac?.mentality ??
        (tactic === 'high_press' ? 'attacking' : tactic === 'counter' ? 'defensive' : 'balanced')
    ];
  const passingMeta =
    AI_TACTICS_DISPLAY_LABELS.passing[
      liveTac?.passing ??
        (tactic === 'possession' ? 'short' : tactic === 'counter' ? 'long_counter' : 'balanced')
    ];
  const pressingMeta =
    AI_TACTICS_DISPLAY_LABELS.pressing[
      liveTac?.pressing ??
        (tactic === 'high_press' ? 'high_press' : tactic === 'counter' ? 'low_block' : 'mid_block')
    ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#101822] border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-5 my-auto shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs text-sky-400 font-semibold">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              แท็กติกปัจจุบันของโค้ช (Current Manager Tactics · AI อัตโนมัติ)
            </div>
            <h3 className="text-lg font-extrabold text-white">
              บทบาทในแผนโค้ช: #{squadNumber} {playerRoleTitleTh}
            </h3>
            <p className="text-xs text-slate-400">
              คู่แข่งนัดถัดไป: <strong className="font-mono-num text-slate-200">{oppFormation}</strong> ·{' '}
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
          <div className="space-y-3.5">
            {/* Read-Only Formation & Plan Headline */}
            <div className="rounded-xl bg-[#0B1117] border border-slate-800 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    ระบบ &amp; แนวทางเกมวันนี้
                  </div>
                  <div className="text-sm font-extrabold text-white mt-0.5">
                    <span className="font-mono-num text-emerald-400 mr-1.5">{formation}</span>
                    {aiPlan?.headlineTh ?? tacticsMeta[tactic].label}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 bg-sky-500/15 border border-sky-400/40 text-[10px] font-bold text-sky-300">
                  <Lock className="w-3 h-3" />
                  AI โค้ชกำหนดแผนอัตโนมัติ
                </span>
              </div>

              {/* 3 Read-Only Tactical Status Pillars */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="rounded-lg bg-[#121C27] border border-slate-800 px-2.5 py-2">
                  <div className="text-[10px] text-slate-400">Mentality</div>
                  <div
                    className={`text-xs font-extrabold mt-0.5 ${
                      mentalityMeta.tone === 'rose'
                        ? 'text-rose-300'
                        : mentalityMeta.tone === 'sky'
                        ? 'text-sky-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {mentalityMeta.labelTh}
                  </div>
                </div>
                <div className="rounded-lg bg-[#121C27] border border-slate-800 px-2.5 py-2">
                  <div className="text-[10px] text-slate-400">Style</div>
                  <div className="text-xs font-extrabold text-amber-300 mt-0.5">
                    {passingMeta.labelTh}
                  </div>
                </div>
                <div className="rounded-lg bg-[#121C27] border border-slate-800 px-2.5 py-2">
                  <div className="text-[10px] text-slate-400">Pressing</div>
                  <div className="text-xs font-extrabold text-sky-200 mt-0.5">
                    {pressingMeta.labelTh}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#0B1117] border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
              <div className="text-[11px] font-bold text-emerald-300">
                การวิเคราะห์ของ AI ผู้จัดการทีม
              </div>
              <div className="text-slate-200 leading-relaxed">
                {aiPlan?.reasonTh ?? tacticsMeta[tactic].summary}
              </div>
              <div className="text-[11px] text-slate-400 pt-1">
                ระหว่างแข่งขัน AI โค้ชจะแก้เกมอัตโนมัติตามสกอร์ เวลา ความฟิตทีม และใบแดง พร้อมสั่งภารกิจข้างสนามให้คุณปฏิบัติตามแบบเรียลไทม์
              </div>
              {!isExactFit && (
                <div className="text-amber-400 font-medium pt-0.5">
                  หมายเหตุ: โค้ชจัดให้คุณยืนตำแหน่งนี้ตามความเหมาะสมของระบบทีม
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

        {/* Read-Only Coach Trust & Squad Status Strip */}
        <div
          className={`rounded-xl border p-3.5 space-y-2.5 ${
            trustUnlocked
              ? 'bg-emerald-950/25 border-emerald-500/45'
              : 'bg-[#0B1117] border-slate-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-white">
              {trustUnlocked ? (
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              ความเชื่อมั่นจากผู้จัดการทีม (Coach Trust)
            </span>
            <span className="font-mono-num font-bold text-emerald-400">
              {managerTrust}/100
            </span>
          </div>

          <div className="h-1.5 bg-[#131C24] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                trustUnlocked ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, managerTrust))}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed">
            {trustUnlocked
              ? 'คุณได้รับความไว้วางใจสูงสุดจากผู้จัดการทีม (100/100) — เป็นแกนหลักที่โค้ชวางแผนหมุนเวียนแท็กติกรอบตัวคุณเสมอ'
              : 'ปฏิบัติตามคำสั่งแท็กติกและภารกิจข้างสนามจากโค้ชระหว่างเกมให้สำเร็จ เพื่อเพิ่มโอกาสลงตัวจริงและบทบาทสำคัญในแผนของทีม'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
        >
          รับทราบแผนการเล่นของโค้ช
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
  onOpenLongevityShop?: () => void;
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
  onOpenLongevityShop,
  onTrain,
  onClose,
}) => {
  const activeOption = trainingOptions.find((o) => o.id === trainingFocus);
  const ageCurve = getAgeCurveProfile(player.age);
  const longevitySummary = getLongevitySummary(player);
  const composureProfile = getVeteranComposureProfile(player);
  const maxPlayingAge = getPlayerMaxPlayingAge(player);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#101822] border border-emerald-500/35 rounded-2xl max-w-lg w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-4 my-auto shadow-2xl">
        <div className="relative rounded-xl overflow-hidden border border-emerald-500/25">
          <TrainingPitchArt className="h-20 rounded-none border-0" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101822]/90 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px]">
            <span className="font-bold text-emerald-300 tracking-wide uppercase">
              Training Ground · Pitch 01
            </span>
            <span className="font-mono-num text-slate-300">
              {player.trainedThisWeek ? 'COMPLETED' : 'READY'}
            </span>
          </div>
        </div>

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
            <p className="text-[11px] text-amber-300/90">
              อายุ {player.age} ปี ({ageCurve.titleTh}) · {ageCurve.subtitleTh}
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
                    <span className="font-mono-num text-sm font-bold text-emerald-400 shrink-0 inline-flex items-baseline gap-1">
                      <span>{player.stats[opt.id as keyof PlayerStats]}</span>
                      {(player.statExp?.[opt.id as keyof PlayerStats] ?? 0) > 0 && (
                        <span className="text-[10px] font-medium text-sky-300/90">
                          ({player.statExp?.[opt.id as keyof PlayerStats]}%)
                        </span>
                      )}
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

        {/* Sports Science & Bio-Hacking Strip */}
        <div className="rounded-xl bg-[#0B141D] border border-cyan-500/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="space-y-0.5 min-w-0">
            <div className="font-bold text-cyan-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>เวชศาสตร์การกีฬา &amp; ยืดอายุค้าแข้ง</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="font-mono-num text-slate-300">เพดาน {maxPlayingAge} ปี</span>
            </div>
            <div className="text-[11px] text-slate-300">
              ความนิ่ง/ประสบการณ์{' '}
              <strong className="font-mono-num text-emerald-300">
                {composureProfile.composureScore}
              </strong>{' '}
              <span className="text-slate-500" aria-hidden="true">·</span>{' '}
              {longevitySummary.activePrograms.length > 0
                ? `ใช้งาน ${longevitySummary.activePrograms.length} โปรแกรม (กันเจ็บเรื้อรัง -${longevitySummary.chronicInjuryReductionPct}%)`
                : player.age >= 28
                ? 'ปลดล็อกราคาโปรวัย 28+ แล้ว (Cryo / Physio / DNA Lab)'
                : 'ปลดล็อกราคาปกติเมื่ออายุ 28+ หรือซื้อ Early Access'}
            </div>
          </div>
          {(onOpenLongevityShop || onOpenShop) && (
            <button
              type="button"
              onClick={onOpenLongevityShop ?? onOpenShop}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-[11px] font-bold text-cyan-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              เปิดโปรแกรม Bio-Hacking
            </button>
          )}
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
  matchHistory?: MatchResult[];
  eventMeta: Record<MatchEvent['type'], { label: string; toneClass: string }>;
  visibleCount?: number;
  playerName?: string;
  onAnswerPressQuestion?: (optionId: BigMatchPressStyle) => void;
  onClose: () => void;
}

function getMatchRecordKey(m: MatchResult): string {
  if (m.matchId) return m.matchId;
  return `s${m.season}_w${m.week}_${m.clubId}_${m.opponentId}_${m.competitionLabel ?? ''}`;
}

function resolveTimelineEventLabel(
  ev: MatchEvent,
  eventMeta: Record<MatchEvent['type'], { label: string; toneClass: string }>
): { label: string; toneClass: string } {
  if (ev.eventKind === 'red_card' || ev.cardType === 'red') {
    return { label: 'ใบแดง', toneClass: 'text-rose-400 font-bold' };
  }
  if (ev.eventKind === 'yellow_card' || ev.cardType === 'yellow') {
    return { label: 'ใบเหลือง', toneClass: 'text-amber-400' };
  }
  if (ev.eventKind === 'substitution' || ev.type === 'SUB') {
    return { label: 'เปลี่ยนตัว', toneClass: 'text-sky-300' };
  }
  if (ev.eventKind === 'goal') {
    return {
      label: 'ประตู',
      toneClass: ev.teamSide === 'opp' ? 'text-rose-400 font-semibold' : 'text-emerald-400 font-semibold',
    };
  }
  if (ev.eventKind === 'foul') {
    return { label: 'ฟาวล์', toneClass: 'text-amber-300' };
  }
  if (ev.eventKind === 'offside') {
    return { label: 'ล้ำหน้า', toneClass: 'text-slate-400' };
  }
  if (ev.eventKind === 'halftime') {
    return { label: 'พักครึ่ง', toneClass: 'text-slate-400' };
  }
  if (ev.eventKind === 'stoppage') {
    return { label: 'ทดเวลา', toneClass: 'text-emerald-300' };
  }
  if (ev.eventKind === 'coach_note') {
    return { label: 'แท็กติกโค้ช', toneClass: 'text-sky-300' };
  }
  return eventMeta[ev.type];
}

const PRESS_STYLE_ICON: Record<BigMatchPressStyle, React.ReactNode> = {
  humble: <HeartHandshake className="w-4 h-4 text-emerald-400 shrink-0" />,
  confident: <Flame className="w-4 h-4 text-amber-400 shrink-0" />,
  professional: <Briefcase className="w-4 h-4 text-sky-400 shrink-0" />,
};

const ROLE_BADGE_STYLE: Record<PostMatchSocialPost['roleBadge'], string> = {
  'สื่อกีฬา': 'text-sky-300',
  'สื่อต่างประเทศ': 'text-cyan-300',
  'สถิติ & แท็กติก': 'text-indigo-300',
  'กูรูฟุตบอล': 'text-violet-300',
  'แฟนคลับทีมชาติ': 'text-amber-300',
  'แฟนบอลท้องถิ่นยุโรป': 'text-teal-300',
  'สายมีม/กองเชียร์': 'text-emerald-300',
  'แฟนบอลคู่แข่ง': 'text-rose-300',
  'แฟนบอล': 'text-slate-300',
};

const SENTIMENT_CARD_STYLE: Record<
  PostMatchSocialPost['sentiment'],
  { borderClass: string; avatarBg: string; tagText: string; tagColor: string }
> = {
  hype: {
    borderClass: 'border-amber-400/45 bg-amber-950/15',
    avatarBg: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    tagText: 'กระแสติดทีมชาติ',
    tagColor: 'text-amber-300',
  },
  praise: {
    borderClass: 'border-emerald-500/35 bg-[#0D1620]',
    avatarBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    tagText: 'เสียงชื่นชม',
    tagColor: 'text-emerald-400',
  },
  neutral: {
    borderClass: 'border-slate-700/80 bg-[#0D1620]',
    avatarBg: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    tagText: 'มุมมองแฟนบอล',
    tagColor: 'text-sky-300',
  },
  critical: {
    borderClass: 'border-rose-500/40 bg-rose-950/15',
    avatarBg: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
    tagText: 'เสียงวิจารณ์',
    tagColor: 'text-rose-400',
  },
};

export const MatchReportModal: React.FC<MatchReportModalProps> = ({
  match,
  matchHistory,
  eventMeta,
  visibleCount,
  playerName,
  onAnswerPressQuestion,
  onClose,
}) => {
  const latestKey = getMatchRecordKey(match);
  const historyList = useMemo(() => {
    const raw = matchHistory && matchHistory.length > 0 ? matchHistory : [match];
    const seen = new Set<string>([latestKey]);
    const list: MatchResult[] = [match];
    for (const item of raw) {
      const key = getMatchRecordKey(item);
      if (!seen.has(key)) {
        seen.add(key);
        list.push(item);
      }
    }
    return list;
  }, [latestKey, match, matchHistory]);

  const [selectedMatchKey, setSelectedMatchKey] = useState<string>(latestKey);
  const [timelineMode, setTimelineMode] = useState<'all' | 'highlights'>('all');

  useEffect(() => {
    setSelectedMatchKey(latestKey);
  }, [latestKey]);

  const activeMatch =
    historyList.find((m) => getMatchRecordKey(m) === selectedMatchKey) ?? match;
  const isViewingLatest = getMatchRecordKey(activeMatch) === latestKey;

  const club = getClubById(activeMatch.clubId);
  const opp = getClubById(activeMatch.opponentId);
  const sortedEvents = useMemo(
    () => [...(activeMatch.events ?? [])].sort((a, b) => a.minute - b.minute),
    [activeMatch.events]
  );
  const highlights = useMemo(
    () =>
      sortedEvents.filter(
        (ev) =>
          ev.isPlayerHighlight ||
          ev.eventKind === 'red_card' ||
          ev.cardType === 'red' ||
          ev.eventKind === 'goal' ||
          ev.type === 'GOAL' ||
          ev.type === 'FULLTIME' ||
          (activeMatch.rating === 0 && ev.type === 'KICKOFF')
      ),
    [activeMatch.rating, sortedEvents]
  );
  const isAnimatedPlayback = typeof visibleCount === 'number' && isViewingLatest;
  const effectiveTimelineEvents =
    isAnimatedPlayback || timelineMode === 'highlights'
      ? highlights.length > 0
        ? highlights
        : sortedEvents
      : sortedEvents;
  const shownEvents = isAnimatedPlayback
    ? effectiveTimelineEvents.slice(0, visibleCount)
    : effectiveTimelineEvents;

  const press = activeMatch.pressQuestion;
  const chosenPressOption = press?.answeredOptionId
    ? press.options.find((o) => o.id === press.answeredOptionId)
    : undefined;
  const socialFeed = activeMatch.socialFeed ?? [];
  const isSpecialTheme = Boolean(
    activeMatch.spotlightTitle ||
      activeMatch.isDerby ||
      activeMatch.isEuropeanCup ||
      activeMatch.isInternational
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#111922] border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-5 my-auto shadow-2xl">
        <div className="relative rounded-xl overflow-hidden border border-slate-700/80">
          <PreMatchAtmosphereBanner
            homeColor={club.primaryColor}
            awayColor={opp.primaryColor}
            isSpotlight={isSpecialTheme}
            theme={activeMatch.isDerby || activeMatch.spotlightTitle ? 'derby' : 'default'}
            className="h-20"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111922]/90 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] gap-2">
            <span className="font-bold text-emerald-300 tracking-wide uppercase truncate">
              {activeMatch.competitionLabel ? `Full-Time · ${activeMatch.competitionLabel}` : 'Full-Time Match Report'}
            </span>
            <span className="font-mono-num text-slate-200 font-bold shrink-0">
              {club.shortCode} {activeMatch.teamScore} - {activeMatch.opponentScore} {opp.shortCode}
            </span>
          </div>
        </div>

        {historyList.length > 1 && !isAnimatedPlayback && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0D151E] border border-slate-800 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300 shrink-0">
              <History className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ประวัติแมตช์ที่บันทึกไว้ ({historyList.length})
            </span>
            <select
              aria-label="เลือกดูประวัติแมตช์ย้อนหลัง"
              value={getMatchRecordKey(activeMatch)}
              onChange={(e) => setSelectedMatchKey(e.target.value)}
              className="bg-[#131E2A] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-medium max-w-full sm:max-w-[330px] cursor-pointer focus:outline-none focus:border-emerald-500"
            >
              {historyList.map((item, idx) => {
                const c = getClubById(item.clubId);
                const o = getClubById(item.opponentId);
                const key = getMatchRecordKey(item);
                const tag = idx === 0 && key === latestKey ? ' [ล่าสุด]' : '';
                const ratingStr = item.rating > 0 ? ` · เรต ${item.rating.toFixed(1)}` : '';
                return (
                  <option key={key} value={key}>
                    {`S${item.season} W${item.week} · ${c.shortCode} ${item.teamScore}-${item.opponentScore} ${o.shortCode}${ratingStr}${tag}`}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>
                สรุปหลังเกม · ฤดูกาลที่ {activeMatch.season} สัปดาห์ที่ {activeMatch.week} ({activeMatch.isHome ? 'เหย้า' : 'เยือน'})
              </span>
              {activeMatch.hadNextMatchPressure && (
                <span className="font-semibold text-amber-300">· เกมกดดันสื่อ</span>
              )}
              {activeMatch.hasRedCard && (
                <span className="font-bold text-rose-400">· คุณโดนใบแดง</span>
              )}
            </div>
            <div className="flex items-center gap-2.5 flex-wrap text-base sm:text-xl font-bold text-white">
              <ClubBadge club={club} size={32} />
              <span>{club.name}</span>
              <span className="font-mono-num text-emerald-400">
                {activeMatch.teamScore} - {activeMatch.opponentScore}
              </span>
              <span>{opp.name}</span>
              <ClubBadge club={opp} size={32} />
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

        {activeMatch.spotlightTitle && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
              activeMatch.spotlightDoubleBonus
                ? 'bg-gradient-to-r from-red-950/75 via-rose-950/65 to-amber-950/55 border-amber-400/75 text-amber-100'
                : activeMatch.spotlightMetExpectation
                ? 'bg-amber-950/35 border-amber-400/50 text-amber-100'
                : 'bg-[#0E151D] border-slate-700 text-slate-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              {activeMatch.spotlightTitle}
            </span>
            <span className="font-mono-num font-semibold">
              {activeMatch.spotlightDoubleBonus
                ? `โบนัสชื่อเสียง & ขวัญ x2 (8.0+) · +€${(activeMatch.spotlightBonusEarned ?? 0).toLocaleString()}`
                : activeMatch.spotlightMetExpectation
                ? `ทำได้ตามเป้า${
                    activeMatch.spotlightBonusEarned
                      ? ` (+€${activeMatch.spotlightBonusEarned.toLocaleString()})`
                      : ''
                  }`
                : 'พลาดเป้าหมายเกมใหญ่'}
            </span>
          </div>
        )}

        {activeMatch.rating > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0E151D] border border-slate-800 rounded-xl p-3.5">
            <div>
              <div className="text-[11px] text-slate-400">เรตติ้ง</div>
              <div className="font-mono-num text-xl font-black text-amber-400 flex items-center gap-1 mt-0.5">
                {activeMatch.rating.toFixed(1)}
                {activeMatch.motm && <Award className="w-4 h-4 text-amber-300" />}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">ประตู / แอสซิสต์</div>
              <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                {activeMatch.playerGoals}G · {activeMatch.playerAssists}A
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">พัฒนาค่าพลัง</div>
              <div className="font-mono-num text-xs font-semibold text-emerald-400 mt-1.5">
                {Object.keys(activeMatch.statGrowth).length > 0
                  ? Object.entries(activeMatch.statGrowth)
                      .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                      .join(', ')
                  : '-'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">โบนัสแมตช์</div>
              <div className="font-mono-num text-xs font-semibold text-amber-400 mt-1.5">
                {typeof activeMatch.bonusEarned === 'number' && activeMatch.bonusEarned > 0
                  ? `+€${activeMatch.bonusEarned.toLocaleString()}`
                  : '-'}
              </div>
            </div>
          </div>
        )}

        {activeMatch.sponsorReport &&
          (activeMatch.sponsorReport.totalCashEarned > 0 ||
            activeMatch.sponsorReport.weeklyRepGain > 0 ||
            activeMatch.sponsorReport.warningsIssued.length > 0 ||
            activeMatch.sponsorReport.terminatedBrands.length > 0) && (
            <div className="rounded-xl border border-amber-400/35 bg-[#121820] p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                  <Crown className="w-4 h-4 shrink-0" />
                  ผลตอบแทน &amp; วินัยสปอนเซอร์ส่วนตัว
                </span>
                <span className="font-mono-num font-bold text-emerald-400">
                  {activeMatch.sponsorReport.totalCashEarned > 0
                    ? `+€${activeMatch.sponsorReport.totalCashEarned.toLocaleString()}`
                    : ''}
                  {activeMatch.sponsorReport.weeklyRepGain > 0
                    ? `${activeMatch.sponsorReport.totalCashEarned > 0 ? ' · ' : ''}+${activeMatch.sponsorReport.weeklyRepGain} Rep`
                    : ''}
                </span>
              </div>

              {(activeMatch.sponsorReport.goalBonusPaid > 0 ||
                (activeMatch.sponsorReport.assistBonusPaid ?? 0) > 0 ||
                (activeMatch.sponsorReport.cleanSheetBonusPaid ?? 0) > 0 ||
                activeMatch.sponsorReport.motmBonusPaid > 0 ||
                activeMatch.sponsorReport.titleBonusPaid > 0 ||
                activeMatch.sponsorReport.weeklyRetainerPaid > 0) && (
                <div className="text-[11px] text-slate-300 font-mono-num flex flex-wrap gap-x-3 gap-y-1">
                  {activeMatch.sponsorReport.weeklyRetainerPaid > 0 && (
                    <span>รายสัปดาห์ +€{activeMatch.sponsorReport.weeklyRetainerPaid.toLocaleString()}</span>
                  )}
                  {activeMatch.sponsorReport.goalBonusPaid > 0 && (
                    <span>โบนัสยิงประตู +€{activeMatch.sponsorReport.goalBonusPaid.toLocaleString()}</span>
                  )}
                  {(activeMatch.sponsorReport.assistBonusPaid ?? 0) > 0 && (
                    <span>โบนัสแอสซิสต์ +€{(activeMatch.sponsorReport.assistBonusPaid ?? 0).toLocaleString()}</span>
                  )}
                  {(activeMatch.sponsorReport.cleanSheetBonusPaid ?? 0) > 0 && (
                    <span>โบนัสคลีนชีต +€{(activeMatch.sponsorReport.cleanSheetBonusPaid ?? 0).toLocaleString()}</span>
                  )}
                  {activeMatch.sponsorReport.motmBonusPaid > 0 && (
                    <span>โบนัส MOTM +€{activeMatch.sponsorReport.motmBonusPaid.toLocaleString()}</span>
                  )}
                  {activeMatch.sponsorReport.titleBonusPaid > 0 && (
                    <span className="text-amber-300 font-bold">
                      โบนัสแชมป์ +€{activeMatch.sponsorReport.titleBonusPaid.toLocaleString()}
                    </span>
                  )}
                </div>
              )}

              {activeMatch.sponsorReport.warningsIssued.map((w) => (
                <div
                  key={`sw_${w.brandId}`}
                  className="rounded-lg bg-amber-950/35 border border-amber-500/40 px-3 py-2 text-[11px] text-amber-200 flex items-start gap-2"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{w.brandName}</strong> ออกคำเตือน ({w.warningsCount}/{w.maxWarnings}): {w.reason}
                  </span>
                </div>
              ))}

              {activeMatch.sponsorReport.terminatedBrands.map((t) => (
                <div
                  key={`st_${t.brandId}`}
                  className="rounded-lg bg-rose-950/45 border border-rose-600/55 px-3 py-2 text-[11px] text-rose-200 flex items-start gap-2"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{t.brandName}</strong> ยกเลิกสัญญา: {t.reason}
                  </span>
                </div>
              ))}
            </div>
          )}

        {activeMatch.managerInstructionResult && (() => {
          const mir = activeMatch.managerInstructionResult;
          const isViolated = Boolean(mir.violated);
          return (
            <div
              className={`rounded-xl border p-3.5 space-y-2 text-xs ${
                mir.completed
                  ? 'bg-emerald-950/30 border-emerald-500/45 text-emerald-100'
                  : isViolated
                  ? 'bg-rose-950/30 border-rose-500/50 text-rose-100'
                  : 'bg-[#0E151D] border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 font-bold ${
                    mir.completed
                      ? 'text-emerald-300'
                      : isViolated
                      ? 'text-rose-300'
                      : 'text-slate-200'
                  }`}
                >
                  <Target className="w-4 h-4 shrink-0" />
                  คำสั่งแท็กติกจากโค้ช: {mir.instruction.titleTh}
                </span>
                <span
                  className={`font-mono-num font-bold ${
                    mir.completed
                      ? 'text-emerald-300'
                      : isViolated
                      ? 'text-rose-300'
                      : 'text-slate-400'
                  }`}
                >
                  {mir.completed
                    ? `สำเร็จ · Trust ${mir.trustAfter}/100${
                        mir.trustDelta > 0 ? ` (+${mir.trustDelta})` : ''
                      }${mir.ratingDelta ? ` · เรตติ้ง +${mir.ratingDelta.toFixed(1)}` : ''}`
                    : isViolated
                    ? `โค้ชตำหนิ · Trust ${mir.trustAfter}/100 (${mir.trustDelta})`
                    : `ไม่ผ่านเงื่อนไข · Trust ${mir.trustAfter}/100`}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>ผลที่ทำได้: {mir.progressSummaryTh}</span>
                {activeMatch.halfTimeTacticUsed && (
                  <span className="text-sky-300 font-semibold">
                    แท็กติกครึ่งหลัง: {HALF_TIME_TACTIC_META[activeMatch.halfTimeTacticUsed].shortLabelTh}
                  </span>
                )}
              </div>

              {(mir.violationReasonTh || mir.subbedOffMinute || (isViolated && mir.captainProtected)) && (
                <div className="rounded-lg bg-rose-950/45 border border-rose-500/40 px-3 py-2 text-[11px] text-rose-200 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>{mir.violationReasonTh ?? 'ละเลยแท็กติกที่โค้ชสั่งข้างสนาม'}</span>
                  </span>
                  <div className="flex items-center gap-2 font-mono-num">
                    {mir.subbedOffMinute && (
                      <span className="text-amber-300 font-bold">
                        เปลี่ยนตัวออก น.{mir.subbedOffMinute}&apos;
                      </span>
                    )}
                    {mir.captainProtected && (
                      <span className="text-amber-200 font-semibold">
                        (ผ่อนปรนโทษสถานะกัปตัน)
                      </span>
                    )}
                  </div>
                </div>
              )}

              {mir.unlockedTacticalProposalNow && (
                <div className="rounded-lg bg-amber-500/15 border border-amber-400/50 px-3 py-2 text-[11px] font-bold text-amber-200 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    Coach Trust เต็ม 100%! ปลดล็อกสิทธิ์เสนอแผนการเล่น &amp; ตำแหน่งที่ถนัดในกระดานแท็กติกแล้ว
                  </span>
                </div>
              )}
            </div>
          );
        })()}

        {/* Important Match Journalist Question Box */}
        {press && (
          <div className="rounded-xl border border-amber-400/50 bg-gradient-to-b from-[#131E2B] to-[#0C141D] p-4 space-y-3 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Mic className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-xs sm:text-sm font-extrabold text-white">
                  คำถามจากนักข่าวหลังเกม
                </span>
                <span className="text-[11px] font-bold text-amber-300">
                  · {press.triggerBadgeLabel}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                {press.reporterName} ({press.outletName})
              </span>
            </div>

            <div className="rounded-lg bg-[#091017] border border-slate-800 px-3.5 py-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wide text-sky-300 mb-1">
                คำถามถึง {playerName ?? 'คุณ'}
              </div>
              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                &ldquo;{press.question}&rdquo;
              </p>
            </div>

            {!chosenPressOption ? (
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-slate-300">
                  เลือกแนวทางการตอบคำถามหลังเกม (3 รูปแบบ)
                </div>
                {press.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!onAnswerPressQuestion || !isViewingLatest}
                    onClick={() => isViewingLatest && onAnswerPressQuestion?.(opt.id)}
                    className={`w-full text-left rounded-xl bg-[#0B121B] hover:bg-[#152233] border p-3 transition-all cursor-pointer space-y-1 disabled:opacity-60 ${
                      opt.addsNextMatchBenchRisk
                        ? 'border-rose-500/45 hover:border-rose-400'
                        : 'border-slate-700/85 hover:border-amber-400/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-extrabold text-white">
                        {opt.addsNextMatchBenchRisk ? (
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                        ) : (
                          PRESS_STYLE_ICON[opt.id]
                        )}
                        <span>{opt.styleLabel}</span>
                      </span>
                      <span
                        className={`font-mono-num text-[11px] font-bold shrink-0 ${
                          opt.addsNextMatchBenchRisk
                            ? 'text-rose-300'
                            : opt.addsNextMatchPressure
                            ? 'text-amber-300'
                            : 'text-sky-300'
                        }`}
                      >
                        {opt.effectHint}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      &ldquo;{opt.quote}&rdquo;
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div
                className={`rounded-xl border p-3.5 space-y-2 ${
                  chosenPressOption.addsNextMatchBenchRisk
                    ? 'bg-rose-950/30 border-rose-500/45'
                    : chosenPressOption.addsNextMatchPressure
                    ? 'bg-amber-950/25 border-amber-500/45'
                    : 'bg-emerald-950/30 border-emerald-500/45'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                      chosenPressOption.addsNextMatchBenchRisk
                        ? 'text-rose-300'
                        : chosenPressOption.addsNextMatchPressure
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {chosenPressOption.addsNextMatchBenchRisk ? (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>ตอบสัมภาษณ์แล้ว · {chosenPressOption.styleLabel}</span>
                  </span>
                  <span
                    className={`font-mono-num text-[11px] font-bold ${
                      chosenPressOption.addsNextMatchBenchRisk ? 'text-rose-300' : 'text-amber-300'
                    }`}
                  >
                    {chosenPressOption.effectHint}
                  </span>
                </div>
                <p className="text-xs text-slate-200 italic leading-relaxed">
                  &ldquo;{chosenPressOption.quote}&rdquo;
                </p>
                <div className="text-xs text-slate-100/90 leading-relaxed pt-1.5 border-t border-white/10">
                  {press.answerSummaryText ?? chosenPressOption.responseText}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Post-Match Fan & Sports Media Social Feed */}
        {socialFeed.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <MessageCircle className="w-4 h-4 text-sky-400 shrink-0" />
                <span>ฟีดโซเชียลแฟนบอล &amp; สื่อกีฬา</span>
              </div>
              <span className="text-[11px] text-slate-400">
                กระแสหลังจบเกม ({socialFeed.length} โพสต์)
              </span>
            </div>

            <div className="space-y-2">
              {socialFeed.map((post) => {
                const style = SENTIMENT_CARD_STYLE[post.sentiment];
                const roleColor = ROLE_BADGE_STYLE[post.roleBadge] ?? 'text-slate-300';
                const initial = post.authorName.trim().charAt(0).toUpperCase() || 'F';
                return (
                  <article
                    key={post.id}
                    className={`rounded-xl border p-3 sm:p-3.5 space-y-2 ${style.borderClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-extrabold shrink-0 ${style.avatarBg}`}
                        >
                          {initial}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="text-xs font-bold text-white truncate">
                              {post.authorName}
                            </span>
                            {post.verified && (
                              <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            )}
                            <span className="text-[11px] text-slate-400 truncate">
                              {post.handle}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            <span className={`font-semibold ${roleColor}`}>{post.roleBadge}</span> · {post.timeAgo}
                          </div>
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold shrink-0 ${style.tagColor}`}>
                        {style.tagText}
                      </span>
                    </div>

                    <p className="text-xs text-slate-100 leading-relaxed">{post.text}</p>

                    <div className="flex items-center gap-4 text-[11px] font-mono-num text-slate-400 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3 h-3 text-rose-400" />
                        {post.likes.toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Repeat2 className="w-3 h-3 text-emerald-400" />
                        {post.reposts.toLocaleString()}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-300">
              {timelineMode === 'all' && !isAnimatedPlayback
                ? `ไทม์ไลน์เหตุการณ์ในเกม (${shownEvents.length})`
                : 'ไฮไลต์สำคัญในเกม'}
            </div>
            {!isAnimatedPlayback && (
              <div className="inline-flex items-center rounded-lg bg-[#0B1219] border border-slate-800 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setTimelineMode('all')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    timelineMode === 'all'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ทั้งหมด ({sortedEvents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTimelineMode('highlights')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    timelineMode === 'highlights'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ไฮไลต์ ({highlights.length || sortedEvents.length})
                </button>
              </div>
            )}
          </div>
          <div className="divide-y divide-slate-800/70 max-h-64 overflow-y-auto pr-1 bg-[#0E151D] border border-slate-800 rounded-xl px-3.5 py-2">
            {shownEvents.map((ev, idx) => {
              const meta = resolveTimelineEventLabel(ev, eventMeta);
              const subDetail = ev.substitution;
              const isGoalEvent = ev.eventKind === 'goal' || ev.type === 'GOAL';
              const isRedEvent = ev.eventKind === 'red_card' || ev.cardType === 'red';
              const isYellowEvent = !isRedEvent && (ev.eventKind === 'yellow_card' || ev.cardType === 'yellow');
              const isSubEvent = ev.eventKind === 'substitution' || ev.type === 'SUB';
              const teamTag = ev.teamShortCode || ev.teamName;
              const jerseyPrefix = ev.jerseyNumber !== undefined ? `#${ev.jerseyNumber} ` : '';
              const resolvedName = ev.playerName || (ev.isUserPlayer ? playerName || 'คุณ' : undefined);
              const userSuffix = ev.isUserPlayer ? ' (คุณ)' : '';
              const goalLabel =
                isGoalEvent && resolvedName
                  ? `Goal: ${jerseyPrefix}${resolvedName}${userSuffix}`
                  : null;
              const assistLabel =
                isGoalEvent && ev.assistPlayerName
                  ? `(Assist: ${ev.assistJerseyNumber !== undefined ? `#${ev.assistJerseyNumber} ` : ''}${ev.assistPlayerName}${
                      ev.assistIsUserPlayer ? ' (คุณ)' : ''
                    })`
                  : null;
              const cardLabel =
                isRedEvent && resolvedName
                  ? `ใบแดงไล่ออก: ${jerseyPrefix}${resolvedName}${ev.isUserPlayer ? ' (คุณ)' : ' (ผู้เล่นอื่น)'}`
                  : isYellowEvent && resolvedName
                  ? `ใบเหลือง: ${jerseyPrefix}${resolvedName}${userSuffix}`
                  : null;
              const subInText =
                isSubEvent && subDetail && (subDetail.inPlayerName || subDetail.inJersey !== undefined)
                  ? `ON: ${subDetail.inJersey !== undefined ? `#${subDetail.inJersey} ` : ''}${
                      subDetail.inPlayerName || 'ตัวสำรอง'
                    }${subDetail.inIsUserPlayer ? ' (คุณ)' : ''}`
                  : null;
              const subOutText =
                isSubEvent && subDetail && (subDetail.outPlayerName || subDetail.outJersey !== undefined)
                  ? `OFF: ${subDetail.outJersey !== undefined ? `#${subDetail.outJersey} ` : ''}${
                      subDetail.outPlayerName || 'ผู้เล่นเดิม'
                    }${subDetail.outIsUserPlayer ? ' (คุณ)' : ''}`
                  : null;
              const fallbackPlayerLabel =
                !goalLabel && !cardLabel && !subInText && !subOutText && resolvedName && (ev.eventKind === 'foul' || ev.eventKind === 'offside' || ev.isUserPlayer)
                  ? `${jerseyPrefix}${resolvedName}${userSuffix}`
                  : null;
              const hasBadges = Boolean(
                teamTag || goalLabel || assistLabel || cardLabel || subInText || subOutText || fallbackPlayerLabel
              );

              return (
                <div key={`${ev.minute}_${idx}`} className="flex items-baseline gap-2.5 sm:gap-3 py-2.5 text-xs">
                  <span className="font-mono-num font-bold text-slate-400 w-8 shrink-0">
                    {ev.minute}&apos;
                  </span>
                  <span className={`font-semibold w-20 shrink-0 ${meta.toneClass}`}>
                    {meta.label}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    {hasBadges && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-num">
                        {teamTag && (
                          <span className="font-bold text-slate-400">
                            [{teamTag}]
                          </span>
                        )}
                        {goalLabel && (
                          <span className={`font-bold ${ev.teamSide === 'opp' ? 'text-rose-300' : 'text-emerald-300'}`}>
                            {goalLabel}
                          </span>
                        )}
                        {assistLabel && (
                          <span className={ev.assistIsUserPlayer ? 'font-bold text-sky-300' : 'text-sky-200/90'}>
                            {assistLabel}
                          </span>
                        )}
                        {cardLabel && (
                          <span className={`font-bold ${isRedEvent ? 'text-rose-300' : 'text-amber-300'}`}>
                            {cardLabel}
                          </span>
                        )}
                        {subInText && (
                          <span className={`font-bold ${subDetail?.inIsUserPlayer ? 'text-emerald-300' : 'text-sky-300'}`}>
                            {subInText}
                          </span>
                        )}
                        {subOutText && (
                          <span className={`font-bold ${subDetail?.outIsUserPlayer ? 'text-rose-300' : 'text-slate-400'}`}>
                            {subOutText}
                          </span>
                        )}
                        {fallbackPlayerLabel && (
                          <span className={`font-bold ${ev.isUserPlayer ? 'text-emerald-300' : 'text-slate-300'}`}>
                            {fallbackPlayerLabel}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-slate-200 leading-relaxed">{ev.text}</div>
                  </div>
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

interface SquadRoleProgressionStripProps {
  save: CareerSave;
  startingChance?: number;
  rival?: { name: string; ovr: number; position: string } | null;
  compact?: boolean;
}

export const SquadRoleProgressionStrip: React.FC<SquadRoleProgressionStripProps> = ({
  save,
  startingChance,
  rival,
  compact = false,
}) => {
  const info = getSquadRoleProgressionInfo(save);
  const currentTier = info.currentMeta.tier;

  return (
    <section className="rounded-xl border border-slate-700/70 bg-[#0A131D]/86 backdrop-blur-md px-3.5 py-2.5 space-y-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-bold text-slate-300 shrink-0">สถานะในทีม:</span>
          <span className="font-extrabold text-amber-300 truncate">
            {info.currentMeta.labelTh}
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono-num shrink-0">
          <span className="text-slate-300">
            ความไว้ใจโค้ช{' '}
            <strong
              className={
                info.managerTrust >= 78
                  ? 'text-emerald-400'
                  : info.managerTrust >= 58
                  ? 'text-sky-400'
                  : info.managerTrust >= 38
                  ? 'text-amber-300'
                  : 'text-rose-400'
              }
            >
              {info.managerTrust}/100
            </strong>
            {info.trustCap < 100 && (
              <span className="text-[10px] text-slate-400 ml-1">(ตัน {info.trustCap})</span>
            )}
          </span>
          {typeof startingChance === 'number' && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-sky-300 font-bold">ตัวจริง {startingChance}%</span>
            </>
          )}
        </div>
      </div>

      {/* 4-Tier Ladder */}
      <div className="grid grid-cols-4 gap-1.5">
        {SQUAD_ROLE_TIERS.map((tier) => {
          const isCurrent = tier.tier === currentTier;
          const isPassed = tier.tier < currentTier;
          return (
            <div
              key={tier.role}
              className={`rounded-lg border px-2 py-1.5 text-center transition-colors ${
                isCurrent
                  ? 'bg-emerald-500/18 border-emerald-400/75 text-white shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                  : isPassed
                  ? 'bg-emerald-950/35 border-emerald-700/50 text-emerald-300'
                  : 'bg-[#080E15] border-slate-800 text-slate-500'
              }`}
            >
              <div className="font-mono-num text-[9px] font-bold uppercase tracking-wider opacity-80">
                Lv.{tier.tier}
              </div>
              <div className="text-[11px] font-extrabold truncate leading-tight mt-0.5">
                {tier.shortLabelTh}
              </div>
            </div>
          );
        })}
      </div>

      {/* Trust Progress & Next Tier Requirements */}
      <div className="space-y-1">
        <div className="relative h-1.5 bg-[#060A0F] border border-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-sky-400 transition-all duration-300"
            style={{ width: `${Math.max(4, Math.min(100, info.managerTrust))}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-300">
          <span className="truncate">{info.requirementHintTh}</span>
          <div className="flex items-center gap-2 font-mono-num shrink-0">
            <span className="text-slate-400">
              ลงเล่น {info.clubApps} นัด
              {info.avgRecentRating > 0 ? ` · AVG ${info.avgRecentRating.toFixed(2)}` : ''}
            </span>
            {!compact && rival && (
              <span className="text-amber-300">
                คู่แข่งตำแหน่ง: {rival.name} (OVR {rival.ovr})
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
