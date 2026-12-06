import React from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Flame,
  HeartHandshake,
  Megaphone,
  Mic,
  Sparkles,
  X,
} from 'lucide-react';
import {
  InterviewStyle,
  PostMatchInterview,
  PostMatchInterviewOutcome,
} from '../types/game';
import { PressInterviewSceneArt } from './SceneArtBanners';

interface PostMatchInterviewModalProps {
  interview: PostMatchInterview;
  playerName: string;
  onSelectOption: (optionId: string) => void;
  onClose: () => void;
}

const STYLE_ICON: Record<InterviewStyle, React.ReactNode> = {
  humble: <HeartHandshake className="w-4 h-4 text-emerald-400 shrink-0" />,
  confident: <Flame className="w-4 h-4 text-amber-400 shrink-0" />,
  rally: <Megaphone className="w-4 h-4 text-sky-400 shrink-0" />,
};

const TONE_ACCENT: Record<PostMatchInterview['matchTone'], { label: string; colorClass: string }> = {
  win_star: { label: 'ฟอร์มเด่นหลังชัยชนะ', colorClass: 'text-amber-300' },
  win: { label: 'หลังเกมเก็บชัยชนะ', colorClass: 'text-emerald-400' },
  draw: { label: 'หลังเกมเสมอ', colorClass: 'text-sky-300' },
  loss: { label: 'หลังเกมพ่ายแพ้', colorClass: 'text-rose-400' },
  sideline: { label: 'สัมภาษณ์นอกสนาม', colorClass: 'text-slate-300' },
};

function buildDeltaRows(outcome: PostMatchInterviewOutcome) {
  const rows: { label: string; value: string; positive: boolean }[] = [];
  if (outcome.moraleDelta !== 0) {
    rows.push({
      label: 'ขวัญกำลังใจ',
      value: `${outcome.moraleDelta > 0 ? '+' : ''}${outcome.moraleDelta}`,
      positive: outcome.moraleDelta > 0,
    });
  }
  if (outcome.fatigueDelta !== 0) {
    rows.push({
      label: 'ความล้า/กดดัน',
      value: `${outcome.fatigueDelta > 0 ? '+' : ''}${outcome.fatigueDelta}%`,
      positive: outcome.fatigueDelta < 0,
    });
  }
  if (outcome.reputationDelta !== 0) {
    rows.push({
      label: 'ชื่อเสียง',
      value: `${outcome.reputationDelta > 0 ? '+' : ''}${outcome.reputationDelta}`,
      positive: outcome.reputationDelta > 0,
    });
  }
  if (outcome.teammateDelta !== 0) {
    rows.push({
      label: 'เพื่อนร่วมทีม',
      value: `${outcome.teammateDelta > 0 ? '+' : ''}${outcome.teammateDelta}`,
      positive: outcome.teammateDelta > 0,
    });
  }
  if (outcome.managerDelta !== 0) {
    rows.push({
      label: 'ผจก.ทีม',
      value: `${outcome.managerDelta > 0 ? '+' : ''}${outcome.managerDelta}`,
      positive: outcome.managerDelta > 0,
    });
  }
  if (outcome.boardDelta !== 0) {
    rows.push({
      label: 'บอร์ดบริหาร',
      value: `${outcome.boardDelta > 0 ? '+' : ''}${outcome.boardDelta}`,
      positive: outcome.boardDelta > 0,
    });
  }
  if (outcome.addedPressure) {
    rows.push({
      label: 'แรงกดดันสื่อ',
      value: 'นัดหน้า +',
      positive: false,
    });
  }
  if (outcome.addedBenchRisk) {
    rows.push({
      label: 'สถานะตัวจริง',
      value: 'เสี่ยงโดนดรอป!',
      positive: false,
    });
  }
  return rows;
}

export const PostMatchInterviewModal: React.FC<PostMatchInterviewModalProps> = ({
  interview,
  playerName,
  onSelectOption,
  onClose,
}) => {
  const toneMeta = TONE_ACCENT[interview.matchTone];
  const outcome = interview.outcome;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="bg-[#101822] border border-sky-500/35 rounded-2xl max-w-xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-4 my-auto shadow-2xl"
      >
        {/* Atmospheric Press Room Banner */}
        <div className="relative rounded-xl overflow-hidden border border-sky-500/25">
          <PressInterviewSceneArt matchTone={interview.matchTone} className="h-20 sm:h-24" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101822]/90 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px]">
            <span className="font-bold text-sky-300 tracking-wide uppercase">
              Mixed Zone · Live Press
            </span>
            <span className={`font-semibold ${toneMeta.colorClass}`}>{toneMeta.label}</span>
          </div>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <Mic className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="text-sky-300">สัมภาษณ์สื่อมวลชนหลังจบเกม</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className={toneMeta.colorClass}>{toneMeta.label}</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white truncate">
              {interview.matchHeadline}
            </h3>
            <div className="text-[11px] font-mono-num text-slate-400">
              ฤดูกาลที่ {interview.season} สัปดาห์ที่ {interview.week} · {interview.reporterLabel}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างสัมภาษณ์"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#18222D] hover:bg-[#223040] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Reporter Question */}
        <div className="rounded-xl bg-[#0B1117] border border-slate-800 p-3.5 sm:p-4 space-y-1.5">
          <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wide">
            คำถามถึง {playerName}
          </div>
          <p className="text-xs sm:text-sm text-slate-100 leading-relaxed font-medium">
            &ldquo;{interview.question}&rdquo;
          </p>
        </div>

        {/* Either 3 Options or Resolved Outcome */}
        {!outcome ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
              <span>เลือกสไตล์การให้สัมภาษณ์ของคุณ (3 สไตล์)</span>
              <span className="text-[11px] text-slate-400 font-normal">ส่งผลต่อขวัญ/ชื่อเสียง/ทีม</span>
            </div>

            <div className="space-y-2">
              {interview.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectOption(opt.id)}
                  className={`w-full text-left rounded-xl bg-[#0D1620] hover:bg-[#142232] border p-3.5 transition-all cursor-pointer space-y-1.5 ${
                    opt.addsNextMatchBenchRisk
                      ? 'border-rose-500/45 hover:border-rose-400'
                      : 'border-slate-700/80 hover:border-sky-400/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-white">
                      {STYLE_ICON[opt.style]}
                      <span>{opt.styleLabel}</span>
                    </span>
                    <span
                      className={`font-mono-num text-[11px] font-semibold shrink-0 ${
                        opt.addsNextMatchBenchRisk
                          ? 'text-rose-300'
                          : opt.addsNextMatchPressure
                          ? 'text-amber-300'
                          : 'text-sky-300'
                      }`}
                    >
                      {opt.effectHint}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    &ldquo;{opt.quote}&rdquo;
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/45 p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>สรุปผลสัมภาษณ์ · {outcome.styleLabel}</span>
              </div>
              <p className="text-xs text-slate-200 italic leading-relaxed">
                &ldquo;{outcome.quote}&rdquo;
              </p>
              <div className="text-xs text-emerald-100/95 leading-relaxed pt-1 border-t border-emerald-500/20">
                {outcome.summaryText}
              </div>
            </div>

            {(() => {
              const rows = buildDeltaRows(outcome);
              if (rows.length === 0) return null;
              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {rows.map((row) => (
                    <div
                      key={row.label}
                      className="rounded-xl bg-[#0B1117] border border-slate-800 px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <span className="text-slate-400">{row.label}</span>
                      <span
                        className={`font-mono-num font-bold ${
                          row.positive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })()}

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 font-extrabold text-sm transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>กลับสู่ศูนย์บัญชาการ</span>
            </button>
          </motion.div>
        )}

        {!outcome && (
          <div className="flex items-center justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-semibold text-slate-300 cursor-pointer whitespace-nowrap"
            >
              ตอบภายหลัง
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
