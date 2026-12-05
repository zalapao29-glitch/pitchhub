import React, { useEffect, useRef, useState } from 'react';
import { Music, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { AudioStateSnapshot, BgmMode, sfx } from '../utils/audio';

interface AudioControlButtonProps {
  compact?: boolean;
  align?: 'right' | 'left';
  className?: string;
}

const MODE_LABELS: Record<BgmMode, string> = {
  none: 'ปิดอยู่',
  ambient: 'Sports Broadcast (120 BPM)',
  matchday: 'Stadium Rock & กองเชียร์',
  key_moment: 'Key Moment (เร่งจังหวะ)',
};

export const AudioControlButton: React.FC<AudioControlButtonProps> = ({
  compact = false,
  align = 'right',
  className = '',
}) => {
  const [audioState, setAudioState] = useState<AudioStateSnapshot>(() => sfx.getSnapshot());
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsubscribe = sfx.subscribe(() => {
      setAudioState(sfx.getSnapshot());
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const anyActive = audioState.bgmEnabled || audioState.sfxEnabled;
  const bgmPct = Math.round(audioState.bgmVolume * 100);
  const sfxPct = Math.round(audioState.sfxVolume * 100);
  const modeText = !audioState.bgmEnabled
    ? 'ปิด'
    : audioState.bgmMode === 'matchday' && audioState.lateGame
    ? 'Stadium Rock (นาทีท้าย!)'
    : MODE_LABELS[audioState.bgmMode];

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          sfx.unlock();
          if (audioState.sfxEnabled) sfx.playTap();
          setOpen((prev) => !prev);
        }}
        title={anyActive ? 'ตั้งค่าเสียง BGM & SFX' : 'เสียงถูกปิดอยู่ (คลิกเพื่อตั้งค่า)'}
        aria-label="ควบคุมระบบเสียง"
        aria-expanded={open}
        aria-pressed={anyActive}
        className={`min-h-[44px] ${
          compact ? 'min-w-[44px] px-2.5' : 'px-2.5 sm:px-3'
        } flex items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
          !anyActive
            ? 'bg-[#16202A] hover:bg-[#1E2B38] border-slate-700 text-slate-400'
            : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/45 text-emerald-200'
        }`}
      >
        {!anyActive ? (
          <VolumeX className="w-4 h-4 shrink-0" />
        ) : (
          <Volume2 className="w-4 h-4 shrink-0 text-emerald-400" />
        )}
        {!compact && (
          <span className="hidden sm:inline">{!anyActive ? 'ปิดเสียง' : 'เสียง'}</span>
        )}
      </button>

      {open && (
        <div
          className={`absolute top-full mt-2 ${
            align === 'right' ? 'right-0' : 'left-0'
          } w-72 rounded-xl bg-[#0E151D]/98 backdrop-blur-md border border-slate-700/90 shadow-[0_18px_40px_rgba(0,0,0,0.65)] p-3.5 space-y-3.5 z-50 text-left`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
              <span>ควบคุมเสียง (Web Audio)</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextMuted = anyActive;
                sfx.muted = nextMuted;
                if (!nextMuted) sfx.playTap();
              }}
              className="px-2 py-1 rounded-md bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-[11px] font-medium text-slate-200 cursor-pointer transition-colors"
            >
              {anyActive ? 'ปิดทั้งหมด' : 'เปิดทั้งหมด'}
            </button>
          </div>

          {/* BGM Control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <Music className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>เพลงประกอบ (BGM)</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  โหมด: {modeText}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !audioState.bgmEnabled;
                  sfx.setBgmEnabled(next);
                  if (audioState.sfxEnabled) sfx.playTap();
                }}
                aria-pressed={audioState.bgmEnabled}
                className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                  audioState.bgmEnabled
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#16202A] border-slate-700 text-slate-400'
                }`}
              >
                {audioState.bgmEnabled ? 'เปิดอยู่' : 'ปิด'}
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={100}
                value={audioState.bgmEnabled ? bgmPct : 0}
                aria-label="ระดับเสียงเพลงประกอบ BGM"
                onChange={(e) => sfx.setBgmVolume(Number(e.target.value) / 100)}
                className="flex-1 h-1.5 accent-emerald-500 cursor-pointer"
              />
              <span className="font-mono-num text-[11px] text-slate-300 w-9 text-right">
                {audioState.bgmEnabled ? `${bgmPct}%` : '0%'}
              </span>
            </div>
          </div>

          {/* SFX Control */}
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>เสียงเอฟเฟกต์ (SFX)</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !audioState.sfxEnabled;
                  sfx.setSfxEnabled(next);
                  if (next) sfx.playTap();
                }}
                aria-pressed={audioState.sfxEnabled}
                className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                  audioState.sfxEnabled
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#16202A] border-slate-700 text-slate-400'
                }`}
              >
                {audioState.sfxEnabled ? 'เปิดอยู่' : 'ปิด'}
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={100}
                value={audioState.sfxEnabled ? sfxPct : 0}
                aria-label="ระดับเสียงเอฟเฟกต์ SFX"
                onChange={(e) => sfx.setSfxVolume(Number(e.target.value) / 100)}
                className="flex-1 h-1.5 accent-emerald-500 cursor-pointer"
              />
              <span className="font-mono-num text-[11px] text-slate-300 w-9 text-right">
                {audioState.sfxEnabled ? `${sfxPct}%` : '0%'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
