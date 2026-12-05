import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Flag, Play, ShieldAlert, Sparkles, Trophy, X } from 'lucide-react';
import { InternationalCareerRecord, NationalTeamCallup } from '../types/game';
import { getClubById, getCountryByCode } from '../data/worldData';
import { ClubBadge } from './ClubBadge';

interface NationalTeamModalProps {
  callup: NationalTeamCallup | null;
  campResult: NationalTeamCallup | null;
  intlCareer?: InternationalCareerRecord;
  onAcceptCallup: () => void;
  onDeclineCallup: () => void;
  onPlayIntlMatch: () => void;
  onDismissResult: () => void;
  onClose: () => void;
}

export const NationalTeamModal: React.FC<NationalTeamModalProps> = ({
  callup,
  campResult,
  intlCareer,
  onAcceptCallup,
  onDeclineCallup,
  onPlayIntlMatch,
  onDismissResult,
  onClose,
}) => {
  const activeCamp = callup ?? campResult;
  if (!activeCamp) return null;

  const isSummaryMode = !callup && Boolean(campResult);
  const country = getCountryByCode(activeCamp.countryCode);

  return (
    <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="bg-[#0E1722] border border-amber-400/55 rounded-2xl max-w-xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-5 my-auto shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
      >
        {/* Header Banner */}
        <div className="relative overflow-hidden rounded-xl border border-amber-400/35 bg-gradient-to-br from-[#142923] via-[#131C27] to-[#1D180B] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <ClubBadge club={getClubById(`nt_${activeCamp.countryCode}`)} size={50} />
                <span
                  className="absolute -bottom-1 -right-1 text-base leading-none drop-shadow"
                  title={country.nameTh}
                >
                  {country.flag}
                </span>
              </div>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                  {isSummaryMode ? (
                    <>
                      <Trophy className="w-3.5 h-3.5 shrink-0" />
                      <span>สรุปผลงานแคมป์ทีมชาติ</span>
                    </>
                  ) : (
                    <>
                      <Flag className="w-3.5 h-3.5 shrink-0" />
                      <span>ติดโผรายชื่อทีมชาติ! · {activeCamp.triggerLabel}</span>
                    </>
                  )}
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white truncate mt-0.5">
                  {activeCamp.teamNameTh}
                </h3>
                <div className="text-xs text-slate-300 truncate">
                  {activeCamp.tier === 'SENIOR' ? 'ทีมชาติชุดใหญ่ (Senior Squad)' : 'ทีมชาติชุดเยาวชน (U23 Squad)'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={isSummaryMode ? onDismissResult : onClose}
              aria-label="ปิดหน้าต่างทีมชาติ"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#16212E] hover:bg-[#1E2C3C] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tournament Info */}
        <section className="rounded-xl bg-[#0A1118] border border-slate-800 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-sm sm:text-base font-extrabold text-white truncate">
                {activeCamp.tournamentNameTh}
              </span>
            </div>
            <span className="font-mono-num text-[11px] font-bold text-emerald-300 shrink-0">
              {activeCamp.groupName ? `${activeCamp.groupName} · ` : ''}
              {activeCamp.hasKnockoutStage ?? activeCamp.isKnockout ? 'รอบกลุ่ม + น็อกเอาต์' : 'รอบแบ่งกลุ่ม'}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{activeCamp.tournamentSubtitle}</p>
        </section>

        {/* Camp Result Banner (Summary Mode) */}
        {isSummaryMode && activeCamp.finalSummaryText && (
          <section
            className={`rounded-xl border p-4 space-y-2 ${
              activeCamp.wonTournament
                ? 'bg-amber-950/35 border-amber-400/65 text-amber-100'
                : 'bg-emerald-950/30 border-emerald-500/45 text-emerald-100'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-extrabold">
              {activeCamp.wonTournament ? (
                <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              )}
              <span>{activeCamp.wonTournament ? 'คว้าแชมป์ระดับนานาชาติสำเร็จ!' : 'จบภารกิจทีมชาติ'}</span>
            </div>
            <p className="text-xs leading-relaxed opacity-95">{activeCamp.finalSummaryText}</p>
          </section>
        )}

        {/* Mini Group Standings Preview */}
        {activeCamp.groupStandings && activeCamp.groupStandings.length > 0 && (
          <section className="rounded-xl bg-[#0A1118] border border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
              <span>ตารางคะแนน {activeCamp.groupName ?? 'รอบแบ่งกลุ่ม'}</span>
              <span className="text-emerald-300">Top 2 เข้ารอบ</span>
            </div>
            <div className="space-y-1 text-xs">
              {activeCamp.groupStandings.map((row, idx) => {
                const rowCountry = getCountryByCode(row.countryCode);
                const isMine = row.countryCode === activeCamp.countryCode || row.isPlayerTeam;
                return (
                  <div
                    key={row.countryCode}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg ${
                      isMine
                        ? 'bg-emerald-500/15 border border-emerald-500/35 text-white font-bold'
                        : idx < 2
                        ? 'bg-[#101924] text-slate-200'
                        : 'text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-num text-[11px] w-4 text-center">{idx + 1}</span>
                      <span>{rowCountry.flag}</span>
                      <span className="truncate">{row.teamNameTh}</span>
                    </div>
                    <div className="font-mono-num text-[11px] shrink-0">
                      {row.played} นัด · <strong className="text-white">{row.points} คะแนน</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Fixtures List */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
            <span>โปรแกรมการแข่งขันในแคมป์</span>
            <span className="font-mono-num text-slate-400">
              {activeCamp.fixtures.filter((f) => f.played).length}/{activeCamp.fixtures.length} นัด
            </span>
          </div>

          <div className="space-y-2">
            {activeCamp.fixtures.map((fx, idx) => {
              const oppCountry = getCountryByCode(fx.opponentCountryCode);
              const isCurrent =
                !isSummaryMode &&
                activeCamp.status === 'accepted' &&
                idx === activeCamp.currentFixtureIndex;
              const won =
                fx.played &&
                typeof fx.teamScore === 'number' &&
                typeof fx.opponentScore === 'number' &&
                fx.teamScore > fx.opponentScore;
              const draw =
                fx.played &&
                typeof fx.teamScore === 'number' &&
                typeof fx.opponentScore === 'number' &&
                fx.teamScore === fx.opponentScore;

              return (
                <div
                  key={`${fx.matchIndex}_${fx.opponentCountryCode}`}
                  className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                    isCurrent
                      ? 'bg-emerald-950/35 border-emerald-400/65'
                      : 'bg-[#0A1118] border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <ClubBadge club={getClubById(`nt_${fx.opponentCountryCode}`)} size={34} />
                      <span
                        className="absolute -bottom-1 -right-1 text-xs leading-none drop-shadow"
                        title={oppCountry.nameTh}
                      >
                        {oppCountry.flag}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-amber-300 truncate">
                        {fx.roundLabel}
                        {isCurrent ? ' · นัดถัดไป' : ''}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-white truncate">
                        {activeCamp.teamNameTh} vs {fx.opponentNameTh}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num">
                        ความแกร่งคู่แข่ง {fx.opponentRating}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {fx.played ? (
                      <div className="space-y-0.5">
                        <div
                          className={`font-mono-num text-sm font-black ${
                            won ? 'text-emerald-400' : draw ? 'text-amber-300' : 'text-rose-400'
                          }`}
                        >
                          {fx.teamScore} - {fx.opponentScore}
                        </div>
                        <div className="font-mono-num text-[11px] text-slate-300">
                          {fx.playerGoals ?? 0}G {fx.playerAssists ?? 0}A ·{' '}
                          <span className="text-amber-300">{(fx.rating ?? 6.5).toFixed(1)}</span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-[11px] font-mono-num font-bold text-slate-400">
                        {isCurrent ? 'พร้อมลงสนาม' : 'รอแข่งขัน'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Cumulative International Stats Strip */}
        {intlCareer && (
          <div className="grid grid-cols-4 gap-2 rounded-xl bg-[#0A1118] border border-slate-800 p-3 text-center">
            <div>
              <div className="text-[10px] text-slate-400">ติดทีมชาติรวม</div>
              <div className="font-mono-num text-base font-black text-white mt-0.5">
                {intlCareer.totalCaps} นัด
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">ประตูทีมชาติ</div>
              <div className="font-mono-num text-base font-black text-emerald-400 mt-0.5">
                {intlCareer.totalGoals}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">แอสซิสต์</div>
              <div className="font-mono-num text-base font-black text-sky-400 mt-0.5">
                {intlCareer.totalAssists}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">แชมป์ทีมชาติ</div>
              <div className="font-mono-num text-base font-black text-amber-300 mt-0.5">
                {intlCareer.intlTrophies}
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        {isSummaryMode ? (
          <button
            type="button"
            onClick={onDismissResult}
            className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 font-black text-sm cursor-pointer transition-all"
          >
            กลับสู่สโมสร
          </button>
        ) : activeCamp.status === 'pending' ? (
          <div className="space-y-2.5">
            <div className="flex items-start gap-2 rounded-lg bg-[#0A1118] border border-slate-800 px-3 py-2 text-[11px] text-slate-300">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                การตอบรับเข้าแคมป์จะให้คุณลงเล่นแมตช์ทีมชาติแบบ 2D เต็มรูปแบบ เพิ่มชื่อเสียงและสร้างโอกาสย้ายไปลีกระดับสูง
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onDeclineCallup}
                className="min-h-[46px] py-2.5 px-4 rounded-xl bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
              >
                ขอถอนตัว (-2 ชื่อเสียง)
              </button>
              <button
                type="button"
                onClick={onAcceptCallup}
                className="min-h-[46px] py-2.5 px-4 rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 font-black text-sm cursor-pointer shadow-[0_10px_24px_rgba(245,158,11,0.28)]"
              >
                ตอบรับเข้าแคมป์ทีมชาติ
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] py-2.5 px-4 rounded-xl bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
            >
              ปิดหน้าต่าง
            </button>
            <button
              type="button"
              onClick={onPlayIntlMatch}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 font-black text-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>ลงสนามทีมชาติทันที</span>
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
