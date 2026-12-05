import React from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  Syringe,
  Wallet,
} from 'lucide-react';
import { InjuryTreatmentId, PendingInjuryEvent } from '../types/game';
import { MedicalBaySceneArt } from './SceneArtBanners';

interface InjuryChoiceModalProps {
  injuryEvent: PendingInjuryEvent;
  bankBalance: number;
  onSelectOption: (optionId: InjuryTreatmentId) => void;
  onClose: () => void;
}

const OPTION_ICON: Record<InjuryTreatmentId, React.ReactNode> = {
  play_through: <Syringe className="w-4 h-4 text-amber-400 shrink-0" />,
  standard_rest: <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />,
  intensive_rehab: <HeartPulse className="w-4 h-4 text-emerald-400 shrink-0" />,
};

export const InjuryChoiceModal: React.FC<InjuryChoiceModalProps> = ({
  injuryEvent,
  bankBalance,
  onSelectOption,
  onClose,
}) => {
  const outcome = injuryEvent.outcome;
  const outcomeHeadline = outcome
    ? outcome.aggravated
      ? 'อาการบาดเจ็บกำเริบหนักกว่าเดิม!'
      : outcome.chosenId === 'play_through'
      ? 'กัดฟันผ่านวิกฤต พร้อมลงช่วยทีมต่อ!'
      : outcome.chosenId === 'intensive_rehab'
      ? 'ฟื้นตัวเร็วเกินคาดด้วยทีมแพทย์เฉพาะทาง'
      : 'เข้าสู่โปรแกรมพักฟื้นตามมาตรฐานสโมสร'
    : '';

  return (
    <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="bg-[#101822] border border-rose-500/45 rounded-2xl max-w-xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-4 my-auto shadow-2xl"
      >
        {/* Medical Bay Scene Art */}
        <div className="relative rounded-xl overflow-hidden border border-rose-500/25">
          <MedicalBaySceneArt className="h-20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101822]/90 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px]">
            <span className="font-bold text-rose-300 tracking-wide uppercase">
              Club Medical &amp; Rehab Suite
            </span>
            <span className="font-mono-num text-slate-300">
              {injuryEvent.baseWeeks} wks est.
            </span>
          </div>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <HeartPulse className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="text-rose-300">รายงานทีมแพทย์ · แผนกเวชศาสตร์การกีฬา</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-300">
                {injuryEvent.source === 'training' ? 'บาดเจ็บระหว่างซ้อม' : 'บาดเจ็บหลังการแข่งขัน'}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white">
              {injuryEvent.injuryName}
            </h3>
            <div className="text-[11px] font-mono-num text-slate-400">
              ฤดูกาลที่ {injuryEvent.season} สัปดาห์ที่ {injuryEvent.week} · ประเมินพักมาตรฐาน{' '}
              {injuryEvent.baseWeeks} สัปดาห์
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10px] text-slate-400 flex items-center justify-end gap-1">
              <Wallet className="w-3 h-3 text-emerald-400" />
              <span>ยอดเงินส่วนตัว</span>
            </div>
            <div className="font-mono-num text-sm font-extrabold text-emerald-400">
              €{bankBalance.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Situation */}
        <div className="rounded-xl bg-[#0B1117] border border-slate-800 p-3.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
          {injuryEvent.description}
        </div>

        {!outcome ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>เลือกแนวทางรับมืออาการบาดเจ็บ (3 ทางเลือก)</span>
              <span className="text-[11px] font-normal text-slate-400">ตัดสินใจทันที</span>
            </div>

            <div className="space-y-2.5">
              {injuryEvent.options.map((opt) => {
                const canAfford = opt.cost === 0 || bankBalance >= opt.cost;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onSelectOption(opt.id)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-all space-y-1.5 ${
                      canAfford
                        ? 'bg-[#0D1620] hover:bg-[#142232] border-slate-700/80 hover:border-rose-400/70 cursor-pointer'
                        : 'bg-[#0A1016] border-slate-800/60 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-white">
                        {OPTION_ICON[opt.id]}
                        <span>{opt.label}</span>
                      </span>
                      <span
                        className={`font-mono-num text-xs font-bold shrink-0 ${
                          opt.cost > 0
                            ? canAfford
                              ? 'text-amber-300'
                              : 'text-rose-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {opt.cost > 0 ? `€${opt.cost.toLocaleString()}` : 'ฟรี'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{opt.subtitle}</p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] font-mono-num">
                      <span
                        className={
                          opt.setbackChance > 0
                            ? 'text-amber-300 font-semibold'
                            : 'text-emerald-300 font-semibold'
                        }
                      >
                        {opt.effectHint}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className={opt.fatigueDelta <= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                        ล้า {opt.fatigueDelta > 0 ? `+${opt.fatigueDelta}%` : `${opt.fatigueDelta}%`}
                      </span>
                      {opt.managerDelta !== 0 && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="text-sky-300">ผจก. +{opt.managerDelta}</span>
                        </>
                      )}
                      {!canAfford && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="text-rose-400 font-sans font-semibold">เงินไม่พอ</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div
              className={`rounded-xl border p-3.5 sm:p-4 space-y-2 ${
                outcome.aggravated
                  ? 'bg-rose-950/45 border-rose-500/60'
                  : 'bg-emerald-950/35 border-emerald-500/50'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-extrabold">
                {outcome.aggravated ? (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span className={outcome.aggravated ? 'text-rose-300' : 'text-emerald-300'}>
                  {outcomeHeadline}
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{outcome.summaryText}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded-xl bg-[#0B1117] border border-slate-800 px-3 py-2">
                <div className="text-[10px] text-slate-400">พักรักษาตัว</div>
                <div
                  className={`font-mono-num font-bold mt-0.5 ${
                    outcome.finalInjuryWeeks === 0 ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {outcome.finalInjuryWeeks === 0
                    ? 'พร้อมลงเล่น'
                    : `${outcome.finalInjuryWeeks} สัปดาห์`}
                </div>
              </div>
              <div className="rounded-xl bg-[#0B1117] border border-slate-800 px-3 py-2">
                <div className="text-[10px] text-slate-400">ความล้า</div>
                <div
                  className={`font-mono-num font-bold mt-0.5 ${
                    outcome.fatigueDelta <= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {outcome.fatigueDelta > 0 ? `+${outcome.fatigueDelta}%` : `${outcome.fatigueDelta}%`}
                </div>
              </div>
              <div className="rounded-xl bg-[#0B1117] border border-slate-800 px-3 py-2">
                <div className="text-[10px] text-slate-400">ขวัญกำลังใจ</div>
                <div
                  className={`font-mono-num font-bold mt-0.5 ${
                    outcome.moraleDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {outcome.moraleDelta > 0 ? `+${outcome.moraleDelta}` : outcome.moraleDelta}
                </div>
              </div>
              <div className="rounded-xl bg-[#0B1117] border border-slate-800 px-3 py-2">
                <div className="text-[10px] text-slate-400">ผจก. / ค่าใช้จ่าย</div>
                <div className="font-mono-num font-bold text-sky-300 mt-0.5">
                  {outcome.managerDelta > 0 ? `+${outcome.managerDelta}` : '0'} ·{' '}
                  {outcome.costPaid > 0 ? `-€${outcome.costPaid.toLocaleString()}` : 'ฟรี'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 font-extrabold text-sm transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>ยืนยันผลการรักษา</span>
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};
