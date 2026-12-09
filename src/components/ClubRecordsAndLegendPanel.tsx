import React from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  History,
  Medal,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { getClubById, getCountryByCode, resolveClubId } from '../data/worldData';
import {
  CareerSave,
  ClubRecordBreakEvent,
  ClubRecordHolder,
  ClubRecordId,
} from '../types/game';
import {
  CLUB_STATUS_TIERS,
  evaluateClubStatusTier,
  getClubCareerStats,
  getClubRecordBook,
} from '../utils/engine';
import { ClubBadge } from './ClubBadge';

interface ClubRecordsAndLegendPanelProps {
  save: CareerSave;
  compact?: boolean;
}

const RECORD_ORDER: ClubRecordId[] = [
  'season_goals',
  'season_assists',
  'all_time_goals',
  'all_time_apps',
];

function getRecordIcon(id: ClubRecordId, broken: boolean) {
  const cls = broken ? 'w-4 h-4 text-amber-300' : 'w-4 h-4 text-slate-300';
  switch (id) {
    case 'season_goals':
      return <Flame className={cls} />;
    case 'season_assists':
      return <Sparkles className={cls} />;
    case 'all_time_goals':
      return <Trophy className={cls} />;
    case 'all_time_apps':
    default:
      return <Medal className={cls} />;
  }
}

export const ClubRecordsAndLegendPanel: React.FC<ClubRecordsAndLegendPanelProps> = ({
  save,
  compact = false,
}) => {
  const clubId = resolveClubId(save.contract.clubId);
  const club = getClubById(clubId);
  const status = evaluateClubStatusTier(save, clubId);
  const recordBook = getClubRecordBook(save, clubId);
  const clubStats = getClubCareerStats(save, clubId);

  const playerCurrentChase: Record<ClubRecordId, { current: number; caption: string }> = {
    season_goals: {
      current: clubStats.currentSeasonGoals,
      caption:
        clubStats.bestSeasonGoals > clubStats.currentSeasonGoals
          ? `ฤดูกาลนี้ ${clubStats.currentSeasonGoals} (สูงสุดส่วนตัว ${clubStats.bestSeasonGoals})`
          : `ผลงานฤดูกาลนี้`,
    },
    season_assists: {
      current: clubStats.currentSeasonAssists,
      caption:
        clubStats.bestSeasonAssists > clubStats.currentSeasonAssists
          ? `ฤดูกาลนี้ ${clubStats.currentSeasonAssists} (สูงสุดส่วนตัว ${clubStats.bestSeasonAssists})`
          : `ผลงานฤดูกาลนี้`,
    },
    all_time_goals: {
      current: clubStats.goals,
      caption: `ยิงสะสมให้ ${club.shortCode}`,
    },
    all_time_apps: {
      current: clubStats.apps,
      caption: `ลงเล่นสะสมให้ ${club.shortCode}`,
    },
  };

  const overallTierTrackPct = (() => {
    if (status.tierIndex >= 5) return 100;
    const baseSegment = (status.tierIndex - 1) * 25;
    return Math.min(100, Math.round(baseSegment + (status.progressPct / 100) * 25));
  })();

  const formerClubs = (save.player.careerClubsPlayed ?? [])
    .map((cid) => resolveClubId(cid))
    .filter((cid, idx, arr) => cid !== clubId && arr.indexOf(cid) === idx)
    .map((cid) => ({
      club: getClubById(cid),
      evalStatus: evaluateClubStatusTier(save, cid),
      stats: getClubCareerStats(save, cid),
    }))
    .filter((item) => item.stats.apps > 0 || item.evalStatus.recordsHeldCount > 0);

  return (
    <div className="space-y-5">
      {/* 1. CLUB STATUS TIER & LEGEND PROGRESSION */}
      <section className="rounded-xl bg-[#0c121e] border border-white/10 p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <ClubBadge club={club} size={compact ? 40 : 46} showCode />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300/90 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>ระดับสถานะในสโมสร (Club Status)</span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {status.titleTh}
                </h3>
                <span className="text-xs font-semibold text-slate-400">
                  {status.titleEn} · {club.name}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{status.descriptionTh}</p>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <div className="text-[11px] font-medium text-slate-400">คะแนนความผูกพันสโมสร</div>
            <div className="text-2xl font-black font-mono-num tabular-nums text-amber-300 leading-tight">
              {status.score.toLocaleString()}
              {status.nextTierMinScore !== null && (
                <span className="text-sm font-semibold text-slate-500">
                  {' '}
                  / {status.nextTierMinScore.toLocaleString()}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 font-mono-num tabular-nums">
              {status.nextTierMinScore !== null && status.nextTierTitleTh
                ? status.score >= status.nextTierMinScore && status.nextTierLockHintTh
                  ? `คะแนนถึงเกณฑ์แล้ว · รอปลดล็อก "${status.nextTierTitleTh}"`
                  : `อีก ${Math.max(0, status.nextTierMinScore - status.score).toLocaleString()} คะแนนสู่ "${status.nextTierTitleTh}"`
                : 'สถานะสูงสุดตลอดกาลของสโมสร'}
            </div>
            {status.nextTierLockHintTh && (
              <div className="text-[10px] text-amber-300/90 mt-0.5 font-medium">
                {status.nextTierLockHintTh}
              </div>
            )}
          </div>
        </div>

        {/* 5-Tier Progression Bar */}
        <div className="mt-5">
          <div className="relative h-2 w-full rounded-full bg-slate-800/90 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 transition-all duration-500"
              style={{ width: `${overallTierTrackPct}%` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2">
            {CLUB_STATUS_TIERS.map((tier) => {
              const reached = status.tierIndex >= tier.tierIndex;
              const isCurrent = status.tierIndex === tier.tierIndex;
              return (
                <div
                  key={tier.tierId}
                  className={`rounded-lg px-2.5 py-2 border transition-colors ${
                    isCurrent
                      ? 'bg-amber-500/12 border-amber-400/50 text-white'
                      : reached
                      ? 'bg-emerald-500/8 border-emerald-400/25 text-slate-200'
                      : 'bg-slate-900/55 border-white/5 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num tabular-nums">
                    <span className={isCurrent ? 'text-amber-300 font-bold' : ''}>
                      ระดับ {tier.tierIndex}
                    </span>
                    {reached ? (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${
                          isCurrent ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      />
                    ) : (
                      <span>{tier.minScore}+</span>
                    )}
                  </div>
                  <div
                    className={`mt-1 text-xs font-bold truncate ${
                      isCurrent
                        ? 'text-amber-200'
                        : reached
                        ? 'text-white'
                        : 'text-slate-400'
                    }`}
                  >
                    {tier.titleTh}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    {!reached && tier.minSeasons > 0
                      ? `ขั้นต่ำ ${tier.minSeasons} ฤดูกาล · ${tier.minApps} นัด`
                      : tier.titleEn}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Clean unboxed club tenure metadata */}
        <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-300 font-mono-num tabular-nums">
          <span>
            ลงสนามให้ทีม <strong className="text-white">{status.apps}</strong> นัด
          </span>
          <span className="text-slate-600">·</span>
          <span>
            ยิง <strong className="text-white">{status.goals}</strong> ประตู
          </span>
          <span className="text-slate-600">·</span>
          <span>
            แอสซิสต์ <strong className="text-white">{status.assists}</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span>
            อยู่กับสโมสร <strong className="text-white">{status.seasonsAtClub}</strong> ฤดูกาล
          </span>
          <span className="text-slate-600">·</span>
          <span>
            คว้าแชมป์ <strong className="text-white">{status.titlesWon}</strong> ถ้วย
          </span>
          <span className="text-slate-600">·</span>
          <span>
            ครองสถิติสโมสร{' '}
            <strong className={status.recordsHeldCount > 0 ? 'text-amber-300' : 'text-white'}>
              {status.recordsHeldCount}/4
            </strong>
          </span>
          {status.isCaptain && (
            <>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                <span className="inline-flex items-center justify-center w-4 h-4 rounded-sm bg-amber-400 text-slate-950 text-[10px] font-black">
                  C
                </span>
                กัปตันทีม (+140 คะแนน)
              </span>
            </>
          )}
        </div>
      </section>

      {/* 2. CLUB ALL-TIME & SEASON RECORDS BOARD */}
      <section className="rounded-xl bg-[#0c121e] border border-white/10 p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" />
              <span>กระดานสถิติสูงสุดของสโมสร (Club Records)</span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-white mt-0.5">
              ทำเนียบสถิติตลอดกาลและต่อฤดูกาล — {club.name}
            </h3>
          </div>
          <div className="text-xs text-slate-400 font-mono-num tabular-nums">
            ทำลายแล้ว{' '}
            <span className="font-bold text-amber-300">{status.recordsHeldCount} / 4</span> สถิติ
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {RECORD_ORDER.map((recId) => {
            const rec: ClubRecordHolder = recordBook.records[recId];
            const chase = playerCurrentChase[recId];
            const pct = rec.holderIsUser
              ? 100
              : Math.min(99, Math.round((chase.current / Math.max(1, rec.value)) * 100));
            const remaining = Math.max(0, rec.value + 1 - chase.current);
            const holderCountry = rec.holderNationalityCode
              ? getCountryByCode(rec.holderNationalityCode)
              : null;

            return (
              <div
                key={rec.id}
                className={`rounded-xl p-4 border transition-colors ${
                  rec.holderIsUser
                    ? 'bg-gradient-to-br from-amber-500/12 via-[#11192a] to-[#0f1726] border-amber-400/45'
                    : 'bg-[#111a2c] border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                      {getRecordIcon(rec.id, rec.holderIsUser)}
                      <span className="truncate">{rec.titleTh}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{rec.subtitleTh}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-2xl font-black font-mono-num tabular-nums leading-none ${
                        rec.holderIsUser ? 'text-amber-300' : 'text-white'
                      }`}
                    >
                      {rec.value.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-medium text-slate-400 mt-0.5">
                      {rec.unitTh}
                    </div>
                  </div>
                </div>

                {/* Record Holder Row */}
                <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400">เจ้าของสถิติปัจจุบัน</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {holderCountry && (
                        <span className="text-[10px] font-bold font-mono-num text-slate-400">
                          {holderCountry.code}
                        </span>
                      )}
                      <span
                        className={`font-bold truncate ${
                          rec.holderIsUser ? 'text-amber-300' : 'text-slate-100'
                        }`}
                      >
                        {rec.holderName}
                      </span>
                      {rec.holderIsUser && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-200">
                          <Award className="w-3 h-3" />
                          คุณ
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-slate-400">บันทึกไว้เมื่อ</div>
                    <div className="text-[11px] font-semibold text-slate-300 mt-0.5">
                      {rec.recordedSeasonLabel}
                    </div>
                  </div>
                </div>

                {rec.holderIsUser && rec.previousHolderName && rec.previousValue !== undefined && (
                  <div className="mt-2 text-[11px] text-emerald-300/90">
                    ทำลายสถิติเดิมของ {rec.previousHolderName} ({rec.previousValue.toLocaleString()}{' '}
                    {rec.unitTh})
                  </div>
                )}

                {/* Player Chase Progress */}
                <div className="mt-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
                    <span className="text-slate-400">{chase.caption}</span>
                    <span className="font-mono-num tabular-nums font-semibold text-slate-200">
                      {rec.holderIsUser ? (
                        <span className="text-amber-300">
                          เจ้าของสถิติ ({chase.current.toLocaleString()} {rec.unitTh})
                        </span>
                      ) : (
                        <>
                          {chase.current.toLocaleString()} / {rec.value.toLocaleString()} ·{' '}
                          <span className="text-sky-300">ขาดอีก {remaining}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        rec.holderIsUser
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                          : 'bg-gradient-to-r from-sky-500 to-cyan-300'
                      }`}
                      style={{ width: `${Math.max(chase.current > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Former Clubs Legacy Strip */}
        {formerClubs.length > 0 && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 mb-2.5">
              <History className="w-3.5 h-3.5 text-slate-400" />
              <span>สถานะและสถิติกับอดีตต้นสังกัดที่เคยค้าแข้ง</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {formerClubs.map(({ club: oldClub, evalStatus, stats }) => (
                <div
                  key={oldClub.id}
                  className="rounded-lg bg-[#111a2c] border border-white/8 px-3 py-2.5 flex items-center gap-2.5"
                >
                  <ClubBadge club={oldClub} size={28} showCode={false} />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">{oldClub.name}</div>
                    <div className="text-[11px] text-amber-300/90 font-semibold truncate">
                      {evalStatus.titleTh}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono-num tabular-nums">
                      {stats.apps} นัด · {stats.goals} ประตู · สถิติ {evalStatus.recordsHeldCount}/4
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

interface NewClubRecordBannerProps {
  alerts: ClubRecordBreakEvent[];
  onDismiss: () => void;
}

export const NewClubRecordBanner: React.FC<NewClubRecordBannerProps> = ({
  alerts,
  onDismiss,
}) => {
  if (!alerts || alerts.length === 0) return null;
  const primaryClub = getClubById(alerts[0].clubId);

  return (
    <div
      className="fixed inset-x-0 top-4 z-[90] flex justify-center px-4 pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto w-full max-w-2xl rounded-2xl bg-[#0b1322]/95 backdrop-blur-md border border-amber-400/60 shadow-[0_20px_50px_rgba(245,158,11,0.28)] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <ClubBadge club={primaryClub} size={46} showCode />
              <span className="absolute -bottom-1 -right-1 inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-400 text-slate-950 shadow">
                <Trophy className="w-3 h-3" />
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black tracking-wide text-amber-300 uppercase flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>ทำลายสถิติสโมสร! (NEW CLUB RECORD)</span>
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                จารึกประวัติศาสตร์บทใหม่ให้ <strong className="text-white">{primaryClub.name}</strong>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="ปิดประกาศทำลายสถิติสโมสร"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3.5 space-y-2">
          {alerts.map((al) => (
            <div
              key={al.id}
              className="rounded-xl bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-slate-900/90 border border-amber-400/30 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-white">{al.titleTh}</div>
                <div className="text-xs text-slate-300 mt-0.5">
                  เจ้าของสถิติใหม่:{' '}
                  <strong className="text-amber-300">{al.holderName}</strong>{' '}
                  <span className="text-slate-500">
                    (แซงหน้า {al.previousHolderName} · {al.previousValue.toLocaleString()}{' '}
                    {al.unitTh})
                  </span>
                </div>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <span className="text-xl font-black font-mono-num tabular-nums text-amber-300">
                  {al.newValue.toLocaleString()}
                </span>{' '}
                <span className="text-xs font-semibold text-amber-200/80">{al.unitTh}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3.5 flex justify-end">
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm transition-colors cursor-pointer"
          >
            ยอดเยี่ยม! รับทราบสถิติใหม่
          </button>
        </div>
      </div>
    </div>
  );
};
