import React from 'react';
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
  const gradId = `sp_grad_${brand.id}`;

  const renderGlyph = () => {
    switch (brand.id) {
      case 'siam_strike':
        return (
          <g>
            <polygon
              points="18,46 32,16 42,16 30,38 48,22 50,28 24,48"
              fill={brand.accentPrimary}
            />
            <circle cx="44" cy="44" r="4" fill="#FFFFFF" opacity="0.9" />
          </g>
        );
      case 'mizuno_craft':
        return (
          <g>
            <path
              d="M14 42 C24 22, 38 18, 50 22 C40 28, 34 38, 22 46 Z"
              fill={brand.accentPrimary}
            />
            <path
              d="M20 45 C29 31, 39 27, 49 29"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      case 'new_balance':
        return (
          <g>
            <path d="M16 44 L24 20 L30 20 L25 36 L34 20 L40 20 L32 44 L26 44 L31 28 L22 44 Z" fill="#FFFFFF" />
            <path d="M38 22 L48 22 M36 28 L47 28 M34 34 L45 34" stroke={brand.accentPrimary} strokeWidth="3.2" strokeLinecap="round" />
          </g>
        );
      case 'puma_speed':
        return (
          <g>
            <path
              d="M15 41 C22 30, 32 23, 47 20 C42 26, 39 30, 44 33 C34 32, 26 36, 18 45 Z"
              fill={brand.accentPrimary}
            />
            <circle cx="44" cy="21" r="2.2" fill="#FFFFFF" />
            <path d="M16 47 L46 42" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'adidas_elite':
        return (
          <g>
            <polygon points="16,46 23,34 29,34 22,46" fill="#FFFFFF" />
            <polygon points="27,46 37,26 43,26 33,46" fill="#FFFFFF" />
            <polygon points="38,46 50,18 56,18 44,46" fill={brand.accentPrimary} />
          </g>
        );
      case 'nike_mercurial':
        return (
          <g>
            <path
              d="M14 35 C18 43, 27 44, 52 22 C35 33, 23 36, 18 31 C16 29, 17 26, 19 24 C15 27, 12 31, 14 35 Z"
              fill={brand.accentPrimary}
            />
            <path
              d="M23 44 L48 31"
              stroke="#FFFFFF"
              strokeOpacity="0.35"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        );
      case 'hydro_spark':
        return (
          <g>
            <path
              d="M32 14 C32 14, 46 28, 46 38 C46 46, 40 51, 32 51 C24 51, 18 46, 18 38 C18 28, 32 14, 32 14 Z"
              fill={brand.accentPrimary}
              fillOpacity="0.9"
            />
            <path
              d="M26 38 C26 42, 29 45, 33 45"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      case 'volt_energy':
        return (
          <g>
            <polygon
              points="35,13 20,34 31,34 26,51 44,29 33,29"
              fill={brand.accentPrimary}
            />
            <polygon
              points="35,17 25,31 32,31 29,44 40,31 33,31"
              fill="#FFFFFF"
              fillOpacity="0.45"
            />
          </g>
        );
      case 'pulse_audio':
        return (
          <g>
            <path
              d="M19 36 C19 24, 24 18, 32 18 C40 18, 45 24, 45 36"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <rect x="15" y="33" width="7" height="13" rx="3" fill={brand.accentPrimary} />
            <rect x="42" y="33" width="7" height="13" rx="3" fill={brand.accentPrimary} />
            <path d="M27 36 L30 30 L33 41 L36 33 L38 36" stroke={brand.accentPrimary} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        );
      case 'geneve_chrono':
        return (
          <g>
            <circle cx="32" cy="33" r="14" stroke={brand.accentPrimary} strokeWidth="2.8" fill="#0B1117" />
            <circle cx="32" cy="33" r="10" stroke="#FDE68A" strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
            <rect x="29" y="14" width="6" height="4" rx="1" fill={brand.accentPrimary} />
            <line x1="32" y1="33" x2="32" y2="25" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="32" y1="33" x2="38" y2="36" stroke={brand.accentPrimary} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="32" cy="33" r="2" fill="#FFFFFF" />
          </g>
        );
      case 'veloce_gt':
        return (
          <g>
            <path
              d="M17 18 L47 18 L44 39 L32 50 L20 39 Z"
              fill="#0B1117"
              stroke={brand.accentPrimary}
              strokeWidth="2.6"
            />
            <path
              d="M23 26 L32 42 L41 26"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <line x1="25" y1="22" x2="39" y2="22" stroke={brand.accentPrimary} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      case 'urban_tailor':
        return (
          <g>
            <polygon points="18,22 27,22 32,33 37,22 46,22 40,46 24,46" fill="#0B1117" stroke={brand.accentPrimary} strokeWidth="2.2" />
            <polygon points="27,22 32,38 37,22" fill={brand.accentPrimary} />
            <path d="M23 19 L32 28 L41 19" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        );
      case 'riviera_fragrance':
        return (
          <g>
            <rect x="27" y="14" width="10" height="6" rx="1.5" fill={brand.accentPrimary} />
            <rect x="21" y="21" width="22" height="27" rx="6" fill="#0B1117" stroke={brand.accentPrimary} strokeWidth="2.4" />
            <circle cx="32" cy="34" r="6" fill={brand.accentPrimary} fillOpacity="0.35" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        );
      case 'pitchcast_media':
        return (
          <g>
            <rect x="16" y="20" width="32" height="24" rx="5" fill="#0B1117" stroke={brand.accentPrimary} strokeWidth="2.4" />
            <polygon points="28,27 28,37 38,32" fill="#FFFFFF" />
            <path d="M22 16 C27 13, 37 13, 42 16" stroke={brand.accentPrimary} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        );
      case 'kinetix_wearables':
        return (
          <g>
            <circle cx="32" cy="32" r="14" fill="none" stroke={brand.accentPrimary} strokeWidth="3.2" strokeDasharray="52 14" strokeLinecap="round" />
            <path d="M23 33 L28 33 L31 24 L34 39 L37 31 L41 31" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        );
      case 'nexa_fintech':
        return (
          <g>
            <polygon points="18,44 18,20 25,20 39,37 39,20 46,20 46,44 39,44 25,27 25,44" fill="#FFFFFF" />
            <line x1="16" y1="47" x2="48" y2="17" stroke={brand.accentPrimary} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );
      case 'apex_network':
        return (
          <g>
            <polygon points="32,14 48,46 40,46 32,29 24,46 16,46" fill={brand.accentPrimary} />
            <polygon points="32,29 38,41 26,41" fill="#FFFFFF" />
            <circle cx="32" cy="14" r="3" fill="#FFFFFF" />
          </g>
        );
      case 'aurelia_luxury':
      default:
        return (
          <g>
            <polygon
              points="32,14 48,26 32,50 16,26"
              fill="#0B1117"
              stroke={brand.accentPrimary}
              strokeWidth="2.4"
            />
            <polygon
              points="32,19 42,27 32,44 22,27"
              fill={brand.accentPrimary}
              fillOpacity="0.28"
            />
            <path
              d="M24 27 L32 22 L40 27 M22 27 L42 27"
              stroke="#FFFFFF"
              strokeWidth="1.6"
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
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={brand.accentSecondary} />
          <stop offset="100%" stopColor="#0A1017" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="14"
        fill={`url(#${gradId})`}
        stroke={brand.accentPrimary}
        strokeOpacity="0.65"
        strokeWidth="2"
      />
      <rect
        x="7"
        y="7"
        width="50"
        height="50"
        rx="10"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.08"
        strokeWidth="1"
      />
      {renderGlyph()}
    </svg>
  );
};
