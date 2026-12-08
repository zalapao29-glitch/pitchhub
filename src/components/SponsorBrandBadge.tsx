import React, { useId } from 'react';
import { SponsorBrandDef } from '../types/game';

interface SponsorBrandBadgeProps {
  brand: SponsorBrandDef;
  size?: number;
  className?: string;
}

export const SponsorBrandBadge: React.FC<SponsorBrandBadgeProps> = ({
  brand,
  size = 52,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `sp_bg_${uid}`;
  const glowGradId = `sp_glow_${uid}`;
  const rimGradId = `sp_rim_${uid}`;
  const markGradId = `sp_mark_${uid}`;

  const isElite = brand.tier === 'global_elite';
  const isPro = brand.tier === 'pro';

  const renderCategoryTexture = () => {
    if (brand.category === 'sportswear') {
      return (
        <g opacity={isElite ? 0.16 : 0.11}>
          <line x1="8" y1="54" x2="54" y2="8" stroke={brand.accentPrimary} strokeWidth="2.5" />
          <line x1="18" y1="58" x2="58" y2="18" stroke="#FFFFFF" strokeWidth="1.4" />
        </g>
      );
    }
    if (brand.category === 'lifestyle') {
      return (
        <g opacity={isElite ? 0.18 : 0.1}>
          <circle cx="32" cy="32" r="22" fill="none" stroke={brand.accentPrimary} strokeWidth="0.9" strokeDasharray="2 3" />
          <polygon points="32,7 34.5,11 32,15 29.5,11" fill={brand.accentPrimary} fillOpacity="0.4" />
        </g>
      );
    }
    // automotive_tech
    return (
      <g opacity={isElite ? 0.18 : 0.11}>
        <path d="M10 20 H18 L22 14 M54 44 H46 L42 50" fill="none" stroke={brand.accentPrimary} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="8" y1="32" x2="56" y2="32" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="0.75" strokeDasharray="2 4" />
      </g>
    );
  };

  const renderGlyph = () => {
    switch (brand.id) {
      case 'siam_strike':
        return (
          <g>
            {/* Dynamic dual-strike bolt & soccer sphere */}
            <polygon
              points="16,46 31,15 41,15 29,36 47,20 49,27 23,48"
              fill={`url(#${markGradId})`}
            />
            <polygon
              points="21,44 33,20 37,20 28,36"
              fill="#FFFFFF"
              fillOpacity="0.35"
            />
            <circle cx="44" cy="43" r="4.5" fill="#FFFFFF" />
            <circle cx="44" cy="43" r="2" fill={brand.accentSecondary} />
          </g>
        );
      case 'mizuno_craft':
        return (
          <g>
            {/* Sculpted RunBird-inspired aero wing */}
            <path
              d="M12 43 C21 22, 37 16, 52 20 C42 27, 36 37, 23 47 Z"
              fill={`url(#${markGradId})`}
            />
            <path
              d="M19 45 C28 31, 39 26, 51 28"
              stroke="#FFFFFF"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M27 46 C34 38, 42 35, 50 35"
              stroke={brand.accentPrimary}
              strokeOpacity="0.7"
              strokeWidth="1.8"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      case 'new_balance':
        return (
          <g>
            {/* Bold NB racing monogram + speed bars */}
            <path
              d="M14 44 L22 19 L29 19 L24 35 L33 19 L40 19 L32 44 L25 44 L30 28 L21 44 Z"
              fill="#FFFFFF"
            />
            <path
              d="M38 21 L50 21 M36 27.5 L49 27.5 M34 34 L47 34 M32 40.5 L44 40.5"
              stroke={`url(#${markGradId})`}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        );
      case 'puma_speed':
        return (
          <g>
            {/* Leaping big-cat silhouette arc */}
            <path
              d="M13 42 C20 29, 32 21, 49 18 C44 24, 41 28, 47 32 C37 31, 27 36, 18 46 Z"
              fill={`url(#${markGradId})`}
            />
            <path
              d="M22 38 C28 30, 36 25, 44 23"
              stroke="#FFFFFF"
              strokeOpacity="0.6"
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="46" cy="19.5" r="2.2" fill="#FFFFFF" />
            <path d="M15 48 L48 42" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'adidas_elite':
        return (
          <g>
            {/* Precision 3-Stripe Performance Mountain */}
            <polygon points="14,47 21,34 28,34 21,47" fill="#E2E8F0" />
            <polygon points="25,47 35,26 42,26 32,47" fill="#FFFFFF" />
            <polygon points="36,47 48,16 55,16 43,47" fill={`url(#${markGradId})`} />
            <line x1="12" y1="49" x2="50" y2="49" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        );
      case 'nike_mercurial':
        return (
          <g>
            {/* High-contrast aerodynamic swoosh blade + speed flash */}
            <path
              d="M12 35 C16 44, 27 46, 54 20 C35 32, 22 35, 18 30 C16 28, 17 24, 20 22 C14 26, 10 31, 12 35 Z"
              fill={`url(#${markGradId})`}
              stroke="#FFFFFF"
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
            <path
              d="M22 45 L49 30"
              stroke="#FFFFFF"
              strokeOpacity="0.55"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="49" cy="21" r="2" fill="#FFFFFF" />
          </g>
        );
      case 'hydro_spark':
        return (
          <g>
            {/* Crystalline Hydration Drop */}
            <path
              d="M32 13 C32 13, 47 28, 47 38.5 C47 47, 40.5 52, 32 52 C23.5 52, 17 47, 17 38.5 C17 28, 32 13, 32 13 Z"
              fill={`url(#${markGradId})`}
              stroke="#CFFAFE"
              strokeWidth="1.4"
            />
            <path
              d="M25 38 C25 43, 28.5 46, 33 46"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="36" cy="30" r="2" fill="#FFFFFF" fillOpacity="0.8" />
          </g>
        );
      case 'volt_energy':
        return (
          <g>
            {/* High-voltage double-edged lightning crest */}
            <polygon
              points="36,12 19,34 30,34 25,52 46,28 34,28"
              fill={`url(#${markGradId})`}
              stroke="#ECFCCB"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <polygon
              points="35,18 25,31 32,31 29,43 40,30 33,30"
              fill="#FFFFFF"
              fillOpacity="0.55"
            />
          </g>
        );
      case 'pulse_audio':
        return (
          <g>
            {/* Studio Acoustic Headphones + Waveform */}
            <path
              d="M18 36 C18 23, 24 17, 32 17 C40 17, 46 23, 46 36"
              stroke="#FFFFFF"
              strokeWidth="3.4"
              strokeLinecap="round"
              fill="none"
            />
            <rect x="14" y="33" width="7.5" height="14" rx="3.5" fill={`url(#${markGradId})`} stroke="#E0E7FF" strokeWidth="1" />
            <rect x="42.5" y="33" width="7.5" height="14" rx="3.5" fill={`url(#${markGradId})`} stroke="#E0E7FF" strokeWidth="1" />
            <path
              d="M25 37 L28.5 31 L31.5 42 L35 32.5 L39 37"
              stroke={brand.accentPrimary}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        );
      case 'geneve_chrono':
        return (
          <g>
            {/* Swiss Luxury Horology Dial */}
            <rect x="28" y="12" width="8" height="5" rx="1.2" fill={`url(#${markGradId})`} />
            <rect x="28" y="48" width="8" height="4" rx="1.2" fill={brand.accentPrimary} fillOpacity="0.7" />
            <circle cx="32" cy="33" r="15" fill="#0B1117" stroke={`url(#${markGradId})`} strokeWidth="3" />
            <circle cx="32" cy="33" r="10.8" fill="none" stroke="#FEF3C7" strokeOpacity="0.45" strokeWidth="1.1" strokeDasharray="2 3.5" />
            <line x1="32" y1="33" x2="32" y2="24" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="32" y1="33" x2="39" y2="36.5" stroke={brand.accentPrimary} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="32" cy="33" r="2.3" fill="#FEF3C7" />
          </g>
        );
      case 'veloce_gt':
        return (
          <g>
            {/* Italian Supercar Shield Crest */}
            <path
              d="M16 17 L48 17 L45 39 L32 51 L19 39 Z"
              fill="#0B1117"
              stroke={`url(#${markGradId})`}
              strokeWidth="2.6"
            />
            <path
              d="M21 21 H43"
              stroke={brand.accentPrimary}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M23 26 L32 43 L41 26"
              stroke="#FFFFFF"
              strokeWidth="3.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <polygon points="32,25 35,31 29,31" fill={brand.accentPrimary} />
          </g>
        );
      case 'urban_tailor':
        return (
          <g>
            {/* Bespoke Savile Tuxedo Lapel Crest */}
            <polygon
              points="17,21 26,21 32,34 38,21 47,21 41,47 23,47"
              fill="#0B1117"
              stroke={`url(#${markGradId})`}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <polygon points="26,21 32,40 38,21" fill={brand.accentPrimary} fillOpacity="0.88" />
            <path d="M22 18 L32 29 L42 18" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="32" cy="42" r="1.6" fill="#FFFFFF" />
          </g>
        );
      case 'riviera_fragrance':
        return (
          <g>
            {/* Faceted Mediterranean Crystal Flacon */}
            <rect x="26" y="13" width="12" height="6" rx="1.8" fill={`url(#${markGradId})`} />
            <rect x="20" y="21" width="24" height="28" rx="6.5" fill="#0B1117" stroke={`url(#${markGradId})`} strokeWidth="2.5" />
            <polygon points="32,26 40,35 32,44 24,35" fill={brand.accentPrimary} fillOpacity="0.35" stroke="#CCFBF1" strokeWidth="1.4" />
            <circle cx="32" cy="35" r="2.2" fill="#FFFFFF" />
          </g>
        );
      case 'pitchcast_media':
        return (
          <g>
            {/* Broadcast Stream Frame + Signal Arcs */}
            <path d="M21 15 C27 11.5, 37 11.5, 43 15" stroke={brand.accentPrimary} strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M25 18 C29 16, 35 16, 39 18" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            <rect x="15" y="21" width="34" height="25" rx="6" fill="#0B1117" stroke={`url(#${markGradId})`} strokeWidth="2.4" />
            <polygon points="27.5,27.5 27.5,39.5 39.5,33.5" fill="#FFFFFF" />
          </g>
        );
      case 'kinetix_wearables':
        return (
          <g>
            {/* Biometric Performance Halo & ECG */}
            <circle
              cx="32"
              cy="32"
              r="15"
              fill="none"
              stroke={`url(#${markGradId})`}
              strokeWidth="3.6"
              strokeDasharray="56 16"
              strokeLinecap="round"
            />
            <path
              d="M21 33 L26.5 33 L30 23 L34 40 L37.5 30 L43 30"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <circle cx="43" cy="30" r="2.2" fill={brand.accentPrimary} />
          </g>
        );
      case 'nexa_fintech':
        return (
          <g>
            {/* Global Fintech Monogram + Ascending Slash */}
            <polygon
              points="17,45 17,19 24.5,19 39.5,37 39.5,19 47,19 47,45 39.5,45 24.5,27 24.5,45"
              fill="#FFFFFF"
            />
            <line
              x1="15"
              y1="48"
              x2="49"
              y2="16"
              stroke={`url(#${markGradId})`}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="49" cy="16" r="2.3" fill="#E0F2FE" />
          </g>
        );
      case 'apex_network':
        return (
          <g>
            {/* Apex Global Summit Star Crest */}
            <polygon
              points="32,12 50,47 41,47 32,28 23,47 14,47"
              fill={`url(#${markGradId})`}
            />
            <polygon points="32,28 39,42 25,42" fill="#FFFFFF" />
            <polygon points="32,12 34.5,17.5 29.5,17.5" fill="#FEF08A" />
            <line x1="16" y1="50" x2="48" y2="50" stroke={brand.accentPrimary} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'aurelia_luxury':
      default:
        return (
          <g>
            {/* Haute Couture Diamond Maison */}
            <polygon
              points="32,12 50,26 32,52 14,26"
              fill="#0B1117"
              stroke={`url(#${markGradId})`}
              strokeWidth="2.5"
            />
            <polygon
              points="32,18 43,27 32,45 21,27"
              fill={brand.accentPrimary}
              fillOpacity="0.34"
            />
            <path
              d="M22 27 L32 21 L42 27 M20 27 L44 27 M32 21 V45"
              stroke="#FFFFFF"
              strokeOpacity="0.8"
              strokeWidth="1.5"
              fill="none"
            />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={brand.name}
    >
      <defs>
        <linearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={brand.accentSecondary} />
          <stop offset="62%" stopColor="#0D141D" />
          <stop offset="100%" stopColor="#070B10" />
        </linearGradient>
        <radialGradient id={glowGradId} cx="50%" cy="40%" r="52%">
          <stop
            offset="0%"
            stopColor={brand.accentPrimary}
            stopOpacity={isElite ? 0.3 : isPro ? 0.2 : 0.12}
          />
          <stop offset="100%" stopColor={brand.accentPrimary} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={brand.accentPrimary} stopOpacity={isElite ? 0.95 : 0.72} />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity={isElite ? 0.55 : isPro ? 0.25 : 0.1} />
          <stop offset="100%" stopColor={brand.accentPrimary} stopOpacity={isElite ? 0.85 : 0.45} />
        </linearGradient>
        <linearGradient id={markGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="32%" stopColor={brand.accentPrimary} />
          <stop offset="100%" stopColor={brand.accentPrimary} />
        </linearGradient>
      </defs>

      {isElite ? (
        <>
          {/* Sculpted Championship Crest Plaque for Global Elite Brands */}
          <polygon
            points="14,3 50,3 61,14 61,50 50,61 14,61 3,50 3,14"
            fill={`url(#${bgGradId})`}
            stroke={`url(#${rimGradId})`}
            strokeWidth="2.4"
          />
          <polygon
            points="15,6 49,6 58,15 58,49 49,58 15,58 6,49 6,15"
            fill={`url(#${glowGradId})`}
            stroke="#FFFFFF"
            strokeOpacity="0.14"
            strokeWidth="1"
          />
          {/* Corner Keystone Accents */}
          <circle cx="32" cy="6.5" r="1.7" fill={brand.accentPrimary} />
          <circle cx="32" cy="57.5" r="1.4" fill={brand.accentPrimary} fillOpacity="0.7" />
        </>
      ) : (
        <>
          <rect
            x="3"
            y="3"
            width="58"
            height="58"
            rx={isPro ? 16 : 13}
            fill={`url(#${bgGradId})`}
            stroke={`url(#${rimGradId})`}
            strokeWidth={isPro ? 2.2 : 1.75}
          />
          <rect
            x="5"
            y="5"
            width="54"
            height="54"
            rx={isPro ? 14 : 11}
            fill={`url(#${glowGradId})`}
          />
          <rect
            x="7"
            y="7"
            width="50"
            height="50"
            rx={isPro ? 12 : 9}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity={isPro ? 0.14 : 0.08}
            strokeWidth="1"
          />
        </>
      )}

      {renderCategoryTexture()}
      {renderGlyph()}
    </svg>
  );
};
