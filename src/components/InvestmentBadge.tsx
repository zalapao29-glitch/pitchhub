import React, { useId } from 'react';
import { InvestmentCategoryId } from '../types/game';

export interface InvestmentCategoryTheme {
  accentHex: string;
  secondaryHex: string;
  bgTintHex: string;
  cardGradientClass: string;
  cardBorderClass: string;
  cardHoverBorderClass: string;
  titleAccentClass: string;
  subtleSurfaceClass: string;
  riskDots: number; // 1..5
  riskBarClass: string;
}

export const INVESTMENT_VISUAL_THEME: Record<InvestmentCategoryId, InvestmentCategoryTheme> = {
  luxury_watches: {
    accentHex: '#FBBF24',
    secondaryHex: '#78350F',
    bgTintHex: '#1F1507',
    cardGradientClass: 'bg-gradient-to-br from-amber-950/30 via-[#0B131C] to-[#0B131C]',
    cardBorderClass: 'border-amber-500/30',
    cardHoverBorderClass: 'hover:border-amber-400/55',
    titleAccentClass: 'text-amber-300',
    subtleSurfaceClass: 'bg-amber-950/20',
    riskDots: 3,
    riskBarClass: 'bg-amber-400',
  },
  hospitality: {
    accentHex: '#FB923C',
    secondaryHex: '#7C2D12',
    bgTintHex: '#1F1108',
    cardGradientClass: 'bg-gradient-to-br from-orange-950/30 via-[#0B131C] to-[#0B131C]',
    cardBorderClass: 'border-orange-500/30',
    cardHoverBorderClass: 'hover:border-orange-400/55',
    titleAccentClass: 'text-orange-300',
    subtleSurfaceClass: 'bg-orange-950/20',
    riskDots: 2,
    riskBarClass: 'bg-orange-400',
  },
  tech_startup: {
    accentHex: '#38BDF8',
    secondaryHex: '#0C4A6E',
    bgTintHex: '#071724',
    cardGradientClass: 'bg-gradient-to-br from-sky-950/35 via-[#0B131C] to-[#0B131C]',
    cardBorderClass: 'border-sky-500/30',
    cardHoverBorderClass: 'hover:border-sky-400/55',
    titleAccentClass: 'text-sky-300',
    subtleSurfaceClass: 'bg-sky-950/20',
    riskDots: 4,
    riskBarClass: 'bg-sky-400',
  },
  crypto: {
    accentHex: '#A78BFA',
    secondaryHex: '#4C1D95',
    bgTintHex: '#140B26',
    cardGradientClass: 'bg-gradient-to-br from-violet-950/35 via-[#0B131C] to-[#0B131C]',
    cardBorderClass: 'border-violet-500/35',
    cardHoverBorderClass: 'hover:border-violet-400/60',
    titleAccentClass: 'text-violet-300',
    subtleSurfaceClass: 'bg-violet-950/25',
    riskDots: 5,
    riskBarClass: 'bg-violet-400',
  },
  real_estate: {
    accentHex: '#34D399',
    secondaryHex: '#064E3B',
    bgTintHex: '#071B15',
    cardGradientClass: 'bg-gradient-to-br from-emerald-950/30 via-[#0B131C] to-[#0B131C]',
    cardBorderClass: 'border-emerald-500/30',
    cardHoverBorderClass: 'hover:border-emerald-400/55',
    titleAccentClass: 'text-emerald-300',
    subtleSurfaceClass: 'bg-emerald-950/20',
    riskDots: 1,
    riskBarClass: 'bg-emerald-400',
  },
};

interface InvestmentBadgeProps {
  categoryId: InvestmentCategoryId;
  holdingName?: string;
  size?: number;
  className?: string;
}

function resolveAssetVariant(categoryId: InvestmentCategoryId, holdingName?: string): string {
  const n = (holdingName || '').toLowerCase();
  if (categoryId === 'luxury_watches') {
    if (n.includes('diver')) return 'diver';
    if (n.includes('สตั๊ด') || n.includes('boot')) return 'golden_boot';
    if (n.includes('tourbillon') || n.includes('skeleton')) return 'tourbillon';
    return 'chronograph';
  }
  if (categoryId === 'hospitality') {
    if (n.includes('รูฟท็อป') || n.includes('rooftop')) return 'rooftop';
    if (n.includes('cafe') || n.includes('คาเฟ่')) return 'cafe';
    if (n.includes('วีไอพี') || n.includes('vip')) return 'vip_lounge';
    return 'bistro';
  }
  if (categoryId === 'tech_startup') {
    if (n.includes('wearable') || n.includes('recovery')) return 'wearable';
    if (n.includes('creator') || n.includes('commerce')) return 'creator';
    if (n.includes('โภชนาการ') || n.includes('แอป')) return 'nutrition';
    return 'ai_tactics';
  }
  if (categoryId === 'crypto') {
    if (n.includes('fan token')) return 'fan_token';
    if (n.includes('defi') || n.includes('bluechip')) return 'defi';
    if (n.includes('meme') || n.includes('rocket')) return 'meme_rocket';
    return 'layer2';
  }
  // real_estate
  if (n.includes('สเตเดียม') || n.includes('อพาร์ตเมนต์')) return 'stadium_apt';
  if (n.includes('พูลวิลล่า') || n.includes('วิลล่า')) return 'pool_villa';
  if (n.includes('สวีท') || n.includes('เซอร์วิส')) return 'service_suite';
  return 'condo';
}

export const InvestmentBadge: React.FC<InvestmentBadgeProps> = ({
  categoryId,
  holdingName,
  size = 44,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const theme = INVESTMENT_VISUAL_THEME[categoryId];
  const variant = resolveAssetVariant(categoryId, holdingName);

  const bgGradId = `inv_bg_${uid}`;
  const glowGradId = `inv_glow_${uid}`;
  const rimGradId = `inv_rim_${uid}`;
  const metalGradId = `inv_metal_${uid}`;

  const renderArtwork = () => {
    switch (categoryId) {
      case 'luxury_watches': {
        if (variant === 'golden_boot') {
          return (
            <g>
              {/* Display Plinth */}
              <rect x="14" y="45" width="36" height="5" rx="2" fill="#451A03" stroke="#FBBF24" strokeWidth="1.2" />
              {/* Golden Collector Boot */}
              <path
                d="M17 41 L18 26 L25 25 L29 31 L42 34 C46 35 48 38 46 41 Z"
                fill={`url(#${metalGradId})`}
                stroke="#FEF3C7"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              {/* Studs */}
              <rect x="20" y="41" width="3" height="3" rx="0.8" fill="#FDE68A" />
              <rect x="27" y="41" width="3" height="3" rx="0.8" fill="#FDE68A" />
              <rect x="38" y="41" width="3" height="3" rx="0.8" fill="#FDE68A" />
              <rect x="43" y="41" width="2.5" height="3" rx="0.8" fill="#FDE68A" />
              {/* Signature Swash */}
              <path d="M22 20 C27 15, 34 22, 41 16" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            </g>
          );
        }
        if (variant === 'tourbillon') {
          return (
            <g>
              <rect x="25" y="10" width="14" height="7" rx="2" fill="#92400E" />
              <rect x="25" y="47" width="14" height="7" rx="2" fill="#92400E" />
              <circle cx="32" cy="32" r="16" fill="#0D0A05" stroke={`url(#${metalGradId})`} strokeWidth="2.8" />
              {/* Skeleton bridge & tourbillon gears */}
              <circle cx="32" cy="32" r="11" fill="none" stroke="#F59E0B" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 2" />
              <circle cx="27" cy="28" r="4" fill="none" stroke="#FBBF24" strokeWidth="1.4" />
              <circle cx="37" cy="35" r="5" fill="none" stroke="#FDE68A" strokeWidth="1.4" />
              <circle cx="37" cy="35" r="1.6" fill="#F43F5E" />
              <line x1="32" y1="32" x2="32" y2="21" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
              <line x1="32" y1="32" x2="40" y2="32" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="32" cy="32" r="2" fill="#FEF3C7" />
            </g>
          );
        }
        if (variant === 'diver') {
          return (
            <g>
              <rect x="24" y="10" width="16" height="7" rx="2" fill="#78350F" />
              <rect x="24" y="47" width="16" height="7" rx="2" fill="#78350F" />
              <circle cx="32" cy="32" r="16.5" fill="#1C1408" stroke={`url(#${metalGradId})`} strokeWidth="3.2" />
              {/* Diver Bezel Pearl */}
              <polygon points="32,16.5 34,20 30,20" fill="#34D399" />
              <circle cx="32" cy="32" r="11" fill="#0B1922" stroke="#FBBF24" strokeOpacity="0.45" strokeWidth="1" />
              {/* Wave pattern */}
              <path d="M23 34 Q27.5 31 32 34 T41 34" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="1.3" fill="none" />
              <line x1="32" y1="32" x2="26" y2="25" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="32" y1="32" x2="40" y2="28" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
              <circle cx="32" cy="32" r="2" fill="#FDE68A" />
            </g>
          );
        }
        // Chronograph Default
        return (
          <g>
            {/* Strap Lugs */}
            <rect x="25" y="10" width="14" height="7" rx="2" fill="#78350F" stroke="#FBBF24" strokeOpacity="0.4" strokeWidth="1" />
            <rect x="25" y="47" width="14" height="7" rx="2" fill="#78350F" stroke="#FBBF24" strokeOpacity="0.4" strokeWidth="1" />
            {/* Crown & Pushers */}
            <rect x="48" y="29" width="4" height="6" rx="1" fill="#FBBF24" />
            <rect x="46" y="22" width="3" height="4" rx="1" fill="#FDE68A" />
            <rect x="46" y="38" width="3" height="4" rx="1" fill="#FDE68A" />
            {/* Case */}
            <circle cx="32" cy="32" r="16" fill="#0E0B06" stroke={`url(#${metalGradId})`} strokeWidth="2.8" />
            <circle cx="32" cy="32" r="12.5" fill="#181209" stroke="#FDE68A" strokeOpacity="0.25" strokeWidth="0.9" />
            {/* Chronograph Subdials */}
            <circle cx="27" cy="32" r="3" fill="#0B0906" stroke="#FBBF24" strokeOpacity="0.6" strokeWidth="0.9" />
            <circle cx="37" cy="32" r="3" fill="#0B0906" stroke="#FBBF24" strokeOpacity="0.6" strokeWidth="0.9" />
            <circle cx="32" cy="37.5" r="2.6" fill="#0B0906" stroke="#FBBF24" strokeOpacity="0.6" strokeWidth="0.9" />
            {/* Hands */}
            <line x1="32" y1="32" x2="32" y2="22" stroke="#FEF3C7" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="32" y1="32" x2="39" y2="27" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="32" cy="32" r="2" fill="#FEF3C7" />
          </g>
        );
      }

      case 'hospitality': {
        if (variant === 'rooftop') {
          return (
            <g>
              {/* Distant Skyline */}
              <rect x="13" y="32" width="7" height="17" rx="1" fill="#431407" />
              <rect x="44" y="29" width="7" height="20" rx="1" fill="#431407" />
              <rect x="22" y="36" width="5" height="13" rx="1" fill="#7C2D12" fillOpacity="0.6" />
              {/* Cocktail Coupe */}
              <path d="M21 23 L43 23 C43 32, 37 36, 32 36 C27 36, 21 32, 21 23 Z" fill={`url(#${metalGradId})`} fillOpacity="0.85" stroke="#FED7AA" strokeWidth="1.6" />
              <line x1="32" y1="36" x2="32" y2="47" stroke="#FED7AA" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="25" y1="47" x2="39" y2="47" stroke="#FB923C" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="40" cy="22" r="4" fill="#FACC15" stroke="#7C2D12" strokeWidth="1" />
            </g>
          );
        }
        if (variant === 'cafe') {
          return (
            <g>
              {/* Steam */}
              <path d="M25 22 C23 18, 27 16, 25 12" stroke="#FED7AA" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              <path d="M33 21 C31 17, 35 15, 33 11" stroke="#FB923C" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              {/* Cup */}
              <path d="M18 26 L42 26 L39 42 C38.5 45, 35.5 47, 30 47 C24.5 47, 21.5 45, 21 42 Z" fill={`url(#${metalGradId})`} stroke="#FED7AA" strokeWidth="1.6" />
              <path d="M41.5 29 C46 29, 47 36, 40.5 38" stroke="#FED7AA" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              {/* Saucer */}
              <path d="M14 48 L46 48" stroke="#FB923C" strokeWidth="2.6" strokeLinecap="round" />
              <ellipse cx="30" cy="26" rx="11.5" ry="2.2" fill="#431407" stroke="#FED7AA" strokeWidth="1" />
            </g>
          );
        }
        if (variant === 'vip_lounge') {
          return (
            <g>
              {/* Neon Arch */}
              <path d="M15 47 V27 C15 17, 49 17, 49 27 V47" fill="#2A1205" stroke="#FB923C" strokeWidth="2" />
              {/* Crown Star */}
              <polygon points="32,20 34,25 39,25 35,28 36.5,33 32,30 27.5,33 29,28 25,25 30,25" fill="#FDE68A" />
              {/* VIP Sofa / Booth */}
              <rect x="20" y="38" width="24" height="8" rx="3" fill={`url(#${metalGradId})`} stroke="#FED7AA" strokeWidth="1.4" />
              <line x1="15" y1="47" x2="49" y2="47" stroke="#FED7AA" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          );
        }
        // Bistro Cloche Default
        return (
          <g>
            {/* Rising Aroma */}
            <path d="M26 20 C24 16, 28 14, 26 11" stroke="#FED7AA" strokeOpacity="0.8" strokeWidth="1.7" strokeLinecap="round" fill="none" />
            <path d="M38 20 C36 16, 40 14, 38 11" stroke="#FB923C" strokeOpacity="0.85" strokeWidth="1.7" strokeLinecap="round" fill="none" />
            {/* Top Knob */}
            <circle cx="32" cy="22" r="3" fill="#FDE68A" stroke="#7C2D12" strokeWidth="1" />
            {/* Cloche Dome */}
            <path
              d="M15 42 C15 28, 22 24, 32 24 C42 24, 49 28, 49 42 Z"
              fill={`url(#${metalGradId})`}
              stroke="#FED7AA"
              strokeWidth="1.6"
            />
            {/* Highlight arc */}
            <path d="M22 33 C24 28.5, 29 27, 34 27.5" stroke="#FFF7ED" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" fill="none" />
            {/* Platter */}
            <rect x="12" y="42" width="40" height="4.5" rx="2.2" fill="#FED7AA" />
            <rect x="17" y="47" width="30" height="2.5" rx="1.2" fill="#9A3412" />
          </g>
        );
      }

      case 'tech_startup': {
        if (variant === 'wearable') {
          return (
            <g>
              {/* Smart Biometric Ring */}
              <circle cx="32" cy="32" r="15" fill="none" stroke={`url(#${metalGradId})`} strokeWidth="5.5" />
              <circle cx="32" cy="32" r="15" fill="none" stroke="#E0F2FE" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="18 22" />
              {/* Pulse Waveform */}
              <path
                d="M20 33 L26 33 L29 24 L33 40 L36 30 L39 33 L44 33"
                stroke="#34D399"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </g>
          );
        }
        if (variant === 'creator') {
          return (
            <g>
              {/* Isometric Growth Bars + Orbit */}
              <rect x="16" y="34" width="7" height="14" rx="2" fill="#0369A1" stroke="#7DD3FC" strokeWidth="1.2" />
              <rect x="28" y="26" width="7" height="22" rx="2" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.2" />
              <rect x="40" y="16" width="7" height="32" rx="2" fill={`url(#${metalGradId})`} stroke="#E0F2FE" strokeWidth="1.3" />
              <path d="M16 28 L29 20 L43 12" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <circle cx="43" cy="12" r="2.8" fill="#FEF3C7" />
            </g>
          );
        }
        if (variant === 'nutrition') {
          return (
            <g>
              <polygon
                points="32,12 49,22 49,42 32,52 15,42 15,22"
                fill="#082F49"
                stroke={`url(#${metalGradId})`}
                strokeWidth="2.2"
              />
              <path d="M32 20 C40 24, 41 36, 32 43 C23 36, 24 24, 32 20 Z" fill="#38BDF8" fillOpacity="0.35" stroke="#BAE6FD" strokeWidth="1.6" />
              <path d="M32 24 V40 M27 32 H37" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          );
        }
        // AI Tactical Pitch / Silicon Die Default
        return (
          <g>
            {/* Silicon Pins */}
            <path d="M23 12 V17 M32 12 V17 M41 12 V17 M23 47 V52 M32 47 V52 M41 47 V52 M12 23 H17 M12 32 H17 M12 41 H17 M47 23 H52 M47 32 H52 M47 41 H52" stroke="#38BDF8" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
            {/* Chip Body */}
            <rect x="17" y="17" width="30" height="30" rx="6" fill="#082032" stroke={`url(#${metalGradId})`} strokeWidth="2.2" />
            {/* Tactical Trajectory & Nodes */}
            <path d="M23 39 Q31 23 41 25" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <circle cx="23" cy="39" r="2.8" fill="#E0F2FE" />
            <circle cx="32" cy="28" r="2.4" fill="#34D399" />
            <circle cx="41" cy="25" r="3" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.2" />
          </g>
        );
      }

      case 'crypto': {
        if (variant === 'meme_rocket') {
          return (
            <g>
              {/* Orbit Ring */}
              <ellipse cx="32" cy="36" rx="18" ry="7" transform="rotate(-24 32 36)" fill="none" stroke="#C4B5FD" strokeOpacity="0.5" strokeWidth="1.6" />
              {/* Rocket */}
              <path d="M32 13 C39 20, 41 30, 38 40 L26 40 C23 30, 25 20, 32 13 Z" fill={`url(#${metalGradId})`} stroke="#EDE9FE" strokeWidth="1.5" />
              <circle cx="32" cy="27" r="3.8" fill="#1E1B4B" stroke="#DDD6FE" strokeWidth="1.4" />
              {/* Flame */}
              <polygon points="28,41 36,41 32,51" fill="#FBBF24" />
              <polygon points="26,35 21,41 26,40" fill="#7C3AED" />
              <polygon points="38,35 43,41 38,40" fill="#7C3AED" />
            </g>
          );
        }
        if (variant === 'fan_token') {
          return (
            <g>
              {/* Back Coin */}
              <circle cx="38" cy="27" r="12" fill="#3B0764" stroke="#A78BFA" strokeWidth="1.8" />
              {/* Front Shield Coin */}
              <circle cx="27" cy="34" r="14" fill="#1E1038" stroke={`url(#${metalGradId})`} strokeWidth="2.2" />
              <path d="M27 25 L34 28 V34 C34 38, 30.5 41.5, 27 43 C23.5 41.5, 20 38, 20 34 V28 Z" fill="#A78BFA" fillOpacity="0.32" stroke="#EDE9FE" strokeWidth="1.5" />
              <polygon points="27,29 29,33 25,33" fill="#FDE68A" />
            </g>
          );
        }
        if (variant === 'defi') {
          return (
            <g>
              {/* Liquidity Crystal */}
              <polygon points="32,12 46,32 32,52 18,32" fill="#2E1065" stroke={`url(#${metalGradId})`} strokeWidth="2" />
              <polygon points="32,12 46,32 32,36 18,32" fill="#A78BFA" fillOpacity="0.45" />
              <line x1="32" y1="12" x2="32" y2="52" stroke="#EDE9FE" strokeOpacity="0.65" strokeWidth="1.3" />
              <circle cx="16" cy="20" r="2" fill="#34D399" />
              <circle cx="48" cy="44" r="2" fill="#34D399" />
            </g>
          );
        }
        // Layer-2 Faceted Hex Token Default
        return (
          <g>
            {/* Outer Orbital Ring */}
            <circle cx="32" cy="32" r="19" fill="none" stroke="#A78BFA" strokeOpacity="0.32" strokeWidth="1.2" strokeDasharray="6 4" />
            {/* Hexagon Token */}
            <polygon
              points="32,14 47,23 47,41 32,50 17,41 17,23"
              fill="#1E103A"
              stroke={`url(#${metalGradId})`}
              strokeWidth="2.4"
            />
            <polygon points="32,19 42,25 42,39 32,45 22,39 22,25" fill="#7C3AED" fillOpacity="0.32" />
            {/* Candlestick Bars */}
            <line x1="26" y1="27" x2="26" y2="39" stroke="#F43F5E" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="32" y1="23" x2="32" y2="37" stroke="#34D399" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="38" y1="21" x2="38" y2="34" stroke="#EDE9FE" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      }

      case 'real_estate':
      default: {
        if (variant === 'pool_villa') {
          return (
            <g>
              {/* Modern Cantilever Roof */}
              <polygon points="14,27 49,23 49,27 14,31" fill="#A7F3D0" />
              {/* Glass Villa Body */}
              <rect x="18" y="29" width="27" height="12" rx="1.5" fill="#064E3B" stroke="#34D399" strokeWidth="1.6" />
              <rect x="22" y="31" width="9" height="8" fill="#6EE7B7" fillOpacity="0.45" />
              <rect x="34" y="31" width="8" height="8" fill="#FDE68A" fillOpacity="0.4" />
              {/* Infinity Pool */}
              <rect x="13" y="42" width="38" height="7" rx="2.5" fill="#0284C7" stroke="#7DD3FC" strokeWidth="1.2" />
              <path d="M18 45.5 Q25 44 32 45.5 T46 45.5" stroke="#BAE6FD" strokeWidth="1.2" fill="none" />
            </g>
          );
        }
        if (variant === 'stadium_apt') {
          return (
            <g>
              {/* Stadium Arc Behind */}
              <path d="M13 31 Q32 16 51 31" fill="none" stroke="#34D399" strokeOpacity="0.55" strokeWidth="2" />
              {/* Left & Right Blocks */}
              <rect x="15" y="27" width="14" height="22" rx="2" fill="#064E3B" stroke="#6EE7B7" strokeWidth="1.5" />
              <rect x="35" y="23" width="14" height="26" rx="2" fill={`url(#${metalGradId})`} stroke="#A7F3D0" strokeWidth="1.5" />
              {/* Lit Windows */}
              <rect x="19" y="31" width="6" height="3" rx="0.6" fill="#FDE68A" />
              <rect x="19" y="37" width="6" height="3" rx="0.6" fill="#A7F3D0" />
              <rect x="39" y="28" width="6" height="3" rx="0.6" fill="#FDE68A" />
              <rect x="39" y="34" width="6" height="3" rx="0.6" fill="#FDE68A" />
              <rect x="39" y="40" width="6" height="3" rx="0.6" fill="#A7F3D0" />
              <line x1="12" y1="49" x2="52" y2="49" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
            </g>
          );
        }
        if (variant === 'service_suite') {
          return (
            <g>
              {/* Boutique Crown Building */}
              <rect x="17" y="18" width="30" height="31" rx="3" fill="#064E3B" stroke={`url(#${metalGradId})`} strokeWidth="2" />
              <rect x="23" y="13" width="18" height="5" rx="1.5" fill="#34D399" />
              <rect x="22" y="23" width="5" height="5" rx="1" fill="#FDE68A" />
              <rect x="30" y="23" width="5" height="5" rx="1" fill="#A7F3D0" />
              <rect x="37" y="23" width="5" height="5" rx="1" fill="#FDE68A" />
              <rect x="22" y="31" width="5" height="5" rx="1" fill="#A7F3D0" />
              <rect x="37" y="31" width="5" height="5" rx="1" fill="#FDE68A" />
              {/* Grand Arch Door */}
              <path d="M27 49 V41 C27 38, 37 38, 37 41 V49 Z" fill="#FDE68A" fillOpacity="0.85" />
            </g>
          );
        }
        // Condo Tower Default
        return (
          <g>
            {/* Secondary Wing */}
            <rect x="14" y="28" width="13" height="21" rx="2" fill="#064E3B" stroke="#34D399" strokeOpacity="0.65" strokeWidth="1.4" />
            {/* Main Residential Tower */}
            <rect x="25" y="15" width="23" height="34" rx="2.5" fill={`url(#${metalGradId})`} stroke="#A7F3D0" strokeWidth="1.8" />
            {/* Penthouse Roof Accent */}
            <rect x="29" y="11" width="15" height="4" rx="1.2" fill="#6EE7B7" />
            {/* Window Grid */}
            <rect x="29" y="20" width="6" height="3.2" rx="0.7" fill="#FEF3C7" />
            <rect x="38" y="20" width="6" height="3.2" rx="0.7" fill="#A7F3D0" />
            <rect x="29" y="26.5" width="6" height="3.2" rx="0.7" fill="#A7F3D0" />
            <rect x="38" y="26.5" width="6" height="3.2" rx="0.7" fill="#FEF3C7" />
            <rect x="29" y="33" width="6" height="3.2" rx="0.7" fill="#FEF3C7" />
            <rect x="38" y="33" width="6" height="3.2" rx="0.7" fill="#A7F3D0" />
            <rect x="18" y="33" width="4.5" height="3" rx="0.6" fill="#A7F3D0" />
            <rect x="18" y="39" width="4.5" height="3" rx="0.6" fill="#FEF3C7" />
            {/* Ground Line */}
            <line x1="11" y1="49" x2="53" y2="49" stroke="#6EE7B7" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      }
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={holdingName || categoryId}
    >
      <defs>
        <linearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.secondaryHex} stopOpacity="0.88" />
          <stop offset="55%" stopColor={theme.bgTintHex} />
          <stop offset="100%" stopColor="#070C12" />
        </linearGradient>
        <radialGradient id={glowGradId} cx="50%" cy="42%" r="48%">
          <stop offset="0%" stopColor={theme.accentHex} stopOpacity="0.28" />
          <stop offset="100%" stopColor={theme.accentHex} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.accentHex} stopOpacity="0.85" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.3" />
          <stop offset="100%" stopColor={theme.secondaryHex} stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={metalGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="35%" stopColor={theme.accentHex} />
          <stop offset="100%" stopColor={theme.secondaryHex} />
        </linearGradient>
      </defs>

      {/* Outer Metallic Plaque */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="15"
        fill={`url(#${bgGradId})`}
        stroke={`url(#${rimGradId})`}
        strokeWidth="2"
      />

      {/* Ambient Category Glow */}
      <rect x="4" y="4" width="56" height="56" rx="13" fill={`url(#${glowGradId})`} />

      {/* Subtle Inner Bevel Line */}
      <rect
        x="6"
        y="6"
        width="52"
        height="52"
        rx="11"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.1"
        strokeWidth="1"
      />

      {renderArtwork()}
    </svg>
  );
};
