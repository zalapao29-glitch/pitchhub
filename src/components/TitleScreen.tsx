import React, { useEffect, useRef, useState } from 'react';
import { Crown, Upload, Play, PlusCircle, Trophy } from 'lucide-react';
import stadiumBackdropUrl from '../assets/images/stadium_title_backdrop_1796382359305.jpg';
import { CareerSave } from '../types/game';
import { getClubById, getLeagueById } from '../data/worldData';
import { loadHallOfFame } from '../utils/engine';
import { sfx } from '../utils/audio';
import { AudioControlButton } from './AudioControlButton';
import { StadiumHeroBackdrop } from './CareerMatchdayWidgets';
import { HallOfFameModal } from './HallOfFameModal';

interface TitleScreenProps {
  existingSave: CareerSave | null;
  onStartNew: () => void;
  onContinue: () => void;
  onImportSave: (save: CareerSave) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  existingSave,
  onStartNew,
  onContinue,
  onImportSave,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showHallOfFame, setShowHallOfFame] = useState(false);
  const [hallOfFameEntries] = useState(() => loadHallOfFame());

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (showHallOfFame) {
        if (e.key === 'Escape') setShowHallOfFame(false);
        return;
      }
      if (e.key === 'Enter') {
        if (existingSave) onContinue();
        else onStartNew();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [existingSave, onContinue, onStartNew, showHallOfFame]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as CareerSave;
        if (parsed && parsed.player && parsed.contract) {
          onImportSave(parsed);
        }
      } catch {
        // Invalid JSON ignored quietly
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0B1117] flex flex-col justify-between">
      {/* Stadium Key Art Backdrop (SVG base + bundled image overlay) */}
      <div className="absolute inset-0">
        <StadiumHeroBackdrop homeColor="#10B981" awayColor="#38BDF8" />
        <img
          src={stadiumBackdropUrl}
          alt="Stadium Floodlights"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="relative h-full w-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1117] via-[#0B1117]/80 to-[#0B1117]/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1117] via-transparent to-[#0B1117]/40" />
      </div>

      {/* Top-right Audio Controller */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-8 z-30">
        <AudioControlButton />
      </div>

      {/* Main Hero Content aligned over calm left negative space */}
      <main className="relative z-10 flex-1 flex items-center px-4 sm:px-12 lg:px-20 py-8 sm:py-12">
        <div className="max-w-xl w-full space-y-6 sm:space-y-8">
          {/* Bespoke SVG Title Lockup */}
          <div className="space-y-3 sm:space-y-4">
            <svg
              viewBox="0 0 380 86"
              className="w-full max-w-[300px] sm:max-w-[360px] h-auto"
              aria-label="PitchPro Career"
            >
              <g>
                <rect x="0" y="10" width="6" height="62" rx="2" fill="#10B981" />
                <text
                  x="20"
                  y="44"
                  fill="#F8FAFC"
                  fontFamily="Barlow Condensed, sans-serif"
                  fontWeight="800"
                  fontSize="44"
                  letterSpacing="2"
                >
                  PITCHPRO
                </text>
                <text
                  x="21"
                  y="71"
                  fill="#94A3B8"
                  fontFamily="Barlow Condensed, sans-serif"
                  fontWeight="700"
                  fontSize="22"
                  letterSpacing="6"
                >
                  FOOTBALL CAREER SIM
                </text>
              </g>
            </svg>

            <h1 className="text-xl sm:text-3xl font-semibold text-slate-100 leading-snug text-balance">
              ปั้นเส้นทางค้าแข้งจากดาวรุ่งสู่ตำนานลูกหนังโลก
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg">
              ออกแบบนักเตะและอวตารของคุณเอง ฝึกซ้อมไต่ระดับ ลงสนามจำลองแมตช์จริง
              และย้ายทีมข้ามทวีปภายใต้กติกาโควตาต่างชาติและใบอนุญาตทำงานระดับโลก
            </p>
          </div>

          {/* Continue Save Card if present */}
          {existingSave && (
            <div className="bg-[#131C24]/90 border border-slate-700/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="text-xs text-emerald-400 font-medium">
                  เซฟล่าสุด · ฤดูกาลที่ {existingSave.season} สัปดาห์ที่ {existingSave.week}
                </div>
                <div className="text-base font-semibold text-white truncate">
                  {existingSave.player.name} ({existingSave.player.primaryPos}) · OVR{' '}
                  <span className="font-mono-num text-emerald-400">{existingSave.player.ovr}</span>
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {getClubById(existingSave.contract.clubId).name} ·{' '}
                  {getLeagueById(existingSave.contract.leagueId).name}
                </div>
              </div>
              <button
                onClick={() => {
                  sfx.playTap();
                  onContinue();
                }}
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-semibold text-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                เล่นต่อทันที
              </button>
            </div>
          )}

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <button
              onClick={() => {
                sfx.playTap();
                onStartNew();
              }}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-semibold text-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              สร้างนักเตะ &amp; เริ่มอาชีพใหม่
            </button>

            <button
              onClick={() => {
                sfx.playTap();
                setShowHallOfFame(true);
              }}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#1A160B] hover:bg-[#26200F] active:scale-[0.99] border border-amber-400/50 text-amber-300 font-semibold text-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Crown className="w-4 h-4" />
              หอเกียรติยศ ({hallOfFameEntries.length})
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] active:scale-[0.99] border border-slate-700 text-slate-200 font-medium text-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              นำเข้าเซฟ (JSON)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Flat Single Control-Hint Line */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              6 ทวีป · 25 ลีกทั่วโลก
            </span>
            <span aria-hidden="true">·</span>
            <span>บันทึกเซฟอัตโนมัติ</span>
          </div>
        </div>
      </main>

      {showHallOfFame && (
        <HallOfFameModal
          entries={hallOfFameEntries}
          onClose={() => setShowHallOfFame(false)}
        />
      )}
    </div>
  );
};
