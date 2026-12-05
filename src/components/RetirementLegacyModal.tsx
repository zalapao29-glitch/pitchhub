import React from 'react';
import { Award, Crown, Globe, Home, PlusCircle, Shield, Sparkles, Star, Trophy, X } from 'lucide-react';
import { getClubById, getCountryByCode } from '../data/worldData';
import { HallOfFameEntry, LegacyTier } from '../types/game';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';

interface RetirementLegacyModalProps {
  entry: HallOfFameEntry;
  mode?: 'retirement' | 'hall_of_fame';
  onStartNewCareer?: () => void;
  onBackToTitle?: () => void;
  onClose?: () => void;
}

const TIER_THEME: Record<
  LegacyTier,
  {
    accentText: string;
    borderClass: string;
    gradientClass: string;
    icon: React.ReactNode;
  }
> = {
  'Legend of Football': {
    accentText: 'text-amber-300',
    borderClass: 'border-amber-400/60',
    gradientClass: 'from-[#2A1E08] via-[#141923] to-[#0B1117]',
    icon: <Crown className="w-5 h-5 text-amber-300 shrink-0" />,
  },
  'World Icon': {
    accentText: 'text-emerald-300',
    borderClass: 'border-emerald-400/55',
    gradientClass: 'from-[#0A221B] via-[#131B24] to-[#0B1117]',
    icon: <Sparkles className="w-5 h-5 text-emerald-300 shrink-0" />,
  },
  'Club Legend': {
    accentText: 'text-sky-300',
    borderClass: 'border-sky-400/55',
    gradientClass: 'from-[#0D1E2E] via-[#131B24] to-[#0B1117]',
    icon: <Shield className="w-5 h-5 text-sky-300 shrink-0" />,
  },
  'Rising Cult Hero': {
    accentText: 'text-slate-200',
    borderClass: 'border-slate-500/60',
    gradientClass: 'from-[#18212B] via-[#131B24] to-[#0B1117]',
    icon: <Star className="w-5 h-5 text-amber-300 shrink-0" />,
  },
};

export const RetirementLegacyModal: React.FC<RetirementLegacyModalProps> = ({
  entry,
  mode = 'retirement',
  onStartNewCareer,
  onBackToTitle,
  onClose,
}) => {
  const theme = TIER_THEME[entry.legacyTier] ?? TIER_THEME['Club Legend'];
  const finalClub = getClubById(entry.finalClubId);
  const country = getCountryByCode(entry.nationalityCode);
  const totalEuroTitles = entry.championsCupTitles + entry.europaCupTitles;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`หอเกียรติยศตำนาน ${entry.playerName}`}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        className={`relative w-full max-w-3xl bg-gradient-to-br ${theme.gradientClass} border ${theme.borderClass} rounded-2xl shadow-2xl overflow-hidden my-auto`}
      >
        {/* Top Stadium Legacy Header */}
        <div className="relative px-5 sm:px-7 pt-6 pb-5 border-b border-slate-800/80">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
                {theme.icon}
                <span>
                  {mode === 'retirement' ? 'CAREER LEGACY POSTER · แขวนสตั๊ดอย่างสมเกียรติ' : 'PITCHPRO HALL OF FAME LEGEND'}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-black tracking-wide text-white uppercase">
                {entry.legacyTier}
              </h2>
              <p className={`text-sm font-semibold ${theme.accentText}`}>
                {entry.legacyTitleTh}
              </p>
            </div>
            {mode === 'hall_of_fame' && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่างตำนาน"
                className="min-h-[44px] min-w-[44px] rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-300 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-7 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Hero Identity Poster Block */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 bg-[#0D151D]/90 border border-slate-800 rounded-xl p-4 sm:p-5">
            <div className="flex items-center gap-4 min-w-0">
              <div className="shrink-0 rounded-xl bg-[#131C24] border border-slate-700/80 p-1.5">
                <PlayerAvatar avatar={entry.avatar} size={84} />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="text-xs text-slate-400">
                  {country.flag} {country.nameTh} · {entry.primaryPos}
                  {entry.secondaryPos ? ` / ${entry.secondaryPos}` : ''}
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white truncate">
                  {entry.playerName}
                </h3>
                <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span>
                    อำลาสนามวัย <strong className="font-mono-num text-white">{entry.retiredAge}</strong> ปี
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    ค้าแข้ง <strong className="font-mono-num text-emerald-400">{entry.seasonsPlayed}</strong> ฤดูกาล
                  </span>
                  {entry.forcedByMaxAge && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-300">ครบเกณฑ์อายุสูงสุด 38 ปี</span>
                    </>
                  )}
                </div>
                <div className="pt-1 flex items-center gap-2 text-xs text-slate-300">
                  <ClubBadge club={finalClub} size={20} showCode={false} />
                  <span>สโมสรสุดท้าย: {finalClub.name}</span>
                </div>
              </div>
            </div>

            {/* Peak OVR Plaque */}
            <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2 bg-[#131C24] border border-amber-400/35 rounded-xl px-4 py-3 text-right">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-amber-300/90 font-semibold">
                  Peak OVR
                </div>
                <div className="font-mono-num text-3xl font-black text-amber-300 leading-none mt-1">
                  {entry.peakOvr}
                </div>
              </div>
              <div className="text-[11px] text-slate-400 font-mono-num">
                ปิดอาชีพ OVR {entry.finalOvr}
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 italic leading-relaxed bg-[#0E151D] border border-slate-800/80 rounded-lg px-4 py-3">
            &ldquo;{entry.legacyQuote}&rdquo;
          </p>

          {/* 6 Core Career Milestones */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-[#0D151D] border border-slate-800 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">ลงสนามรวม</div>
              <div className="font-mono-num text-2xl font-black text-white mt-1">
                {entry.careerApps}
              </div>
            </div>
            <div className="bg-[#0D151D] border border-slate-800 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">ประตูรวม</div>
              <div className="font-mono-num text-2xl font-black text-emerald-400 mt-1">
                {entry.careerGoals}
              </div>
            </div>
            <div className="bg-[#0D151D] border border-slate-800 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">แอสซิสต์รวม</div>
              <div className="font-mono-num text-2xl font-black text-sky-400 mt-1">
                {entry.careerAssists}
              </div>
            </div>
            <div className="bg-[#0D151D] border border-slate-800 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">ถ้วยแชมป์รวม</div>
              <div className="font-mono-num text-2xl font-black text-amber-300 mt-1">
                {entry.careerTrophies}
              </div>
            </div>
            <div className="bg-[#0D151D] border border-slate-800 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">Ballon d&apos;Or</div>
              <div className="font-mono-num text-2xl font-black text-yellow-300 mt-1">
                {entry.ballonDorWins}
              </div>
            </div>
            <div className="bg-[#0D151D] border border-slate-800 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">MOTM</div>
              <div className="font-mono-num text-2xl font-black text-white mt-1">
                {entry.careerMotm}
              </div>
            </div>
          </div>

          {/* Continental, International & Individual Honors Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#0E151D] border border-slate-800 rounded-xl p-4 space-y-1">
              <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <Award className="w-4 h-4 shrink-0" />
                เกียรติยศส่วนบุคคล
              </div>
              <div className="font-mono-num text-lg font-bold text-white">
                {entry.individualAwardsCount} รางวัลใหญ่
              </div>
              <div className="text-[11px] text-slate-400 font-mono-num">
                เรตติ้งสูงสุด {entry.careerBestRating > 0 ? entry.careerBestRating.toFixed(1) : '-'} · ชื่อเสียง {entry.reputation}/100
              </div>
            </div>

            <div className="bg-[#0E151D] border border-slate-800 rounded-xl p-4 space-y-1">
              <div className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                <Globe className="w-4 h-4 shrink-0" />
                สถิติทีมชาติ
              </div>
              <div className="font-mono-num text-lg font-bold text-white">
                {entry.intlCaps} นัด · {entry.intlGoals} ประตู
              </div>
              <div className="text-[11px] text-slate-400 font-mono-num">
                แชมป์ระดับทีมชาติ {entry.intlTrophies} สมัย
              </div>
            </div>

            <div className="bg-[#0E151D] border border-slate-800 rounded-xl p-4 space-y-1">
              <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 shrink-0" />
                เวทีสโมสรยุโรป
              </div>
              <div className="font-mono-num text-lg font-bold text-white">
                {totalEuroTitles} สมัย
              </div>
              <div className="text-[11px] text-slate-400 font-mono-num">
                Champions Cup {entry.championsCupTitles} · Europa Cup {entry.europaCupTitles}
              </div>
            </div>
          </div>

          {/* Clubs Played History */}
          <div className="bg-[#0E151D] border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-300">
              สโมสรที่เคยค้าแข้ง ({entry.clubsPlayedIds.length} สโมสร)
            </div>
            <div className="flex flex-wrap gap-2">
              {entry.clubsPlayedIds.map((clubId) => {
                const club = getClubById(clubId);
                return (
                  <div
                    key={club.id}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#131C24] border border-slate-800 px-3 py-1.5 text-xs text-slate-200"
                  >
                    <ClubBadge club={club} size={18} showCode={false} />
                    <span>{club.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-7 py-4 bg-[#0B1117]/95 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            บันทึกสถิติเข้าสู่ <span className="text-amber-300 font-semibold">หอเกียรติยศ (Hall of Fame)</span> ถาวรเรียบร้อยแล้ว
          </div>
          {mode === 'retirement' ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {onBackToTitle && (
                <button
                  type="button"
                  onClick={onBackToTitle}
                  className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  กลับหน้าหลัก
                </button>
              )}
              {onStartNewCareer && (
                <button
                  type="button"
                  onClick={onStartNewCareer}
                  className="min-h-[46px] px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  สร้างนักเตะใหม่
                </button>
              )}
            </div>
          ) : (
            onClose && (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold cursor-pointer"
              >
                กลับหน้ารวมตำนาน
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};
