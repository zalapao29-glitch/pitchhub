import {
  CareerSave,
  InvestmentCategoryChange,
  InvestmentCategoryId,
  InvestmentDecisionEvent,
  InvestmentHolding,
  InvestmentMonthlySummary,
} from '../types/game';

export interface InvestmentCategoryDef {
  id: InvestmentCategoryId;
  nameTh: string;
  shortLabelTh: string;
  riskLabelTh: string;
  vibeTh: string;
  rangeLabelTh: string;
  minInvest: number;
  buyFeePct: number;
  sellFeePct: number;
  monthlyHoldingFeePct: number;
  sampleNames: string[];
}

export const MAX_ACTIVE_INVESTMENTS = 6;

export const INVESTMENT_CATEGORIES: InvestmentCategoryDef[] = [
  {
    id: 'luxury_watches',
    nameTh: 'นาฬิกาหรู & ของสะสม',
    shortLabelTh: 'นาฬิกาหรู',
    riskLabelTh: 'ปานกลาง-สูง',
    vibeTh: 'ตามกระแสแฟชั่น พลิกกำไรไวหรือราคาดิ่งฉับพลัน',
    rangeLabelTh: '-18% ถึง +30% / เดือน',
    minInvest: 1000,
    buyFeePct: 0.02,
    sellFeePct: 0.015,
    monthlyHoldingFeePct: 0.008,
    sampleNames: [
      'Chronograph Limited Edition',
      'Vintage Diver เรือนทอง',
      'คอลเลกชันสตั๊ดทองคำพร้อมลายเซ็น',
      'Skeleton Tourbillon หายาก',
    ],
  },
  {
    id: 'hospitality',
    nameTh: 'ร้านอาหาร คาเฟ่ & ไนท์ไลฟ์',
    shortLabelTh: 'ร้านอาหาร & คาเฟ่',
    riskLabelTh: 'ปานกลาง',
    vibeTh: 'สร้างบารมีในเมือง มีกำไรสม่ำเสมอหรือสะดุดค่าใช้จ่าย',
    rangeLabelTh: '-16% ถึง +16% / เดือน',
    minInvest: 1000,
    buyFeePct: 0.02,
    sellFeePct: 0.02,
    monthlyHoldingFeePct: 0.012,
    sampleNames: [
      'บิสโทรย่านสนามซ้อม',
      'รูฟท็อปเลานจ์ใจกลางเมือง',
      'Matchday Specialty Cafe',
      'วีไอพีสปอร์ตเลานจ์',
    ],
  },
  {
    id: 'tech_startup',
    nameTh: 'หุ้นเทค & สตาร์ตอัป',
    shortLabelTh: 'หุ้นเทค & สตาร์ตอัป',
    riskLabelTh: 'สูง',
    vibeTh: 'อัพไซด์พุ่งแรงระดับยูนิคอร์น แต่เสี่ยงเผาเงินทุนสูง',
    rangeLabelTh: '-30% ถึง +42% / เดือน',
    minInvest: 1000,
    buyFeePct: 0.02,
    sellFeePct: 0.015,
    monthlyHoldingFeePct: 0.005,
    sampleNames: [
      'AI วิเคราะห์แท็กติกฟุตบอล',
      'Wearable Recovery Tech',
      'สตาร์ตอัป Creator Commerce',
      'แอปโภชนาการนักกีฬา',
    ],
  },
  {
    id: 'crypto',
    nameTh: 'คริปโต & โทเคนผันผวน',
    shortLabelTh: 'คริปโต & โทเคน',
    riskLabelTh: 'สูงมาก',
    vibeTh: 'เหวี่ยงสุดขั้ว ลุ้นรวยข้ามคืนหรือเจอดิ่งแรงไม่ทันตั้งตัว',
    rangeLabelTh: '-44% ถึง +65% / เดือน',
    minInvest: 500,
    buyFeePct: 0.02,
    sellFeePct: 0.02,
    monthlyHoldingFeePct: 0.008,
    sampleNames: [
      'Club Fan Token Basket',
      'DeFi Bluechip Liquidity',
      'Meme Coin Rocket Alpha',
      'Layer-2 Sports Token',
    ],
  },
  {
    id: 'real_estate',
    nameTh: 'อสังหาฯ ปล่อยเช่า',
    shortLabelTh: 'อสังหาฯ ปล่อยเช่า',
    riskLabelTh: 'ต่ำ-ปานกลาง',
    vibeTh: 'ค่าเช่าเดินช้าแต่มั่นคง มีค่าซ่อมบำรุงแทรกเป็นระยะ',
    rangeLabelTh: '-8% ถึง +10% / เดือน',
    minInvest: 2500,
    buyFeePct: 0.025,
    sellFeePct: 0.02,
    monthlyHoldingFeePct: 0.01,
    sampleNames: [
      'คอนโดปล่อยเช่าย่านธุรกิจ',
      'อพาร์ตเมนต์ใกล้สเตเดียม',
      'พูลวิลล่าปล่อยเช่าระยะสั้น',
      'เซอร์วิสสวีทใจกลางเมือง',
    ],
  },
];

export function getInvestmentCategoryDef(categoryId: InvestmentCategoryId): InvestmentCategoryDef {
  return (
    INVESTMENT_CATEGORIES.find((c) => c.id === categoryId) ?? INVESTMENT_CATEGORIES[0]
  );
}

export function getSellProceedsEstimate(holding: InvestmentHolding): {
  grossValue: number;
  sellFee: number;
  netProceeds: number;
  netProfit: number;
  netProfitPct: number;
} {
  const cat = getInvestmentCategoryDef(holding.categoryId);
  const grossValue = Math.max(0, Math.round(holding.currentValue));
  const sellFee = Math.round(grossValue * cat.sellFeePct);
  const netProceeds = Math.max(0, grossValue - sellFee);
  const netProfit = netProceeds - holding.investedAmount;
  const netProfitPct =
    holding.investedAmount > 0
      ? Number(((netProfit / holding.investedAmount) * 100).toFixed(1))
      : 0;
  return {
    grossValue,
    sellFee,
    netProceeds,
    netProfit,
    netProfitPct,
  };
}

export function getPortfolioTotals(investments: InvestmentHolding[] | undefined): {
  totalInvested: number;
  totalCurrentValue: number;
  totalNetProfit: number;
  totalReturnPct: number;
} {
  const list = investments ?? [];
  const totalInvested = list.reduce((sum, h) => sum + h.investedAmount, 0);
  const totalCurrentValue = list.reduce((sum, h) => sum + h.currentValue, 0);
  const totalNetProfit = totalCurrentValue - totalInvested;
  const totalReturnPct =
    totalInvested > 0 ? Number(((totalNetProfit / totalInvested) * 100).toFixed(1)) : 0;
  return {
    totalInvested,
    totalCurrentValue,
    totalNetProfit,
    totalReturnPct,
  };
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function rollCategoryMonthlyReturnPct(categoryId: InvestmentCategoryId): number {
  const roll = Math.random();
  switch (categoryId) {
    case 'luxury_watches': {
      // Trend-driven: quick hype spikes or sudden drops
      if (roll < 0.14) return randomBetween(0.18, 0.30);
      if (roll < 0.58) return randomBetween(0.03, 0.16);
      if (roll < 0.88) return randomBetween(-0.10, -0.02);
      return randomBetween(-0.18, -0.11);
    }
    case 'hospitality': {
      // Social prestige, steady gains or sudden operational losses
      if (roll < 0.62) return randomBetween(0.025, 0.15);
      if (roll < 0.86) return randomBetween(-0.07, -0.015);
      return randomBetween(-0.16, -0.08);
    }
    case 'tech_startup': {
      // High upside, high burn risk
      if (roll < 0.15) return randomBetween(0.24, 0.42);
      if (roll < 0.52) return randomBetween(0.06, 0.22);
      if (roll < 0.84) return randomBetween(-0.18, -0.04);
      return randomBetween(-0.30, -0.19);
    }
    case 'crypto': {
      // Extreme swings — big wins or painful crashes
      if (roll < 0.16) return randomBetween(0.32, 0.65);
      if (roll < 0.48) return randomBetween(0.09, 0.30);
      if (roll < 0.80) return randomBetween(-0.24, -0.06);
      return randomBetween(-0.44, -0.25);
    }
    case 'real_estate':
    default: {
      // Slower, steadier returns with occasional maintenance hits
      if (roll < 0.78) return randomBetween(0.018, 0.095);
      return randomBetween(-0.08, -0.02);
    }
  }
}

export function buyInvestment(
  save: CareerSave,
  categoryId: InvestmentCategoryId,
  grossAmount: number
):
  | { ok: true; nextSave: CareerSave; holding: InvestmentHolding; feePaid: number }
  | { ok: false; error: string } {
  const cat = getInvestmentCategoryDef(categoryId);
  const existing = save.investments ?? [];
  if (existing.length >= MAX_ACTIVE_INVESTMENTS) {
    return {
      ok: false,
      error: `พอร์ตเต็มแล้ว (ถือครองสูงสุด ${MAX_ACTIVE_INVESTMENTS} รายการ — ขายออกบางส่วนก่อน)`,
    };
  }
  const cleanAmount = Math.round(grossAmount);
  if (!Number.isFinite(cleanAmount) || cleanAmount < cat.minInvest) {
    return {
      ok: false,
      error: `หมวด${cat.shortLabelTh} ลงทุนขั้นต่ำ €${cat.minInvest.toLocaleString()}`,
    };
  }
  if (save.bankBalance < cleanAmount) {
    return {
      ok: false,
      error: `เงินสดไม่พอ (ต้องการ €${cleanAmount.toLocaleString()})`,
    };
  }

  const buyFee = Math.round(cleanAmount * cat.buyFeePct);
  const initialValue = Math.max(50, cleanAmount - buyFee);
  const usedNames = new Set(existing.map((h) => h.name));
  const availableNames = cat.sampleNames.filter((n) => !usedNames.has(n));
  const pool = availableNames.length > 0 ? availableNames : cat.sampleNames;
  const pickedName = pool[Math.floor(Math.random() * pool.length)];

  const initialPct = Number((((initialValue - cleanAmount) / cleanAmount) * 100).toFixed(1));

  const holding: InvestmentHolding = {
    id: `inv_${categoryId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    categoryId,
    name: pickedName,
    investedAmount: cleanAmount,
    currentValue: initialValue,
    totalFeesPaid: buyFee,
    openedSeason: save.season,
    openedWeek: save.week,
    monthsHeld: 0,
    lastChangePct: initialPct,
  };

  const nextSave: CareerSave = {
    ...save,
    bankBalance: save.bankBalance - cleanAmount,
    investments: [holding, ...existing],
  };

  return { ok: true, nextSave, holding, feePaid: buyFee };
}

export function sellInvestment(
  save: CareerSave,
  holdingId: string
):
  | {
      ok: true;
      nextSave: CareerSave;
      soldHolding: InvestmentHolding;
      netProceeds: number;
      sellFee: number;
      netProfit: number;
    }
  | { ok: false; error: string } {
  const existing = save.investments ?? [];
  const target = existing.find((h) => h.id === holdingId);
  if (!target) {
    return { ok: false, error: 'ไม่พบรายการลงทุนนี้ในพอร์ต' };
  }

  const estimate = getSellProceedsEstimate(target);
  const nextInvestments = existing.filter((h) => h.id !== holdingId);
  const clearsEvent =
    save.pendingInvestmentEvent && save.pendingInvestmentEvent.holdingId === holdingId
      ? null
      : save.pendingInvestmentEvent ?? null;

  const nextSave: CareerSave = {
    ...save,
    bankBalance: save.bankBalance + estimate.netProceeds,
    investments: nextInvestments,
    pendingInvestmentEvent: clearsEvent,
  };

  return {
    ok: true,
    nextSave,
    soldHolding: target,
    netProceeds: estimate.netProceeds,
    sellFee: estimate.sellFee,
    netProfit: estimate.netProfit,
  };
}

function buildInvestmentDecisionEvent(
  holding: InvestmentHolding,
  season: number,
  week: number
): InvestmentDecisionEvent {
  const uid = `invev_${season}_${week}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const doubleDownCost = Math.max(500, Math.round((holding.currentValue * 0.35) / 100) * 100);
  const val = holding.currentValue;

  switch (holding.categoryId) {
    case 'luxury_watches': {
      const isHype = Math.random() < 0.6;
      if (isHype) {
        const mult = 1.28;
        const cashOutVal = Math.round(val * mult);
        return {
          id: uid,
          holdingId: holding.id,
          categoryId: holding.categoryId,
          holdingName: holding.name,
          kind: 'buyout',
          title: 'ดีลเลอร์วีไอพียื่นซื้อนาฬิกาด่วน!',
          description: `หลังรูปคุณใส่นาฬิการุ่นนี้ลงซ้อมหลุดเข้าสื่อ นักสะสมกระเป๋าหนักยื่นข้อเสนอซื้อ "${holding.name}" ทันทีที่ราคา +28%`,
          buyoutMultiplier: mult,
          optionA: {
            label: `ขายปิดดีลรับ €${cashOutVal.toLocaleString()}`,
            hint: 'รับกำไร +28% เข้ากระเป๋าทันที',
          },
          optionB: {
            label: 'ถือต่อรอลุ้นราคาขึ้นอีก',
            hint: 'เสี่ยงผันผวนตามกระแสเดือนถัดไป',
          },
        };
      }
      const cutLossCash = Math.round(val * 0.88);
      return {
        id: uid,
        holdingId: holding.id,
        categoryId: holding.categoryId,
        holdingName: holding.name,
        kind: 'setback',
        title: 'ข่าวลือของปลอมป่วนตลาดนาฬิกา!',
        description: `มีข่าวลือล็อตปลอมระบาดจนราคาตลาดของ "${holding.name}" สะดุดแรง คุณจะช้อนเพิ่มตอนราคาตกหรือรีบตัดขาดทุน?`,
        doubleDownCost,
        cutLossReturnRate: 0.88,
        optionA: {
          label: `ช้อนซื้อเพิ่ม (€${doubleDownCost.toLocaleString()})`,
          hint: 'เพิ่มทุนลุ้นเด้งกลับเมื่อกระแสนิ่ง',
          cashCost: doubleDownCost,
        },
        optionB: {
          label: `ตัดขาดทุนรับคืน €${cutLossCash.toLocaleString()}`,
          hint: 'ขายออกทันทีที่ 88% ของมูลค่าปัจจุบัน',
        },
      };
    }

    case 'hospitality': {
      const isSetback = Math.random() < 0.65;
      if (isSetback) {
        const cutLossCash = Math.round(val * 0.9);
        return {
          id: uid,
          holdingId: holding.id,
          categoryId: holding.categoryId,
          holdingName: holding.name,
          kind: 'setback',
          title: 'เพื่อนร่วมทีมยกโขยงกินฟรีที่ร้านคุณ!',
          description: `กัปตันและเพื่อนร่วมทีมพากันมาฉลองที่ "${holding.name}" พร้อมขอลงบิลเจ้าของร้าน บิลปลายเดือนบานปลาย!`,
          doubleDownCost,
          cutLossReturnRate: 0.9,
          optionA: {
            label: `อัดทุนโปรโมตร้านต่อ (€${doubleDownCost.toLocaleString()})`,
            hint: 'เปลี่ยนดราม่าเป็นไวรัลร้านดัง ลุ้นยอดขายพุ่ง',
            cashCost: doubleDownCost,
          },
          optionB: {
            label: `ถอนหุ้นตัดจบ รับคืน €${cutLossCash.toLocaleString()}`,
            hint: 'ขายหุ้นให้หุ้นส่วนก่อนบิลบานปลายกว่านี้',
          },
        };
      }
      const mult = 1.24;
      const cashOutVal = Math.round(val * mult);
      return {
        id: uid,
        holdingId: holding.id,
        categoryId: holding.categoryId,
        holdingName: holding.name,
        kind: 'buyout',
        title: 'กลุ่มทุนท้องถิ่นขอซื้อกิจการต่อ!',
        description: `หลังสื่อท้องถิ่นรีวิว "${holding.name}" จนคิวแน่นทุกคืน มีนายทุนเสนอซื้อหุ้นทั้งหมดของคุณในราคาพรีเมียม +24%`,
        buyoutMultiplier: mult,
        optionA: {
          label: `ขายกิจการรับ €${cashOutVal.toLocaleString()}`,
          hint: 'ปิดจ๊อบรับกำไร +24% ทันที',
        },
        optionB: {
          label: 'เก็บไว้เป็นร้านโปรดของทีมต่อ',
          hint: 'ถือลุ้นปันผลและมูลค่าระยะยาว',
        },
      };
    }

    case 'tech_startup': {
      const isBuyout = Math.random() < 0.5;
      if (isBuyout) {
        const mult = 1.35;
        const cashOutVal = Math.round(val * mult);
        return {
          id: uid,
          holdingId: holding.id,
          categoryId: holding.categoryId,
          holdingName: holding.name,
          kind: 'buyout',
          title: 'กองทุนใหญ่ยื่นซื้อหุ้น Series B!',
          description: `"${holding.name}" เพิ่งคว้าดีลสโมสรใหญ่ กองทุนต่างชาติเสนอซื้อหุ้นของคุณทันทีที่มูลค่า +35%`,
          buyoutMultiplier: mult,
          optionA: {
            label: `ขายหุ้นรับ €${cashOutVal.toLocaleString()}`,
            hint: 'ล็อกกำไร +35% เข้าธนาคารทันที',
          },
          optionB: {
            label: 'ถือต่อลุ้นเข้าตลาดหุ้น',
            hint: 'หวังรอบถัดไปพุ่งแรงกว่าเดิม',
          },
        };
      }
      const cutLossCash = Math.round(val * 0.82);
      return {
        id: uid,
        holdingId: holding.id,
        categoryId: holding.categoryId,
        holdingName: holding.name,
        kind: 'setback',
        title: 'สตาร์ตอัปเงินสดร่อยหรอ ขอระดมทุนฉุกเฉิน!',
        description: `ผู้ก่อตั้ง "${holding.name}" โทรหาคุณกลางดึกหลังค่าเซิร์ฟเวอร์พุ่งสูง — จะเติมทุนเพิ่มหรือตัดขายออกตอนนี้?`,
        doubleDownCost,
        cutLossReturnRate: 0.82,
        optionA: {
          label: `อัดฉีดเพิ่ม Double Down (€${doubleDownCost.toLocaleString()})`,
          hint: 'เสี่ยงสูงแต่ถ้าพลิกฟื้นได้กำไรคูณสอง',
          cashCost: doubleDownCost,
        },
        optionB: {
          label: `Cut Loss ขายทิ้งรับ €${cutLossCash.toLocaleString()}`,
          hint: 'ยอมเจ็บตัวขายออก 82% เพื่อรักษากระแสเงินสด',
        },
      };
    }

    case 'crypto': {
      const isHype = Math.random() < 0.52;
      if (isHype) {
        const mult = 1.42;
        const cashOutVal = Math.round(val * mult);
        return {
          id: uid,
          holdingId: holding.id,
          categoryId: holding.categoryId,
          holdingName: holding.name,
          kind: 'hype',
          title: 'กราฟแท่งเขียวทะลุฟ้า! วาฬกำลังไล่ซื้อ',
          description: `"${holding.name}" กำลังติดเทรนด์โซเชียล ราคาสปอตพุ่งแรงแบบไม่ทันตั้งตัว — ขายทำกำไรตอนนี้เลยไหม?`,
          buyoutMultiplier: mult,
          optionA: {
            label: `เทขายทำกำไร €${cashOutVal.toLocaleString()}`,
            hint: 'ออกของที่ +42% ก่อนเจ้ามือเทกระจาด',
          },
          optionB: {
            label: 'HODL! ถือลุ้นไปดวงจันทร์',
            hint: 'มีลุ้นพุ่งต่อหรือโดนทุบหนัก',
          },
        };
      }
      const cutLossCash = Math.round(val * 0.78);
      return {
        id: uid,
        holdingId: holding.id,
        categoryId: holding.categoryId,
        holdingName: holding.name,
        kind: 'setback',
        title: 'เจ้ามือเทขาย! ตลาดคริปโตแดงเดือด',
        description: `ราคา "${holding.name}" ร่วงวูบหลังข่าวลือในกลุ่มแชตนักเตะ — จะช้อนซื้อตอนแดงหรือ Cut Loss หนีตาย?`,
        doubleDownCost,
        cutLossReturnRate: 0.78,
        optionA: {
          label: `ช้อนสู้ตลาด (€${doubleDownCost.toLocaleString()})`,
          hint: 'ซื้อถัวตอนราคาร่วง ลุ้นรีบาวด์แรง',
          cashCost: doubleDownCost,
        },
        optionB: {
          label: `Cut Loss รับคืน €${cutLossCash.toLocaleString()}`,
          hint: 'ขายออกที่ 78% ดีกว่าปล่อยดิ่งเหลือศูนย์',
        },
      };
    }

    case 'real_estate':
    default: {
      const isBuyout = Math.random() < 0.45;
      if (isBuyout) {
        const mult = 1.18;
        const cashOutVal = Math.round(val * mult);
        return {
          id: uid,
          holdingId: holding.id,
          categoryId: holding.categoryId,
          holdingName: holding.name,
          kind: 'buyout',
          title: 'นักพัฒนาที่ดินขอซื้อตึกเหมาแปลง!',
          description: `ทำเลของ "${holding.name}" กำลังจะสร้างรถไฟฟ้าผ่าน บริษัทอสังหาฯ เสนอซื้อต่อทันทีที่ +18%`,
          buyoutMultiplier: mult,
          optionA: {
            label: `ขายรับกำไร €${cashOutVal.toLocaleString()}`,
            hint: 'ปิดดีลรับเงินก้อน +18% แบบไร้ความเสี่ยง',
          },
          optionB: {
            label: 'เก็บไว้กินค่าเช่าระยะยาว',
            hint: 'รอรับผลตอบแทนนิ่งๆ ต่อไป',
          },
        };
      }
      const cutLossCash = Math.round(val * 0.93);
      return {
        id: uid,
        holdingId: holding.id,
        categoryId: holding.categoryId,
        holdingName: holding.name,
        kind: 'setback',
        title: 'ท่อประปาหลักแตก! ค่าซ่อมฉุกเฉินมาเยือน',
        description: `ผู้จัดการตึก "${holding.name}" แจ้งเหตุน้ำรั่วฉุกเฉิน ต้องรีโนเวตระบบท่อ — จะลงเงินปรับปรุงเป็นห้องพรีเมียมหรือขายต่อให้นายหน้า?`,
        doubleDownCost,
        cutLossReturnRate: 0.93,
        optionA: {
          label: `รีโนเวตอัปเกรด (€${doubleDownCost.toLocaleString()})`,
          hint: 'เพิ่มมูลค่าห้องและค่าเช่าในอนาคต',
          cashCost: doubleDownCost,
        },
        optionB: {
          label: `ขายให้นายหน้ารับ €${cutLossCash.toLocaleString()}`,
          hint: 'ตัดภาระซ่อมบำรุง รับเงินคืน 93% ทันที',
        },
      };
    }
  }
}

export function resolveInvestmentEvent(
  save: CareerSave,
  choice: 'A' | 'B'
): { ok: true; nextSave: CareerSave } | { ok: false; error: string } {
  const event = save.pendingInvestmentEvent;
  if (!event || event.outcome) {
    return { ok: false, error: 'ไม่มีอีเวนต์การลงทุนที่รอตัดสินใจ' };
  }
  const existing = save.investments ?? [];
  const target = existing.find((h) => h.id === event.holdingId);
  if (!target) {
    return {
      ok: true,
      nextSave: {
        ...save,
        pendingInvestmentEvent: null,
      },
    };
  }

  if (event.kind === 'buyout' || event.kind === 'hype') {
    if (choice === 'A') {
      const mult = event.buyoutMultiplier ?? 1.25;
      const payout = Math.round(target.currentValue * mult);
      const nextInvestments = existing.filter((h) => h.id !== target.id);
      const outcome = {
        chosenChoice: 'A' as const,
        summaryText: `ขาย "${target.name}" ปิดดีลเรียบร้อย! รับเงินสด €${payout.toLocaleString()} เข้าบัญชีธนาคาร`,
        cashDelta: payout,
        holdingValueDelta: -target.currentValue,
        liquidated: true,
      };
      return {
        ok: true,
        nextSave: {
          ...save,
          bankBalance: save.bankBalance + payout,
          investments: nextInvestments,
          pendingInvestmentEvent: {
            ...event,
            outcome,
          },
        },
      };
    }
    // Choice B: Hold & Ride the Wave
    const lucky = Math.random() < 0.62;
    const pct = lucky ? randomBetween(0.06, 0.16) : randomBetween(-0.08, 0.02);
    const nextVal = Math.max(50, Math.round(target.currentValue * (1 + pct)));
    const delta = nextVal - target.currentValue;
    const nextInvestments = existing.map((h) =>
      h.id === target.id
        ? {
            ...h,
            currentValue: nextVal,
            lastChangePct: Number((pct * 100).toFixed(1)),
          }
        : h
    );
    const outcome = {
      chosenChoice: 'B' as const,
      summaryText:
        delta >= 0
          ? `ถือต่อได้ผล! ราคา "${target.name}" ขยับเพิ่มอีก +€${delta.toLocaleString()} (${(pct * 100).toFixed(1)}%)`
          : `กระแสเริ่มแผ่ว! "${target.name}" ย่อตัวลง €${Math.abs(delta).toLocaleString()} (${(pct * 100).toFixed(1)}%)`,
      cashDelta: 0,
      holdingValueDelta: delta,
      liquidated: false,
    };
    return {
      ok: true,
      nextSave: {
        ...save,
        investments: nextInvestments,
        pendingInvestmentEvent: {
          ...event,
          outcome,
        },
      },
    };
  }

  // event.kind === 'setback'
  if (choice === 'A') {
    const cost = event.doubleDownCost ?? Math.max(500, Math.round(target.currentValue * 0.35));
    if (save.bankBalance < cost) {
      return {
        ok: false,
        error: `เงินสดไม่พอสำหรับ Double Down (ต้องการ €${cost.toLocaleString()})`,
      };
    }
    const reboundWin = Math.random() < 0.65;
    const pct = reboundWin ? randomBetween(0.14, 0.34) : randomBetween(-0.18, -0.05);
    const baseAfterInjection = target.currentValue + cost;
    const nextVal = Math.max(50, Math.round(baseAfterInjection * (1 + pct)));
    const netDelta = nextVal - target.currentValue;
    const nextInvestments = existing.map((h) =>
      h.id === target.id
        ? {
            ...h,
            investedAmount: h.investedAmount + cost,
            currentValue: nextVal,
            lastChangePct: Number((pct * 100).toFixed(1)),
          }
        : h
    );
    const outcome = {
      chosenChoice: 'A' as const,
      summaryText: reboundWin
        ? `กล้าได้กล้าเสียสำเร็จ! หลังเติมทุน €${cost.toLocaleString()} มูลค่า "${target.name}" ดีดกลับ +${(pct * 100).toFixed(1)}% เป็น €${nextVal.toLocaleString()}`
        : `ตลาดยังไม่ฟื้นหลังเติมทุน €${cost.toLocaleString()} — มูลค่า "${target.name}" ปรับตัว ${(pct * 100).toFixed(1)}% เหลือ €${nextVal.toLocaleString()}`,
      cashDelta: -cost,
      holdingValueDelta: netDelta,
      liquidated: false,
    };
    return {
      ok: true,
      nextSave: {
        ...save,
        bankBalance: save.bankBalance - cost,
        investments: nextInvestments,
        pendingInvestmentEvent: {
          ...event,
          outcome,
        },
      },
    };
  }

  // Choice B: Cut Loss
  const rate = event.cutLossReturnRate ?? 0.85;
  const salvageCash = Math.max(50, Math.round(target.currentValue * rate));
  const nextInvestments = existing.filter((h) => h.id !== target.id);
  const outcome = {
    chosenChoice: 'B' as const,
    summaryText: `ตัดขาดทุน "${target.name}" เรียบร้อย — รับเงินสดคืน €${salvageCash.toLocaleString()} เข้าบัญชี`,
    cashDelta: salvageCash,
    holdingValueDelta: -target.currentValue,
    liquidated: true,
  };
  return {
    ok: true,
    nextSave: {
      ...save,
      bankBalance: save.bankBalance + salvageCash,
      investments: nextInvestments,
      pendingInvestmentEvent: {
        ...event,
        outcome,
      },
    },
  };
}

export function processMonthlyInvestmentTick(
  save: CareerSave,
  options?: {
    completedSeason?: number;
    completedWeek?: number;
    isSeasonEnd?: boolean;
    retiringNow?: boolean;
  }
): CareerSave {
  const isSeasonEnd = Boolean(options?.isSeasonEnd);
  const completedSeason = options?.completedSeason ?? save.season;
  const completedWeek = options?.completedWeek ?? save.week;
  const isMonthBoundary = completedWeek > 0 && (completedWeek % 4 === 0 || isSeasonEnd);
  if (!isMonthBoundary) return save;

  const tickKey = `${completedSeason}_w${completedWeek}${isSeasonEnd ? '_end' : ''}`;
  if (save.lastInvestmentUpdateWeekKey === tickKey) {
    return save;
  }

  const holdings = save.investments ?? [];
  if (holdings.length === 0) {
    return {
      ...save,
      lastInvestmentUpdateWeekKey: tickKey,
    };
  }

  let totalValueBefore = 0;
  let totalValueAfter = 0;
  let totalInvested = 0;
  let totalFeesPaid = 0;
  const changes: InvestmentCategoryChange[] = [];

  const nextHoldings: InvestmentHolding[] = holdings.map((holding) => {
    const cat = getInvestmentCategoryDef(holding.categoryId);
    const valBefore = holding.currentValue;
    totalValueBefore += valBefore;
    totalInvested += holding.investedAmount;

    const marketPct = rollCategoryMonthlyReturnPct(holding.categoryId);
    const afterMarket = Math.max(50, Math.round(valBefore * (1 + marketPct)));
    const holdingFee = Math.max(10, Math.round(afterMarket * cat.monthlyHoldingFeePct));
    const valAfter = Math.max(50, afterMarket - holdingFee);
    const netChangePct =
      valBefore > 0 ? Number((((valAfter - valBefore) / valBefore) * 100).toFixed(1)) : 0;

    totalValueAfter += valAfter;
    totalFeesPaid += holdingFee;

    changes.push({
      holdingId: holding.id,
      name: holding.name,
      categoryId: holding.categoryId,
      valueBefore: valBefore,
      valueAfter: valAfter,
      feePaid: holdingFee,
      changePct: netChangePct,
    });

    return {
      ...holding,
      currentValue: valAfter,
      totalFeesPaid: holding.totalFeesPaid + holdingFee,
      monthsHeld: holding.monthsHeld + 1,
      lastChangePct: netChangePct,
    };
  });

  const netChangePct =
    totalValueBefore > 0
      ? Number((((totalValueAfter - totalValueBefore) / totalValueBefore) * 100).toFixed(1))
      : 0;

  const summary: InvestmentMonthlySummary = {
    season: completedSeason,
    week: completedWeek,
    totalInvested,
    totalValueBefore,
    totalValueAfter,
    holdingFeesPaid: totalFeesPaid,
    netChangePct,
    changes,
  };

  let nextPendingEvent = save.pendingInvestmentEvent ?? null;
  if (nextPendingEvent?.outcome) {
    nextPendingEvent = null;
  }
  if (!options?.retiringNow && !nextPendingEvent && nextHoldings.length > 0 && Math.random() < 0.42) {
    const picked = nextHoldings[Math.floor(Math.random() * nextHoldings.length)];
    nextPendingEvent = buildInvestmentDecisionEvent(picked, completedSeason, completedWeek);
  }

  return {
    ...save,
    investments: nextHoldings,
    lastInvestmentUpdate: summary,
    pendingInvestmentEvent: nextPendingEvent,
    lastInvestmentUpdateWeekKey: tickKey,
  };
}
