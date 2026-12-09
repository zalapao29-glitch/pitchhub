import { SPONSOR_BRANDS, getSponsorBrandById } from '../data/sponsors';
import {
  ActiveSponsorContract,
  CareerLogEntry,
  CareerSave,
  PlayerProfile,
  SponsorBrandDef,
  SponsorMatchReport,
  SponsorMatchWarningItem,
  SponsorTerminatedItem,
} from '../types/game';

export const MAX_SPONSOR_SLOTS = 6;

export const SPONSOR_SLOT_TIERS: { slots: number; minRep: number; labelTh: string }[] = [
  { slots: 1, minRep: 0, labelTh: '0–19' },
  { slots: 2, minRep: 20, labelTh: '20–39' },
  { slots: 3, minRep: 40, labelTh: '40–59' },
  { slots: 4, minRep: 60, labelTh: '60–74' },
  { slots: 5, minRep: 75, labelTh: '75–89' },
  { slots: 6, minRep: 90, labelTh: '90–100' },
];

export function getMaxSponsorSlots(reputation: number): number {
  const rep = Math.max(0, Math.min(100, Math.round(reputation)));
  if (rep >= 90) return 6;
  if (rep >= 75) return 5;
  if (rep >= 60) return 4;
  if (rep >= 40) return 3;
  if (rep >= 20) return 2;
  return 1;
}

export function getNextSponsorSlotUnlock(
  reputation: number
): { nextSlots: number; requiredRep: number } | null {
  const rep = Math.max(0, Math.min(100, Math.round(reputation)));
  for (const tier of SPONSOR_SLOT_TIERS) {
    if (rep < tier.minRep) {
      return { nextSlots: tier.slots, requiredRep: tier.minRep };
    }
  }
  return null;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function hasLuxurySponsorHalo(player: PlayerProfile): boolean {
  return (player.ownedAssets || []).some(
    (a) => a.tier === 'supercar' || a.tier === 'villa' || a.tier === 'private_jet'
  );
}

export function getEffectiveSponsorRepReq(
  brand: SponsorBrandDef,
  player: PlayerProfile
): number {
  const discount = hasLuxurySponsorHalo(player) ? 6 : 0;
  return Math.max(8, brand.minReputation - discount);
}

export function getPlayerRecentFormRating(player: PlayerProfile): {
  avgRating: number;
  ratedMatches: number;
} {
  const seasonRatings = player.seasonRatings || [];
  if (seasonRatings.length > 0) {
    const recent = seasonRatings.slice(-6);
    const avg = recent.reduce((sum, r) => sum + r, 0) / recent.length;
    return {
      avgRating: Number(avg.toFixed(2)),
      ratedMatches: seasonRatings.length,
    };
  }
  const careerRated = player.careerRatedApps ?? 0;
  if (careerRated > 0 && (player.careerRatingSum ?? 0) > 0) {
    return {
      avgRating: Number(((player.careerRatingSum ?? 0) / careerRated).toFixed(2)),
      ratedMatches: careerRated,
    };
  }
  return { avgRating: 0, ratedMatches: 0 };
}

export interface SponsorEligibilityResult {
  eligible: boolean;
  effectiveRepReq: number;
  repDiscountApplied: boolean;
  avgRating: number;
  ratedMatches: number;
  missingReasons: string[];
  existingInCategory?: ActiveSponsorContract;
  alreadySigned: boolean;
  slotsFull: boolean;
}

export function evaluateSponsorEligibility(
  save: CareerSave,
  brand: SponsorBrandDef
): SponsorEligibilityResult {
  const { player } = save;
  const activeSponsors = save.activeSponsors || [];
  const repDiscountApplied = hasLuxurySponsorHalo(player);
  const effectiveRepReq = getEffectiveSponsorRepReq(brand, player);
  const playerRep = player.reputation ?? 40;
  const maxSlots = getMaxSponsorSlots(playerRep);
  const { avgRating, ratedMatches } = getPlayerRecentFormRating(player);
  const existingInCategory = activeSponsors.find((c) => c.category === brand.category);
  const alreadySigned = activeSponsors.some((c) => c.brandId === brand.id);

  const missingReasons: string[] = [];
  if (playerRep < effectiveRepReq) {
    missingReasons.push(`ชื่อเสียง ${effectiveRepReq}+ (ปัจจุบัน ${playerRep})`);
  }
  if (brand.minOvr && player.ovr < brand.minOvr) {
    missingReasons.push(`OVR ${brand.minOvr}+ (ปัจจุบัน ${player.ovr})`);
  }
  if (brand.minAvgRating) {
    if (ratedMatches === 0) {
      missingReasons.push(`ฟอร์มเฉลี่ย ${brand.minAvgRating.toFixed(1)}+ (ลงเล่นอย่างน้อย 1 นัด)`);
    } else if (avgRating < brand.minAvgRating) {
      missingReasons.push(
        `ฟอร์มเฉลี่ย ${brand.minAvgRating.toFixed(1)}+ (ปัจจุบัน ${avgRating.toFixed(2)})`
      );
    }
  }

  return {
    eligible: missingReasons.length === 0,
    effectiveRepReq,
    repDiscountApplied,
    avgRating,
    ratedMatches,
    missingReasons,
    existingInCategory,
    alreadySigned,
    slotsFull: activeSponsors.length >= maxSlots,
  };
}

export interface SponsorPortfolioSummary {
  activeCount: number;
  maxSlots: number;
  absoluteMaxSlots: number;
  nextSlotUnlock: { nextSlots: number; requiredRep: number } | null;
  weeklyRetainerTotal: number;
  weeklyRepTotal: number;
  lifetimeSponsorEarnings: number;
  activeWithWarnings: number;
  sportswearContract?: ActiveSponsorContract;
  lifestyleContract?: ActiveSponsorContract;
  automotiveTechContract?: ActiveSponsorContract;
}

export function getSponsorPortfolioSummary(save: CareerSave): SponsorPortfolioSummary {
  const active = save.activeSponsors || [];
  const playerRep = save.player.reputation ?? 40;
  const maxSlots = getMaxSponsorSlots(playerRep);
  const nextSlotUnlock = getNextSponsorSlotUnlock(playerRep);
  let weeklyRetainerTotal = 0;
  let rawWeeklyRepTotal = 0;
  let lifetimeSponsorEarnings = 0;
  let activeWithWarnings = 0;

  for (const c of active) {
    const def = getSponsorBrandById(c.brandId);
    if (def) {
      weeklyRetainerTotal += def.weeklyRetainer;
      rawWeeklyRepTotal += def.weeklyRepGain;
    }
    lifetimeSponsorEarnings += c.totalEarned;
    if (c.warningsCount > 0) activeWithWarnings += 1;
  }

  return {
    activeCount: active.length,
    maxSlots,
    absoluteMaxSlots: MAX_SPONSOR_SLOTS,
    nextSlotUnlock,
    weeklyRetainerTotal,
    weeklyRepTotal: Math.min(4, rawWeeklyRepTotal),
    lifetimeSponsorEarnings,
    activeWithWarnings,
    sportswearContract: active.find((c) => c.category === 'sportswear'),
    lifestyleContract: active.find((c) => c.category === 'lifestyle'),
    automotiveTechContract: active.find((c) => c.category === 'automotive_tech'),
  };
}

export function sanitizeActiveSponsors(raw?: ActiveSponsorContract[]): ActiveSponsorContract[] {
  if (!Array.isArray(raw)) return [];
  const seenBrands = new Set<string>();
  const cleaned: ActiveSponsorContract[] = [];
  for (const item of raw) {
    if (!item || typeof item.brandId !== 'string') continue;
    const def = getSponsorBrandById(item.brandId);
    if (!def || seenBrands.has(def.id)) continue;
    seenBrands.add(def.id);
    const rawWarnings = Math.max(0, item.warningsCount || 0);
    const rawRedStrikes = Math.max(0, item.redCardStrikes || 0);
    const needsDisciplineCleanup =
      !item.disciplineVerified &&
      (rawRedStrikes > 0 || Boolean(item.lastWarningText?.includes('ใบแดง')));
    const cleanedWarnings = needsDisciplineCleanup
      ? Math.max(0, rawWarnings - Math.max(rawRedStrikes, item.lastWarningText?.includes('ใบแดง') ? 1 : 0))
      : rawWarnings;
    cleaned.push({
      brandId: def.id,
      category: def.category,
      signedSeason: item.signedSeason || 1,
      signedWeek: item.signedWeek || 1,
      warningsCount: cleanedWarnings,
      poorFormStreak: Math.max(0, item.poorFormStreak || 0),
      redCardStrikes: needsDisciplineCleanup ? 0 : rawRedStrikes,
      disciplineVerified: true,
      lastWarningText:
        needsDisciplineCleanup && item.lastWarningText?.includes('ใบแดง')
          ? undefined
          : item.lastWarningText,
      totalEarned: Math.max(0, item.totalEarned || 0),
    });
    if (cleaned.length >= MAX_SPONSOR_SLOTS) break;
  }
  return cleaned;
}

export function signSponsorContract(
  save: CareerSave,
  brandId: string,
  options?: { replaceExisting?: boolean; replaceBrandId?: string }
):
  | { ok: true; nextSave: CareerSave; brand: SponsorBrandDef; replacedBrand?: SponsorBrandDef }
  | { ok: false; error: string } {
  const brand = getSponsorBrandById(brandId);
  if (!brand) {
    return { ok: false, error: 'ไม่พบแบรนด์สปอนเซอร์ที่ต้องการ' };
  }

  const check = evaluateSponsorEligibility(save, brand);
  if (check.alreadySigned) {
    return { ok: false, error: `คุณถือสัญญากับ ${brand.name} อยู่แล้ว` };
  }
  if (!check.eligible) {
    return {
      ok: false,
      error: `คุณสมบัติยังไม่ผ่าน: ${check.missingReasons.join(' · ')}`,
    };
  }

  const playerRep = save.player.reputation ?? 40;
  const maxSlots = getMaxSponsorSlots(playerRep);
  const currentActive = save.activeSponsors || [];
  let replacedBrand: SponsorBrandDef | undefined;
  let nextActive = [...currentActive];

  if (options?.replaceBrandId) {
    const target = nextActive.find((c) => c.brandId === options.replaceBrandId);
    if (!target) {
      return { ok: false, error: 'ไม่พบสัญญาเดิมที่ต้องการสลับออก' };
    }
    replacedBrand = getSponsorBrandById(target.brandId);
    nextActive = nextActive.filter((c) => c.brandId !== options.replaceBrandId);
  } else if (nextActive.length >= maxSlots && options?.replaceExisting) {
    const fallbackTarget =
      nextActive.find((c) => c.category === brand.category) ??
      [...nextActive].sort((a, b) => {
        const retA = getSponsorBrandById(a.brandId)?.weeklyRetainer ?? 0;
        const retB = getSponsorBrandById(b.brandId)?.weeklyRetainer ?? 0;
        return retA - retB;
      })[0];
    if (fallbackTarget) {
      replacedBrand = getSponsorBrandById(fallbackTarget.brandId);
      nextActive = nextActive.filter((c) => c.brandId !== fallbackTarget.brandId);
    }
  }

  if (nextActive.length >= maxSlots) {
    const nextUnlock = getNextSponsorSlotUnlock(playerRep);
    return {
      ok: false,
      error: nextUnlock
        ? `สล็อตสัญญาเต็ม (${nextActive.length}/${maxSlots}) · เพิ่มชื่อเสียงเป็น ${nextUnlock.requiredRep}+ เพื่อปลดล็อก ${nextUnlock.nextSlots} สล็อต หรือเลือกสลับสัญญาเดิม`
        : `ถือสัญญาครบสูงสุด ${maxSlots}/${MAX_SPONSOR_SLOTS} สล็อตแล้ว · ยกเลิกหรือสลับสัญญาเดิมเพื่อเซ็นแบรนด์ใหม่`,
    };
  }

  const newContract: ActiveSponsorContract = {
    brandId: brand.id,
    category: brand.category,
    signedSeason: save.season,
    signedWeek: save.week,
    warningsCount: 0,
    poorFormStreak: 0,
    redCardStrikes: 0,
    disciplineVerified: true,
    totalEarned: 0,
  };
  nextActive.push(newContract);

  const logs: CareerLogEntry[] = [
    {
      id: `sp_sign_${brand.id}_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: 'SPONSOR' as const,
      text: replacedBrand
        ? `สลับสปอนเซอร์จาก ${replacedBrand.name} มาเซ็นสัญญากับ ${brand.name} (€${brand.weeklyRetainer.toLocaleString()}/สัปดาห์)`
        : `เซ็นสัญญาสปอนเซอร์ส่วนตัวกับ ${brand.name} (€${brand.weeklyRetainer.toLocaleString()}/สัปดาห์ · โบนัสยิง €${brand.goalBonus.toLocaleString()})`,
    },
    ...save.careerLogs,
  ].slice(0, 60);

  return {
    ok: true,
    brand,
    replacedBrand,
    nextSave: {
      ...save,
      activeSponsors: nextActive,
      careerLogs: logs,
    },
  };
}

export function terminateSponsorContract(
  save: CareerSave,
  brandId: string
): { ok: true; nextSave: CareerSave; brand: SponsorBrandDef } | { ok: false; error: string } {
  const brand = getSponsorBrandById(brandId);
  const currentActive = save.activeSponsors || [];
  const exists = currentActive.find((c) => c.brandId === brandId);
  if (!brand || !exists) {
    return { ok: false, error: 'ไม่พบสัญญาสปอนเซอร์ที่ต้องการยกเลิก' };
  }

  const nextActive = currentActive.filter((c) => c.brandId !== brandId);
  const logs: CareerLogEntry[] = [
    {
      id: `sp_drop_${brand.id}_${Date.now()}`,
      season: save.season,
      week: save.week,
      type: 'SPONSOR' as const,
      text: `ยกเลิกสัญญาสปอนเซอร์กับ ${brand.name} ด้วยความสมัครใจ (รายได้สะสมจากดีลนี้ €${exists.totalEarned.toLocaleString()})`,
    },
    ...save.careerLogs,
  ].slice(0, 60);

  return {
    ok: true,
    brand,
    nextSave: {
      ...save,
      activeSponsors: nextActive,
      careerLogs: logs,
    },
  };
}

export function applySponsorWeeklyTick(
  save: CareerSave,
  maxReputationCap = 100
): {
  nextSave: CareerSave;
  weeklyRetainerPaid: number;
  weeklyRepGain: number;
} {
  const active = save.activeSponsors || [];
  if (active.length === 0) {
    return { nextSave: save, weeklyRetainerPaid: 0, weeklyRepGain: 0 };
  }

  let weeklyRetainerPaid = 0;
  let weeklyRepGain = 0;

  const updatedContracts = active.map((c) => {
    const def = getSponsorBrandById(c.brandId);
    if (!def) return c;
    weeklyRetainerPaid += def.weeklyRetainer;
    weeklyRepGain += def.weeklyRepGain;
    return {
      ...c,
      totalEarned: c.totalEarned + def.weeklyRetainer,
    };
  });

  const prevRep = save.player.reputation ?? 10;
  const effectiveRepCeiling = Math.max(prevRep, maxReputationCap);
  const cappedWeeklyRepGain = Math.min(4, weeklyRepGain);
  const nextRep = clamp(prevRep + cappedWeeklyRepGain, 0, effectiveRepCeiling);
  const appliedRepGain = Math.max(0, nextRep - prevRep);
  if (weeklyRetainerPaid === 0 && appliedRepGain === 0) {
    return { nextSave: save, weeklyRetainerPaid: 0, weeklyRepGain: 0 };
  }

  return {
    weeklyRetainerPaid,
    weeklyRepGain: appliedRepGain,
    nextSave: {
      ...save,
      bankBalance: save.bankBalance + weeklyRetainerPaid,
      player: {
        ...save.player,
        reputation: nextRep,
      },
      activeSponsors: updatedContracts,
    },
  };
}

export function applySponsorTitleBonus(
  save: CareerSave,
  trophyTitle: string
): {
  nextSave: CareerSave;
  titleBonusPaid: number;
} {
  const active = save.activeSponsors || [];
  if (active.length === 0) {
    return { nextSave: save, titleBonusPaid: 0 };
  }

  let titleBonusPaid = 0;
  const updatedContracts = active.map((c) => {
    const def = getSponsorBrandById(c.brandId);
    if (!def) return c;
    titleBonusPaid += def.titleBonus;
    return {
      ...c,
      totalEarned: c.totalEarned + def.titleBonus,
    };
  });

  if (titleBonusPaid <= 0) {
    return { nextSave: save, titleBonusPaid: 0 };
  }

  const logs: CareerLogEntry[] = [
    {
      id: `sp_title_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      season: save.season,
      week: save.week,
      type: 'SPONSOR' as const,
      text: `รับโบนัสคว้าแชมป์ ${trophyTitle} จากแบรนด์สปอนเซอร์ส่วนตัวรวม +€${titleBonusPaid.toLocaleString()}!`,
    },
    ...save.careerLogs,
  ].slice(0, 60);

  return {
    titleBonusPaid,
    nextSave: {
      ...save,
      bankBalance: save.bankBalance + titleBonusPaid,
      activeSponsors: updatedContracts,
      careerLogs: logs,
    },
  };
}

export function evaluateSponsorPostMatch(
  save: CareerSave,
  opts: {
    playerGoals: number;
    playerAssists?: number;
    cleanSheet?: boolean;
    motm: boolean;
    rating: number;
    hasRedCard: boolean;
    weeklyRetainerPaid?: number;
    weeklyRepGain?: number;
    titleBonusPaid?: number;
  }
): {
  nextSave: CareerSave;
  report: SponsorMatchReport;
} {
  const active = save.activeSponsors || [];
  const weeklyRetainerPaid = opts.weeklyRetainerPaid ?? 0;
  const weeklyRepGain = opts.weeklyRepGain ?? 0;
  const titleBonusPaid = opts.titleBonusPaid ?? 0;

  if (active.length === 0 || opts.rating <= 0) {
    return {
      nextSave: save,
      report: {
        weeklyRetainerPaid,
        weeklyRepGain,
        goalBonusPaid: 0,
        assistBonusPaid: 0,
        cleanSheetBonusPaid: 0,
        motmBonusPaid: 0,
        titleBonusPaid,
        totalCashEarned: weeklyRetainerPaid + titleBonusPaid,
        warningsIssued: [],
        terminatedBrands: [],
      },
    };
  }

  let goalBonusPaid = 0;
  let assistBonusPaid = 0;
  let cleanSheetBonusPaid = 0;
  let motmBonusPaid = 0;
  const warningsIssued: SponsorMatchWarningItem[] = [];
  const terminatedBrands: SponsorTerminatedItem[] = [];
  const newLogs: CareerLogEntry[] = [];
  const remainingContracts: ActiveSponsorContract[] = [];

  for (const contract of active) {
    const brand = getSponsorBrandById(contract.brandId);
    if (!brand) continue;

    const matchGoalPay = Math.max(0, opts.playerGoals) * brand.goalBonus;
    const matchAssistPay = Math.max(0, opts.playerAssists ?? 0) * (brand.assistBonus ?? 0);
    const matchCleanSheetPay = opts.cleanSheet ? brand.cleanSheetBonus ?? 0 : 0;
    const matchMotmPay = opts.motm ? brand.motmBonus : 0;
    const matchPay = matchGoalPay + matchAssistPay + matchCleanSheetPay + matchMotmPay;

    goalBonusPaid += matchGoalPay;
    assistBonusPaid += matchAssistPay;
    cleanSheetBonusPaid += matchCleanSheetPay;
    motmBonusPaid += matchMotmPay;

    const needsCleanup =
      !contract.disciplineVerified &&
      (contract.redCardStrikes > 0 || Boolean(contract.lastWarningText?.includes('ใบแดง')));
    let nextWarnings = needsCleanup
      ? Math.max(
          0,
          contract.warningsCount -
            Math.max(contract.redCardStrikes, contract.lastWarningText?.includes('ใบแดง') ? 1 : 0)
        )
      : contract.warningsCount;
    let nextStreak = contract.poorFormStreak;
    let nextRedStrikes = needsCleanup ? 0 : contract.redCardStrikes;
    let lastWarningText =
      needsCleanup && contract.lastWarningText?.includes('ใบแดง')
        ? undefined
        : contract.lastWarningText;
    let terminatedReason: string | null = null;

    if (opts.hasRedCard) {
      nextRedStrikes += 1;
      nextWarnings += 1;
      const reason = 'ได้รับใบแดงในสนาม ส่งผลต่อภาพลักษณ์แบรนด์';
      lastWarningText = reason;
      if (nextWarnings > brand.maxWarnings || nextRedStrikes >= 2) {
        terminatedReason =
          nextRedStrikes >= 2
            ? 'ได้รับใบแดงซ้ำซ้อน ขัดต่อเงื่อนไขความประพฤติร้ายแรง'
            : `สะสมคำเตือนเกินกำหนด (${nextWarnings}/${brand.maxWarnings}) หลังโดนใบแดง`;
      } else {
        warningsIssued.push({
          brandId: brand.id,
          brandName: brand.name,
          reason,
          warningsCount: nextWarnings,
          maxWarnings: brand.maxWarnings,
        });
        newLogs.push({
          id: `sp_warn_rc_${brand.id}_${Date.now()}`,
          season: save.season,
          week: save.week,
          type: 'SPONSOR',
          text: `${brand.name} ออกคำเตือนอย่างเป็นทางการ (${nextWarnings}/${brand.maxWarnings}): ${reason}`,
        });
      }
    } else if (opts.rating < brand.minMatchRatingWarning) {
      nextStreak += 1;
      const severeSlump = opts.rating < 5.7;
      if (severeSlump || nextStreak >= 2) {
        nextWarnings += 1;
        nextStreak = 0;
        const reason = severeSlump
          ? `ฟอร์มต่ำกว่ามาตรฐานมาก (เรตติ้ง ${opts.rating.toFixed(1)})`
          : `ฟอร์มตกต่อเนื่อง (เรตติ้งต่ำกว่า ${brand.minMatchRatingWarning.toFixed(1)} สองนัดติด)`;
        lastWarningText = reason;
        if (nextWarnings > brand.maxWarnings) {
          terminatedReason = `ผลงานในสนามต่ำกว่าเกณฑ์ต่อเนื่องและเกินโควตาคำเตือน (${nextWarnings}/${brand.maxWarnings})`;
        } else {
          warningsIssued.push({
            brandId: brand.id,
            brandName: brand.name,
            reason,
            warningsCount: nextWarnings,
            maxWarnings: brand.maxWarnings,
          });
          newLogs.push({
            id: `sp_warn_fm_${brand.id}_${Date.now()}`,
            season: save.season,
            week: save.week,
            type: 'SPONSOR',
            text: `${brand.name} ออกคำเตือนอย่างเป็นทางการ (${nextWarnings}/${brand.maxWarnings}): ${reason}`,
          });
        }
      }
    } else {
      nextStreak = 0;
      if (opts.rating >= 8.2 && nextWarnings > 0) {
        nextWarnings = Math.max(0, nextWarnings - 1);
        if (nextWarnings === 0) {
          nextRedStrikes = 0;
        }
        lastWarningText =
          nextWarnings === 0
            ? undefined
            : `โชว์ฟอร์มระดับ ${opts.rating.toFixed(1)} ช่วยลดคำเตือนเหลือ ${nextWarnings}/${brand.maxWarnings}`;
      }
    }

    if (terminatedReason) {
      terminatedBrands.push({
        brandId: brand.id,
        brandName: brand.name,
        reason: terminatedReason,
      });
      newLogs.push({
        id: `sp_term_${brand.id}_${Date.now()}`,
        season: save.season,
        week: save.week,
        type: 'SPONSOR',
        text: `${brand.name} ประกาศยกเลิกสัญญาสปอนเซอร์ทันที: ${terminatedReason}`,
      });
    } else {
      remainingContracts.push({
        ...contract,
        warningsCount: nextWarnings,
        poorFormStreak: nextStreak,
        redCardStrikes: nextRedStrikes,
        disciplineVerified: true,
        lastWarningText,
        totalEarned: contract.totalEarned + matchPay,
      });
    }
  }

  const totalMatchPay = goalBonusPaid + assistBonusPaid + cleanSheetBonusPaid + motmBonusPaid;
  const repPenalty = terminatedBrands.length * 2;
  const nextRep =
    repPenalty > 0
      ? clamp((save.player.reputation ?? 40) - repPenalty, 0, 100)
      : save.player.reputation;

  const nextSave: CareerSave = {
    ...save,
    bankBalance: save.bankBalance + totalMatchPay,
    player: {
      ...save.player,
      reputation: nextRep,
    },
    activeSponsors: remainingContracts,
    careerLogs:
      newLogs.length > 0 ? [...newLogs, ...save.careerLogs].slice(0, 60) : save.careerLogs,
  };

  return {
    nextSave,
    report: {
      weeklyRetainerPaid,
      weeklyRepGain,
      goalBonusPaid,
      assistBonusPaid,
      cleanSheetBonusPaid,
      motmBonusPaid,
      titleBonusPaid,
      totalCashEarned: weeklyRetainerPaid + totalMatchPay + titleBonusPaid,
      warningsIssued,
      terminatedBrands,
    },
  };
}

export { SPONSOR_BRANDS, getSponsorBrandById };
