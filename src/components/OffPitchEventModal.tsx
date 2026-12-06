import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  HeartHandshake,
  MessageSquareQuote,
  Sparkles,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { CareerSave, OffPitchEventCategory, OffPitchOutcome, WeeklyOffPitchEvent } from '../types/game';
import { sfx } from '../utils/audio';
import { resolveWeeklyOffPitchEvent } from '../utils/engine';
import { OffPitchSceneArt } from './PlayerCard';

interface OffPitchEventModalProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave) => void;
  onDayResolved?: (dayLabel: string, outcome: OffPitchOutcome, nextSave: CareerSave) => void;
  onClose: () => void;
}

const CATEGORY_META: Record<
  OffPitchEventCategory,
  { label: string; icon: React.ReactNode; accentClass: string }
> = {
  TEAMMATE: {
    label: 'ห้องแต่งตัว',
    icon: <Users className="w-4 h-4 text-sky-400" />,
    accentClass: 'text-sky-400',
  },
  COACH: {
    label: 'ผู้จัดการทีม & แท็กติก',
    icon: <HeartHandshake className="w-4 h-4 text-emerald-400" />,
    accentClass: 'text-emerald-400',
  },
  MEDIA: {
    label: 'สื่อมวลชน & สปอนเซอร์',
    icon: <MessageSquareQuote className="w-4 h-4 text-amber-400" />,
    accentClass: 'text-amber-400',
  },
  LIFESTYLE: {
    label: 'ไลฟ์สไตล์นอกสนาม',
    icon: <Sparkles className="w-4 h-4 text-purple-400" />,
    accentClass: 'text-purple-400',
  },
  FITNESS: {
    label: 'สภาพร่างกาย',
    icon: <Stethoscope className="w-4 h-4 text-rose-400" />,
    accentClass: 'text-rose-400',
  },
  FANS: {
    label: 'แฟนบอล & ชุมชน',
    icon: <Sparkles className="w-4 h-4 text-amber-300" />,
    accentClass: 'text-amber-300',
  },
};

function formatDeltaItems(outcome: OffPitchOutcome): { label: string; value: string; positive: boolean }[] {
  const items: { label: string; value: string; positive: boolean }[] = [];
  if (outcome.moraleDelta !== 0) {
    items.push({
      label: 'ขวัญกำลังใจ',
      value: `${outcome.moraleDelta > 0 ? '+' : ''}${outcome.moraleDelta}`,
      positive: outcome.moraleDelta > 0,
    });
  }
  if (outcome.fatigueDelta !== 0) {
    items.push({
      label: 'ความล้า',
      value: `${outcome.fatigueDelta > 0 ? '+' : ''}${outcome.fatigueDelta}%`,
      positive: outcome.fatigueDelta < 0,
    });
  }
  if (outcome.teammateDelta !== 0) {
    items.push({
      label: 'เพื่อนร่วมทีม',
      value: `${outcome.teammateDelta > 0 ? '+' : ''}${outcome.teammateDelta}`,
      positive: outcome.teammateDelta > 0,
    });
  }
  if (outcome.managerDelta !== 0) {
    items.push({
      label: 'ผจก.ทีม',
      value: `${outcome.managerDelta > 0 ? '+' : ''}${outcome.managerDelta}`,
      positive: outcome.managerDelta > 0,
    });
  }
  if (outcome.boardDelta !== 0) {
    items.push({
      label: 'บอร์ดบริหาร',
      value: `${outcome.boardDelta > 0 ? '+' : ''}${outcome.boardDelta}`,
      positive: outcome.boardDelta > 0,
    });
  }
  if (outcome.reputationDelta !== 0) {
    items.push({
      label: 'ชื่อเสียง',
      value: `${outcome.reputationDelta > 0 ? '+' : ''}${outcome.reputationDelta}`,
      positive: outcome.reputationDelta > 0,
    });
  }
  if (outcome.bondDelta && outcome.bondDelta !== 0) {
    items.push({
      label: outcome.targetTeammateName ? `ความสนิท (${outcome.targetTeammateName})` : 'ความสนิท',
      value: `${outcome.bondDelta > 0 ? '+' : ''}${outcome.bondDelta}`,
      positive: outcome.bondDelta > 0,
    });
  }
  if (outcome.moneyDelta !== 0) {
    items.push({
      label: outcome.moneyDelta > 0 ? 'รายได้' : 'ค่าใช้จ่าย/ปรับ',
      value: `${outcome.moneyDelta > 0 ? '+' : '-'}€${Math.abs(outcome.moneyDelta).toLocaleString()}`,
      positive: outcome.moneyDelta > 0,
    });
  }
  if (outcome.injuryWeeksAdded && outcome.injuryWeeksAdded > 0) {
    items.push({
      label: 'บาดเจ็บ',
      value: `+${outcome.injuryWeeksAdded} สัปดาห์`,
      positive: false,
    });
  }
  if (outcome.gainedStat) {
    items.push({
      label: `โบนัส ${outcome.gainedStat.stat.toUpperCase()}`,
      value: `+${outcome.gainedStat.amount}`,
      positive: true,
    });
  }
  return items;
}

export const OffPitchEventModal: React.FC<OffPitchEventModalProps> = ({
  save,
  onUpdateSave,
  onDayResolved,
  onClose,
}) => {
  const events: WeeklyOffPitchEvent[] = useMemo(() => save.weeklyEvents ?? [], [save.weeklyEvents]);
  const initialIndex = useMemo(() => {
    const firstPending = events.findIndex((e) => !e.outcome);
    return firstPending >= 0 ? firstPending : Math.max(0, events.length - 1);
  }, [events]);

  const [activeIdx, setActiveIdx] = useState<number>(initialIndex);
  const currentEvent = events[activeIdx];
  const resolvedCount = events.filter((e) => Boolean(e.outcome)).length;
  const allDone = events.length > 0 && resolvedCount === events.length;

  const handleSelectOption = (optionId: string) => {
    if (!currentEvent || currentEvent.outcome) return;
    const { nextSave, outcome } = resolveWeeklyOffPitchEvent(save, currentEvent.id, optionId);
    if (outcome.gainedStat || outcome.moneyDelta > 0) {
      sfx.playSign();
    } else {
      sfx.playDayAdvance();
    }
    onUpdateSave(nextSave);
    onDayResolved?.(currentEvent.dayLabel, outcome, nextSave);
  };

  const handleAdvanceDay = () => {
    sfx.playDayAdvance();
    const nextPending = events.findIndex((e, idx) => idx > activeIdx && !e.outcome);
    if (nextPending >= 0) {
      setActiveIdx(nextPending);
      return;
    }
    if (activeIdx < events.length - 1) {
      setActiveIdx(activeIdx + 1);
      return;
    }
    onClose();
  };

  if (!currentEvent) {
    return null;
  }

  const catMeta = CATEGORY_META[currentEvent.category];
  const outcome = currentEvent.outcome;
  const deltas = outcome ? formatDeltaItems(outcome) : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-[#111922] border border-slate-700 rounded-xl max-w-2xl w-full max-h-[94dvh] overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5 my-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <CalendarDays className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">
                สัปดาห์ที่ {save.week}/{save.totalWeeksInSeason} · ดำเนินการแล้ว{' '}
                <strong className="font-mono-num text-white">
                  {resolvedCount}/{events.length}
                </strong>{' '}
                วัน
              </span>
            </div>
            <h3 className="text-base sm:text-xl font-bold text-white">ชีวิตประจำวันนอกสนาม</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#18222D] hover:bg-[#223040] border border-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Day Stepper Strip (horizontally scrollable on very narrow screens, grid on sm+) */}
        <div className="flex overflow-x-auto sm:grid sm:grid-cols-5 gap-2 pb-1 sm:pb-0">
          {events.map((ev, idx) => {
            const done = Boolean(ev.outcome);
            const isCurrent = idx === activeIdx;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  sfx.playTap();
                  setActiveIdx(idx);
                }}
                className={`min-h-[44px] min-w-[82px] sm:min-w-0 px-2.5 py-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                  isCurrent
                    ? 'bg-emerald-500/15 border-emerald-400 text-white font-semibold'
                    : done
                    ? 'bg-[#0E151D] border-slate-700 text-emerald-400'
                    : 'bg-[#0E151D] border-slate-800 text-slate-400 hover:border-slate-600'
                }`}
              >
                {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                <span className="truncate">{ev.dayLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Active Day Event Card */}
        <div className="bg-[#16202A] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-3.5">
          <OffPitchSceneArt
            category={currentEvent.category}
            sceneVariant={currentEvent.sceneVariant}
            className="h-28 sm:h-32 rounded-xl"
          />

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className={`inline-flex items-center gap-1.5 font-semibold ${catMeta.accentClass}`}>
              {catMeta.icon}
              {catMeta.label}
            </span>
            <span className="font-mono-num text-slate-400">
              {currentEvent.dayLabel} ({activeIdx + 1}/{events.length})
            </span>
          </div>

          <div className="space-y-1.5">
            <h4 className="text-base sm:text-lg font-bold text-white leading-snug">{currentEvent.title}</h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{currentEvent.description}</p>
          </div>

          {/* Decision Options or Instant Outcome Summary */}
          {!outcome ? (
            <div className="space-y-2.5 pt-1">
              {currentEvent.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectOption(opt.id)}
                  className="w-full text-left min-h-[56px] p-3.5 sm:p-4 rounded-lg bg-[#0E151D] hover:bg-emerald-500/15 active:scale-[0.99] border border-slate-700 hover:border-emerald-400 transition-all space-y-1.5 cursor-pointer"
                >
                  <div className="text-sm font-semibold text-white leading-snug">{opt.label}</div>
                  <div className="text-xs text-slate-400 leading-relaxed">{opt.effectHint}</div>
                </button>
              ))}
            </div>
          ) : (
            <motion.div
              key={`${currentEvent.id}_outcome`}
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 26 }}
              className={`bg-[#0E151D] rounded-lg p-4 space-y-3 border ${
                outcome.triggeredRisk ? 'border-rose-500/60' : 'border-emerald-500/50'
              }`}
            >
              {outcome.triggeredRisk && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-400">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>เกิดเหตุไม่คาดคิดระหว่างวัน!</span>
                </div>
              )}
              <div className="text-xs text-slate-400">
                สิ่งที่คุณเลือก: <strong className="text-white">{outcome.chosenLabel}</strong>
              </div>
              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  outcome.triggeredRisk ? 'text-rose-200' : 'text-emerald-200'
                }`}
              >
                {outcome.summaryText}
              </p>

              {deltas.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {deltas.map((d, idx) => (
                    <motion.div
                      key={d.label}
                      initial={{ opacity: 0, scale: 0.88, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: Math.min(0.24, idx * 0.04), type: 'spring', stiffness: 420, damping: 24 }}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#16202A] border border-slate-800 text-xs"
                    >
                      <span className="text-slate-400 truncate">{d.label}</span>
                      <span
                        className={`font-mono-num font-bold shrink-0 ${
                          d.positive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {d.value}
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400 font-mono-num">
            <span>ขวัญ {save.player.morale}%</span>
            <span>·</span>
            <span>ล้า {save.player.fatigue}%</span>
            <span>·</span>
            <span>เพื่อน {save.player.teammateRelation ?? 75}</span>
            <span>·</span>
            <span>ชื่อเสียง {save.player.reputation ?? 40}</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto sm:ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-medium text-slate-300 cursor-pointer whitespace-nowrap"
            >
              ปิดไว้ก่อน
            </button>
            {outcome && (
              <button
                type="button"
                onClick={handleAdvanceDay}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
              >
                {allDone && activeIdx === events.length - 1 ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    พร้อมลงแข่ง
                  </>
                ) : (
                  <>
                    <span>ดำเนินวันต่อไป</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
