import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Car,
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  ActiveSponsorContract,
  CareerSave,
  SponsorBrandDef,
  SponsorCategory,
} from '../types/game';
import {
  MAX_SPONSOR_SLOTS,
  SPONSOR_BRANDS,
  SPONSOR_SLOT_TIERS,
  evaluateSponsorEligibility,
  getSponsorBrandById,
  getSponsorPortfolioSummary,
  hasLuxurySponsorHalo,
} from '../utils/engine';
import { SponsorBrandBadge } from './SponsorBrandBadge';

interface SponsorsPanelProps {
  save: CareerSave;
  onSignSponsor: (
    brandId: string,
    replaceExisting: boolean,
    replaceBrandId?: string
  ) => { ok: true; message: string } | { ok: false; error: string };
  onTerminateSponsor: (
    brandId: string
  ) => { ok: true; message: string } | { ok: false; error: string };
  onOpenShop?: () => void;
}

const TIER_LABEL_CLASS: Record<SponsorBrandDef['tier'], string> = {
  local: 'text-emerald-300',
  pro: 'text-sky-300',
  global_elite: 'text-amber-300',
};

const TIER_CARD_ACCENT: Record<SponsorBrandDef['tier'], string> = {
  local: 'bg-[#0E151D]',
  pro: 'bg-gradient-to-br from-sky-950/25 via-[#0E151D] to-[#0E151D]',
  global_elite: 'bg-gradient-to-br from-amber-950/25 via-[#0E151D] to-[#0E151D]',
};

function formatCompactMoney(amount: number): string {
  return `€${amount.toLocaleString()}`;
}

export const SponsorsPanel: React.FC<SponsorsPanelProps> = ({
  save,
  onSignSponsor,
  onTerminateSponsor,
  onOpenShop,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | SponsorCategory>('all');
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [confirmDropId, setConfirmDropId] = useState<string | null>(null);
  const [swapTargetBrandId, setSwapTargetBrandId] = useState<string | null>(null);
  const [panelNotice, setPanelNotice] = useState<{
    tone: 'emerald' | 'rose' | 'amber';
    text: string;
  } | null>(null);

  const summary = useMemo(() => getSponsorPortfolioSummary(save), [save]);
  const luxuryHalo = useMemo(() => hasLuxurySponsorHalo(save.player), [save.player]);
  const playerRep = save.player.reputation ?? 40;
  const activeContracts = save.activeSponsors || [];

  const categoryCounts = useMemo(() => {
    let sportswear = 0;
    let lifestyle = 0;
    let automotiveTech = 0;
    let readyCount = 0;
    for (const b of SPONSOR_BRANDS) {
      if (b.category === 'sportswear') sportswear += 1;
      else if (b.category === 'lifestyle') lifestyle += 1;
      else automotiveTech += 1;
      const check = evaluateSponsorEligibility(save, b);
      if (check.eligible && !check.alreadySigned) readyCount += 1;
    }
    return {
      all: SPONSOR_BRANDS.length,
      sportswear,
      lifestyle,
      automotive_tech: automotiveTech,
      readyCount,
    };
  }, [save]);

  const filteredBrands = useMemo(() => {
    const base =
      categoryFilter === 'all'
        ? SPONSOR_BRANDS
        : SPONSOR_BRANDS.filter((b) => b.category === categoryFilter);
    const list = onlyEligible
      ? base.filter((b) => {
          const check = evaluateSponsorEligibility(save, b);
          return check.eligible && !check.alreadySigned;
        })
      : base;
    return [...list].sort((a, b) => a.minReputation - b.minReputation);
  }, [categoryFilter, onlyEligible, save]);

  const handleSign = (
    brand: SponsorBrandDef,
    replaceExisting: boolean,
    replaceBrandId?: string
  ) => {
    const res = onSignSponsor(brand.id, replaceExisting, replaceBrandId);
    if (res.ok) {
      setPanelNotice({ tone: 'emerald', text: res.message });
      setConfirmDropId(null);
      setSwapTargetBrandId(null);
    } else {
      setPanelNotice({ tone: 'rose', text: res.error });
    }
  };

  const handleTerminate = (brandId: string) => {
    const res = onTerminateSponsor(brandId);
    if (res.ok) {
      setPanelNotice({ tone: 'amber', text: res.message });
      setConfirmDropId(null);
      setSwapTargetBrandId(null);
    } else {
      setPanelNotice({ tone: 'rose', text: res.error });
    }
  };

  const renderActiveContractCard = (contract: ActiveSponsorContract) => {
    const brand = getSponsorBrandById(contract.brandId);
    if (!brand) return null;

    const warningRatio = contract.warningsCount / Math.max(1, brand.maxWarnings);
    const isConfirming = confirmDropId === brand.id;

    return (
      <div
        key={contract.brandId}
        className={`${TIER_CARD_ACCENT[brand.tier]} border rounded-xl p-3.5 sm:p-4 flex flex-col justify-between gap-3 ${
          contract.warningsCount >= brand.maxWarnings
            ? 'border-rose-500/70'
            : contract.warningsCount > 0
            ? 'border-amber-400/60'
            : brand.tier === 'global_elite'
            ? 'border-amber-400/45'
            : 'border-emerald-500/40'
        }`}
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <SponsorBrandBadge brand={brand} size={46} />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400 truncate">
                  {brand.categoryLabelTh} ·{' '}
                  <span className={`font-semibold ${TIER_LABEL_CLASS[brand.tier]}`}>
                    {brand.tierLabelTh}
                  </span>
                </div>
                <h4 className="text-sm sm:text-base font-bold text-white truncate">{brand.name}</h4>
                <div className="text-[11px] text-slate-400 font-mono-num">
                  S{contract.signedSeason}·W{contract.signedWeek} · สะสม{' '}
                  {formatCompactMoney(contract.totalEarned)}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="font-mono-num text-xs sm:text-sm font-bold text-emerald-400">
                +{formatCompactMoney(brand.weeklyRetainer)}/W
              </div>
              {brand.weeklyRepGain > 0 && (
                <div className="font-mono-num text-[11px] text-amber-300">
                  +{brand.weeklyRepGain} Rep/W
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] font-mono-num">
            <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2 py-1.5">
              <span className="text-[10px] text-slate-400 block">ยิง / แอสซิสต์</span>
              <span className="font-bold text-white">
                +{formatCompactMoney(brand.goalBonus)} / +{formatCompactMoney(brand.assistBonus ?? 0)}
              </span>
            </div>
            <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2 py-1.5">
              <span className="text-[10px] text-slate-400 block">คลีนชีต</span>
              <span className="font-bold text-sky-300">
                {(brand.cleanSheetBonus ?? 0) > 0
                  ? `+${formatCompactMoney(brand.cleanSheetBonus ?? 0)}`
                  : '—'}
              </span>
            </div>
            <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2 py-1.5">
              <span className="text-[10px] text-slate-400 block">MOTM</span>
              <span className="font-bold text-amber-300">+{formatCompactMoney(brand.motmBonus)}</span>
            </div>
            <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2 py-1.5">
              <span className="text-[10px] text-slate-400 block">คว้าแชมป์</span>
              <span className="font-bold text-emerald-400">+{formatCompactMoney(brand.titleBonus)}</span>
            </div>
          </div>

          {/* Discipline & Form Bar */}
          <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-300 font-medium inline-flex items-center gap-1 min-w-0 truncate">
                {contract.warningsCount > 0 ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
                <span className="truncate">
                  ขั้นต่ำ {brand.minMatchRatingWarning.toFixed(1)} · หลีกเลี่ยงใบแดง
                </span>
              </span>
              <span
                className={`font-mono-num font-bold shrink-0 ${
                  contract.warningsCount >= brand.maxWarnings
                    ? 'text-rose-400'
                    : contract.warningsCount > 0
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                เตือน {contract.warningsCount}/{brand.maxWarnings}
              </span>
            </div>

            <div className="h-1.5 bg-[#0B1117] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  contract.warningsCount >= brand.maxWarnings
                    ? 'bg-rose-500'
                    : contract.warningsCount > 0
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.max(8, Math.min(100, warningRatio * 100))}%` }}
              />
            </div>

            {(contract.lastWarningText || contract.poorFormStreak > 0) && (
              <div className="text-[11px] text-amber-200 leading-snug">
                {contract.lastWarningText
                  ? `ล่าสุด: ${contract.lastWarningText}`
                  : `ฟอร์มต่ำกว่า ${brand.minMatchRatingWarning.toFixed(1)} แล้ว 1 นัด — ระวังนัดหน้า`}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          {isConfirming ? (
            <>
              <button
                type="button"
                onClick={() => handleTerminate(brand.id)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                ยืนยันยกเลิก
              </button>
              <button
                type="button"
                onClick={() => setConfirmDropId(null)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-300 text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                เก็บไว้
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDropId(brand.id)}
              className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#16202A] hover:bg-rose-950/45 border border-slate-700 hover:border-rose-700/60 text-slate-300 hover:text-rose-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              ยกเลิกสัญญา
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Portfolio Header & KPI Strip */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-bold text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="truncate">แบรนด์สปอนเซอร์ส่วนตัว</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              ปลดล็อกสัญญาพร้อมกันได้สูงสุด <span className="font-mono-num text-slate-200 font-semibold">{MAX_SPONSOR_SLOTS}/{MAX_SPONSOR_SLOTS}</span> สล็อตตามระดับชื่อเสียง เพื่อรับรายได้รายสัปดาห์และโบนัสผลงาน
            </p>
          </div>
          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>ร้านค้าไลฟ์สไตล์ &amp; ทรัพย์สิน</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">สล็อตสัญญาที่ถือ</div>
            <div className="font-mono-num text-lg font-bold text-white mt-0.5">
              {summary.activeCount}/{summary.maxSlots}{' '}
              <span className="text-xs font-normal text-slate-400">(สูงสุด {summary.absoluteMaxSlots})</span>
            </div>
            <div className="text-[11px] text-amber-300/90 mt-0.5 font-mono-num">
              {summary.nextSlotUnlock
                ? `Rep ${summary.nextSlotUnlock.requiredRep}+ ปลดล็อก ${summary.nextSlotUnlock.nextSlots} สล็อต`
                : 'ปลดล็อกครบ 6/6 สล็อตแล้ว'}
            </div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              รายได้/สัปดาห์
            </div>
            <div className="font-mono-num text-lg font-bold text-emerald-400 mt-0.5">
              +{formatCompactMoney(summary.weeklyRetainerTotal)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">จ่ายอัตโนมัติทุกสัปดาห์</div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ชื่อเสียง · รับเพิ่ม
            </div>
            <div className="font-mono-num text-lg font-bold text-amber-300 mt-0.5">
              {playerRep}/100{' '}
              <span className="text-xs text-slate-400 font-normal">
                (+{summary.weeklyRepTotal}/W)
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">สะสมสูงสุด +4 Rep/สัปดาห์</div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              รายได้สะสมทั้งหมด
            </div>
            <div className="font-mono-num text-lg font-bold text-sky-300 mt-0.5">
              {formatCompactMoney(summary.lifetimeSponsorEarnings)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {summary.activeWithWarnings > 0
                ? `มีสัญญาติดคำเตือน ${summary.activeWithWarnings} ดีล`
                : 'วินัยปกติทุกสัญญา'}
            </div>
          </div>
        </div>

        {/* Reputation-Scaled 6-Slot Progression Strip */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300">
              ความคืบหน้าสล็อตตามชื่อเสียง (1–6 สล็อต)
            </span>
            <span className="font-mono-num">
              ปลดล็อกแล้ว {summary.maxSlots}/{MAX_SPONSOR_SLOTS} · ใช้ไป {summary.activeCount} ช่อง
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {SPONSOR_SLOT_TIERS.map((tier, idx) => {
              const unlocked = playerRep >= tier.minRep;
              const contract = activeContracts[idx];
              const brand = contract ? getSponsorBrandById(contract.brandId) : undefined;
              return (
                <div
                  key={tier.slots}
                  className={`rounded-lg border px-2.5 py-2 text-[11px] font-mono-num ${
                    brand
                      ? 'bg-emerald-950/30 border-emerald-500/45 text-emerald-200'
                      : unlocked
                      ? 'bg-[#0E151D] border-slate-700 border-dashed text-slate-300'
                      : 'bg-[#0B1117] border-slate-800/80 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold">#{tier.slots}</span>
                    {brand ? (
                      <SponsorBrandBadge brand={brand} size={20} />
                    ) : (
                      !unlocked && <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                    )}
                  </div>
                  <div className="truncate font-semibold text-white/95 mt-0.5">
                    {brand ? brand.shortName : unlocked ? 'ว่าง' : `Rep ${tier.minRep}+`}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {brand ? 'ใช้งานอยู่' : unlocked ? `Rep ${tier.labelTh}` : 'ล็อกอยู่'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {luxuryHalo && (
          <div className="rounded-lg bg-amber-500/10 border border-amber-400/35 px-3.5 py-2 text-xs text-amber-200 flex items-center gap-2">
            <Car className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              สิทธิพิเศษจากทรัพย์สินหรู (ซุปเปอร์คาร์/คฤหาสน์/เจ็ต): ลดเกณฑ์ชื่อเสียงที่ต้องใช้ลง{' '}
              <strong className="font-mono-num text-amber-100">-6 แต้ม</strong> ทุกแบรนด์
            </span>
          </div>
        )}

        {panelNotice && (
          <div
            className={`rounded-lg px-3.5 py-2.5 text-xs border flex items-center gap-2 ${
              panelNotice.tone === 'emerald'
                ? 'bg-emerald-950/45 border-emerald-600/60 text-emerald-200'
                : panelNotice.tone === 'amber'
                ? 'bg-amber-950/45 border-amber-500/60 text-amber-200'
                : 'bg-rose-950/45 border-rose-600/60 text-rose-200'
            }`}
          >
            {panelNotice.tone === 'rose' ? (
              <XCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{panelNotice.text}</span>
          </div>
        )}

        {/* Active Contracts Grid */}
        {activeContracts.length === 0 ? (
          <div className="bg-[#0E151D] border border-dashed border-slate-700/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="text-sm font-bold text-slate-200">
                ยังไม่มีสัญญาสปอนเซอร์ (ว่าง {summary.maxSlots}/{summary.maxSlots} ช่องที่ปลดล็อกแล้ว)
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                เลือกแบรนด์ที่ผ่านเกณฑ์ด้านล่างเพื่อเริ่มรับรายได้รายสัปดาห์และโบนัสยิงประตู แอสซิสต์ คลีนชีต และแชมป์
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOnlyEligible(true)}
              className="self-start sm:self-auto min-h-[44px] px-3.5 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-xs font-bold text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              ดูแบรนด์ที่เซ็นได้ตอนนี้ ({categoryCounts.readyCount})
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="font-semibold text-slate-200">
                สัญญาที่กำลังถืออยู่ ({summary.activeCount}/{summary.maxSlots})
              </span>
              {summary.activeCount < summary.maxSlots ? (
                <span className="text-emerald-300 font-mono-num">
                  ว่างอีก {summary.maxSlots - summary.activeCount} สล็อต — เซ็นเพิ่มได้จากคลังด้านล่าง
                </span>
              ) : (
                <span className="text-amber-300 font-mono-num">
                  สล็อตเต็มแล้ว — เลือกสลับหรือยกเลิกสัญญาเดิมเพื่อรับแบรนด์ใหม่
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {activeContracts.map((c) => renderActiveContractCard(c))}
            </div>
          </div>
        )}
      </section>

      {/* Sponsor Brand Catalog (18 Brands) */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-emerald-400 shrink-0" />
              คลังแบรนด์สปอนเซอร์ ({SPONSOR_BRANDS.length} แบรนด์ · 3 หมวด)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              ไต่ชื่อเสียงเพื่อปลดล็อกสล็อตและดีลใหญ่ — ระวังใบแดงหรือฟอร์มตกต่อเนื่องจนถูกยกเลิกสัญญา
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {(
              [
                ['all', `ทั้งหมด (${categoryCounts.all})`],
                ['sportswear', `อุปกรณ์กีฬา (${categoryCounts.sportswear})`],
                ['lifestyle', `ไลฟ์สไตล์ (${categoryCounts.lifestyle})`],
                ['automotive_tech', `ยานยนต์/เทค/สื่อ (${categoryCounts.automotive_tech})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategoryFilter(key)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === key
                    ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                    : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setOnlyEligible((prev) => !prev)}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                onlyEligible
                  ? 'bg-amber-400 border-amber-300 text-slate-950'
                  : 'bg-[#0E151D] border-slate-800 text-amber-300 hover:border-amber-400/50'
              }`}
            >
              พร้อมเซ็น ({categoryCounts.readyCount})
            </button>
          </div>
        </div>

        {filteredBrands.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-[#0E151D] p-5 text-center space-y-2">
            <p className="text-xs text-slate-300">
              ยังไม่มีแบรนด์ที่พร้อมเซ็นใหม่ในหมวดนี้ตามเงื่อนไขปัจจุบัน
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setOnlyEligible(false);
              }}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#16202A] border border-slate-700 text-xs font-semibold text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              แสดงแบรนด์ทั้งหมด
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredBrands.map((brand) => {
              const check = evaluateSponsorEligibility(save, brand);
              const isSwapping = swapTargetBrandId === brand.id;

              return (
                <div
                  key={brand.id}
                  className={`rounded-xl border p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-colors ${
                    check.alreadySigned
                      ? 'bg-emerald-950/20 border-emerald-400/70'
                      : check.eligible
                      ? `${TIER_CARD_ACCENT[brand.tier]} ${
                          brand.tier === 'global_elite'
                            ? 'border-amber-400/40 hover:border-amber-300/70'
                            : brand.tier === 'pro'
                            ? 'border-sky-400/35 hover:border-sky-300/60'
                            : 'border-slate-700 hover:border-slate-500'
                        }`
                      : 'bg-[#0B1118] border-slate-800/85 opacity-85'
                  }`}
                >
                  <div className="space-y-2.5">
                    {/* Brand Header */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SponsorBrandBadge brand={brand} size={48} />
                        <div className="min-w-0">
                          <div className="text-[11px] text-slate-400 truncate">
                            {brand.categoryLabelTh} ·{' '}
                            <span className={`font-bold ${TIER_LABEL_CLASS[brand.tier]}`}>
                              {brand.tierLabelTh}
                            </span>
                          </div>
                          <h4 className="text-sm sm:text-base font-bold text-white truncate">
                            {brand.name}
                          </h4>
                          <div className="text-[11px] font-mono-num text-slate-400 mt-0.5 truncate">
                            ชื่อเสียง{' '}
                            <span
                              className={
                                playerRep >= check.effectiveRepReq
                                  ? 'text-emerald-400 font-bold'
                                  : 'text-rose-400 font-bold'
                              }
                            >
                              {check.effectiveRepReq}+
                            </span>
                            {check.repDiscountApplied && (
                              <span className="text-amber-300"> (-6)</span>
                            )}
                            {brand.minOvr ? ` · OVR ${brand.minOvr}+` : ''}
                            {brand.minAvgRating ? ` · ฟอร์ม ${brand.minAvgRating.toFixed(1)}+` : ''}
                          </div>
                        </div>
                      </div>

                      {check.alreadySigned ? (
                        <span className="text-[11px] font-bold text-emerald-300 whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          ถืออยู่
                        </span>
                      ) : check.eligible ? (
                        <span className="text-[11px] font-bold text-emerald-400 whitespace-nowrap shrink-0">
                          พร้อมเซ็น
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap shrink-0">
                          ล็อก
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                      {brand.taglineTh}
                    </p>

                    {/* Compact Financial & Performance Breakdown */}
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono-num">
                      <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-1.5">
                        <span className="text-[10px] text-slate-400 block">ค่าเหนื่อย/สัปดาห์</span>
                        <span className="font-bold text-emerald-400">
                          +{formatCompactMoney(brand.weeklyRetainer)}
                        </span>
                      </div>
                      <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-1.5">
                        <span className="text-[10px] text-slate-400 block">ยิงประตู / แอสซิสต์</span>
                        <span className="font-bold text-white">
                          +{formatCompactMoney(brand.goalBonus)} / +{formatCompactMoney(brand.assistBonus ?? 0)}
                        </span>
                      </div>
                      <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-1.5">
                        <span className="text-[10px] text-slate-400 block">MOTM / คลีนชีต</span>
                        <span className="font-bold text-amber-300">
                          +{formatCompactMoney(brand.motmBonus)}
                          {(brand.cleanSheetBonus ?? 0) > 0
                            ? ` / +${formatCompactMoney(brand.cleanSheetBonus ?? 0)}`
                            : ''}
                        </span>
                      </div>
                      <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-1.5">
                        <span className="text-[10px] text-slate-400 block">โบนัสคว้าแชมป์</span>
                        <span className="font-bold text-sky-300">
                          +{formatCompactMoney(brand.titleBonus)}
                        </span>
                      </div>
                    </div>

                    {/* Discipline & Missing Requirements */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                        เตือน &lt; {brand.minMatchRatingWarning.toFixed(1)} · สูงสุด {brand.maxWarnings} ครั้ง
                      </span>
                      {brand.weeklyRepGain > 0 && (
                        <span className="font-mono-num text-amber-300 font-semibold">
                          +{brand.weeklyRepGain} Rep/W
                        </span>
                      )}
                    </div>

                    {!check.eligible && check.missingReasons.length > 0 && (
                      <div className="rounded-lg bg-[#131C24] border border-slate-800 px-2.5 py-1.5 text-[11px] text-rose-300">
                        ขาด: {check.missingReasons.join(' · ')}
                      </div>
                    )}
                  </div>

                  {/* Inline Swap Picker when Slots Full */}
                  {isSwapping && activeContracts.length > 0 ? (
                    <div className="rounded-lg bg-[#131C24] border border-amber-400/45 p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-amber-300">
                          เลือกสัญญาเดิมที่จะสลับออก:
                        </span>
                        <button
                          type="button"
                          onClick={() => setSwapTargetBrandId(null)}
                          className="text-slate-400 hover:text-white font-semibold cursor-pointer px-1.5 py-0.5"
                        >
                          ปิด
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {activeContracts.map((c) => {
                          const activeDef = getSponsorBrandById(c.brandId);
                          if (!activeDef) return null;
                          return (
                            <button
                              key={c.brandId}
                              type="button"
                              onClick={() => handleSign(brand, true, c.brandId)}
                              className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#0E151D] hover:bg-amber-400 hover:text-slate-950 border border-slate-700 text-left text-xs font-semibold text-slate-200 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                            >
                              <span className="truncate">แทนที่ {activeDef.name}</span>
                              <span className="font-mono-num text-[11px] shrink-0">
                                €{activeDef.weeklyRetainer.toLocaleString()}/W
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={check.alreadySigned || !check.eligible}
                      onClick={() => {
                        if (check.slotsFull) {
                          setSwapTargetBrandId(brand.id);
                        } else {
                          handleSign(brand, false);
                        }
                      }}
                      className={`w-full min-h-[44px] py-2 px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap truncate inline-flex items-center justify-center gap-1.5 ${
                        check.alreadySigned
                          ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                          : !check.eligible
                          ? 'bg-slate-800/80 border border-slate-700 text-slate-500'
                          : check.slotsFull
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      }`}
                    >
                      {check.slotsFull && check.eligible && !check.alreadySigned && (
                        <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">
                        {check.alreadySigned
                          ? 'กำลังถือสัญญานี้'
                          : !check.eligible
                          ? 'ยังไม่ผ่านเงื่อนไข'
                          : check.slotsFull
                          ? `สล็อตเต็ม (${summary.activeCount}/${summary.maxSlots}) · สลับแทนสัญญาเดิม`
                          : `เซ็นสัญญา (+${formatCompactMoney(brand.weeklyRetainer)}/W)`}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
