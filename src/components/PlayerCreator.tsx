import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Dices, ShieldCheck, Shuffle } from 'lucide-react';
import { CONTINENTS, COUNTRIES, POSITIONS, getCountryByCode } from '../data/worldData';
import {
  AvatarConfig,
  Continent,
  EyebrowStyle,
  EyeStyle,
  FaceShape,
  FacialHairStyle,
  HairStyle,
  KitPattern,
  PlayerStats,
  Position,
} from '../types/game';
import {
  calculateOvr,
  generateRandomBaseStats,
  generateRandomNameByNationality,
  getDefaultSquadNumberForPosition,
  pickStarterClub,
} from '../utils/engine';
import { sfx } from '../utils/audio';
import { AudioControlButton } from './AudioControlButton';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';

interface PlayerCreatorProps {
  onBack: () => void;
  onComplete: (data: {
    name: string;
    age: number;
    nationalityCode: string;
    primaryPos: Position;
    secondaryPos: Position | null;
    avatar: AvatarConfig;
    stats: PlayerStats;
    starterClubId?: string;
  }) => void;
}

const SKIN_TONES = ['#F7D7C4', '#E6B89C', '#D29A74', '#B57B56', '#8D5534', '#5A3621'];
const HAIR_COLORS = ['#18181B', '#3F2E21', '#784F2A', '#D4A754', '#9A3412', '#CBD5E1'];
const KIT_COLORS = ['#10B981', '#2563EB', '#DC2626', '#F59E0B', '#F8FAFC', '#111827', '#7C3AED'];

const FACE_SHAPES: { id: FaceShape; label: string }[] = [
  { id: 'oval', label: 'รูปไข่' },
  { id: 'square', label: 'ทรงเหลี่ยม' },
  { id: 'round', label: 'หน้ากลม' },
  { id: 'angular', label: 'กรามคม' },
];

const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'fade', label: 'อันเดอร์คัตเฟด' },
  { id: 'short', label: 'สั้นคลาสสิก' },
  { id: 'sidepart', label: 'แสกข้าง' },
  { id: 'curly', label: 'หยิกฟู' },
  { id: 'long', label: 'ผมยาว' },
  { id: 'mohawk', label: 'โมฮอว์ก' },
  { id: 'buzz', label: 'สกินเฮด' },
  { id: 'bald', label: 'โกนเกลี้ยง' },
];

const EYEBROWS: { id: EyebrowStyle; label: string }[] = [
  { id: 'natural', label: 'ธรรมชาติ' },
  { id: 'thick', label: 'คิ้วเข้ม' },
  { id: 'arched', label: 'คิ้วโก่ง' },
  { id: 'sharp', label: 'เฉียงดุดัน' },
];

const EYES: { id: EyeStyle; label: string }[] = [
  { id: 'focused', label: 'มุ่งมั่น' },
  { id: 'calm', label: 'สุขุม' },
  { id: 'intense', label: 'ดุดัน' },
  { id: 'wide', label: 'ตาโต' },
];

const FACIAL_HAIR: { id: FacialHairStyle; label: string }[] = [
  { id: 'none', label: 'เกลี้ยงเกลา' },
  { id: 'stubble', label: 'ไรเครา' },
  { id: 'mustache', label: 'หนวด' },
  { id: 'goatee', label: 'เคราแพะ' },
  { id: 'fullbeard', label: 'เคราเต็ม' },
];

const KIT_PATTERNS: { id: KitPattern; label: string }[] = [
  { id: 'solid', label: 'สีล้วน' },
  { id: 'stripes', label: 'ลายทางตั้ง' },
  { id: 'hoops', label: 'ลายขวาง' },
  { id: 'sash', label: 'คาดเฉียง' },
  { id: 'halves', label: 'แบ่งครึ่ง' },
  { id: 'checkered', label: 'ลายหมากรุก' },
  { id: 'camo', label: 'ลายตารางพราง' },
  { id: 'raglan', label: 'แขนคนละสี' },
  { id: 'chevron', label: 'ลายตัววี' },
  { id: 'side_stripes', label: 'แถบข้างลำตัว' },
  { id: 'gradient', label: 'ลายไล่เฉดสี' },
];

export const PlayerCreator: React.FC<PlayerCreatorProps> = ({ onBack, onComplete }) => {
  const [name, setName] = useState(() => generateRandomNameByNationality('THA'));
  const [hasCustomTypedName, setHasCustomTypedName] = useState(false);
  const [age, setAge] = useState(18);
  const [selectedContinent, setSelectedContinent] = useState<Continent>('Asia');
  const [nationalityCode, setNationalityCode] = useState('THA');
  const [primaryPos, setPrimaryPos] = useState<Position>('ST');
  const [secondaryPos, setSecondaryPos] = useState<Position | null>('LW');

  const [avatar, setAvatar] = useState<AvatarConfig>({
    skinTone: SKIN_TONES[1],
    faceShape: 'oval',
    hairStyle: 'fade',
    hairColor: HAIR_COLORS[0],
    eyebrows: 'natural',
    eyes: 'focused',
    facialHair: 'none',
    kitPattern: 'sash',
    kitPrimary: '#10B981',
    kitSecondary: '#FFFFFF',
    squadNumber: 9,
  });

  const [activeSection, setActiveSection] = useState<'profile' | 'face' | 'kit'>('profile');

  const [stats, setStats] = useState<PlayerStats>(() => generateRandomBaseStats('ST', 18));
  const ovr = useMemo(() => calculateOvr(stats, primaryPos), [stats, primaryPos]);
  const country = getCountryByCode(nationalityCode);
  const [starter, setStarter] = useState(() => pickStarterClub('THA', 65));

  const continentCountries = useMemo(
    () => COUNTRIES.filter((c) => c.continent === selectedContinent),
    [selectedContinent]
  );

  const handleRandomizeStats = () => {
    sfx.playTap();
    setStats(generateRandomBaseStats(primaryPos, age));
  };

  const handleRandomizeName = () => {
    sfx.playTap();
    setName(generateRandomNameByNationality(nationalityCode, name));
    setHasCustomTypedName(false);
  };

  const handleSelectNationality = (nextCode: string) => {
    setNationalityCode(nextCode);
    setStarter(pickStarterClub(nextCode, ovr));
    if (!hasCustomTypedName) {
      setName(generateRandomNameByNationality(nextCode));
    }
  };

  const handleRandomizeStarterClub = () => {
    sfx.playTap();
    setStarter((prev) => pickStarterClub(nationalityCode, ovr, prev.club.id));
  };

  const handleRandomizeAvatar = () => {
    sfx.playTap();
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    setAvatar((prev) => ({
      skinTone: pick(SKIN_TONES),
      faceShape: pick(FACE_SHAPES).id,
      hairStyle: pick(HAIR_STYLES).id,
      hairColor: pick(HAIR_COLORS),
      eyebrows: pick(EYEBROWS).id,
      eyes: pick(EYES).id,
      facialHair: pick(FACIAL_HAIR).id,
      kitPattern: pick(KIT_PATTERNS).id,
      kitPrimary: pick(KIT_COLORS),
      kitSecondary: pick(KIT_COLORS),
      squadNumber: prev.squadNumber,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || generateRandomNameByNationality(nationalityCode);
    sfx.playSign();
    onComplete({
      name: cleanName,
      age,
      nationalityCode,
      primaryPos,
      secondaryPos: secondaryPos === primaryPos ? null : secondaryPos,
      avatar: {
        ...avatar,
        kitPrimary: starter.club.primaryColor,
        kitSecondary: starter.club.secondaryColor,
        kitPattern: starter.club.kitPattern,
      },
      stats,
      starterClubId: starter.club.id,
    });
  };

  return (
    <div className="min-h-screen bg-[#0B1117] text-slate-100 flex flex-col">
      {/* Compact Header */}
      <header className="sticky top-0 z-20 bg-[#0B1117]/95 backdrop-blur-sm border-b border-slate-800 px-3 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            sfx.playTap();
            onBack();
          }}
          className="min-h-[44px] px-2 inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>กลับ</span>
          <span className="hidden sm:inline">หน้าหลัก</span>
        </button>
        <div className="text-sm sm:text-lg font-bold tracking-tight text-white truncate">
          สร้างนักเตะใหม่
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRandomizeAvatar}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#16202A] hover:bg-[#1E2B38] border border-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            สุ่มหน้าตา
          </button>
          <AudioControlButton compact />
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-8 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start"
      >
        {/* Left Preview Column (Compact horizontal card on mobile, sticky vertical sidebar on desktop) */}
        <div className="lg:col-span-4 bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-4 sm:space-y-5 lg:sticky lg:top-20">
          <div className="flex flex-row lg:flex-col items-center lg:text-center gap-4 lg:gap-3">
            <div className="shrink-0">
              <div className="lg:hidden">
                <PlayerAvatar avatar={avatar} size={108} className="shadow-lg" />
              </div>
              <div className="hidden lg:block">
                <PlayerAvatar avatar={avatar} size={196} className="shadow-lg" />
              </div>
            </div>
            <div className="min-w-0 flex-1 lg:w-full">
              <div className="text-lg sm:text-xl font-bold text-white truncate">
                {name.trim() || 'นักเตะใหม่'}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                {country.flag} {country.nameTh} ({country.code}) · อายุ {age} ปี · {primaryPos}
                {secondaryPos && secondaryPos !== primaryPos ? ` / ${secondaryPos}` : ''}
              </div>
              <div className="mt-2 flex items-center lg:justify-center gap-2 text-xs">
                <span className="text-slate-400">OVR</span>
                <span className="font-mono-num text-xl font-bold text-emerald-400">{ovr}</span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-300 truncate">{starter.club.name}</span>
              </div>
            </div>
          </div>

          {/* Attribute Mini Grid + Randomize Stats */}
          <div className="border-t border-slate-800 pt-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-400">ค่าพลังเริ่มต้น 6 ด้าน</span>
              <button
                type="button"
                onClick={handleRandomizeStats}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#0E151D] hover:bg-[#192430] border border-slate-700 text-[11px] font-medium text-emerald-300 transition-colors cursor-pointer"
              >
                <Dices className="w-3.5 h-3.5" />
                สุ่มค่าพลัง
              </button>
            </div>
            <div className="grid grid-cols-6 lg:grid-cols-3 gap-1.5 sm:gap-2 text-center">
              {(
                [
                  ['PAC', stats.pace],
                  ['SHO', stats.shooting],
                  ['PAS', stats.passing],
                  ['DRI', stats.dribbling],
                  ['DEF', stats.defending],
                  ['PHY', stats.physical],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="bg-[#0E151D] border border-slate-800/80 rounded-lg py-2 px-1">
                  <div className="text-[10px] sm:text-[11px] text-slate-400">{label}</div>
                  <div className="font-mono-num text-xs sm:text-sm font-semibold text-white">{val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Nationality & Starter Club Preview */}
          <div className="bg-[#0E151D] border border-slate-800 rounded-lg p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                สโมสรเริ่มต้นตามสัญชาติ
              </div>
              <button
                type="button"
                onClick={handleRandomizeStarterClub}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#131C24] hover:bg-[#1A2631] border border-slate-700 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <Dices className="w-3.5 h-3.5 text-emerald-400" />
                สุ่มสโมสรเริ่มต้น
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <ClubBadge club={starter.club} size={36} />
              <div className="min-w-0">
                <div className="text-slate-100 font-bold truncate">{starter.club.name}</div>
                <div className="text-[11px] text-slate-400 truncate">
                  {starter.league.name} · Tier {starter.league.tier}
                </div>
              </div>
            </div>
            <div className="text-slate-400 leading-relaxed">
              {country.isEU
                ? 'สิทธิพิเศษพลเมือง EU: ไม่ติดโควตาต่างชาติในลีกยุโรปหลัก'
                : country.isASEAN
                ? 'สิทธิ์อาเซียน: ได้รับโควตาพิเศษในไทยลีกและเจลีก'
                : `ชื่อเสียงทีมชาติระดับ ${country.footballRank}/100 มีผลต่อการขอ Work Permit ในอังกฤษ`}
            </div>
          </div>

          <button
            type="submit"
            className="hidden lg:inline-flex w-full min-h-[48px] items-center justify-center gap-2 py-3 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            เซ็นสัญญาเริ่มต้นอาชีพ
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right Controls Column */}
        <div className="lg:col-span-8 bg-[#131C24] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-5 sm:space-y-6">
          {/* Segmented Section Tabs */}
          <div className="flex overflow-x-auto items-center gap-1 p-1 bg-[#0E151D] rounded-lg border border-slate-800">
            {(
              [
                ['profile', 'ข้อมูล & สัญชาติ'],
                ['face', 'ใบหน้า & ทรงผม'],
                ['kit', 'ชุดแข่ง & เบอร์เสื้อ'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  sfx.playTap();
                  setActiveSection(key);
                }}
                className={`flex-1 min-h-[44px] py-2 px-3 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeSection === key
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeSection === 'profile' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">ชื่อ-นามสกุล นักเตะ</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setHasCustomTypedName(e.target.value.trim().length > 0);
                      }}
                      maxLength={28}
                      placeholder="กรอกชื่อนักเตะ..."
                      className="flex-1 min-w-0 min-h-[46px] bg-[#0E151D] border border-slate-700 focus:border-emerald-500 rounded-lg px-3.5 py-2.5 text-base sm:text-sm text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleRandomizeName}
                      className="min-h-[46px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0E151D] hover:bg-[#192430] border border-slate-700 text-xs font-medium text-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Dices className="w-4 h-4" />
                      สุ่มชื่อ
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    อายุเริ่มต้น ({age} ปี)
                  </label>
                  <div className="min-h-[46px] flex items-center">
                    <input
                      type="range"
                      min={16}
                      max={23}
                      value={age}
                      onChange={(e) => {
                        const nextAge = Number(e.target.value);
                        setAge(nextAge);
                        setStats(generateRandomBaseStats(primaryPos, nextAge));
                      }}
                      className="w-full h-2 accent-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Positions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">ตำแหน่งหลัก</label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {POSITIONS.map((p) => (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => {
                          sfx.playTap();
                          setPrimaryPos(p.code);
                          if (secondaryPos === p.code) {
                            setSecondaryPos(null);
                          }
                          setStats(generateRandomBaseStats(p.code, age));
                          setAvatar((prev) => ({
                            ...prev,
                            squadNumber: getDefaultSquadNumberForPosition(p.code),
                          }));
                        }}
                        className={`min-h-[44px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          primaryPos === p.code
                            ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                            : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {p.code}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">ตำแหน่งรอง</label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {POSITIONS.slice(0, 9).map((p) => (
                      <button
                        key={p.code}
                        type="button"
                        disabled={p.code === primaryPos}
                        onClick={() => {
                          sfx.playTap();
                          setSecondaryPos(secondaryPos === p.code ? null : p.code);
                        }}
                        className={`min-h-[44px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                          secondaryPos === p.code
                            ? 'bg-amber-400 border-amber-300 text-slate-950'
                            : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {p.code}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSecondaryPos(null)}
                      className={`min-h-[44px] rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        secondaryPos === null
                          ? 'bg-slate-700 border-slate-500 text-white'
                          : 'bg-[#0E151D] border-slate-800 text-slate-400'
                      }`}
                    >
                      ไม่มี
                    </button>
                  </div>
                </div>
              </div>

              {/* Continent & Country Picker */}
              <div className="space-y-3">
                <label className="block text-xs font-medium text-slate-300">
                  เลือกทวีปและสัญชาติ (มีผลต่อโควตาต่างชาติ &amp; Work Permit)
                </label>
                <div className="flex overflow-x-auto sm:flex-wrap gap-2 pb-1 sm:pb-0">
                  {CONTINENTS.map((cont) => (
                    <button
                      key={cont.id}
                      type="button"
                      onClick={() => {
                        sfx.playTap();
                        setSelectedContinent(cont.id);
                        const first = COUNTRIES.find((c) => c.continent === cont.id);
                        if (first) handleSelectNationality(first.code);
                      }}
                      className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedContinent === cont.id
                          ? 'bg-slate-100 text-slate-950 border-white'
                          : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {cont.labelTh}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 sm:max-h-none overflow-y-auto pr-0.5">
                  {continentCountries.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        sfx.playTap();
                        handleSelectNationality(c.code);
                      }}
                      className={`min-h-[46px] flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        nationalityCode === c.code
                          ? 'bg-emerald-500/15 border-emerald-500 text-white'
                          : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="text-xs font-medium truncate">
                        {c.flag} {c.nameTh}
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400 ml-1.5 shrink-0">
                        {c.code}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'face' && (
            <div className="space-y-5">
              {/* Skin Tone */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">สีผิว</label>
                <div className="flex flex-wrap gap-2.5">
                  {SKIN_TONES.map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, skinTone: tone })}
                      aria-label={`Skin tone ${tone}`}
                      style={{ backgroundColor: tone }}
                      className={`w-11 h-11 rounded-lg border-2 transition-transform cursor-pointer ${
                        avatar.skinTone === tone ? 'border-emerald-400 scale-105' : 'border-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Face Shape */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">รูปหน้า</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {FACE_SHAPES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, faceShape: f.id })}
                      className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                        avatar.faceShape === f.id
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                          : 'bg-[#0E151D] border-slate-800 text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hair Style & Color */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">ทรงผม</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HAIR_STYLES.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, hairStyle: h.id })}
                      className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                        avatar.hairStyle === h.id
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                          : 'bg-[#0E151D] border-slate-800 text-slate-300'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">สีผม / สีหนวดเครา</label>
                <div className="flex flex-wrap gap-2.5">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, hairColor: c })}
                      aria-label={`Hair color ${c}`}
                      style={{ backgroundColor: c }}
                      className={`w-11 h-11 rounded-lg border-2 cursor-pointer ${
                        avatar.hairColor === c ? 'border-emerald-400 scale-105' : 'border-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Eyes & Eyebrows */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">ดวงตา</label>
                  <div className="grid grid-cols-2 gap-2">
                    {EYES.map((eye) => (
                      <button
                        key={eye.id}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, eyes: eye.id })}
                        className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                          avatar.eyes === eye.id
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                            : 'bg-[#0E151D] border-slate-800 text-slate-300'
                        }`}
                      >
                        {eye.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">คิ้ว</label>
                  <div className="grid grid-cols-2 gap-2">
                    {EYEBROWS.map((eb) => (
                      <button
                        key={eb.id}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, eyebrows: eb.id })}
                        className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                          avatar.eyebrows === eb.id
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                            : 'bg-[#0E151D] border-slate-800 text-slate-300'
                        }`}
                      >
                        {eb.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Facial Hair */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">หนวด / เครา</label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {FACIAL_HAIR.map((fh) => (
                    <button
                      key={fh.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, facialHair: fh.id })}
                      className={`min-h-[44px] py-2 px-2 rounded-lg text-xs font-medium border cursor-pointer ${
                        avatar.facialHair === fh.id
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                          : 'bg-[#0E151D] border-slate-800 text-slate-300'
                      }`}
                    >
                      {fh.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'kit' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">
                  ลายชุดแข่งพรีวิว ({KIT_PATTERNS.length} แบบ)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {KIT_PATTERNS.map((kp) => (
                    <button
                      key={kp.id}
                      type="button"
                      onClick={() => {
                        sfx.playTap();
                        setAvatar({ ...avatar, kitPattern: kp.id });
                      }}
                      className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                        avatar.kitPattern === kp.id
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                          : 'bg-[#0E151D] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {kp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">สีหลักชุดแข่ง</label>
                  <div className="flex flex-wrap gap-2.5">
                    {KIT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, kitPrimary: c })}
                        style={{ backgroundColor: c }}
                        className={`w-11 h-11 rounded-lg border-2 cursor-pointer ${
                          avatar.kitPrimary === c ? 'border-emerald-400 scale-105' : 'border-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">สีรอง / ลายชุดแข่ง</label>
                  <div className="flex flex-wrap gap-2.5">
                    {KIT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, kitSecondary: c })}
                        style={{ backgroundColor: c }}
                        className={`w-11 h-11 rounded-lg border-2 cursor-pointer ${
                          avatar.kitSecondary === c ? 'border-emerald-400 scale-105' : 'border-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">
                  หมายเลขเสื้อ ({avatar.squadNumber})
                </label>
                <div className="flex items-center gap-4 min-h-[44px]">
                  <input
                    type="range"
                    min={1}
                    max={99}
                    value={avatar.squadNumber}
                    onChange={(e) => setAvatar({ ...avatar, squadNumber: Number(e.target.value) })}
                    className="flex-1 h-2 accent-emerald-500 cursor-pointer"
                  />
                  <span className="font-mono-num text-lg font-bold text-white w-10 text-right">
                    #{avatar.squadNumber}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Mobile Primary CTA placed cleanly at bottom of form (unaffected by keyboard) */}
          <div className="pt-2 border-t border-slate-800 lg:hidden">
            <button
              type="submit"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-sm transition-all cursor-pointer"
            >
              เซ็นสัญญาเริ่มต้นอาชีพ
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
