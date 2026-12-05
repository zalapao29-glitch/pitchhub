import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Dumbbell,
  Flame,
  HeartPulse,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  LifestyleShopItem,
  PlayerProfile,
  ShopItemCategory,
  ShopPurchaseResult,
} from '../types/game';
import { LIFESTYLE_SHOP_ITEMS } from '../utils/engine';

interface LifestyleShopModalProps {
  player: PlayerProfile;
  bankBalance: number;
  onPurchase: (
    itemId: string
  ) => { ok: true; result: ShopPurchaseResult } | { ok: false; error: string };
  onClose: () => void;
}

const CATEGORY_TABS: { id: 'all' | ShopItemCategory; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'recovery', label: 'ฟื้นฟูร่างกาย' },
  { id: 'training', label: 'เสริมการซ้อม' },
  { id: 'lifestyle', label: 'ไลฟ์สไตล์ & กำลังใจ' },
];

const CATEGORY_ICON: Record<ShopItemCategory, React.ReactNode> = {
  recovery: <HeartPulse className="w-4 h-4 text-emerald-400 shrink-0" />,
  training: <Dumbbell className="w-4 h-4 text-amber-400 shrink-0" />,
  lifestyle: <Users className="w-4 h-4 text-sky-400 shrink-0" />,
};

function getDisabledReason(
  item: LifestyleShopItem,
  player: PlayerProfile,
  bankBalance: number
): string | null {
  if (bankBalance < item.price) {
    return 'เงินไม่พอ';
  }
  if (item.grantTrainingBoost && player.trainingBoostActive) {
    return 'เปิดใช้งานแล้ว';
  }
  if (item.grantInjuryShield && player.injuryShieldActive) {
    return 'เปิดใช้งานแล้ว';
  }
  if (item.id === 'cryo_session' && player.fatigue === 0) {
    return 'ฟิต 100% อยู่แล้ว';
  }
  if (item.id === 'private_physio' && player.fatigue === 0 && player.injuryWeeks === 0) {
    return 'ฟิตสมบูรณ์อยู่แล้ว';
  }
  return null;
}

export const LifestyleShopModal: React.FC<LifestyleShopModalProps> = ({
  player,
  bankBalance,
  onPurchase,
  onClose,
}) => {
  const [category, setCategory] = useState<'all' | ShopItemCategory>('all');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const visibleItems = useMemo(
    () =>
      category === 'all'
        ? LIFESTYLE_SHOP_ITEMS
        : LIFESTYLE_SHOP_ITEMS.filter((item) => item.category === category),
    [category]
  );

  const handleBuy = (itemId: string) => {
    const res = onPurchase(itemId);
    if (res.ok) {
      setFeedback({ type: 'success', text: res.result.message });
    } else {
      setFeedback({ type: 'error', text: res.error });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="bg-[#101822] border border-emerald-500/35 rounded-2xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-4 my-auto shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-2 text-xs text-emerald-400 font-semibold">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>ร้านค้า &amp; บริการดูแลนักเตะ</span>
            </div>
            <h3 className="text-lg font-extrabold text-white">
              ใช้เงินค่าเหนื่อยพัฒนาตัวเอง &amp; ฟื้นฟูร่างกาย
            </h3>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-mono-num font-bold text-amber-300">
                <Wallet className="w-3.5 h-3.5 text-amber-400" />
                ยอดเงินคงเหลือ €{bankBalance.toLocaleString()}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono-num">
                ความล้า <strong className="text-white">{player.fatigue}%</strong>
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono-num">
                ขวัญกำลังใจ <strong className="text-emerald-300">{player.morale}%</strong>
              </span>
              {player.injuryWeeks > 0 && (
                <>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="font-mono-num text-rose-400 font-bold">
                    บาดเจ็บ {player.injuryWeeks} สัปดาห์
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดร้านค้า"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#18222D] hover:bg-[#223040] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Training Buffs Status Line */}
        {(player.trainingBoostActive || player.injuryShieldActive) && (
          <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/40 px-3.5 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-200">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" />
              บัฟรอใช้งานในการซ้อมทักษะครั้งถัดไป:
            </span>
            {player.trainingBoostActive && (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                โปรโภชนาการ (+1 พลัง &amp; ลดล้าซ้อม)
              </span>
            )}
            {player.injuryShieldActive && (
              <span className="inline-flex items-center gap-1 font-semibold text-sky-200">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                ป้องกันบาดเจ็บ Prehab (-75% เสี่ยงเจ็บ)
              </span>
            )}
          </div>
        )}

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                category === tab.id
                  ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                  : 'bg-[#0B1117] border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs border flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-950/45 border-emerald-500/50 text-emerald-200'
                : 'bg-rose-950/50 border-rose-500/50 text-rose-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibleItems.map((item) => {
            const disabledReason = getDisabledReason(item, player, bankBalance);
            const canBuy = disabledReason === null;
            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#0D151E] border border-slate-800 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {CATEGORY_ICON[item.category]}
                      <h4 className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                        {item.name}
                      </h4>
                    </div>
                    <span className="font-mono-num text-xs sm:text-sm font-black text-amber-300 shrink-0">
                      €{item.price.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{item.subtitle}</p>
                  <div className="text-[11px] font-semibold text-emerald-300 font-mono-num pt-0.5">
                    {item.effectSummary}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => handleBuy(item.id)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                    canBuy
                      ? 'bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 cursor-pointer'
                      : 'bg-[#16202A] border border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {canBuy ? `ซื้อ & ใช้งานทันที (€${item.price.toLocaleString()})` : disabledReason}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer stats summary & close */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-num">
            <span>ชื่อเสียง {player.reputation ?? 40}/100</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>เพื่อนร่วมทีม {player.teammateRelation ?? 75}/100</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            ปิดร้านค้า
          </button>
        </div>
      </motion.div>
    </div>
  );
};
