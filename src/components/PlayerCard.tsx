import React, { useId } from 'react';
import { ChevronRight, Droplets, Flame, Frown, HeartPulse, Sparkles } from 'lucide-react';
import { Club, Country, PlayerProfile, PlayerStats } from '../types/game';
import { PLAYER_TRAITS, getEffectivePlayerStats } from '../utils/engine';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar, PlayerMoodState } from './PlayerAvatar';
import { OffPitchSceneArt } from './SceneArtBanners';
import { TraitBadgeEmblem } from './TraitsPanel';

interface PlayerCardProps {
  player: PlayerProfile;
  club: Club;
  nationality: Country;
}

export const CaptainArmbandBadge: React.FC<{
  size?: number;
  showLabel?: boolean;
  className?: string;
  title?: string;
}> = ({
  size = 24,
  showLabel = false,
  className = '',
  title = 'กัปตันทีม (Club Captain)',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 select-none shrink-0 ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        className="drop-shadow-[0_2px_6px_rgba(245,158,11,0.45)] shrink-0"
        aria-label={title}
      >
        <defs>
          <linearGradient id={`cap-gold-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="48%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        {/* Woven Armband Base */}
        <rect
          x="2"
          y="4"
          width="28"
          height="24"
          rx="5"
          fill={`url(#cap-gold-${uid})`}
          stroke="#FEF9C3"
          strokeWidth="1.4"
        />
        {/* Contrast Black Athletic Stripe */}
        <rect x="2" y="10.5" width="28" height="11" fill="#0B1117" fillOpacity="0.88" />
        {/* Center Gold Shield Circle */}
        <circle
          cx="16"
          cy="16"
          r="8.2"
          fill="#0B1117"
          stroke="#FBBF24"
          strokeWidth="1.6"
        />
        {/* Bold Gold C */}
        <text
          x="16"
          y="20.2"
          textAnchor="middle"
          fill="#FDE047"
          fontSize="12.5"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          C
        </text>
      </svg>
      {showLabel && (
        <span className="font-mono-num text-[10px] font-black tracking-wider text-amber-300 uppercase">
          CAPTAIN
        </span>
      )}
    </span>
  );
};

export const PlayerCard: React.FC<PlayerCardProps> = ({ player, club, nationality }) => {
  const uid = useId().replace(/:/g, '');

  const tier =
    player.ovr >= 88
      ? {
          shell:
            'from-[#3B2A0B] via-[#221E18] to-[#0E1218] border-amber-300/85 shadow-[0_18px_44px_rgba(245,158,11,0.24)]',
          accent: 'text-amber-200',
          accentHex: '#FDE68A',
          stripeHex: '#F59E0B',
          divider: 'bg-amber-300/45',
          frameBorder: 'border-amber-300/35',
          label: 'WORLD ICON',
          hasSheen: true,
        }
      : player.ovr >= 82
      ? {
          shell:
            'from-[#362911] via-[#1C2129] to-[#11171F] border-amber-400/70 shadow-[0_16px_38px_rgba(245,158,11,0.16)]',
          accent: 'text-amber-300',
          accentHex: '#FCD34D',
          stripeHex: '#FBBF24',
          divider: 'bg-amber-400/35',
          frameBorder: 'border-amber-400/30',
          label: 'ELITE TIER',
          hasSheen: true,
        }
      : player.ovr >= 72
      ? {
          shell:
            'from-[#0F3225] via-[#15222C] to-[#0E151D] border-emerald-400/65 shadow-[0_14px_34px_rgba(16,185,129,0.14)]',
          accent: 'text-emerald-300',
          accentHex: '#6EE7B7',
          stripeHex: '#34D399',
          divider: 'bg-emerald-400/35',
          frameBorder: 'border-emerald-400/25',
          label: 'PRO TIER',
          hasSheen: true,
        }
      : {
          shell:
            'from-[#1C2837] via-[#131C24] to-[#0E151D] border-sky-400/45 shadow-[0_14px_32px_rgba(14,165,233,0.12)]',
          accent: 'text-sky-200',
          accentHex: '#7DD3FC',
          stripeHex: '#38BDF8',
          divider: 'bg-sky-400/30',
          frameBorder: 'border-slate-500/30',
          label: 'RISING STAR',
          hasSheen: false,
        };

  const { stats: effStats, bonuses: gearBonuses, effectiveOvr } = getEffectivePlayerStats(player);

  const statCols: [string, keyof PlayerStats, number][] = [
    ['PAC', 'pace', effStats.pace],
    ['SHO', 'shooting', effStats.shooting],
    ['PAS', 'passing', effStats.passing],
    ['DRI', 'dribbling', effStats.dribbling],
    ['DEF', 'defending', effStats.defending],
    ['PHY', 'physical', effStats.physical],
  ];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br ${tier.shell} p-4 select-none`}
    >
      {/* Pure SVG Sports Card Pattern Overlay (Chevrons, Pitch Geometry & Metallic Corner Brackets) */}
      <svg
        viewBox="0 0 320 380"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`pc-ray-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tier.stripeHex} stopOpacity="0.18" />
            <stop offset="100%" stopColor={tier.stripeHex} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Diagonal Sports Speed Rays */}
        <polygon points="180,0 245,0 105,380 40,380" fill={`url(#pc-ray-${uid})`} />
        <polygon points="262,0 292,0 152,380 122,380" fill={`url(#pc-ray-${uid})`} />

        {/* Subtle Center Tactical Ring */}
        <circle
          cx="215"
          cy="118"
          r="76"
          fill="none"
          stroke={tier.accentHex}
          strokeOpacity="0.11"
          strokeWidth="1.2"
        />
        <circle
          cx="215"
          cy="118"
          r="56"
          fill="none"
          stroke={tier.accentHex}
          strokeOpacity="0.08"
          strokeDasharray="4 4"
          strokeWidth="1"
        />

        {/* Metallic Corner Trim Brackets */}
        <g stroke={tier.accentHex} strokeOpacity="0.5" strokeWidth="1.6" fill="none">
          <polyline points="10,24 10,10 24,10" />
          <polyline points="296,10 310,10 310,24" />
          <polyline points="10,356 10,370 24,370" />
          <polyline points="296,370 310,370 310,356" />
        </g>
      </svg>

      {/* Club Color Ambient Halo */}
      <div
        className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full opacity-25 blur-2xl"
        style={{ backgroundColor: club.primaryColor }}
      />

      {/* Subtle Specular Foil Sheen Sweep (compositor-only, respects reduced-motion) */}
      {tier.hasSheen && (
        <div
          className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/12 to-transparent animate-card-sheen"
          aria-hidden="true"
        />
      )}

      <div className="relative z-10 flex items-stretch gap-3">
        {/* Left OVR / Position / Flag / Club Crest Column */}
        <div className="flex flex-col items-center justify-between py-1 min-w-[62px]">
          <div className="text-center">
            <div
              className={`font-mono-num text-4xl font-black leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] ${tier.accent}`}
            >
              {effectiveOvr}
            </div>
            {effectiveOvr > player.ovr && (
              <div className="font-mono-num text-[10px] font-extrabold text-amber-300 mt-0.5">
                +{effectiveOvr - player.ovr} Gear
              </div>
            )}
            <div className="font-mono-num text-xs font-bold text-white tracking-wider mt-1">
              {player.primaryPos}
            </div>
          </div>

          <div className={`w-8 h-px ${tier.divider} my-1.5`} />

          <div className="text-xl leading-none" title={nationality.nameTh}>
            {nationality.flag}
          </div>

          <div className={`w-8 h-px ${tier.divider} my-1.5`} />

          {club.id === 'free_agent' ? (
            <div className="px-1.5 py-1 rounded-md bg-amber-500/15 border border-amber-400/45 text-[9px] font-mono-num font-bold text-amber-200 text-center leading-tight">
              FREE
              <br />
              AGENT
            </div>
          ) : (
            <ClubBadge club={club} size={42} />
          )}
        </div>

        {/* Right Portrait Avatar */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <div
            className={`relative rounded-xl overflow-hidden border ${tier.frameBorder} bg-[#0B1117]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]`}
          >
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 opacity-25"
              style={{
                background: `linear-gradient(to top, ${club.primaryColor}, transparent)`,
              }}
            />
            {player.isClubCaptain && (
              <div className="absolute top-2 right-2 z-20">
                <CaptainArmbandBadge size={26} />
              </div>
            )}
            <PlayerAvatar avatar={player.avatar} size={154} />
          </div>
        </div>
      </div>

      {/* Player Nameplate */}
      <div className="relative z-10 mt-3 pt-2.5 border-t border-white/12 text-center">
        <div className={`text-[10px] font-mono-num font-bold uppercase tracking-[0.22em] ${tier.accent}`}>
          #{player.avatar.squadNumber} · {tier.label}
          {player.isClubCaptain && <span className="text-amber-300"> · CAPTAIN</span>}
        </div>
        <h2 className="text-lg font-extrabold text-white tracking-tight truncate mt-0.5 drop-shadow inline-flex items-center justify-center gap-1.5 max-w-full">
          {player.isClubCaptain && <CaptainArmbandBadge size={20} />}
          <span className="truncate">{player.name}</span>
        </h2>
      </div>

      {/* 6-Stat Summary Grid (FUT Style) */}
      <div className="relative z-10 mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5 bg-[#0A1016]/78 border border-white/12 rounded-xl px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        {statCols.map(([key, statKey, val]) => {
          const bonus = gearBonuses[statKey] ?? 0;
          return (
            <div key={key} className="flex items-center justify-between text-xs gap-1">
              <span className="font-mono-num font-bold text-slate-400">{key}</span>
              <span
                className={`font-mono-num font-extrabold ${
                  bonus > 0
                    ? 'text-amber-300'
                    : val >= 80
                    ? 'text-emerald-400'
                    : val >= 68
                    ? 'text-white'
                    : 'text-amber-300'
                }`}
              >
                {val}
                {bonus > 0 && <span className="text-[9px] ml-0.5 text-amber-200">(+{bonus})</span>}
              </span>
            </div>
          );
        })}
      </div>

      {(player.intlCareer?.totalCaps ?? 0) > 0 && (
        <div className="relative z-10 mt-2 px-3 py-1.5 rounded-xl bg-[#0A1016]/72 border border-amber-400/30 flex items-center justify-between text-[11px] font-mono-num">
          <span className="text-amber-200 font-semibold">
            {nationality.flag} ทีมชาติ {player.intlCareer?.totalCaps} นัด · {player.intlCareer?.totalGoals}G
          </span>
          {(player.intlCareer?.intlTrophies ?? 0) > 0 && (
            <span className="text-amber-300 font-bold">
              แชมป์ {player.intlCareer?.intlTrophies}
            </span>
          )}
        </div>
      )}

      {/* Unlocked Traits Emblem Row */}
      {(() => {
        const unlockedIds = player.unlockedTraitIds ?? [];
        const activeTraits = PLAYER_TRAITS.filter((t) => unlockedIds.includes(t.id));
        if (activeTraits.length === 0) return null;
        return (
          <div className="relative z-10 mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Traits ({activeTraits.length})
            </span>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {activeTraits.map((tr) => (
                <TraitBadgeEmblem
                  key={tr.id}
                  traitId={tr.id}
                  unlocked
                  size={26}
                  title={`${tr.nameTh} (${tr.nameEn}) — ${tr.effectText}`}
                />
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
};

interface HeroLobbyPlayerCardProps {
  player: PlayerProfile;
  club: Club;
  nationality: Country;
  avgRating: string;
  onInspectProfile: () => void;
  isIntlActive?: boolean;
  intlTeamName?: string;
}

export const HeroLobbyPlayerCard: React.FC<HeroLobbyPlayerCardProps> = ({
  player,
  club,
  nationality,
  avgRating,
  onInspectProfile,
  isIntlActive = false,
  intlTeamName,
}) => {
  const uid = useId().replace(/:/g, '');

  const tier =
    player.ovr >= 88
      ? {
          shell:
            'from-[#3B2A0B]/95 via-[#1C1B17]/95 to-[#0B1017]/95 border-amber-300/80 shadow-[0_20px_50px_rgba(245,158,11,0.22)]',
          accent: 'text-amber-200',
          accentHex: '#FDE68A',
          stripeHex: '#F59E0B',
          divider: 'bg-amber-300/45',
          frameBorder: 'border-amber-300/40',
          label: 'WORLD ICON',
          hasSheen: true,
        }
      : player.ovr >= 82
      ? {
          shell:
            'from-[#332610]/95 via-[#171E27]/95 to-[#0C121A]/95 border-amber-400/65 shadow-[0_18px_44px_rgba(245,158,11,0.16)]',
          accent: 'text-amber-300',
          accentHex: '#FCD34D',
          stripeHex: '#FBBF24',
          divider: 'bg-amber-400/35',
          frameBorder: 'border-amber-400/30',
          label: 'ELITE TIER',
          hasSheen: true,
        }
      : player.ovr >= 72
      ? {
          shell:
            'from-[#0E2F23]/95 via-[#131F29]/95 to-[#0A1118]/95 border-emerald-400/60 shadow-[0_18px_42px_rgba(16,185,129,0.15)]',
          accent: 'text-emerald-300',
          accentHex: '#6EE7B7',
          stripeHex: '#34D399',
          divider: 'bg-emerald-400/35',
          frameBorder: 'border-emerald-400/25',
          label: 'PRO TIER',
          hasSheen: true,
        }
      : {
          shell:
            'from-[#182434]/95 via-[#111B25]/95 to-[#0A1118]/95 border-sky-400/45 shadow-[0_18px_40px_rgba(14,165,233,0.13)]',
          accent: 'text-sky-200',
          accentHex: '#7DD3FC',
          stripeHex: '#38BDF8',
          divider: 'bg-sky-400/30',
          frameBorder: 'border-slate-500/35',
          label: 'RISING STAR',
          hasSheen: false,
        };

  const { stats: effStats, bonuses: gearBonuses, effectiveOvr } = getEffectivePlayerStats(player);

  const statCols: [string, keyof PlayerStats, number][] = [
    ['PAC', 'pace', effStats.pace],
    ['SHO', 'shooting', effStats.shooting],
    ['PAS', 'passing', effStats.passing],
    ['DRI', 'dribbling', effStats.dribbling],
    ['DEF', 'defending', effStats.defending],
    ['PHY', 'physical', effStats.physical],
  ];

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

  const recentPool =
    (player.recentMatchRatings && player.recentMatchRatings.length > 0
      ? player.recentMatchRatings
      : player.seasonRatings) ?? [];
  const lastThree = recentPool.slice(-3);
  const recentAvg =
    lastThree.length > 0
      ? lastThree.reduce((sum, r) => sum + r, 0) / lastThree.length
      : 0;
  const lastSingleRating = lastThree[lastThree.length - 1] ?? 0;

  let moodState: PlayerMoodState = 'steady';
  let moodLabel = 'พร้อมลงสนาม';
  let moodQuote = `สภาพพร้อมรบ ${fitness}% · โฟกัสกับเกมถัดไป`;
  let moodShellClass = 'border-white/10 bg-[#080E14]/75 text-slate-200';
  let moodBadgeClass = 'text-sky-300';

  const seedIdx = Math.abs(player.seasonApps + player.fatigue + player.morale + player.seasonGoals);

  if (player.injuryWeeks > 0) {
    moodState = 'injured';
    moodLabel = 'พักฟื้น';
    moodQuote = `บาดเจ็บอีก ${player.injuryWeeks} สัปดาห์ · เร่งฟื้นฟูให้ชัวร์`;
    moodShellClass = 'border-rose-400/35 bg-rose-950/35 text-rose-100';
    moodBadgeClass = 'text-rose-300';
  } else if (fitness < 38) {
    moodState = 'exhausted';
    moodLabel = 'ล้าสะสม';
    const quotes = [
      `ฟิตเหลือ ${fitness}% ขาหนักแล้ว · ต้องการวันพัก`,
      `ล้าสะสมมาก (${fitness}%) · ระวังเสี่ยงเจ็บในสนาม`,
    ];
    moodQuote = quotes[seedIdx % quotes.length];
    moodShellClass = 'border-amber-400/40 bg-amber-950/35 text-amber-100';
    moodBadgeClass = 'text-amber-300';
  } else if (morale < 45) {
    moodState = 'frustrated';
    moodLabel = 'ตึงเครียด';
    const quotes = [
      `ขวัญกำลังใจ ${morale}% · ต้องรีบเรียกความมั่นใจคืน`,
      'บรรยากาศเริ่มกดดัน · ขอลงสนามพิสูจน์ตัวเอง',
    ];
    moodQuote = quotes[seedIdx % quotes.length];
    moodShellClass = 'border-rose-400/35 bg-rose-950/30 text-rose-100';
    moodBadgeClass = 'text-rose-300';
  } else if (
    (lastThree.length >= 2 && recentAvg >= 7.5) ||
    lastSingleRating >= 8.2 ||
    (morale >= 82 && fitness >= 70 && player.seasonApps > 0)
  ) {
    moodState = 'fired_up';
    moodLabel = 'กำลังเข้าฝัก';
    const quotes =
      recentAvg >= 7.6 || lastSingleRating >= 8.2
        ? [
            `ฟอร์มร้อนแรง! เรตติ้งล่าสุด ${lastSingleRating.toFixed(1)} พร้อมลุยต่อ`,
            'มั่นใจเต็มร้อย! ขอบอลมาเดี๋ยวจัดให้',
          ]
        : [
            `ฟิตปึ๋ง ${fitness}% · จิตใจฮึกเหิมพร้อมล่าชัยชนะ`,
            'ซ้อมเข้าขาสุดๆ พร้อมระเบิดฟอร์มวันแข่ง!',
          ];
    moodQuote = quotes[seedIdx % quotes.length];
    moodShellClass = 'border-emerald-400/40 bg-emerald-950/35 text-emerald-100';
    moodBadgeClass = 'text-emerald-300';
  } else if (fitness < 60) {
    moodState = 'exhausted';
    moodLabel = 'เริ่มล้า';
    moodQuote = `ความฟิต ${fitness}% · คุมจังหวะซ้อมไม่ให้โอเวอร์โหลด`;
    moodShellClass = 'border-amber-400/30 bg-amber-950/25 text-amber-100';
    moodBadgeClass = 'text-amber-300';
  } else if (club.id === 'free_agent') {
    moodQuote = 'ตั้งใจซ้อมคัดตัวเต็มที่ เพื่อสัญญาอาชีพฉบับแรก!';
  }

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br ${tier.shell} backdrop-blur-md p-3.5 xl:p-4 flex flex-col justify-between gap-2.5 select-none`}
    >
      {/* Pure SVG Sports Card Pattern Overlay */}
      <svg
        viewBox="0 0 320 460"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`hpc-ray-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tier.stripeHex} stopOpacity="0.18" />
            <stop offset="100%" stopColor={tier.stripeHex} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points="182,0 248,0 100,460 34,460" fill={`url(#hpc-ray-${uid})`} />
        <polygon points="266,0 296,0 148,460 118,460" fill={`url(#hpc-ray-${uid})`} />
        <circle
          cx="210"
          cy="128"
          r="76"
          fill="none"
          stroke={tier.accentHex}
          strokeOpacity="0.11"
          strokeWidth="1.2"
        />
        <circle
          cx="210"
          cy="128"
          r="56"
          fill="none"
          stroke={tier.accentHex}
          strokeOpacity="0.08"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        <g stroke={tier.accentHex} strokeOpacity="0.5" strokeWidth="1.6" fill="none">
          <polyline points="10,24 10,10 24,10" />
          <polyline points="296,10 310,10 310,24" />
          <polyline points="10,436 10,450 24,450" />
          <polyline points="296,450 310,450 310,436" />
        </g>
      </svg>

      {/* Club Primary Ambient Halo */}
      <div
        className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full opacity-28 blur-2xl"
        style={{ backgroundColor: club.primaryColor }}
      />

      {tier.hasSheen && (
        <div
          className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-card-sheen"
          aria-hidden="true"
        />
      )}

      {/* Top Tier Header */}
      <div className="relative z-10 flex items-center justify-between text-[10px] font-mono-num font-bold uppercase tracking-[0.18em]">
        <span className={isIntlActive ? 'text-amber-300' : club.id === 'free_agent' ? 'text-amber-300' : tier.accent}>
          {isIntlActive
            ? `${nationality.flag} NATIONAL DUTY`
            : club.id === 'free_agent'
            ? `#${player.avatar.squadNumber} · FREE AGENT`
            : `#${player.avatar.squadNumber} · ${tier.label}`}
        </span>
        <span className="text-slate-300">
          {isIntlActive && intlTeamName
            ? intlTeamName
            : club.id === 'free_agent'
            ? `SHARP ${Math.round(player.matchSharpness ?? 50)}%`
            : `POT ${player.potential}`}
        </span>
      </div>

      {/* Hero Portrait & OVR Showcase */}
      <div className="relative z-10 flex items-stretch gap-3">
        <div className="flex flex-col items-center justify-between py-1 min-w-[54px]">
          <div className="text-center">
            <div
              className={`font-mono-num text-4xl font-black leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)] ${tier.accent}`}
            >
              {effectiveOvr}
            </div>
            {effectiveOvr > player.ovr && (
              <div className="font-mono-num text-[9px] font-extrabold text-amber-300 mt-0.5">
                +{effectiveOvr - player.ovr} Gear
              </div>
            )}
            <div className="font-mono-num text-[11px] font-bold text-white tracking-wider mt-1">
              {player.primaryPos}
            </div>
          </div>

          <div className={`w-7 h-px ${tier.divider} my-1`} />

          <div className="text-lg leading-none" title={nationality.nameTh}>
            {nationality.flag}
          </div>

          <div className={`w-7 h-px ${tier.divider} my-1`} />

          {club.id === 'free_agent' ? (
            <div className="px-1.5 py-1 rounded-md bg-amber-500/15 border border-amber-400/45 text-[9px] font-mono-num font-bold text-amber-200 text-center leading-tight">
              FREE
              <br />
              AGENT
            </div>
          ) : (
            <ClubBadge club={club} size={38} />
          )}
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div
            className={`relative w-full flex items-center justify-center rounded-xl overflow-hidden border ${tier.frameBorder} bg-[#091017]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] pt-1`}
          >
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 opacity-32"
              style={{
                background: `linear-gradient(to top, ${club.primaryColor}, transparent)`,
              }}
            />
            {player.isClubCaptain && (
              <div className="absolute top-1.5 right-1.5 z-20">
                <CaptainArmbandBadge size={24} />
              </div>
            )}
            <PlayerAvatar avatar={player.avatar} size={132} mood={moodState} />
          </div>
        </div>
      </div>

      {/* Nameplate + Season Form + Compact Mood Reaction */}
      <div className="relative z-10 pt-2 border-t border-white/12 text-center space-y-1">
        <h2 className="text-base xl:text-lg font-extrabold text-white tracking-tight truncate drop-shadow inline-flex items-center justify-center gap-1.5 max-w-full">
          {player.isClubCaptain && <CaptainArmbandBadge size={18} />}
          <span className="truncate">{player.name}</span>
        </h2>
        <div className="text-[11px] font-mono-num text-slate-300">
          {club.id === 'free_agent' ? (
            <>
              <span className="text-amber-300 font-bold">ไร้สังกัด</span> · ความพร้อมเกม{' '}
              <span className="text-emerald-300 font-bold">{Math.round(player.matchSharpness ?? 50)}%</span>
            </>
          ) : (
            <>
              {player.seasonApps} นัด · {player.seasonGoals}G {player.seasonAssists}A ·{' '}
              <span className="text-amber-300 font-bold">เรต {avgRating}</span>
            </>
          )}
        </div>
        <div
          className={`rounded-lg border px-2.5 py-1 text-[11px] flex items-center justify-center gap-1.5 ${moodShellClass}`}
          title={moodQuote}
        >
          {moodState === 'fired_up' ? (
            <Flame className="w-3 h-3 text-emerald-300 shrink-0" />
          ) : moodState === 'exhausted' ? (
            <Droplets className="w-3 h-3 text-amber-300 shrink-0" />
          ) : moodState === 'frustrated' ? (
            <Frown className="w-3 h-3 text-rose-300 shrink-0" />
          ) : moodState === 'injured' ? (
            <HeartPulse className="w-3 h-3 text-rose-300 shrink-0" />
          ) : (
            <Sparkles className="w-3 h-3 text-sky-300 shrink-0" />
          )}
          <span className={`font-bold shrink-0 ${moodBadgeClass}`}>{moodLabel}</span>
          <span className="text-slate-500 shrink-0" aria-hidden="true">·</span>
          <span className="truncate">{moodQuote}</span>
        </div>
      </div>

      {/* Compact 6-Stat Grid */}
      <div className="relative z-10 grid grid-cols-3 gap-x-3 gap-y-1 bg-[#080E14]/82 border border-white/12 rounded-xl px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        {statCols.map(([key, statKey, val]) => {
          const bonus = gearBonuses[statKey] ?? 0;
          return (
            <div key={key} className="flex items-center justify-between text-[11px]">
              <span className="font-mono-num font-bold text-slate-400">{key}</span>
              <span
                className={`font-mono-num font-extrabold ${
                  bonus > 0
                    ? 'text-amber-300'
                    : val >= 80
                    ? 'text-emerald-400'
                    : val >= 68
                    ? 'text-white'
                    : 'text-amber-300'
                }`}
              >
                {val}
                {bonus > 0 && <span className="text-[9px] text-amber-200 ml-0.5">+{bonus}</span>}
              </span>
            </div>
          );
        })}
      </div>

      {(player.intlCareer?.totalCaps ?? 0) > 0 && (
        <div className="relative z-10 flex items-center justify-between text-[10px] font-mono-num px-2.5 py-1 rounded-lg bg-[#080E14]/65 border border-amber-400/25 text-amber-200">
          <span>
            {nationality.flag} ทีมชาติ {player.intlCareer?.totalCaps} นัด · {player.intlCareer?.totalGoals}G
          </span>
          {(player.intlCareer?.intlTrophies ?? 0) > 0 && (
            <span className="text-amber-300 font-bold">🏆 {player.intlCareer?.intlTrophies}</span>
          )}
        </div>
      )}

      {/* Dual Sports Power Bars: Fitness & Morale */}
      <div className="relative z-10 grid grid-cols-2 gap-2.5 bg-[#080E14]/70 border border-white/10 rounded-xl px-3 py-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="inline-flex items-center gap-1 text-slate-300 font-semibold">
              <HeartPulse className="w-3 h-3 text-emerald-400 shrink-0" />
              ความฟิต
            </span>
            <span className="font-mono-num font-extrabold text-white">{fitness}%</span>
          </div>
          <div className="h-2 bg-[#060A0F] border border-slate-700/80 rounded-full overflow-hidden p-[1px]">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${fitnessBarColor} transition-all duration-300`}
              style={{ width: `${fitness}%` }}
            />
          </div>
          <div className="text-[10px] text-slate-400 leading-none">{fitnessStatus}</div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="inline-flex items-center gap-1 text-slate-300 font-semibold">
              <Flame className="w-3 h-3 text-sky-400 shrink-0" />
              ขวัญกำลังใจ
            </span>
            <span className="font-mono-num font-extrabold text-white">{morale}%</span>
          </div>
          <div className="h-2 bg-[#060A0F] border border-slate-700/80 rounded-full overflow-hidden p-[1px]">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${moraleBarColor} transition-all duration-300`}
              style={{ width: `${morale}%` }}
            />
          </div>
          <div className="text-[10px] text-slate-400 leading-none">{moraleStatus}</div>
        </div>
      </div>

      {/* Unlocked Traits Showcase on Hero Card */}
      {(() => {
        const unlockedIds = player.unlockedTraitIds ?? [];
        const activeTraits = PLAYER_TRAITS.filter((t) => unlockedIds.includes(t.id));
        return (
          <div className="relative z-10 flex items-center justify-between gap-2 bg-[#080E14]/65 border border-white/10 rounded-xl px-3 py-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
              สกิลติดตัว
            </span>
            {activeTraits.length > 0 ? (
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {activeTraits.map((tr) => (
                  <TraitBadgeEmblem
                    key={tr.id}
                    traitId={tr.id}
                    unlocked
                    size={24}
                    title={`${tr.nameTh} (${tr.nameEn}) — ${tr.effectText}`}
                  />
                ))}
              </div>
            ) : (
              <span className="text-[10px] text-slate-400 truncate">ปลดล็อกได้จากฟอร์ม &amp; ค่าพลัง</span>
            )}
          </div>
        );
      })()}

      {/* Inspect Full Card & Milestones CTA */}
      <button
        type="button"
        onClick={onInspectProfile}
        className="relative z-10 w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 hover:border-emerald-400/60 text-xs font-bold text-emerald-300 hover:text-emerald-200 transition-all cursor-pointer"
      >
        <Sparkles className="w-3.5 h-3.5 shrink-0" />
        <span>โปรไฟล์ &amp; เกียรติประวัติ</span>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
      </button>
    </section>
  );
};

export { OffPitchSceneArt };

export const TrainingPitchArt: React.FC<{ className?: string }> = ({ className = 'h-11' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 360 88"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full rounded-lg border border-emerald-800/60 bg-[#0B2318] block ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`train-sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0C1824" />
          <stop offset="52%" stopColor="#0E291D" />
          <stop offset="100%" stopColor="#123D29" />
        </linearGradient>
      </defs>

      <rect width="360" height="88" fill={`url(#train-sky-${uid})`} />
      {/* Training Floodlights */}
      <rect x="34" y="9" width="22" height="7" rx="1.5" fill="#FDE68A" fillOpacity="0.88" />
      <polygon points="36,16 54,16 108,88 6,88" fill="#FEF3C7" fillOpacity="0.065" />
      <rect x="304" y="9" width="22" height="7" rx="1.5" fill="#FDE68A" fillOpacity="0.88" />
      <polygon points="306,16 324,16 354,88 252,88" fill="#FEF3C7" fillOpacity="0.065" />

      {/* Turf Surface & Mowed Stripes */}
      <rect x="0" y="48" width="360" height="40" fill="#113B28" />
      <polygon points="40,48 92,48 72,88 18,88" fill="rgba(255,255,255,0.035)" />
      <polygon points="150,48 202,48 192,88 138,88" fill="rgba(255,255,255,0.035)" />
      <line x1="0" y1="48" x2="360" y2="48" stroke="rgba(255,255,255,0.26)" strokeWidth="1.2" />

      {/* Agility Ladder & Cones */}
      <g stroke="#F59E0B" strokeWidth="1.6" opacity="0.88">
        <line x1="26" y1="68" x2="112" y2="68" />
        <line x1="26" y1="76" x2="112" y2="76" />
        <line x1="41" y1="68" x2="41" y2="76" />
        <line x1="58" y1="68" x2="58" y2="76" />
        <line x1="75" y1="68" x2="75" y2="76" />
        <line x1="92" y1="68" x2="92" y2="76" />
      </g>
      <polygon points="122,68 133,68 128.5,51 126.5,51" fill="#F59E0B" />
      <polygon points="158,68 169,68 164.5,51 162.5,51" fill="#F59E0B" />
      <polygon points="194,68 205,68 200.5,51 198.5,51" fill="#F59E0B" />

      {/* Shot Trajectory into Target Goal */}
      <path d="M222 68 Q258 20 298 34" fill="none" stroke="#34D399" strokeWidth="2.2" strokeDasharray="4 3" />
      <circle cx="222" cy="68" r="5.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.1" />

      {/* Target Practice Goal */}
      <polyline points="274,72 274,24 338,24 338,72" fill="none" stroke="#F8FAFC" strokeWidth="2.4" />
      <g stroke="rgba(248,250,252,0.22)" strokeWidth="1">
        <line x1="285" y1="24" x2="285" y2="72" />
        <line x1="296" y1="24" x2="296" y2="72" />
        <line x1="307" y1="24" x2="307" y2="72" />
        <line x1="318" y1="24" x2="318" y2="72" />
        <line x1="329" y1="24" x2="329" y2="72" />
        <line x1="274" y1="38" x2="338" y2="38" />
        <line x1="274" y1="54" x2="338" y2="54" />
      </g>
      <circle cx="324" cy="36" r="5.5" fill="none" stroke="#FBBF24" strokeWidth="1.8" />
    </svg>
  );
};
