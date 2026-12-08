import React, { useId } from 'react';
import { AvatarConfig } from '../types/game';

export type PlayerMoodState = 'fired_up' | 'exhausted' | 'frustrated' | 'injured' | 'steady';

interface PlayerAvatarProps {
  avatar: AvatarConfig;
  size?: number;
  className?: string;
  mood?: PlayerMoodState;
}

function darkenHex(hex: string, amount = 28): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#0F172A';
  const num = parseInt(clean, 16);
  const r = Math.max(0, ((num >> 16) & 255) - amount);
  const g = Math.max(0, ((num >> 8) & 255) - amount);
  const b = Math.max(0, (num & 255) - amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatar,
  size = 180,
  className = '',
  mood = 'steady',
}) => {
  const uid = useId().replace(/:/g, '');
  const shadowSkin = darkenHex(avatar.skinTone, 24);
  const kitShadow = darkenHex(avatar.kitPrimary, 22);
  const secondaryColor =
    avatar.kitSecondary.toUpperCase() === avatar.kitPrimary.toUpperCase()
      ? avatar.kitPrimary.toUpperCase() === '#F8FAFC' || avatar.kitPrimary.toUpperCase() === '#FFFFFF'
        ? '#0F172A'
        : '#FFFFFF'
      : avatar.kitSecondary;

  // Face path based on faceShape
  const facePaths: Record<AvatarConfig['faceShape'], string> = {
    oval: 'M62,62 C62,40 138,40 138,62 L138,104 C138,128 118,142 100,142 C82,142 62,128 62,104 Z',
    square: 'M61,60 C61,40 139,40 139,60 L139,112 C139,130 124,140 100,141 C76,140 61,130 61,112 Z',
    round: 'M58,66 C58,42 142,42 142,66 C143,95 138,136 100,140 C62,136 57,95 58,66 Z',
    angular: 'M63,60 C63,40 137,40 137,60 L134,110 L112,141 L88,141 L66,110 Z',
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className={className}
      role="img"
      aria-label="Player Avatar"
    >
      <defs>
        <clipPath id={`jersey-clip-${uid}`}>
          <path d="M36,198 L44,158 C48,146 66,141 80,140 L120,140 C134,141 152,146 156,158 L164,198 Z" />
        </clipPath>
        <linearGradient id={`bg-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B2836" />
          <stop offset="100%" stopColor="#0E151D" />
        </linearGradient>
        <linearGradient id={`kit-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="18%" stopColor={avatar.kitPrimary} />
          <stop offset="100%" stopColor={secondaryColor} />
        </linearGradient>
      </defs>

      {/* Backdrop Card */}
      <rect width="200" height="200" rx="16" fill={`url(#bg-grad-${uid})`} />
      {mood === 'fired_up' && (
        <circle
          cx="100"
          cy="96"
          r="78"
          fill="#10B981"
          fillOpacity="0.08"
          stroke="#34D399"
          strokeOpacity="0.34"
          strokeWidth="2"
        />
      )}
      {mood === 'exhausted' && (
        <circle cx="100" cy="96" r="76" fill="#F59E0B" fillOpacity="0.06" />
      )}
      {(mood === 'frustrated' || mood === 'injured') && (
        <circle cx="100" cy="96" r="76" fill="#F43F5E" fillOpacity="0.06" />
      )}
      <circle cx="100" cy="96" r="76" fill="#FFFFFF" opacity="0.03" />

      {/* Back Hair for long style */}
      {avatar.hairStyle === 'long' && (
        <path
          d="M52,78 C46,110 49,144 58,158 L142,158 C151,144 154,110 148,78 C144,44 56,44 52,78 Z"
          fill={darkenHex(avatar.hairColor, 18)}
        />
      )}

      {/* Neck & Ears */}
      <path d="M84,130 L84,154 L116,154 L116,130 Z" fill={shadowSkin} />
      <ellipse cx="60" cy="94" rx="7" ry="12" fill={shadowSkin} />
      <ellipse cx="140" cy="94" rx="7" ry="12" fill={shadowSkin} />

      {/* Jersey / Kit */}
      <g clipPath={`url(#jersey-clip-${uid})`}>
        <rect x="30" y="135" width="140" height="70" fill={avatar.kitPrimary} />

        {avatar.kitPattern === 'stripes' && (
          <g fill={secondaryColor}>
            <rect x="52" y="135" width="14" height="70" />
            <rect x="80" y="135" width="14" height="70" />
            <rect x="108" y="135" width="14" height="70" />
            <rect x="136" y="135" width="14" height="70" />
          </g>
        )}

        {avatar.kitPattern === 'hoops' && (
          <g fill={secondaryColor}>
            <rect x="30" y="148" width="140" height="12" />
            <rect x="30" y="172" width="140" height="12" />
          </g>
        )}

        {avatar.kitPattern === 'sash' && (
          <polygon points="48,136 74,136 154,200 128,200" fill={secondaryColor} />
        )}

        {avatar.kitPattern === 'halves' && (
          <rect x="100" y="135" width="75" height="70" fill={secondaryColor} />
        )}

        {avatar.kitPattern === 'checkered' && (
          <g fill={secondaryColor}>
            {[0, 1, 2, 3].map((row) =>
              [0, 1, 2, 3, 4, 5, 6, 7].map((col) =>
                (row + col) % 2 === 0 ? (
                  <rect
                    key={`${row}-${col}`}
                    x={36 + col * 16}
                    y={136 + row * 16}
                    width="16"
                    height="16"
                  />
                ) : null
              )
            )}
          </g>
        )}

        {avatar.kitPattern === 'camo' && (
          <g>
            {/* Subtle tactical grid lines */}
            <g stroke={secondaryColor} strokeWidth="0.9" opacity="0.28">
              <line x1="30" y1="152" x2="170" y2="152" />
              <line x1="30" y1="168" x2="170" y2="168" />
              <line x1="30" y1="184" x2="170" y2="184" />
              <line x1="56" y1="135" x2="56" y2="205" />
              <line x1="78" y1="135" x2="78" y2="205" />
              <line x1="100" y1="135" x2="100" y2="205" />
              <line x1="122" y1="135" x2="122" y2="205" />
              <line x1="144" y1="135" x2="144" y2="205" />
            </g>
            {/* Digital camo blocks */}
            <g fill={secondaryColor} opacity="0.52">
              <polygon points="44,145 72,145 78,158 52,162" />
              <polygon points="116,142 146,146 140,162 110,156" />
              <polygon points="62,172 94,168 88,188 54,184" />
              <polygon points="118,176 154,170 158,194 126,196" />
            </g>
            <g fill={kitShadow} opacity="0.65">
              <polygon points="74,152 104,148 112,164 82,166" />
              <polygon points="38,166 60,164 56,184 36,182" />
              <polygon points="96,184 128,180 124,200 90,200" />
            </g>
          </g>
        )}

        {avatar.kitPattern === 'raglan' && (
          <g fill={secondaryColor}>
            <path d="M36,198 L44,158 C48,146 66,141 80,140 L75,168 L61,198 Z" />
            <path d="M164,198 L156,158 C152,146 134,141 120,140 L125,168 L139,198 Z" />
          </g>
        )}

        {avatar.kitPattern === 'chevron' && (
          <g fill={secondaryColor}>
            <polygon points="38,145 100,174 162,145 162,159 100,188 38,159" />
            <polygon points="46,136 100,161 154,136 154,141 100,166 46,141" opacity="0.55" />
          </g>
        )}

        {avatar.kitPattern === 'side_stripes' && (
          <g fill={secondaryColor}>
            <polygon points="61,144 71,145 67,200 57,200" />
            <polygon points="139,144 129,145 133,200 143,200" />
            <rect x="34" y="189" width="24" height="5" />
            <rect x="142" y="189" width="24" height="5" />
          </g>
        )}

        {avatar.kitPattern === 'gradient' && (
          <rect x="30" y="135" width="140" height="70" fill={`url(#kit-grad-${uid})`} />
        )}

        {/* Sleeve shading */}
        <path d="M36,198 L44,158 L62,162 L58,198 Z" fill={kitShadow} opacity="0.28" />
        <path d="M164,198 L156,158 L138,162 L142,198 Z" fill={kitShadow} opacity="0.28" />
      </g>

      {/* Jersey Collar & Squad Number */}
      <path
        d="M78,140 Q100,156 122,140"
        fill="none"
        stroke={secondaryColor}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect x="84" y="164" width="32" height="22" rx="4" fill="#0B1117" opacity="0.65" />
      <text
        x="100"
        y="180"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="14"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {avatar.squadNumber}
      </text>

      {/* Head / Face */}
      <path d={facePaths[avatar.faceShape]} fill={avatar.skinTone} />
      {/* Subtle Jaw Shadow */}
      <path
        d="M66,112 C74,133 88,139 100,139 C112,139 126,133 134,112 C126,127 113,134 100,134 C87,134 74,127 66,112 Z"
        fill={shadowSkin}
        opacity="0.35"
      />

      {/* Nose */}
      <path
        d="M100,87 L97,104 L104,106"
        fill="none"
        stroke={shadowSkin}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Mouth (Mood Reactive) */}
      {mood === 'fired_up' ? (
        <path
          d="M88,116 Q100,127 112,115"
          fill="none"
          stroke="#8B4A44"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ) : mood === 'exhausted' ? (
        <path
          d="M92,120 Q100,117 108,120"
          fill="none"
          stroke="#8B4A44"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      ) : mood === 'frustrated' ? (
        <path
          d="M89,122 Q100,115 111,122"
          fill="none"
          stroke="#8B4A44"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ) : mood === 'injured' ? (
        <path
          d="M90,120 Q96,117 101,120 Q106,122 111,119"
          fill="none"
          stroke="#8B4A44"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M89,118 Q100,124 111,118"
          fill="none"
          stroke="#8B4A44"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}

      {/* Eyes */}
      {avatar.eyes === 'focused' && (
        <g>
          <ellipse cx="81" cy="88" rx="6.5" ry="4.2" fill="#FFFFFF" />
          <ellipse cx="119" cy="88" rx="6.5" ry="4.2" fill="#FFFFFF" />
          <circle cx="81.5" cy="88" r="2.8" fill="#1E293B" />
          <circle cx="118.5" cy="88" r="2.8" fill="#1E293B" />
          <circle cx="82.5" cy="87" r="1" fill="#FFFFFF" />
          <circle cx="119.5" cy="87" r="1" fill="#FFFFFF" />
        </g>
      )}
      {avatar.eyes === 'calm' && (
        <g>
          <ellipse cx="81" cy="89" rx="6" ry="3.5" fill="#FFFFFF" />
          <ellipse cx="119" cy="89" rx="6" ry="3.5" fill="#FFFFFF" />
          <circle cx="81" cy="89" r="2.5" fill="#1E293B" />
          <circle cx="119" cy="89" r="2.5" fill="#1E293B" />
        </g>
      )}
      {avatar.eyes === 'intense' && (
        <g>
          <path d="M74,87 Q81,84 88,88 Q81,92 74,87 Z" fill="#FFFFFF" />
          <path d="M126,87 Q119,84 112,88 Q119,92 126,87 Z" fill="#FFFFFF" />
          <circle cx="81" cy="88" r="2.7" fill="#0F172A" />
          <circle cx="119" cy="88" r="2.7" fill="#0F172A" />
        </g>
      )}
      {avatar.eyes === 'wide' && (
        <g>
          <circle cx="81" cy="88" r="5.6" fill="#FFFFFF" />
          <circle cx="119" cy="88" r="5.6" fill="#FFFFFF" />
          <circle cx="81" cy="88" r="3" fill="#1E293B" />
          <circle cx="119" cy="88" r="3" fill="#1E293B" />
          <circle cx="82.2" cy="86.8" r="1.1" fill="#FFFFFF" />
          <circle cx="120.2" cy="86.8" r="1.1" fill="#FFFFFF" />
        </g>
      )}

      {/* Eyebrows */}
      {avatar.eyebrows === 'natural' && (
        <g stroke={avatar.hairColor} strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d="M73,77 Q81,74 89,77" />
          <path d="M111,77 Q119,74 127,77" />
        </g>
      )}
      {avatar.eyebrows === 'thick' && (
        <g stroke={avatar.hairColor} strokeWidth="4.8" strokeLinecap="round" fill="none">
          <path d="M72,77 Q81,74 89,78" />
          <path d="M111,78 Q119,74 128,77" />
        </g>
      )}
      {avatar.eyebrows === 'arched' && (
        <g stroke={avatar.hairColor} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M73,78 Q80,71 89,77" />
          <path d="M111,77 Q120,71 127,78" />
        </g>
      )}
      {avatar.eyebrows === 'sharp' && (
        <g stroke={avatar.hairColor} strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d="M73,75 L89,79" />
          <path d="M127,75 L111,79" />
        </g>
      )}

      {/* Mood Overlay Cues */}
      {mood === 'exhausted' && (
        <g>
          {/* Heavy tired upper eyelids */}
          <path d="M74,85 Q81,88 88,85" stroke={shadowSkin} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M112,85 Q119,88 126,85" stroke={shadowSkin} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          {/* Sweat drops */}
          <path d="M131,68 C134,74 135,78 131,80 C127,78 128,74 131,68 Z" fill="#7DD3FC" opacity="0.9" />
          <path d="M68,78 C70,83 71,86 68,88 C65,86 66,83 68,78 Z" fill="#7DD3FC" opacity="0.82" />
        </g>
      )}
      {mood === 'frustrated' && (
        <g stroke={shadowSkin} strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.85">
          <path d="M77,74 L89,80" />
          <path d="M123,74 L111,80" />
        </g>
      )}
      {mood === 'injured' && (
        <g transform="rotate(-14 121 103)">
          <rect x="112" y="99" width="18" height="7" rx="2.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" />
          <rect x="118" y="100" width="6" height="5" rx="1" fill="#E2E8F0" />
        </g>
      )}

      {/* Facial Hair */}
      {avatar.facialHair === 'stubble' && (
        <path
          d="M68,108 C72,131 86,140 100,140 C114,140 128,131 132,108 C126,125 113,133 100,133 C87,133 74,125 68,108 Z"
          fill={avatar.hairColor}
          opacity="0.28"
        />
      )}
      {avatar.facialHair === 'goatee' && (
        <g fill={avatar.hairColor}>
          <path d="M88,113 Q100,109 112,113 L110,117 Q100,114 90,117 Z" />
          <path d="M88,125 Q100,140 112,125 Q107,138 100,139 Q93,138 88,125 Z" />
        </g>
      )}
      {avatar.facialHair === 'fullbeard' && (
        <path
          d="M63,98 C62,126 78,144 100,144 C122,144 138,126 137,98 L131,102 C128,118 117,125 100,125 C83,125 72,118 69,102 Z"
          fill={avatar.hairColor}
        />
      )}
      {avatar.facialHair === 'mustache' && (
        <path
          d="M84,113 Q93,108 100,112 Q107,108 116,113 Q108,116 100,114 Q92,116 84,113 Z"
          fill={avatar.hairColor}
        />
      )}

      {/* Hair Styles */}
      {avatar.hairStyle === 'short' && (
        <path
          d="M60,76 C56,46 78,34 100,34 C122,34 144,46 140,76 C137,62 126,54 100,54 C74,54 63,62 60,76 Z"
          fill={avatar.hairColor}
        />
      )}
      {avatar.hairStyle === 'fade' && (
        <g>
          <path
            d="M61,74 C60,56 66,46 75,42 L125,42 C134,46 140,56 139,74 L136,64 L64,64 Z"
            fill={avatar.hairColor}
            opacity="0.45"
          />
          <path
            d="M70,56 C70,35 84,29 100,29 C116,29 130,35 130,56 C118,50 82,50 70,56 Z"
            fill={avatar.hairColor}
          />
        </g>
      )}
      {avatar.hairStyle === 'curly' && (
        <g fill={avatar.hairColor}>
          <circle cx="72" cy="54" r="14" />
          <circle cx="88" cy="44" r="15" />
          <circle cx="106" cy="43" r="15" />
          <circle cx="124" cy="52" r="14" />
          <circle cx="64" cy="68" r="10" />
          <circle cx="136" cy="68" r="10" />
        </g>
      )}
      {avatar.hairStyle === 'long' && (
        <path
          d="M58,78 C55,44 76,33 100,33 C124,33 145,44 142,78 C134,58 118,52 100,52 C82,52 66,58 58,78 Z"
          fill={avatar.hairColor}
        />
      )}
      {avatar.hairStyle === 'buzz' && (
        <path
          d="M62,74 C62,44 82,39 100,39 C118,39 138,44 138,74 C132,57 118,53 100,53 C82,53 68,57 62,74 Z"
          fill={avatar.hairColor}
          opacity="0.6"
        />
      )}
      {avatar.hairStyle === 'mohawk' && (
        <path
          d="M88,54 L91,24 L100,28 L109,24 L112,54 Z"
          fill={avatar.hairColor}
        />
      )}
      {avatar.hairStyle === 'sidepart' && (
        <path
          d="M59,75 C57,44 76,32 103,32 C126,32 143,45 140,75 C135,58 122,52 104,52 C88,52 72,58 59,75 Z"
          fill={avatar.hairColor}
        />
      )}
    </svg>
  );
};
