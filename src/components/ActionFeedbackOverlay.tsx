import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Dumbbell,
  Handshake,
  HeartPulse,
  MessageSquareQuote,
  ShoppingBag,
  Sparkles,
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
  { border: string; icon: React.ReactNode }
> = {
  train: {
    border: 'border-emerald-400/50 bg-[#0A1918]/92',
    icon: <Dumbbell className="w-4 h-4 text-emerald-400 shrink-0" />,
  },
  day: {
    border: 'border-amber-400/50 bg-[#141720]/92',
    icon: <CalendarDays className="w-4 h-4 text-amber-400 shrink-0" />,
  },
  match: {
    border: 'border-sky-400/50 bg-[#0B1724]/92',
    icon: <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />,
  },
  objective: {
    border: 'border-amber-300/75 bg-[#1B1609]/95 shadow-[0_14px_34px_rgba(245,158,11,0.32)]',
    icon: <Trophy className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  interview: {
    border: 'border-sky-400/55 bg-[#0C1725]/94',
    icon: <MessageSquareQuote className="w-4 h-4 text-sky-300 shrink-0" />,
  },
  shop: {
    border: 'border-emerald-400/60 bg-[#0A1D18]/94',
    icon: <ShoppingBag className="w-4 h-4 text-emerald-300 shrink-0" />,
  },
  injury: {
    border: 'border-rose-400/60 bg-[#1E0C12]/94',
    icon: <HeartPulse className="w-4 h-4 text-rose-300 shrink-0" />,
  },
  bond: {
    border: 'border-sky-400/60 bg-[#0B1926]/94',
    icon: <Handshake className="w-4 h-4 text-sky-300 shrink-0" />,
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
              initial={{ opacity: 0, y: 20, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -18, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.8 }}
              className={`w-full rounded-xl border backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.55)] px-3.5 py-2.5 flex flex-col gap-1.5 ${style.border}`}
            >
              <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                {style.icon}
                <span className="truncate">{item.title}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {item.chips.map((chip, idx) => (
                  <motion.span
                    key={`${item.id}_c_${idx}`}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: Math.min(0.25, idx * 0.045), duration: 0.2 }}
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
