import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Crown,
  Flame,
  Home,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  LifestyleShopItem,
  PlayerProfile,
  ShopItemCategory,
  ShopPurchaseResult,
} from '../types/game';
import {
  LIFESTYLE_SHOP_ITEMS,
  getMaxSponsorSlots,
  getLongevitySummary,
  getPersonalStaffSummary,
  getPlayerMaxPlayingAge,
  getShopItemEffectivePrice,
  getWeeklyAssetReputationBonus,
} from '../utils/engine';
import {
  LifestyleItemArt,
  VisualRarityTier,
  getVisualRarityTier,
} from './LifestyleItemArt';
import { LifestyleShopSceneArt } from './SceneArtBanners';

interface LifestyleShopModalProps {
  player: PlayerProfile;
  bankBalance: number;
  activeSponsorCount?: number;
  maxSponsorSlots?: number;
  investmentsCount?: number;
  hasPendingInvestmentEvent?: boolean;
  initialCategory?: 'all' | ShopItemCategory;
  onOpenSponsors?: () => void;
  onOpenInvestments?: () => void;
  onPurchase: (
    itemId: string
  ) => { ok: true; result: ShopPurchaseResult } | { ok: false; error: string };
  onClose: () => void;
}

const CATEGORY_TABS: { id: 'all' | ShopItemCategory; label: string }[] = [
  { id: 'equipment', label: 'อุปกรณ์กีฬา' },
  { id: 'staff', label: 'ทีมงานส่วนตัว' },
  { id: 'longevity', label: 'เวชศาสตร์การกีฬา & ยืดอายุ' },
  { id: 'assets', label: 'ที่พัก & ยานพาหนะ' },
  { id: 'recovery', label: 'ฟื้นฟูเร่งด่วน' },
  { id: 'all', label: 'ทั้งหมด' },
];

const TIER_CARD_FRAME: Record<VisualRarityTier, string> = {
  standard:
    'border-emerald-400/45 bg-[#0D151D] shadow-[0_0_18px_rgba(16,185,129,0.14)] hover:border-emerald-300/75',
  pro:
    'border-amber-400/65 bg-gradient-to-b from-[#17150E] to-[#0D141C] shadow-[0_0_22px_rgba(245,158,11,0.20)] hover:border-amber-300/90',
  legend:
    'border-purple-400/75 bg-gradient-to-b from-[#1C1227] via-[#13131E] to-[#0D1117] shadow-[0_0_26px_rgba(168,85,247,0.28)] hover:border-amber-300/90',
};

const TIER_EFFECT_BADGE: Record<VisualRarityTier, string> = {
  standard: 'bg-emerald-950/60 border-emerald-400/40 text-emerald-300',
  pro: 'bg-amber-950/60 border-amber-400/50 text-amber-200',
  legend: 'bg-purple-950/65 border-amber-300/55 text-amber-200',
};

const TIER_CORNER_LABEL: Record<VisualRarityTier, { text: string; className: string }> = {
  standard: {
    text: 'STANDARD',
    className: 'text-slate-200 bg-slate-900/85 border-slate-400/40',
  },
  pro: {
    text: 'PRO GOLD',
    className: 'text-amber-300 bg-[#1B1408]/90 border-amber-400/55',
  },
  legend: {
    text: 'ELITE LEGEND',
    className: 'text-amber-200 bg-[#231034]/90 border-purple-400/65',
  },
};

function getDisabledReason(
  item: LifestyleShopItem,
  player: PlayerProfile,
  bankBalance: number
): string | null {
  if (item.assetTier && (player.ownedAssets || []).some((a) => a.id === item.id)) {
    return 'เป็นเจ้าของแล้ว';
  }
  const { price: effectivePrice } = getShopItemEffectivePrice(item, player);
  if (bankBalance < effectivePrice) {
    return `เงินไม่พอ (€${effectivePrice.toLocaleString()})`;
  }
  if (item.grantTrainingBoost && player.trainingBoostActive) {
    return 'เปิดใช้งานแล้ว';
  }
  if (item.grantInjuryShield && player.injuryShieldActive) {
    return 'เปิดใช้งานแล้ว';
  }
  if (item.category === 'recovery') {
    const helpsFatigue = (item.fatigueDelta ?? 0) < 0 && player.fatigue > 0;
    const helpsMorale = (item.moraleDelta ?? 0) > 0 && player.morale < 100;
    const helpsInjury = (item.injuryWeeksDelta ?? 0) < 0 && player.injuryWeeks > 0;
    if (!helpsFatigue && !helpsMorale && !helpsInjury) {
      return 'ฟิตเต็ม 100% แล้ว';
    }
  }
  return null;
}

export const LifestyleShopModal: React.FC<LifestyleShopModalProps> = ({
  player,
  bankBalance,
  activeSponsorCount = 0,
  maxSponsorSlots,
  investmentsCount = 0,
  hasPendingInvestmentEvent = false,
  initialCategory = 'equipment',
  onOpenSponsors,
  onOpenInvestments,
  onPurchase,
  onClose,
}) => {
  const [category, setCategory] = useState<'all' | ShopItemCategory>(initialCategory);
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

  const activeGear = (player.equippedGear || []).filter((g) => g.remainingMatches > 0);
  const staffSummary = getPersonalStaffSummary(player);
  const longevitySummary = getLongevitySummary(player);
  const maxPlayingAge = getPlayerMaxPlayingAge(player);
  const ownedAssets = player.ownedAssets || [];
  const weeklyAssetRep = getWeeklyAssetReputationBonus(player);

  const handleBuy = (itemId: string) => {
    const res = onPurchase(itemId);
    if (res.ok) {
      setFeedback({ type: 'success', text: res.result.message });
    } else {
      setFeedback({ type: 'error', text: res.error });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ไลฟ์สไตล์ & การลงทุนส่วนตัว"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="bg-[#0F1721] border border-emerald-500/35 rounded-2xl max-w-5xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-4 my-auto shadow-2xl"
      >
        {/* Header Scene Banner */}
        <div className="relative rounded-xl overflow-hidden border border-emerald-500/25">
          <LifestyleShopSceneArt className="h-16 sm:h-20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1721]/95 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-2 left-3.5 right-3.5 flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-300 inline-flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5" />
              ไลฟ์สไตล์ &amp; การลงทุนส่วนตัว
            </span>
            <span className="font-mono-num text-amber-300 font-semibold">
              {player.name} · OVR {player.ovr}
            </span>
          </div>
        </div>

        {/* Status Bar & Close Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-mono-num font-bold text-amber-300">
              <Wallet className="w-4 h-4 text-amber-400 shrink-0" />
              €{bankBalance.toLocaleString()}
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

          <div className="flex items-center gap-2 shrink-0">
            {onOpenInvestments && (
              <button
                type="button"
                onClick={onOpenInvestments}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  hasPendingInvestmentEvent
                    ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/70 text-emerald-200'
                    : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/45 text-emerald-200'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>
                  ลงทุน{investmentsCount > 0 ? ` (${investmentsCount})` : ''}
                  {hasPendingInvestmentEvent ? ' !' : ''}
                </span>
              </button>
            )}
            {onOpenSponsors && (
              <button
                type="button"
                onClick={onOpenSponsors}
                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-xs font-bold text-amber-200 cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>
                  สปอนเซอร์ ({activeSponsorCount}/
                  {maxSponsorSlots ?? getMaxSponsorSlots(player.reputation ?? 40)})
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างไลฟ์สไตล์"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#18222D] hover:bg-[#223040] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Active Perks Strip */}
        {(activeGear.length > 0 ||
          staffSummary.activeStaff.length > 0 ||
          longevitySummary.activePrograms.length > 0 ||
          ownedAssets.length > 0 ||
          player.trainingBoostActive ||
          player.injuryShieldActive) && (
          <div className="rounded-xl bg-[#0B131C] border border-slate-800 p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-emerald-300">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                ที่ใช้งานอยู่ (
                {activeGear.length +
                  staffSummary.activeStaff.length +
                  longevitySummary.activePrograms.length +
                  ownedAssets.length}
                )
              </span>
              <div className="flex items-center gap-3 font-mono-num">
                {longevitySummary.activePrograms.length > 0 && (
                  <span className="text-sky-300">
                    กันเจ็บเรื้อรัง -{longevitySummary.chronicInjuryReductionPct}% · อายุสูงสุด{' '}
                    {maxPlayingAge} ปี
                  </span>
                )}
                {weeklyAssetRep > 0 && (
                  <span className="text-amber-300">ชื่อเสียง +{weeklyAssetRep}/สัปดาห์</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activeGear.map((g) => (
                <span
                  key={g.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-950/35 border border-amber-400/40 text-[11px] text-amber-200 font-mono-num"
                >
                  <span>{g.name}</span>
                  <span className="text-amber-300 font-bold">({g.remainingMatches} นัด)</span>
                </span>
              ))}

              {staffSummary.activeStaff.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-950/35 border border-sky-400/40 text-[11px] text-sky-200 font-mono-num"
                >
                  <UserCheck className="w-3 h-3 text-sky-400 shrink-0" />
                  <span>{s.name}</span>
                  <span className="text-sky-300 font-bold">({s.remainingWeeks} สัปดาห์)</span>
                </span>
              ))}

              {longevitySummary.activePrograms.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-cyan-950/40 border border-cyan-400/45 text-[11px] text-cyan-200 font-mono-num"
                >
                  <ShieldCheck className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span>{p.name}</span>
                  <span className="text-cyan-300 font-bold">({p.remainingWeeks}W)</span>
                </span>
              ))}

              {ownedAssets.map((a) => (
                <span
                  key={a.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-950/35 border border-emerald-400/40 text-[11px] text-emerald-200 font-mono-num"
                >
                  <Home className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>{a.name}</span>
                </span>
              ))}

              {player.trainingBoostActive && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-950/40 border border-amber-400/45 text-[11px] font-semibold text-amber-200">
                  <Flame className="w-3 h-3 text-amber-400" />
                  บัฟซ้อม +1
                </span>
              )}

              {player.injuryShieldActive && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-950/40 border border-sky-400/45 text-[11px] font-semibold text-sky-200">
                  <ShieldCheck className="w-3 h-3 text-sky-400" />
                  เกราะกันเจ็บ
                </span>
              )}
            </div>
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === tab.id
                  ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                  : 'bg-[#0B1117] border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Purchase Feedback */}
        {feedback && (
          <div
            className={`rounded-lg px-3.5 py-2.5 text-xs border flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-950/45 border-emerald-500/50 text-emerald-200'
                : 'bg-rose-950/50 border-rose-500/50 text-rose-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Longevity Age-Gate Info Banner when viewing longevity tab */}
        {category === 'longevity' && (
          <div className="rounded-xl border border-cyan-500/35 bg-[#0B1722] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-slate-200">
              <strong className="text-cyan-300">เวชศาสตร์การกีฬา &amp; Bio-Hacking</strong>{' '}
              <span className="text-slate-400">·</span>{' '}
              {player.age >= 28 ? (
                <span className="text-emerald-300 font-semibold">
                  อายุ {player.age} ปี (ปลดล็อกราคาปกติสำหรับนักเตะวัย 28+)
                </span>
              ) : (
                <span className="text-amber-300 font-semibold">
                  อายุ {player.age} ปี · ปลดล็อกราคาปกติเมื่ออายุ 28+ (หรือลงทุน Early Access ล่วงหน้าได้ทันที)
                </span>
              )}
            </div>
            <span className="font-mono-num text-slate-300">
              เพดานอายุค้าแข้งปัจจุบัน <strong className="text-amber-300">{maxPlayingAge} ปี</strong>
            </span>
          </div>
        )}

        {/* High-End Visual Item Cards (3-Column Desktop Grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map((item) => {
            const disabledReason = getDisabledReason(item, player, bankBalance);
            const canBuy = disabledReason === null;
            const priceMeta = getShopItemEffectivePrice(item, player);
            const effectivePrice = priceMeta.price;
            const matchingGear = item.gearSlot
              ? activeGear.find((g) => g.slot === item.gearSlot && g.id === item.id)
              : undefined;
            const slotEquippedOther = item.gearSlot
              ? activeGear.find((g) => g.slot === item.gearSlot && g.id !== item.id)
              : undefined;
            const matchingStaff = item.staffRole
              ? staffSummary.activeStaff.find((s) => s.role === item.staffRole)
              : undefined;
            const matchingLongevity = item.isLongevityProgram
              ? longevitySummary.activePrograms.find((p) => p.id === item.id)
              : undefined;
            const isOwnedAsset = Boolean(
              item.assetTier && ownedAssets.some((a) => a.id === item.id)
            );

            const tier = getVisualRarityTier(effectivePrice);
            const cornerTier = TIER_CORNER_LABEL[tier];

            let buttonLabel = `ซื้อ · €${effectivePrice.toLocaleString()}`;
            if (!canBuy) {
              buttonLabel = disabledReason;
            } else if (matchingLongevity) {
              buttonLabel = `ต่อโปรแกรม · €${effectivePrice.toLocaleString()}`;
            } else if (item.isLongevityProgram) {
              buttonLabel = priceMeta.isEarlyAccess
                ? `ปลดล็อกล่วงหน้า · €${effectivePrice.toLocaleString()}`
                : `เข้าโปรแกรม · €${effectivePrice.toLocaleString()}`;
            } else if (matchingGear) {
              buttonLabel = `ต่ออายุ · €${effectivePrice.toLocaleString()}`;
            } else if (slotEquippedOther) {
              buttonLabel = `เปลี่ยนสวมใส่ · €${effectivePrice.toLocaleString()}`;
            } else if (matchingStaff) {
              buttonLabel = `ต่อสัญญา · €${effectivePrice.toLocaleString()}`;
            } else if (item.staffRole) {
              buttonLabel = `จ้างงาน · €${effectivePrice.toLocaleString()}`;
            } else if (item.assetTier) {
              buttonLabel = `ลงทุนถาวร · €${effectivePrice.toLocaleString()}`;
            } else if (item.category === 'recovery') {
              buttonLabel = `ฟื้นฟูทันที · €${effectivePrice.toLocaleString()}`;
            }

            return (
              <div
                key={item.id}
                className={`group rounded-xl border overflow-hidden flex flex-col justify-between transition-all ${
                  isOwnedAsset
                    ? 'border-emerald-400/75 bg-emerald-950/20 shadow-[0_0_24px_rgba(16,185,129,0.22)]'
                    : TIER_CARD_FRAME[tier]
                }`}
              >
                {/* Full-Bleed Aspect-Video Photography Card Header */}
                <div className="relative">
                  <LifestyleItemArt
                    itemId={item.id}
                    itemName={item.name}
                    price={effectivePrice}
                  />

                  {/* Subtle Top-Left Rarity Label */}
                  <div
                    className={`absolute top-2.5 left-2.5 rounded px-2 py-0.5 text-[10px] font-extrabold tracking-wider border ${cornerTier.className}`}
                  >
                    {priceMeta.isEarlyAccess ? 'EARLY ACCESS <28' : cornerTier.text}
                  </div>

                  {/* Active/Owned Indicator (Top-Right) */}
                  {(isOwnedAsset || matchingGear || matchingStaff || matchingLongevity) && (
                    <div className="absolute top-2.5 right-2.5 rounded px-2 py-0.5 text-[10px] font-bold font-mono-num bg-[#08130F]/90 border border-emerald-400/65 text-emerald-300">
                      {isOwnedAsset
                        ? 'เป็นเจ้าของแล้ว'
                        : matchingGear
                        ? `กำลังใส่ (${matchingGear.remainingMatches} นัด)`
                        : matchingLongevity
                        ? `ใช้งาน (${matchingLongevity.remainingWeeks}W)`
                        : `จ้างอยู่ (${matchingStaff?.remainingWeeks}W)`}
                    </div>
                  )}

                  {/* Concise Title Seated Over Dark Bottom Gradient */}
                  <div className="absolute bottom-2.5 left-3 right-3">
                    <h4
                      className="text-sm font-extrabold text-white leading-snug truncate drop-shadow"
                      title={item.name}
                    >
                      {item.name}
                    </h4>
                  </div>
                </div>

                {/* Compact Effect Tag & Price CTA */}
                <div className="p-3 pt-2.5 space-y-2.5">
                  <div
                    className={`inline-flex items-center w-full rounded-md border px-2.5 py-1.5 text-[11px] font-bold font-mono-num truncate ${TIER_EFFECT_BADGE[tier]}`}
                    title={item.effectSummary}
                  >
                    {item.effectSummary}
                  </div>

                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => handleBuy(item.id)}
                    className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-xs font-extrabold font-mono-num transition-all whitespace-nowrap cursor-pointer ${
                      canBuy
                        ? tier === 'legend'
                          ? 'bg-gradient-to-r from-amber-300 via-amber-400 to-purple-400 hover:brightness-110 text-slate-950'
                          : tier === 'pro'
                          ? 'bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-[#16202A] border border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {buttonLabel}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-num">
            <span>ชื่อเสียง {player.reputation ?? 40}/100</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>เพื่อนร่วมทีม {player.teammateRelation ?? 75}/100</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </motion.div>
    </div>
  );
};
