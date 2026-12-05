import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Flag,
  Globe,
  Star,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { getClubById, getCountryByCode, getLeagueById } from '../data/worldData';
import {
  CareerMilestoneDef,
  CareerSave,
  IndividualAwardId,
  MilestoneCategory,
  SeasonAwardsCeremony,
} from '../types/game';
import {
  CAREER_MILESTONES,
  calculatePlayerMarketValue,
  formatMarketValueEur,
  getMilestoneProgress,
} from '../utils/engine';
import { ClubBadge } from './ClubBadge';
import { CareerHonorsHeaderArt, MilestoneEmblem } from './SceneArtBanners';

interface CareerMilestonesBookProps {
  save: CareerSave;
  onInspectSeasonAwards?: (ceremony: SeasonAwardsCeremony) => void;
}

type MilestoneFilter = 'all' | 'unlocked' | 'locked';

const CATEGORY_LABEL: Record<MilestoneCategory, string> = {
  scoring: 'ทำประตู & แอสซิสต์',
  consistency: 'ฟอร์ม & การลงสนาม',
  development: 'พัฒนาการ',
  honors: 'เกียรติยศ & เส้นทาง',
};

const TONE_BORDER: Record<CareerMilestoneDef['badgeTone'], string> = {
  emerald: 'border-emerald-500/55 bg-gradient-to-br from-emerald-950/35 to-[#0E151D]',
  sky: 'border-sky-500/55 bg-gradient-to-br from-sky-950/35 to-[#0E151D]',
  amber: 'border-amber-500/55 bg-gradient-to-br from-amber-950/35 to-[#0E151D]',
  gold: 'border-amber-400/75 bg-gradient-to-br from-amber-950/45 via-[#1C180B] to-yellow-950/25',
  rose: 'border-rose-500/55 bg-gradient-to-br from-rose-950/35 to-[#0E151D]',
};

const SHORT_AWARD_LABEL: Record<IndividualAwardId, string> = {
  golden_boot: 'Golden Boot',
  playmaker: 'Playmaker',
  league_pots: 'MVP ลีก',
  golden_boy: 'Golden Boy',
  ballon_dor: 'Ballon d’Or',
};

export const CareerMilestonesBook: React.FC<CareerMilestonesBookProps> = ({
  save,
  onInspectSeasonAwards,
}) => {
  const [filter, setFilter] = useState<MilestoneFilter>('all');
  const { player } = save;

  const ratedApps = player.careerRatedApps ?? 0;
  const careerAvgRating =
    ratedApps > 0 ? ((player.careerRatingSum ?? 0) / ratedApps).toFixed(2) : '-';
  const careerBestRating =
    (player.careerBestRating ?? 0) > 0 ? (player.careerBestRating ?? 0).toFixed(1) : '-';
  const clubsCount = (player.careerClubsPlayed ?? [save.contract.clubId]).length;

  const milestoneRows = useMemo(
    () =>
      CAREER_MILESTONES.map((def) => ({
        def,
        ...getMilestoneProgress(save, def),
      })),
    [save]
  );

  const unlockedCount = milestoneRows.filter((m) => m.unlocked).length;

  const filteredMilestones = useMemo(() => {
    if (filter === 'unlocked') return milestoneRows.filter((m) => m.unlocked);
    if (filter === 'locked') return milestoneRows.filter((m) => !m.unlocked);
    return milestoneRows;
  }, [milestoneRows, filter]);

  const seasonHistory = save.seasonHistory ?? [];
  const intlCareer = player.intlCareer;
  const intlHonors = intlCareer?.honorsHistory ?? [];
  const euroCareer = player.europeanCareer;
  const euroHonors = euroCareer?.honorsHistory ?? [];
  const individualAwards = player.individualAwards ?? [];
  const ceremonyHistory = save.awardCeremonyHistory ?? [];
  const bestBallonDorRank = useMemo(() => {
    const ranks = ceremonyHistory.map((c) => c.userBallonDorRank).filter((r) => r > 0);
    return ranks.length > 0 ? Math.min(...ranks) : null;
  }, [ceremonyHistory]);
  const currentMarketValue = useMemo(() => calculatePlayerMarketValue(save), [save]);
  const playerCountry = getCountryByCode(player.nationalityCode);

  return (
    <div className="space-y-6">
      {/* Long-Term Career Statistics */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl overflow-hidden">
        <div className="relative">
          <CareerHonorsHeaderArt
            unlockedCount={unlockedCount}
            totalCount={CAREER_MILESTONES.length}
            trophies={player.careerTrophies}
            className="h-24"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#131C24] via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-2.5 inset-x-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <h3 className="text-base font-bold text-white drop-shadow">
                สมุดเกียรติประวัติและสถิติตลอดอาชีพ
              </h3>
            </div>
            <span className="font-mono-num text-xs text-emerald-300 font-bold drop-shadow">
              ปลดล็อกป้ายรางวัล {unlockedCount}/{CAREER_MILESTONES.length}
            </span>
          </div>
        </div>

        <div className="p-5 pt-3 space-y-4">

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">ลงสนามรวม</div>
            <div className="font-mono-num text-xl font-bold text-white mt-0.5">{player.careerApps}</div>
            <div className="text-[10px] text-slate-500 font-mono-num">ชนะ {player.careerWins ?? 0} นัด</div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">ประตูรวม</div>
            <div className="font-mono-num text-xl font-bold text-emerald-400 mt-0.5">{player.careerGoals}</div>
            <div className="text-[10px] text-slate-500 font-mono-num">แฮตทริก {player.careerHatTricks ?? 0}</div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">แอสซิสต์รวม</div>
            <div className="font-mono-num text-xl font-bold text-sky-400 mt-0.5">{player.careerAssists}</div>
            <div className="text-[10px] text-slate-500 font-mono-num">
              มีส่วนร่วม {player.careerGoals + player.careerAssists} ลูก
            </div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">Man of the Match</div>
            <div className="font-mono-num text-xl font-bold text-amber-400 mt-0.5">
              {player.careerMotm ?? 0}
            </div>
            <div className="text-[10px] text-slate-500 font-mono-num">
              เกมใหญ่สำเร็จ {player.careerBigMatchWins ?? 0}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">เรตติ้งเฉลี่ยอาชีพ</div>
            <div className="font-mono-num text-xl font-bold text-amber-300 mt-0.5">{careerAvgRating}</div>
            <div className="text-[10px] text-slate-500 font-mono-num">
              สูงสุด {careerBestRating} · {clubsCount} สโมสร
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* Milestones & Achievements Grid */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h3 className="text-base font-bold text-white">ป้ายรางวัลและไมล์สโตน (Milestones)</h3>
              <p className="text-xs text-slate-400">
                ปลดล็อกตามผลงานจริงในสนาม พัฒนาการ และการคว้าความสำเร็จ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-[#0E151D] border border-slate-800 rounded-lg p-1 self-start sm:self-auto">
            {(
              [
                ['all', `ทั้งหมด (${CAREER_MILESTONES.length})`],
                ['unlocked', `ปลดล็อก (${unlockedCount})`],
                ['locked', `กำลังไล่ล่า (${CAREER_MILESTONES.length - unlockedCount})`],
              ] as [MilestoneFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  filter === key
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredMilestones.map(({ def, current, target, unlocked, unlockedMeta }) => {
            const pct = Math.min(100, Math.round((current / Math.max(0.01, target)) * 100));
            const unlockedClub = unlockedMeta ? getClubById(unlockedMeta.clubId) : null;
            const currentLabel =
              def.id === 'avg_rating_75' || def.id === 'perfect_nine'
                ? current > 0
                  ? current.toFixed(1)
                  : '0.0'
                : current;
            const targetLabel =
              def.id === 'avg_rating_75' || def.id === 'perfect_nine'
                ? target.toFixed(1)
                : target;

            return (
              <div
                key={def.id}
                className={`relative overflow-hidden rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                  unlocked
                    ? TONE_BORDER[def.badgeTone]
                    : 'bg-[#0E151D] border-slate-800/90 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <MilestoneEmblem def={def} unlocked={unlocked} size={44} />
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-400 font-medium">
                        {CATEGORY_LABEL[def.category]}
                      </div>
                      <h4 className="text-sm font-bold text-white truncate">{def.title}</h4>
                    </div>
                  </div>

                  {unlocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      ปลดล็อก
                    </span>
                  ) : (
                    <span className="font-mono-num text-[11px] font-semibold text-slate-400 shrink-0">
                      {currentLabel}/{targetLabel}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{def.description}</p>

                {unlocked && unlockedMeta ? (
                  <div className="flex items-center justify-between text-[11px] text-slate-300 pt-1 border-t border-white/10">
                    <span className="font-mono-num text-amber-300 font-semibold">
                      S{unlockedMeta.unlockedSeason} · W{unlockedMeta.unlockedWeek}
                    </span>
                    {unlockedClub && (
                      <span className="inline-flex items-center gap-1.5 text-slate-200 truncate">
                        <ClubBadge club={unlockedClub} size={16} showCode={false} />
                        {unlockedClub.name}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
                      <span>ความคืบหน้า ({def.unitLabel})</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-[#070C12] border border-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
                        style={{ width: `${Math.max(3, pct)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Individual Awards & Ballon d'Or Showcase */}
      <section className="bg-gradient-to-br from-[#191408] via-[#131C24] to-[#0E151D] border border-amber-400/45 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Crown className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white">
                เกียรติประวัติรางวัลส่วนบุคคล &amp; Ballon d’Or
              </h3>
              <p className="text-[11px] text-slate-400">
                รางวัลดาวซัลโว จอมแอสซิสต์ MVP ลีก ดาวรุ่ง Golden Boy และอันดับโลก Ballon d’Or
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xs font-bold text-amber-300">
            รางวัลส่วนบุคคล: {individualAwards.length} รายการ
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-[#0B1118] border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>มูลค่าตลาดปัจจุบัน</span>
            </div>
            <div className="font-mono-num text-lg font-extrabold text-emerald-400 mt-0.5">
              {formatMarketValueEur(currentMarketValue)}
            </div>
            <div className="text-[10px] text-slate-400 font-mono-num">
              โบนัสรางวัล +{player.marketValueBoostPct ?? 0}%
            </div>
          </div>
          <div className="bg-[#0B1118] border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400 flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-amber-300" />
              <span>Ballon d’Or ดีที่สุด</span>
            </div>
            <div className="font-mono-num text-lg font-extrabold text-amber-300 mt-0.5">
              {bestBallonDorRank ? `อันดับ #${bestBallonDorRank}` : 'รอชิงรางวัล'}
            </div>
            <div className="text-[10px] text-slate-400 font-mono-num">
              คว้าแชมป์โลก {individualAwards.filter((a) => a.awardId === 'ballon_dor').length} สมัย
            </div>
          </div>
          <div className="bg-[#0B1118] border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400">Golden Boot / Playmaker</div>
            <div className="font-mono-num text-lg font-extrabold text-white mt-0.5">
              {individualAwards.filter((a) => a.awardId === 'golden_boot').length}G ·{' '}
              {individualAwards.filter((a) => a.awardId === 'playmaker').length}A
            </div>
            <div className="text-[10px] text-slate-400">ดาวซัลโว / จอมจ่าย</div>
          </div>
          <div className="bg-[#0B1118] border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400">MVP ลีก / Golden Boy</div>
            <div className="font-mono-num text-lg font-extrabold text-sky-300 mt-0.5">
              {individualAwards.filter((a) => a.awardId === 'league_pots').length} MVP ·{' '}
              {individualAwards.filter((a) => a.awardId === 'golden_boy').length} U21
            </div>
            <div className="text-[10px] text-slate-400">ยอดเยี่ยมประจำปี</div>
          </div>
        </div>

        {individualAwards.length === 0 ? (
          <div className="bg-[#0B1118] border border-slate-800 rounded-lg p-5 text-center text-xs text-slate-400">
            ยังไม่มีรางวัลส่วนบุคคลในสมุดเกียรติประวัติ (จบฤดูกาลเพื่อเข้าชิง Golden Boot, Playmaker, MVP ลีก, Golden Boy และ Ballon d’Or)
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {individualAwards.map((awd) => {
              const club = getClubById(awd.clubId);
              const isBallonDor = awd.awardId === 'ballon_dor';
              return (
                <div
                  key={awd.id}
                  className={`rounded-xl border p-3.5 space-y-2 ${
                    isBallonDor
                      ? 'bg-gradient-to-br from-[#2B1D05] via-[#1C1609] to-[#0D131D] border-amber-300 shadow-[0_8px_24px_rgba(251,191,36,0.2)]'
                      : 'bg-gradient-to-br from-amber-950/35 via-[#141B23] to-[#0D131B] border-amber-400/55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-num font-bold text-amber-300">
                      S{awd.season} · {awd.titleEn}
                    </span>
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  </div>
                  <div className="text-sm font-extrabold text-white truncate">{awd.titleTh}</div>
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <ClubBadge club={club} size={18} showCode={false} />
                    <span className="truncate">{club.name}</span>
                  </div>
                  <div className="text-[11px] font-mono-num text-emerald-300 pt-1.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="truncate">{awd.statSummary}</span>
                    <span className="text-amber-200 shrink-0">
                      +{awd.reputationBonus} Rep · +{awd.marketValueBoostPct}% MV
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* National Team Honors & Tournament Achievements */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ClubBadge club={getClubById(`nt_${playerCountry.code}`)} size={28} showCode={false} />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-amber-400 shrink-0" />
                <span>เกียรติประวัติระดับทีมชาติ ({playerCountry.flag} ทีมชาติ{playerCountry.nameTh})</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                บันทึกแชมป์ทัวร์นาเมนต์ระดับนานาชาติ ผลงานซีเกมส์ เอเชียนคัพ และฟุตบอลโลก
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xs font-bold text-amber-300">
            แชมป์ทีมชาติ: {intlCareer?.intlTrophies ?? 0} รายการ
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400">ติดทีมชาติรวม</div>
            <div className="font-mono-num text-lg font-extrabold text-white mt-0.5">
              {intlCareer?.totalCaps ?? 0} นัด
            </div>
            <div className="text-[10px] text-slate-500 font-mono-num">
              ชุดใหญ่ {intlCareer?.seniorCaps ?? 0} · U23 {intlCareer?.u23Caps ?? 0}
            </div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400">ประตู / แอสซิสต์</div>
            <div className="font-mono-num text-lg font-extrabold text-emerald-400 mt-0.5">
              {intlCareer?.totalGoals ?? 0}G · {intlCareer?.totalAssists ?? 0}A
            </div>
            <div className="text-[10px] text-slate-500">ในนามทีมชาติ</div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400">ความไว้วางใจโค้ช</div>
            <div className="font-mono-num text-lg font-extrabold text-sky-400 mt-0.5">
              {intlCareer?.coachTrust ?? 70}/100
            </div>
            <div className="text-[10px] text-slate-500">ความเชื่อมั่นทีมชาติ</div>
          </div>
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400">ผลงานดีที่สุด</div>
            <div className="text-xs font-bold text-amber-300 mt-1 truncate">
              {intlCareer?.bestTournamentResult ?? 'ยังไม่มีรายการ'}
            </div>
            <div className="text-[10px] text-slate-500">
              {intlCareer?.worldCupQualified ? 'คว้าตั๋ว World Cup แล้ว' : 'รอสร้างประวัติศาสตร์'}
            </div>
          </div>
        </div>

        {intlHonors.length === 0 ? (
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-5 text-center text-xs text-slate-400">
            ยังไม่มีบันทึกทัวร์นาเมนต์ทีมชาติ (ลงแข่งช่วงเบรกทีมชาติหรือทัวร์นาเมนต์จบฤดูกาลเพื่อบันทึกเกียรติประวัติที่นี่)
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {intlHonors.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  item.wonTitle
                    ? 'bg-gradient-to-br from-amber-950/45 via-[#1C180B] to-[#0E151D] border-amber-400/70'
                    : 'bg-[#0E151D] border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-num text-slate-400">
                    S{item.season} · {item.tier === 'SENIOR' ? 'ชุดใหญ่' : 'U23'}
                  </span>
                  {item.wonTitle ? (
                    <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                      <Trophy className="w-3.5 h-3.5" />
                      CHAMPION
                    </span>
                  ) : (
                    <span className="text-slate-300 font-semibold">เข้าร่วม</span>
                  )}
                </div>
                <div className="text-sm font-bold text-white truncate">{item.tournamentNameTh}</div>
                <div className="text-xs font-semibold text-amber-200">{item.finishLabel}</div>
                <div className="text-[11px] font-mono-num text-slate-400 pt-1 border-t border-slate-800/80">
                  {item.capsInTournament} นัด · {item.goalsInTournament}G {item.assistsInTournament}A
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* European Club Competitions Honors */}
      <section className="bg-[#0B1324] border border-blue-900/50 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-900/45 pb-3">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-300 fill-amber-300 shrink-0" />
              <span>เกียรติประวัติถ้วยสโมสรยุโรป (Champions Cup &amp; Europa Cup)</span>
            </h3>
            <p className="text-[11px] text-slate-400">
              บันทึกสถิติการลงสนาม ประตู แอสซิสต์ และตำแหน่งแชมป์ในฟุตบอลถ้วยยุโรป
            </p>
          </div>
          <span className="font-mono-num text-xs font-bold text-amber-300">
            แชมป์ยุโรป: {(euroCareer?.championsCupTitles ?? 0) + (euroCareer?.europaCupTitles ?? 0)} สมัย
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-[#070D1D] border border-blue-900/40 rounded-lg p-3">
            <div className="text-slate-400">Champions Cup</div>
            <div className="font-mono-num text-base font-extrabold text-white mt-0.5">
              {euroCareer?.championsCupApps ?? 0} นัด · {euroCareer?.championsCupTitles ?? 0} แชมป์
            </div>
            <div className="text-[10px] text-sky-300 font-mono-num">
              {euroCareer?.championsCupGoals ?? 0}G · {euroCareer?.championsCupAssists ?? 0}A
            </div>
          </div>
          <div className="bg-[#070D1D] border border-blue-900/40 rounded-lg p-3">
            <div className="text-slate-400">Europa Cup</div>
            <div className="font-mono-num text-base font-extrabold text-white mt-0.5">
              {euroCareer?.europaCupApps ?? 0} นัด · {euroCareer?.europaCupTitles ?? 0} แชมป์
            </div>
            <div className="text-[10px] text-amber-300 font-mono-num">
              {euroCareer?.europaCupGoals ?? 0}G · {euroCareer?.europaCupAssists ?? 0}A
            </div>
          </div>
          <div className="bg-[#070D1D] border border-blue-900/40 rounded-lg p-3">
            <div className="text-slate-400">ประตูรวมเวทียุโรป</div>
            <div className="font-mono-num text-lg font-extrabold text-emerald-400 mt-0.5">
              {(euroCareer?.championsCupGoals ?? 0) + (euroCareer?.europaCupGoals ?? 0)} ประตู
            </div>
            <div className="text-[10px] text-slate-400 font-mono-num">
              แอสซิสต์ {(euroCareer?.championsCupAssists ?? 0) + (euroCareer?.europaCupAssists ?? 0)} ครั้ง
            </div>
          </div>
          <div className="bg-[#070D1D] border border-blue-900/40 rounded-lg p-3">
            <div className="text-slate-400">ผลงานดีที่สุด</div>
            <div className="text-xs font-bold text-amber-300 mt-1 truncate">
              {euroCareer?.bestFinish ?? 'รอลงสนามถ้วยยุโรป'}
            </div>
            <div className="text-[10px] text-slate-400">UCL / UEL Heritage</div>
          </div>
        </div>

        {euroHonors.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {euroHonors.map((item) => {
              const club = getClubById(item.clubId);
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 space-y-1.5 ${
                    item.wonTitle
                      ? 'bg-gradient-to-br from-[#1B1709] via-[#111D3B] to-[#081024] border-amber-400/75'
                      : 'bg-[#070D1D] border-blue-900/45'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono-num text-slate-400">S{item.season}</span>
                    {item.wonTitle ? (
                      <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                        <Trophy className="w-3.5 h-3.5" />
                        CHAMPION
                      </span>
                    ) : (
                      <span className="text-sky-300 font-semibold">{item.finishLabel}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <ClubBadge club={club} size={20} showCode={false} />
                    <span className="text-xs font-bold text-white truncate">{club.name}</span>
                  </div>
                  <div className="text-xs font-semibold text-amber-200 truncate">
                    {item.competitionNameTh}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Season-by-Season History */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-sky-400" />
            บันทึกผลงานรายฤดูกาล ({seasonHistory.length} ฤดูกาลที่จบแล้ว)
          </h3>
          <span className="text-xs text-slate-400 font-mono-num">
            แชมป์ลีกสะสม: {player.careerTrophies}
          </span>
        </div>

        {seasonHistory.length === 0 ? (
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-6 text-center text-xs text-slate-400">
            ยังไม่มีประวัติฤดูกาลที่จบสมบูรณ์ (เล่นครบ {save.totalWeeksInSeason} สัปดาห์เพื่อบันทึกสถิติประจำฤดูกาล)
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[540px] text-xs text-left border-collapse">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800">
                  <th className="py-2 pr-2 font-mono-num">ฤดูกาล</th>
                  <th className="py-2 pr-3">สโมสร / ลีก</th>
                  <th className="py-2 px-2 text-right font-mono-num">นัด</th>
                  <th className="py-2 px-2 text-right font-mono-num">ประตู</th>
                  <th className="py-2 px-2 text-right font-mono-num">จ่าย</th>
                  <th className="py-2 px-2 text-right font-mono-num">MOTM</th>
                  <th className="py-2 px-2 text-right font-mono-num">เรตติ้ง</th>
                  <th className="py-2 pl-2 text-right">อันดับ</th>
                </tr>
              </thead>
              <tbody>
                {seasonHistory.map((rec) => {
                  const club = getClubById(rec.clubId);
                  const league = getLeagueById(rec.leagueId);
                  const matchedCeremony = ceremonyHistory.find((c) => c.season === rec.season);
                  const wonTags = rec.awardsWon ?? [];
                  return (
                    <tr
                      key={`${rec.season}_${rec.clubId}`}
                      className="border-b border-slate-800/60 last:border-0 text-slate-200"
                    >
                      <td className="py-2.5 pr-2 font-mono-num font-bold text-slate-300">
                        S{rec.season}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <ClubBadge club={club} size={20} showCode={false} />
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">{club.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{league.name}</div>
                            {wonTags.length > 0 && (
                              <div className="text-[10px] text-amber-300 font-semibold truncate mt-0.5">
                                {wonTags.map((id) => SHORT_AWARD_LABEL[id]).join(' · ')}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num">{rec.apps}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-emerald-400 font-semibold">
                        {rec.goals}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-sky-400 font-semibold">
                        {rec.assists}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-amber-300">
                        {rec.motm}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num font-semibold">
                        {rec.avgRating > 0 ? rec.avgRating.toFixed(2) : '-'}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono-num whitespace-nowrap">
                        <div className="flex flex-col items-end gap-1">
                          {rec.wonTitle ? (
                            <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                              <Trophy className="w-3.5 h-3.5" />
                              แชมป์ (#1)
                            </span>
                          ) : (
                            <span className="text-slate-300">อันดับ #{rec.leagueRank}</span>
                          )}
                          {matchedCeremony && onInspectSeasonAwards && (
                            <button
                              type="button"
                              onClick={() => onInspectSeasonAwards(matchedCeremony)}
                              className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                            >
                              สรุปรางวัล S{rec.season}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
