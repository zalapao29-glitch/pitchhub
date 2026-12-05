import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Car,
  CheckCircle2,
  Crown,
  Flame,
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
  SPONSOR_BRANDS,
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
    replaceExisting: boolean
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

export const SponsorsPanel: React.FC<SponsorsPanelProps> = ({
  save,
  onSignSponsor,
  onTerminateSponsor,
  onOpenShop,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | SponsorCategory>('all');
  const [confirmDropId, setConfirmDropId] = useState<string | null>(null);
  const [panelNotice, setPanelNotice] = useState<{
    tone: 'emerald' | 'rose' | 'amber';
    text: string;
  } | null>(null);

  const summary = useMemo(() => getSponsorPortfolioSummary(save), [save]);
  const luxuryHalo = useMemo(() => hasLuxurySponsorHalo(save.player), [save.player]);
  const playerRep = save.player.reputation ?? 40;

  const filteredBrands = useMemo(() => {
    const list =
      categoryFilter === 'all'
        ? SPONSOR_BRANDS
        : SPONSOR_BRANDS.filter((b) => b.category === categoryFilter);
    return [...list].sort((a, b) => a.minReputation - b.minReputation);
  }, [categoryFilter]);

  const handleSign = (brand: SponsorBrandDef, replaceExisting: boolean) => {
    const res = onSignSponsor(brand.id, replaceExisting);
    if (res.ok) {
      setPanelNotice({ tone: 'emerald', text: res.message });
      setConfirmDropId(null);
    } else {
      setPanelNotice({ tone: 'rose', text: res.error });
    }
  };

  const handleTerminate = (brandId: string) => {
    const res = onTerminateSponsor(brandId);
    if (res.ok) {
      setPanelNotice({ tone: 'amber', text: res.message });
      setConfirmDropId(null);
    } else {
      setPanelNotice({ tone: 'rose', text: res.error });
    }
  };

  const renderSlotCard = (
    slotCategory: SponsorCategory,
    slotTitle: string,
    contract?: ActiveSponsorContract
  ) => {
    const brand = contract ? getSponsorBrandById(contract.brandId) : undefined;
    if (!contract || !brand) {
      return (
        <div className="bg-[#0E151D] border border-dashed border-slate-700/80 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              สล็อตหมวด · {slotTitle}
            </div>
            <div className="text-sm font-bold text-slate-200">ยังไม่มีแบรนด์สปอนเซอร์ในหมวดนี้</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              เลือกแบรนด์ที่ผ่านเงื่อนไขชื่อเสียงและฟอร์มการเล่นจากคลังด้านล่างเพื่อรับรายได้รายสัปดาห์และโบนัสหลังเกม
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCategoryFilter(slotCategory)}
            className="self-start min-h-[40px] px-3.5 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-semibold text-emerald-300 cursor-pointer"
          >
            ดูแบรนด์หมวด{slotTitle}
          </button>
        </div>
      );
    }

    const warningRatio = contract.warningsCount / Math.max(1, brand.maxWarnings);
    const isConfirming = confirmDropId === brand.id;

    return (
      <div
        className={`bg-[#0E151D] border rounded-xl p-4 sm:p-5 space-y-3.5 flex flex-col justify-between ${
          contract.warningsCount >= brand.maxWarnings
            ? 'border-rose-500/70'
            : contract.warningsCount > 0
            ? 'border-amber-400/60'
            : 'border-emerald-500/45'
        }`}
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <SponsorBrandBadge brand={brand} size={48} />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400 truncate">
                  {brand.categoryLabelTh} ·{' '}
                  <span className={`font-semibold ${TIER_LABEL_CLASS[brand.tier]}`}>
                    {brand.tierLabelTh}
                  </span>
                </div>
                <h4 className="text-base font-bold text-white truncate">{brand.name}</h4>
                <div className="text-[11px] text-slate-400 font-mono-num">
                  เซ็นสัญญา S{contract.signedSeason}·W{contract.signedWeek} · สะสม €
                  {contract.totalEarned.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="font-mono-num text-sm font-bold text-emerald-400">
                +€{brand.weeklyRetainer.toLocaleString()}/W
              </div>
              {brand.weeklyRepGain > 0 && (
                <div className="font-mono-num text-[11px] text-amber-300">
                  +{brand.weeklyRepGain} Rep/W
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs font-mono-num">
            <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2">
              <span className="text-[10px] text-slate-400 block">โบนัสยิงประตู</span>
              <span className="font-bold text-white">+€{brand.goalBonus.toLocaleString()}</span>
            </div>
            <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2">
              <span className="text-[10px] text-slate-400 block">โบนัส MOTM</span>
              <span className="font-bold text-amber-300">+€{brand.motmBonus.toLocaleString()}</span>
            </div>
            <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2">
              <span className="text-[10px] text-slate-400 block">โบนัสแชมป์</span>
              <span className="font-bold text-emerald-400">+€{brand.titleBonus.toLocaleString()}</span>
            </div>
          </div>

          {/* Discipline & Form Warning Bar */}
          <div className="bg-[#131C24] border border-slate-800 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-medium inline-flex items-center gap-1.5">
                {contract.warningsCount > 0 ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
                สถานะวินัย &amp; เงื่อนไขฟอร์ม (ขั้นต่ำ {brand.minMatchRatingWarning.toFixed(1)})
              </span>
              <span
                className={`font-mono-num font-bold ${
                  contract.warningsCount >= brand.maxWarnings
                    ? 'text-rose-400'
                    : contract.warningsCount > 0
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                คำเตือน {contract.warningsCount}/{brand.maxWarnings}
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

            {contract.lastWarningText ? (
              <div className="text-[11px] text-amber-200 leading-snug">
                ล่าสุด: {contract.lastWarningText}
              </div>
            ) : (
              <div className="text-[11px] text-slate-400">
                {contract.poorFormStreak > 0
                  ? `ฟอร์มต่ำกว่า ${brand.minMatchRatingWarning.toFixed(1)} แล้ว 1 นัด — ระวังนัดหน้าถูกออกคำเตือน`
                  : 'ภาพลักษณ์ยอดเยี่ยม (หลีกเลี่ยงใบแดงและเรตติ้งตกต่อเนื่องเพื่อรักษาสัญญา)'}
              </div>
            )}
          </div>
        </div>

        <div className="pt-1 flex items-center justify-end gap-2">
          {isConfirming ? (
            <>
              <button
                type="button"
                onClick={() => handleTerminate(brand.id)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                ยืนยันยกเลิกสัญญา
              </button>
              <button
                type="button"
                onClick={() => setConfirmDropId(null)}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
              >
                เก็บไว้
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDropId(brand.id)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#16202A] hover:bg-rose-950/45 border border-slate-700 hover:border-rose-700/60 text-slate-300 hover:text-rose-200 text-xs font-medium transition-colors cursor-pointer"
            >
              ยกเลิกสัญญานี้
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Portfolio Header & KPI Strip */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400 shrink-0" />
              แบรนด์สปอนเซอร์ส่วนตัว (Personal Brand &amp; Endorsements)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              ถือสัญญาได้สูงสุด 2 หมวดพร้อมกัน (อุปกรณ์กีฬา &amp; สตั๊ด 1 + ไลฟ์สไตล์ &amp; หรูหรา 1) เพื่อรับรายได้ประจำสัปดาห์และโบนัสผลงาน
            </p>
          </div>
          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              ร้านค้าไลฟ์สไตล์ &amp; ทรัพย์สิน
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
            <div className="text-xs text-slate-400">สัญญาที่ถืออยู่</div>
            <div className="font-mono-num text-lg font-bold text-white mt-1">
              {summary.activeCount}/{summary.maxSlots} หมวด
            </div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
            <div className="text-xs text-slate-400 inline-flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              รายได้สปอนเซอร์/สัปดาห์
            </div>
            <div className="font-mono-num text-lg font-bold text-emerald-400 mt-1">
              +€{summary.weeklyRetainerTotal.toLocaleString()}
            </div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
            <div className="text-xs text-slate-400 inline-flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
              ชื่อเสียงปัจจุบัน · รับเพิ่ม
            </div>
            <div className="font-mono-num text-lg font-bold text-amber-300 mt-1">
              {playerRep}/100{' '}
              <span className="text-xs text-slate-400 font-normal">
                (+{summary.weeklyRepTotal}/W)
              </span>
            </div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5">
            <div className="text-xs text-slate-400 inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-sky-400" />
              รายได้สะสมจากสปอนเซอร์
            </div>
            <div className="font-mono-num text-lg font-bold text-sky-300 mt-1">
              €{summary.lifetimeSponsorEarnings.toLocaleString()}
            </div>
          </div>
        </div>

        {luxuryHalo && (
          <div className="rounded-lg bg-amber-500/10 border border-amber-400/35 px-3.5 py-2.5 text-xs text-amber-200 flex items-center gap-2">
            <Car className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              สิทธิพิเศษจากทรัพย์สินหรู (ซุปเปอร์คาร์/คฤหาสน์/เจ็ต): ลดเกณฑ์ชื่อเสียงที่ต้องใช้ลง{' '}
              <strong className="font-mono-num text-amber-100">-6 แต้ม</strong> ทุกแบรนด์!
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

        {/* 2 Active Endorsement Slots */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderSlotCard('sportswear', 'อุปกรณ์กีฬา & สตั๊ด', summary.sportswearContract)}
          {renderSlotCard('lifestyle', 'ไลฟ์สไตล์ & สินค้าหรู', summary.lifestyleContract)}
        </div>
      </section>

      {/* Sponsor Brand Catalog (12 Brands) */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-emerald-400 shrink-0" />
              คลังแบรนด์สปอนเซอร์ ({SPONSOR_BRANDS.length} แบรนด์ระดับโลก &amp; ท้องถิ่น)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              สร้างชื่อเสียงและรักษาฟอร์มในสนามเพื่อปลดล็อกดีลใหญ่ระดับโลก — ระวังใบแดงหรือฟอร์มตกต่อเนื่องจนถูกยกเลิกสัญญา
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', `ทั้งหมด (${SPONSOR_BRANDS.length})`],
                ['sportswear', 'อุปกรณ์กีฬา & สตั๊ด (6)'],
                ['lifestyle', 'ไลฟ์สไตล์ & หรูหรา (6)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategoryFilter(key)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === key
                    ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                    : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBrands.map((brand) => {
            const check = evaluateSponsorEligibility(save, brand);
            const activeInSameSlot = check.existingInCategory;
            const isUpgradingSlot =
              Boolean(activeInSameSlot) && !check.alreadySigned && check.eligible;

            return (
              <div
                key={brand.id}
                className={`rounded-xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                  check.alreadySigned
                    ? 'bg-emerald-950/20 border-emerald-400/70'
                    : check.eligible
                    ? 'bg-[#0E151D] border-slate-700 hover:border-slate-500'
                    : 'bg-[#0B1118] border-slate-800/85 opacity-85'
                }`}
              >
                <div className="space-y-3">
                  {/* Brand Header with Custom SVG Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <SponsorBrandBadge brand={brand} size={52} />
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-400 truncate">
                          {brand.categoryLabelTh} ·{' '}
                          <span className={`font-bold ${TIER_LABEL_CLASS[brand.tier]}`}>
                            {brand.tierLabelTh}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-white truncate">{brand.name}</h4>
                        <div className="text-[11px] font-mono-num text-slate-400 mt-0.5">
                          เกณฑ์ชื่อเสียง{' '}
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
                            <span className="text-amber-300"> (ลดจาก {brand.minReputation})</span>
                          )}
                          {brand.minOvr ? ` · OVR ${brand.minOvr}+` : ''}
                          {brand.minAvgRating ? ` · ฟอร์ม ${brand.minAvgRating.toFixed(1)}+` : ''}
                        </div>
                      </div>
                    </div>

                    {check.alreadySigned ? (
                      <span className="text-[11px] font-bold text-emerald-300 whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        ถือสัญญาอยู่
                      </span>
                    ) : check.eligible ? (
                      <span className="text-[11px] font-bold text-emerald-400 whitespace-nowrap shrink-0">
                        พร้อมเซ็นสัญญา
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap shrink-0">
                        ยังไม่ปลดล็อก
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{brand.taglineTh}</p>

                  {/* Financial & Performance Bonus Breakdown */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-num">
                    <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2">
                      <span className="text-[10px] text-slate-400 block">ค่าเหนื่อย/W</span>
                      <span className="font-bold text-emerald-400">
                        +€{brand.weeklyRetainer.toLocaleString()}
                      </span>
                    </div>
                    <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2">
                      <span className="text-[10px] text-slate-400 block">ยิงประตู</span>
                      <span className="font-bold text-white">
                        +€{brand.goalBonus.toLocaleString()}
                      </span>
                    </div>
                    <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2">
                      <span className="text-[10px] text-slate-400 block">MOTM</span>
                      <span className="font-bold text-amber-300">
                        +€{brand.motmBonus.toLocaleString()}
                      </span>
                    </div>
                    <div className="bg-[#131C24] border border-slate-800 rounded-lg px-2.5 py-2">
                      <span className="text-[10px] text-slate-400 block">คว้าแชมป์</span>
                      <span className="font-bold text-sky-300">
                        +€{brand.titleBonus.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Discipline Clause & Missing Requirements */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                      เตือนเมื่อเรต &lt; {brand.minMatchRatingWarning.toFixed(1)} ต่อเนื่อง / ใบแดง (สูงสุด{' '}
                      {brand.maxWarnings} ครั้ง)
                    </span>
                    {brand.weeklyRepGain > 0 && (
                      <span className="font-mono-num text-amber-300 font-semibold">
                        +{brand.weeklyRepGain} ชื่อเสียง/W
                      </span>
                    )}
                  </div>

                  {!check.eligible && check.missingReasons.length > 0 && (
                    <div className="rounded-lg bg-[#131C24] border border-slate-800 px-3 py-2 text-[11px] text-rose-300">
                      เงื่อนไขที่ขาด: {check.missingReasons.join(' · ')}
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <button
                  type="button"
                  disabled={check.alreadySigned || !check.eligible}
                  onClick={() => handleSign(brand, isUpgradingSlot)}
                  className={`w-full min-h-[44px] py-2.5 px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                    check.alreadySigned
                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                      : !check.eligible
                      ? 'bg-slate-800/80 border border-slate-700 text-slate-500'
                      : isUpgradingSlot
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  {check.alreadySigned
                    ? 'กำลังเป็นพรีเซนเตอร์แบรนด์นี้'
                    : !check.eligible
                    ? 'ยังไม่ผ่านเงื่อนไขการรับข้อเสนอ'
                    : isUpgradingSlot
                    ? `อัปเกรด/เปลี่ยนมาเซ็นกับ ${brand.name}`
                    : `เซ็นสัญญาสปอนเซอร์ (+€${brand.weeklyRetainer.toLocaleString()}/สัปดาห์)`}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
