import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Crown, Megaphone, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Club, PendingCaptaincyEvent } from '../types/game';
import { ClubBadge } from './ClubBadge';
import { CaptainArmbandBadge } from './PlayerCard';

interface CaptaincyAppointmentModalProps {
  event: PendingCaptaincyEvent;
  club: Club;
  playerName: string;
  onAccept: (style: 'proud' | 'humble') => void;
}

export const CaptaincyAppointmentModal: React.FC<CaptaincyAppointmentModalProps> = ({
  event,
  club,
  playerName,
  onAccept,
}) => {
  return (
    <div className="fixed inset-0 z-[72] bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 pb-safe">
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="relative overflow-hidden w-full max-w-xl rounded-2xl border-2 border-amber-300/80 bg-gradient-to-br from-[#281D08] via-[#131A22] to-[#0B1117] p-5 sm:p-6 shadow-[0_24px_70px_rgba(245,158,11,0.28)] space-y-5 max-h-[92dvh] overflow-y-auto"
      >
        {/* Subtle Gold Specular Glow */}
        <div
          className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full opacity-25 blur-3xl bg-amber-400"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between gap-3 border-b border-amber-400/25 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <ClubBadge club={club} size={46} />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>ประกาศสำคัญจากผู้จัดการทีม</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white leading-tight truncate mt-0.5">
                แต่งตั้ง &quot;กัปตันทีม (Club Captain)&quot;
              </h2>
            </div>
          </div>
          <CaptainArmbandBadge size={42} />
        </div>

        {/* Manager Speech */}
        <div className="relative z-10 rounded-xl bg-[#0B1219]/90 border border-amber-400/35 p-4 space-y-2">
          <div className="text-[11px] font-bold text-amber-300">
            สารแต่งตั้งอย่างเป็นทางการ · {club.name} (ฤดูกาลที่ {event.season})
          </div>
          <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
            {event.managerMessage}
          </p>
        </div>

        {/* Qualifying Achievements */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-xl bg-[#0D161F] border border-emerald-500/35 p-3 space-y-1">
            <div className="flex items-center justify-between text-emerald-300 font-bold">
              <span>ความภักดีสโมสร</span>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            </div>
            <div className="font-mono-num text-sm font-black text-white">
              {event.seasonsAtClub} ฤดูกาล+
            </div>
          </div>
          <div className="rounded-xl bg-[#0D161F] border border-emerald-500/35 p-3 space-y-1">
            <div className="flex items-center justify-between text-emerald-300 font-bold">
              <span>เพื่อนร่วมทีม</span>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            </div>
            <div className="font-mono-num text-sm font-black text-white">
              {event.teammateRelationAtAppointment} / 100
            </div>
          </div>
          <div className="rounded-xl bg-[#0D161F] border border-emerald-500/35 p-3 space-y-1">
            <div className="flex items-center justify-between text-emerald-300 font-bold">
              <span>แกนหลักสโมสร</span>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            </div>
            <div className="font-mono-num text-sm font-black text-white">
              OVR {event.ovrAtAppointment} · ชื่อเสียง {event.reputationAtAppointment}
            </div>
          </div>
        </div>

        {/* Unlocked Captain Perks */}
        <div className="relative z-10 rounded-xl bg-amber-950/25 border border-amber-400/40 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300 uppercase tracking-wide">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>สิทธิพิเศษปลอกแขนกัปตัน (ตัว C สีทอง)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg bg-[#0A1016]/80 border border-slate-800 p-2.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                เคมีทีม +5%
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                เพิ่มโอกาสทำจังหวะสำคัญสำเร็จในทุกแมตช์ของสโมสร
              </p>
            </div>
            <div className="rounded-lg bg-[#0A1016]/80 border border-slate-800 p-2.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-bold text-sky-300">
                <Users className="w-3.5 h-3.5 shrink-0" />
                เพื่อนร่วมทีม +10%
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                เสริมพลังความสัมพันธ์และสปิริตในห้องแต่งตัวถาวร
              </p>
            </div>
            <div className="rounded-lg bg-[#0A1016]/80 border border-slate-800 p-2.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                <Megaphone className="w-3.5 h-3.5 shrink-0" />
                Captain&apos;s Shout
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                กดปลุกใจทั้งทีมในสนาม 2D (1 ครั้ง/นัด) ดุดัน +9% นาน 15 นาที
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Acceptance Choices */}
        <div className="relative z-10 space-y-2.5">
          <div className="text-xs font-bold text-slate-300">
            คำกล่าวรับตำแหน่งของ {playerName}:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onAccept('proud')}
              className="min-h-[54px] text-left rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 p-3.5 transition-all cursor-pointer shadow-lg space-y-0.5"
            >
              <div className="text-sm font-black">รับปลอกแขนอย่างภาคภูมิใจ</div>
              <div className="text-[11px] font-bold text-slate-900/85 font-mono-num">
                ขวัญ +8 · ชื่อเสียง +5 · ผจก. +5 · เพื่อน +4
              </div>
            </button>
            <button
              type="button"
              onClick={() => onAccept('humble')}
              className="min-h-[54px] text-left rounded-xl bg-[#13202D] hover:bg-[#192A3B] border border-amber-400/60 hover:border-amber-300 text-white p-3.5 transition-all cursor-pointer space-y-0.5"
            >
              <div className="text-sm font-extrabold text-amber-200">
                น้อมรับและสู้เพื่อเพื่อนร่วมทีม
              </div>
              <div className="text-[11px] font-semibold text-slate-300 font-mono-num">
                เพื่อน +6 · ขวัญ +6 · ผจก. +5 · ชื่อเสียง +3
              </div>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
