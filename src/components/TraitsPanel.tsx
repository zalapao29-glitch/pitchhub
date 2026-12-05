import React, { useId } from 'react';
import {
  CheckCircle2,
  CircleDashed,
  Crown,
  Flame,
  Lock,
  Navigation,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { CareerSave, PlayerTraitDef, PlayerTraitId } from '../types/game';
import { PLAYER_TRAITS, getTraitProgress } from '../utils/engine';

interface TraitBadgeEmblemProps {
  traitId: PlayerTraitId;
  unlocked?: boolean;
  size?: number;
  title?: string;
}

export const TraitBadgeEmblem: React.FC<TraitBadgeEmblemProps> = ({
  traitId,
  unlocked = true,
  size = 38,
  title,
}) => {
  const uid = useId().replace(/:/g, '');
  const palette =
    traitId === 'clinical_finisher'
      ? { rim: '#FBBF24', bgTop: '#452408', bgBot: '#181007', iconColor: 'text-amber-300' }
      : traitId === 'killer_pass'
      ? { rim: '#38BDF8', bgTop: '#0B2F4A', bgBot: '#091622', iconColor: 'text-sky-300' }
      : traitId === 'speedster'
      ? { rim: '#34D399', bgTop: '#0A3628', bgBot: '#081813', iconColor: 'text-emerald-300' }
      : traitId === 'team_leader'
      ? { rim: '#FDE047', bgTop: '#3E2F08', bgBot: '#181408', iconColor: 'text-yellow-300' }
      : traitId === 'pressing_machine'
      ? { rim: '#FB7185', bgTop: '#431120', bgBot: '#19090F', iconColor: 'text-rose-300' }
      : { rim: '#A78BFA', bgTop: '#29174A', bgBot: '#120C21', iconColor: 'text-violet-300' };

  const iconSize = Math.max(12, Math.round(size * 0.44));

  const renderIcon = () => {
    switch (traitId) {
      case 'clinical_finisher':
        return <Target style={{ width: iconSize, height: iconSize }} />;
      case 'killer_pass':
        return <Navigation style={{ width: iconSize, height: iconSize }} />;
      case 'speedster':
        return <Zap style={{ width: iconSize, height: iconSize }} />;
      case 'team_leader':
        return <Crown style={{ width: iconSize, height: iconSize }} />;
      case 'pressing_machine':
        return <Flame style={{ width: iconSize, height: iconSize }} />;
      case 'shot_stopper':
        return <ShieldCheck style={{ width: iconSize, height: iconSize }} />;
    }
  };

  return (
    <div
      title={title}
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 44 44" className="w-full h-full block" aria-hidden="true">
        <defs>
          <linearGradient id={`tr-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={unlocked ? palette.bgTop : '#16202B'} />
            <stop offset="100%" stopColor={unlocked ? palette.bgBot : '#0B1117'} />
          </linearGradient>
        </defs>
        <polygon
          points="22,2 40,12 40,32 22,42 4,32 4,12"
          fill={`url(#tr-${uid})`}
          stroke={unlocked ? palette.rim : '#334155'}
          strokeWidth={unlocked ? '2.2' : '1.4'}
          strokeLinejoin="round"
        />
        {unlocked && (
          <polygon
            points="22,6 36,14 36,30 22,38 8,30 8,14"
            fill="none"
            stroke={palette.rim}
            strokeOpacity="0.32"
            strokeWidth="1"
          />
        )}
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center ${
          unlocked ? palette.iconColor : 'text-slate-500'
        }`}
      >
        {renderIcon()}
      </span>
    </div>
  );
};

interface PlayerTraitsPanelProps {
  save: CareerSave;
}

export const PlayerTraitsPanel: React.FC<PlayerTraitsPanelProps> = ({ save }) => {
  const entries = PLAYER_TRAITS.map((def) => ({
    def,
    progress: getTraitProgress(save, def),
  }));
  const unlockedCount = entries.filter((e) => e.progress.unlocked).length;

  return (
    <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <h3 className="text-base font-bold text-white">
              สไตล์การเล่นและสกิลติดตัว (Playstyles &amp; Traits)
            </h3>
            <p className="text-xs text-slate-400">
              สกิลพิเศษที่ปลดล็อกจากค่าพลังและผลงานจริง ช่วยเพิ่มโอกาสสำเร็จในจังหวะสำคัญและเคมีทีม
            </p>
          </div>
        </div>
        <div className="font-mono-num text-xs font-bold text-amber-300">
          ปลดล็อก {unlockedCount}/{PLAYER_TRAITS.length} สกิล
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {entries.map(({ def, progress }) => {
          const { unlocked, pct, requirements, unlockedMeta } = progress;
          return (
            <div
              key={def.id}
              className={`relative overflow-hidden rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                unlocked
                  ? 'border-amber-400/55 bg-gradient-to-br from-[#241B0B]/80 via-[#141C24] to-[#0D141B] shadow-[0_10px_28px_rgba(245,158,11,0.12)]'
                  : 'border-slate-800 bg-[#0E151D]/90'
              }`}
            >
              {unlocked && (
                <div
                  className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-amber-400/12 blur-2xl"
                  aria-hidden="true"
                />
              )}

              <div className="relative z-10 flex items-start gap-3">
                <TraitBadgeEmblem traitId={def.id} unlocked={unlocked} size={42} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4
                      className={`text-sm font-extrabold truncate ${
                        unlocked ? 'text-amber-200' : 'text-slate-200'
                      }`}
                    >
                      {def.nameTh}
                    </h4>
                    {unlocked ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        ปลดล็อกแล้ว
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 shrink-0">
                        <Lock className="w-3 h-3" />
                        ยังไม่ปลดล็อก
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-400">
                    {def.nameEn}
                    {unlockedMeta && (
                      <span>
                        {' '}
                        · S{unlockedMeta.unlockedSeason} W{unlockedMeta.unlockedWeek}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs leading-relaxed mt-1.5 ${
                      unlocked ? 'text-emerald-200 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {def.effectText}
                  </p>
                </div>
              </div>

              <div className="relative z-10 pt-2 border-t border-white/8 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">เงื่อนไข: {def.conditionText}</span>
                  <span
                    className={`font-mono-num font-bold ${
                      unlocked ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {pct}%
                  </span>
                </div>

                <div className="space-y-1">
                  {requirements.map((req) => (
                    <div
                      key={req.label}
                      className="flex items-center justify-between text-[11px]"
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          req.met ? 'text-emerald-300' : 'text-slate-400'
                        }`}
                      >
                        {req.met ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                        ) : (
                          <CircleDashed className="w-3 h-3 text-slate-500 shrink-0" />
                        )}
                        {req.label}
                      </span>
                      <span
                        className={`font-mono-num font-bold ${
                          req.met ? 'text-emerald-300' : 'text-slate-300'
                        }`}
                      >
                        {req.currentText}
                      </span>
                    </div>
                  ))}
                </div>

                {!unlocked && (
                  <div className="h-1.5 bg-[#090E14] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

interface TraitUnlockModalProps {
  traits: PlayerTraitDef[];
  onViewProfile: () => void;
  onClose: () => void;
}

export const TraitUnlockModal: React.FC<TraitUnlockModalProps> = ({
  traits,
  onViewProfile,
  onClose,
}) => {
  if (traits.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-[82] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ปลดล็อกสกิลติดตัวใหม่"
    >
      <div className="relative overflow-hidden w-full max-w-md rounded-2xl border-2 border-amber-400/75 bg-gradient-to-b from-[#251B0B] via-[#131C24] to-[#0B1218] shadow-[0_24px_64px_rgba(245,158,11,0.35)] p-5 sm:p-6 space-y-4">
        <div
          className="pointer-events-none absolute inset-y-0 w-28 bg-gradient-to-r from-transparent via-amber-200/18 to-transparent animate-card-sheen"
          aria-hidden="true"
        />

        <div className="relative z-10 text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-300">
            <Sparkles className="w-4 h-4" />
            <span>ปลดล็อกสกิลติดตัวใหม่!</span>
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-white">
            สไตล์การเล่นประจำตัวพร้อมใช้งานแล้ว
          </h3>
        </div>

        <div className="relative z-10 space-y-2.5">
          {traits.map((trait) => (
            <div
              key={trait.id}
              className="rounded-xl border border-amber-400/45 bg-[#0B1117]/85 p-3.5 flex items-start gap-3"
            >
              <TraitBadgeEmblem traitId={trait.id} unlocked size={46} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-extrabold text-amber-200">{trait.nameTh}</div>
                <div className="text-[11px] font-mono-num text-slate-400">{trait.nameEn}</div>
                <div className="text-xs text-emerald-300 font-medium mt-1">
                  {trait.effectText}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onViewProfile}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#19242E] hover:bg-[#22313F] border border-amber-400/50 text-xs font-bold text-amber-200 transition-colors cursor-pointer"
          >
            ดูในข้อมูลนักเตะ
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
          >
            เยี่ยมเลย!
          </button>
        </div>
      </div>
    </div>
  );
};
