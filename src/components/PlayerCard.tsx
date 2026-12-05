import React from 'react';
import { Club, Country, OffPitchEventCategory, PlayerProfile } from '../types/game';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';

interface PlayerCardProps {
  player: PlayerProfile;
  club: Club;
  nationality: Country;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({ player, club, nationality }) => {
  const tier =
    player.ovr >= 82
      ? {
          shell: 'from-[#3B2E12] via-[#1C2129] to-[#11171F] border-amber-400/70',
          accent: 'text-amber-300',
          divider: 'bg-amber-400/35',
          label: 'ELITE TIER',
        }
      : player.ovr >= 72
      ? {
          shell: 'from-[#103326] via-[#15222C] to-[#0E151D] border-emerald-400/60',
          accent: 'text-emerald-300',
          divider: 'bg-emerald-400/30',
          label: 'PRO TIER',
        }
      : {
          shell: 'from-[#1D2836] via-[#131C24] to-[#0E151D] border-slate-600/80',
          accent: 'text-slate-200',
          divider: 'bg-slate-600/40',
          label: 'RISING STAR',
        };

  const statCols: [string, number][] = [
    ['PAC', player.stats.pace],
    ['SHO', player.stats.shooting],
    ['PAS', player.stats.passing],
    ['DRI', player.stats.dribbling],
    ['DEF', player.stats.defending],
    ['PHY', player.stats.physical],
  ];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br ${tier.shell} p-4 shadow-xl select-none`}
    >
      {/* Decorative diagonal stadium light sweep */}
      <div
        className="pointer-events-none absolute -top-16 -right-16 w-44 h-44 rounded-full opacity-20 blur-2xl"
        style={{ backgroundColor: club.primaryColor }}
      />

      <div className="relative z-10 flex items-stretch gap-3">
        {/* Left OVR / Position / Flag / Club Crest Column */}
        <div className="flex flex-col items-center justify-between py-1 min-w-[60px]">
          <div className="text-center">
            <div className={`font-mono-num text-4xl font-black leading-none ${tier.accent}`}>
              {player.ovr}
            </div>
            <div className="font-mono-num text-xs font-bold text-white tracking-wider mt-1">
              {player.primaryPos}
            </div>
          </div>

          <div className={`w-8 h-px ${tier.divider} my-1.5`} />

          <div className="text-xl leading-none" title={nationality.nameTh}>
            {nationality.flag}
          </div>

          <div className={`w-8 h-px ${tier.divider} my-1.5`} />

          <ClubBadge club={club} size={36} />
        </div>

        {/* Right Portrait Avatar */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0B1117]/60">
            <PlayerAvatar avatar={player.avatar} size={154} />
          </div>
        </div>
      </div>

      {/* Player Nameplate */}
      <div className="relative z-10 mt-3 pt-2.5 border-t border-white/10 text-center">
        <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-slate-400">
          #{player.avatar.squadNumber} · {tier.label}
        </div>
        <h2 className="text-lg font-extrabold text-white tracking-tight truncate mt-0.5">
          {player.name}
        </h2>
      </div>

      {/* 6-Stat Summary Grid (FUT Style) */}
      <div className="relative z-10 mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5 bg-[#0B1117]/65 border border-white/10 rounded-xl px-3.5 py-2.5">
        {statCols.map(([key, val]) => (
          <div key={key} className="flex items-center justify-between text-xs">
            <span className="font-mono-num font-bold text-slate-400">{key}</span>
            <span
              className={`font-mono-num font-extrabold ${
                val >= 80 ? 'text-emerald-400' : val >= 68 ? 'text-white' : 'text-amber-300'
              }`}
            >
              {val}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const OffPitchSceneArt: React.FC<{ category?: OffPitchEventCategory; className?: string }> = ({
  category = 'TEAMMATE',
  className = 'h-12',
}) => {
  const accent =
    category === 'TEAMMATE'
      ? '#38BDF8'
      : category === 'COACH'
      ? '#34D399'
      : category === 'MEDIA' || category === 'FANS'
      ? '#FBBF24'
      : category === 'FITNESS'
      ? '#FB7185'
      : '#A78BFA';

  return (
    <svg
      viewBox="0 0 360 88"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full rounded-lg border border-slate-700/60 bg-[#0A1118] block ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="offpitch-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#162332" />
          <stop offset="65%" stopColor="#0E1721" />
          <stop offset="100%" stopColor="#091017" />
        </linearGradient>
        <radialGradient id="offpitch-glow" cx="74%" cy="35%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.32" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="360" height="88" fill="url(#offpitch-wall)" />
      <rect width="360" height="88" fill="url(#offpitch-glow)" />

      {/* Dressing Room Locker Bank */}
      <g>
        <rect x="14" y="14" width="24" height="62" rx="2" fill="#131E29" stroke="#243547" strokeWidth="1" />
        <rect x="42" y="14" width="24" height="62" rx="2" fill="#131E29" stroke="#243547" strokeWidth="1" />
        <rect x="70" y="14" width="28" height="62" rx="2" fill="#162533" stroke={accent} strokeOpacity="0.7" strokeWidth="1.2" />
        {/* Player Jersey Silhouette inside Locker */}
        <path
          d="M77 25 L84 21 L91 25 L94 33 L89 35 L89 51 H79 V35 L74 33 Z"
          fill={accent}
          fillOpacity="0.82"
        />
        <rect x="10" y="74" width="92" height="6" rx="1.5" fill="#1F2E3D" />
      </g>

      {/* Stadium Tunnel & Turf Glow */}
      <g>
        <path
          d="M142 82 V30 C142 12 184 12 184 30 V82 Z"
          fill="#0B2418"
          stroke="#1D4B34"
          strokeWidth="1.5"
        />
        <polygon points="148,82 178,82 171,36 155,36" fill="#10B981" fillOpacity="0.32" />
        <line x1="163" y1="36" x2="163" y2="82" stroke="#34D399" strokeOpacity="0.48" strokeWidth="1.1" />
      </g>

      {/* Tactical Clipboard & Category Prop */}
      <g>
        <rect x="216" y="16" width="68" height="50" rx="4" fill="#0F2D1E" stroke="#334155" strokeWidth="1.2" />
        <line x1="250" y1="16" x2="250" y2="66" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="250" cy="41" r="11" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="231" cy="30" r="3.4" fill={accent} />
        <circle cx="237" cy="52" r="3.4" fill={accent} />
        <circle cx="268" cy="35" r="3.4" fill="#F8FAFC" />
        <path d="M234 30 Q249 20 265 33" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="3 2" />
      </g>

      {/* Match Ball */}
      <g transform="translate(318, 48)">
        <circle cx="0" cy="0" r="12" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
        <polygon points="0,-5.5 5.2,-1.8 3.2,4.2 -3.2,4.2 -5.2,-1.8" fill="#0F172A" />
      </g>
    </svg>
  );
};

export const TrainingPitchArt: React.FC<{ className?: string }> = ({ className = 'h-11' }) => (
  <svg
    viewBox="0 0 360 88"
    preserveAspectRatio="xMidYMid slice"
    className={`w-full rounded-lg border border-emerald-800/60 bg-[#0B2318] block ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="train-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0C1824" />
        <stop offset="52%" stopColor="#0E291D" />
        <stop offset="100%" stopColor="#123D29" />
      </linearGradient>
    </defs>

    <rect width="360" height="88" fill="url(#train-sky)" />
    {/* Training Floodlights */}
    <rect x="34" y="9" width="22" height="7" rx="1.5" fill="#FDE68A" fillOpacity="0.88" />
    <polygon points="36,16 54,16 108,88 6,88" fill="#FEF3C7" fillOpacity="0.065" />
    <rect x="304" y="9" width="22" height="7" rx="1.5" fill="#FDE68A" fillOpacity="0.88" />
    <polygon points="306,16 324,16 354,88 252,88" fill="#FEF3C7" fillOpacity="0.065" />

    {/* Turf Surface & Lines */}
    <rect x="0" y="48" width="360" height="40" fill="#113B28" />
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
