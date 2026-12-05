import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Globe,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { getClubById, getCountryByCode, getLeagueById } from '../data/worldData';
import { LeagueAwardWinner, SeasonAwardsCeremony } from '../types/game';
import { formatMarketValueEur } from '../utils/engine';
import { ClubBadge } from './ClubBadge';

interface AwardsCeremonyModalProps {
  ceremony: SeasonAwardsCeremony;
  readOnly?: boolean;
  onClaim: () => void;
  onClose?: () => void;
}

const AWARD_CARD_THEME: Record<
  LeagueAwardWinner['awardId'],
  {
    accentText: string;
    borderClass: string;
    bgClass: string;
    icon: React.ReactNode;
    primaryStatLabel: (w: LeagueAwardWinner) => string;
  }
> = {
  golden_boot: {
    accentText: 'text-amber-300',
    borderClass: 'border-amber-400/55',
    bgClass: 'from-[#221709] via-[#151A22] to-[#0D131A]',
    icon: <Flame className="w-4 h-4 text-amber-300 shrink-0" />,
    primaryStatLabel: (w) => `${w.winner.goals} ประตู · ${w.winner.assists} แอสซิสต์`,
  },
  playmaker: {
    accentText: 'text-sky-300',
    borderClass: 'border-sky-400/55',
    bgClass: 'from-[#0B1C2E] via-[#121924] to-[#0D131A]',
    icon: <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />,
    primaryStatLabel: (w) => `${w.winner.assists} แอสซิสต์ · ${w.winner.goals} ประตู`,
  },
  league_pots: {
    accentText: 'text-yellow-300',
    borderClass: 'border-yellow-400/65',
    bgClass: 'from-[#251C07] via-[#181713] to-[#0D131A]',
    icon: <Crown className="w-4 h-4 text-yellow-300 shrink-0" />,
    primaryStatLabel: (w) =>
      `เรต ${w.winner.avgRating.toFixed(2)} · ${w.winner.goals}G ${w.winner.assists}A · ทีม #${w.winner.leagueRank}`,
  },
  golden_boy: {
    accentText: 'text-emerald-300',
    borderClass: 'border-emerald-400/55',
    bgClass: 'from-[#09211A] via-[#111B20] to-[#0D131A]',
    icon: <Star className="w-4 h-4 text-emerald-300 shrink-0" />,
    primaryStatLabel: (w) =>
      `อายุ ${w.winner.age} ปี · เรต ${w.winner.avgRating.toFixed(2)} · ${w.winner.goals}G ${w.winner.assists}A`,
  },
};

export const AwardsCeremonyModal: React.FC<AwardsCeremonyModalProps> = ({
  ceremony,
  readOnly = false,
  onClaim,
  onClose,
}) => {
  const [activeSection, setActiveSection] = useState<'league' | 'ballon_dor'>(
    ceremony.userWonAwardIds.includes('ballon_dor') || ceremony.userMadeBallonDorTop10
      ? 'ballon_dor'
      : 'league'
  );

  const userClub = getClubById(ceremony.userClubId);
  const leagueAwards: LeagueAwardWinner[] = [
    ceremony.goldenBoot,
    ceremony.playmaker,
    ceremony.playerOfSeason,
    ceremony.goldenBoy,
  ];
  const worldWinner = ceremony.ballonDorTop10[0];
  const worldWinnerClub = worldWinner ? getClubById(worldWinner.clubId) : userClub;
  const worldWinnerCountry = worldWinner ? getCountryByCode(worldWinner.nationalityCode) : null;
  const maxVotePct = Math.max(1, ceremony.ballonDorTop10[0]?.voteSharePct ?? 25);

  const userWonCount = ceremony.userWonAwardIds.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`พิธีประกาศรางวัลจบฤดูกาลที่ ${ceremony.season}`}
      className="fixed inset-0 z-[72] bg-black/82 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        className="relative w-full max-w-4xl max-h-[94vh] flex flex-col rounded-2xl border border-amber-400/50 bg-[#0A1018] shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        {/* Gala Stage Header */}
        <header className="relative overflow-hidden border-b border-amber-400/25 bg-gradient-to-r from-[#1E1607] via-[#111926] to-[#0B121C] px-4 sm:px-6 py-4 shrink-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 right-12 w-56 h-56 rounded-full bg-amber-400/12 blur-3xl"
          />
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  PITCHPRO END-OF-SEASON GALA · SEASON {ceremony.season}
                </div>
                <h2 className="text-lg sm:text-2xl font-display font-extrabold text-white tracking-tight truncate">
                  พิธีประกาศรางวัลประจำฤดูกาล &amp; Ballon d’Or
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <ClubBadge club={userClub} size={16} showCode={false} />
                    {userClub.name}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>{ceremony.leagueName}</span>
                  <span className="text-slate-600">·</span>
                  <span className="font-mono-num text-emerald-300 font-semibold">
                    {ceremony.userApps} นัด · {ceremony.userGoals}G {ceremony.userAssists}A · เรต{' '}
                    {ceremony.userAvgRating > 0 ? ceremony.userAvgRating.toFixed(2) : '-'}
                  </span>
                </div>
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่างรางวัลชั่วคราว"
                className="min-w-[40px] min-h-[40px] rounded-lg bg-[#141D28] hover:bg-[#1E2A38] border border-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Summary Strip + Sub-Tab Switcher */}
          <div className="relative z-10 mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 bg-[#090F17]/90 border border-slate-800 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setActiveSection('league')}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeSection === 'league'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-[#141E2B]'
                }`}
              >
                <Award className="w-4 h-4 shrink-0" />
                <span>รางวัลประจำลีก (4 รางวัล)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('ballon_dor')}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeSection === 'ballon_dor'
                    ? 'bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-[#141E2B]'
                }`}
              >
                <Globe className="w-4 h-4 shrink-0" />
                <span>World Best / Ballon d’Or Top 10</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              {userWonCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/18 border border-amber-400/60 text-amber-200 font-bold">
                  <Trophy className="w-3.5 h-3.5 text-amber-300" />
                  คุณคว้า {userWonCount} รางวัลในพิธีนี้!
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#131C26] border border-slate-700 text-slate-300 font-medium font-mono-num">
                  อันดับโลก: #{ceremony.userBallonDorRank}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {activeSection === 'league' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {leagueAwards.map((award) => {
                const theme = AWARD_CARD_THEME[award.awardId];
                const winnerClub = getClubById(award.winner.clubId);
                const winnerCountry = getCountryByCode(award.winner.nationalityCode);
                const isUserWinner = award.winner.isUser;

                return (
                  <section
                    key={award.awardId}
                    className={`rounded-xl border p-4 bg-gradient-to-br ${theme.bgClass} ${
                      isUserWinner
                        ? 'border-amber-300 ring-1 ring-amber-300/45 shadow-[0_12px_32px_rgba(251,191,36,0.18)]'
                        : theme.borderClass
                    } space-y-3`}
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {theme.icon}
                          <h3 className={`text-sm font-extrabold truncate ${theme.accentText}`}>
                            {award.titleTh}
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{award.subtitleTh}</p>
                      </div>
                      {isUserWinner ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-extrabold shrink-0">
                          YOU WON!
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                          {award.titleEn}
                        </span>
                      )}
                    </div>

                    {/* Winner Box */}
                    <div
                      className={`rounded-lg border p-3 flex items-center justify-between gap-3 ${
                        isUserWinner
                          ? 'bg-amber-400/14 border-amber-300/60'
                          : 'bg-[#090F17]/85 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ClubBadge club={winnerClub} size={32} showCode={false} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-white truncate">
                              {award.winner.playerName}
                            </span>
                            <span className="text-xs shrink-0" title={winnerCountry.nameTh}>
                              {winnerCountry.flag}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 truncate">
                            {winnerClub.name} · {award.winner.position} · OVR{' '}
                            <span className="font-mono-num font-bold text-white">
                              {award.winner.ovr}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[10px] font-bold uppercase text-amber-300">Winner</div>
                        <div className="font-mono-num text-xs font-extrabold text-white mt-0.5">
                          {theme.primaryStatLabel(award)}
                        </div>
                      </div>
                    </div>

                    {/* Runners-up */}
                    {award.runnersUp.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-400">
                          อันดับรองในลีก
                        </div>
                        {award.runnersUp.map((cand, idx) => {
                          const cClub = getClubById(cand.clubId);
                          return (
                            <div
                              key={cand.playerId}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs border ${
                                cand.isUser
                                  ? 'bg-emerald-500/12 border-emerald-400/45 text-emerald-200'
                                  : 'bg-[#090F17]/60 border-slate-800/70 text-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-mono-num font-bold text-slate-400 w-5 shrink-0">
                                  #{idx + 2}
                                </span>
                                <ClubBadge club={cClub} size={16} showCode={false} />
                                <span className="truncate font-semibold">
                                  {cand.playerName}
                                  {cand.isUser ? ' (คุณ)' : ''}
                                </span>
                              </div>
                              <span className="font-mono-num text-[11px] text-slate-300 shrink-0">
                                {award.awardId === 'golden_boot'
                                  ? `${cand.goals}G (${cand.apps} นัด)`
                                  : award.awardId === 'playmaker'
                                  ? `${cand.assists}A (${cand.apps} นัด)`
                                  : `เรต ${cand.avgRating.toFixed(2)} · ${cand.goals}G ${cand.assists}A`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* User Standing / Eligibility Footer */}
                    <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      {award.userEligible ? (
                        <>
                          <span className="text-slate-400 font-mono-num">
                            ผลงานของคุณ: <span className="text-slate-200 font-semibold">{award.userStatsLine}</span>
                          </span>
                          <span
                            className={`font-mono-num font-bold ${
                              award.userRank === 1
                                ? 'text-amber-300'
                                : award.userRank && award.userRank <= 5
                                ? 'text-emerald-300'
                                : 'text-slate-300'
                            }`}
                          >
                            อันดับของคุณ: #{award.userRank ?? '-'}
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-400">
                          เกณฑ์ของคุณ: <span className="text-amber-200/90">{award.userIneligibleReason}</span>
                        </span>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {/* World Winner Highlight Banner */}
              {worldWinner && (
                <section
                  className={`rounded-xl border p-4 sm:p-5 bg-gradient-to-r ${
                    worldWinner.isUser
                      ? 'from-[#2A1D06] via-[#1B170A] to-[#0D141F] border-amber-300 shadow-[0_14px_40px_rgba(251,191,36,0.24)]'
                      : 'from-[#1D1609] via-[#121923] to-[#0D131D] border-amber-400/50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-200 via-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                        <Crown className="w-7 h-7" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                          BALLON D’OR WINNER · นักเตะยอดเยี่ยมอันดับ 1 ของโลก (S{ceremony.season})
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <h3 className="text-xl sm:text-2xl font-display font-extrabold text-white truncate">
                            {worldWinner.playerName}
                            {worldWinner.isUser ? ' (คุณ!)' : ''}
                          </h3>
                          {worldWinnerCountry && (
                            <span className="text-base shrink-0">{worldWinnerCountry.flag}</span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                            <ClubBadge club={worldWinnerClub} size={16} showCode={false} />
                            {worldWinnerClub.name}
                          </span>
                          <span className="text-slate-600">·</span>
                          <span>{worldWinner.trophiesSummary}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0 bg-[#090F17]/85 border border-amber-400/30 rounded-xl p-2.5 text-center">
                      <div>
                        <div className="text-[10px] text-slate-400">คะแนนโหวต</div>
                        <div className="font-mono-num text-sm font-extrabold text-amber-300">
                          {worldWinner.votePoints}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">ส่วนแบ่ง</div>
                        <div className="font-mono-num text-sm font-extrabold text-white">
                          {worldWinner.voteSharePct}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">G / A</div>
                        <div className="font-mono-num text-sm font-extrabold text-emerald-300">
                          {worldWinner.seasonGoals}/{worldWinner.seasonAssists}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* User World Rank Summary Strip */}
              <section
                className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  ceremony.userMadeBallonDorTop10
                    ? 'bg-emerald-950/35 border-emerald-400/55'
                    : 'bg-[#101822] border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Users className="w-4 h-4 text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-white">
                      อันดับของคุณในการโหวต Ballon d’Or:{' '}
                      <span className="font-mono-num text-amber-300">
                        #{ceremony.userBallonDorRank} ของโลก
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{ceremony.userBallonDorNote}</p>
                  </div>
                </div>
                <div className="font-mono-num text-xs font-bold text-slate-200 shrink-0">
                  {ceremony.userBallonDorPoints} คะแนน ({ceremony.userBallonDorVoteSharePct}%)
                </div>
              </section>

              {/* Top 10 World Nominees Table */}
              <section className="bg-[#0F1722] border border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-amber-300" />
                    <span>ผู้เข้าชิง 10 อันดับแรกของโลก (Ballon d’Or Top 10)</span>
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono-num">
                    คะแนนโหวต &amp; สถิติฤดูกาล
                  </span>
                </div>

                <div className="space-y-2">
                  {ceremony.ballonDorTop10.map((nominee) => {
                    const club = getClubById(nominee.clubId);
                    const league = getLeagueById(nominee.leagueId);
                    const country = getCountryByCode(nominee.nationalityCode);
                    const barPct = Math.max(8, Math.round((nominee.voteSharePct / maxVotePct) * 100));

                    return (
                      <div
                        key={nominee.playerId}
                        className={`rounded-lg border px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                          nominee.isUser
                            ? 'bg-gradient-to-r from-amber-500/18 via-emerald-500/10 to-[#0E1621] border-amber-300/80 ring-1 ring-amber-300/35'
                            : nominee.rank === 1
                            ? 'bg-[#181409] border-amber-400/45'
                            : 'bg-[#0A1018] border-slate-800/85'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-md font-mono-num text-xs font-extrabold flex items-center justify-center shrink-0 ${
                              nominee.rank === 1
                                ? 'bg-amber-400 text-slate-950'
                                : nominee.rank <= 3
                                ? 'bg-amber-400/20 border border-amber-400/50 text-amber-200'
                                : 'bg-[#141D28] text-slate-300'
                            }`}
                          >
                            {nominee.rank}
                          </div>
                          <ClubBadge club={club} size={24} showCode={false} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                                {nominee.playerName}
                              </span>
                              <span className="text-xs" title={country.nameTh}>
                                {country.flag}
                              </span>
                              {nominee.isUser && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[10px] font-extrabold">
                                  YOU
                                </span>
                              )}
                              <span className="text-[10px] font-mono-num font-semibold text-slate-400">
                                {nominee.position} · OVR {nominee.ovr}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {club.name} ({league.name}) ·{' '}
                              <span className="text-amber-200/90">{nominee.trophiesSummary}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-9 sm:pl-0">
                          <div className="text-right font-mono-num">
                            <div className="text-xs font-bold text-emerald-300">
                              {nominee.seasonGoals}G · {nominee.seasonAssists}A
                            </div>
                            <div className="text-[10px] text-slate-400">
                              เรต {nominee.avgRating.toFixed(2)}
                            </div>
                          </div>

                          <div className="w-28 sm:w-32 space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-mono-num">
                              <span className="font-bold text-amber-300">
                                {nominee.votePoints} คะแนน
                              </span>
                              <span className="text-slate-400">{nominee.voteSharePct}%</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  nominee.isUser
                                    ? 'bg-emerald-400'
                                    : nominee.rank === 1
                                    ? 'bg-amber-400'
                                    : 'bg-sky-400'
                                }`}
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Sticky Reward & Claim Footer */}
        <footer className="border-t border-slate-800 bg-[#0B1119] px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {ceremony.reputationGained > 0 || ceremony.marketValueBoostPctGained > 0 ? (
              <>
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-400/12 border border-amber-400/40">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="text-slate-300">ชื่อเสียง:</span>
                  <span className="font-mono-num font-bold text-amber-300">
                    {ceremony.reputationBefore} → {ceremony.reputationAfter} (+{ceremony.reputationGained})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/12 border border-emerald-400/40">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span className="text-slate-300">มูลค่าตลาด:</span>
                  <span className="font-mono-num font-bold text-emerald-300">
                    {formatMarketValueEur(ceremony.marketValueBefore)} →{' '}
                    {formatMarketValueEur(ceremony.marketValueAfter)} (+{ceremony.marketValueBoostPctGained}%)
                  </span>
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-400">
                ทำผลงานให้โดดเด่นในฤดูกาลที่ {ceremony.season + 1} เพื่อคว้ารางวัลส่วนบุคคลและเพิ่มมูลค่าตลาด
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClaim}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:brightness-105 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(251,191,36,0.3)] cursor-pointer whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {readOnly
                ? 'ปิดหน้าต่างสรุปรางวัล'
                : userWonCount > 0
                ? 'รับรางวัล & บันทึกลงสมุดเกียรติประวัติ'
                : `ปิดพิธีและลุยฤดูกาลที่ ${ceremony.season + 1}`}
            </span>
          </button>
        </footer>
      </motion.div>
    </div>
  );
};
