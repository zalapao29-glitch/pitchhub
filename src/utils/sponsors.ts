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
  };
}

export interface SponsorPortfolioSummary {
  activeCount: number;
  maxSlots: number;
  weeklyRetainerTotal: number;
  weeklyRepTotal: number;
  lifetimeSponsorEarnings: number;
  activeWithWarnings: number;
  sportswearContract?: ActiveSponsorContract;
  lifestyleContract?: ActiveSponsorContract;
}

export function getSponsorPortfolioSummary(save: CareerSave): SponsorPortfolioSummary {
  const active = save.activeSponsors || [];
  let weeklyRetainerTotal = 0;
  let weeklyRepTotal = 0;
  let lifetimeSponsorEarnings = 0;
  let activeWithWarnings = 0;

  for (const c of active) {
    const def = getSponsorBrandById(c.brandId);
    if (def) {
      weeklyRetainerTotal += def.weeklyRetainer;
      weeklyRepTotal += def.weeklyRepGain;
    }
    lifetimeSponsorEarnings += c.totalEarned;
    if (c.warningsCount > 0) activeWithWarnings += 1;
  }

  return {
    activeCount: active.length,
    maxSlots: 2,
    weeklyRetainerTotal,
    weeklyRepTotal,
    lifetimeSponsorEarnings,
    activeWithWarnings,
    sportswearContract: active.find((c) => c.category === 'sportswear'),
    lifestyleContract: active.find((c) => c.category === 'lifestyle'),
  };
}

export function sanitizeActiveSponsors(raw?: ActiveSponsorContract[]): ActiveSponsorContract[] {
  if (!Array.isArray(raw)) return [];
  const seenCategories = new Set<string>();
  const cleaned: ActiveSponsorContract[] = [];
  for (const item of raw) {
    if (!item || typeof item.brandId !== 'string') continue;
    const def = getSponsorBrandById(item.brandId);
    if (!def || seenCategories.has(def.category)) continue;
    seenCategories.add(def.category);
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
    if (cleaned.length >= 2) break;
  }
  return cleaned;
}

export function signSponsorContract(
  save: CareerSave,
  brandId: string,
  options?: { replaceExisting?: boolean }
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

  const currentActive = save.activeSponsors || [];
  let replacedBrand: SponsorBrandDef | undefined;
  let nextActive = [...currentActive];

  if (check.existingInCategory) {
    if (!options?.replaceExisting) {
      return {
        ok: false,
        error: `คุณมีสปอนเซอร์หมวด "${brand.categoryLabelTh}" อยู่แล้ว กรุณายกเลิกหรือกดเปลี่ยนสัญญา`,
      };
    }
    replacedBrand = getSponsorBrandById(check.existingInCategory.brandId);
    nextActive = nextActive.filter((c) => c.category !== brand.category);
  }

  if (nextActive.length >= 2) {
    return {
      ok: false,
      error: 'ถือสัญญาสปอนเซอร์พร้อมกันได้สูงสุด 2 หมวด (อุปกรณ์กีฬา 1 + ไลฟ์สไตล์ 1)',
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
        ? `เปลี่ยนสปอนเซอร์หมวด${brand.categoryLabelTh}จาก ${replacedBrand.name} เป็น ${brand.name} (€${brand.weeklyRetainer.toLocaleString()}/สัปดาห์)`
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

export function applySponsorWeeklyTick(save: CareerSave): {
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

  const cappedWeeklyRepGain = Math.min(2, weeklyRepGain);
  if (weeklyRetainerPaid === 0 && cappedWeeklyRepGain === 0) {
    return { nextSave: save, weeklyRetainerPaid: 0, weeklyRepGain: 0 };
  }

  return {
    weeklyRetainerPaid,
    weeklyRepGain: cappedWeeklyRepGain,
    nextSave: {
      ...save,
      bankBalance: save.bankBalance + weeklyRetainerPaid,
      player: {
        ...save.player,
        reputation: clamp((save.player.reputation ?? 10) + cappedWeeklyRepGain, 0, 100),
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
        motmBonusPaid: 0,
        titleBonusPaid,
        totalCashEarned: weeklyRetainerPaid + titleBonusPaid,
        warningsIssued: [],
        terminatedBrands: [],
      },
    };
  }

  let goalBonusPaid = 0;
  let motmBonusPaid = 0;
  const warningsIssued: SponsorMatchWarningItem[] = [];
  const terminatedBrands: SponsorTerminatedItem[] = [];
  const newLogs: CareerLogEntry[] = [];
  const remainingContracts: ActiveSponsorContract[] = [];

  for (const contract of active) {
    const brand = getSponsorBrandById(contract.brandId);
    if (!brand) continue;

    const matchGoalPay = Math.max(0, opts.playerGoals) * brand.goalBonus;
    const matchMotmPay = opts.motm ? brand.motmBonus : 0;
    const matchPay = matchGoalPay + matchMotmPay;

    goalBonusPaid += matchGoalPay;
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

  const totalMatchPay = goalBonusPaid + motmBonusPaid;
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
      motmBonusPaid,
      titleBonusPaid,
      totalCashEarned: weeklyRetainerPaid + totalMatchPay + titleBonusPaid,
      warningsIssued,
      terminatedBrands,
    },
  };
}

export { SPONSOR_BRANDS, getSponsorBrandById };
