import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Building2,
  Coins,
  Cpu,
  Sparkles,
  TrendingUp,
  UtensilsCrossed,
  Watch,
  X,
} from 'lucide-react';
import {
  InvestmentCategoryId,
  InvestmentDecisionEvent,
} from '../types/game';

interface InvestmentEventModalProps {
  event: InvestmentDecisionEvent;
  bankBalance: number;
  holdingCurrentValue?: number;
  onSelectChoice: (choice: 'A' | 'B') => { ok: boolean; error?: string };
  onClose: () => void;
}

const EVENT_ICON: Record<InvestmentCategoryId, React.ReactNode> = {
  luxury_watches: <Watch className="w-5 h-5 text-amber-300 shrink-0" />,
  hospitality: <UtensilsCrossed className="w-5 h-5 text-orange-300 shrink-0" />,
  tech_startup: <Cpu className="w-5 h-5 text-sky-300 shrink-0" />,
  crypto: <Coins className="w-5 h-5 text-violet-300 shrink-0" />,
  real_estate: <Building2 className="w-5 h-5 text-emerald-300 shrink-0" />,
};

export const InvestmentEventModal: React.FC<InvestmentEventModalProps> = ({
  event,
  bankBalance,
  holdingCurrentValue,
  onSelectChoice,
  onClose,
}) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const outcome = event.outcome;
  const optionACost = event.optionA.cashCost ?? 0;
  const canAffordA = optionACost === 0 || bankBalance >= optionACost;

  const handleChoose = (choice: 'A' | 'B') => {
    const res = onSelectChoice(choice);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    } else {
      setErrorMsg(null);
    }
  };

  const isSetback = event.kind === 'setback';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={event.title}
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18 }}
        className="bg-[#0F1721] border border-amber-400/45 rounded-2xl max-w-lg w-full p-4 sm:p-6 space-y-4 my-auto shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                isSetback
                  ? 'bg-rose-950/45 border-rose-400/45'
                  : 'bg-emerald-950/45 border-emerald-400/45'
              }`}
            >
              {EVENT_ICON[event.categoryId]}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                {isSetback ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
                <span>ข่าวด่วนพอร์ตลงทุน</span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-300 truncate">{event.holdingName}</span>
              </div>
              <h3 className="text-base font-extrabold text-white mt-0.5 leading-snug">
                {event.title}
              </h3>
            </div>
          </div>

          {outcome && (
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#18222D] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Context Meta */}
        {!outcome && holdingCurrentValue !== undefined && (
          <div className="text-xs text-slate-300 bg-[#0B131C] border border-slate-800 rounded-xl px-3.5 py-2 flex items-center justify-between font-mono-num tabular-nums">
            <span>มูลค่าพอร์ตรายการนี้: €{holdingCurrentValue.toLocaleString()}</span>
            <span className="text-amber-300">เงินสด: €{bankBalance.toLocaleString()}</span>
          </div>
        )}

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{event.description}</p>

        {errorMsg && (
          <div className="rounded-xl bg-rose-950/50 border border-rose-500/50 px-3 py-2 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {!outcome ? (
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={!canAffordA}
              onClick={() => handleChoose('A')}
              className={`w-full min-h-[52px] text-left rounded-xl border px-4 py-3 transition-colors cursor-pointer ${
                canAffordA
                  ? isSetback
                    ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/55 text-white'
                    : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-slate-950'
                  : 'bg-[#16202A] border-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <div className="text-xs sm:text-sm font-extrabold">
                {canAffordA
                  ? event.optionA.label
                  : `${event.optionA.label} (เงินสดไม่พอ)`}
              </div>
              <div
                className={`text-[11px] mt-0.5 ${
                  canAffordA && !isSetback ? 'text-slate-900 font-medium' : 'text-slate-400'
                }`}
              >
                {event.optionA.hint}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleChoose('B')}
              className="w-full min-h-[52px] text-left rounded-xl bg-[#0B131C] hover:bg-[#14202E] border border-slate-700 hover:border-slate-500 px-4 py-3 text-white transition-colors cursor-pointer"
            >
              <div className="text-xs sm:text-sm font-extrabold">{event.optionB.label}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{event.optionB.hint}</div>
            </button>
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            <div className="rounded-xl bg-[#0B131C] border border-emerald-500/40 p-3.5 space-y-2">
              <div className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>ผลลัพธ์การตัดสินใจ</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {outcome.summaryText}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              รับทราบ
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
