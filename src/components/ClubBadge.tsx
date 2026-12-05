import React, { useId } from 'react';
import { Club } from '../types/game';

interface ClubBadgeProps {
  club: Pick<Club, 'id' | 'name' | 'shortCode' | 'primaryColor' | 'secondaryColor' | 'kitPattern' | 'prestige'>;
  size?: number;
  showCode?: boolean;
  className?: string;
}

export const ClubBadge: React.FC<ClubBadgeProps> = ({
  club,
  size = 32,
  showCode = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const shieldPath =
    'M50 6 L88 18 V50 C88 73 70 88 50 95 C30 88 12 73 12 50 V18 Z';
  const innerPath =
    'M50 11 L83 21.5 V49.5 C83 69.5 67 82.5 50 89 C33 82.5 17 69.5 17 49.5 V21.5 Z';

  const isElite = club.prestige >= 85;
  const isStrong = club.prestige >= 74;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={`${club.name} crest`}
    >
      <defs>
        <clipPath id={`shield-clip-${uid}`}>
          <path d={innerPath} />
        </clipPath>
        <linearGradient id={`shield-rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isElite ? '#FDE68A' : isStrong ? '#E2E8F0' : '#94A3B8'} />
          <stop offset="50%" stopColor={isElite ? '#F59E0B' : isStrong ? '#94A3B8' : '#64748B'} />
          <stop offset="100%" stopColor={isElite ? '#B45309' : '#475569'} />
        </linearGradient>
        <linearGradient id={`shield-gloss-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.26" />
        </linearGradient>
      </defs>

      {/* Outer Metallic Shield Frame */}
      <path d={shieldPath} fill={`url(#shield-rim-${uid})`} />

      {/* Patterned Club Crest Interior */}
      <g clipPath={`url(#shield-clip-${uid})`}>
        <rect x="10" y="8" width="80" height="86" fill={club.primaryColor} />

        {club.kitPattern === 'stripes' && (
          <g fill={club.secondaryColor}>
            <rect x="20" y="8" width="12" height="86" />
            <rect x="44" y="8" width="12" height="86" />
            <rect x="68" y="8" width="12" height="86" />
          </g>
        )}

        {club.kitPattern === 'hoops' && (
          <g fill={club.secondaryColor}>
            <rect x="10" y="24" width="80" height="13" />
            <rect x="10" y="50" width="80" height="13" />
            <rect x="10" y="74" width="80" height="13" />
          </g>
        )}

        {club.kitPattern === 'sash' && (
          <polygon points="10,72 74,8 92,8 92,26 28,94 10,94" fill={club.secondaryColor} />
        )}

        {club.kitPattern === 'halves' && (
          <rect x="50" y="8" width="42" height="86" fill={club.secondaryColor} />
        )}

        {club.kitPattern === 'solid' && (
          <path
            d="M14 26 H86 V36 H14 Z"
            fill={club.secondaryColor}
            opacity="0.85"
          />
        )}

        {/* Gloss & Depth Overlay */}
        <rect x="10" y="8" width="80" height="86" fill={`url(#shield-gloss-${uid})`} />
      </g>

      {/* Inner Bevel Line */}
      <path
        d={innerPath}
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.5"
      />

      {/* Prestige Star at Top */}
      {isStrong && (
        <polygon
          points="50,15 51.8,19.2 56.4,19.5 52.8,22.4 54,26.8 50,24.3 46,26.8 47.2,22.4 43.6,19.5 48.2,19.2"
          fill={isElite ? '#FBBF24' : '#F8FAFC'}
          stroke="#0F172A"
          strokeWidth="0.9"
        />
      )}

      {/* Center Shortcode Plate */}
      {showCode && size >= 24 && (
        <g>
          <rect
            x="23"
            y="39"
            width="54"
            height="24"
            rx="5"
            fill="#0B1117"
            fillOpacity="0.82"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="1.2"
          />
          <text
            x="50"
            y="55.5"
            textAnchor="middle"
            fill="#F8FAFC"
            fontSize="14.5"
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            letterSpacing="0.5"
          >
            {club.shortCode.slice(0, 3)}
          </text>
        </g>
      )}
    </svg>
  );
};
