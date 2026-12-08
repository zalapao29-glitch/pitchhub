import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Briefcase,
  CalendarDays,
  Crown,
  Dumbbell,
  Flag,
  Handshake,
  HeartPulse,
  MessageSquareQuote,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { ActionFeedbackChip, ActionFeedbackItem } from '../types/game';

interface ActionFeedbackOverlayProps {
  items: ActionFeedbackItem[];
}

const CHIP_TONE_CLASS: Record<ActionFeedbackChip['tone'], string> = {
  emerald: 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200',
  amber: 'bg-amber-500/20 border-amber-400/55 text-amber-200',
  rose: 'bg-rose-500/20 border-rose-400/55 text-rose-200',
  sky: 'bg-sky-500/20 border-sky-400/55 text-sky-200',
  gold: 'bg-gradient-to-r from-amber-400/30 to-yellow-400/25 border-amber-300/75 text-amber-100',
};

const KIND_STYLE: Record<
  ActionFeedbackItem['kind'],
  { border: string; ringColor: string; sweepClass: string; hasBurst: boolean; icon: React.ReactNode }
> = {
  train: {
    border: 'border-emerald-400/60 bg-[#0A1918]/94 shadow-[0_14px_34px_rgba(16,185,129,0.22)]',
    ringColor: 'border-emerald-400/70',
    sweepClass: 'via-emerald-300/20',
    hasBurst: true,
    icon: <Dumbbell className="w-4 h-4 text-emerald-400 shrink-0" />,
  },
  day: {
    border: 'border-amber-400/50 bg-[#141720]/92',
    ringColor: 'border-amber-400/55',
    sweepClass: 'via-amber-300/15',
    hasBurst: false,
    icon: <CalendarDays className="w-4 h-4 text-amber-400 shrink-0" />,
  },
  match: {
    border: 'border-sky-400/60 bg-[#0B1724]/94 shadow-[0_14px_34px_rgba(56,189,248,0.22)]',
    ringColor: 'border-sky-400/70',
    sweepClass: 'via-sky-300/22',
    hasBurst: true,
    icon: <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />,
  },
  objective: {
    border: 'border-amber-300/80 bg-[#1B1609]/95 shadow-[0_14px_36px_rgba(245,158,11,0.34)]',
    ringColor: 'border-amber-300/85',
    sweepClass: 'via-amber-200/28',
    hasBurst: true,
    icon: <Trophy className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  interview: {
    border: 'border-sky-400/55 bg-[#0C1725]/94',
    ringColor: 'border-sky-400/60',
    sweepClass: 'via-sky-300/15',
    hasBurst: false,
    icon: <MessageSquareQuote className="w-4 h-4 text-sky-300 shrink-0" />,
  },
  shop: {
    border: 'border-emerald-400/60 bg-[#0A1D18]/94',
    ringColor: 'border-emerald-400/65',
    sweepClass: 'via-emerald-300/18',
    hasBurst: true,
    icon: <ShoppingBag className="w-4 h-4 text-emerald-300 shrink-0" />,
  },
  injury: {
    border: 'border-rose-400/60 bg-[#1E0C12]/94',
    ringColor: 'border-rose-400/70',
    sweepClass: 'via-rose-300/18',
    hasBurst: false,
    icon: <HeartPulse className="w-4 h-4 text-rose-300 shrink-0" />,
  },
  bond: {
    border: 'border-sky-400/60 bg-[#0B1926]/94',
    ringColor: 'border-sky-400/60',
    sweepClass: 'via-sky-300/15',
    hasBurst: false,
    icon: <Handshake className="w-4 h-4 text-sky-300 shrink-0" />,
  },
  transfer: {
    border: 'border-amber-400/70 bg-[#16150B]/95 shadow-[0_14px_34px_rgba(245,158,11,0.24)]',
    ringColor: 'border-amber-300/75',
    sweepClass: 'via-amber-200/24',
    hasBurst: true,
    icon: <Briefcase className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  milestone: {
    border: 'border-emerald-400/80 bg-[#0C1D17]/95 shadow-[0_14px_36px_rgba(16,185,129,0.32)]',
    ringColor: 'border-amber-300/85',
    sweepClass: 'via-amber-200/28',
    hasBurst: true,
    icon: <Award className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  trait: {
    border: 'border-amber-300/90 bg-gradient-to-r from-[#281C08]/96 to-[#131922]/96 shadow-[0_16px_40px_rgba(245,158,11,0.38)]',
    ringColor: 'border-amber-300',
    sweepClass: 'via-amber-200/35',
    hasBurst: true,
    icon: <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  intl: {
    border: 'border-amber-300/85 bg-gradient-to-r from-[#0C211D]/96 to-[#1A1A0E]/96 shadow-[0_16px_40px_rgba(251,191,36,0.32)]',
    ringColor: 'border-amber-300',
    sweepClass: 'via-amber-200/32',
    hasBurst: true,
    icon: <Flag className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  euro: {
    border: 'border-blue-400/80 bg-gradient-to-r from-[#091538]/96 to-[#13224A]/96 shadow-[0_16px_40px_rgba(59,130,246,0.38)]',
    ringColor: 'border-amber-300',
    sweepClass: 'via-amber-200/32',
    hasBurst: true,
    icon: <Trophy className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  award: {
    border: 'border-amber-300/90 bg-gradient-to-r from-[#241A06]/96 to-[#131924]/96 shadow-[0_18px_44px_rgba(251,191,36,0.42)]',
    ringColor: 'border-amber-300',
    sweepClass: 'via-amber-200/40',
    hasBurst: true,
    icon: <Trophy className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  sponsor: {
    border: 'border-amber-400/75 bg-gradient-to-r from-[#1A1609]/96 to-[#0E1821]/96 shadow-[0_16px_38px_rgba(245,158,11,0.30)]',
    ringColor: 'border-amber-300',
    sweepClass: 'via-amber-200/28',
    hasBurst: true,
    icon: <Crown className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  captain: {
    border: 'border-amber-300/95 bg-gradient-to-r from-[#2D2006]/96 to-[#141920]/96 shadow-[0_18px_46px_rgba(251,191,36,0.45)]',
    ringColor: 'border-amber-200',
    sweepClass: 'via-amber-200/40',
    hasBurst: true,
    icon: <Crown className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  record: {
    border: 'border-amber-300 bg-gradient-to-r from-[#342204]/98 via-[#1E190C]/98 to-[#121923]/98 shadow-[0_20px_48px_rgba(251,191,36,0.5)]',
    ringColor: 'border-amber-200',
    sweepClass: 'via-amber-100/45',
    hasBurst: true,
    icon: <Trophy className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  invest: {
    border: 'border-emerald-400/75 bg-gradient-to-r from-[#0A1F18]/96 to-[#0E1824]/96 shadow-[0_14px_34px_rgba(16,185,129,0.28)]',
    ringColor: 'border-emerald-300',
    sweepClass: 'via-emerald-200/28',
    hasBurst: true,
    icon: <TrendingUp className="w-4 h-4 text-emerald-300 shrink-0" />,
  },
};

export const ActionFeedbackOverlay: React.FC<ActionFeedbackOverlayProps> = ({ items }) => {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-[75] w-[calc(100%-1.5rem)] max-w-md flex flex-col items-center gap-2"
    >
      <AnimatePresence initial={false}>
        {items.map((item) => {
          const style = KIND_STYLE[item.kind];
          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 440, damping: 28, mass: 0.78 }}
              className={`pointer-events-none relative overflow-hidden w-full rounded-xl border backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.55)] px-3.5 py-2.5 flex flex-col gap-1.5 ${style.border}`}
            >
              {/* Non-blocking kinetic light sweep */}
              {style.hasBurst && (
                <motion.div
                  aria-hidden="true"
                  initial={{ x: '-120%', opacity: 0.8 }}
                  animate={{ x: '220%', opacity: 0 }}
                  transition={{ duration: 0.58, ease: 'easeOut' }}
                  className={`pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent ${style.sweepClass} to-transparent`}
                />
              )}

              <div className="relative z-10 flex items-center gap-2 text-xs font-extrabold text-white">
                <span className="relative inline-flex items-center justify-center shrink-0">
                  {style.hasBurst && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ scale: 0.65, opacity: 0.85 }}
                      animate={{ scale: 2.0, opacity: 0 }}
                      transition={{ duration: 0.52, ease: 'easeOut' }}
                      className={`pointer-events-none absolute inset-0 rounded-full border ${style.ringColor}`}
                    />
                  )}
                  {style.icon}
                </span>
                <span className="truncate">{item.title}</span>
              </div>
              <div className="relative z-10 flex flex-wrap items-center gap-1.5">
                {item.chips.map((chip, idx) => (
                  <motion.span
                    key={`${item.id}_c_${idx}`}
                    initial={{ opacity: 0, scale: 0.86 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: Math.min(0.2, idx * 0.04), duration: 0.18 }}
                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold font-mono-num ${CHIP_TONE_CLASS[chip.tone]}`}
                  >
                    {chip.label}
                  </motion.span>
                ))}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
