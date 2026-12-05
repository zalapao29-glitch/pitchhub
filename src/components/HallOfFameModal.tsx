import React, { useState } from 'react';
import { Award, ChevronRight, Crown, Shield, Trophy, X } from 'lucide-react';
import { getClubById, getCountryByCode } from '../data/worldData';
import { HallOfFameEntry } from '../types/game';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';
import { RetirementLegacyModal } from './RetirementLegacyModal';

interface HallOfFameModalProps {
  entries: HallOfFameEntry[];
  onClose: () => void;
}

export const HallOfFameModal: React.FC<HallOfFameModalProps> = ({ entries, onClose }) => {
  const [selectedEntry, setSelectedEntry] = useState<HallOfFameEntry | null>(null);

  if (selectedEntry) {
    return (
      <RetirementLegacyModal
        entry={selectedEntry}
        mode="hall_of_fame"
        onClose={() => setSelectedEntry(null)}
      />
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="หอเกียรติยศตำนาน (Hall of Fame)"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl bg-[#111922] border border-amber-400/40 rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-[#231A08] via-[#131C24] to-[#111922] border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
                PITCHPRO HALL OF FAME
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white truncate">
                หอเกียรติยศตำนานนักเตะ ({entries.length})
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างหอเกียรติยศ"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-slate-300 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* List Body */}
        <div className="p-4 sm:p-6 max-h-[72vh] overflow-y-auto">
          {entries.length === 0 ? (
            <div className="bg-[#0D141C] border border-slate-800 rounded-xl p-8 text-center space-y-3">
              <Trophy className="w-10 h-10 text-amber-400/70 mx-auto" />
              <div className="text-base font-semibold text-white">
                ยังไม่มีตำนานในหอเกียรติยศ
              </div>
              <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                ปั้นเส้นทางค้าแข้งจนถึงช่วงปลายอาชีพ แล้วเลือกประกาศแขวนสตั๊ดหลังอายุ 34 ปี
                หรือเล่นจนครบเกณฑ์อายุ 38 ปี เพื่อจารึกชื่อและโปสเตอร์เกียรติยศไว้ที่นี่อย่างถาวร
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {entries.map((entry) => {
                const finalClub = getClubById(entry.finalClubId);
                const country = getCountryByCode(entry.nationalityCode);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedEntry(entry)}
                    className="w-full text-left bg-[#151F29] hover:bg-[#1A2734] border border-slate-800 hover:border-amber-400/50 rounded-xl p-4 transition-all cursor-pointer group space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="shrink-0 rounded-lg bg-[#0E151D] border border-slate-700/80 p-1">
                          <PlayerAvatar avatar={entry.avatar} size={52} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                            {entry.legacyTier}
                          </div>
                          <div className="text-base font-bold text-white truncate">
                            {country.flag} {entry.playerName}
                          </div>
                          <div className="text-xs text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                            <ClubBadge club={finalClub} size={16} showCode={false} />
                            <span className="truncate">
                              {entry.primaryPos} · อำลาวัย {entry.retiredAge} ปี ({entry.seasonsPlayed} ซีซัน)
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[10px] text-slate-400 uppercase">Peak OVR</div>
                        <div className="font-mono-num text-xl font-black text-amber-300">
                          {entry.peakOvr}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-2 bg-[#0D151D] border border-slate-800/80 rounded-lg p-2.5 text-center">
                      <div>
                        <div className="text-[10px] text-slate-400">นัด</div>
                        <div className="font-mono-num text-sm font-bold text-white">
                          {entry.careerApps}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">ประตู</div>
                        <div className="font-mono-num text-sm font-bold text-emerald-400">
                          {entry.careerGoals}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">แอสฯ</div>
                        <div className="font-mono-num text-sm font-bold text-sky-400">
                          {entry.careerAssists}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">แชมป์</div>
                        <div className="font-mono-num text-sm font-bold text-amber-300">
                          {entry.careerTrophies}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">B.d&apos;Or</div>
                        <div className="font-mono-num text-sm font-bold text-yellow-300">
                          {entry.ballonDorWins}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400 pt-0.5">
                      <span className="inline-flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-slate-500" />
                        {entry.clubsPlayedIds.length} สโมสร ·{' '}
                        <Award className="w-3.5 h-3.5 text-amber-400" />
                        {entry.individualAwardsCount} รางวัล
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold group-hover:translate-x-0.5 transition-transform">
                        ดูโปสเตอร์ตำนาน
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
