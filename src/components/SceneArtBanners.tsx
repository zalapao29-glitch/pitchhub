import React, { useId } from 'react';
import {
  CareerMilestoneDef,
  OffPitchEventCategory,
  OffPitchSceneVariant,
  PostMatchInterview,
} from '../types/game';

interface PreMatchAtmosphereBannerProps {
  homeColor: string;
  awayColor: string;
  isSpotlight?: boolean;
  theme?: 'default' | 'derby';
  className?: string;
}

/**
 * Pure SVG atmospheric stadium tunnel & floodlight banner for matchdays and big matches.
 * Zero external URLs; uses unique gradient IDs via React useId().
 */
export const PreMatchAtmosphereBanner: React.FC<PreMatchAtmosphereBannerProps> = ({
  homeColor,
  awayColor,
  isSpotlight = false,
  theme = 'default',
  className = 'h-24',
}) => {
  const uid = useId().replace(/:/g, '');
  const isDerbyTheme = theme === 'derby';
  const sparkColor = isDerbyTheme ? '#F59E0B' : isSpotlight ? '#FBBF24' : '#34D399';
  const beamCoreColor = isDerbyTheme ? '#FCA5A5' : '#F8FAFC';

  return (
    <svg
      viewBox="0 0 640 120"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full block select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`pm-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isDerbyTheme ? '#24070E' : '#08111B'} />
          <stop offset="50%" stopColor={isDerbyTheme ? '#3B0A16' : '#0D1B28'} />
          <stop offset="100%" stopColor={isDerbyTheme ? '#1D0906' : '#091612'} />
        </linearGradient>
        <radialGradient id={`pm-home-${uid}`} cx="14%" cy="30%" r="52%">
          <stop offset="0%" stopColor={isDerbyTheme ? '#DC2626' : homeColor} stopOpacity={isDerbyTheme ? '0.52' : '0.44'} />
          <stop offset="100%" stopColor={isDerbyTheme ? '#DC2626' : homeColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`pm-away-${uid}`} cx="86%" cy="30%" r="52%">
          <stop offset="0%" stopColor={isDerbyTheme ? '#D97706' : awayColor} stopOpacity={isDerbyTheme ? '0.48' : '0.44'} />
          <stop offset="100%" stopColor={isDerbyTheme ? '#D97706' : awayColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`pm-beam-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={beamCoreColor} stopOpacity={isDerbyTheme ? '0.28' : '0.24'} />
          <stop offset="100%" stopColor={sparkColor} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`pm-turf-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isDerbyTheme ? '#2C1B12' : '#124B30'} stopOpacity="0.88" />
          <stop offset="100%" stopColor={isDerbyTheme ? '#14090B' : '#071B12'} stopOpacity="0.98" />
        </linearGradient>
      </defs>

      <rect width="640" height="120" fill={`url(#pm-bg-${uid})`} />
      <rect width="640" height="120" fill={`url(#pm-home-${uid})`} />
      <rect width="640" height="120" fill={`url(#pm-away-${uid})`} />

      {/* Stadium Roof & Bowl Arc */}
      <path
        d="M-10,58 Q320,14 650,58 L650,82 L-10,82 Z"
        fill={isDerbyTheme ? '#1B070C' : '#0B141E'}
        stroke={isDerbyTheme ? 'rgba(251,191,36,0.32)' : 'rgba(148,163,184,0.18)'}
        strokeWidth="1.2"
      />
      <path d="M-10,42 Q320,4 650,42" fill="none" stroke={sparkColor} strokeOpacity={isDerbyTheme ? '0.4' : '0.22'} strokeWidth="1.5" />

      {/* Floodlight Cones */}
      <rect x="86" y="10" width="28" height="7" rx="2" fill="#F8FAFC" fillOpacity="0.86" />
      <polygon points="88,17 112,17 210,120 12,120" fill={`url(#pm-beam-${uid})`} />
      <rect x="526" y="10" width="28" height="7" rx="2" fill="#F8FAFC" fillOpacity="0.86" />
      <polygon points="528,17 552,17 628,120 430,120" fill={`url(#pm-beam-${uid})`} />

      {/* Illuminated Pitch Turf */}
      <polygon points="0,78 640,78 640,120 0,120" fill={`url(#pm-turf-${uid})`} />
      <line x1="0" y1="78" x2="640" y2="78" stroke={sparkColor} strokeOpacity="0.45" strokeWidth="1.4" />

      {/* Center Tunnel & Halfway Circle */}
      <path
        d="M294,78 V44 C294,28 346,28 346,44 V78 Z"
        fill="#071812"
        stroke={sparkColor}
        strokeOpacity="0.45"
        strokeWidth="1.4"
      />
      <polygon points="300,78 340,78 332,48 308,48" fill={sparkColor} fillOpacity="0.24" />
      <ellipse cx="320" cy="99" rx="74" ry="16" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.3" />
      <line x1="320" y1="78" x2="320" y2="120" stroke="rgba(255,255,255,0.24)" strokeWidth="1.3" />

      {/* Club Color Clash Diagonal Energy Lines */}
      <g opacity="0.55">
        <line x1="150" y1="120" x2="235" y2="62" stroke={homeColor} strokeWidth="2.2" />
        <line x1="490" y1="120" x2="405" y2="62" stroke={awayColor} strokeWidth="2.2" />
      </g>

      {/* Spotlight Starburst Accents for Big Matches */}
      {isSpotlight && (
        <g fill="#FDE68A" opacity="0.65">
          <circle cx="240" cy="30" r="1.6" />
          <circle cx="275" cy="22" r="2.1" />
          <circle cx="365" cy="22" r="2.1" />
          <circle cx="400" cy="30" r="1.6" />
          <polygon points="320,14 323,21 330,22 325,27 326,34 320,30 314,34 315,27 310,22 317,21" />
        </g>
      )}
    </svg>
  );
};

interface LifestyleShopSceneArtProps {
  className?: string;
}

/**
 * Athletic Performance Lab, Cryo Recovery Chamber & Signature Gear Lounge Banner.
 */
export const LifestyleShopSceneArt: React.FC<LifestyleShopSceneArtProps> = ({
  className = 'h-24',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 600 110"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full block select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`shop-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0A1622" />
          <stop offset="55%" stopColor="#0D2228" />
          <stop offset="100%" stopColor="#0A141D" />
        </linearGradient>
        <radialGradient id={`shop-cryo-${uid}`} cx="22%" cy="50%" r="36%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`shop-gold-${uid}`} cx="78%" cy="42%" r="34%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="600" height="110" fill={`url(#shop-bg-${uid})`} />
      <rect width="600" height="110" fill={`url(#shop-cryo-${uid})`} />
      <rect width="600" height="110" fill={`url(#shop-gold-${uid})`} />

      {/* Floor Horizon & Sports Grid Lines */}
      <line x1="0" y1="86" x2="600" y2="86" stroke="rgba(52,211,153,0.28)" strokeWidth="1.2" />
      <g stroke="rgba(148,163,184,0.08)" strokeWidth="1">
        <line x1="60" y1="0" x2="60" y2="86" />
        <line x1="180" y1="0" x2="180" y2="86" />
        <line x1="300" y1="0" x2="300" y2="86" />
        <line x1="420" y1="0" x2="420" y2="86" />
        <line x1="540" y1="0" x2="540" y2="86" />
      </g>

      {/* Left: Cryo Recovery Pod */}
      <g transform="translate(52, 16)">
        <rect x="0" y="6" width="66" height="68" rx="14" fill="#0B1F2E" stroke="#38BDF8" strokeOpacity="0.65" strokeWidth="1.6" />
        <rect x="8" y="14" width="50" height="52" rx="10" fill="#10344A" fillOpacity="0.6" />
        <path d="M18 56 Q33 42 48 56" fill="none" stroke="#7DD3FC" strokeWidth="1.5" strokeOpacity="0.7" />
        <circle cx="33" cy="34" r="10" fill="none" stroke="#38BDF8" strokeWidth="1.4" strokeDasharray="3 2" />
        <rect x="18" y="0" width="30" height="6" rx="2" fill="#38BDF8" fillOpacity="0.8" />
      </g>

      {/* Center: Sports Science & Physio Telemetry Board */}
      <g transform="translate(206, 20)">
        <rect x="0" y="0" width="186" height="62" rx="8" fill="#0B1620" stroke="#34D399" strokeOpacity="0.42" strokeWidth="1.3" />
        <polyline
          points="16,40 42,40 52,24 64,48 76,18 90,42 110,42 122,28 134,40 168,40"
          fill="none"
          stroke="#34D399"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="76" cy="18" r="3" fill="#6EE7B7" />
        <rect x="16" y="10" width="56" height="4" rx="2" fill="#334155" />
        <rect x="16" y="10" width="42" height="4" rx="2" fill="#34D399" />
      </g>

      {/* Right: Illuminated Signature Boot & Trophy Pedestal */}
      <g transform="translate(454, 18)">
        <rect x="14" y="54" width="84" height="14" rx="3" fill="#182430" stroke="#FBBF24" strokeOpacity="0.5" strokeWidth="1.2" />
        <polygon points="24,54 88,54 78,10 34,10" fill="#FBBF24" fillOpacity="0.09" />
        {/* Stylized Speed Boot Silhouette */}
        <path
          d="M32 45 L46 27 L58 31 L78 40 C83 42 84 48 79 50 L31 50 C28 50 28 47 32 45 Z"
          fill="#F59E0B"
          stroke="#FDE68A"
          strokeWidth="1.2"
        />
        <line x1="46" y1="36" x2="66" y2="43" stroke="#0F172A" strokeWidth="1.4" />
        <circle cx="38" cy="52" r="1.8" fill="#FDE68A" />
        <circle cx="52" cy="52" r="1.8" fill="#FDE68A" />
        <circle cx="72" cy="52" r="1.8" fill="#FDE68A" />
      </g>
    </svg>
  );
};

interface PressInterviewSceneArtProps {
  matchTone: PostMatchInterview['matchTone'];
  className?: string;
}

/**
 * Post-Match Press Conference Room, Media Wall & Camera Flash Banner.
 */
export const PressInterviewSceneArt: React.FC<PressInterviewSceneArtProps> = ({
  matchTone,
  className = 'h-24',
}) => {
  const uid = useId().replace(/:/g, '');
  const accent =
    matchTone === 'win_star'
      ? '#FBBF24'
      : matchTone === 'win'
      ? '#34D399'
      : matchTone === 'draw'
      ? '#38BDF8'
      : matchTone === 'loss'
      ? '#FB7185'
      : '#94A3B8';

  return (
    <svg
      viewBox="0 0 560 104"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full block select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`press-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#09131D" />
          <stop offset="50%" stopColor="#101D2B" />
          <stop offset="100%" stopColor="#081018" />
        </linearGradient>
        <radialGradient id={`press-flash-l-${uid}`} cx="20%" cy="28%" r="36%">
          <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`press-flash-r-${uid}`} cx="80%" cy="28%" r="40%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.32" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="560" height="104" fill={`url(#press-bg-${uid})`} />
      <rect width="560" height="104" fill={`url(#press-flash-l-${uid})`} />
      <rect width="560" height="104" fill={`url(#press-flash-r-${uid})`} />

      {/* Sponsor Backdrop Wall Grid */}
      <g stroke="rgba(148,163,184,0.12)" strokeWidth="1">
        <rect x="34" y="14" width="110" height="44" rx="4" fill="rgba(15,23,42,0.45)" />
        <rect x="160" y="14" width="110" height="44" rx="4" fill="rgba(15,23,42,0.45)" />
        <rect x="290" y="14" width="110" height="44" rx="4" fill="rgba(15,23,42,0.45)" />
        <rect x="416" y="14" width="110" height="44" rx="4" fill="rgba(15,23,42,0.45)" />
      </g>

      {/* Diagonal Sports Accent Stripes across Backdrop */}
      <g opacity="0.4">
        <line x1="20" y1="68" x2="72" y2="12" stroke={accent} strokeWidth="2.2" />
        <line x1="488" y1="68" x2="540" y2="12" stroke={accent} strokeWidth="2.2" />
      </g>

      {/* Broadcast Center Crest */}
      <circle cx="280" cy="36" r="14" fill="#0B141E" stroke={accent} strokeWidth="1.6" />
      <polygon points="280,26 289,36 280,46 271,36" fill={accent} fillOpacity="0.85" />

      {/* Press Desk & Microphones */}
      <rect x="64" y="74" width="432" height="30" rx="5" fill="#131F2C" stroke="rgba(148,163,184,0.28)" strokeWidth="1.2" />
      <rect x="150" y="74" width="260" height="4" fill={accent} fillOpacity="0.7" />

      {/* Three Broadcast Microphones */}
      {[225, 280, 335].map((mx, i) => (
        <g key={mx}>
          <path d={`M${mx} 74 L${mx + (i === 0 ? 10 : i === 2 ? -10 : 0)} 56`} stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
          <ellipse
            cx={mx + (i === 0 ? 10 : i === 2 ? -10 : 0)}
            cy="52"
            rx="4.5"
            ry="6.5"
            fill={i === 1 ? accent : '#E2E8F0'}
            stroke="#0F172A"
            strokeWidth="1"
          />
        </g>
      ))}

      {/* Subtle Camera Lens Flares */}
      <g fill="#F8FAFC" opacity="0.72">
        <circle cx="102" cy="28" r="2.2" />
        <circle cx="458" cy="24" r="2.4" />
        <circle cx="382" cy="34" r="1.4" />
      </g>
    </svg>
  );
};

interface MedicalBaySceneArtProps {
  className?: string;
}

/**
 * Sports Medicine & Rehab Suite Banner for Injury Decisions.
 */
export const MedicalBaySceneArt: React.FC<MedicalBaySceneArtProps> = ({
  className = 'h-20',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 560 92"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full block select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`med-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#180D14" />
          <stop offset="55%" stopColor="#121B26" />
          <stop offset="100%" stopColor="#0A141D" />
        </linearGradient>
        <radialGradient id={`med-glow-${uid}`} cx="50%" cy="46%" r="48%">
          <stop offset="0%" stopColor="#FB7185" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FB7185" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="560" height="92" fill={`url(#med-bg-${uid})`} />
      <rect width="560" height="92" fill={`url(#med-glow-${uid})`} />
      <g stroke="rgba(255,255,255,0.06)" strokeWidth="1">
        <line x1="0" y1="46" x2="560" y2="46" />
        <line x1="140" y1="0" x2="140" y2="92" />
        <line x1="280" y1="0" x2="280" y2="92" />
        <line x1="420" y1="0" x2="420" y2="92" />
      </g>
      <polyline
        points="24,52 135,52 156,34 174,68 194,20 214,62 232,52 332,52 348,38 362,62 378,28 394,52 536,52"
        fill="none"
        stroke="#FB7185"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="194" cy="20" r="3.2" fill="#FDA4AF" />
      <circle cx="378" cy="28" r="3.2" fill="#34D399" />
      {/* Medical Cross Emblem */}
      <g transform="translate(280, 46)">
        <circle cx="0" cy="0" r="18" fill="#0F1722" stroke="#FB7185" strokeOpacity="0.7" strokeWidth="1.6" />
        <rect x="-3" y="-9" width="6" height="18" rx="1.5" fill="#FB7185" />
        <rect x="-9" y="-3" width="18" height="6" rx="1.5" fill="#FB7185" />
      </g>
    </svg>
  );
};

interface CareerHonorsHeaderArtProps {
  unlockedCount: number;
  totalCount: number;
  trophies: number;
  className?: string;
}

/**
 * Trophy Room & Career Milestones Header Artwork.
 */
export const CareerHonorsHeaderArt: React.FC<CareerHonorsHeaderArtProps> = ({
  unlockedCount,
  totalCount,
  trophies,
  className = 'h-24',
}) => {
  const uid = useId().replace(/:/g, '');
  const progressRatio = Math.max(0, Math.min(1, unlockedCount / Math.max(1, totalCount)));

  return (
    <svg
      viewBox="0 0 640 108"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full block select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`hon-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1B1609" />
          <stop offset="50%" stopColor="#121A24" />
          <stop offset="100%" stopColor="#0C1714" />
        </linearGradient>
        <radialGradient id={`hon-glow-${uid}`} cx="50%" cy="40%" r="48%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="640" height="108" fill={`url(#hon-bg-${uid})`} />
      <rect width="640" height="108" fill={`url(#hon-glow-${uid})`} />

      {/* Subtle Golden Diagonal Rays */}
      <g opacity="0.16" stroke="#FCD34D" strokeWidth="2">
        <line x1="120" y1="108" x2="220" y2="0" />
        <line x1="520" y1="108" x2="420" y2="0" />
      </g>

      {/* Pedestal & Trophy Silhouette */}
      <g transform="translate(320, 52)">
        <ellipse cx="0" cy="36" rx="76" ry="10" fill="#FBBF24" fillOpacity="0.14" />
        <path
          d="M-16,-24 H16 L12,-2 C10,7 5,11 0,12 C-5,11 -10,7 -12,-2 Z"
          fill={trophies > 0 ? '#FBBF24' : '#334155'}
          stroke="#FDE68A"
          strokeOpacity={trophies > 0 ? 0.9 : 0.35}
          strokeWidth="1.5"
        />
        <path
          d="M-16,-20 C-24,-20 -24,-6 -13,-4 M16,-20 C24,-20 24,-6 13,-4"
          fill="none"
          stroke={trophies > 0 ? '#FDE68A' : '#475569'}
          strokeWidth="2"
        />
        <rect x="-4" y="12" width="8" height="11" fill={trophies > 0 ? '#F59E0B' : '#334155'} />
        <rect x="-14" y="23" width="28" height="7" rx="2" fill={trophies > 0 ? '#D97706' : '#1E293B'} />
      </g>

      {/* Left & Right Laurel Crest Hints */}
      <g stroke="#FBBF24" strokeOpacity={0.25 + progressRatio * 0.45} fill="none" strokeWidth="1.6">
        <path d="M250,74 C228,58 228,30 248,16" />
        <path d="M390,74 C412,58 412,30 392,16" />
        <circle cx="176" cy="48" r="14" strokeOpacity="0.22" strokeDasharray="3 3" />
        <circle cx="464" cy="48" r="14" strokeOpacity="0.22" strokeDasharray="3 3" />
      </g>
    </svg>
  );
};

interface MilestoneEmblemProps {
  def: CareerMilestoneDef;
  unlocked: boolean;
  size?: number;
}

const TONE_PALETTE: Record<
  CareerMilestoneDef['badgeTone'],
  { top: string; bottom: string; stroke: string; glow: string; inner: string }
> = {
  gold: {
    top: '#FDE68A',
    bottom: '#D97706',
    stroke: '#FEF3C7',
    glow: 'rgba(251, 191, 36, 0.42)',
    inner: '#451A03',
  },
  emerald: {
    top: '#6EE7B7',
    bottom: '#059669',
    stroke: '#D1FAE5',
    glow: 'rgba(16, 185, 129, 0.36)',
    inner: '#022C22',
  },
  sky: {
    top: '#7DD3FC',
    bottom: '#0284C7',
    stroke: '#E0F2FE',
    glow: 'rgba(56, 189, 248, 0.36)',
    inner: '#082F49',
  },
  amber: {
    top: '#FCD34D',
    bottom: '#EA580C',
    stroke: '#FEF3C7',
    glow: 'rgba(245, 158, 11, 0.36)',
    inner: '#431407',
  },
  rose: {
    top: '#FDA4AF',
    bottom: '#E11D48',
    stroke: '#FFE4E6',
    glow: 'rgba(244, 63, 94, 0.36)',
    inner: '#4C0519',
  },
};

/**
 * Custom SVG shield/medal crest for Career Milestones & Achievements.
 */
export const MilestoneEmblem: React.FC<MilestoneEmblemProps> = ({
  def,
  unlocked,
  size = 44,
}) => {
  const uid = useId().replace(/:/g, '');
  const palette = TONE_PALETTE[def.badgeTone];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className="shrink-0 select-none"
      style={unlocked ? { filter: `drop-shadow(0 4px 10px ${palette.glow})` } : undefined}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`ms-grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={unlocked ? palette.top : '#334155'} />
          <stop offset="100%" stopColor={unlocked ? palette.bottom : '#1E293B'} />
        </linearGradient>
      </defs>

      {/* Shield Outer Frame */}
      <path
        d="M24 3 L41 9.5 V23 C41 33.5 33.5 41.2 24 45 C14.5 41.2 7 33.5 7 23 V9.5 Z"
        fill={`url(#ms-grad-${uid})`}
        stroke={unlocked ? palette.stroke : '#475569'}
        strokeWidth="1.8"
      />

      {/* Inner Engraved Trim */}
      <path
        d="M24 6.8 L37.2 12 V22.6 C37.2 31 31.4 37.3 24 40.6 C16.6 37.3 10.8 31 10.8 22.6 V12 Z"
        fill={unlocked ? 'rgba(9,15,23,0.34)' : 'rgba(9,15,23,0.62)'}
        stroke={unlocked ? 'rgba(255,255,255,0.38)' : 'rgba(148,163,184,0.18)'}
        strokeWidth="1"
      />

      {/* Category Vector Icon inside Shield */}
      {def.category === 'scoring' && (
        <g fill={unlocked ? '#FFFFFF' : '#64748B'}>
          {/* Strike Flame / Star Crest */}
          <path d="M24 13 C27 17.5 30 20.5 29.8 25.2 C29.6 29 27 31.8 24 32.5 C21 31.8 18.4 29 18.2 25.2 C18 22 19.6 19.6 21.3 18 C21.2 20.5 22.5 21.8 23.8 22 C22.5 18.8 23.2 15.8 24 13 Z" />
          <circle cx="24" cy="26.5" r="2.2" fill={unlocked ? palette.inner : '#1E293B'} />
        </g>
      )}

      {def.category === 'consistency' && (
        <g>
          {/* Precision Star & Ribbon */}
          <polygon
            points="24,13 26.9,19.4 33.8,20.2 28.6,24.8 30,31.6 24,28.1 18,31.6 19.4,24.8 14.2,20.2 21.1,19.4"
            fill={unlocked ? '#FFFFFF' : '#64748B'}
          />
          <path
            d="M17 34 L24 31 L31 34"
            fill="none"
            stroke={unlocked ? '#FFFFFF' : '#64748B'}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )}

      {def.category === 'development' && (
        <g fill="none" stroke={unlocked ? '#FFFFFF' : '#64748B'} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Triple Upward Growth Chevrons */}
          <polyline points="16.5,29.5 24,22.5 31.5,29.5" />
          <polyline points="17.5,22.5 24,16 30.5,22.5" />
          <circle cx="24" cy="33" r="1.8" fill={unlocked ? '#FFFFFF' : '#64748B'} stroke="none" />
        </g>
      )}

      {def.category === 'honors' && (
        <g>
          {/* Champion Cup / Globe Emblem */}
          {def.id === 'globetrotter' ? (
            <g fill="none" stroke={unlocked ? '#FFFFFF' : '#64748B'} strokeWidth="1.7">
              <circle cx="24" cy="23.5" r="8.2" />
              <ellipse cx="24" cy="23.5" rx="3.8" ry="8.2" />
              <line x1="16" y1="23.5" x2="32" y2="23.5" />
            </g>
          ) : (
            <g fill={unlocked ? '#FFFFFF' : '#64748B'}>
              <path d="M18 15 H30 L28.5 22.8 C27.8 25.5 26 27 24 27.4 C22 27 20.2 25.5 19.5 22.8 Z" />
              <rect x="22.7" y="27.4" width="2.6" height="4.2" />
              <rect x="19.5" y="31.4" width="9" height="2.4" rx="1" />
            </g>
          )}
        </g>
      )}

      {/* Subtle Corner Lock Indicator When Locked */}
      {!unlocked && (
        <g transform="translate(31, 30)">
          <circle cx="6" cy="6" r="6.5" fill="#0F172A" stroke="#475569" strokeWidth="1.2" />
          <rect x="3.2" y="5.5" width="5.6" height="4.5" rx="1" fill="#94A3B8" />
          <path d="M4.4 5.5 V4.1 C4.4 3.1 7.6 3.1 7.6 4.1 V5.5" fill="none" stroke="#94A3B8" strokeWidth="1.1" />
        </g>
      )}
    </svg>
  );
};

interface EuropeanNightBannerProps {
  variant?: 'champions_cup' | 'europa_cup';
  className?: string;
}

/**
 * Pure SVG midnight-blue & gold starlight backdrop for UEFA-style European nights.
 */
export const EuropeanNightBanner: React.FC<EuropeanNightBannerProps> = ({
  variant = 'champions_cup',
  className = 'h-32',
}) => {
  const uid = useId().replace(/:/g, '');
  const isChamp = variant === 'champions_cup';
  const topBg = isChamp ? '#050E29' : '#0B1324';
  const midBg = isChamp ? '#0D2259' : '#18243E';
  const accent = isChamp ? '#FBBF24' : '#FB923C';
  const beam = isChamp ? '#60A5FA' : '#F59E0B';

  const starPositions: [number, number, number][] = [
    [320, 26, 7.5],
    [292, 34, 4.5],
    [348, 34, 4.5],
    [276, 56, 4.5],
    [364, 56, 4.5],
    [292, 78, 4.5],
    [348, 78, 4.5],
    [320, 86, 6.0],
    [120, 28, 3.2],
    [185, 50, 2.5],
    [455, 50, 2.5],
    [520, 28, 3.2],
  ];

  return (
    <svg
      viewBox="0 0 640 120"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full block select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`eu-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={topBg} />
          <stop offset="52%" stopColor={midBg} />
          <stop offset="100%" stopColor="#040A1E" />
        </linearGradient>
        <radialGradient id={`eu-halo-${uid}`} cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.24" />
          <stop offset="48%" stopColor={beam} stopOpacity="0.12" />
          <stop offset="100%" stopColor={beam} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`eu-ray-l-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.18" />
          <stop offset="100%" stopColor={beam} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`eu-ray-r-${uid}`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.18" />
          <stop offset="100%" stopColor={beam} stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="640" height="120" fill={`url(#eu-bg-${uid})`} />
      <rect width="640" height="120" fill={`url(#eu-halo-${uid})`} />

      {/* Diagonal European Floodlight Beams */}
      <polygon points="40,0 110,0 320,120 190,120" fill={`url(#eu-ray-l-${uid})`} />
      <polygon points="530,0 600,0 450,120 320,120" fill={`url(#eu-ray-r-${uid})`} />

      {/* Orbital Starball Ring */}
      <circle
        cx="320"
        cy="56"
        r="34"
        fill="none"
        stroke={accent}
        strokeOpacity="0.34"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <circle
        cx="320"
        cy="56"
        r="52"
        fill="none"
        stroke={beam}
        strokeOpacity="0.18"
        strokeWidth="1"
      />

      {/* Crisp Gold/Amber 5-Point Stars */}
      {starPositions.map(([cx, cy, r], idx) => {
        const pts: string[] = [];
        for (let k = 0; k < 10; k++) {
          const rad = k % 2 === 0 ? r : r * 0.44;
          const angle = (-Math.PI / 2) + (k * Math.PI) / 5;
          pts.push(`${(cx + Math.cos(angle) * rad).toFixed(1)},${(cy + Math.sin(angle) * rad).toFixed(1)}`);
        }
        return (
          <polygon
            key={idx}
            points={pts.join(' ')}
            fill={accent}
            fillOpacity={idx < 8 ? 0.78 : 0.42}
          />
        );
      })}

      {/* Horizon Pitch Glow */}
      <line x1="0" y1="106" x2="640" y2="106" stroke={accent} strokeOpacity="0.32" strokeWidth="1.4" />
    </svg>
  );
};

export function resolveOffPitchSceneVariant(
  category?: OffPitchEventCategory,
  sceneVariant?: OffPitchSceneVariant
): OffPitchSceneVariant {
  if (sceneVariant) return sceneVariant;
  switch (category) {
    case 'COACH':
      return 'tactics_room';
    case 'TEAMMATE':
      return 'locker_room';
    case 'FITNESS':
      return 'physio_lab';
    case 'LIFESTYLE':
      return 'nightclub';
    case 'MEDIA':
    case 'FANS':
      return 'press_social';
    default:
      return 'locker_room';
  }
}

export const OffPitchSceneArt: React.FC<{
  category?: OffPitchEventCategory;
  sceneVariant?: OffPitchSceneVariant;
  className?: string;
}> = ({ category = 'TEAMMATE', sceneVariant, className = 'h-12' }) => {
  const uid = useId().replace(/:/g, '');
  const resolvedScene = resolveOffPitchSceneVariant(category, sceneVariant);

  return (
    <svg
      viewBox="0 0 420 112"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full rounded-lg border border-slate-700/60 bg-[#0A1118] block select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {resolvedScene === 'tactics_room' && (
        <>
          <defs>
            <linearGradient id={`tac-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#09151C" />
              <stop offset="55%" stopColor="#0D1D24" />
              <stop offset="100%" stopColor="#081116" />
            </linearGradient>
            <linearGradient id={`tac-beam-${uid}`} x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="420" height="112" fill={`url(#tac-bg-${uid})`} />
          <polygon points="150,0 270,0 326,90 94,90" fill={`url(#tac-beam-${uid})`} />
          {/* Main Tactical Display Wall */}
          <rect x="78" y="12" width="264" height="72" rx="5" fill="#0B2219" stroke="#2B4B3E" strokeWidth="1.5" />
          <rect x="86" y="18" width="184" height="54" rx="3" fill="#0F3323" stroke="#1E5C40" strokeWidth="1" />
          {/* Pitch Markings on Monitor */}
          <line x1="178" y1="18" x2="178" y2="72" stroke="#6EE7B7" strokeOpacity="0.28" strokeWidth="1" />
          <circle cx="178" cy="45" r="13" fill="none" stroke="#6EE7B7" strokeOpacity="0.28" strokeWidth="1" />
          <rect x="86" y="31" width="18" height="28" fill="none" stroke="#6EE7B7" strokeOpacity="0.24" strokeWidth="1" />
          <rect x="252" y="31" width="18" height="28" fill="none" stroke="#6EE7B7" strokeOpacity="0.24" strokeWidth="1" />
          {/* Tactical Formation Nodes & Run Arrows */}
          <circle cx="122" cy="34" r="3.6" fill="#34D399" />
          <circle cx="136" cy="54" r="3.6" fill="#34D399" />
          <circle cx="168" cy="30" r="3.6" fill="#34D399" />
          <circle cx="204" cy="46" r="3.8" fill="#FBBF24" />
          <circle cx="234" cy="33" r="3.4" fill="#F8FAFC" fillOpacity="0.85" />
          <circle cx="236" cy="57" r="3.4" fill="#F8FAFC" fillOpacity="0.85" />
          <path d="M172 30 Q188 22 202 42" fill="none" stroke="#FBBF24" strokeWidth="1.5" strokeDasharray="3 2" />
          <path d="M140 54 Q172 62 200 48" fill="none" stroke="#34D399" strokeWidth="1.4" strokeDasharray="3 2" />
          {/* Video Scrubber Side Panel */}
          <rect x="276" y="18" width="58" height="54" rx="2.5" fill="#0A191F" stroke="#1E3A44" strokeWidth="1" />
          <rect x="281" y="24" width="48" height="6" rx="1.5" fill="#10B981" fillOpacity="0.35" />
          <rect x="281" y="34" width="38" height="4" rx="1" fill="#334155" />
          <rect x="281" y="42" width="44" height="4" rx="1" fill="#334155" />
          <rect x="281" y="50" width="30" height="4" rx="1" fill="#FBBF24" fillOpacity="0.55" />
          <rect x="281" y="61" width="48" height="3" rx="1.5" fill="#1E293B" />
          <rect x="281" y="61" width="29" height="3" rx="1.5" fill="#34D399" />
          {/* Briefing Desk & Coach Silhouette Edge */}
          <rect x="28" y="92" width="364" height="20" rx="3" fill="#0F1822" stroke="#223142" strokeWidth="1" />
          <rect x="172" y="88" width="76" height="5" rx="2" fill="#1E293B" />
          <rect x="196" y="85" width="28" height="3" rx="1" fill="#34D399" fillOpacity="0.6" />
        </>
      )}

      {resolvedScene === 'locker_room' && (
        <>
          <defs>
            <linearGradient id={`loc-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#121E2D" />
              <stop offset="60%" stopColor="#0C1520" />
              <stop offset="100%" stopColor="#080E16" />
            </linearGradient>
            <radialGradient id={`loc-glow-${uid}`} cx="50%" cy="32%" r="48%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="420" height="112" fill={`url(#loc-bg-${uid})`} />
          <rect width="420" height="112" fill={`url(#loc-glow-${uid})`} />
          {/* Ceiling Light Strip */}
          <rect x="44" y="6" width="332" height="3" rx="1.5" fill="#38BDF8" fillOpacity="0.55" />
          {/* Locker Bays */}
          {[32, 98, 164, 230, 296].map((x, idx) => {
            const isHero = idx === 2;
            const jerseyColor = isHero ? '#38BDF8' : idx % 2 === 0 ? '#1E3A5F' : '#26394E';
            return (
              <g key={x}>
                <rect
                  x={x}
                  y="14"
                  width="58"
                  height="74"
                  rx="3"
                  fill={isHero ? '#132436' : '#0F1B27'}
                  stroke={isHero ? '#38BDF8' : '#243547'}
                  strokeWidth={isHero ? 1.5 : 1}
                />
                <rect x={x + 6} y="19" width="46" height="5" rx="1" fill="#1C2C3D" />
                <path
                  d={`M${x + 18} 32 L${x + 29} 27 L${x + 40} 32 L${x + 45} 43 L${x + 38} 46 L${x + 38} 68 H${x + 20} V46 L${x + 13} 43 Z`}
                  fill={jerseyColor}
                  fillOpacity={isHero ? 0.92 : 0.72}
                />
                {isHero && (
                  <rect x={x + 24} y="48" width="10" height="4" rx="1" fill="#FBBF24" fillOpacity="0.85" />
                )}
              </g>
            );
          })}
          {/* Wooden Dressing Bench & Props */}
          <rect x="18" y="88" width="384" height="9" rx="2" fill="#2A2420" stroke="#44382F" strokeWidth="1" />
          <rect x="48" y="97" width="8" height="15" fill="#191614" />
          <rect x="364" y="97" width="8" height="15" fill="#191614" />
          {/* Football & Armband on Bench */}
          <circle cx="322" cy="80" r="8.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.2" />
          <polygon points="322,75.5 326,78.5 324.5,83 319.5,83 318,78.5" fill="#0F172A" />
          <rect x="104" y="84" width="14" height="4" rx="1" fill="#F59E0B" />
        </>
      )}

      {resolvedScene === 'training_pitch' && (
        <>
          <defs>
            <linearGradient id={`tr-sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#09131F" />
              <stop offset="48%" stopColor="#0D221D" />
              <stop offset="100%" stopColor="#123D28" />
            </linearGradient>
            <linearGradient id={`tr-beam-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="420" height="112" fill={`url(#tr-sky-${uid})`} />
          {/* Floodlights */}
          <line x1="52" y1="54" x2="52" y2="14" stroke="#334155" strokeWidth="2.5" />
          <rect x="42" y="10" width="20" height="7" rx="1.5" fill="#E2E8F0" />
          <polygon points="50,17 62,17 175,112 75,112" fill={`url(#tr-beam-${uid})`} />
          <line x1="368" y1="54" x2="368" y2="14" stroke="#334155" strokeWidth="2.5" />
          <rect x="358" y="10" width="20" height="7" rx="1.5" fill="#E2E8F0" />
          {/* Mowed Pitch Stripes */}
          <rect x="0" y="58" width="420" height="54" fill="#103824" />
          {[0, 70, 140, 210, 280, 350].map((sx, idx) => (
            <rect
              key={sx}
              x={sx}
              y="58"
              width="35"
              height="54"
              fill={idx % 2 === 0 ? '#14442C' : '#0E3120'}
              fillOpacity="0.7"
            />
          ))}
          <line x1="0" y1="58" x2="420" y2="58" stroke="#34D399" strokeOpacity="0.45" strokeWidth="1.2" />
          {/* Training Goal Net */}
          <rect x="296" y="34" width="76" height="34" fill="#0B2217" fillOpacity="0.45" stroke="#E2E8F0" strokeWidth="1.8" />
          <line x1="315" y1="34" x2="315" y2="68" stroke="#94A3B8" strokeOpacity="0.3" strokeWidth="0.8" />
          <line x1="334" y1="34" x2="334" y2="68" stroke="#94A3B8" strokeOpacity="0.3" strokeWidth="0.8" />
          <line x1="353" y1="34" x2="353" y2="68" stroke="#94A3B8" strokeOpacity="0.3" strokeWidth="0.8" />
          {/* Cones & Agility Arc */}
          {[96, 134, 172].map((cx) => (
            <polygon key={cx} points={`${cx},94 ${cx - 6},102 ${cx + 6},102`} fill="#F97316" />
          ))}
          <path d="M198 92 Q256 38 326 48" fill="none" stroke="#FBBF24" strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="196" cy="94" r="6" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="328" cy="48" r="4" fill="#FBBF24" />
        </>
      )}

      {resolvedScene === 'nightclub' && (
        <>
          <defs>
            <linearGradient id={`nc-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1A0B2E" />
              <stop offset="55%" stopColor="#100A22" />
              <stop offset="100%" stopColor="#090B16" />
            </linearGradient>
            <linearGradient id={`nc-spot1-${uid}`} x1="0.2" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#E879F9" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#E879F9" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`nc-spot2-${uid}`} x1="0.8" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={`nc-flash-${uid}`} cx="84%" cy="24%" r="22%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="40%" stopColor="#FDE68A" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="420" height="112" fill={`url(#nc-bg-${uid})`} />
          {/* City Skyline Silhouette Behind Lounge Glass */}
          <rect x="24" y="34" width="28" height="58" fill="#171230" />
          <rect x="58" y="22" width="34" height="70" fill="#1B1538" />
          <rect x="98" y="42" width="26" height="50" fill="#15102C" />
          <rect x="266" y="28" width="32" height="64" fill="#1A1336" />
          <rect x="304" y="18" width="38" height="74" fill="#1E173D" />
          <rect x="348" y="38" width="30" height="54" fill="#15102C" />
          {/* Neon Spotlights */}
          <polygon points="75,0 112,0 210,112 122,112" fill={`url(#nc-spot1-${uid})`} />
          <polygon points="310,0 345,0 265,112 185,112" fill={`url(#nc-spot2-${uid})`} />
          {/* VIP Lounge Sofa & Neon Bar Counter */}
          <rect x="22" y="76" width="136" height="36" rx="4" fill="#1D122E" stroke="#581C87" strokeWidth="1" />
          <rect x="32" y="84" width="116" height="4" rx="2" fill="#C084FC" fillOpacity="0.55" />
          <rect x="190" y="74" width="144" height="28" rx="6" fill="#231233" stroke="#7E22CE" strokeOpacity="0.7" strokeWidth="1.2" />
          <rect x="206" y="84" width="112" height="12" rx="3" fill="#3B0764" />
          {/* Cocktail Glasses */}
          <polygon points="236,72 248,72 242,80" fill="#F472B6" fillOpacity="0.85" />
          <line x1="242" y1="80" x2="242" y2="85" stroke="#FBCFE8" strokeWidth="1.2" />
          <polygon points="274,72 286,72 280,80" fill="#FBBF24" fillOpacity="0.85" />
          <line x1="280" y1="80" x2="280" y2="85" stroke="#FDE68A" strokeWidth="1.2" />
          {/* Subtle Paparazzi Camera Flash Glint */}
          <rect width="420" height="112" fill={`url(#nc-flash-${uid})`} />
          <line x1="344" y1="27" x2="364" y2="27" stroke="#FEF3C7" strokeWidth="1.4" strokeOpacity="0.8" />
          <line x1="354" y1="17" x2="354" y2="37" stroke="#FEF3C7" strokeWidth="1.4" strokeOpacity="0.8" />
          <circle cx="354" cy="27" r="2.8" fill="#FFFFFF" />
        </>
      )}

      {resolvedScene === 'press_social' && (
        <>
          <defs>
            <linearGradient id={`pr-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#141824" />
              <stop offset="55%" stopColor="#0E1420" />
              <stop offset="100%" stopColor="#090D16" />
            </linearGradient>
            <radialGradient id={`pr-glow-${uid}`} cx="32%" cy="38%" r="48%">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="420" height="112" fill={`url(#pr-bg-${uid})`} />
          <rect width="420" height="112" fill={`url(#pr-glow-${uid})`} />
          {/* Sponsor Backdrop Grid */}
          {[28, 72, 116, 160, 204].map((bx) => (
            <g key={bx}>
              <rect x={bx} y="16" width="32" height="14" rx="2" fill="#182232" stroke="#263348" strokeWidth="0.8" />
              <rect x={bx} y="38" width="32" height="14" rx="2" fill="#151E2D" stroke="#263348" strokeWidth="0.8" />
            </g>
          ))}
          {/* Press Conference Desk & Microphones */}
          <rect x="26" y="76" width="214" height="36" rx="4" fill="#16202F" stroke="#334155" strokeWidth="1.2" />
          <rect x="26" y="76" width="214" height="5" fill="#F59E0B" fillOpacity="0.65" />
          {[78, 132, 186].map((mx, idx) => (
            <g key={mx}>
              <line x1={mx} y1="76" x2={mx + (idx === 0 ? 4 : idx === 2 ? -4 : 0)} y2="60" stroke="#94A3B8" strokeWidth="2" />
              <ellipse
                cx={mx + (idx === 0 ? 4 : idx === 2 ? -4 : 0)}
                cy="58"
                rx="5"
                ry="6.5"
                fill={idx === 1 ? '#F59E0B' : '#38BDF8'}
              />
            </g>
          ))}
          {/* Floating Social Feed / Viral Cards */}
          <rect x="256" y="14" width="142" height="38" rx="5" fill="#111A27" stroke="#F59E0B" strokeOpacity="0.6" strokeWidth="1.2" />
          <circle cx="272" cy="27" r="6" fill="#F59E0B" fillOpacity="0.85" />
          <rect x="284" y="22" width="66" height="4.5" rx="1.5" fill="#E2E8F0" fillOpacity="0.85" />
          <rect x="284" y="30" width="96" height="3.5" rx="1" fill="#64748B" />
          <rect x="284" y="38" width="46" height="3.5" rx="1" fill="#F43F5E" fillOpacity="0.7" />

          <rect x="268" y="60" width="134" height="38" rx="5" fill="#111A27" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="284" cy="73" r="6" fill="#38BDF8" fillOpacity="0.85" />
          <rect x="296" y="68" width="58" height="4.5" rx="1.5" fill="#E2E8F0" fillOpacity="0.85" />
          <rect x="296" y="76" width="90" height="3.5" rx="1" fill="#64748B" />
          <rect x="296" y="84" width="52" height="3.5" rx="1" fill="#34D399" fillOpacity="0.7" />
        </>
      )}

      {resolvedScene === 'physio_lab' && (
        <>
          <defs>
            <linearGradient id={`ph-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#091620" />
              <stop offset="55%" stopColor="#0D1D29" />
              <stop offset="100%" stopColor="#071018" />
            </linearGradient>
            <radialGradient id={`ph-cryo-${uid}`} cx="20%" cy="52%" r="36%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="420" height="112" fill={`url(#ph-bg-${uid})`} />
          <rect width="420" height="112" fill={`url(#ph-cryo-${uid})`} />
          {/* Cryo Recovery Chamber */}
          <rect x="28" y="14" width="66" height="84" rx="10" fill="#0B2230" stroke="#22D3EE" strokeOpacity="0.65" strokeWidth="1.5" />
          <rect x="38" y="22" width="46" height="68" rx="6" fill="#0F3347" fillOpacity="0.75" stroke="#67E8F9" strokeOpacity="0.35" strokeWidth="1" />
          <line x1="46" y1="36" x2="76" y2="36" stroke="#67E8F9" strokeOpacity="0.4" strokeWidth="1.2" />
          <line x1="46" y1="54" x2="76" y2="54" stroke="#67E8F9" strokeOpacity="0.4" strokeWidth="1.2" />
          <line x1="46" y1="72" x2="76" y2="72" stroke="#67E8F9" strokeOpacity="0.4" strokeWidth="1.2" />
          {/* Sports Science Biometric Telemetry Screen */}
          <rect x="118" y="16" width="152" height="54" rx="4" fill="#0B1822" stroke="#284257" strokeWidth="1.2" />
          <line x1="126" y1="46" x2="262" y2="46" stroke="#1E3446" strokeWidth="1" />
          <polyline
            points="126,46 146,46 154,30 162,56 170,22 178,52 186,46 210,46 218,35 225,52 232,46 262,46"
            fill="none"
            stroke="#FB7185"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="126" y="23" width="44" height="4" rx="1.5" fill="#22D3EE" fillOpacity="0.7" />
          <rect x="228" y="23" width="32" height="4" rx="1.5" fill="#34D399" fillOpacity="0.75" />
          {/* Treatment Physio Table */}
          <rect x="132" y="84" width="246" height="10" rx="4" fill="#1E293B" stroke="#334155" strokeWidth="1" />
          <rect x="132" y="80" width="44" height="6" rx="3" fill="#334155" />
          <rect x="164" y="94" width="8" height="18" fill="#16202C" />
          <rect x="336" y="94" width="8" height="18" fill="#16202C" />
          {/* Medical Cross Accent */}
          <rect x="318" y="24" width="48" height="40" rx="5" fill="#111C28" stroke="#FB7185" strokeOpacity="0.45" strokeWidth="1.2" />
          <rect x="338" y="33" width="8" height="22" rx="1.5" fill="#FB7185" />
          <rect x="331" y="40" width="22" height="8" rx="1.5" fill="#FB7185" />
        </>
      )}
    </svg>
  );
};
