import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import {
  CareerSave,
  InvestmentCategoryId,
  InvestmentHolding,
} from '../types/game';
import {
  INVESTMENT_CATEGORIES,
  MAX_ACTIVE_INVESTMENTS,
  getInvestmentCategoryDef,
  getPortfolioTotals,
  getSellProceedsEstimate,
} from '../utils/investments';
import { INVESTMENT_VISUAL_THEME, InvestmentBadge } from './InvestmentBadge';

interface InvestmentsModalProps {
  save: CareerSave;
  onBuy: (
    categoryId: InvestmentCategoryId,
    amount: number
  ) => { ok: true; message: string } | { ok: false; error: string };
  onSell: (
    holdingId: string
  ) => { ok: true; message: string } | { ok: false; error: string };
  onOpenPendingEvent?: () => void;
  onClose: () => void;
}

const BASE_STAKE_PRESETS = [1000, 5000, 15000, 50000, 150000];
const HIGH_ROLLER_STAKE_PRESETS = [10000, 50000, 150000, 500000, 1000000];

function formatSignedPct(pct: number): string {
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

function formatCompactMoney(amount: number): string {
  if (amount >= 1000000) {
    const m = amount / 1000000;
    return `€${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `€${(amount / 1000).toLocaleString()}k`;
  }
  return `€${amount.toLocaleString()}`;
}

export const InvestmentsModal: React.FC<InvestmentsModalProps> = ({
  save,
  onBuy,
  onSell,
  onOpenPendingEvent,
  onClose,
}) => {
  const holdings = save.investments ?? [];
  const totals = useMemo(() => getPortfolioTotals(holdings), [holdings]);

  const stakePresets = useMemo(
    () => (save.bankBalance >= 600000 ? HIGH_ROLLER_STAKE_PRESETS : BASE_STAKE_PRESETS),
    [save.bankBalance]
  );

  const initialStake = useMemo(() => {
    const affordable = [...stakePresets].reverse().find((amt) => save.bankBalance >= amt);
    return affordable ?? stakePresets[0];
  }, [save.bankBalance, stakePresets]);

  const [selectedStake, setSelectedStake] = useState<number>(initialStake);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const hasUnresolvedEvent = Boolean(
    save.pendingInvestmentEvent && !save.pendingInvestmentEvent.outcome
  );

  const handleBuyClick = (categoryId: InvestmentCategoryId) => {
    const res = onBuy(categoryId, selectedStake);
    if (res.ok) {
      setFeedback({ type: 'success', text: res.message });
    } else {
      setFeedback({ type: 'error', text: res.error });
    }
  };

  const handleSellClick = (holding: InvestmentHolding) => {
    const res = onSell(holding.id);
    if (res.ok) {
      setFeedback({ type: 'success', text: res.message });
    } else {
      setFeedback({ type: 'error', text: res.error });
    }
  };

  const portfolioPositive = totals.totalNetProfit >= 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="พอร์ตการลงทุนนักฟุตบอล"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18 }}
        className="bg-[#0F1721] border border-emerald-500/35 rounded-2xl max-w-4xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-4 my-auto shadow-2xl"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2 truncate">
              <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>พอร์ตการลงทุนส่วนตัว</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              อัปเดตตลาดทุกสิ้นเดือน · มีค่าธรรมเนียมซื้อขายและค่าดูแล
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างการลงทุน"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#18222D] hover:bg-[#223040] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-[#0B131C] border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>เงินสดคงเหลือ</span>
            </div>
            <div className="text-sm sm:text-base font-extrabold text-amber-300 font-mono-num tabular-nums mt-1">
              €{save.bankBalance.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl bg-[#0B131C] border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">เงินลงทุนรวม</div>
            <div className="text-sm sm:text-base font-extrabold text-slate-100 font-mono-num tabular-nums mt-1">
              €{totals.totalInvested.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl bg-[#0B131C] border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">มูลค่าพอร์ต</div>
            <div className="text-sm sm:text-base font-extrabold text-white font-mono-num tabular-nums mt-1">
              €{totals.totalCurrentValue.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl bg-[#0B131C] border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">กำไร / ขาดทุน</div>
            <div
              className={`text-sm sm:text-base font-extrabold font-mono-num tabular-nums mt-1 flex items-center gap-1 ${
                holdings.length === 0
                  ? 'text-slate-400'
                  : portfolioPositive
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
            >
              {holdings.length > 0 &&
                (portfolioPositive ? (
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 shrink-0" />
                ))}
              <span>
                {holdings.length === 0 ? '0.0%' : formatSignedPct(totals.totalReturnPct)}
              </span>
            </div>
          </div>
        </div>

        {/* Pending High-Stakes Event Callout */}
        {hasUnresolvedEvent && save.pendingInvestmentEvent && onOpenPendingEvent && (
          <div className="rounded-xl bg-amber-950/35 border border-amber-400/50 p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-amber-200 truncate">
                  ด่วน! {save.pendingInvestmentEvent.title}
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {save.pendingInvestmentEvent.holdingName}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenPendingEvent}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
            >
              ตัดสินใจทันที
            </button>
          </div>
        )}

        {/* Latest Monthly Market Update Line */}
        {save.lastInvestmentUpdate && (
          <div className="text-xs text-slate-300 bg-[#0B131C] border border-slate-800 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono-num tabular-nums">
            <span>
              อัปเดตตลาดเดือนล่าสุด (S{save.lastInvestmentUpdate.season} W
              {save.lastInvestmentUpdate.week})
            </span>
            <span className="flex items-center gap-2">
              <span
                className={`font-bold ${
                  save.lastInvestmentUpdate.netChangePct >= 0
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                }`}
              >
                {formatSignedPct(save.lastInvestmentUpdate.netChangePct)}
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-400">
                ค่าดูแล €{save.lastInvestmentUpdate.holdingFeesPaid.toLocaleString()}
              </span>
            </span>
          </div>
        )}

        {/* Action Feedback */}
        {feedback && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs border ${
              feedback.type === 'success'
                ? 'bg-emerald-950/45 border-emerald-500/50 text-emerald-200'
                : 'bg-rose-950/50 border-rose-500/50 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Active Positions List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <h4 className="font-extrabold text-slate-200">
              สินทรัพย์ที่ถืออยู่ ({holdings.length}/{MAX_ACTIVE_INVESTMENTS})
            </h4>
            {holdings.length > 0 && (
              <span className="text-[11px] text-slate-400">
                หักค่าธรรมเนียมขาย 1.5–2% เมื่อปิดสถานะ
              </span>
            )}
          </div>

          {holdings.length === 0 ? (
            <div className="rounded-xl bg-[#0B131C] border border-slate-800 px-4 py-5 text-center text-xs text-slate-400">
              ยังไม่มีรายการลงทุนในพอร์ต — เลือกวงเงินและหมวดด้านล่างเพื่อเริ่มต้น
            </div>
          ) : (
            <div className="space-y-2">
              {holdings.map((holding) => {
                const cat = getInvestmentCategoryDef(holding.categoryId);
                const estimate = getSellProceedsEstimate(holding);
                const rawDiff = holding.currentValue - holding.investedAmount;
                const rawPct =
                  holding.investedAmount > 0
                    ? Number(((rawDiff / holding.investedAmount) * 100).toFixed(1))
                    : 0;
                const isGain = rawDiff >= 0;

                const theme = INVESTMENT_VISUAL_THEME[holding.categoryId];

                return (
                  <div
                    key={holding.id}
                    className={`rounded-xl ${theme.cardGradientClass} border ${theme.cardBorderClass} ${theme.cardHoverBorderClass} p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <InvestmentBadge
                        categoryId={holding.categoryId}
                        holdingName={holding.name}
                        size={44}
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-white truncate">
                          {holding.name}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          <span className={`font-semibold ${theme.titleAccentClass}`}>
                            {cat.shortLabelTh}
                          </span>
                          <span className="text-slate-600 mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono-num">
                            ถือ {holding.monthsHeld} เดือน
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/80">
                      <div className="grid grid-cols-3 gap-2 sm:gap-4 font-mono-num tabular-nums">
                        <div className="text-left sm:text-right">
                          <div className="text-[10px] text-slate-400">เงินลงทุน</div>
                          <div className="text-xs font-bold text-slate-300">
                            €{holding.investedAmount.toLocaleString()}
                          </div>
                        </div>
                        <div className="text-center sm:text-right">
                          <div className="text-[10px] text-slate-400">มูลค่า</div>
                          <div className="text-xs font-extrabold text-white">
                            €{holding.currentValue.toLocaleString()}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400">กำไร/ขาดทุน</div>
                          <div
                            className={`text-xs font-extrabold ${
                              isGain ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatSignedPct(rawPct)}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSellClick(holding)}
                        className="w-full sm:w-auto min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/45 text-rose-200 text-xs font-extrabold font-mono-num tabular-nums cursor-pointer whitespace-nowrap shrink-0"
                      >
                        ขาย · €{estimate.netProceeds.toLocaleString()}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Stake Preset Strip + 5 Investment Categories */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold text-slate-200">
              ลงทุนเพิ่ม (5 หมวดไลฟ์สไตล์นักฟุตบอล)
            </h4>
            <div className="flex flex-wrap items-center gap-1.5">
              {stakePresets.map((amt) => {
                const active = selectedStake === amt;
                const affordable = save.bankBalance >= amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSelectedStake(amt)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-extrabold font-mono-num tabular-nums border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                        : affordable
                        ? 'bg-[#0B131C] border-slate-700 text-slate-200 hover:border-slate-500'
                        : 'bg-[#0B131C] border-slate-800 text-slate-500'
                    }`}
                  >
                    {formatCompactMoney(amt)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {INVESTMENT_CATEGORIES.map((cat) => {
              const portfolioFull = holdings.length >= MAX_ACTIVE_INVESTMENTS;
              const belowMin = selectedStake < cat.minInvest;
              const insufficientCash = save.bankBalance < selectedStake;
              const canBuy = !portfolioFull && !belowMin && !insufficientCash;

              let ctaLabel = `ซื้อ · ${formatCompactMoney(selectedStake)}`;
              if (portfolioFull) ctaLabel = 'พอร์ตเต็มแล้ว';
              else if (belowMin) ctaLabel = `ขั้นต่ำ €${cat.minInvest.toLocaleString()}`;
              else if (insufficientCash) ctaLabel = 'เงินสดไม่พอ';

              const theme = INVESTMENT_VISUAL_THEME[cat.id];

              return (
                <div
                  key={cat.id}
                  className={`rounded-xl ${theme.cardGradientClass} border ${theme.cardBorderClass} ${theme.cardHoverBorderClass} p-3.5 flex flex-col justify-between gap-3 transition-colors`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start gap-2.5">
                      <InvestmentBadge categoryId={cat.id} size={46} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                          {cat.nameTh}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className={`text-[11px] font-semibold ${theme.titleAccentClass}`}>
                            เสี่ยง: {cat.riskLabelTh}
                          </span>
                          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((lvl) => (
                              <span
                                key={lvl}
                                className={`h-1.5 w-2.5 rounded-xs ${
                                  lvl <= theme.riskDots ? theme.riskBarClass : 'bg-slate-800'
                                }`}
                              />
                            ))}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                          {cat.rangeLabelTh}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-300/90 leading-relaxed">{cat.vibeTh}</p>
                  </div>

                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => handleBuyClick(cat.id)}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold font-mono-num tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                      canBuy
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-[#16202A] border border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {ctaLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
