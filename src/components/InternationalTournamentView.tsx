import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Crown,
  Flag,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getClubById, getCountryByCode } from '../data/worldData';
import {
  CareerSave,
  NationalTeamBracketMatch,
  NationalTeamCallup,
} from '../types/game';
import {
  getInternationalBreakWeeks,
  getNationalTeamEligibilitySummary,
} from '../utils/engine';
import { ClubBadge } from './ClubBadge';

interface InternationalTournamentViewProps {
  save: CareerSave;
  onOpenCallupModal: () => void;
  onPlayIntlMatch: () => void;
}

const BracketMatchCard: React.FC<{
  match: NationalTeamBracketMatch;
  playerCode: string;
}> = ({ match, playerCode }) => {
  const homeCountry = getCountryByCode(match.homeCode);
  const awayCountry = getCountryByCode(match.awayCode);
  const homeIsWinner = match.played && match.winnerCode === match.homeCode;
  const awayIsWinner = match.played && match.winnerCode === match.awayCode;

  return (
    <div
      className={`rounded-xl border p-3 space-y-2 transition-colors ${
        match.isPlayerMatch
          ? 'bg-emerald-950/25 border-emerald-400/55 shadow-[0_6px_18px_rgba(16,185,129,0.12)]'
          : 'bg-[#0B1219] border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num">
        <span className={match.isPlayerMatch ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
          {match.label}
        </span>
        {match.played ? (
          <span className="text-slate-400">
            {match.decidedByPenalties ? 'จบเกม (จุดโทษ)' : 'จบเกม'}
          </span>
        ) : (
          <span className="text-amber-300 font-semibold">รอแข่งขัน</span>
        )}
      </div>

      {/* Home */}
      <div
        className={`flex items-center justify-between gap-2 text-xs rounded-lg px-2 py-1.5 ${
          homeIsWinner
            ? 'bg-emerald-500/15 text-white font-bold'
            : match.homeCode === playerCode
            ? 'bg-slate-800/70 text-emerald-200 font-semibold'
            : 'text-slate-300'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <ClubBadge club={getClubById(`nt_${match.homeCode}`)} size={20} showCode={false} />
          <span className="text-xs leading-none shrink-0">{homeCountry.flag}</span>
          <span className="truncate">{match.homeNameTh}</span>
        </div>
        <span className="font-mono-num font-bold shrink-0">
          {match.played ? match.homeScore : '-'}
        </span>
      </div>

      {/* Away */}
      <div
        className={`flex items-center justify-between gap-2 text-xs rounded-lg px-2 py-1.5 ${
          awayIsWinner
            ? 'bg-emerald-500/15 text-white font-bold'
            : match.awayCode === playerCode
            ? 'bg-slate-800/70 text-emerald-200 font-semibold'
            : 'text-slate-300'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <ClubBadge club={getClubById(`nt_${match.awayCode}`)} size={20} showCode={false} />
          <span className="text-xs leading-none shrink-0">{awayCountry.flag}</span>
          <span className="truncate">{match.awayNameTh}</span>
        </div>
        <span className="font-mono-num font-bold shrink-0">
          {match.played ? match.awayScore : '-'}
        </span>
      </div>
    </div>
  );
};

const BracketPlaceholderCard: React.FC<{ title: string; subtitle: string }> = ({
  title,
  subtitle,
}) => (
  <div className="rounded-xl border border-dashed border-slate-800 bg-[#0A1017] p-3 space-y-1.5 opacity-80">
    <div className="text-[10px] font-mono-num text-slate-400">{title}</div>
    <div className="text-xs font-semibold text-slate-300">{subtitle}</div>
    <div className="text-[11px] text-slate-500">ปลดล็อกเมื่อจบรอบแบ่งกลุ่ม Top 2</div>
  </div>
);

export const InternationalTournamentView: React.FC<InternationalTournamentViewProps> = ({
  save,
  onOpenCallupModal,
  onPlayIntlMatch,
}) => {
  const { player } = save;
  const country = getCountryByCode(player.nationalityCode);
  const eligibility = getNationalTeamEligibilitySummary(player);
  const intlCareer = player.intlCareer;
  const coachTrust = intlCareer?.coachTrust ?? 70;

  const activeCamp: NationalTeamCallup | null =
    save.activeIntlCallup ?? save.lastIntlTournamentSnapshot ?? save.lastIntlCampResult ?? null;

  const currentTeamTierLabel = eligibility.seniorEligible
    ? `ทีมชาติ${country.nameTh} ชุดใหญ่ (Senior)`
    : eligibility.u23Eligible
    ? `ทีมชาติ${country.nameTh} ชุด U23`
    : `ยังไม่ติดโผ (${country.nameTh})`;

  const trustStatusLabel =
    coachTrust >= 85
      ? 'แกนหลักทีมชาติ (ไว้ใจเต็มร้อย)'
      : coachTrust >= 65
      ? 'อยู่ในแผนการทำทีมต่อเนื่อง'
      : coachTrust >= 45
      ? 'กำลังพิสูจน์ตัวเองในแคมป์'
      : 'ความเชื่อมั่นลดลง ต้องเร่งทำผลงาน';

  const trustBarClass =
    coachTrust >= 80
      ? 'from-emerald-400 to-teal-300'
      : coachTrust >= 55
      ? 'from-amber-400 to-yellow-300'
      : 'from-rose-500 to-orange-400';

  const breakWeeks = getInternationalBreakWeeks(save.totalWeeksInSeason);
  const breakSlots = [
    ...breakWeeks.map((wk, idx) => ({
      id: `brk_${idx}`,
      label: `เบรกทีมชาติ #${idx + 1}`,
      weekLabel: `สัปดาห์ที่ ${wk}`,
      week: wk,
      desc: 'คัดบอลโลก / ฟีฟ่าเดย์',
      status: save.week > wk ? 'passed' : save.week === wk ? 'current' : 'upcoming',
    })),
    {
      id: 'end_finals',
      label: 'ทัวร์นาเมนต์ปิดฤดูกาล',
      weekLabel: `จบสัปดาห์ที่ ${save.totalWeeksInSeason}`,
      week: save.totalWeeksInSeason,
      desc: country.continent === 'Asia' ? 'เอเชียนคัพ / ฟุตบอลโลก / ซีเกมส์' : 'ชิงแชมป์ทวีป / ฟุตบอลโลก',
      status: save.week >= save.totalWeeksInSeason ? 'current' : 'upcoming',
    },
  ];

  const honorsHistory = intlCareer?.honorsHistory ?? [];
  const nextFixture =
    save.activeIntlCallup?.status === 'accepted'
      ? save.activeIntlCallup.fixtures[save.activeIntlCallup.currentFixtureIndex] ?? null
      : null;

  return (
    <div className="space-y-6">
      {/* 1. National Team Identity, Coach Trust & Season Break Calendar */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <ClubBadge club={getClubById(`nt_${country.code}`)} size={54} />
              <span
                className="absolute -bottom-1 -right-1 text-base leading-none drop-shadow"
                title={country.nameTh}
              >
                {country.flag}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300 font-bold">
                <Flag className="w-3.5 h-3.5 shrink-0" />
                <span>ระบบทีมชาติ &amp; ทัวร์นาเมนต์นานาชาติ</span>
                {intlCareer?.worldCupQualified && (
                  <span className="px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-[10px] text-amber-200">
                    คว้าตั๋ว World Cup แล้ว
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white truncate mt-0.5">
                {currentTeamTierLabel}
              </h2>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {eligibility.tierLabel} · แรงกิ้งชาติ {country.footballRank}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {save.activeIntlCallup && save.activeIntlCallup.status === 'pending' && (
              <button
                type="button"
                onClick={onOpenCallupModal}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer shadow-[0_8px_20px_rgba(245,158,11,0.25)]"
              >
                <Flag className="w-4 h-4 shrink-0" />
                <span>เปิดหมายเรียกทีมชาติ</span>
              </button>
            )}
            {save.activeIntlCallup && save.activeIntlCallup.status === 'accepted' && nextFixture && (
              <button
                type="button"
                onClick={onPlayIntlMatch}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>ลงสนามทีมชาติ ({nextFixture.roundLabel})</span>
              </button>
            )}
          </div>
        </div>

        {/* Coach Trust + Career Stats Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-5 bg-[#0E151D] border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>ความไว้วางใจจากโค้ชทีมชาติ</span>
              </div>
              <span className="font-mono-num text-sm font-black text-white">{coachTrust}/100</span>
            </div>
            <div className="h-2.5 bg-[#070C12] border border-slate-800 rounded-full overflow-hidden p-[1px]">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${trustBarClass} transition-all duration-300`}
                style={{ width: `${coachTrust}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-medium">{trustStatusLabel}</span>
              <span className="text-slate-400 font-mono-num">
                เรตฟอร์ม {eligibility.currentAvgRating > 0 ? eligibility.currentAvgRating.toFixed(2) : '-'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#0E151D] border border-slate-800 rounded-xl p-3">
              <div className="text-[11px] text-slate-400">ติดทีมชาติรวม</div>
              <div className="font-mono-num text-xl font-extrabold text-white mt-0.5">
                {intlCareer?.totalCaps ?? 0} นัด
              </div>
              <div className="text-[10px] text-slate-400 font-mono-num">
                ชุดใหญ่ {intlCareer?.seniorCaps ?? 0} · U23 {intlCareer?.u23Caps ?? 0}
              </div>
            </div>
            <div className="bg-[#0E151D] border border-slate-800 rounded-xl p-3">
              <div className="text-[11px] text-slate-400">ประตูทีมชาติ</div>
              <div className="font-mono-num text-xl font-extrabold text-emerald-400 mt-0.5">
                {intlCareer?.totalGoals ?? 0}
              </div>
              <div className="text-[10px] text-slate-400 font-mono-num">
                ชุดใหญ่ {intlCareer?.seniorGoals ?? 0} · U23 {intlCareer?.u23Goals ?? 0}
              </div>
            </div>
            <div className="bg-[#0E151D] border border-slate-800 rounded-xl p-3">
              <div className="text-[11px] text-slate-400">แอสซิสต์ทีมชาติ</div>
              <div className="font-mono-num text-xl font-extrabold text-sky-400 mt-0.5">
                {intlCareer?.totalAssists ?? 0}
              </div>
              <div className="text-[10px] text-slate-400">สร้างโอกาสให้ชาติ</div>
            </div>
            <div className="bg-[#0E151D] border border-slate-800 rounded-xl p-3">
              <div className="text-[11px] text-slate-400">แชมป์ทีมชาติ</div>
              <div className="font-mono-num text-xl font-extrabold text-amber-300 mt-0.5">
                {intlCareer?.intlTrophies ?? 0}
              </div>
              <div className="text-[10px] text-amber-200/80 truncate">
                {intlCareer?.bestTournamentResult ?? 'กำลังล่าแชมป์แรก'}
              </div>
            </div>
          </div>
        </div>

        {/* Season International Break Schedule */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              ปฏิทินเบรกทีมชาติ ฤดูกาลที่ {save.season} (ปัจจุบันสัปดาห์ที่ {save.week}/{save.totalWeeksInSeason})
            </span>
            <span className="text-[11px] text-slate-400">
              เรียกตัวอัตโนมัติเมื่อผ่านเกณฑ์ OVR &amp; ฟอร์ม
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {breakSlots.map((slot) => (
              <div
                key={slot.id}
                className={`rounded-lg border px-3 py-2.5 text-xs ${
                  slot.status === 'current'
                    ? 'bg-amber-500/12 border-amber-400/55 text-amber-100'
                    : slot.status === 'passed'
                    ? 'bg-[#0B1117] border-slate-800/80 text-slate-400'
                    : 'bg-[#0E151D] border-slate-800 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{slot.label}</span>
                  <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/30">
                    {slot.weekLabel}
                  </span>
                </div>
                <div className="text-[11px] opacity-85 mt-1">{slot.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Active / Latest Tournament: Group Standings & Knockout Bracket */}
      {!activeCamp ? (
        <section className="bg-[#131C24] border border-slate-800 rounded-xl p-6 text-center space-y-2.5">
          <Sparkles className="w-8 h-8 text-amber-400 mx-auto" />
          <h3 className="text-base font-bold text-white">
            ยังไม่มีทัวร์นาเมนต์ทีมชาติในประวัติการเล่นปัจจุบัน
          </h3>
          <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">
            พัฒนาค่าพลัง OVR และฟอร์มการเล่นให้ถึงเกณฑ์ (U23: OVR 70+ / ชุดใหญ่: OVR 74+)
            เมื่อเข้าสู่ช่วงพักเบรกทีมชาติ (สัปดาห์ที่ {breakWeeks.join(', ')}) หรือช่วงจบฤดูกาล
            ระบบจะส่งหมายเรียกและสร้างสายการแข่งขันรอบแบ่งกลุ่ม + น็อกเอาต์ให้ลงแข่งทันที
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Tournament Header Banner */}
          <section className="bg-gradient-to-r from-[#131C24] via-[#15222E] to-[#1A1A10] border border-amber-400/35 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-amber-300 font-bold">
                  ฤดูกาลที่ {activeCamp.season} · {activeCamp.triggerLabel}
                </span>
                {activeCamp.groupName && (
                  <span className="font-mono-num text-emerald-300 font-bold">
                    {activeCamp.groupName}
                  </span>
                )}
                <span className="text-slate-400">
                  สถานะ:{' '}
                  <strong className="text-white">
                    {activeCamp.status === 'pending'
                      ? 'รอตอบรับหมายเรียก'
                      : activeCamp.status === 'accepted'
                      ? activeCamp.currentStage === 'qf'
                        ? 'กำลังแข่งขัน · รอบ 8 ทีมสุดท้าย'
                        : activeCamp.currentStage === 'sf'
                        ? 'กำลังแข่งขัน · รอบรองชนะเลิศ'
                        : activeCamp.currentStage === 'final'
                        ? 'กำลังแข่งขัน · รอบชิงชนะเลิศ'
                        : 'กำลังแข่งขัน · รอบแบ่งกลุ่ม'
                      : activeCamp.wonTournament
                      ? 'แชมป์ทัวร์นาเมนต์!'
                      : activeCamp.eliminatedInStage
                      ? `จบเส้นทาง: ${activeCamp.eliminatedInStage}`
                      : activeCamp.currentStage === 'final' && activeCamp.hasKnockoutStage
                      ? 'รองแชมป์ (จบรอบชิงชนะเลิศ)'
                      : 'จบการแข่งขัน'}
                  </strong>
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-white">{activeCamp.tournamentNameTh}</h3>
              <p className="text-xs text-slate-300">{activeCamp.tournamentSubtitle}</p>
            </div>

            {activeCamp.finalSummaryText && (
              <div
                className={`text-xs font-semibold px-3.5 py-2 rounded-lg border ${
                  activeCamp.wonTournament
                    ? 'bg-amber-500/15 border-amber-400/55 text-amber-200'
                    : 'bg-[#0E151D] border-slate-700 text-slate-200'
                }`}
              >
                {activeCamp.finalSummaryText}
              </div>
            )}
          </section>

          {/* Group Stage Table + Fixtures */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Group Standings Table */}
            <section className="lg:col-span-7 bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-white">
                    ตารางคะแนนรอบแบ่งกลุ่ม {activeCamp.groupName ? `(${activeCamp.groupName})` : ''}
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    อันดับ 1-2 เข้ารอบ 8 ทีมสุดท้าย / คว้าสิทธิ์ตามกติกาทัวร์นาเมนต์
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" />
                  Top 2 เข้ารอบ
                </div>
              </div>

              {activeCamp.groupStandings && activeCamp.groupStandings.length > 0 ? (
                <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
                  <table className="w-full min-w-[480px] text-xs text-left border-collapse">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-800">
                        <th className="py-2 pl-2 pr-2 font-mono-num">#</th>
                        <th className="py-2 pr-3">ทีมชาติ</th>
                        <th className="py-2 px-2 text-right font-mono-num">แข่ง</th>
                        <th className="py-2 px-2 text-right font-mono-num">ช</th>
                        <th className="py-2 px-2 text-right font-mono-num">ส</th>
                        <th className="py-2 px-2 text-right font-mono-num">พ</th>
                        <th className="py-2 px-2 text-right font-mono-num">ได้:เสีย</th>
                        <th className="py-2 px-2 text-right font-mono-num">ต่าง</th>
                        <th className="py-2 pl-2 pr-1 text-right font-mono-num">คะแนน</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeCamp.groupStandings.map((row, idx) => {
                        const rank = idx + 1;
                        const gd = row.gf - row.ga;
                        const rowCountry = getCountryByCode(row.countryCode);
                        const isMine = row.countryCode === activeCamp.countryCode || row.isPlayerTeam;
                        const qualifies = rank <= 2;

                        return (
                          <tr
                            key={row.countryCode}
                            className={`border-b last:border-0 ${
                              rank === 2
                                ? 'border-b-emerald-500/45 border-dashed'
                                : 'border-b-slate-800/60'
                            } ${
                              isMine
                                ? 'bg-emerald-500/12 font-semibold text-white'
                                : qualifies
                                ? 'bg-emerald-950/15 text-slate-200'
                                : 'text-slate-300'
                            }`}
                          >
                            <td
                              className={`py-2.5 pl-2 pr-2 font-mono-num border-l-2 ${
                                qualifies
                                  ? 'border-l-emerald-400 text-emerald-300 font-bold'
                                  : 'border-l-transparent text-slate-400'
                              }`}
                            >
                              {rank}
                            </td>
                            <td className="py-2.5 pr-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <ClubBadge
                                  club={getClubById(`nt_${row.countryCode}`)}
                                  size={22}
                                  showCode={false}
                                />
                                <span className="text-xs leading-none shrink-0">
                                  {rowCountry.flag}
                                </span>
                                <span className="truncate">{row.teamNameTh}</span>
                                {isMine && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 shrink-0">
                                    คุณ
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono-num">{row.played}</td>
                            <td className="py-2.5 px-2 text-right font-mono-num">{row.won}</td>
                            <td className="py-2.5 px-2 text-right font-mono-num">{row.drawn}</td>
                            <td className="py-2.5 px-2 text-right font-mono-num">{row.lost}</td>
                            <td className="py-2.5 px-2 text-right font-mono-num whitespace-nowrap">
                              {row.gf}:{row.ga}
                            </td>
                            <td
                              className={`py-2.5 px-2 text-right font-mono-num ${
                                gd > 0
                                  ? 'text-emerald-400'
                                  : gd < 0
                                  ? 'text-rose-400'
                                  : 'text-slate-400'
                              }`}
                            >
                              {gd > 0 ? `+${gd}` : gd}
                            </td>
                            <td className="py-2.5 pl-2 pr-1 text-right font-mono-num font-black text-white">
                              {row.points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-4 text-xs text-slate-400">
                  ทัวร์นาเมนต์รุ่นก่อนหน้านี้แข่งขันในระบบแคมป์กระชับมิตร/น็อกเอาต์ 2 นัด
                </div>
              )}
            </section>

            {/* Fixtures Progress List */}
            <section className="lg:col-span-5 bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                <span>โปรแกรมแข่งขันของ {activeCamp.teamNameTh}</span>
                <span className="font-mono-num text-slate-400">
                  {activeCamp.fixtures.filter((f) => f.played).length}/{activeCamp.fixtures.length} นัด
                </span>
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {activeCamp.fixtures.map((fx, idx) => {
                  const oppCountry = getCountryByCode(fx.opponentCountryCode);
                  const isCurrent =
                    activeCamp.status === 'accepted' && idx === activeCamp.currentFixtureIndex;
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
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2.5 ${
                        isCurrent
                          ? 'bg-emerald-950/30 border-emerald-400/60'
                          : 'bg-[#0E151D] border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ClubBadge
                          club={getClubById(`nt_${fx.opponentCountryCode}`)}
                          size={30}
                          showCode={false}
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-amber-300 truncate">
                            {fx.roundLabel}
                            {isCurrent ? ' · นัดถัดไป' : ''}
                          </div>
                          <div className="text-xs font-bold text-white truncate">
                            {oppCountry.flag} {fx.opponentNameTh}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {fx.played ? (
                          <div>
                            <div
                              className={`font-mono-num text-sm font-black ${
                                won
                                  ? 'text-emerald-400'
                                  : draw
                                  ? 'text-amber-300'
                                  : 'text-rose-400'
                              }`}
                            >
                              {fx.teamScore} - {fx.opponentScore}
                            </div>
                            <div className="font-mono-num text-[10px] text-slate-400">
                              {fx.playerGoals ?? 0}G {fx.playerAssists ?? 0}A ·{' '}
                              {(fx.rating ?? 6.5).toFixed(1)}
                            </div>
                          </div>
                        ) : (
                          <span className="font-mono-num text-[11px] text-slate-400">
                            {isCurrent ? 'พร้อมแข่ง' : 'รอแข่งขัน'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 3. Knockout Bracket Tree */}
          {(activeCamp.hasKnockoutStage || activeCamp.knockoutBracket) && (
            <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                  <h4 className="text-sm sm:text-base font-bold text-white">
                    สายการแข่งขันรอบน็อกเอาต์ (Knockout Bracket)
                  </h4>
                </div>
                <span className="text-xs text-slate-400">
                  {activeCamp.eliminatedInStage
                    ? `สิ้นสุดเส้นทาง: ${activeCamp.eliminatedInStage}`
                    : activeCamp.wonTournament
                    ? 'ครองแชมป์สมบูรณ์!'
                    : activeCamp.status === 'completed' && activeCamp.currentStage === 'final'
                    ? 'รองแชมป์ (จบรอบชิงชนะเลิศ)'
                    : activeCamp.currentStage === 'group'
                    ? 'กำลังชิงตั๋วรอบแบ่งกลุ่ม (Top 2 เข้ารอบ 8 ทีม)'
                    : activeCamp.currentStage === 'qf'
                    ? 'รอบปัจจุบัน: รอบ 8 ทีมสุดท้าย (QF)'
                    : activeCamp.currentStage === 'sf'
                    ? 'รอบปัจจุบัน: รอบรองชนะเลิศ (SF)'
                    : activeCamp.currentStage === 'final'
                    ? 'รอบปัจจุบัน: รอบชิงชนะเลิศ (Final)'
                    : 'รอบน็อกเอาต์'}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
                {/* Quarter-Finals */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-sky-300 uppercase tracking-wider">
                    รอบ 8 ทีมสุดท้าย (Quarter-Finals)
                  </div>
                  {activeCamp.knockoutBracket && activeCamp.knockoutBracket.qf.length > 0 ? (
                    activeCamp.knockoutBracket.qf.map((m) => (
                      <BracketMatchCard
                        key={m.id}
                        match={m}
                        playerCode={activeCamp.countryCode}
                      />
                    ))
                  ) : (
                    <>
                      <BracketPlaceholderCard title="QF คู่ที่ 1" subtitle="แชมป์กลุ่ม / รองแชมป์กลุ่ม" />
                      <BracketPlaceholderCard title="QF คู่ที่ 2" subtitle="ทีมผ่านเข้ารอบจากสาย B" />
                      <BracketPlaceholderCard title="QF คู่ที่ 3" subtitle="ทีมผ่านเข้ารอบจากสาย C" />
                      <BracketPlaceholderCard title="QF คู่ที่ 4" subtitle="ทีมผ่านเข้ารอบจากสาย D" />
                    </>
                  )}
                </div>

                {/* Semi-Finals */}
                <div className="space-y-3">
                  <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    รอบรองชนะเลิศ (Semi-Finals)
                  </div>
                  {activeCamp.knockoutBracket && activeCamp.knockoutBracket.sf.length > 0 ? (
                    activeCamp.knockoutBracket.sf.map((m) => (
                      <BracketMatchCard
                        key={m.id}
                        match={m}
                        playerCode={activeCamp.countryCode}
                      />
                    ))
                  ) : (
                    <>
                      <BracketPlaceholderCard title="SF คู่ที่ 1" subtitle="ผู้ชนะ QF1 vs ผู้ชนะ QF2" />
                      <BracketPlaceholderCard title="SF คู่ที่ 2" subtitle="ผู้ชนะ QF3 vs ผู้ชนะ QF4" />
                    </>
                  )}
                </div>

                {/* Grand Final */}
                <div className="space-y-3">
                  <div className="text-xs font-bold text-amber-300 uppercase tracking-wider inline-flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5" />
                    รอบชิงชนะเลิศ (Grand Final)
                  </div>
                  {activeCamp.knockoutBracket?.final ? (
                    <div className="space-y-2">
                      <BracketMatchCard
                        match={activeCamp.knockoutBracket.final}
                        playerCode={activeCamp.countryCode}
                      />
                      {activeCamp.knockoutBracket.final.played &&
                        activeCamp.knockoutBracket.final.winnerCode && (
                          <div className="rounded-xl border border-amber-400/55 bg-amber-950/30 p-3 flex items-center gap-2.5">
                            <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
                            <div className="text-xs">
                              <div className="text-amber-300 font-bold">แชมป์ประจำรายการ</div>
                              <div className="text-white font-extrabold">
                                {activeCamp.knockoutBracket.final.winnerCode ===
                                activeCamp.knockoutBracket.final.homeCode
                                  ? activeCamp.knockoutBracket.final.homeNameTh
                                  : activeCamp.knockoutBracket.final.awayNameTh}
                              </div>
                            </div>
                          </div>
                        )}
                    </div>
                  ) : (
                    <BracketPlaceholderCard
                      title="CHAMPIONSHIP FINAL"
                      subtitle="ผู้ชนะ SF1 vs ผู้ชนะ SF2"
                    />
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* 4. National Team Honors Archive */}
      <section className="bg-[#131C24] border border-slate-800 rounded-xl p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <h4 className="text-sm sm:text-base font-bold text-white">
              ทำเนียบผลงานและถ้วยรางวัลระดับทีมชาติ
            </h4>
          </div>
          <span className="font-mono-num text-xs text-slate-400">
            รวม {honorsHistory.length} ทัวร์นาเมนต์
          </span>
        </div>

        {honorsHistory.length === 0 ? (
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-5 text-center text-xs text-slate-400">
            ยังไม่มีบันทึกทัวร์นาเมนต์ทีมชาติที่จบสมบูรณ์ (เมื่อจบทัวร์นาเมนต์แต่ละรายการ จะถูกบันทึกไว้ที่นี่และในสมุดเกียรติประวัติ)
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {honorsHistory.map((rec) => (
              <div
                key={rec.id}
                className={`rounded-xl border p-3.5 space-y-2 ${
                  rec.wonTitle
                    ? 'bg-gradient-to-br from-amber-950/40 via-[#19160A] to-[#0E151D] border-amber-400/65'
                    : 'bg-[#0E151D] border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-num text-slate-400">
                    S{rec.season} · {rec.tier === 'SENIOR' ? 'ชุดใหญ่' : 'U23'}
                  </span>
                  {rec.wonTitle ? (
                    <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                      <Trophy className="w-3.5 h-3.5" />
                      CHAMPION
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      เสร็จสิ้น
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-white truncate">{rec.tournamentNameTh}</div>
                <div className="text-xs font-semibold text-amber-200">{rec.finishLabel}</div>
                <div className="text-[11px] font-mono-num text-slate-400 pt-1 border-t border-slate-800/80">
                  ลงเล่น {rec.capsInTournament} นัด · {rec.goalsInTournament}G · {rec.assistsInTournament}A
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
