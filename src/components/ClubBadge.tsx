import React, { useEffect, useId, useRef, useState } from 'react';
import { getClubLogoUrl } from '../data/clubLogos';
import { Club, KitPattern } from '../types/game';

export type CrestShape = 'classic' | 'circle' | 'flat_top' | 'gold_trim' | 'diamond';
export type CrestPattern =
  | 'vertical_stripes'
  | 'horizontal_hoops'
  | 'halves'
  | 'diagonal'
  | 'double_border';
export type CrestSymbol = 'star' | 'football' | 'crown' | 'lightning';

export interface CrestDesign {
  shape: CrestShape;
  pattern: CrestPattern;
  symbol: CrestSymbol;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  monogram: string;
  isNational: boolean;
}

interface CuratedCrestPreset {
  shape: CrestShape;
  pattern: CrestPattern;
  symbol: CrestSymbol;
  primary?: string;
  secondary?: string;
  accent?: string;
  monogram?: string;
}

const CURATED_CREST_PRESETS: Record<string, CuratedCrestPreset> = {
  // Thailand
  tha_t1_bur: {
    shape: 'gold_trim',
    pattern: 'double_border',
    symbol: 'lightning',
    primary: '#001E62',
    secondary: '#FFFFFF',
    accent: '#FACC15',
    monogram: 'BRU',
  },
  tha_t1_mtu: {
    shape: 'classic',
    pattern: 'vertical_stripes',
    symbol: 'star',
    primary: '#DC2626',
    secondary: '#111111',
    accent: '#FACC15',
    monogram: 'MTU',
  },
  tha_t1_bgp: {
    shape: 'diamond',
    pattern: 'diagonal',
    symbol: 'football',
    primary: '#0047AB',
    secondary: '#FFFFFF',
    accent: '#38BDF8',
    monogram: 'BGP',
  },
  tha_t1_prt: {
    shape: 'classic',
    pattern: 'vertical_stripes',
    symbol: 'crown',
    primary: '#EA580C',
    secondary: '#1D4ED8',
    accent: '#FACC15',
    monogram: 'PRT',
  },
  tha_t1_bku: {
    shape: 'flat_top',
    pattern: 'halves',
    symbol: 'lightning',
    primary: '#D91E2A',
    secondary: '#111827',
    accent: '#F8FAFC',
    monogram: 'BU',
  },
  tha_t2_cbr: {
    shape: 'circle',
    pattern: 'horizontal_hoops',
    symbol: 'football',
    primary: '#0284C7',
    secondary: '#FFFFFF',
    accent: '#38BDF8',
    monogram: 'CBR',
  },
  tha_t2_ctb: {
    shape: 'diamond',
    pattern: 'diagonal',
    symbol: 'lightning',
    primary: '#1D4ED8',
    secondary: '#FACC15',
    accent: '#FFFFFF',
    monogram: 'CTB',
  },
  tha_t2_ayu: {
    shape: 'gold_trim',
    pattern: 'double_border',
    symbol: 'crown',
    primary: '#B45309',
    secondary: '#111111',
    accent: '#FDE047',
    monogram: 'AYU',
  },

  // England
  eng_t1_liv: {
    shape: 'gold_trim',
    pattern: 'double_border',
    symbol: 'crown',
    primary: '#C8102E',
    secondary: '#F6EB61',
    accent: '#D4AF37',
    monogram: 'LIV',
  },
  eng_t1_mci: {
    shape: 'circle',
    pattern: 'double_border',
    symbol: 'star',
    primary: '#6CABDD',
    secondary: '#FFFFFF',
    accent: '#FBBF24',
    monogram: 'MCI',
  },
  eng_t1_ars: {
    shape: 'flat_top',
    pattern: 'double_border',
    symbol: 'star',
    primary: '#EF0107',
    secondary: '#FFFFFF',
    accent: '#D4AF37',
    monogram: 'ARS',
  },
  eng_t1_che: {
    shape: 'circle',
    pattern: 'double_border',
    symbol: 'crown',
    primary: '#034694',
    secondary: '#FFFFFF',
    accent: '#FACC15',
    monogram: 'CHE',
  },
  eng_t1_mun: {
    shape: 'gold_trim',
    pattern: 'halves',
    symbol: 'crown',
    primary: '#DA291C',
    secondary: '#FBE122',
    accent: '#111111',
    monogram: 'MUN',
  },
  eng_t1_tot: {
    shape: 'flat_top',
    pattern: 'double_border',
    symbol: 'football',
    primary: '#F8FAFC',
    secondary: '#132257',
    accent: '#38BDF8',
    monogram: 'TOT',
  },
  eng_t1_new: {
    shape: 'classic',
    pattern: 'vertical_stripes',
    symbol: 'crown',
    primary: '#111827',
    secondary: '#FFFFFF',
    accent: '#FACC15',
    monogram: 'NEW',
  },
  eng_t1_avl: {
    shape: 'classic',
    pattern: 'halves',
    symbol: 'star',
    primary: '#670E36',
    secondary: '#95BFE5',
    accent: '#FACC15',
    monogram: 'AVL',
  },

  // Spain
  esp_t1_rma: {
    shape: 'circle',
    pattern: 'diagonal',
    symbol: 'crown',
    primary: '#FFFFFF',
    secondary: '#D4AF37',
    accent: '#1D4ED8',
    monogram: 'RMA',
  },
  esp_t1_fcb: {
    shape: 'gold_trim',
    pattern: 'vertical_stripes',
    symbol: 'football',
    primary: '#004D98',
    secondary: '#A50044',
    accent: '#FACC15',
    monogram: 'BAR',
  },
  esp_t1_atm: {
    shape: 'flat_top',
    pattern: 'vertical_stripes',
    symbol: 'star',
    primary: '#CB3524',
    secondary: '#FFFFFF',
    accent: '#1E3A8A',
    monogram: 'ATM',
  },
  esp_t1_sev: {
    shape: 'classic',
    pattern: 'diagonal',
    symbol: 'football',
    primary: '#FFFFFF',
    secondary: '#D50032',
    accent: '#D4AF37',
    monogram: 'SEV',
  },

  // Germany
  ger_t1_fcb: {
    shape: 'circle',
    pattern: 'diagonal',
    symbol: 'star',
    primary: '#DC052D',
    secondary: '#FFFFFF',
    accent: '#0066B2',
    monogram: 'FCB',
  },
  ger_t1_bvb: {
    shape: 'circle',
    pattern: 'double_border',
    symbol: 'football',
    primary: '#FDE100',
    secondary: '#111111',
    accent: '#FFFFFF',
    monogram: 'BVB',
  },
  ger_t1_b04: {
    shape: 'diamond',
    pattern: 'diagonal',
    symbol: 'lightning',
    primary: '#E32221',
    secondary: '#111111',
    accent: '#FFFFFF',
    monogram: 'B04',
  },

  // Italy & France & Netherlands
  ita_t1_int: {
    shape: 'circle',
    pattern: 'vertical_stripes',
    symbol: 'star',
    primary: '#010E80',
    secondary: '#111111',
    accent: '#D4AF37',
    monogram: 'INT',
  },
  ita_t1_acm: {
    shape: 'classic',
    pattern: 'vertical_stripes',
    symbol: 'star',
    primary: '#FB090B',
    secondary: '#111111',
    accent: '#FFFFFF',
    monogram: 'ACM',
  },
  ita_t1_juv: {
    shape: 'flat_top',
    pattern: 'vertical_stripes',
    symbol: 'star',
    primary: '#111111',
    secondary: '#FFFFFF',
    accent: '#D4AF37',
    monogram: 'JUV',
  },
  ita_t1_rom: {
    shape: 'classic',
    pattern: 'double_border',
    symbol: 'crown',
    primary: '#8E1F2F',
    secondary: '#F0BC42',
    accent: '#FFFFFF',
    monogram: 'ROM',
  },
  fra_t1_psg: {
    shape: 'circle',
    pattern: 'double_border',
    symbol: 'crown',
    primary: '#004170',
    secondary: '#DA291C',
    accent: '#FFFFFF',
    monogram: 'PSG',
  },
  ned_t1_aja: {
    shape: 'circle',
    pattern: 'halves',
    symbol: 'star',
    primary: '#FFFFFF',
    secondary: '#D2122E',
    accent: '#111111',
    monogram: 'AJA',
  },

  // Asia & Middle East & Americas
  sau_t1_hil: {
    shape: 'flat_top',
    pattern: 'double_border',
    symbol: 'crown',
    primary: '#0055A5',
    secondary: '#FFFFFF',
    accent: '#60A5FA',
    monogram: 'HIL',
  },
  sau_t1_nsr: {
    shape: 'circle',
    pattern: 'double_border',
    symbol: 'crown',
    primary: '#FACC15',
    secondary: '#1E3A8A',
    accent: '#FFFFFF',
    monogram: 'NSR',
  },
  sau_t1_itt: {
    shape: 'classic',
    pattern: 'vertical_stripes',
    symbol: 'lightning',
    primary: '#FACC15',
    secondary: '#111111',
    accent: '#FFFFFF',
    monogram: 'ITT',
  },
  jpn_t1_vis: {
    shape: 'diamond',
    pattern: 'double_border',
    symbol: 'crown',
    primary: '#9B002C',
    secondary: '#FFFFFF',
    accent: '#FACC15',
    monogram: 'VIS',
  },
  jpn_t1_yfm: {
    shape: 'classic',
    pattern: 'diagonal',
    symbol: 'star',
    primary: '#004098',
    secondary: '#E60012',
    accent: '#FFFFFF',
    monogram: 'YFM',
  },
  kor_t1_uls: {
    shape: 'diamond',
    pattern: 'vertical_stripes',
    symbol: 'lightning',
    primary: '#0047A0',
    secondary: '#FACC15',
    accent: '#FFFFFF',
    monogram: 'ULS',
  },
  usa_t1_mia: {
    shape: 'circle',
    pattern: 'double_border',
    symbol: 'star',
    primary: '#F7B5CD',
    secondary: '#111111',
    accent: '#FFFFFF',
    monogram: 'MIA',
  },
  usa_t1_laf: {
    shape: 'gold_trim',
    pattern: 'double_border',
    symbol: 'lightning',
    primary: '#111111',
    secondary: '#C39E6D',
    accent: '#FFFFFF',
    monogram: 'LAFC',
  },
  arg_t1_boc: {
    shape: 'classic',
    pattern: 'horizontal_hoops',
    symbol: 'star',
    primary: '#003B7B',
    secondary: '#FACC15',
    accent: '#FFFFFF',
    monogram: 'BOC',
  },
  arg_t1_riv: {
    shape: 'classic',
    pattern: 'diagonal',
    symbol: 'crown',
    primary: '#FFFFFF',
    secondary: '#E2001A',
    accent: '#111111',
    monogram: 'RIV',
  },
  bra_t1_fla: {
    shape: 'flat_top',
    pattern: 'horizontal_hoops',
    symbol: 'star',
    primary: '#C52613',
    secondary: '#111111',
    accent: '#FFFFFF',
    monogram: 'FLA',
  },
};

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68;
}

function mapKitPatternToCrestPattern(kitPattern: KitPattern, seed: number): CrestPattern {
  switch (kitPattern) {
    case 'stripes':
    case 'side_stripes':
      return 'vertical_stripes';
    case 'hoops':
      return 'horizontal_hoops';
    case 'halves':
    case 'checkered':
    case 'raglan':
      return 'halves';
    case 'sash':
    case 'chevron':
      return 'diagonal';
    case 'camo':
    case 'gradient':
      return 'double_border';
    case 'solid':
    default: {
      const solidOptions: CrestPattern[] = ['double_border', 'diagonal', 'halves', 'double_border'];
      return solidOptions[seed % solidOptions.length];
    }
  }
}

export function resolveClubCrestDesign(
  club: Pick<Club, 'id' | 'name' | 'shortCode' | 'primaryColor' | 'secondaryColor' | 'kitPattern' | 'prestige'>
): CrestDesign {
  const isNational = club.id.startsWith('nt_');
  const cleanCode = (club.shortCode || club.name.slice(0, 3)).toUpperCase().slice(0, 4);

  if (isNational) {
    return {
      shape: 'gold_trim',
      pattern: 'double_border',
      symbol: 'star',
      primaryColor: club.primaryColor,
      secondaryColor: club.secondaryColor,
      accentColor: '#FACC15',
      monogram: cleanCode.slice(0, 3),
      isNational: true,
    };
  }

  const preset = CURATED_CREST_PRESETS[club.id];
  if (preset) {
    const primary = preset.primary ?? club.primaryColor;
    const secondary = preset.secondary ?? club.secondaryColor;
    const accent = preset.accent ?? (isLightHex(primary) ? '#0F172A' : '#FACC15');
    return {
      shape: preset.shape,
      pattern: preset.pattern,
      symbol: preset.symbol,
      primaryColor: primary,
      secondaryColor: secondary,
      accentColor: accent,
      monogram: (preset.monogram ?? cleanCode).slice(0, 4),
      isNational: false,
    };
  }

  const seed = hashString(club.id || club.name);
  const eliteShapes: CrestShape[] = ['gold_trim', 'circle', 'classic', 'flat_top', 'diamond'];
  const standardShapes: CrestShape[] = ['classic', 'flat_top', 'circle', 'diamond', 'gold_trim'];
  const shapePool = club.prestige >= 82 ? eliteShapes : standardShapes;
  const shape = shapePool[seed % shapePool.length];

  const pattern = mapKitPatternToCrestPattern(club.kitPattern, seed >>> 3);
  const symbols: CrestSymbol[] = ['star', 'football', 'crown', 'lightning'];
  const symbol =
    club.prestige >= 84 && seed % 2 === 0
      ? 'crown'
      : symbols[(seed >>> 6) % symbols.length];

  const accentColor =
    club.prestige >= 82
      ? '#FACC15'
      : isLightHex(club.primaryColor) && isLightHex(club.secondaryColor)
      ? '#0F172A'
      : '#E2E8F0';

  return {
    shape,
    pattern,
    symbol,
    primaryColor: club.primaryColor,
    secondaryColor: club.secondaryColor,
    accentColor,
    monogram: cleanCode,
    isNational: false,
  };
}

function getShapeGeometry(shape: CrestShape): { outer: string; inner: string; bevel: string } {
  switch (shape) {
    case 'circle':
      return {
        outer: 'M50 6 A44 44 0 1 1 49.99 6 Z',
        inner: 'M50 12.5 A37.5 37.5 0 1 1 49.99 12.5 Z',
        bevel: 'M50 15.5 A34.5 34.5 0 1 1 49.99 15.5 Z',
      };
    case 'flat_top':
      return {
        outer: 'M17 10 H83 L88 16 V52 C88 73 71 87 50 95 C29 87 12 73 12 52 V16 Z',
        inner: 'M20 15 H80 L83 19 V51 C83 69 68 81 50 88.5 C32 81 17 69 17 51 V19 Z',
        bevel: 'M22 18 H78 L80 21 V50 C80 66 66 78 50 85 C34 78 20 66 20 50 V21 Z',
      };
    case 'gold_trim':
      return {
        outer: 'M50 5 L63 11.5 L84 14.5 L88 26 V50 C88 73 70 88 50 95 C30 88 12 73 12 50 V26 L16 14.5 L37 11.5 Z',
        inner: 'M50 11.5 L61 17 L79 19.5 L82 28.5 V49.5 C82 69 67 82 50 88.5 C33 82 18 69 18 49.5 V28.5 L21 19.5 L39 17 Z',
        bevel: 'M50 14.5 L60 19.5 L76 22 L79 29.5 V49 C79 67 65 79 50 85 C35 79 21 67 21 49 V29.5 L24 22 L40 19.5 Z',
      };
    case 'diamond':
      return {
        outer: 'M50 6 L89 31 L77 73 L50 95 L23 73 L11 31 Z',
        inner: 'M50 12.5 L83 33.5 L72.5 69.5 L50 88.5 L27.5 69.5 L17 33.5 Z',
        bevel: 'M50 16 L79.5 35 L70 67.5 L50 84.5 L30 67.5 L20.5 35 Z',
      };
    case 'classic':
    default:
      return {
        outer: 'M50 6 L87 18 V50 C87 73 70 88 50 95 C30 88 13 73 13 50 V18 Z',
        inner: 'M50 11.5 L81.5 22 V49.5 C81.5 69.5 67 82.5 50 88.5 C33 82.5 18.5 69.5 18.5 49.5 V22 Z',
        bevel: 'M50 15 L78.5 24.5 V49 C78.5 67 65 79 50 85 C35 79 21.5 67 21.5 49 V24.5 Z',
      };
  }
}

const SymbolGraphic: React.FC<{
  symbol: CrestSymbol;
  cx: number;
  cy: number;
  scale: number;
  fill: string;
  stroke: string;
}> = ({ symbol, cx, cy, scale, fill, stroke }) => {
  const transform = `translate(${cx}, ${cy}) scale(${scale})`;

  switch (symbol) {
    case 'crown':
      return (
        <g transform={transform}>
          <path
            d="M-11 6 L-13 -5 L-5 1 L0 -8 L5 1 L13 -5 L11 6 Z M-11 8.5 H11 V11 H-11 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'lightning':
      return (
        <g transform={transform}>
          <polygon
            points="2,-11 -9,1 -1,1 -3,11 9,-1 1,-1"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'football':
      return (
        <g transform={transform}>
          <circle cx="0" cy="0" r="9.5" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" />
          <polygon
            points="0,-4.2 4,-1.3 2.5,3.4 -2.5,3.4 -4,-1.3"
            fill="#0F172A"
          />
          <path
            d="M0,-4.2 V-9 M4,-1.3 L8.6,-2.8 M2.5,3.4 L5.4,7.6 M-2.5,3.4 L-5.4,7.6 M-4,-1.3 L-8.6,-2.8"
            stroke="#0F172A"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      );
    case 'star':
    default:
      return (
        <g transform={transform}>
          <polygon
            points="0,-10 2.9,-3.3 10,-2.6 4.6,2.1 6.2,9.1 0,5.4 -6.2,9.1 -4.6,2.1 -10,-2.6 -2.9,-3.3"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </g>
      );
  }
};

interface ClubBadgeProps {
  club: Pick<Club, 'id' | 'name' | 'shortCode' | 'primaryColor' | 'secondaryColor' | 'kitPattern' | 'prestige'>;
  size?: number;
  showCode?: boolean;
  className?: string;
}

const FAILED_CLUB_LOGO_URLS = new Set<string>();

export const ClubBadge: React.FC<ClubBadgeProps> = ({
  club,
  size = 32,
  showCode = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const imgRef = useRef<HTMLImageElement | null>(null);
  const logoUrl = getClubLogoUrl(club.id);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!logoUrl) return;
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        setLoadedUrl(logoUrl);
      } else {
        FAILED_CLUB_LOGO_URLS.add(logoUrl);
        setFailedUrl(logoUrl);
      }
    }
  }, [logoUrl]);

  const shouldShowImg = Boolean(
    logoUrl && !FAILED_CLUB_LOGO_URLS.has(logoUrl) && failedUrl !== logoUrl
  );
  const isImgLoaded = Boolean(shouldShowImg && loadedUrl === logoUrl);
  const isRasterJpg = Boolean(logoUrl && /\.(jpe?g)(\?|$)/i.test(logoUrl));

  const design = resolveClubCrestDesign(club);
  const geom = getShapeGeometry(design.shape);

  const isGoldFrame = design.shape === 'gold_trim' || club.prestige >= 84 || design.isNational;
  const isSilverFrame = !isGoldFrame && club.prestige >= 73;

  const showMonogram = showCode && size >= 28;
  const monogram = design.monogram;
  const monoFontSize =
    monogram.length >= 4 ? 11.5 : monogram.length === 3 ? 13.8 : 15.5;

  const symbolY = design.shape === 'diamond' ? 29 : design.shape === 'circle' ? 27 : 25;
  const bannerY = design.shape === 'diamond' ? 43 : 42;
  const bannerWidth = design.shape === 'diamond' ? 54 : 58;
  const bannerX = (100 - bannerWidth) / 2;

  const symbolFill =
    design.symbol === 'football'
      ? '#FFFFFF'
      : isGoldFrame
      ? '#FDE047'
      : isLightHex(design.primaryColor) && design.pattern === 'double_border'
      ? design.secondaryColor
      : design.accentColor;

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className={`block transition-opacity duration-150 ${
          isImgLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        role={shouldShowImg ? undefined : 'img'}
        aria-hidden={shouldShowImg || undefined}
        aria-label={shouldShowImg ? undefined : `${club.name} crest`}
      >
      <defs>
        <clipPath id={`crest-clip-${uid}`}>
          <path d={geom.inner} />
        </clipPath>
        <linearGradient id={`crest-rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop
            offset="0%"
            stopColor={isGoldFrame ? '#FEF08A' : isSilverFrame ? '#F1F5F9' : '#CBD5E1'}
          />
          <stop
            offset="48%"
            stopColor={isGoldFrame ? '#F59E0B' : isSilverFrame ? '#94A3B8' : '#64748B'}
          />
          <stop
            offset="100%"
            stopColor={isGoldFrame ? '#92400E' : isSilverFrame ? '#475569' : '#334155'}
          />
        </linearGradient>
        <linearGradient id={`crest-gloss-${uid}`} x1="0.1" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="56%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.34" />
        </linearGradient>
        <radialGradient id={`crest-spotlight-${uid}`} cx="50%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
        </radialGradient>
      </defs>

      {/* Outer Metallic Frame */}
      <path
        d={geom.outer}
        fill={`url(#crest-rim-${uid})`}
        stroke="#05090F"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />

      {/* Interior Crest Pattern */}
      <g clipPath={`url(#crest-clip-${uid})`}>
        <rect x="0" y="0" width="100" height="100" fill={design.primaryColor} />

        {design.pattern === 'vertical_stripes' && (
          <g fill={design.secondaryColor}>
            <rect x="20" y="0" width="11.5" height="100" />
            <rect x="44.25" y="0" width="11.5" height="100" />
            <rect x="68.5" y="0" width="11.5" height="100" />
          </g>
        )}

        {design.pattern === 'horizontal_hoops' && (
          <g fill={design.secondaryColor}>
            <rect x="0" y="21" width="100" height="12.5" />
            <rect x="0" y="45" width="100" height="12.5" />
            <rect x="0" y="69" width="100" height="12.5" />
          </g>
        )}

        {design.pattern === 'halves' && (
          <g>
            <rect x="50" y="0" width="50" height="100" fill={design.secondaryColor} />
            <line
              x1="50"
              y1="0"
              x2="50"
              y2="100"
              stroke="rgba(15,23,42,0.28)"
              strokeWidth="1.2"
            />
          </g>
        )}

        {design.pattern === 'diagonal' && (
          <g>
            <polygon
              points="4,76 76,4 98,4 98,26 26,98 4,98"
              fill={design.secondaryColor}
            />
            <line
              x1="4"
              y1="76"
              x2="76"
              y2="4"
              stroke={design.accentColor}
              strokeOpacity="0.55"
              strokeWidth="1.5"
            />
            <line
              x1="26"
              y1="98"
              x2="98"
              y2="26"
              stroke={design.accentColor}
              strokeOpacity="0.55"
              strokeWidth="1.5"
            />
          </g>
        )}

        {design.pattern === 'double_border' && (
          <g>
            <path
              d={geom.bevel}
              fill="none"
              stroke={design.secondaryColor}
              strokeWidth="4.2"
              strokeOpacity="0.92"
            />
            <path
              d="M12 64 H88 V98 H12 Z"
              fill={design.secondaryColor}
              fillOpacity="0.22"
            />
            <line
              x1="12"
              y1="64"
              x2="88"
              y2="64"
              stroke={design.secondaryColor}
              strokeOpacity="0.48"
              strokeWidth="1.4"
            />
          </g>
        )}

        {/* Lighting & Depth Overlays */}
        <rect x="0" y="0" width="100" height="100" fill={`url(#crest-spotlight-${uid})`} />
        <rect x="0" y="0" width="100" height="100" fill={`url(#crest-gloss-${uid})`} />
      </g>

      {/* Inner Metallic Bevel */}
      <path
        d={geom.inner}
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.4"
      />

      {showMonogram ? (
        <>
          {/* Apex Emblem Symbol */}
          <SymbolGraphic
            symbol={design.symbol}
            cx={50}
            cy={symbolY}
            scale={0.72}
            fill={symbolFill}
            stroke="#090D16"
          />

          {/* Center Heraldic Monogram Plate */}
          <g>
            <path
              d={`M${bannerX + 4} ${bannerY} H${bannerX + bannerWidth - 4} L${bannerX + bannerWidth} ${bannerY + 4} V${bannerY + 19} L${bannerX + bannerWidth - 4} ${bannerY + 23} H${bannerX + 4} L${bannerX} ${bannerY + 19} V${bannerY + 4} Z`}
              fill="#091018"
              fillOpacity="0.9"
              stroke={isGoldFrame ? '#F59E0B' : 'rgba(255,255,255,0.38)'}
              strokeWidth="1.5"
            />
            <text
              x="50"
              y={bannerY + 16.5}
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize={monoFontSize}
              fontWeight="900"
              fontFamily="ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
              letterSpacing={monogram.length >= 4 ? '0.2' : '0.9'}
            >
              {monogram}
            </text>
          </g>

          {/* Lower Accent Chevron */}
          <path
            d="M41 75 L50 80.5 L59 75"
            fill="none"
            stroke={isGoldFrame ? '#FDE047' : '#F8FAFC'}
            strokeOpacity="0.82"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        /* Compact Mode (small table / inline icons): Centered high-contrast emblem */
        <SymbolGraphic
          symbol={design.symbol}
          cx={50}
          cy={design.shape === 'diamond' ? 47 : 50}
          scale={1.38}
          fill={symbolFill}
          stroke="#090D16"
        />
      )}
      </svg>

      {shouldShowImg && logoUrl && (
        <img
          ref={imgRef}
          src={logoUrl}
          alt={`${club.name} logo`}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth > 0) {
              setLoadedUrl(logoUrl);
            } else {
              FAILED_CLUB_LOGO_URLS.add(logoUrl);
              setFailedUrl(logoUrl);
            }
          }}
          onError={() => {
            FAILED_CLUB_LOGO_URLS.add(logoUrl);
            setFailedUrl(logoUrl);
          }}
          className={`absolute inset-0 w-full h-full object-contain select-none transition-opacity duration-150 ${
            isRasterJpg ? 'rounded-md' : ''
          } [filter:drop-shadow(0_0_1.5px_rgba(255,255,255,0.32))_drop-shadow(0_2px_5px_rgba(0,0,0,0.55))] ${
            isImgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </span>
  );
};
