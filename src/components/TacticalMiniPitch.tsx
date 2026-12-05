import React from 'react';
import { Club, FormationType } from '../types/game';
import { FORMATION_SLOTS } from '../utils/engine';
import { StartingXISlotAssignment } from '../utils/squad';
import { ClubBadge } from './ClubBadge';

interface CompactMiniPitchProps {
  formation: FormationType;
  playerSlotIndex: number;
  squadNumber: number;
  primaryColor?: string;
}

export const TacticalMiniPitch: React.FC<CompactMiniPitchProps> = ({
  formation,
  playerSlotIndex,
  squadNumber,
  primaryColor = '#38BDF8',
}) => {
  const slots = FORMATION_SLOTS[formation] || FORMATION_SLOTS['4-3-3'];

  return (
    <div className="relative rounded-lg overflow-hidden border border-emerald-500/30 bg-[#0D2B1D] select-none">
      <svg
        viewBox="0 0 180 124"
        className="w-full h-auto block"
        role="img"
        aria-label={`แผนการเล่น ${formation}`}
      >
        {/* Turf Stripes */}
        <rect x="0" y="0" width="180" height="124" fill="#0F3523" />
        <rect x="0" y="0" width="30" height="124" fill="#123D29" />
        <rect x="60" y="0" width="30" height="124" fill="#123D29" />
        <rect x="120" y="0" width="30" height="124" fill="#123D29" />

        {/* Pitch Lines */}
        <g stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" fill="none">
          <rect x="6" y="6" width="168" height="112" rx="2" />
          <line x1="90" y1="6" x2="90" y2="118" />
          <circle cx="90" cy="62" r="16" />
          <circle cx="90" cy="62" r="1.5" fill="rgba(255,255,255,0.45)" />
          {/* Left Penalty Area */}
          <rect x="6" y="32" width="24" height="60" />
          <rect x="6" y="47" width="9" height="30" />
          {/* Right Penalty Area */}
          <rect x="150" y="32" width="24" height="60" />
          <rect x="165" y="47" width="9" height="30" />
        </g>

        {/* Formation Slots (x left->right attacking right) */}
        {slots.map((slot, idx) => {
          const cx = 14 + slot.x * 152;
          const cy = 12 + slot.y * 100;
          const isPlayer = idx === playerSlotIndex;
          return (
            <g key={`${slot.pos}-${idx}`}>
              {isPlayer && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="11"
                  fill="#10B981"
                  fillOpacity="0.28"
                  stroke="#34D399"
                  strokeWidth="1"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isPlayer ? 7.6 : 5.6}
                fill={isPlayer ? '#10B981' : primaryColor}
                stroke={isPlayer ? '#ECFDF5' : '#0B1117'}
                strokeWidth={isPlayer ? '1.6' : '1.1'}
              />
              <text
                x={cx}
                y={cy + 2.5}
                textAnchor="middle"
                fill={isPlayer ? '#022C22' : '#FFFFFF'}
                fontSize={isPlayer ? '7' : '5.5'}
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {isPlayer ? squadNumber : slot.pos}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

interface SquadFormationPitchProps {
  formation: FormationType;
  assignments: StartingXISlotAssignment[];
  rivalName?: string | null;
  primaryColor?: string;
  userIsCaptain?: boolean;
  club?: Pick<Club, 'id' | 'name' | 'shortCode' | 'primaryColor' | 'secondaryColor' | 'kitPattern' | 'prestige'>;
}

export const SquadFormationPitch: React.FC<SquadFormationPitchProps> = ({
  formation,
  assignments,
  rivalName,
  primaryColor = '#2563EB',
  userIsCaptain = false,
  club,
}) => {
  const slots = FORMATION_SLOTS[formation] || FORMATION_SLOTS['4-3-3'];

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#0D2B1D] select-none">
      {/* Subtle Club Crest Watermark at Center Circle */}
      {club && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.16]"
          aria-hidden="true"
        >
          <ClubBadge club={club} size={72} />
        </div>
      )}

      {/* Top-Left Tactical Crest Overlay */}
      {club && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#08131D]/82 border border-white/15 backdrop-blur-sm shadow">
          <ClubBadge club={club} size={28} />
          <div className="leading-tight">
            <div className="text-[10px] font-extrabold text-white tracking-wide">
              {club.shortCode}
            </div>
            <div className="text-[9px] font-mono-num text-emerald-300 font-bold">
              {formation}
            </div>
          </div>
        </div>
      )}

      {/* Vertical pitch on mobile/desktop for clear nameplates */}
      <svg
        viewBox="0 0 360 450"
        className="w-full h-auto block"
        role="img"
        aria-label={`ผังตัวจริงระบบ ${formation}`}
      >
        <defs>
          <linearGradient id="squad-turf-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#123D29" />
            <stop offset="100%" stopColor="#0C2A1C" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="360" height="450" fill="url(#squad-turf-grad)" />
        {/* Alternating Grass Bands */}
        {[0, 90, 180, 270, 360].map((yPos, i) => (
          <rect
            key={yPos}
            x="0"
            y={yPos}
            width="360"
            height="45"
            fill={i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent'}
          />
        ))}

        {/* Field Markings (GK at bottom, ST at top) */}
        <g stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" fill="none">
          <rect x="16" y="16" width="328" height="418" rx="3" />
          <line x1="16" y1="225" x2="344" y2="225" />
          <circle cx="180" cy="225" r="42" />
          <circle cx="180" cy="225" r="2.5" fill="rgba(255,255,255,0.5)" />
          {/* Top Attacking Box */}
          <rect x="92" y="16" width="176" height="62" />
          <rect x="136" y="16" width="88" height="22" />
          {/* Bottom Defending Box (User GK side) */}
          <rect x="92" y="372" width="176" height="62" />
          <rect x="136" y="412" width="88" height="22" />
        </g>

        {/* Render 11 Starters (rotated so slot.x maps bottom->top, slot.y maps left->right) */}
        {slots.map((slot, idx) => {
          const person = assignments[idx];
          if (!person) return null;
          const cx = 28 + slot.y * 304;
          const cy = 412 - slot.x * 388;
          const isUser = person.isUser;
          const isRival = !isUser && rivalName && person.name === rivalName;
          const shortName =
            person.name.split(' ').length > 1
              ? person.name.split(' ').slice(-1)[0]
              : person.name;

          return (
            <g key={`${slot.pos}-${idx}`}>
              {isUser && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="22"
                  fill="#10B981"
                  fillOpacity="0.22"
                  stroke="#34D399"
                  strokeWidth="1.2"
                />
              )}
              {isRival && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="20"
                  fill="#F59E0B"
                  fillOpacity="0.16"
                  stroke="#FBBF24"
                  strokeDasharray="3 2"
                  strokeWidth="1"
                />
              )}
              {/* Player Token */}
              <circle
                cx={cx}
                cy={cy}
                r="15"
                fill={isUser ? '#10B981' : isRival ? '#D97706' : primaryColor}
                stroke={isUser ? '#ECFDF5' : isRival ? '#FDE68A' : '#E2E8F0'}
                strokeWidth="2"
              />
              <text
                x={cx}
                y={cy + 4.5}
                textAnchor="middle"
                fill={isUser ? '#022C22' : '#FFFFFF'}
                fontSize="11"
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {person.squadNumber}
              </text>

              {/* Gold Captain Armband ('C') Tag on User Node */}
              {isUser && userIsCaptain && (
                <g>
                  <circle
                    cx={cx - 14}
                    cy={cy - 12}
                    r="7.2"
                    fill="#F59E0B"
                    stroke="#FEF9C3"
                    strokeWidth="1.2"
                  />
                  <text
                    x={cx - 14}
                    y={cy - 9}
                    textAnchor="middle"
                    fill="#0B1117"
                    fontSize="8.5"
                    fontWeight="900"
                    fontFamily="system-ui, -apple-system, sans-serif"
                  >
                    C
                  </text>
                </g>
              )}

              {/* OVR Mini Tag */}
              <rect
                x={cx + 9}
                y={cy - 18}
                width="19"
                height="13"
                rx="3"
                fill="#0B1117"
                stroke={isUser ? '#34D399' : '#475569'}
                strokeWidth="0.9"
              />
              <text
                x={cx + 18.5}
                y={cy - 8.5}
                textAnchor="middle"
                fill={isUser ? '#34D399' : '#F8FAFC'}
                fontSize="8.5"
                fontWeight="700"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {person.ovr}
              </text>

              {/* Player Name Plate */}
              <rect
                x={cx - 34}
                y={cy + 17}
                width="68"
                height="15"
                rx="4"
                fill="#0B1117"
                fillOpacity="0.88"
                stroke={isUser ? '#10B981' : isRival ? '#F59E0B' : 'rgba(148,163,184,0.35)'}
                strokeWidth="0.9"
              />
              <text
                x={cx}
                y={cy + 27.5}
                textAnchor="middle"
                fill={isUser ? '#6EE7B7' : isRival ? '#FDE68A' : '#F1F5F9'}
                fontSize="8.5"
                fontWeight="700"
              >
                {shortName.slice(0, 10)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
