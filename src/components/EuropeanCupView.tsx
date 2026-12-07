import React, { useMemo, useState } from 'react';
import { Award, CalendarClock, Play, Shield, Sparkles, Star, Trophy } from 'lucide-react';
import { getClubById, getLeagueById, resolveClubId } from '../data/worldData';
import {
  CareerSave,
  EuropeanCompetitionId,
  EuropeanKnockoutMatch,
  EuropeanTournamentState,
} from '../types/game';
import {
  createEuropeanSeasonState,
  sortEuropeanGroupRows,
  tournamentContainsClub,
} from '../utils/engine';
import { ClubBadge } from './ClubBadge';
import { EuropeanNightBanner } from './SceneArtBanners';

interface EuropeanCupViewProps {
  save: CareerSave;
  onPlayEuropeanMatch?: () => void;
}

export const EuropeanCupView: React.FC<EuropeanCupViewProps> = ({
  save,
  onPlayEuropeanMatch,
}) => {
  const playerClubId = resolveClubId(save.contract.clubId);
  const euroState = useMemo(
    () =>
      save.europeanCompetitions ??
      createEuropeanSeasonState(save.season, save.standingsByLeague, save.totalWeeksInSeason || 34),
    [save.europeanCompetitions, save.season, save.standingsByLeague, save.totalWeeksInSeason]
  );

  const playerInChampions = tournamentContainsClub(euroState.championsCup, playerClubId);
  const playerInEuropa = tournamentContainsClub(euroState.europaCup, playerClubId);

  const [selectedCup, setSelectedCup] = useState<EuropeanCompetitionId>(
    save.pendingEuropeanMatch?.competitionId ??
      (playerInEuropa && !playerInChampions ? 'europa_cup' : 'champions_cup')
  );
  const [viewMode, setViewMode] = useState<'groups' | 'knockout'>('groups');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('ALL');

  const activeTournament: EuropeanTournamentState =
    selectedCup === 'champions_cup' ? euroState.championsCup : euroState.europaCup;
  const isChamp = selectedCup === 'champions_cup';

  const playerGroupName = useMemo(() => {
    const grp = activeTournament.groups.find((g) =>
      g.rows.some((r) => resolveClubId(r.clubId) === playerClubId)
    );
    return grp?.name ?? null;
  }, [activeTournament.groups, playerClubId]);

  const displayedGroups = useMemo(() => {
    if (selectedGroupFilter === 'ALL') return activeTournament.groups;
    return activeTournament.groups.filter((g) => g.name === selectedGroupFilter);
  }, [activeTournament.groups, selectedGroupFilter]);

  const playerInThisCup = isChamp ? playerInChampions : playerInEuropa;

  const playerEliminationOrStatus = useMemo(() => {
    if (!playerInThisCup) return null;
    const roundsDone = activeTournament.completedRounds;
    if (roundsDone < 6) {
      return `รอบแบ่งกลุ่ม (${roundsDone}/6 นัด)`;
    }
    if (roundsDone >= 10) {
      if (
        activeTournament.championClubId &&
        resolveClubId(activeTournament.championClubId) === playerClubId
      ) {
        return 'ครองแชมป์ยุโรปสมบูรณ์!';
      }
      if (
        activeTournament.runnerUpClubId &&
        resolveClubId(activeTournament.runnerUpClubId) === playerClubId
      ) {
        return 'รองแชมป์ (จบรอบชิงชนะเลิศ)';
      }
    }

    // Check if player failed to qualify from Group Stage
    const playerGrp = activeTournament.groups.find((g) =>
      g.rows.some((r) => resolveClubId(r.clubId) === playerClubId)
    );
    if (playerGrp) {
      const sorted = sortEuropeanGroupRows(playerGrp.rows);
      const grpPos = sorted.findIndex((r) => resolveClubId(r.clubId) === playerClubId);
      if (grpPos >= 2) {
        return `ตกรอบแบ่งกลุ่ม (อันดับ ${grpPos + 1} ${playerGrp.name})`;
      }
    }

    const findMatch = (list: EuropeanKnockoutMatch[]) =>
      list.find(
        (m) =>
          resolveClubId(m.homeClubId) === playerClubId ||
          resolveClubId(m.awayClubId) === playerClubId
      );

    const r16m = findMatch(activeTournament.knockout.r16);
    if (r16m?.played && r16m.winnerClubId && resolveClubId(r16m.winnerClubId) !== playerClubId) {
      return 'ตกรอบ 16 ทีมสุดท้าย (R16)';
    }
    const qfm = findMatch(activeTournament.knockout.qf);
    if (qfm?.played && qfm.winnerClubId && resolveClubId(qfm.winnerClubId) !== playerClubId) {
      return 'ตกรอบ 8 ทีมสุดท้าย (QF)';
    }
    const sfm = findMatch(activeTournament.knockout.sf);
    if (sfm?.played && sfm.winnerClubId && resolveClubId(sfm.winnerClubId) !== playerClubId) {
      return 'ตกรอบรองชนะเลิศ (SF)';
    }
    const fm = activeTournament.knockout.final;
    if (
      fm?.played &&
      (resolveClubId(fm.homeClubId) === playerClubId || resolveClubId(fm.awayClubId) === playerClubId)
    ) {
      return fm.winnerClubId && resolveClubId(fm.winnerClubId) === playerClubId
        ? 'ครองแชมป์ยุโรปสมบูรณ์!'
        : 'รองแชมป์ (จบรอบชิงชนะเลิศ)';
    }

    return roundsDone === 6
      ? 'เข้ารอบ 16 ทีมสุดท้าย (รอแข่งขัน)'
      : roundsDone === 7
      ? 'เข้ารอบ 8 ทีมสุดท้าย (รอแข่งขัน)'
      : roundsDone === 8
      ? 'เข้ารอบรองชนะเลิศ (รอแข่งขัน)'
      : roundsDone === 9
      ? 'เข้าสู่รอบชิงชนะเลิศ (รอแข่งขัน)'
      : 'จบทัวร์นาเมนต์แล้ว';
  }, [activeTournament, playerClubId, playerInThisCup]);

  const roundProgressLabel =
    activeTournament.completedRounds >= 10
      ? 'จบทัวร์นาเมนต์แล้ว (ตัดสินแชมป์เรียบร้อย)'
      : activeTournament.completedRounds < 6
      ? `รอบแบ่งกลุ่ม (${activeTournament.completedRounds}/6 นัด)`
      : activeTournament.completedRounds === 6
      ? 'กำลังเข้าสู่รอบ 16 ทีมสุดท้าย'
      : activeTournament.completedRounds === 7
      ? 'กำลังเข้าสู่รอบ 8 ทีมสุดท้าย'
      : activeTournament.completedRounds === 8
      ? 'กำลังเข้าสู่รอบรองชนะเลิศ'
      : 'กำลังเข้าสู่รอบชิงชนะเลิศ';

  const euroCareer = save.player.europeanCareer;
  const totalEuroApps =
    (euroCareer?.championsCupApps ?? 0) + (euroCareer?.europaCupApps ?? 0);
  const totalEuroGoals =
    (euroCareer?.championsCupGoals ?? 0) + (euroCareer?.europaCupGoals ?? 0);
  const totalEuroAssists =
    (euroCareer?.championsCupAssists ?? 0) + (euroCareer?.europaCupAssists ?? 0);
  const totalEuroTitles =
    (euroCareer?.championsCupTitles ?? 0) + (euroCareer?.europaCupTitles ?? 0);

  const renderKnockoutMatchCard = (m: EuropeanKnockoutMatch) => {
    const home = getClubById(m.homeClubId);
    const away = getClubById(m.awayClubId);
    const homeIsPlayer = resolveClubId(home.id) === playerClubId;
    const awayIsPlayer = resolveClubId(away.id) === playerClubId;
    const homeWon = m.played && m.winnerClubId === m.homeClubId;
    const awayWon = m.played && m.winnerClubId === m.awayClubId;

    return (
      <div
        key={m.id}
        className={`rounded-xl border p-3 space-y-2 text-xs ${
          homeIsPlayer || awayIsPlayer
            ? 'bg-[#0B1C42]/70 border-amber-400/70'
            : 'bg-[#0D1524] border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>{m.label}</span>
          {m.played ? (
            <span className="font-mono-num text-emerald-300 font-semibold">
              {m.decidedByPenalties ? 'จบเกม (จุดโทษ)' : 'FT'}
            </span>
          ) : (
            <span className="text-sky-300 font-medium">รอแข่งขัน</span>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ClubBadge club={home} size={22} showCode={false} />
              <span
                className={`truncate ${
                  homeIsPlayer
                    ? 'text-amber-300 font-extrabold'
                    : homeWon
                    ? 'text-white font-bold'
                    : 'text-slate-300'
                }`}
              >
                {home.name}
                {homeIsPlayer ? ' (คุณ)' : ''}
              </span>
            </div>
            <span
              className={`font-mono-num font-bold text-sm shrink-0 ${
                homeWon ? 'text-amber-300' : 'text-slate-300'
              }`}
            >
              {m.played ? m.homeScore : '-'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ClubBadge club={away} size={22} showCode={false} />
              <span
                className={`truncate ${
                  awayIsPlayer
                    ? 'text-amber-300 font-extrabold'
                    : awayWon
                    ? 'text-white font-bold'
                    : 'text-slate-300'
                }`}
              >
                {away.name}
                {awayIsPlayer ? ' (คุณ)' : ''}
              </span>
            </div>
            <span
              className={`font-mono-num font-bold text-sm shrink-0 ${
                awayWon ? 'text-amber-300' : 'text-slate-300'
              }`}
            >
              {m.played ? m.awayScore : '-'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* European Night Prestige Header Card */}
      <section
        className={`relative overflow-hidden rounded-2xl border ${
          isChamp ? 'border-blue-500/45 bg-[#07112B]' : 'border-amber-500/40 bg-[#0D1526]'
        }`}
      >
        <EuropeanNightBanner variant={selectedCup} className="h-36 sm:h-40 opacity-95" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07112B] via-[#07112B]/45 to-transparent pointer-events-none" />

        <div className="relative z-10 -mt-20 sm:-mt-24 px-4 sm:px-6 pb-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-amber-300">
                <Star className="w-3.5 h-3.5 fill-amber-300 shrink-0" />
                <span>UEFA-Style European Club Competitions · ฤดูกาลที่ {euroState.season}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {activeTournament.nameTh}
              </h2>
              <p className="text-xs text-slate-300">
                {isChamp
                  ? '32 สโมสรชั้นนำจากลีกใหญ่ยุโรป (Top 1-4 พรีเมียร์ลีก ลาลีกา เซเรียอา บุนเดสลีกา และท็อปยุโรป) · 8 กลุ่มสู่รอบน็อกเอาต์'
                  : '32 สโมสรอันดับรองท็อปจากลีกยุโรป (อันดับ 5-10 ลีกชั้นนำ) ชิงความเป็นหนึ่งถ้วยยุโรป'}
              </p>
            </div>

            {/* Competition Switcher */}
            <div className="inline-flex items-center gap-1.5 p-1 bg-[#060D21]/90 border border-blue-800/60 rounded-xl self-start lg:self-auto">
              <button
                type="button"
                onClick={() => {
                  setSelectedCup('champions_cup');
                  setSelectedGroupFilter('ALL');
                }}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCup === 'champions_cup'
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-[0_6px_18px_rgba(59,130,246,0.35)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Star className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Champions Cup (32)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCup('europa_cup');
                  setSelectedGroupFilter('ALL');
                }}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCup === 'europa_cup'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-[0_6px_18px_rgba(245,158,11,0.35)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>Europa Cup (32)</span>
              </button>
            </div>
          </div>

          {/* Player Status + Next Mid-Week Action Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-7 rounded-xl bg-[#060D22]/85 border border-blue-900/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ClubBadge club={getClubById(playerClubId)} size={30} showCode={false} />
                <div className="min-w-0 text-xs">
                  <div className="font-bold text-white truncate">
                    {playerInChampions
                      ? `${getClubById(playerClubId).name} ลงแข่ง European Champions Cup`
                      : playerInEuropa
                      ? `${getClubById(playerClubId).name} ลงแข่ง European Europa Cup`
                      : `${getClubById(playerClubId).name} ยังไม่ได้โควตาถ้วยยุโรปฤดูกาลนี้`}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {playerInChampions || playerInEuropa
                      ? playerInThisCup && playerEliminationOrStatus
                        ? playerGroupName
                          ? `อยู่ใน ${playerGroupName} · สถานะทีม: ${playerEliminationOrStatus}`
                          : `สถานะทีม: ${playerEliminationOrStatus}`
                        : `สถานะทัวร์นาเมนต์: ${roundProgressLabel}`
                      : 'ทำอันดับ Top 1-6 ในลีกใหญ่ยุโรปเพื่อคว้าตั๋วเข้าร่วมฤดูกาลหน้า'}
                  </div>
                </div>
              </div>

              {save.pendingEuropeanMatch && onPlayEuropeanMatch && (
                <button
                  type="button"
                  onClick={onPlayEuropeanMatch}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>ลงแข่งเกมยุโรปกลางสัปดาห์</span>
                </button>
              )}
            </div>

            <div className="lg:col-span-5 rounded-xl bg-[#060D22]/85 border border-blue-900/50 px-4 py-3 grid grid-cols-4 gap-2 text-center">
              <div>
                <div className="text-[10px] text-slate-400">นัดยุโรป</div>
                <div className="font-mono-num text-sm font-extrabold text-white">{totalEuroApps}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">ประตู</div>
                <div className="font-mono-num text-sm font-extrabold text-emerald-400">{totalEuroGoals}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">แอสซิสต์</div>
                <div className="font-mono-num text-sm font-extrabold text-sky-400">{totalEuroAssists}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">แชมป์ยุโรป</div>
                <div className="font-mono-num text-sm font-extrabold text-amber-300">{totalEuroTitles}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Champion Banner if Decided */}
      {activeTournament.championClubId && (
        <section className="rounded-xl border border-amber-400/70 bg-gradient-to-r from-[#1A1608] via-[#131C2E] to-[#0B1226] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Trophy className="w-7 h-7 text-amber-300 shrink-0" />
            <ClubBadge club={getClubById(activeTournament.championClubId)} size={38} showCode={false} />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                แชมป์ {activeTournament.nameTh} ฤดูกาลที่ {activeTournament.season}
              </div>
              <div className="text-base font-black text-white">
                {getClubById(activeTournament.championClubId).name}
              </div>
            </div>
          </div>
          {activeTournament.runnerUpClubId && (
            <div className="text-xs text-slate-300 flex items-center gap-2">
              <span>รองแชมป์:</span>
              <ClubBadge club={getClubById(activeTournament.runnerUpClubId)} size={20} showCode={false} />
              <span className="font-semibold text-white">
                {getClubById(activeTournament.runnerUpClubId).name}
              </span>
            </div>
          )}
        </section>
      )}

      {/* Stage View Toggle + Schedule Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#0C1426] border border-blue-900/50 rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('groups')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              viewMode === 'groups'
                ? 'bg-blue-500 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            ตารางคะแนนรอบแบ่งกลุ่ม (8 กลุ่ม)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('knockout')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              viewMode === 'knockout'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            สายการแข่งขันรอบน็อกเอาต์ (R16 → Final)
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300 font-mono-num">
          <CalendarClock className="w-4 h-4 text-sky-400 shrink-0" />
          <span>{roundProgressLabel}</span>
        </div>
      </div>

      {/* Group Stage Tables */}
      {viewMode === 'groups' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedGroupFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                selectedGroupFilter === 'ALL'
                  ? 'bg-blue-500 border-blue-400 text-white'
                  : 'bg-[#0C1426] border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              ทุกกลุ่ม (A–H)
            </button>
            {activeTournament.groups.map((grp) => {
              const hasMine = grp.rows.some((r) => resolveClubId(r.clubId) === playerClubId);
              return (
                <button
                  key={grp.name}
                  type="button"
                  onClick={() => setSelectedGroupFilter(grp.name)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    selectedGroupFilter === grp.name
                      ? 'bg-amber-400 border-amber-300 text-slate-950 font-bold'
                      : hasMine
                      ? 'bg-blue-950/60 border-amber-400/55 text-amber-200'
                      : 'bg-[#0C1426] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {grp.name}
                  {hasMine ? ' ★' : ''}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {displayedGroups.map((grp) => {
              const sortedRows = sortEuropeanGroupRows(grp.rows);
              return (
                <section
                  key={grp.name}
                  className="bg-[#0B1324] border border-blue-900/45 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <Shield className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>{grp.name}</span>
                    </h3>
                    <span className="text-[11px] text-emerald-300 font-medium">
                      อันดับ 1–2 เข้ารอบ 16 ทีม
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-800">
                          <th className="py-1.5 pr-2 w-6 font-mono-num">#</th>
                          <th className="py-1.5 pr-2">สโมสร</th>
                          <th className="py-1.5 px-1.5 text-right font-mono-num">แข่ง</th>
                          <th className="py-1.5 px-1.5 text-right font-mono-num">ช</th>
                          <th className="py-1.5 px-1.5 text-right font-mono-num">ส</th>
                          <th className="py-1.5 px-1.5 text-right font-mono-num">พ</th>
                          <th className="py-1.5 px-1.5 text-right font-mono-num">ต่าง</th>
                          <th className="py-1.5 pl-1.5 text-right font-mono-num">แต้ม</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedRows.map((row, idx) => {
                          const club = getClubById(row.clubId);
                          const league = getLeagueById(club.leagueId);
                          const isMine = resolveClubId(club.id) === playerClubId;
                          const isQual = idx < 2;
                          const gd = row.gf - row.ga;

                          return (
                            <tr
                              key={row.clubId}
                              className={`border-b border-slate-800/50 last:border-0 ${
                                isMine
                                  ? 'bg-amber-400/15 text-amber-200 font-bold'
                                  : isQual
                                  ? 'bg-blue-500/[0.06] text-slate-100'
                                  : 'text-slate-300'
                              }`}
                            >
                              <td
                                className={`py-2 pr-2 font-mono-num font-bold ${
                                  isQual ? 'text-emerald-300' : 'text-slate-500'
                                }`}
                              >
                                {idx + 1}
                              </td>
                              <td className="py-2 pr-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <ClubBadge club={club} size={20} showCode={false} />
                                  <div className="min-w-0">
                                    <div className="truncate leading-tight">
                                      {club.name}
                                      {isMine ? ' (คุณ)' : ''}
                                    </div>
                                    <div className="text-[10px] text-slate-400 truncate">
                                      {league.name}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2 px-1.5 text-right font-mono-num">{row.played}</td>
                              <td className="py-2 px-1.5 text-right font-mono-num">{row.won}</td>
                              <td className="py-2 px-1.5 text-right font-mono-num">{row.drawn}</td>
                              <td className="py-2 px-1.5 text-right font-mono-num">{row.lost}</td>
                              <td className="py-2 px-1.5 text-right font-mono-num">
                                {gd > 0 ? `+${gd}` : gd}
                              </td>
                              <td className="py-2 pl-1.5 text-right font-mono-num font-extrabold text-white">
                                {row.points}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        /* Knockout Bracket */
        <section className="bg-[#0B1324] border border-blue-900/45 rounded-xl p-4 sm:p-5 space-y-5">
          {activeTournament.knockout.r16.length === 0 ? (
            <div className="rounded-xl bg-[#070E1E] border border-slate-800 p-6 text-center space-y-2">
              <Sparkles className="w-6 h-6 text-amber-300 mx-auto" />
              <div className="text-sm font-bold text-white">
                สายการแข่งขันรอบน็อกเอาต์จะปลดล็อกหลังจบรอบแบ่งกลุ่ม (นัดที่ 6)
              </div>
              <div className="text-xs text-slate-400 font-mono-num">
                ความคืบหน้าปัจจุบัน: แข่งขันแล้ว {activeTournament.completedRounds}/6 นัดในรอบแบ่งกลุ่ม
                (กำหนดรอบ 16 ทีมในสัปดาห์ที่ {activeTournament.scheduleWeeks[6] ?? '-'})
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-300 border-b border-slate-800 pb-2">
                  รอบ 16 ทีมสุดท้าย (R16)
                </h4>
                <div className="space-y-2.5">
                  {activeTournament.knockout.r16.map(renderKnockoutMatchCard)}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 border-b border-slate-800 pb-2">
                  รอบ 8 ทีมสุดท้าย (QF)
                </h4>
                {activeTournament.knockout.qf.length > 0 ? (
                  <div className="space-y-2.5">
                    {activeTournament.knockout.qf.map(renderKnockoutMatchCard)}
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-800 bg-[#070E1E] p-4 text-xs text-slate-400">
                    รอผู้ชนะจากรอบ 16 ทีมสุดท้าย
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 border-b border-slate-800 pb-2">
                  รอบรองชนะเลิศ (SF)
                </h4>
                {activeTournament.knockout.sf.length > 0 ? (
                  <div className="space-y-2.5">
                    {activeTournament.knockout.sf.map(renderKnockoutMatchCard)}
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-800 bg-[#070E1E] p-4 text-xs text-slate-400">
                    รอผู้ชนะจากรอบ 8 ทีมสุดท้าย
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-200 border-b border-amber-500/40 pb-2">
                  รอบชิงชนะเลิศ (Final)
                </h4>
                {activeTournament.knockout.final ? (
                  renderKnockoutMatchCard(activeTournament.knockout.final)
                ) : (
                  <div className="rounded-xl border border-slate-800 bg-[#070E1E] p-4 text-xs text-slate-400">
                    รอผู้ชนะจากรอบรองชนะเลิศ
                  </div>
                )}

                {/* European Schedule Reference */}
                <div className="rounded-xl border border-blue-900/50 bg-[#070E1E] p-3.5 space-y-1.5 text-[11px]">
                  <div className="font-bold text-slate-200 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>กำหนดการแข่งถ้วยยุโรปซีซันนี้</span>
                  </div>
                  <div className="text-slate-400 font-mono-num">
                    แบ่งกลุ่ม: สัปดาห์ {activeTournament.scheduleWeeks.slice(0, 6).join(', ')}
                  </div>
                  <div className="text-slate-400 font-mono-num">
                    น็อกเอาต์ (R16→Final): สัปดาห์{' '}
                    {activeTournament.scheduleWeeks.slice(6, 10).join(', ')}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
