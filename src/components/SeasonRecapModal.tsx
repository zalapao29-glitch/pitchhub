import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Award, Trophy } from 'lucide-react';
import { getClubById } from '../data/worldData';
import { IndividualAwardId, SeasonAwardsCeremony } from '../types/game';
import { ClubBadge } from './ClubBadge';

export interface SeasonRecapModalProps {
  ceremony: SeasonAwardsCeremony;
  europeanTitlesWon?: string[];
  intlTitlesWon?: string[];
  isRetiring?: boolean;
  onContinue: () => void;
}

const AWARD_LABEL_TH: Record<IndividualAwardId, string> = {
  golden_boot: 'ดาวซัลโว (Golden Boot)',
  playmaker: 'จอมแอสซิสต์ (Playmaker)',
  league_pots: 'นักเตะยอดเยี่ยมแห่งปีของลีก',
  golden_boy: 'ดาวรุ่งยอดเยี่ยม (Golden Boy)',
  ballon_dor: 'บัลลงดอร์ (Ballon d’Or)',
};

function buildSeasonHeadline(
  ceremony: SeasonAwardsCeremony,
  europeanTitlesWon: string[],
  intlTitlesWon: string[]
): { headline: string; accentClass: string } {
  const hasBallonDor = ceremony.userWonAwardIds.includes('ballon_dor');
  const hasEuroTitle = europeanTitlesWon.length > 0;
  const hasIntlTitle = intlTitlesWon.length > 0;
  const rating = ceremony.userAvgRating;

  if (hasBallonDor) {
    return {
      headline: 'ฤดูกาลระดับตำนาน! คว้ารางวัล Ballon d’Or ครองบัลลังก์ลูกหนังโลก',
      accentClass: 'text-amber-300',
    };
  }
  if (ceremony.userWonLeagueTitle && hasEuroTitle) {
    return {
      headline: 'ดับเบิลแชมป์ประวัติศาสตร์! พาสโมสรครองทั้งถ้วยลีกและเวทียุโรป',
      accentClass: 'text-amber-300',
    };
  }
  if (hasEuroTitle) {
    return {
      headline: `ราชาเวทียุโรป! คว้าแชมป์ ${europeanTitlesWon[0]} ได้อย่างยิ่งใหญ่`,
      accentClass: 'text-amber-300',
    };
  }
  if (ceremony.userWonLeagueTitle) {
    return {
      headline: `แชมป์ลีกเต็มภาคภูมิ! พาทีมจบอันดับ 1 ใน ${ceremony.leagueName}`,
      accentClass: 'text-emerald-300',
    };
  }
  if (hasIntlTitle) {
    return {
      headline: `เกียรติยศระดับชาติ! คว้าแชมป์ ${intlTitlesWon[0]} เพื่อประเทศ`,
      accentClass: 'text-amber-300',
    };
  }
  if (ceremony.userWonAwardIds.length > 0) {
    return {
      headline: 'ฟอร์มส่วนบุคคลเฉิดฉาย คว้ารางวัลยอดเยี่ยมประจำฤดูกาลสำเร็จ',
      accentClass: 'text-emerald-300',
    };
  }
  if (rating >= 7.5) {
    return {
      headline: 'ผลงานสม่ำเสมอระดับท็อปของทีม พร้อมยกระดับล่าแชมป์ในซีซันหน้า',
      accentClass: 'text-sky-300',
    };
  }
  if (ceremony.userApps < 6) {
    return {
      headline: 'ฤดูกาลแห่งการอดทนและเก็บเกี่ยวประสบการณ์ เพื่อคัมแบ็กอย่างแข็งแกร่ง',
      accentClass: 'text-slate-300',
    };
  }
  if (ceremony.userLeagueRank <= 4) {
    return {
      headline: `จบอันดับ #${ceremony.userLeagueRank} บนหัวตาราง ก้าวสำคัญสู่ความสำเร็จปีหน้า`,
      accentClass: 'text-sky-300',
    };
  }
  return {
    headline: 'ปิดฉากอีกหนึ่งฤดูกาลอาชีพ เตรียมพร้อมกลับมาแกร่งกว่าเดิมในปีหน้า',
    accentClass: 'text-slate-200',
  };
}

export const SeasonRecapModal: React.FC<SeasonRecapModalProps> = ({
  ceremony,
  europeanTitlesWon = [],
  intlTitlesWon = [],
  isRetiring = false,
  onContinue,
}) => {
  const club = getClubById(ceremony.userClubId);
  const { headline, accentClass } = buildSeasonHeadline(
    ceremony,
    europeanTitlesWon,
    intlTitlesWon
  );

  const honorsList: { label: string; isMajor: boolean }[] = [];
  if (ceremony.userWonLeagueTitle) {
    honorsList.push({ label: `แชมป์ ${ceremony.leagueName}`, isMajor: true });
  }
  for (const eu of europeanTitlesWon) {
    honorsList.push({ label: `แชมป์ ${eu}`, isMajor: true });
  }
  for (const nt of intlTitlesWon) {
    honorsList.push({ label: `แชมป์ ${nt}`, isMajor: true });
  }
  for (const awardId of ceremony.userWonAwardIds) {
    honorsList.push({ label: AWARD_LABEL_TH[awardId], isMajor: awardId === 'ballon_dor' });
  }
  if (
    ceremony.userMadeBallonDorTop10 &&
    !ceremony.userWonAwardIds.includes('ballon_dor')
  ) {
    honorsList.push({
      label: `Ballon d’Or อันดับ #${ceremony.userBallonDorRank}`,
      isMajor: false,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`สรุปผลงานฤดูกาลที่ ${ceremony.season}`}
      className="fixed inset-0 z-[74] bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="w-full max-w-md rounded-2xl border border-emerald-400/40 bg-[#0D1520] p-4 sm:p-5 space-y-3.5 shadow-2xl"
      >
        {/* Top Club & Season Header */}
        <div className="flex items-center gap-3">
          <div className="shrink-0">
            <ClubBadge club={club} size={46} showCode={false} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-mono-num font-bold text-emerald-300 uppercase tracking-wider">
              Season {ceremony.season} Recap · อันดับ #{ceremony.userLeagueRank}
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white truncate">
              {club.name}
            </h3>
            <p className="text-[11px] text-slate-400 truncate">{ceremony.leagueName}</p>
          </div>
        </div>

        {/* 1-Line Season Verdict / Headline */}
        <div className="rounded-xl bg-[#091018] border border-slate-800 px-3.5 py-2.5">
          <p className={`text-xs font-bold leading-snug ${accentClass}`}>{headline}</p>
        </div>

        {/* 4 Key Stats Grid (Zero-Scroll Single Row) */}
        <div className="grid grid-cols-4 gap-2 text-center font-mono-num tabular-nums">
          <div className="rounded-xl bg-[#091018] border border-slate-800 py-2.5 px-1.5">
            <div className="text-[10px] text-slate-400">ลงสนาม</div>
            <div className="text-base sm:text-lg font-black text-white mt-0.5">
              {ceremony.userApps}
            </div>
          </div>
          <div className="rounded-xl bg-[#091018] border border-slate-800 py-2.5 px-1.5">
            <div className="text-[10px] text-slate-400">ประตู</div>
            <div className="text-base sm:text-lg font-black text-emerald-400 mt-0.5">
              {ceremony.userGoals}
            </div>
          </div>
          <div className="rounded-xl bg-[#091018] border border-slate-800 py-2.5 px-1.5">
            <div className="text-[10px] text-slate-400">แอสซิสต์</div>
            <div className="text-base sm:text-lg font-black text-sky-300 mt-0.5">
              {ceremony.userAssists}
            </div>
          </div>
          <div className="rounded-xl bg-[#091018] border border-slate-800 py-2.5 px-1.5">
            <div className="text-[10px] text-slate-400">เรตเฉลี่ย</div>
            <div className="text-base sm:text-lg font-black text-amber-300 mt-0.5">
              {ceremony.userAvgRating > 0 ? ceremony.userAvgRating.toFixed(2) : '-'}
            </div>
          </div>
        </div>

        {/* Trophies & Awards Showcase */}
        <div className="rounded-xl bg-[#091018] border border-slate-800 px-3.5 py-2.5 space-y-1.5">
          <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>ถ้วยแชมป์ &amp; รางวัลเกียรติยศในฤดูกาลนี้</span>
          </div>
          {honorsList.length > 0 ? (
            <div className="space-y-1">
              {honorsList.slice(0, 3).map((item, idx) => (
                <div
                  key={`${item.label}_${idx}`}
                  className="flex items-center gap-1.5 text-xs font-bold text-amber-200 truncate"
                >
                  {item.isMajor ? (
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  ) : (
                    <Award className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  )}
                  <span className="truncate">{item.label}</span>
                </div>
              ))}
              {honorsList.length > 3 && (
                <div className="text-[11px] text-slate-400 font-mono-num">
                  และอีก {honorsList.length - 3} รางวัลเกียรติยศในสมุดประวัติ
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              ไม่มีถ้วยรางวัลหลักในฤดูกาลนี้ · มุ่งมั่นไล่ล่าความสำเร็จในซีซันหน้า
            </p>
          )}
        </div>

        {/* Single Clear Continue CTA */}
        <button
          type="button"
          onClick={onContinue}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>
            {isRetiring
              ? 'เข้าสู่สรุปอำลาสนามอย่างสมเกียรติ'
              : `ลุยต่อฤดูกาลที่ ${ceremony.season + 1}`}
          </span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </motion.div>
    </div>
  );
};
