import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  FastForward,
  Lock,
  Megaphone,
  Pause,
  Play,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import {
  CareerSave,
  FormationType,
  HalfTimeTacticId,
  InteractiveMatchSummary,
  LiveMatchPlan,
  LiveMatchTactics,
  ManagerInstruction,
  ManagerInstructionId,
  MatchDecisionCategory,
  MatchDecisionOutcome,
  MatchDecisionPrompt,
  MatchEvent,
  MatchRosterPlayer,
  MatchTeamRoster,
  Position,
  SubbedOffReason,
  TacticalStyle,
  TouchlinePitchBehavior,
} from '../types/game';
import { sfx } from '../utils/audio';
import {
  AI_TACTICS_DISPLAY_LABELS,
  AiManagerTacticalPlan,
  FORMATION_SLOTS,
  HALF_TIME_TACTIC_META,
  TACTICS_META,
  buildMatchTeamRoster,
  evaluateAiManagerLiveTactics,
  evaluateDecisionOptionProb,
  evaluateManagerInstructionProgress,
  getAttackDirection,
  getDynamicTouchlineInstruction,
  getEffectiveMatchPosition,
  getEffectivePlayerStats,
  getTargetGoalCoords,
  isShotCoordinateRealistic,
  isUserPlayerRedCardEvent,
  resolveMatchDecision,
  resolvePlayerSlotInFormation,
} from '../utils/engine';
import { AudioControlButton } from './AudioControlButton';
import { ClubBadge } from './ClubBadge';
import { CaptainArmbandBadge } from './PlayerCard';
import { EuropeanNightBanner, PreMatchAtmosphereBanner } from './SceneArtBanners';

interface LiveMatchModalProps {
  save: CareerSave;
  plan: LiveMatchPlan;
  onComplete: (summary: InteractiveMatchSummary) => void;
}

type MatchPhase =
  | 'playing'
  | 'halftime'
  | 'staging'
  | 'decision'
  | 'animating_outcome'
  | 'outcome'
  | 'fulltime';
type SpeedOption = 1 | 2 | 4;

interface PitchPlayer {
  id: string;
  playerId: string;
  playerName: string;
  side: 'user' | 'opp';
  jersey: number;
  isUser: boolean;
  pos: Position;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  smoothTx: number;
  smoothTy: number;
  wanderSeed: number;
  role: 'gk' | 'def' | 'mid' | 'att';
  slotIdx: number;
  intent: 'jog' | 'support' | 'run_behind' | 'box_run' | 'press' | 'compact';
  yellowCards: number;
  sentOff: boolean;
  cardIndicatorTtl: number;
  cardIndicatorType: 'yellow' | 'red' | null;
  stamina: number;
  injured: boolean;
  justSubbedInTtl: number;
  duelFlashTtl: number;
  subbedOut: boolean;
}

interface OffsidePassMeta {
  lineWorldX: number;
  attackerWorldX: number;
  attackerWorldY: number;
  passerWorldX: number;
  passerWorldY: number;
  attackingSide: 'user' | 'opp';
  receiverId: string;
  receiverName: string;
  receiverJersey: number;
  receiverIsUser: boolean;
  passerIsUser: boolean;
}

interface OffsideOverlay extends OffsidePassMeta {
  ttl: number;
  maxTtl: number;
}

interface SubstitutionBoardBanner {
  id: string;
  side: 'user' | 'opp';
  teamShortCode: string;
  teamColor: string;
  minute: number;
  outJersey: number;
  outLabel: string;
  inJersey: number;
  inLabel: string;
  reasonTh: string;
  isUserSubOff?: boolean;
  isUserSubOn?: boolean;
}

interface ActiveDuel {
  carrierIdx: number;
  defIdx: number;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  defPower: number;
  attPower: number;
}

interface MatchStatsState {
  userPossTicks: number;
  oppPossTicks: number;
  userShots: number;
  oppShots: number;
  userShotsOnTarget: number;
  oppShotsOnTarget: number;
  userPassesCompleted: number;
  userFouls: number;
  oppFouls: number;
  userYellows: number;
  oppYellows: number;
  userReds: number;
  oppReds: number;
  playerYellows: number;
  playerReds: number;
  userTackles: number;
  oppTackles: number;
  userKeyPasses: number;
  userInterceptions: number;
  userTurnovers: number;
  userBoxEntries: number;
  userFoulsCommitted: number;
}

interface StoppageBoardState {
  half: 1 | 2;
  baseMinute: 45 | 90;
  addedMinutes: number;
}

interface ActiveSetPiece {
  kind: 'FREE_KICK' | 'PENALTY';
  attackingSide: 'user' | 'opp';
  spotX: number;
  spotY: number;
  takerIdx: number;
  timer: number;
  maxTimer: number;
  shotFired: boolean;
}

type PassTag =
  | 'user_goal_shot'
  | 'opp_goal_shot'
  | 'assist_feed'
  | 'save_shot'
  | 'block_shot'
  | 'gk_user_save'
  | 'ambient_user_goal'
  | 'ambient_opp_goal'
  | 'setpiece_save'
  | 'turnover_clearance';

interface QueuedBallLeg {
  toX: number;
  toY: number;
  duration: number;
  kind: 'pass' | 'shot' | 'clearance';
  color: string;
  loft: number;
  tag?: PassTag;
  targetIdx?: number | null;
  possessionSide?: 'user' | 'opp';
  ctrlX?: number;
  ctrlY?: number;
}

interface ActivePass {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ctrlX?: number;
  ctrlY?: number;
  progress: number;
  duration: number;
  targetIdx: number | null;
  kind: 'pass' | 'shot' | 'clearance';
  color: string;
  loft: number;
  tag?: PassTag;
  passerIdx?: number;
  isOffsidePass?: boolean;
  offsideMeta?: OffsidePassMeta;
}

interface FadingVectorTrail {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ctrlX?: number;
  ctrlY?: number;
  alpha: number;
  kind: 'pass' | 'shot' | 'clearance';
  color: string;
}

interface BallState {
  x: number;
  y: number;
  z: number;
  carrierIdx: number;
  dribbleTimer: number;
  activePass: ActivePass | null;
  queuedLegs: QueuedBallLeg[];
  trail: { x: number; y: number }[];
  fadingVectors: FadingVectorTrail[];
}

interface PitchFlash {
  text: string;
  subText?: string;
  color: string;
  bgColor?: string;
  isGoal?: boolean;
  ttl: number;
  maxTtl: number;
}

interface ParticleSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  ttl: number;
  maxTtl: number;
}

interface ImpactRing {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  secondaryColor?: string;
  ttl: number;
  maxTtl: number;
  kind: 'goal' | 'tackle_clean' | 'tackle_foul' | 'save';
  badgeText?: string;
  cardIcon?: 'yellow' | 'red';
}

interface NetRipple {
  side: 'left' | 'right';
  hitY: number;
  ttl: number;
  maxTtl: number;
  color: string;
}

interface CelebrationState {
  side: 'user' | 'opp';
  spotX: number;
  spotY: number;
  scorerIdx: number;
  ttl: number;
  maxTtl: number;
}

interface ScreenShake {
  ttl: number;
  maxTtl: number;
  intensity: number;
}

interface PendingOutcomeContext {
  prompt: MatchDecisionPrompt;
  chosenOptionId: string;
  outcome: MatchDecisionOutcome;
  applied: boolean;
  elapsed: number;
  duelResolved: boolean;
  counterShotFired: boolean;
}

interface DecisionOptionVisual {
  optionId: string;
  index: 1 | 2;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ctrlX?: number;
  ctrlY?: number;
  color: string;
  zoneRadius: number;
  shortTag: string;
  isDefensiveZone?: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [128, 128, 128];
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function colorDist(a: string, b: string): number {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

function isLightColor(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62;
}

function pickKitColors(userPrimary: string, oppPrimary: string, oppSecondary: string) {
  let oppKit = oppPrimary;
  if (colorDist(userPrimary, oppKit) < 95) {
    oppKit =
      colorDist(userPrimary, oppSecondary) >= 95
        ? oppSecondary
        : isLightColor(userPrimary)
        ? '#1E293B'
        : '#F8FAFC';
  }
  return { userKit: userPrimary, oppKit };
}

function evalQuadBezier(p0: number, p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function getSideDirectionForHalf(side: 'user' | 'opp', swapped: boolean): 1 | -1 {
  const base = getAttackDirection(side);
  return swapped ? (base === 1 ? -1 : 1) : base;
}

function getSideGoalForHalf(side: 'user' | 'opp', swapped: boolean): { x: number; y: number } {
  if (!swapped) return getTargetGoalCoords(side);
  return side === 'user' ? { x: 0.026, y: 0.5 } : { x: 0.974, y: 0.5 };
}

function toWorldX(canonX: number, swapped: boolean): number {
  return swapped ? 1 - canonX : canonX;
}

function toWorldY(canonY: number, swapped: boolean): number {
  return swapped ? 1 - canonY : canonY;
}

function toCanonX(worldX: number, swapped: boolean): number {
  return swapped ? 1 - worldX : worldX;
}

function toCanonY(worldY: number, swapped: boolean): number {
  return swapped ? 1 - worldY : worldY;
}

function isShotRealisticForHalf(
  side: 'user' | 'opp',
  worldX: number,
  worldY: number,
  swapped: boolean
): boolean {
  return isShotCoordinateRealistic(side, toCanonX(worldX, swapped), toCanonY(worldY, swapped));
}

function isInsideDefendingPenaltyBox(
  worldX: number,
  worldY: number,
  defendingSide: 'user' | 'opp',
  swapped: boolean
): boolean {
  const cx = toCanonX(worldX, swapped);
  const cy = toCanonY(worldY, swapped);
  if (cy < 0.22 || cy > 0.78) return false;
  return defendingSide === 'user' ? cx <= 0.165 : cx >= 0.835;
}

function createInitialPitchPlayers(
  teamFormation: FormationType,
  oppFormation: FormationType,
  primaryPos: Position,
  secondaryPos: Position | null,
  squadNumber: number,
  initialUserStamina = 95,
  userRoster?: MatchTeamRoster,
  oppRoster?: MatchTeamRoster,
  clubShortCode = 'HOME',
  oppShortCode = 'AWAY',
  userName = 'Player'
): PitchPlayer[] {
  const userSlots = FORMATION_SLOTS[teamFormation];
  const oppSlots = FORMATION_SLOTS[oppFormation];
  const { slotIndex: userSlotIdx } = resolvePlayerSlotInFormation(teamFormation, primaryPos, secondaryPos);

  const usedNumbers = new Set<number>([squadNumber]);
  const nextAvailableNum = (preferred: number) => {
    if (!usedNumbers.has(preferred)) {
      usedNumbers.add(preferred);
      return preferred;
    }
    for (let n = 1; n <= 99; n++) {
      if (!usedNumbers.has(n)) {
        usedNumbers.add(n);
        return n;
      }
    }
    return preferred;
  };

  const userPlayers: PitchPlayer[] = userSlots.map((slot, idx) => {
    const rosterEntry = userRoster?.starters[idx];
    const isUser = rosterEntry ? Boolean(rosterEntry.isUserPlayer) : idx === userSlotIdx;
    const jersey = rosterEntry
      ? rosterEntry.jerseyNumber
      : isUser
      ? squadNumber
      : nextAvailableNum(slot.defaultNum);
    return {
      id: `u_${idx}`,
      playerId: rosterEntry?.id ?? (isUser ? userName : `${clubShortCode}_#${jersey}`),
      playerName: rosterEntry?.name ?? (isUser ? userName : `${clubShortCode} #${jersey}`),
      side: 'user',
      jersey,
      isUser,
      pos: slot.pos,
      baseX: slot.x,
      baseY: slot.y,
      x: slot.x,
      y: slot.y,
      vx: 0,
      vy: 0,
      tx: slot.x,
      ty: slot.y,
      smoothTx: slot.x,
      smoothTy: slot.y,
      wanderSeed: idx * 1.43 + 0.35,
      role: slot.role,
      slotIdx: idx,
      intent: 'jog',
      yellowCards: 0,
      sentOff: false,
      cardIndicatorTtl: 0,
      cardIndicatorType: null,
      stamina: isUser ? initialUserStamina : 89 + Math.floor(Math.random() * 10),
      injured: false,
      justSubbedInTtl: 0,
      duelFlashTtl: 0,
      subbedOut: false,
    };
  });

  const oppPlayers: PitchPlayer[] = oppSlots.map((slot, idx) => {
    const rosterEntry = oppRoster?.starters[idx];
    const jersey = rosterEntry?.jerseyNumber ?? slot.defaultNum;
    const mx = 1 - slot.x;
    const my = 1 - slot.y;
    return {
      id: `o_${idx}`,
      playerId: rosterEntry?.id ?? `${oppShortCode}_#${jersey}`,
      playerName: rosterEntry?.name ?? `${oppShortCode} #${jersey}`,
      side: 'opp',
      jersey,
      isUser: false,
      pos: slot.pos,
      baseX: mx,
      baseY: my,
      x: mx,
      y: my,
      vx: 0,
      vy: 0,
      tx: mx,
      ty: my,
      smoothTx: mx,
      smoothTy: my,
      wanderSeed: idx * 1.57 + 4.2,
      role: slot.role,
      slotIdx: idx,
      intent: 'jog',
      yellowCards: 0,
      sentOff: false,
      cardIndicatorTtl: 0,
      cardIndicatorType: null,
      stamina: 89 + Math.floor(Math.random() * 10),
      injured: false,
      justSubbedInTtl: 0,
      duelFlashTtl: 0,
      subbedOut: false,
    };
  });

  return [...userPlayers, ...oppPlayers];
}

function stageDecisionTargets(
  players: PitchPlayer[],
  category: MatchDecisionCategory,
  ball: BallState,
  swapped: boolean
) {
  const userPlayer = players.find((p) => p.isUser);
  const userTeamOutfield = players.filter((p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && !p.sentOff);
  const oppGk = players.find((p) => p.side === 'opp' && p.role === 'gk');
  const userGk = players.find((p) => p.side === 'user' && p.role === 'gk');
  const oppOutfield = players.filter((p) => p.side === 'opp' && p.role !== 'gk' && !p.sentOff);

  const assignedIds = new Set<string>();
  const setTargetWorld = (p: PitchPlayer | undefined, wx: number, wy: number) => {
    if (!p || p.sentOff) return;
    p.tx = Math.max(0.05, Math.min(0.95, wx));
    p.ty = Math.max(0.07, Math.min(0.93, wy));
    assignedIds.add(p.id);
  };
  const setTargetCanon = (p: PitchPlayer | undefined, cx: number, cy: number) => {
    setTargetWorld(p, toWorldX(cx, swapped), toWorldY(cy, swapped));
  };

  let canonBallX = 0.5;
  let canonBallY = 0.5;

  if (category === 'PENALTY') {
    setTargetCanon(userPlayer, 0.865, 0.5);
    setTargetCanon(oppGk, 0.955, 0.5);
    setTargetCanon(userGk, 0.08, 0.5);
    canonBallX = 0.885;
    canonBallY = 0.5;
    userTeamOutfield.forEach((p, idx) => {
      const band = p.role === 'def' ? 0.58 : p.role === 'mid' ? 0.72 : 0.785;
      const spreadY = 0.16 + ((idx + 0.5) / Math.max(1, userTeamOutfield.length)) * 0.68;
      const canonBaseY = toCanonY(p.baseY, swapped);
      setTargetCanon(p, band, canonBaseY * 0.45 + spreadY * 0.55);
    });
    oppOutfield.forEach((p, idx) => {
      const band = p.role === 'def' ? 0.805 : p.role === 'mid' ? 0.75 : 0.65;
      const spreadY = 0.18 + ((idx + 0.5) / Math.max(1, oppOutfield.length)) * 0.64;
      const canonBaseY = toCanonY(p.baseY, swapped);
      setTargetCanon(p, band, canonBaseY * 0.45 + spreadY * 0.55);
    });
  } else if (category === 'FREE_KICK') {
    setTargetCanon(userPlayer, 0.745, 0.34);
    setTargetCanon(oppGk, 0.952, 0.53);
    setTargetCanon(userGk, 0.08, 0.5);
    canonBallX = 0.76;
    canonBallY = 0.34;
    oppOutfield.slice(0, 4).forEach((p, idx) => {
      setTargetCanon(p, 0.835, 0.35 + idx * 0.044);
    });
    oppOutfield.slice(4).forEach((p, idx) => {
      const roleX = p.role === 'att' ? 0.66 : p.role === 'mid' ? 0.79 : 0.895;
      setTargetCanon(p, roleX, 0.22 + idx * 0.13);
    });
    userTeamOutfield.forEach((p) => {
      const canonBaseX = toCanonX(p.baseX, swapped);
      const canonBaseY = toCanonY(p.baseY, swapped);
      if (p.role === 'att') {
        setTargetCanon(p, 0.885, Math.max(0.32, Math.min(0.7, canonBaseY * 0.6 + 0.2)));
      } else if (p.role === 'mid') {
        setTargetCanon(p, 0.71 + (p.slotIdx % 2) * 0.09, canonBaseY * 0.75 + 0.12);
      } else {
        setTargetCanon(p, Math.min(0.49, canonBaseX + 0.2), canonBaseY * 0.8 + 0.1);
      }
    });
  } else if (category === 'DRIBBLE_1V1') {
    setTargetCanon(userPlayer, 0.785, 0.24);
    setTargetCanon(oppGk, 0.95, 0.49);
    setTargetCanon(userGk, 0.08, 0.5);
    canonBallX = 0.8;
    canonBallY = 0.25;
    setTargetCanon(oppOutfield[0], 0.835, 0.285);
    setTargetCanon(oppOutfield[1], 0.865, 0.45);
    setTargetCanon(oppOutfield[2], 0.875, 0.63);
    setTargetCanon(userTeamOutfield[userTeamOutfield.length - 1], 0.84, 0.62);
    setTargetCanon(userTeamOutfield[userTeamOutfield.length - 2], 0.725, 0.47);
  } else if (category === 'DEFEND_DUEL') {
    setTargetCanon(userGk, 0.055, 0.5);
    setTargetCanon(oppGk, 0.92, 0.5);
    setTargetCanon(oppOutfield[oppOutfield.length - 1], 0.245, 0.43);
    setTargetCanon(oppOutfield[oppOutfield.length - 2], 0.275, 0.64);
    setTargetCanon(userPlayer, 0.185, 0.465);
    canonBallX = 0.232;
    canonBallY = 0.435;
  } else if (category === 'GK_SAVE') {
    setTargetCanon(userPlayer, 0.055, 0.5);
    setTargetCanon(oppGk, 0.92, 0.5);
    setTargetCanon(oppOutfield[oppOutfield.length - 1], 0.15, 0.45);
    canonBallX = 0.14;
    canonBallY = 0.455;
  } else {
    // FINAL_PASS
    setTargetCanon(userPlayer, 0.57, 0.48);
    setTargetCanon(oppGk, 0.94, 0.5);
    setTargetCanon(userGk, 0.08, 0.5);
    canonBallX = 0.585;
    canonBallY = 0.48;
    setTargetCanon(userTeamOutfield[userTeamOutfield.length - 1], 0.74, 0.27);
    setTargetCanon(userTeamOutfield[userTeamOutfield.length - 2], 0.74, 0.67);
    setTargetCanon(oppOutfield[1], 0.76, 0.39);
    setTargetCanon(oppOutfield[2], 0.76, 0.59);
  }

  const worldBallToX = toWorldX(canonBallX, swapped);
  const worldBallToY = toWorldY(canonBallY, swapped);

  // Position all remaining unassigned players relative to their formation anchor + ball spot
  players.forEach((p) => {
    if (p.sentOff) {
      p.tx = 0.5;
      p.ty = 0.96;
      return;
    }
    if (assignedIds.has(p.id) || p.role === 'gk') return;
    const followX = p.role === 'def' ? 0.18 : p.role === 'mid' ? 0.32 : 0.42;
    const followY = p.role === 'def' ? 0.16 : p.role === 'mid' ? 0.24 : 0.2;
    const tx = p.baseX + (worldBallToX - p.baseX) * followX * 0.55;
    const ty = p.baseY + (worldBallToY - p.baseY) * followY * 0.65;
    setTargetWorld(p, tx, ty);
  });

  ball.activePass = {
    fromX: ball.x,
    fromY: ball.y,
    toX: worldBallToX,
    toY: worldBallToY,
    progress: 0,
    duration: 0.56,
    targetIdx: null,
    kind: 'pass',
    color: '#FBBF24',
    loft: 0.22,
  };
}

function getDecisionOptionVisuals(
  prompt: MatchDecisionPrompt,
  players: PitchPlayer[],
  ballX: number,
  ballY: number,
  swapped: boolean
): DecisionOptionVisual[] {
  const userPlayer = players.find((p) => p.isUser);
  const px = userPlayer ? userPlayer.x : ballX;
  const py = userPlayer ? userPlayer.y : ballY;
  const [opt1, opt2] = prompt.options;
  const wx = (cx: number) => toWorldX(cx, swapped);
  const wy = (cy: number) => toWorldY(cy, swapped);
  const userDir = getSideDirectionForHalf('user', swapped);

  if (prompt.category === 'PENALTY') {
    return [
      {
        optionId: opt1.id,
        index: 1,
        fromX: ballX,
        fromY: ballY,
        toX: wx(0.968),
        toY: wy(0.5),
        color: '#38BDF8',
        zoneRadius: 0.028,
        shortTag: 'ยิงกลางประตู',
      },
      {
        optionId: opt2.id,
        index: 2,
        fromX: ballX,
        fromY: ballY,
        toX: wx(0.969),
        toY: wy(0.435),
        ctrlX: wx(0.925),
        ctrlY: wy(0.46),
        color: '#FBBF24',
        zoneRadius: 0.026,
        shortTag: 'ปั่นเสียบมุมบน',
      },
    ];
  }

  if (prompt.category === 'DRIBBLE_1V1') {
    const farTeammate = players.find(
      (p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && !p.sentOff && toCanonY(p.y, swapped) > 0.54
    );
    const tmX = farTeammate ? farTeammate.x : wx(0.84);
    const tmY = farTeammate ? farTeammate.y : wy(0.61);
    return [
      {
        optionId: opt1.id,
        index: 1,
        fromX: px,
        fromY: py,
        toX: wx(0.966),
        toY: wy(0.475),
        ctrlX: wx(0.86),
        ctrlY: wy(0.35),
        color: '#FBBF24',
        zoneRadius: 0.032,
        shortTag: 'ตัดในยิง',
      },
      {
        optionId: opt2.id,
        index: 2,
        fromX: px,
        fromY: py,
        toX: tmX,
        toY: tmY,
        ctrlX: wx(0.78),
        ctrlY: wy(0.45),
        color: '#34D399',
        zoneRadius: 0.034,
        shortTag: 'จ่ายเพื่อนเสาไกล',
      },
    ];
  }

  if (prompt.category === 'DEFEND_DUEL') {
    return [
      {
        optionId: opt1.id,
        index: 1,
        fromX: px,
        fromY: py,
        toX: ballX,
        toY: ballY,
        color: '#F59E0B',
        zoneRadius: 0.035,
        shortTag: 'พุ่งเสียบสกัด',
        isDefensiveZone: true,
      },
      {
        optionId: opt2.id,
        index: 2,
        fromX: px,
        fromY: py,
        toX: Math.max(0.08, Math.min(0.92, px - 0.028 * userDir)),
        toY: (py + 0.5) * 0.5,
        color: '#38BDF8',
        zoneRadius: 0.04,
        shortTag: 'คุมเชิงดักทาง',
        isDefensiveZone: true,
      },
    ];
  }

  if (prompt.category === 'FREE_KICK') {
    return [
      {
        optionId: opt1.id,
        index: 1,
        fromX: ballX,
        fromY: ballY,
        toX: wx(0.968),
        toY: wy(0.438),
        ctrlX: wx(0.855),
        ctrlY: wy(0.28),
        color: '#FBBF24',
        zoneRadius: 0.028,
        shortTag: 'ปั่นข้ามกำแพง',
      },
      {
        optionId: opt2.id,
        index: 2,
        fromX: ballX,
        fromY: ballY,
        toX: wx(0.885),
        toY: wy(0.52),
        ctrlX: wx(0.815),
        ctrlY: wy(0.45),
        color: '#34D399',
        zoneRadius: 0.044,
        shortTag: 'เปิดเข้ากรอบ 6 หลา',
      },
    ];
  }

  if (prompt.category === 'GK_SAVE') {
    return [
      {
        optionId: opt1.id,
        index: 1,
        fromX: px,
        fromY: py,
        toX: wx(0.048),
        toY: wy(0.548),
        color: '#38BDF8',
        zoneRadius: 0.036,
        shortTag: 'พุ่งปัดมุมไกล',
        isDefensiveZone: true,
      },
      {
        optionId: opt2.id,
        index: 2,
        fromX: px,
        fromY: py,
        toX: wx(0.112),
        toY: wy(0.468),
        color: '#FBBF24',
        zoneRadius: 0.038,
        shortTag: 'ออกมาปิดมุมเร็ว',
        isDefensiveZone: true,
      },
    ];
  }

  // FINAL_PASS
  const runner = players.find(
    (p) =>
      p.side === 'user' &&
      !p.isUser &&
      !p.sentOff &&
      toCanonX(p.x, swapped) > 0.68 &&
      toCanonY(p.y, swapped) < 0.42
  );
  const runX = runner ? runner.x + 0.09 * userDir : wx(0.83);
  const runY = runner ? runner.y + 0.04 * userDir : wy(0.31);
  return [
    {
      optionId: opt1.id,
      index: 1,
      fromX: px,
      fromY: py,
      toX: runX,
      toY: runY,
      ctrlX: (px + runX) * 0.5,
      ctrlY: (py + runY) * 0.5 - 0.04 * userDir,
      color: '#38BDF8',
      zoneRadius: 0.036,
      shortTag: 'แทงทะลุช่อง',
    },
    {
      optionId: opt2.id,
      index: 2,
      fromX: px,
      fromY: py,
      toX: wx(0.835),
      toY: wy(0.495),
      color: '#FBBF24',
      zoneRadius: 0.036,
      shortTag: 'กระชากหลุดเดี่ยว',
    },
  ];
}

function chooseNextPassTarget(
  players: PitchPlayer[],
  carrierIdx: number,
  side: 'user' | 'opp',
  tactic: TacticalStyle,
  swapped: boolean,
  forceForward = false,
  halfTimeTactic?: HalfTimeTacticId,
  touchlineBehavior?: TouchlinePitchBehavior | null,
  liveTactics?: LiveMatchTactics | null
): number {
  const carrier = players[carrierIdx];
  const teammates = players
    .map((p, idx) => ({ p, idx }))
    .filter(({ p, idx }) => p.side === side && idx !== carrierIdx && p.role !== 'gk' && !p.sentOff && !p.subbedOut);

  if (teammates.length === 0) return carrierIdx;

  const opponents = players.filter((p) => p.side !== side && p.role !== 'gk' && !p.sentOff && !p.subbedOut);
  const dir = getSideDirectionForHalf(side, swapped);
  const cx = carrier ? carrier.x : 0.5;
  const cy = carrier ? carrier.y : 0.5;
  const carrierTeamX = dir === 1 ? cx : 1 - cx;
  const inOwnBox = carrierTeamX < 0.24;

  const htBias = swapped && side === 'user' ? halfTimeTactic : undefined;
  const tlTempo = side === 'user' && touchlineBehavior ? touchlineBehavior.passTempoBias : 'balanced';
  const livePass = side === 'user' && liveTactics ? liveTactics.passing : 'balanced';
  const liveMental = side === 'user' && liveTactics ? liveTactics.mentality : 'balanced';

  const weighted = teammates.map(({ p, idx }) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const segLenSq = Math.max(0.0004, dx * dx + dy * dy);
    const dist = Math.sqrt(segLenSq);
    const forwardGain = dx * dir;

    // Evaluate passing lane openness vs opposing defenders
    let minOppLaneDist = 999;
    for (const opp of opponents) {
      const proj = ((opp.x - cx) * dx + (opp.y - cy) * dy) / segLenSq;
      if (proj > 0.08 && proj < 0.94) {
        const px = cx + dx * proj;
        const py = cy + dy * proj;
        const dLane = Math.hypot((opp.x - px) * 1.55, opp.y - py);
        if (dLane < minOppLaneDist) minOppLaneDist = dLane;
      }
    }

    const htForwardExtra =
      htBias === 'all_out_attack' ? 1.3 : htBias === 'counter_attack' ? 1.85 : 0;
    const tlForwardExtra =
      tlTempo === 'through_vertical' ? 1.45 : tlTempo === 'short_safe' ? -0.65 : 0;
    const livePassForwardExtra =
      livePass === 'long_counter' ? 2.1 : livePass === 'short' ? -0.75 : 0;
    const liveMentalForwardExtra =
      liveMental === 'attacking' ? 0.95 : liveMental === 'defensive' ? -0.45 : 0;

    let score =
      1.1 +
      forwardGain *
        ((forceForward ? 4.4 : tactic === 'counter' ? 3.3 : tactic === 'high_press' ? 2.6 : 1.9) +
          htForwardExtra +
          tlForwardExtra +
          livePassForwardExtra +
          liveMentalForwardExtra);

    // Passing lane clearance
    if (minOppLaneDist < 0.042) {
      score -= tlTempo === 'short_safe' || livePass === 'short' || liveMental === 'defensive' ? 2.35 : 1.65;
    } else if (minOppLaneDist > 0.085) {
      score += tlTempo === 'short_safe' || livePass === 'short' ? 1.5 : 0.95;
    }

    // Reward off-the-ball runs & support triangles
    if (p.intent === 'box_run') {
      score += htBias === 'all_out_attack' || liveMental === 'attacking' ? 3.2 : 2.2;
    } else if (p.intent === 'run_behind') {
      score +=
        livePass === 'long_counter'
          ? 3.45
          : tlTempo === 'through_vertical'
          ? 3.15
          : htBias === 'counter_attack'
          ? 3.0
          : 1.95;
    } else if (p.intent === 'support') {
      score +=
        livePass === 'short'
          ? 2.8
          : tlTempo === 'short_safe'
          ? 2.25
          : htBias === 'balanced'
          ? 1.85
          : 1.35;
    }

    // Live Passing Style modifiers (Short vs Long Counter)
    if (livePass === 'short') {
      if (dist >= 0.07 && dist <= 0.24) score += 2.35;
      if (dist > 0.34) score -= 2.1;
      if (p.role === 'mid') score += 0.75;
    } else if (livePass === 'long_counter') {
      if (forwardGain > 0.14) score += 2.3;
      if (dist > 0.26 && forwardGain > 0.08) score += 1.25;
      if (p.role === 'att') score += 1.45;
      if (dist < 0.12 && forwardGain < 0.04) score -= 0.9;
    }

    // Touchline passing tempo modifiers
    if (tlTempo === 'short_safe') {
      if (dist >= 0.08 && dist <= 0.25) score += 1.45;
      if (dist > 0.36) score -= 1.25;
    } else if (tlTempo === 'through_vertical') {
      if (forwardGain > 0.09) score += 1.75;
      if (p.role === 'att') score += 0.95;
    } else if (tlTempo === 'hold_up') {
      if ((p.isUser || p.pos === 'ST') && forwardGain > 0.04) score += 1.45;
      if (p.role === 'mid' && minOppLaneDist > 0.06) score += 0.85;
    }

    // Quick triangle combinations & progressive wing switches
    if ((inOwnBox || forceForward) && forwardGain > 0.08) score += 2.2;
    if (
      !forceForward &&
      (tactic === 'possession' || htBias === 'balanced') &&
      dist >= 0.1 &&
      dist < 0.29
    ) {
      score += 1.55;
    }
    if (carrierTeamX > 0.36 && carrierTeamX < 0.76 && Math.abs(dy) > 0.42 && minOppLaneDist > 0.07) {
      score += 1.05;
    }
    if (dist > 0.54) {
      score -=
        livePass === 'long_counter' || htBias === 'counter_attack' || tlTempo === 'through_vertical'
          ? 0.05
          : 0.9;
    }
    if (p.isUser && forwardGain > -0.04) score += 0.7;

    return { idx, weight: Math.max(0.18, score) };
  });

  const total = weighted.reduce((acc, w) => acc + w.weight, 0);
  let r = Math.random() * total;
  for (const w of weighted) {
    r -= w.weight;
    if (r <= 0) return w.idx;
  }
  return weighted[0].idx;
}

function evaluatePassOffside(
  players: PitchPlayer[],
  passerIdx: number,
  receiverIdx: number,
  side: 'user' | 'opp',
  swapped: boolean
): { isOffside: boolean; meta: OffsidePassMeta | null } {
  const passer = players[passerIdx];
  const receiver = players[receiverIdx];
  if (!passer || !receiver || passerIdx === receiverIdx || receiver.role === 'gk' || receiver.sentOff) {
    return { isOffside: false, meta: null };
  }
  const attDir = getSideDirectionForHalf(side, swapped);
  const toTeamX = (wx: number) => (attDir === 1 ? wx : 1 - wx);
  const fromTeamX = (tx: number) => (attDir === 1 ? tx : 1 - tx);

  const passerTeamX = toTeamX(passer.x);
  const recTeamX = toTeamX(receiver.x);

  // Law 11: Must be in opponent's half AND ahead of the ball at the moment of the pass
  if (recTeamX <= 0.508 || recTeamX <= passerTeamX + 0.012) {
    return { isOffside: false, meta: null };
  }

  const oppTeamXs = players
    .filter((p) => p.side !== side && !p.sentOff && !p.subbedOut)
    .map((p) => toTeamX(p.x))
    .sort((a, b) => b - a);

  const secondLastOppTeamX = oppTeamXs[1] ?? oppTeamXs[0] ?? 0.92;
  if (recTeamX <= secondLastOppTeamX + 0.012) {
    return { isOffside: false, meta: null };
  }

  return {
    isOffside: true,
    meta: {
      lineWorldX: fromTeamX(secondLastOppTeamX),
      attackerWorldX: receiver.x,
      attackerWorldY: receiver.y,
      passerWorldX: passer.x,
      passerWorldY: passer.y,
      attackingSide: side,
      receiverId: receiver.playerId,
      receiverName: receiver.playerName,
      receiverJersey: receiver.jersey,
      receiverIsUser: receiver.isUser,
      passerIsUser: passer.isUser,
    },
  };
}

function findTransitionReceiver(
  players: PitchPlayer[],
  side: 'user' | 'opp',
  targetX: number,
  targetY: number,
  preferRoles: PitchPlayer['role'][]
): { idx: number; x: number; y: number } {
  const candidates = players
    .map((p, idx) => ({ p, idx }))
    .filter(({ p }) => p.side === side && p.role !== 'gk' && !p.sentOff);

  const preferred = candidates.filter(({ p }) => preferRoles.includes(p.role));
  const pool = preferred.length > 0 ? preferred : candidates;
  if (pool.length === 0) return { idx: 0, x: targetX, y: targetY };

  pool.sort(
    (a, b) => Math.hypot(a.p.x - targetX, a.p.y - targetY) - Math.hypot(b.p.x - targetX, b.p.y - targetY)
  );
  const chosen = pool[0];
  return { idx: chosen.idx, x: targetX, y: targetY };
}

function buildValidatedShotSequence(
  players: PitchPlayer[],
  side: 'user' | 'opp',
  fromX: number,
  fromY: number,
  canonGoalTargetY: number,
  shotColor: string,
  shotTag: PassTag,
  swapped: boolean,
  options?: {
    ctrlX?: number;
    ctrlY?: number;
    shotDuration?: number;
    carryPlayerIdx?: number | null;
    finalKind?: 'shot' | 'pass';
    preferMidFirst?: boolean;
  }
): QueuedBallLeg[] {
  const goal = getSideGoalForHalf(side, swapped);
  const worldGoalTargetY = toWorldY(canonGoalTargetY, swapped);
  const shotDuration = options?.shotDuration ?? 0.46;
  const finalKind = options?.finalKind ?? 'shot';

  if (finalKind === 'shot' && isShotRealisticForHalf(side, fromX, fromY, swapped)) {
    return [
      {
        toX: goal.x,
        toY: worldGoalTargetY,
        duration: shotDuration,
        kind: 'shot',
        color: shotColor,
        loft: 0.34,
        tag: shotTag,
        possessionSide: side,
        ctrlX: options?.ctrlX,
        ctrlY: options?.ctrlY,
      },
    ];
  }

  const legs: QueuedBallLeg[] = [];
  const canonFromX = toCanonX(fromX, swapped);
  const canonFromY = toCanonY(fromY, swapped);
  const needDeepBuild =
    options?.preferMidFirst || (side === 'opp' ? canonFromX > 0.56 : canonFromX < 0.44);

  let canonCurY = canonFromY;

  if (needDeepBuild) {
    const midX = 0.5;
    const midY = Math.max(
      0.24,
      Math.min(0.76, canonFromY * 0.5 + 0.5 * 0.5 + (canonFromY < 0.5 ? 0.08 : -0.08))
    );
    const wMidX = toWorldX(midX, swapped);
    const wMidY = toWorldY(midY, swapped);
    const midReceiver = findTransitionReceiver(players, side, wMidX, wMidY, ['mid', 'def']);
    const midPlayer = players[midReceiver.idx];
    if (midPlayer) {
      midPlayer.tx = wMidX;
      midPlayer.ty = wMidY;
    }
    legs.push({
      toX: wMidX,
      toY: wMidY,
      duration: 0.36,
      kind: 'pass',
      color: '#FFFFFF',
      loft: 0.16,
      targetIdx: midReceiver.idx,
      possessionSide: side,
    });
    canonCurY = midY;
  }

  const shootSpotX = toWorldX(side === 'user' ? 0.81 : 0.19, swapped);
  const shootSpotY = toWorldY(Math.max(0.28, Math.min(0.72, canonCurY * 0.45 + 0.5 * 0.55)), swapped);
  const carrierIdx =
    options?.carryPlayerIdx !== undefined && options.carryPlayerIdx !== null
      ? options.carryPlayerIdx
      : findTransitionReceiver(players, side, shootSpotX, shootSpotY, ['att', 'mid']).idx;

  const shooter = players[carrierIdx];
  if (shooter) {
    shooter.tx = shootSpotX;
    shooter.ty = shootSpotY;
  }

  legs.push({
    toX: shootSpotX,
    toY: shootSpotY,
    duration: 0.38,
    kind: 'pass',
    color: side === 'user' ? '#38BDF8' : '#FFFFFF',
    loft: 0.12,
    targetIdx: carrierIdx,
    possessionSide: side,
  });

  legs.push({
    toX: goal.x,
    toY: worldGoalTargetY,
    duration: shotDuration,
    kind: finalKind,
    color: shotColor,
    loft: 0.34,
    tag: shotTag,
    possessionSide: side,
    ctrlX: options?.ctrlX,
    ctrlY: options?.ctrlY,
  });

  return legs;
}

function updateTeamShapeTargets(
  players: PitchPlayer[],
  ballX: number,
  ballY: number,
  carrierIdx: number,
  possession: 'user' | 'opp',
  userTactic: TacticalStyle,
  oppTactic: TacticalStyle,
  simClock: number,
  swapped: boolean,
  upcomingHint?: { side: 'user' | 'opp'; zoneX: number; zoneY: number } | null,
  activePassTargetIdx: number | null = null,
  captainShoutActive = false,
  halfTimeTactic?: HalfTimeTacticId,
  touchlineBehavior?: TouchlinePitchBehavior | null,
  liveTactics?: LiveMatchTactics | null,
  activeDuel?: ActiveDuel | null
) {
  const userTacticMeta = TACTICS_META[userTactic];
  const oppTacticMeta = TACTICS_META[oppTactic];
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  const defendingSide = possession === 'user' ? 'opp' : 'user';
  const defDir = getSideDirectionForHalf(defendingSide, swapped);
  const toTeamX = (sideDir: 1 | -1, wx: number) => (sideDir === 1 ? wx : 1 - wx);
  const fromTeamX = (sideDir: 1 | -1, tx: number) => (sideDir === 1 ? tx : 1 - tx);

  // Rank defenders by distance to ball for 1st presser + 2nd cover screen
  const defRanked = players
    .map((p, idx) => ({ p, idx, d: Math.hypot((p.x - ballX) * 1.65, p.y - ballY) }))
    .filter(({ p }) => p.side === defendingSide && p.role !== 'gk' && !p.sentOff && !p.subbedOut)
    .sort((a, b) => a.d - b.d);

  const closestDefIdx = defRanked[0]?.idx ?? -1;
  const secondDefIdx = defRanked[1]?.idx ?? -1;

  // Compute dynamic attacking & defending team block lines in each team's canonical X (0 = own goal, 1 = opp goal)
  const computeLines = (side: 'user' | 'opp') => {
    const dir = getSideDirectionForHalf(side, swapped);
    const rawMeta = side === 'user' ? userTacticMeta : oppTacticMeta;
    const htMeta = swapped && side === 'user' && halfTimeTactic ? HALF_TIME_TACTIC_META[halfTimeTactic] : null;
    const shoutLineShift = side === 'user' && captainShoutActive ? 0.05 : 0;
    const shoutPressShift = side === 'user' && captainShoutActive ? 0.28 : 0;
    const tlLineShift = side === 'user' && touchlineBehavior ? touchlineBehavior.lineHeightShift : 0;
    const tlPressShift = side === 'user' && touchlineBehavior ? touchlineBehavior.pressIntensityShift : 0;
    const lt = side === 'user' ? liveTactics : null;
    const ltLineShift =
      (lt?.mentality === 'attacking' ? 0.075 : lt?.mentality === 'defensive' ? -0.075 : 0) +
      (lt?.pressing === 'high_press' ? 0.035 : lt?.pressing === 'low_block' ? -0.035 : 0);
    const ltPressShift =
      (lt?.mentality === 'attacking' ? 0.16 : lt?.mentality === 'defensive' ? -0.14 : 0) +
      (lt?.pressing === 'high_press' ? 0.2 : lt?.pressing === 'low_block' ? -0.18 : 0) +
      (lt?.tackling === 'aggressive' ? 0.15 : lt?.tackling === 'safe' ? -0.1 : 0);

    const meta =
      side === 'user'
        ? {
            ...rawMeta,
            lineHeight:
              rawMeta.lineHeight + shoutLineShift + (htMeta?.lineHeightShift ?? 0) + tlLineShift + ltLineShift,
            pressIntensity: clamp(
              rawMeta.pressIntensity +
                shoutPressShift +
                (htMeta?.pressIntensityShift ?? 0) +
                tlPressShift +
                ltPressShift,
              0.15,
              1.0
            ),
          }
        : rawMeta;
    const hasBall = side === possession;
    const ballTeamX = toTeamX(dir, ballX);

    if (hasBall) {
      const atkExtra =
        (htMeta?.id === 'all_out_attack' ? 0.045 : htMeta?.id === 'counter_attack' ? -0.025 : 0) +
        (lt?.mentality === 'attacking' ? 0.045 : lt?.mentality === 'defensive' ? -0.05 : 0);
      const backLineX = clamp(
        0.18 + Math.max(0, ballTeamX - 0.16) * 0.48 + meta.lineHeight * 0.45 + atkExtra * 0.6,
        0.14,
        0.58
      );
      const midLineX = clamp(
        0.32 + Math.max(0, ballTeamX - 0.15) * 0.56 + meta.lineHeight * 0.5 + atkExtra,
        0.26,
        0.78
      );
      const frontLineX = clamp(
        0.5 +
          Math.max(0, ballTeamX - 0.15) * 0.56 +
          meta.lineHeight * 0.35 +
          (htMeta?.id === 'counter_attack' || lt?.passing === 'long_counter' ? 0.035 : atkExtra),
        0.46,
        0.92
      );
      return { dir, meta, hasBall, ballTeamX, backLineX, midLineX, frontLineX };
    }

    const defDrop =
      (htMeta?.id === 'counter_attack' ? -0.045 : htMeta?.id === 'all_out_attack' ? 0.055 : 0) +
      (lt?.mentality === 'defensive' ? -0.055 : lt?.mentality === 'attacking' ? 0.055 : 0);
    const backLineX = clamp(
      0.13 + Math.max(0, ballTeamX - 0.22) * 0.36 + meta.lineHeight * 0.45 + defDrop,
      0.09,
      0.46
    );
    const midLineX = clamp(backLineX + 0.15 + meta.pressIntensity * 0.045, 0.21, 0.6);
    const frontLineX = clamp(
      midLineX +
        0.14 +
        meta.pressIntensity * 0.05 +
        (htMeta?.id === 'counter_attack' || lt?.passing === 'long_counter' ? 0.04 : 0),
      0.34,
      0.76
    );
    return { dir, meta, hasBall, ballTeamX, backLineX, midLineX, frontLineX };
  };

  const userLines = computeLines('user');
  const oppLines = computeLines('opp');

  // Step 1: Update attacking team first so their target runs are known for defensive zonal marking
  const attackingRunners: { idx: number; p: PitchPlayer; teamXDefView: number }[] = [];

  players.forEach((p, idx) => {
    if (p.sentOff) {
      p.tx = 0.5;
      p.ty = 0.965;
      p.intent = 'jog';
      return;
    }

    const lines = p.side === 'user' ? userLines : oppLines;
    const { dir, meta, hasBall, ballTeamX, backLineX, midLineX, frontLineX } = lines;
    const freqX = 0.58 + (p.slotIdx % 4) * 0.15;
    const freqY = 0.46 + (p.slotIdx % 3) * 0.17;
    const driftX = Math.sin(simClock * freqX + p.wanderSeed) * 0.018;
    const driftY = Math.cos(simClock * freqY + p.wanderSeed * 1.3) * 0.024;

    if (p.role === 'gk') {
      p.tx = fromTeamX(dir, clamp(0.05 + Math.max(0, ballTeamX - 0.35) * 0.08, 0.045, 0.11));
      p.ty = clamp(0.5 + (ballY - 0.5) * 0.24 + driftY * 0.2, 0.38, 0.62);
      p.intent = 'jog';
      return;
    }

    if (!hasBall) return; // handled in step 2 after attacking targets are set

    // Ball carrier or incoming pass receiver drives progressively into open lane
    if (idx === carrierIdx || idx === activePassTargetIdx) {
      if (upcomingHint && upcomingHint.side === p.side) {
        p.tx = clamp(upcomingHint.zoneX, 0.09, 0.91);
        p.ty = clamp(upcomingHint.zoneY, 0.1, 0.9);
        p.intent = 'support';
        return;
      }

      if (idx === activePassTargetIdx) {
        const recTeamX = clamp(toTeamX(dir, p.x) + 0.06, 0.14, 0.9);
        const recY = clamp(p.y + (ballY - p.y) * 0.18 + driftY * 0.4, 0.1, 0.9);
        p.tx = fromTeamX(dir, recTeamX);
        p.ty = recY;
        p.intent = 'support';
        return;
      }

      // Carrier dribbles forward/diagonally into available space
      const edgePush = ballY < 0.18 ? 0.05 : ballY > 0.82 ? -0.05 : Math.sin(simClock * 1.1 + p.wanderSeed) * 0.045;
      const carryTeamX = clamp(ballTeamX + 0.085, 0.15, 0.89);
      p.tx = fromTeamX(dir, carryTeamX);
      p.ty = clamp(ballY + edgePush, 0.1, 0.9);
      p.intent = 'support';
      return;
    }

    // Off-the-ball movement & dynamic team shape for attacking teammates
    const baseTeamX = toTeamX(dir, p.baseX);
    const isBallWide = Math.abs(ballY - 0.5) > 0.18;
    const sameFlank = (p.baseY - 0.5) * (ballY - 0.5) > 0.015;
    const lateralShift = (ballY - 0.5) * 0.32;
    const inFinalThird = ballTeamX >= 0.66;
    const runWave = Math.sin(simClock * 1.15 + p.wanderSeed);

    let targetTeamX = baseTeamX;
    let targetY = p.baseY + lateralShift * 0.55;
    let intent: PitchPlayer['intent'] = 'jog';

    if (p.role === 'att') {
      if (p.pos === 'ST') {
        if (isBallWide && inFinalThird) {
          // Crash into penalty box (near/far post stagger) when ball goes wide
          targetTeamX = clamp(Math.max(frontLineX + 0.03, 0.86) + (p.slotIdx % 2 === 0 ? 0.025 : -0.02), 0.76, 0.91);
          const boxTargetY = ballY < 0.5 ? (p.slotIdx % 2 === 0 ? 0.43 : 0.57) : p.slotIdx % 2 === 0 ? 0.57 : 0.43;
          targetY = boxTargetY + driftY * 0.5;
          intent = 'box_run';
        } else if (runWave > 0.05) {
          // Timed run in behind the defensive line
          targetTeamX = clamp(Math.max(frontLineX + 0.055, ballTeamX + 0.17), 0.56, 0.9);
          targetY = clamp(p.baseY + (0.5 - ballY) * 0.24 + Math.cos(simClock * 0.9 + p.wanderSeed) * 0.08, 0.24, 0.76);
          intent = 'run_behind';
        } else {
          // Drop into pocket between lines for 1-2 wall pass
          targetTeamX = clamp(Math.min(frontLineX - 0.04, ballTeamX + 0.11), 0.48, 0.84);
          targetY = clamp(ballY + (p.baseY < ballY ? -0.11 : 0.11), 0.24, 0.76);
          intent = 'support';
        }
      } else if (p.pos === 'CAM') {
        // Playmaker finds open half-space pocket ahead of the ball
        targetTeamX = clamp(Math.max(midLineX + 0.08, ballTeamX + 0.1), 0.44, 0.85);
        const oppHalfSpace = ballY < 0.5 ? ballY + 0.17 : ballY - 0.17;
        targetY = clamp(oppHalfSpace + driftY * 0.9, 0.22, 0.78);
        intent = runWave > 0.35 ? 'run_behind' : 'support';
      } else {
        // Wingers (LW / RW)
        const flankSideY = p.baseY < 0.5 ? 0.11 : 0.89;
        if (sameFlank) {
          if (Math.abs(ballY - 0.5) < 0.14 && runWave > 0) {
            // Diagonal inside channel sprint when ball is central
            targetTeamX = clamp(Math.max(frontLineX, ballTeamX + 0.16), 0.54, 0.89);
            targetY = clamp(p.baseY < 0.5 ? 0.27 : 0.73, 0.18, 0.82);
            intent = 'run_behind';
          } else {
            // Hug touchline ahead of ball as progressive wide outlet
            targetTeamX = clamp(Math.max(midLineX + 0.11, ballTeamX + 0.12), 0.48, 0.87);
            targetY = clamp(flankSideY + (p.baseY < 0.5 ? 0.02 : -0.02), 0.08, 0.92);
            intent = 'support';
          }
        } else if (inFinalThird) {
          // Weak-side winger attacks back post inside the box
          targetTeamX = clamp(Math.max(frontLineX + 0.02, 0.84), 0.7, 0.89);
          targetY = clamp(p.baseY < 0.5 ? 0.33 : 0.67, 0.26, 0.74);
          intent = 'box_run';
        } else {
          // Ready for diagonal switch of play
          targetTeamX = clamp(frontLineX - 0.04, 0.48, 0.84);
          targetY = clamp(p.baseY < 0.5 ? 0.16 : 0.84, 0.1, 0.9);
          intent = 'jog';
        }
      }
    } else if (p.role === 'mid') {
      if (p.pos === 'CDM') {
        // Deep pivot builds recycle triangle behind & laterally angled from ball
        targetTeamX = clamp(Math.max(backLineX + 0.12, Math.min(midLineX, ballTeamX - 0.11)), 0.25, 0.65);
        const angleOff = ballY < 0.5 ? 0.09 : -0.09;
        targetY = clamp(ballY * 0.48 + 0.5 * 0.52 + angleOff + driftY * 0.5, 0.26, 0.74);
        intent = 'support';
      } else if (p.pos === 'LB' || p.pos === 'RB') {
        // Wingbacks in 3-5-2 push high like wingers on ball side & tuck weak side
        if (sameFlank) {
          targetTeamX = clamp(Math.max(midLineX + 0.08, ballTeamX + 0.09), 0.4, 0.84);
          targetY = p.baseY < 0.5 ? 0.09 : 0.91;
          intent = runWave > 0.15 ? 'run_behind' : 'support';
        } else {
          targetTeamX = clamp(midLineX - 0.03, 0.34, 0.68);
          targetY = clamp(p.baseY + (0.5 - p.baseY) * 0.24 + lateralShift * 0.4, 0.2, 0.8);
          intent = 'jog';
        }
      } else {
        // Central Midfielders & Wide Midfielders form dynamic passing triangles around carrier
        const forwardRunner = p.slotIdx % 2 === 1 || p.pos === 'CAM';
        if (p.pos === 'LW' || p.pos === 'RW') {
          targetTeamX = clamp(midLineX + (sameFlank ? 0.1 : 0.05), 0.38, 0.82);
          targetY = sameFlank ? (p.baseY < 0.5 ? 0.12 : 0.88) : clamp(p.baseY + lateralShift * 0.45, 0.18, 0.82);
          intent = sameFlank ? 'support' : 'jog';
        } else if (forwardRunner) {
          targetTeamX = clamp(Math.max(midLineX + 0.04, ballTeamX + 0.085), 0.34, 0.8);
          const staggerY = p.baseY < ballY ? -0.14 : 0.14;
          targetY = clamp(ballY + staggerY + driftY * 0.7, 0.2, 0.8);
          intent = runWave > 0.2 ? 'support' : 'jog';
        } else {
          targetTeamX = clamp(Math.max(backLineX + 0.14, ballTeamX - 0.06), 0.3, 0.72);
          targetY = clamp(p.baseY * 0.6 + ballY * 0.4 + driftY * 0.6, 0.22, 0.78);
          intent = 'support';
        }
      }
    } else {
      // Defenders push up as a cohesive unit to support midfield & squeeze pitch
      if (p.pos === 'CB') {
        targetTeamX = clamp(backLineX + driftX * 0.45 + meta.lineHeight * 0.15, 0.16, 0.54);
        targetY = clamp(p.baseY + lateralShift * 0.45 + driftY * 0.4, 0.26, 0.74);
        intent = targetTeamX > 0.38 ? 'support' : 'jog';
      } else {
        // Fullbacks: ball-side overlaps high, weak-side tucks into rest-defense 3-back
        if (sameFlank && ballTeamX > 0.34) {
          targetTeamX = clamp(Math.max(backLineX + 0.14, ballTeamX + 0.05), 0.32, 0.8);
          targetY = p.baseY < 0.5 ? 0.095 : 0.905;
          intent = ballTeamX > 0.55 ? 'run_behind' : 'support';
        } else {
          targetTeamX = clamp(backLineX + 0.045, 0.2, 0.58);
          targetY = clamp(p.baseY + (0.5 - p.baseY) * 0.26 + lateralShift * 0.45, 0.22, 0.78);
          intent = 'jog';
        }
      }
    }

    // Apply Touchline Instruction attacking movement bias for user's team
    if (p.side === 'user' && touchlineBehavior) {
      const bias = touchlineBehavior.movementBias;
      if (bias === 'box_crash') {
        if (p.isUser || p.role === 'att' || p.pos === 'CAM') {
          targetTeamX = clamp(Math.max(targetTeamX + 0.06, p.isUser ? 0.84 : 0.78), 0.72, 0.91);
          targetY = clamp(targetY * 0.55 + 0.5 * 0.45, 0.34, 0.66);
          intent = 'box_run';
        }
      } else if (bias === 'shoot_on_sight') {
        if (p.isUser || p.role === 'att' || p.pos === 'CAM') {
          targetTeamX = clamp(Math.max(targetTeamX + 0.04, 0.74), 0.68, 0.89);
          targetY = clamp(targetY * 0.65 + 0.5 * 0.35, 0.3, 0.7);
          intent = 'box_run';
        }
      } else if (bias === 'wide_overlap') {
        if (p.isUser || p.pos === 'LW' || p.pos === 'RW' || p.pos === 'LB' || p.pos === 'RB') {
          targetTeamX = clamp(Math.max(targetTeamX + 0.07, ballTeamX + 0.08), 0.48, 0.88);
          targetY = p.baseY < 0.5 ? 0.085 : 0.915;
          intent = 'run_behind';
        }
      } else if (bias === 'vertical_pass' || bias === 'through_ball') {
        if (p.role === 'att' || (p.isUser && p.role !== 'def')) {
          targetTeamX = clamp(Math.max(targetTeamX + 0.06, frontLineX + 0.045), 0.55, 0.91);
          intent = 'run_behind';
        }
      } else if (bias === 'dribble_foul' && p.isUser) {
        targetTeamX = clamp(Math.max(targetTeamX + 0.04, 0.72), 0.62, 0.84);
        targetY = clamp(ballY < 0.5 ? 0.34 : 0.66, 0.28, 0.72);
        intent = 'support';
      } else if (bias === 'draw_markers') {
        if (p.isUser) {
          targetTeamX = clamp(frontLineX - 0.02, 0.56, 0.82);
          targetY = clamp(p.baseY < 0.5 ? 0.24 : 0.76, 0.18, 0.82);
          intent = 'support';
        } else if (p.role === 'att' || p.pos === 'CAM') {
          targetTeamX = clamp(Math.max(targetTeamX, 0.78), 0.68, 0.9);
          targetY = clamp(0.5 + (ballY < 0.5 ? 0.14 : -0.14), 0.3, 0.7);
          intent = 'box_run';
        }
      } else if (bias === 'hold_up_front') {
        if (p.isUser || p.pos === 'ST') {
          targetTeamX = clamp(Math.max(0.66, Math.min(0.8, ballTeamX + 0.1)), 0.62, 0.82);
          targetY = clamp(0.5 + driftY * 0.4, 0.38, 0.62);
          intent = 'support';
        } else {
          targetTeamX = clamp(targetTeamX - 0.055, 0.18, 0.72);
        }
      } else if (bias === 'hold_possession') {
        if (p.role !== 'def') {
          targetTeamX = clamp(ballTeamX + (p.isUser ? 0.04 : -0.025), 0.28, 0.76);
          targetY = clamp(p.baseY * 0.55 + ballY * 0.45 + driftY * 0.5, 0.18, 0.82);
          intent = 'support';
        }
      } else if (bias === 'drop_deep_defend' || bias === 'wing_cover') {
        targetTeamX = clamp(targetTeamX - 0.05, 0.14, 0.76);
      }
    }

    // Apply Live In-Match Tactics attacking movement modifiers for user's team
    if (p.side === 'user' && liveTactics) {
      if (liveTactics.mentality === 'attacking') {
        if (p.role === 'att' || p.pos === 'CAM' || p.isUser) {
          targetTeamX = clamp(targetTeamX + 0.055, 0.36, 0.92);
          if (p.role === 'att' && runWave > -0.1) intent = 'run_behind';
        } else if (p.role === 'mid') {
          targetTeamX = clamp(targetTeamX + 0.045, 0.28, 0.84);
        }
      } else if (liveTactics.mentality === 'defensive') {
        targetTeamX = clamp(targetTeamX - 0.06, 0.12, 0.82);
        if (p.role === 'def') intent = 'compact';
      }

      if (liveTactics.passing === 'short') {
        if (p.role === 'mid' || p.pos === 'CAM') {
          targetTeamX = clamp(targetTeamX * 0.5 + ballTeamX * 0.5, 0.22, 0.84);
          targetY = clamp(targetY * 0.68 + ballY * 0.32, 0.12, 0.88);
          intent = 'support';
        }
      } else if (liveTactics.passing === 'long_counter') {
        if (p.role === 'att' || (p.isUser && p.role !== 'def')) {
          targetTeamX = clamp(Math.max(targetTeamX + 0.065, frontLineX + 0.06), 0.56, 0.93);
          intent = 'run_behind';
        }
      }
    }

    // Active 1v1 duel lock-on for carrier
    if (activeDuel && idx === activeDuel.carrierIdx) {
      p.tx = clamp(activeDuel.x, 0.08, 0.92);
      p.ty = clamp(activeDuel.y, 0.08, 0.92);
      p.intent = 'run_behind';
      return;
    }

    p.tx = clamp(fromTeamX(dir, targetTeamX), 0.08, 0.92);
    p.ty = clamp(targetY, 0.075, 0.925);
    p.intent = intent;

    if (p.role === 'att' || (p.role === 'mid' && targetTeamX > 0.58)) {
      attackingRunners.push({
        idx,
        p,
        teamXDefView: toTeamX(defDir, p.x),
      });
    }
  });

  // Step 2: Defending team active pressing, cover shadow, compact block & zonal man-marking
  const claimedRunnerIds = new Set<string>();

  defRanked.forEach(({ p, idx }) => {
    const lines = p.side === 'user' ? userLines : oppLines;
    const { dir, meta, ballTeamX, backLineX, midLineX, frontLineX } = lines;
    const driftY = Math.cos(simClock * (0.45 + (p.slotIdx % 3) * 0.15) + p.wanderSeed) * 0.015;

    // Active 1v1 duel lock-on for defender
    if (activeDuel && idx === activeDuel.defIdx) {
      p.tx = clamp(activeDuel.x, 0.08, 0.92);
      p.ty = clamp(activeDuel.y, 0.08, 0.92);
      p.intent = 'press';
      return;
    }

    // 1st Presser sprints to challenge the ball carrier directly
    if (idx === closestDefIdx) {
      const safeJockeyOffset =
        p.side === 'user' && liveTactics?.tackling === 'safe' ? 0.036 : 0.014;
      const pressTeamX = clamp(ballTeamX - safeJockeyOffset, 0.09, 0.9);
      p.tx = fromTeamX(dir, pressTeamX);
      p.ty = clamp(ballY + (p.y >= ballY ? 0.005 : -0.005), 0.08, 0.92);
      p.intent = p.side === 'user' && liveTactics?.tackling === 'safe' ? 'compact' : 'press';
      return;
    }

    // 2nd Defender sprints to cover central lane behind 1st presser
    if (idx === secondDefIdx) {
      const coverTeamX = clamp(ballTeamX - 0.085, 0.11, 0.84);
      p.tx = fromTeamX(dir, coverTeamX);
      p.ty = clamp(ballY * 0.68 + 0.5 * 0.32, 0.14, 0.86);
      p.intent = 'press';
      return;
    }

    // Base Compact Defensive Block target with strong ball-side squeeze & weak-side tuck-in
    const ballSideSqueeze = (ballY - 0.5) * 0.44;
    const isWeakSide = (p.baseY - 0.5) * (ballY - 0.5) < -0.02;
    const weakSideTuck = isWeakSide ? (0.5 - p.baseY) * 0.34 : 0;

    let zoneTeamX =
      p.role === 'def'
        ? backLineX
        : p.role === 'mid'
        ? midLineX + (p.pos === 'CDM' ? -0.035 : p.pos === 'CAM' ? 0.05 : 0)
        : frontLineX;
    if (p.role === 'def' && p.pos !== 'CB') {
      zoneTeamX += 0.02;
    }
    const zoneY = clamp(p.baseY + ballSideSqueeze + weakSideTuck + driftY, 0.12, 0.88);
    const zoneWorldX = fromTeamX(dir, clamp(zoneTeamX, 0.09, 0.78));

    // Check if an unmarked dangerous attacking runner is threatening this defender's zone
    let markedRunner: { p: PitchPlayer; teamX: number } | null = null;
    if (p.role === 'def' || (p.role === 'mid' && (p.pos === 'CDM' || p.pos === 'CM' || p.pos === 'LB' || p.pos === 'RB'))) {
      let bestRunnerDist = 0.25;
      for (const r of attackingRunners) {
        if (claimedRunnerIds.has(r.p.id) || r.idx === carrierIdx) continue;
        // Only pick up threats pushing toward or into our defensive half/third
        if (r.teamXDefView > 0.62) continue;
        const dZone = Math.hypot((r.p.x - zoneWorldX) * 1.65, r.p.y - zoneY);
        if (dZone < bestRunnerDist) {
          bestRunnerDist = dZone;
          markedRunner = { p: r.p, teamX: r.teamXDefView };
        }
      }
    }

    // Apply Touchline Instruction & Live Tactics defensive shape bias for user's defending team
    let resolvedZoneWorldX = zoneWorldX;
    let resolvedZoneY = zoneY;
    let resolvedIntent: PitchPlayer['intent'] | null = null;
    if (p.side === 'user' && (liveTactics?.mentality === 'defensive' || liveTactics?.pressing === 'low_block')) {
      resolvedZoneWorldX = fromTeamX(dir, clamp(zoneTeamX - 0.07, 0.09, 0.54));
      resolvedIntent = 'compact';
    } else if (p.side === 'user' && (liveTactics?.mentality === 'attacking' || liveTactics?.pressing === 'high_press')) {
      resolvedZoneWorldX = fromTeamX(dir, clamp(zoneTeamX + 0.065, 0.18, 0.82));
      if (p.role === 'att' || p.role === 'mid') resolvedIntent = 'press';
    }

    if (p.side === 'user' && touchlineBehavior) {
      const bias = touchlineBehavior.movementBias;
      if (bias === 'drop_deep_defend') {
        const deepX = clamp(zoneTeamX - (p.isUser ? 0.11 : 0.08), 0.09, 0.52);
        resolvedZoneWorldX = fromTeamX(dir, deepX);
        resolvedZoneY = clamp(p.baseY * 0.6 + 0.5 * 0.4 + ballSideSqueeze * 0.55, 0.14, 0.86);
        resolvedIntent = 'compact';
      } else if (bias === 'wing_cover') {
        const coverX = clamp(zoneTeamX - 0.055, 0.1, 0.58);
        resolvedZoneWorldX = fromTeamX(dir, coverX);
        if (p.pos === 'LB' || p.pos === 'RB' || p.pos === 'LW' || p.pos === 'RW' || p.isUser) {
          const flankTarget = ballY < 0.5 ? 0.18 : 0.82;
          resolvedZoneY = clamp(resolvedZoneY * 0.55 + flankTarget * 0.45, 0.1, 0.9);
          resolvedIntent = 'compact';
        }
      } else if (bias === 'cautious_tackle') {
        const holdX = clamp(zoneTeamX - 0.04, 0.1, 0.6);
        resolvedZoneWorldX = fromTeamX(dir, holdX);
        resolvedIntent = 'compact';
      } else if (bias === 'high_press') {
        const pushX = clamp(zoneTeamX + (p.isUser ? 0.12 : 0.08), 0.24, 0.86);
        resolvedZoneWorldX = fromTeamX(dir, pushX);
        if (p.isUser && Math.hypot((p.x - ballX) * 1.65, p.y - ballY) < 0.26) {
          resolvedZoneWorldX = fromTeamX(dir, clamp(ballTeamX - 0.02, 0.18, 0.88));
          resolvedZoneY = clamp(ballY, 0.1, 0.9);
          resolvedIntent = 'press';
        }
      }
    }

    if (markedRunner) {
      claimedRunnerIds.add(markedRunner.p.id);
      const goalSideTeamX = clamp(Math.min(zoneTeamX + 0.04, markedRunner.teamX - 0.042), 0.1, 0.7);
      const goalSideY = clamp(markedRunner.p.y * 0.82 + 0.5 * 0.18, 0.1, 0.9);
      p.tx =
        p.side === 'user' &&
        (touchlineBehavior?.movementBias === 'drop_deep_defend' || liveTactics?.mentality === 'defensive')
          ? resolvedZoneWorldX
          : fromTeamX(dir, goalSideTeamX);
      p.ty = goalSideY;
      p.intent =
        resolvedIntent ??
        (markedRunner.p.intent === 'run_behind' || markedRunner.p.intent === 'box_run'
          ? 'press'
          : 'compact');
    } else {
      const distFromZone = Math.hypot((resolvedZoneWorldX - p.x) * 1.65, resolvedZoneY - p.y);
      p.tx = resolvedZoneWorldX;
      p.ty = resolvedZoneY;
      p.intent =
        resolvedIntent ??
        (distFromZone > 0.16 && meta.pressIntensity >= 0.3 ? 'compact' : 'jog');
    }
  });
}

function updateCelebrationTargets(players: PitchPlayer[], cel: CelebrationState, simClock: number) {
  const mates = players
    .map((p, idx) => ({ p, idx, dist: Math.hypot(p.x - cel.spotX, p.y - cel.spotY) }))
    .filter(({ p }) => p.side === cel.side && p.role !== 'gk' && !p.sentOff)
    .sort((a, b) => a.dist - b.dist);

  mates.forEach(({ p, idx }, rank) => {
    if (idx === cel.scorerIdx) {
      p.tx = cel.spotX;
      p.ty = cel.spotY;
      p.intent = 'box_run';
    } else if (rank < 5) {
      const angle = ((rank - 1) / 4) * Math.PI * 1.45 - Math.PI * 0.72;
      const ringR = 0.075 + (rank % 2) * 0.025;
      p.tx = Math.max(0.08, Math.min(0.92, cel.spotX + Math.cos(angle) * ringR));
      p.ty = Math.max(0.1, Math.min(0.9, cel.spotY + Math.sin(angle) * ringR * 1.25));
      p.intent = 'box_run';
    } else {
      // Distant teammates gently drift toward midfield instead of freezing stiff
      p.tx = Math.max(0.12, Math.min(0.88, p.baseX * 0.75 + 0.125 + Math.sin(simClock + p.wanderSeed) * 0.02));
      p.ty = Math.max(0.12, Math.min(0.88, p.baseY + Math.cos(simClock * 0.8 + p.wanderSeed) * 0.025));
      p.intent = 'jog';
    }
  });
}

function steerPlayersSmoothly(
  players: PitchPlayer[],
  dt: number,
  speedScale: number,
  options?: { allowTightWall?: boolean; captainShoutSide?: 'user' | null; aggressiveSide?: 'user' | null }
) {
  // 5:3 pitch aspect ratio normalization so circular spacing looks equal vertically and horizontally
  const aspect = 1.65;
  const n = players.length;
  const sepFx = new Array<number>(n).fill(0);
  const sepFy = new Array<number>(n).fill(0);
  const relaxDx = new Array<number>(n).fill(0);
  const relaxDy = new Array<number>(n).fill(0);

  for (let i = 0; i < n; i++) {
    const a = players[i];
    if (a.sentOff || a.subbedOut) continue;
    for (let j = i + 1; j < n; j++) {
      const b = players[j];
      if (b.sentOff || b.subbedOut) continue;
      let dx = a.x - b.x;
      let dy = a.y - b.y;
      let d = Math.hypot(dx * aspect, dy);

      const sameSide = a.side === b.side;
      const tightOppWall =
        Boolean(options?.allowTightWall) && sameSide && a.side === 'opp' && a.role !== 'gk' && b.role !== 'gk';
      const minDist = sameSide ? (tightOppWall ? 0.048 : 0.088) : 0.064;

      if (d < minDist) {
        if (d < 0.0005) {
          const fallbackAngle = (i * 1.7 + j * 2.3) % 6.28;
          dx = Math.cos(fallbackAngle) * 0.01;
          dy = Math.sin(fallbackAngle) * 0.01;
          d = Math.hypot(dx * aspect, dy);
        }
        const overlap = (minDist - d) / minDist;
        const push = overlap * overlap * 4.8 * speedScale + overlap * 1.55 * speedScale;
        const nx = (dx * aspect) / d;
        const ny = dy / d;
        const fx = (nx * push) / aspect;
        const fy = ny * push;

        // GK yields slightly less so keepers hold the goal line cleanly
        const weightA = a.role === 'gk' ? 0.3 : 1.0;
        const weightB = b.role === 'gk' ? 0.3 : 1.0;
        sepFx[i] += fx * weightA;
        sepFy[i] += fy * weightA;
        sepFx[j] -= fx * weightB;
        sepFy[j] -= fy * weightB;

        // Gentle positional relaxation scaled by dt prevents overlapping even under compact defending
        const posNudge = (minDist - d) * 0.2 * Math.min(1, dt * 30);
        relaxDx[i] += ((nx * posNudge) / aspect) * weightA;
        relaxDy[i] += ny * posNudge * weightA;
        relaxDx[j] -= ((nx * posNudge) / aspect) * weightB;
        relaxDy[j] -= ny * posNudge * weightB;
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const p = players[i];
    const distToTarget = Math.hypot((p.tx - p.x) * aspect, p.ty - p.y);
    const isSprint =
      !p.sentOff &&
      (p.intent === 'run_behind' ||
        p.intent === 'box_run' ||
        p.intent === 'press' ||
        (p.intent === 'compact' && distToTarget > 0.14));
    const isSupport = !isSprint && !p.sentOff && (p.intent === 'support' || distToTarget > 0.1);

    const shoutMult = options?.captainShoutSide && p.side === options.captainShoutSide && !p.sentOff ? 1.12 : 1.0;
    const aggMult =
      options?.aggressiveSide && p.side === options.aggressiveSide && p.intent === 'press' && !p.sentOff ? 1.08 : 1.0;
    const staminaScale = p.sentOff ? 1.0 : 0.85 + 0.15 * (Math.max(15, Math.min(100, p.stamina)) / 100);
    const smoothRate = (isSprint ? 10.5 : isSupport ? 8.2 : 6.2) * shoutMult * aggMult;
    const targetSmooth = 1 - Math.exp(-smoothRate * dt * speedScale);
    const stiffness = (isSprint ? 15.5 : isSupport ? 12.2 : 9.0) * speedScale * shoutMult * aggMult;
    const damping = 2.08 * Math.sqrt(stiffness);
    const maxSpeed = (isSprint ? 0.62 : isSupport ? 0.46 : 0.34) * speedScale * shoutMult * aggMult * staminaScale;

    p.smoothTx += (p.tx - p.smoothTx) * targetSmooth;
    p.smoothTy += (p.ty - p.smoothTy) * targetSmooth;

    const dx = p.smoothTx - p.x;
    const dy = p.smoothTy - p.y;
    p.vx += (dx * stiffness - p.vx * damping + sepFx[i]) * dt;
    p.vy += (dy * stiffness - p.vy * damping + sepFy[i]) * dt;

    const spd = Math.hypot(p.vx, p.vy);
    if (spd > maxSpeed) {
      const scale = maxSpeed / spd;
      p.vx *= scale;
      p.vy *= scale;
    }

    p.x = Math.max(0.04, Math.min(0.96, p.x + p.vx * dt + relaxDx[i]));
    p.y = Math.max(0.06, Math.min(0.94, p.y + p.vy * dt + relaxDy[i]));
  }
}

export const LiveMatchModal: React.FC<LiveMatchModalProps> = ({ save, plan, onComplete }) => {
  const { player } = save;
  const effectiveProfile = useMemo(() => getEffectivePlayerStats(player), [player]);
  const { userKit, oppKit } = useMemo(
    () => pickKitColors(plan.club.primaryColor, plan.opponent.primaryColor, plan.opponent.secondaryColor),
    [plan.club.primaryColor, plan.opponent.primaryColor, plan.opponent.secondaryColor]
  );

  const startsOnBenchMode = Boolean(plan.startsOnBench && plan.subOnMinute);
  const initialMatchMinute = startsOnBenchMode
    ? Math.max(46, (plan.subOnMinute ?? 65) - 4)
    : 1;
  const initialSecondHalf = startsOnBenchMode;
  const initialTeamScore = startsOnBenchMode ? plan.preSubScore?.team ?? 0 : 0;
  const initialOppScore = startsOnBenchMode ? plan.preSubScore?.opp ?? 0 : 0;
  const initialAmbientIdx = startsOnBenchMode
    ? (() => {
        const idx = plan.ambientEvents.findIndex((a) => a.minute > initialMatchMinute);
        return idx === -1 ? plan.ambientEvents.length : idx;
      })()
    : 0;

  const [minute, setMinute] = useState(initialMatchMinute);
  const [phase, setPhase] = useState<MatchPhase>('playing');
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<SpeedOption>(1);
  const [hoveredOptionId, setHoveredOptionId] = useState<string | null>(null);
  const [secondHalfSwapped, setSecondHalfSwapped] = useState(initialSecondHalf);
  const [isWaitingOnBench, setIsWaitingOnBench] = useState(startsOnBenchMode);
  const [stoppageDisplay, setStoppageDisplay] = useState<StoppageBoardState | null>(null);
  const [stoppageElapsed, setStoppageElapsed] = useState(0);
  const [captainShoutUsed, setCaptainShoutUsed] = useState(false);
  const [captainShoutRemainingMin, setCaptainShoutRemainingMin] = useState(0);
  const effMatchPos = useMemo(() => getEffectiveMatchPosition(save), [save]);
  const initialUserStamina = Math.max(40, Math.min(100, 100 - Math.round(player.fatigue * 0.55)));
  const initialAiPlan = useMemo(
    () =>
      evaluateAiManagerLiveTactics({
        baseTactic: plan.teamTactic,
        minute: initialMatchMinute,
        teamScore: initialTeamScore,
        opponentScore: initialOppScore,
        avgTeamFitness: initialUserStamina,
        userRedCards: 0,
        oppRedCards: 0,
        clubPrestige: plan.club.prestige,
        opponentPrestige: plan.opponent.prestige,
        isSecondHalf: initialSecondHalf,
      }),
    [
      initialMatchMinute,
      initialOppScore,
      initialSecondHalf,
      initialTeamScore,
      initialUserStamina,
      plan.club.prestige,
      plan.opponent.prestige,
      plan.teamTactic,
    ]
  );
  const [aiTacticalPlan, setAiTacticalPlan] = useState<AiManagerTacticalPlan>(initialAiPlan);
  const [halfTimeTactic, setHalfTimeTactic] = useState<HalfTimeTacticId>(initialAiPlan.halfTimeTactic);
  const [liveTactics, setLiveTactics] = useState<LiveMatchTactics>(initialAiPlan.liveTactics);
  const [userFitness, setUserFitness] = useState<number>(initialUserStamina);
  const [activeInstruction, setActiveInstruction] = useState<ManagerInstruction | null>(
    () => plan.managerInstruction ?? null
  );
  const [subbedOffMinute, setSubbedOffMinute] = useState<number | null>(null);
  const [subbedOffReason, setSubbedOffReason] = useState<SubbedOffReason | undefined>(undefined);
  const [matchInjuryWeeks, setMatchInjuryWeeks] = useState<number>(0);
  const [activeSubBoard, setActiveSubBoard] = useState<SubstitutionBoardBanner | null>(null);
  const subBoardTimerRef = useRef<number | null>(null);
  const confirmSubmittedRef = useRef(false);
  const [instructionRatingApplied, setInstructionRatingApplied] = useState(false);
  const [neglectWarningText, setNeglectWarningText] = useState<string | null>(null);
  const [matchStats, setMatchStats] = useState<MatchStatsState>({
    userPossTicks: 1,
    oppPossTicks: 1,
    userShots: 0,
    oppShots: 0,
    userShotsOnTarget: 0,
    oppShotsOnTarget: 0,
    userPassesCompleted: 0,
    userFouls: 0,
    oppFouls: 0,
    userYellows: 0,
    oppYellows: 0,
    userReds: 0,
    oppReds: 0,
    playerYellows: 0,
    playerReds: 0,
    userTackles: 0,
    oppTackles: 0,
    userKeyPasses: 0,
    userInterceptions: 0,
    userTurnovers: 0,
    userBoxEntries: 0,
    userFoulsCommitted: 0,
  });

  const [teamScore, setTeamScore] = useState(initialTeamScore);
  const [opponentScore, setOpponentScore] = useState(initialOppScore);
  const [playerGoals, setPlayerGoals] = useState(0);
  const [playerAssists, setPlayerAssists] = useState(0);
  const [rating, setRating] = useState(plan.initialRating);

  const [activeDecision, setActiveDecision] = useState<MatchDecisionPrompt | null>(null);
  const [latestOutcome, setLatestOutcome] = useState<MatchDecisionOutcome | null>(null);
  const [liveBanner, setLiveBanner] = useState<{
    id: string;
    kind: 'goal' | 'opp_goal' | 'spotlight';
    title: string;
    subtitle: string;
    accentColor: string;
  } | null>(() =>
    startsOnBenchMode
      ? {
          id: 'bench_start_banner',
          kind: 'spotlight',
          title: `ออกสตาร์ตที่ม้านั่งสำรอง · รอลง น.${plan.subOnMinute}'`,
          subtitle: 'วอร์มอัปข้างสนาม — โอกาสเปลี่ยนตัวลงสนามช่วงครึ่งหลังกำลังมา',
          accentColor: '#FBBF24',
        }
      : plan.spotlight
      ? {
          id: 'kickoff_spotlight',
          kind: 'spotlight',
          title: plan.spotlight.title,
          subtitle: plan.spotlight.expectationText,
          accentColor:
            plan.spotlight.accentTone === 'rose'
              ? '#FB7185'
              : plan.spotlight.accentTone === 'gold'
              ? '#FBBF24'
              : '#38BDF8',
        }
      : null
  );
  const bannerTimerRef = useRef<number | null>(null);
  const [events, setEvents] = useState<MatchEvent[]>(() =>
    startsOnBenchMode && plan.preSubScore?.events?.length
      ? plan.preSubScore.events
      : [
          {
            minute: 1,
            type: 'KICKOFF',
            eventKind: 'kickoff',
            teamId: plan.club.id,
            teamShortCode: plan.club.shortCode,
            teamSide: 'user',
            isUserPlayer: !startsOnBenchMode,
            text: `${
              plan.isPreSeasonTrial ? 'เริ่มเกมคัดตัวปรีซีซั่น!' : 'เริ่มเกม!'
            } ${plan.club.name} (${plan.teamFormation} · ${TACTICS_META[plan.teamTactic].shortLabel}) ดวล ${plan.opponent.name} (${plan.opponentFormation})`,
            isPlayerHighlight: false,
          },
        ]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const showLiveBanner = useCallback(
    (
      kind: 'goal' | 'opp_goal' | 'spotlight',
      title: string,
      subtitle: string,
      accentColor: string,
      durationMs = 1350
    ) => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      setLiveBanner({
        id: `${kind}_${Date.now()}`,
        kind,
        title,
        subtitle,
        accentColor,
      });
      bannerTimerRef.current = window.setTimeout(() => {
        setLiveBanner(null);
      }, durationMs);
    },
    []
  );

  const showSubstitutionBoard = useCallback((banner: Omit<SubstitutionBoardBanner, 'id'>) => {
    if (subBoardTimerRef.current) window.clearTimeout(subBoardTimerRef.current);
    setActiveSubBoard({
      ...banner,
      id: `sub_board_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    });
    subBoardTimerRef.current = window.setTimeout(() => {
      setActiveSubBoard(null);
    }, 3400);
  }, []);

  useEffect(() => {
    if (plan.spotlight || startsOnBenchMode) {
      bannerTimerRef.current = window.setTimeout(() => {
        setLiveBanner(null);
      }, 1700);
    }
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      if (subBoardTimerRef.current) window.clearTimeout(subBoardTimerRef.current);
    };
  }, [plan.spotlight, startsOnBenchMode]);

  const resolvedRosters = useMemo(() => {
    const userSlotIdx = resolvePlayerSlotInFormation(
      plan.teamFormation,
      effMatchPos.primary,
      effMatchPos.secondary
    ).slotIndex;
    const userRoster =
      plan.userRoster ??
      buildMatchTeamRoster({
        club: plan.club,
        slots: FORMATION_SLOTS[plan.teamFormation],
        isUserTeam: true,
        userSlotIndex: userSlotIdx,
        startsOnBench: startsOnBenchMode,
        player,
        clubSquad: save.clubSquad,
      });
    const userAvoidNames = [
      player.name,
      ...userRoster.starters.map((p) => p.name),
      ...(userRoster.bench ?? []).map((p) => p.name),
    ];
    const oppRoster =
      plan.oppRoster ??
      buildMatchTeamRoster({
        club: plan.opponent,
        slots: FORMATION_SLOTS[plan.opponentFormation],
        isUserTeam: false,
        avoidNames: userAvoidNames,
      });
    return { userRoster, oppRoster };
  }, [effMatchPos.primary, effMatchPos.secondary, plan.club, plan.oppRoster, plan.opponent, plan.opponentFormation, plan.teamFormation, plan.userRoster, player, save.clubSquad, startsOnBenchMode]);

  const benchPoolRef = useRef<{ user: MatchRosterPlayer[]; opp: MatchRosterPlayer[] }>({
    user: [...(resolvedRosters.userRoster.bench ?? [])],
    opp: [...(resolvedRosters.oppRoster.bench ?? [])],
  });

  const stateRef = useRef({
    minuteFloat: initialMatchMinute,
    simClock: 0,
    nextDecisionIdx: 0,
    nextAmbientIdx: initialAmbientIdx,
    phase: 'playing' as MatchPhase,
    paused: false,
    speed: 1 as SpeedOption,
    hoveredOptionId: null as string | null,
    activeDecisionRef: null as MatchDecisionPrompt | null,
    possession: 'user' as 'user' | 'opp',
    possessionShiftTimer: 3.4,
    pendingDecision: null as MatchDecisionPrompt | null,
    stagingTimer: 0,
    half: (initialSecondHalf ? 2 : 1) as 1 | 2,
    halfTimeTactic: initialAiPlan.halfTimeTactic as HalfTimeTacticId,
    aiTacticalModeKey: initialAiPlan.modeKey,
    lastAiTacticalSwitchMin: -10,
    liveTactics: initialAiPlan.liveTactics as LiveMatchTactics,
    secondHalfSwapped: initialSecondHalf,
    subbedOn: !startsOnBenchMode,
    subOnMinute: plan.subOnMinute ?? null,
    halfIncidentPoints: 0,
    firstHalfAdded: null as number | null,
    secondHalfAdded: null as number | null,
    tackleCooldown: 1.6,
    offsideCooldown: 0,
    offsideOverlay: null as OffsideOverlay | null,
    activeDuel: null as ActiveDuel | null,
    setPiece: null as ActiveSetPiece | null,
    statsSyncTimer: 0,
    userSubsUsed: 0,
    oppSubsUsed: 0,
    nextUserAiSubMin: 56 + Math.floor(Math.random() * 6),
    nextOppSubMin: 55 + Math.floor(Math.random() * 6),
    subbedOffReason: undefined as SubbedOffReason | undefined,
    matchInjuryWeeks: 0,
    injuryOccurred: false,
    stats: {
      userPossTicks: 1,
      oppPossTicks: 1,
      userShots: 0,
      oppShots: 0,
      userShotsOnTarget: 0,
      oppShotsOnTarget: 0,
      userPassesCompleted: 0,
      userFouls: 0,
      oppFouls: 0,
      userYellows: 0,
      oppYellows: 0,
      userReds: 0,
      oppReds: 0,
      playerYellows: 0,
      playerReds: 0,
      userTackles: 0,
      oppTackles: 0,
      userKeyPasses: 0,
      userInterceptions: 0,
      userTurnovers: 0,
      userBoxEntries: 0,
      userFoulsCommitted: 0,
    } as MatchStatsState,
    players: (() => {
      const basePlayers = createInitialPitchPlayers(
        plan.teamFormation,
        plan.opponentFormation,
        effMatchPos.primary,
        effMatchPos.secondary,
        player.avatar.squadNumber,
        initialUserStamina,
        resolvedRosters.userRoster,
        resolvedRosters.oppRoster,
        plan.club.shortCode,
        plan.opponent.shortCode,
        player.name
      );
      if (!initialSecondHalf) return basePlayers;
      return basePlayers.map((p) => {
        const bx = 1 - p.baseX;
        const by = 1 - p.baseY;
        const onBench = Boolean(p.isUser && startsOnBenchMode);
        return {
          ...p,
          baseX: bx,
          baseY: by,
          x: onBench ? 0.5 : bx,
          y: onBench ? 0.965 : by,
          tx: onBench ? 0.5 : bx,
          ty: onBench ? 0.965 : by,
          smoothTx: onBench ? 0.5 : bx,
          smoothTy: onBench ? 0.965 : by,
        };
      });
    })(),
    ball: {
      x: 0.5,
      y: 0.5,
      z: 0,
      carrierIdx: 6,
      dribbleTimer: 0.75,
      activePass: null,
      queuedLegs: [],
      trail: [],
      fadingVectors: [],
    } as BallState,
    flash: null as PitchFlash | null,
    sparks: [] as ParticleSpark[],
    rings: [] as ImpactRing[],
    netRipples: [] as NetRipple[],
    celebration: null as CelebrationState | null,
    shake: null as ScreenShake | null,
    pendingOutcome: null as PendingOutcomeContext | null,
    pendingAmbientGoals: { user: 0, opp: 0 },
    lastScoringSide: null as 'user' | 'opp' | null,
    kickoffResetTimer: 0,
    halfTimeWhistlePlayed: false,
    animTimer: 0,
    outcomeTimer: 0,
    captainShoutUntilMin: null as number | null,
    captainShoutActive: false,
    activeInstruction: (plan.managerInstruction ?? null) as ManagerInstruction | null,
    instructionHistoryIds: (plan.managerInstruction ? [plan.managerInstruction.id] : []) as ManagerInstructionId[],
    goalsConcededAtInstrSwitch: 0,
    neglectStrikes: 0,
    subbedOffMinute: null as number | null,
    subWarningIssued: false,
    lastBoxEntryMin: -10,
    instructionRatingApplied: false,
  });

  const liveMetricsRef = useRef({
    teamScore: initialTeamScore,
    opponentScore: initialOppScore,
    playerGoals: 0,
    playerAssists: 0,
    rating: plan.initialRating,
  });
  useEffect(() => {
    liveMetricsRef.current = { teamScore, opponentScore, playerGoals, playerAssists, rating };
  }, [teamScore, opponentScore, playerGoals, playerAssists, rating]);

  useEffect(() => {
    if (phase === 'halftime') {
      sfx.setBgmMode('ambient');
      return;
    }
    const isKeyMoment =
      phase === 'staging' || phase === 'decision' || phase === 'animating_outcome';
    sfx.setBgmMode(isKeyMoment ? 'key_moment' : 'matchday');
  }, [phase]);

  useEffect(() => {
    sfx.setLateGameIntensity(minute >= 75 && phase !== 'fulltime' && phase !== 'halftime');
  }, [minute, phase]);

  useEffect(() => {
    return () => {
      sfx.setLateGameIntensity(false);
      sfx.setBgmMode('ambient');
    };
  }, []);

  useEffect(() => {
    stateRef.current.phase = phase;
  }, [phase]);

  useEffect(() => {
    stateRef.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    stateRef.current.speed = speed;
  }, [speed]);

  useEffect(() => {
    stateRef.current.hoveredOptionId = hoveredOptionId;
  }, [hoveredOptionId]);

  useEffect(() => {
    stateRef.current.activeDecisionRef = activeDecision;
  }, [activeDecision]);

  useEffect(() => {
    stateRef.current.liveTactics = liveTactics;
  }, [liveTactics]);

  const spawnSparks = useCallback(
    (x: number, y: number, count: number, colors: string[], speedRange: [number, number], ttl = 0.55) => {
      const st = stateRef.current;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
        st.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd * 1.4,
          radius: 1.8 + Math.random() * 2.2,
          color: colors[i % colors.length],
          ttl: ttl * (0.75 + Math.random() * 0.45),
          maxTtl: ttl,
        });
      }
    },
    []
  );

  const triggerShake = useCallback((intensity: number, duration: number) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    stateRef.current.shake = { intensity, ttl: duration, maxTtl: duration };
  }, []);

  const triggerGoalEffects = useCallback(
    (side: 'user' | 'opp', hitX: number, hitY: number, bannerText: string, scorerIdx: number) => {
      const st = stateRef.current;
      const swapped = st.secondHalfSwapped;
      const teamColor = side === 'user' ? userKit : oppKit;
      const netSide: 'left' | 'right' =
        side === 'user' ? (swapped ? 'left' : 'right') : swapped ? 'right' : 'left';

      st.halfIncidentPoints += 0.6;
      st.netRipples.push({
        side: netSide,
        hitY,
        ttl: 0.7,
        maxTtl: 0.7,
        color: teamColor,
      });
      st.rings.push({
        x: hitX,
        y: hitY,
        maxRadius: 0.085,
        color: teamColor,
        secondaryColor: '#FBBF24',
        ttl: 0.65,
        maxTtl: 0.65,
        kind: 'goal',
      });
      spawnSparks(hitX, hitY, 20, [teamColor, '#FBBF24', '#FFFFFF'], [0.1, 0.34], 0.68);
      triggerShake(5.5, 0.36);

      const spotX = side === 'user' ? (swapped ? 0.125 : 0.875) : swapped ? 0.875 : 0.125;
      const spotY = hitY < 0.5 ? 0.24 : 0.76;
      st.celebration = {
        side,
        spotX,
        spotY,
        scorerIdx,
        ttl: 1.9,
        maxTtl: 1.9,
      };

      st.flash = {
        text: bannerText,
        subText: side === 'user' ? plan.club.shortCode : plan.opponent.shortCode,
        color: isLightColor(teamColor) ? '#0F172A' : '#FFFFFF',
        bgColor: teamColor,
        isGoal: true,
        ttl: 2.1,
        maxTtl: 2.1,
      };

      showLiveBanner(
        side === 'user' ? 'goal' : 'opp_goal',
        bannerText,
        side === 'user' ? `${plan.club.name} ทำประตู!` : `${plan.opponent.name} ตีไข่/ทำประตู`,
        teamColor,
        1800
      );
    },
    [oppKit, plan.club.name, plan.club.shortCode, plan.opponent.name, plan.opponent.shortCode, showLiveBanner, spawnSparks, triggerShake, userKit]
  );

  const pickFreshSubJersey = useCallback((players: PitchPlayer[], side: 'user' | 'opp'): number => {
    const used = new Set(players.filter((p) => p.side === side).map((p) => p.jersey));
    const preferred = [12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 27, 29, 31];
    for (const num of preferred) {
      if (!used.has(num)) return num;
    }
    for (let n = 12; n <= 99; n++) {
      if (!used.has(n)) return n;
    }
    return 18;
  }, []);

  const pickBenchReplacement = useCallback(
    (
      side: 'user' | 'opp',
      preferRole: PitchPlayer['role'],
      players: PitchPlayer[],
      excludeUser = true
    ): { id: string; name: string; jerseyNumber: number; isUserPlayer: boolean } => {
      const pool = benchPoolRef.current[side];
      const candidates = pool.filter((b) => (!excludeUser || !b.isUserPlayer) && b.role !== 'gk');
      const roleMatch = candidates.find((b) => b.role === preferRole) ?? candidates[0];
      if (roleMatch) {
        benchPoolRef.current[side] = pool.filter((b) => b.id !== roleMatch.id);
        return {
          id: roleMatch.id,
          name: roleMatch.name,
          jerseyNumber: roleMatch.jerseyNumber,
          isUserPlayer: Boolean(roleMatch.isUserPlayer),
        };
      }
      const fallbackJersey = pickFreshSubJersey(players, side);
      const teamCode = side === 'user' ? plan.club.shortCode : plan.opponent.shortCode;
      return {
        id: `${teamCode}_sub_${fallbackJersey}`,
        name: `${teamCode} #${fallbackJersey}`,
        jerseyNumber: fallbackJersey,
        isUserPlayer: false,
      };
    },
    [pickFreshSubJersey, plan.club.shortCode, plan.opponent.shortCode]
  );

  const pickOppMatchActors = useCallback(
    (
      players: PitchPlayer[],
      allowAssist = true
    ): {
      scorer: { id: string; name: string; jerseyNumber: number };
      assist?: { id: string; name: string; jerseyNumber: number };
    } => {
      const active = players.filter(
        (p) => p.side === 'opp' && p.role !== 'gk' && !p.sentOff && !p.subbedOut
      );
      const pool = active.length > 0 ? active : players.filter((p) => p.side === 'opp');
      const weighted: PitchPlayer[] = [];
      for (const p of pool) {
        const w = p.role === 'att' ? 5 : p.role === 'mid' ? 3 : 1;
        for (let i = 0; i < w; i++) weighted.push(p);
      }
      const scorerP = weighted[Math.floor(Math.random() * weighted.length)] ?? pool[0];
      const scorer = scorerP
        ? { id: scorerP.playerId, name: scorerP.playerName, jerseyNumber: scorerP.jersey }
        : { id: `${plan.opponent.shortCode}_#9`, name: `${plan.opponent.shortCode} #9`, jerseyNumber: 9 };
      if (!allowAssist) return { scorer };
      const assistPool = pool.filter((p) => p.playerId !== scorer.id);
      const assistP = assistPool[Math.floor(Math.random() * assistPool.length)];
      return {
        scorer,
        assist: assistP
          ? { id: assistP.playerId, name: assistP.playerName, jerseyNumber: assistP.jersey }
          : undefined,
      };
    },
    [plan.opponent.shortCode]
  );

  const executeUserSubOff = useCallback(
    (
      eventMinute: number,
      reason: SubbedOffReason,
      reasonDetailTh: string,
      injuryWeeks = 0
    ) => {
      const st = stateRef.current;
      if (st.subbedOffMinute !== null) return;
      const clampedMin = Math.max(1, Math.min(89, Math.round(eventMinute)));
      st.subbedOffMinute = clampedMin;
      st.subbedOffReason = reason;
      setSubbedOffMinute(clampedMin);
      setSubbedOffReason(reason);
      if (injuryWeeks > 0) {
        st.matchInjuryWeeks = injuryWeeks;
        st.injuryOccurred = true;
        setMatchInjuryWeeks(injuryWeeks);
      }

      const userP = st.players.find((p) => p.isUser);
      const oldJersey = userP?.jersey ?? player.avatar.squadNumber;
      const incoming = pickBenchReplacement('user', userP?.role ?? 'mid', st.players, true);
      if (userP) {
        const subOffFitness = Math.max(0, Math.min(100, Math.round(userP.stamina)));
        setUserFitness(subOffFitness);
        userP.isUser = false;
        userP.playerId = incoming.id;
        userP.playerName = incoming.name;
        userP.jersey = incoming.jerseyNumber;
        userP.yellowCards = 0;
        userP.sentOff = false;
        userP.injured = false;
        userP.stamina = 96;
        userP.justSubbedInTtl = 3.2;
        userP.x = 0.5;
        userP.y = 0.96;
        userP.vx = 0;
        userP.vy = 0;
        st.userSubsUsed += 1;
      }

      st.nextDecisionIdx = plan.decisions.length;
      st.speed = 4;
      setSpeed(4);
      setNeglectWarningText(`ถูกเปลี่ยนตัวออก น.${clampedMin}': ${reasonDetailTh}`);

      if (reason === 'injury') {
        sfx.playInjury();
      } else {
        sfx.playFoul();
      }

      showSubstitutionBoard({
        side: 'user',
        teamShortCode: plan.club.shortCode,
        teamColor: userKit,
        minute: clampedMin,
        outJersey: oldJersey,
        outLabel: player.name,
        inJersey: incoming.jerseyNumber,
        inLabel: incoming.name,
        reasonTh: reasonDetailTh,
        isUserSubOff: true,
      });

      st.flash = {
        text: `เปลี่ยนตัวออก น.${clampedMin}'`,
        subText: reasonDetailTh,
        color: '#FB7185',
        ttl: 2.2,
        maxTtl: 2.2,
      };
      showLiveBanner(
        'opp_goal',
        `เปลี่ยนตัว ${player.name} ออก (${clampedMin}')`,
        `${reasonDetailTh} — กำลังจำลองเวลาที่เหลือจนจบเกม`,
        '#FB7185',
        2600
      );
      setEvents((prev) => [
        ...prev,
        {
          minute: clampedMin,
          type: 'SUB',
          eventKind: 'substitution',
          teamId: plan.club.id,
          teamName: plan.club.name,
          teamShortCode: plan.club.shortCode,
          teamSide: 'user',
          playerId: player.name,
          playerName: player.name,
          jerseyNumber: oldJersey,
          isUserPlayer: true,
          substitution: {
            inPlayerId: incoming.id,
            inPlayerName: incoming.name,
            inJersey: incoming.jerseyNumber,
            inIsUserPlayer: false,
            outPlayerId: player.name,
            outPlayerName: player.name,
            outJersey: oldJersey,
            outIsUserPlayer: true,
            reason: reasonDetailTh,
          },
          text: `${clampedMin}' Sub (${plan.club.shortCode}): #${incoming.jerseyNumber} ${incoming.name} ON for #${oldJersey} ${player.name} (${reasonDetailTh})`,
          isPlayerHighlight: true,
        },
      ]);
    },
    [pickBenchReplacement, plan.club.id, plan.club.name, plan.club.shortCode, plan.decisions.length, player.avatar.squadNumber, player.name, showLiveBanner, showSubstitutionBoard, userKit]
  );

  const executeAiSubstitution = useCallback(
    (
      side: 'user' | 'opp',
      eventMinute: number,
      forcedTargetIdx?: number,
      forcedReasonTh?: string
    ) => {
      const st = stateRef.current;
      const used = side === 'user' ? st.userSubsUsed : st.oppSubsUsed;
      if (used >= 3) return false;

      let candidateIdx = forcedTargetIdx ?? -1;
      if (
        candidateIdx < 0 ||
        !st.players[candidateIdx] ||
        st.players[candidateIdx].side !== side ||
        st.players[candidateIdx].isUser ||
        st.players[candidateIdx].role === 'gk' ||
        st.players[candidateIdx].sentOff
      ) {
        const pool = st.players
          .map((p, idx) => ({
            p,
            idx,
            score: (100 - p.stamina) + (p.yellowCards > 0 ? 18 : 0) + (p.role === 'att' || p.role === 'mid' ? 6 : 0),
          }))
          .filter(({ p }) => p.side === side && !p.isUser && p.role !== 'gk' && !p.sentOff && !p.subbedOut)
          .sort((a, b) => b.score - a.score);
        if (pool.length === 0) return false;
        candidateIdx = pool[0].idx;
      }

      const target = st.players[candidateIdx];
      if (!target) return false;

      const clampedMin = Math.max(1, Math.min(89, Math.round(eventMinute)));
      const oldJersey = target.jersey;
      const oldPlayerId = target.playerId;
      const oldPlayerName = target.playerName;
      const hadYellow = target.yellowCards > 0;
      const incoming = pickBenchReplacement(side, target.role, st.players, true);

      target.playerId = incoming.id;
      target.playerName = incoming.name;
      target.jersey = incoming.jerseyNumber;
      target.yellowCards = 0;
      target.injured = false;
      target.stamina = 96;
      target.justSubbedInTtl = 3.0;
      target.cardIndicatorTtl = 0;
      target.cardIndicatorType = null;
      target.x = 0.5;
      target.y = side === 'user' ? 0.96 : 0.04;
      target.vx = 0;
      target.vy = 0;

      if (side === 'user') st.userSubsUsed += 1;
      else st.oppSubsUsed += 1;

      const teamObj = side === 'user' ? plan.club : plan.opponent;
      const teamCode = teamObj.shortCode;
      const teamColor = side === 'user' ? userKit : oppKit;
      const reasonTh =
        forcedReasonTh ||
        (hadYellow
          ? 'ปรับแท็กติก/เลี่ยงใบแดง'
          : 'เติมความสดในครึ่งหลัง');

      showSubstitutionBoard({
        side,
        teamShortCode: teamCode,
        teamColor,
        minute: clampedMin,
        outJersey: oldJersey,
        outLabel: oldPlayerName,
        inJersey: incoming.jerseyNumber,
        inLabel: incoming.name,
        reasonTh,
      });

      setEvents((prev) => [
        ...prev,
        {
          minute: clampedMin,
          type: 'SUB',
          eventKind: 'substitution',
          teamId: teamObj.id,
          teamName: teamObj.name,
          teamShortCode: teamCode,
          teamSide: side,
          playerId: incoming.id,
          playerName: incoming.name,
          jerseyNumber: incoming.jerseyNumber,
          isUserPlayer: false,
          substitution: {
            inPlayerId: incoming.id,
            inPlayerName: incoming.name,
            inJersey: incoming.jerseyNumber,
            inIsUserPlayer: false,
            outPlayerId: oldPlayerId,
            outPlayerName: oldPlayerName,
            outJersey: oldJersey,
            outIsUserPlayer: false,
            reason: reasonTh,
          },
          text: `${clampedMin}' Sub (${teamCode}): #${incoming.jerseyNumber} ${incoming.name} ON for #${oldJersey} ${oldPlayerName} (${reasonTh})`,
          isPlayerHighlight: false,
        },
      ]);
      return true;
    },
    [oppKit, pickBenchReplacement, plan.club, plan.opponent, showSubstitutionBoard, userKit]
  );

  const registerNeglectStrike = useCallback(
    (reasonTh: string, eventMinute: number) => {
      const st = stateRef.current;
      if (st.subbedOffMinute !== null || !st.activeInstruction) return;
      st.neglectStrikes += 1;
      const strikeLimit = plan.isClubCaptain ? 3 : 2;
      const minSubMinute = plan.isClubCaptain ? 70 : 56;
      const clampedMin = Math.max(1, Math.min(89, Math.round(eventMinute)));

      if (st.neglectStrikes === 1 && !st.subWarningIssued) {
        st.subWarningIssued = true;
        setNeglectWarningText(`โค้ชตะโกนเตือน: ${reasonTh}`);
        st.flash = {
          text: 'คำเตือนจากโค้ช!',
          subText: reasonTh,
          color: '#F59E0B',
          ttl: 1.65,
          maxTtl: 1.65,
        };
        setEvents((prev) => [
          ...prev,
          {
            minute: clampedMin,
            type: 'CHANCE',
            eventKind: 'coach_note',
            teamId: plan.club.id,
            teamShortCode: plan.club.shortCode,
            teamSide: 'user',
            playerId: player.name,
            playerName: player.name,
            jerseyNumber: player.avatar.squadNumber,
            isUserPlayer: true,
            text: `โค้ชข้างสนามส่งสัญญาณเตือน ${player.name}: ${reasonTh}`,
            isPlayerHighlight: true,
          },
        ]);
      }

      if (st.neglectStrikes >= strikeLimit && clampedMin >= minSubMinute && clampedMin <= 86) {
        const subProb = plan.isClubCaptain ? 0.3 : 0.8;
        if (Math.random() < subProb) {
          executeUserSubOff(
            clampedMin,
            'neglect',
            `${reasonTh}${plan.isClubCaptain ? ' (กัปตันขัดคำสั่งซ้ำ)' : ''}`
          );
        } else if (plan.isClubCaptain) {
          setNeglectWarningText(`โค้ชไม่พอใจ แต่ปลอกแขนกัปตันช่วยให้อยู่ในสนามต่อ`);
          st.flash = {
            text: 'โค้ชเข้มงวด · กัปตันประคองต่อ',
            subText: reasonTh,
            color: '#FBBF24',
            ttl: 1.5,
            maxTtl: 1.5,
          };
        }
      }
    },
    [executeUserSubOff, plan.isClubCaptain, player.name]
  );

  const applyPendingOutcome = useCallback(
    (ctx: PendingOutcomeContext) => {
      if (ctx.applied) return;
      ctx.applied = true;
      const { outcome, prompt, chosenOptionId } = ctx;
      const chosenOpt = prompt.options.find((o) => o.id === chosenOptionId);
      const st = stateRef.current;
      let eventToPush: MatchEvent = outcome.event;
      const extraOutcomeEvents: MatchEvent[] = [];

      if (outcome.outcomeType === 'GOAL') {
        st.stats.userShots += 1;
        st.stats.userShotsOnTarget += 1;
        st.stats.userBoxEntries += 1;
      } else if (outcome.outcomeType === 'KEY_PASS') {
        st.stats.userShots += 1;
        st.stats.userShotsOnTarget += 1;
        st.stats.userKeyPasses += 1;
        st.stats.userPassesCompleted += 1;
      } else if (outcome.outcomeType === 'ASSIST') {
        st.stats.userPassesCompleted += 1;
        st.stats.userKeyPasses += 1;
      } else if (outcome.outcomeType === 'TACKLE') {
        st.stats.userTackles += 1;
        st.stats.userInterceptions += 1;
      } else if (outcome.outcomeType === 'YELLOW') {
        st.stats.userFouls += 1;
        st.stats.userFoulsCommitted += 1;
        st.stats.userYellows += 1;
        st.stats.playerYellows += 1;
        st.halfIncidentPoints += 0.7;
        const userP = st.players.find((p) => p.isUser);
        if (userP && userP.yellowCards >= 1) {
          userP.yellowCards = 2;
          userP.sentOff = true;
          userP.cardIndicatorType = 'red';
          userP.cardIndicatorTtl = 2.6;
          st.stats.userReds += 1;
          st.stats.playerReds += 1;
          if (st.subbedOffMinute === null) {
            st.subbedOffMinute = outcome.event.minute;
            setSubbedOffMinute(outcome.event.minute);
            st.nextDecisionIdx = plan.decisions.length;
            st.speed = 4;
            setSpeed(4);
            setNeglectWarningText(`ใบเหลืองที่ 2 เป็นใบแดงไล่ออก น.${outcome.event.minute}' — กำลังจำลองเวลาที่เหลือ`);
            showLiveBanner(
              'opp_goal',
              `ใบเหลืองที่ 2 เป็นใบแดง! (${outcome.event.minute}')`,
              `${player.name} ถูกไล่ออกจากสนาม`,
              '#EF4444',
              2600
            );
          }
          eventToPush = {
            ...outcome.event,
            type: 'YELLOW',
            eventKind: 'red_card',
            cardType: 'red',
            teamId: plan.club.id,
            teamName: plan.club.name,
            teamShortCode: plan.club.shortCode,
            teamSide: 'user',
            playerId: player.name,
            playerName: player.name,
            jerseyNumber: userP.jersey,
            isUserPlayer: true,
            text: `ใบเหลืองที่ 2 เป็นใบแดงไล่ออก! [${plan.club.shortCode}] #${userP.jersey} ${player.name} ถูกไล่ออกจากสนาม`,
            isPlayerHighlight: true,
          };
        } else if (userP) {
          userP.yellowCards = 1;
          userP.cardIndicatorType = 'yellow';
          userP.cardIndicatorTtl = 2.2;
          eventToPush = {
            ...outcome.event,
            eventKind: 'yellow_card',
            cardType: 'yellow',
            jerseyNumber: outcome.event.jerseyNumber ?? userP.jersey,
            isUserPlayer: true,
          };
        }
      } else if (outcome.outcomeType === 'SAVE') {
        st.stats.oppShots += 1;
        st.stats.oppShotsOnTarget += 1;
      } else if (outcome.outcomeType === 'CHANCE') {
        st.stats.userShots += 1;
        if (chosenOpt?.actionKind === 'pass' || chosenOpt?.actionKind === 'dribble') {
          st.stats.userTurnovers += 1;
        }
      }
      if (outcome.opponentGoalDelta > 0) {
        st.stats.oppShots += 1;
        st.stats.oppShotsOnTarget += 1;
        for (let g = 0; g < outcome.opponentGoalDelta; g++) {
          const { scorer, assist } = pickOppMatchActors(st.players, Math.random() < 0.72);
          const assistSuffix = assist ? ` (Assist: #${assist.jerseyNumber} ${assist.name})` : '';
          extraOutcomeEvents.push({
            minute: outcome.event.minute,
            type: 'CHANCE',
            eventKind: 'goal',
            teamId: plan.opponent.id,
            teamName: plan.opponent.name,
            teamShortCode: plan.opponent.shortCode,
            teamSide: 'opp',
            playerId: scorer.id,
            playerName: scorer.name,
            jerseyNumber: scorer.jerseyNumber,
            isUserPlayer: false,
            assistPlayerId: assist?.id,
            assistPlayerName: assist?.name,
            assistJerseyNumber: assist?.jerseyNumber,
            assistIsUserPlayer: false,
            text: `${outcome.event.minute}' Goal (${plan.opponent.shortCode}): #${scorer.jerseyNumber} ${scorer.name}${assistSuffix}`,
            isPlayerHighlight: false,
          });
        }
      }
      setMatchStats({ ...st.stats });
      setTeamScore((s) => s + outcome.teamGoalDelta);
      setOpponentScore((s) => s + outcome.opponentGoalDelta);
      setPlayerGoals((g) => g + outcome.playerGoalDelta);
      setPlayerAssists((a) => a + outcome.playerAssistDelta);
      setRating((r) => Number(Math.max(5.0, Math.min(10.0, r + outcome.ratingDelta)).toFixed(1)));
      setEvents((prev) => [...prev, eventToPush, ...extraOutcomeEvents]);
    },
    [pickOppMatchActors, plan.club.id, plan.club.name, plan.club.shortCode, plan.decisions.length, plan.opponent.id, plan.opponent.name, plan.opponent.shortCode, player.name, showLiveBanner]
  );

  const resetBallToCenterKickoff = useCallback((kickingSide: 'user' | 'opp') => {
    const st = stateRef.current;
    const taker = findTransitionReceiver(st.players, kickingSide, 0.5, 0.5, ['mid', 'att']);
    st.possession = kickingSide;
    st.ball.x = 0.5;
    st.ball.y = 0.5;
    st.ball.z = 0;
    st.ball.carrierIdx = taker.idx;
    st.ball.dribbleTimer = 0.55;
    st.ball.activePass = null;
    st.ball.queuedLegs = [];
    st.ball.trail = [];
    if (st.players[taker.idx]) {
      st.players[taker.idx].tx = 0.5;
      st.players[taker.idx].ty = 0.5;
    }
  }, []);

  const handleStartSecondHalf = useCallback(() => {
    const st = stateRef.current;
    if (st.phase !== 'halftime') return;
    sfx.playWhistle('kickoff');
    st.half = 2;
    const metrics = liveMetricsRef.current;
    const outfieldUser = st.players.filter(
      (p) => p.side === 'user' && !p.sentOff && !p.subbedOut && p.role !== 'gk' && (p.isUser ? st.subbedOn : true)
    );
    const avgTeamFitness =
      outfieldUser.length > 0
        ? outfieldUser.reduce((s, p) => s + p.stamina, 0) / outfieldUser.length
        : 75;
    const htAiPlan = evaluateAiManagerLiveTactics({
      baseTactic: plan.teamTactic,
      minute: 46,
      teamScore: metrics.teamScore,
      opponentScore: metrics.opponentScore,
      avgTeamFitness,
      userRedCards: st.stats.userReds,
      oppRedCards: st.stats.oppReds,
      clubPrestige: plan.club.prestige,
      opponentPrestige: plan.opponent.prestige,
      isSecondHalf: true,
    });
    const modeChangedAtHt = htAiPlan.modeKey !== st.aiTacticalModeKey;
    st.aiTacticalModeKey = htAiPlan.modeKey;
    st.halfTimeTactic = htAiPlan.halfTimeTactic;
    st.liveTactics = htAiPlan.liveTactics;
    setAiTacticalPlan(htAiPlan);
    setHalfTimeTactic(htAiPlan.halfTimeTactic);
    setLiveTactics(htAiPlan.liveTactics);
    st.secondHalfSwapped = true;
    setSecondHalfSwapped(true);
    st.halfIncidentPoints = 0;
    st.secondHalfAdded = null;
    st.setPiece = null;
    st.celebration = null;
    st.tackleCooldown = 1.6;
    setStoppageDisplay(null);
    setStoppageElapsed(0);

    st.players.forEach((p) => {
      p.baseX = 1 - p.baseX;
      p.baseY = 1 - p.baseY;
      if (!p.sentOff) {
        p.x = p.baseX;
        p.y = p.baseY;
        p.tx = p.baseX;
        p.ty = p.baseY;
        p.smoothTx = p.baseX;
        p.smoothTy = p.baseY;
        p.vx = 0;
        p.vy = 0;
      }
    });

    if (modeChangedAtHt && st.subbedOn && st.subbedOffMinute === null) {
      const nextInst = getDynamicTouchlineInstruction(save, {
        minute: 46,
        teamScore: metrics.teamScore,
        opponentScore: metrics.opponentScore,
        excludeIds: st.activeInstruction ? [st.activeInstruction.id] : [],
        opponent: plan.opponent,
        overrideContext: htAiPlan.targetInstructionContext,
        preferredInstructionIds: htAiPlan.preferredInstructionIds,
      });
      if (nextInst && nextInst.id !== st.activeInstruction?.id) {
        st.activeInstruction = nextInst;
        st.instructionHistoryIds.push(nextInst.id);
        st.goalsConcededAtInstrSwitch = metrics.opponentScore;
        setActiveInstruction(nextInst);
        setNeglectWarningText(null);
      }
    }

    resetBallToCenterKickoff('opp');
    st.minuteFloat = 46;
    setMinute(46);
    st.flash = {
      text: `2ND HALF · ${htAiPlan.headlineTh}`,
      subText: `${plan.club.shortCode} <-- | --> ${plan.opponent.shortCode}`,
      color: '#38BDF8',
      ttl: 2.0,
      maxTtl: 2.0,
    };
    setEvents((prev) => [
      ...prev,
      {
        minute: 46,
        type: 'KICKOFF',
        eventKind: 'kickoff',
        teamId: plan.club.id,
        teamShortCode: plan.club.shortCode,
        teamSide: 'user',
        text: `เริ่มครึ่งหลัง! AI โค้ชวางแผน "${htAiPlan.headlineTh}" (${htAiPlan.reasonTh})`,
        isPlayerHighlight: modeChangedAtHt,
      },
    ]);
    setPhase('playing');
    st.phase = 'playing';
  }, [plan.club.prestige, plan.club.shortCode, plan.opponent, plan.teamTactic, resetBallToCenterKickoff, save]);

  const handleTriggerCaptainShout = useCallback(() => {
    if (!plan.isClubCaptain || captainShoutUsed || paused) return;
    if (phase !== 'playing' && phase !== 'decision') return;
    const st = stateRef.current;
    const startMin = st.minuteFloat;
    const untilMin = Math.min(96, startMin + 15);
    st.captainShoutUntilMin = untilMin;
    st.captainShoutActive = true;
    setCaptainShoutUsed(true);
    setCaptainShoutRemainingMin(Math.max(1, Math.ceil(untilMin - startMin)));
    sfx.playObjectiveComplete();

    const userP = st.players.find((p) => p.isUser) ?? st.players.find((p) => p.side === 'user');
    const originX = userP ? userP.x : 0.5;
    const originY = userP ? userP.y : 0.5;
    st.rings.push({
      x: originX,
      y: originY,
      maxRadius: 0.28,
      color: '#FBBF24',
      secondaryColor: '#FEF08A',
      ttl: 0.9,
      maxTtl: 0.9,
      kind: 'goal',
      badgeText: "CAPTAIN'S SHOUT!",
    });
    st.players.forEach((p) => {
      if (p.side === 'user' && !p.sentOff) {
        spawnSparks(p.x, p.y, 4, ['#FBBF24', '#FEF08A', '#FFFFFF'], [0.04, 0.14], 0.55);
      }
    });
    st.flash = {
      text: "CAPTAIN'S SHOUT!",
      subText: 'ปลุกใจทั้งทีม 15 นาที (ดุดัน & โอกาส +9%)',
      color: '#FDE047',
      bgColor: 'rgba(120, 53, 15, 0.92)',
      ttl: 1.85,
      maxTtl: 1.85,
    };
    showLiveBanner(
      'spotlight',
      "CAPTAIN'S SHOUT · ปลุกใจเพื่อนร่วมทีม!",
      `${player.name} ตะโกนปลุกใจทั้งทีม นาน 15 นาที (+9% โอกาสสำเร็จ & เพรสซิ่งหนัก)`,
      '#FBBF24',
      2200
    );
    setEvents((prev) => [
      ...prev,
      {
        minute: Math.min(90, Math.floor(startMin)),
        type: 'KEY_PASS',
        eventKind: 'coach_note',
        teamId: plan.club.id,
        teamShortCode: plan.club.shortCode,
        teamSide: 'user',
        playerId: player.name,
        playerName: player.name,
        jerseyNumber: player.avatar.squadNumber,
        isUserPlayer: true,
        text: `กัปตันทีม ${player.name} ใช้สกิล "ปลุกใจเพื่อนร่วมทีม (Captain's Shout)" เพิ่มความดุดันและพลังใจทั้งทีม 15 นาที!`,
        isPlayerHighlight: true,
      },
    ]);
  }, [captainShoutUsed, paused, phase, plan.isClubCaptain, player.name, showLiveBanner, spawnSparks]);

  const resumeFromOutcome = useCallback(() => {
    if (stateRef.current.phase !== 'outcome') return;
    const st = stateRef.current;
    st.ball.activePass = null;
    st.ball.queuedLegs = [];
    st.ball.z = 0;
    st.celebration = null;
    if (st.lastScoringSide) {
      const kickoffSide: 'user' | 'opp' = st.lastScoringSide === 'user' ? 'opp' : 'user';
      st.lastScoringSide = null;
      resetBallToCenterKickoff(kickoffSide);
    }
    setLatestOutcome(null);
    setActiveDecision(null);
    setHoveredOptionId(null);
    setPhase('playing');
    st.phase = 'playing';
  }, [resetBallToCenterKickoff]);

  const handleChooseOption = (optionId: string) => {
    if (!activeDecision || phase !== 'decision') return;
    const st = stateRef.current;
    const shoutActive = Boolean(
      plan.isClubCaptain && st.captainShoutUntilMin !== null && st.minuteFloat <= st.captainShoutUntilMin
    );
    const outcome = resolveMatchDecision(save, plan, activeDecision, optionId, {
      captainShoutActive: shoutActive,
      halfTimeTactic: st.half === 2 ? st.halfTimeTactic : undefined,
      liveTactics: st.liveTactics,
    });
    const chosenOpt = activeDecision.options.find((o) => o.id === optionId) || activeDecision.options[0];
    const isSecondOpt = chosenOpt.id === activeDecision.options[1].id;

    // Evaluate compliance with active touchline instruction
    const curInstr = st.activeInstruction;
    if (curInstr) {
      const cautiousIds = new Set<ManagerInstructionId>([
        'defend_deep_block',
        'hold_possession_tempo',
        'midfield_tackle_cautious',
        'compact_wing_cover',
        'counter_outlet_hold',
        'disciplined_play',
      ]);
      const attackingIds = new Set<ManagerInstructionId>([
        'high_press_front',
        'crash_penalty_box',
        'shoot_on_sight',
        'overlap_attack_cross',
        'all_out_vertical_pass',
      ]);
      if (cautiousIds.has(curInstr.id) && (chosenOpt.riskLevel === 'risky' || outcome.outcomeType === 'YELLOW')) {
        registerNeglectStrike(
          outcome.outcomeType === 'YELLOW'
            ? 'เข้าปะทะรุนแรงจนโดนใบเหลืองทั้งที่โค้ชสั่งให้เล่นรัดกุม'
            : 'เล่นจังหวะเสี่ยงเกินจำเป็นสวนทางคำสั่งรักษาทรงเกม',
          activeDecision.minute
        );
      } else if (
        attackingIds.has(curInstr.id) &&
        chosenOpt.riskLevel === 'safe' &&
        activeDecision.options.some((o) => o.riskLevel !== 'safe') &&
        !outcome.success
      ) {
        registerNeglectStrike(
          'เล่นประคองตัวเกินไปในจังหวะที่โค้ชสั่งเปิดเกมรุกกดดันคู่แข่ง',
          activeDecision.minute
        );
      }
    }

    setHoveredOptionId(null);
    const swapped = st.secondHalfSwapped;
    const wx = (cx: number) => toWorldX(cx, swapped);
    const wy = (cy: number) => toWorldY(cy, swapped);
    const userDir = getSideDirectionForHalf('user', swapped);
    st.ball.queuedLegs = [];
    const userIdx = st.players.findIndex((p) => p.isUser);
    const userPlayer = st.players[userIdx];
    const oppGk = st.players.find((p) => p.side === 'opp' && p.role === 'gk');
    const fromX = st.ball.x;
    const fromY = st.ball.y;

    const launchPass = (
      toX: number,
      toY: number,
      duration: number,
      kind: ActivePass['kind'],
      color: string,
      loft: number,
      tag?: PassTag,
      ctrlX?: number,
      ctrlY?: number,
      targetIdx: number | null = null
    ) => {
      st.ball.activePass = {
        fromX,
        fromY,
        toX,
        toY,
        ctrlX,
        ctrlY,
        progress: 0,
        duration,
        targetIdx,
        kind,
        color,
        loft,
        tag,
      };
      st.ball.fadingVectors.push({
        fromX,
        fromY,
        toX,
        toY,
        ctrlX,
        ctrlY,
        alpha: 0.95,
        kind,
        color,
      });
    };

    const enqueueValidatedLegs = (legs: QueuedBallLeg[]): number => {
      if (legs.length === 0) return 0;
      const [first, ...rest] = legs;
      st.ball.queuedLegs = rest;
      if (first.possessionSide) {
        st.possession = first.possessionSide;
      }
      launchPass(
        first.toX,
        first.toY,
        first.duration,
        first.kind,
        first.color,
        first.loft,
        first.tag,
        first.ctrlX,
        first.ctrlY,
        first.targetIdx ?? null
      );
      return legs.reduce((acc, leg) => acc + leg.duration, 0);
    };

    const pendingCtx: PendingOutcomeContext = {
      prompt: activeDecision,
      chosenOptionId: optionId,
      outcome,
      applied: false,
      elapsed: 0,
      duelResolved: false,
      counterShotFired: false,
    };
    st.pendingOutcome = pendingCtx;

    let animDuration = 1.05;

    if (activeDecision.category === 'DEFEND_DUEL') {
      sfx.playKick();
      const attacker = st.players.find(
        (p) => p.side === 'opp' && p.role !== 'gk' && !p.sentOff && Math.hypot(p.x - fromX, p.y - fromY) < 0.14
      );
      if (userPlayer) {
        if (chosenOpt.actionKind === 'tackle') {
          userPlayer.tx = fromX;
          userPlayer.ty = fromY;
          userPlayer.vx += (fromX - userPlayer.x) * 4.5;
          userPlayer.vy += (fromY - userPlayer.y) * 4.5;
        } else {
          userPlayer.tx = Math.max(0.08, Math.min(0.92, userPlayer.x - 0.025 * userDir));
          userPlayer.ty = (userPlayer.y + 0.5) * 0.5;
        }
      }
      if (attacker) {
        attacker.tx = Math.max(0.1, Math.min(0.9, attacker.x - 0.03 * userDir));
      }
      animDuration = outcome.opponentGoalDelta > 0 ? 1.35 : 0.95;
    } else if (activeDecision.category === 'GK_SAVE') {
      sfx.playKick();
      const canonTargetY = isSecondOpt ? 0.475 : 0.535;
      const worldTargetY = wy(canonTargetY);
      if (userPlayer) {
        userPlayer.tx = wx(isSecondOpt ? 0.105 : 0.048);
        userPlayer.ty = worldTargetY;
        userPlayer.vx += (userPlayer.tx - userPlayer.x) * 4.2;
        userPlayer.vy += (userPlayer.ty - userPlayer.y) * 5.2;
      }
      const saveTag: PassTag = outcome.outcomeType === 'SAVE' ? 'gk_user_save' : 'opp_goal_shot';
      if (outcome.outcomeType === 'SAVE') {
        launchPass(wx(0.075), worldTargetY, 0.38, 'shot', '#38BDF8', 0.22, saveTag);
      } else {
        const legs = buildValidatedShotSequence(st.players, 'opp', fromX, fromY, canonTargetY, oppKit, saveTag, swapped, {
          shotDuration: 0.38,
        });
        enqueueValidatedLegs(legs);
      }
      animDuration = outcome.outcomeType === 'SAVE' ? 1.05 : 1.35;
    } else if (outcome.outcomeType === 'GOAL') {
      sfx.playKick();
      const canonTargetY =
        activeDecision.category === 'PENALTY'
          ? isSecondOpt
            ? 0.438
            : 0.502
          : activeDecision.category === 'FREE_KICK'
          ? 0.438
          : 0.475;
      const ctrlX =
        activeDecision.category === 'FREE_KICK'
          ? wx(0.855)
          : activeDecision.category === 'DRIBBLE_1V1'
          ? wx(0.86)
          : undefined;
      const ctrlY =
        activeDecision.category === 'FREE_KICK'
          ? wy(0.28)
          : activeDecision.category === 'DRIBBLE_1V1'
          ? wy(0.35)
          : undefined;
      if (userPlayer) {
        userPlayer.vx += 0.22 * userDir;
      }
      if (oppGk) {
        oppGk.ty = wy(isSecondOpt ? 0.555 : 0.445);
      }
      const legs = buildValidatedShotSequence(st.players, 'user', fromX, fromY, canonTargetY, userKit, 'user_goal_shot', swapped, {
        ctrlX,
        ctrlY,
        shotDuration: 0.48,
        carryPlayerIdx: userIdx >= 0 ? userIdx : null,
      });
      const totalDur = enqueueValidatedLegs(legs);
      animDuration = Math.max(1.45, totalDur + 0.85);
    } else if (outcome.outcomeType === 'ASSIST') {
      sfx.playKick();
      const targetJersey = outcome.event.jerseyNumber;
      const mateByJersey =
        typeof targetJersey === 'number'
          ? st.players.findIndex(
              (p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && !p.sentOff && !p.subbedOut && p.jersey === targetJersey
            )
          : -1;
      const mateIdx =
        mateByJersey >= 0
          ? mateByJersey
          : st.players.findIndex(
              (p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && !p.sentOff && !p.subbedOut && toCanonX(p.x, swapped) > 0.66
            );
      const mate = mateIdx >= 0 ? st.players[mateIdx] : undefined;
      const destX = mate ? wx(Math.min(0.89, Math.max(0.74, toCanonX(mate.x, swapped) + 0.02))) : wx(0.86);
      const destY = mate ? mate.y : wy(0.56);
      if (mate) {
        mate.tx = wx(Math.min(0.91, toCanonX(destX, swapped) + 0.03));
      }
      launchPass(destX, destY, 0.42, 'pass', '#38BDF8', 0.24, 'assist_feed', undefined, undefined, mateIdx >= 0 ? mateIdx : null);
      animDuration = 1.65;
    } else if (outcome.outcomeType === 'KEY_PASS') {
      sfx.playKick();
      if (chosenOpt.actionKind === 'dribble' && !isShotRealisticForHalf('user', fromX, fromY, swapped)) {
        const carryX = wx(0.835);
        const carryY = wy(0.495);
        if (userPlayer) {
          userPlayer.tx = carryX;
          userPlayer.ty = carryY;
        }
        const totalDur = enqueueValidatedLegs([
          {
            toX: carryX,
            toY: carryY,
            duration: 0.38,
            kind: 'pass',
            color: '#38BDF8',
            loft: 0.1,
            targetIdx: userIdx >= 0 ? userIdx : null,
            possessionSide: 'user',
          },
          {
            toX: wx(0.948),
            toY: wy(0.49),
            duration: 0.42,
            kind: 'shot',
            color: '#FBBF24',
            loft: 0.28,
            tag: 'save_shot',
            possessionSide: 'user',
          },
        ]);
        animDuration = Math.max(1.25, totalDur + 0.4);
      } else {
        const mateIdx = st.players.findIndex(
          (p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && !p.sentOff && toCanonX(p.x, swapped) > 0.66
        );
        const mate = mateIdx >= 0 ? st.players[mateIdx] : undefined;
        const destX = mate ? mate.x : wx(0.86);
        const destY = mate ? mate.y : wy(0.52);
        launchPass(destX, destY, 0.42, 'pass', '#38BDF8', 0.24, 'save_shot', undefined, undefined, mateIdx >= 0 ? mateIdx : null);
        animDuration = 1.15;
      }
    } else {
      sfx.playKick();
      if (outcome.opponentGoalDelta > 0) {
        st.rings.push({
          x: Math.max(0.08, Math.min(0.92, fromX + 0.02 * userDir)),
          y: fromY,
          maxRadius: 0.045,
          color: '#F59E0B',
          ttl: 0.5,
          maxTtl: 0.5,
          kind: 'tackle_foul',
          badgeText: 'โดนตัดบอล!',
        });
        spawnSparks(fromX + 0.02 * userDir, fromY, 8, ['#F59E0B', '#FFFFFF'], [0.06, 0.16], 0.45);
        if (userPlayer) userPlayer.vx -= 0.18 * userDir;
        const legs = buildValidatedShotSequence(st.players, 'opp', fromX, fromY, 0.495, oppKit, 'opp_goal_shot', swapped, {
          shotDuration: 0.48,
          preferMidFirst: toCanonX(fromX, swapped) > 0.4,
        });
        const totalDur = enqueueValidatedLegs(legs);
        animDuration = Math.max(1.45, totalDur + 0.6);
      } else {
        const isDribbleOrPassTurnover = chosenOpt.actionKind === 'pass' || chosenOpt.actionKind === 'dribble';
        if (isDribbleOrPassTurnover) {
          const interceptor = findTransitionReceiver(
            st.players,
            'opp',
            Math.max(0.11, Math.min(0.89, fromX + 0.05 * userDir)),
            fromY,
            ['def', 'mid']
          );
          const oppPlayer = st.players[interceptor.idx];
          const destX = oppPlayer ? oppPlayer.x : Math.max(0.12, Math.min(0.88, fromX + 0.06 * userDir));
          const destY = oppPlayer ? oppPlayer.y : Math.max(0.2, Math.min(0.8, fromY + 0.04));
          launchPass(destX, destY, 0.36, 'pass', '#F59E0B', 0.16, 'block_shot', undefined, undefined, interceptor.idx);
          animDuration = 1.25;
        } else {
          const destX = wx(0.948);
          const destY = wy(isSecondOpt ? 0.43 : 0.49);
          if (oppGk) {
            oppGk.ty = destY;
          }
          launchPass(destX, destY, 0.46, 'shot', '#FBBF24', 0.32, 'save_shot');
          animDuration = 1.25;
        }
      }
    }

    st.animTimer = animDuration;
    setPhase('animating_outcome');
    st.phase = 'animating_outcome';
  };

  const handleSkipToFullTime = () => {
    const st = stateRef.current;
    if (phase === 'fulltime' || st.phase === 'fulltime') return;
    st.phase = 'fulltime';
    sfx.playWhistle('fulltime');

    st.setPiece = null;
    setStoppageDisplay(null);
    setStoppageElapsed(0);
    let extraTeamGoals = st.pendingAmbientGoals.user;
    let extraOppGoals = st.pendingAmbientGoals.opp;
    st.pendingAmbientGoals = { user: 0, opp: 0 };
    st.ball.queuedLegs = [];
    let extraPlayerGoals = 0;
    let extraPlayerAssists = 0;
    let extraRating = 0;
    const extraEvents: MatchEvent[] = [];

    if (st.pendingOutcome && !st.pendingOutcome.applied) {
      const po = st.pendingOutcome.outcome;
      st.pendingOutcome.applied = true;
      extraTeamGoals += po.teamGoalDelta;
      extraOppGoals += po.opponentGoalDelta;
      extraPlayerGoals += po.playerGoalDelta;
      extraPlayerAssists += po.playerAssistDelta;
      extraRating += po.ratingDelta;
      extraEvents.push(po.event);
    }
    st.pendingOutcome = null;

    if (!st.subbedOn && st.subOnMinute !== null) {
      st.subbedOn = true;
      setIsWaitingOnBench(false);
      const userP = st.players.find((p) => p.isUser);
      const replacedStarter =
        st.players.find((p) => p.side === 'user' && !p.isUser && p.role === (userP?.role ?? 'mid') && !p.sentOff && !p.subbedOut) ??
        st.players.find((p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && !p.sentOff && !p.subbedOut);
      if (replacedStarter) {
        replacedStarter.subbedOut = true;
      }
      benchPoolRef.current.user = benchPoolRef.current.user.filter((b) => !b.isUserPlayer);
      const outId = replacedStarter?.playerId ?? `${plan.club.shortCode}_#${pickFreshSubJersey(st.players, 'user')}`;
      const outName = replacedStarter?.playerName ?? `${plan.club.shortCode} #${replacedStarter?.jersey ?? 14}`;
      const outJersey = replacedStarter?.jersey ?? 14;
      extraEvents.push({
        minute: st.subOnMinute,
        type: 'SUB',
        eventKind: 'substitution',
        teamId: plan.club.id,
        teamName: plan.club.name,
        teamShortCode: plan.club.shortCode,
        teamSide: 'user',
        playerId: player.name,
        playerName: player.name,
        jerseyNumber: player.avatar.squadNumber,
        isUserPlayer: true,
        substitution: {
          inPlayerId: player.name,
          inPlayerName: player.name,
          inJersey: player.avatar.squadNumber,
          inIsUserPlayer: true,
          outPlayerId: outId,
          outPlayerName: outName,
          outJersey,
          outIsUserPlayer: false,
          reason: 'ส่งตัวสำรองลงสนาม',
        },
        text: `${st.subOnMinute}' Sub (${plan.club.shortCode}): #${player.avatar.squadNumber} ${player.name} ON for #${outJersey} ${outName}`,
        isPlayerHighlight: true,
      });
    }

    for (let i = st.nextAmbientIdx; i < plan.ambientEvents.length; i++) {
      const amb = plan.ambientEvents[i];
      extraTeamGoals += amb.teamGoalDelta;
      extraOppGoals += amb.opponentGoalDelta;
      extraEvents.push(amb.event);
    }
    st.nextAmbientIdx = plan.ambientEvents.length;

    let skipUserYellowCount = st.players.find((p) => p.isUser)?.yellowCards ?? 0;
    for (let i = st.nextDecisionIdx; i < plan.decisions.length; i++) {
      const dec = plan.decisions[i];
      const autoOption = dec.options[Math.random() < 0.5 ? 0 : 1];
      const shoutWasActive = Boolean(
        plan.isClubCaptain && st.captainShoutUntilMin !== null && dec.minute <= st.captainShoutUntilMin
      );
      const outcome = resolveMatchDecision(save, plan, dec, autoOption.id, {
        captainShoutActive: shoutWasActive,
        halfTimeTactic: dec.minute > 45 ? st.halfTimeTactic : undefined,
        liveTactics: st.liveTactics,
      });
      let decEvent: MatchEvent = outcome.event;
      if (outcome.outcomeType === 'GOAL' || outcome.outcomeType === 'KEY_PASS') {
        st.stats.userShots += 1;
        st.stats.userShotsOnTarget += 1;
      } else if (outcome.outcomeType === 'CHANCE') {
        st.stats.userShots += 1;
      } else if (outcome.outcomeType === 'ASSIST') {
        st.stats.userPassesCompleted += 1;
      } else if (outcome.outcomeType === 'TACKLE') {
        st.stats.userTackles += 1;
      } else if (outcome.outcomeType === 'YELLOW') {
        st.stats.userYellows += 1;
        st.stats.playerYellows += 1;
        skipUserYellowCount += 1;
        if (skipUserYellowCount >= 2) {
          st.stats.userReds += 1;
          st.stats.playerReds += 1;
          const userP = st.players.find((p) => p.isUser);
          if (userP) {
            userP.yellowCards = 2;
            userP.sentOff = true;
          }
          if (st.subbedOffMinute === null) {
            st.subbedOffMinute = dec.minute;
            setSubbedOffMinute(dec.minute);
          }
          decEvent = {
            ...outcome.event,
            type: 'YELLOW',
            eventKind: 'red_card',
            cardType: 'red',
            teamId: plan.club.id,
            teamName: plan.club.name,
            teamShortCode: plan.club.shortCode,
            teamSide: 'user',
            playerId: player.name,
            playerName: player.name,
            jerseyNumber: player.avatar.squadNumber,
            isUserPlayer: true,
            text: `ใบเหลืองที่ 2 เป็นใบแดงไล่ออก! [${plan.club.shortCode}] #${player.avatar.squadNumber} ${player.name} ถูกไล่ออกจากสนาม`,
            isPlayerHighlight: true,
          };
        }
      }
      extraTeamGoals += outcome.teamGoalDelta;
      extraOppGoals += outcome.opponentGoalDelta;
      extraPlayerGoals += outcome.playerGoalDelta;
      extraPlayerAssists += outcome.playerAssistDelta;
      extraRating += outcome.ratingDelta;
      extraEvents.push(decEvent);
      if (outcome.opponentGoalDelta > 0) {
        for (let g = 0; g < outcome.opponentGoalDelta; g++) {
          const { scorer, assist } = pickOppMatchActors(st.players, Math.random() < 0.72);
          const assistSuffix = assist ? ` (Assist: #${assist.jerseyNumber} ${assist.name})` : '';
          extraEvents.push({
            minute: dec.minute,
            type: 'CHANCE',
            eventKind: 'goal',
            teamId: plan.opponent.id,
            teamName: plan.opponent.name,
            teamShortCode: plan.opponent.shortCode,
            teamSide: 'opp',
            playerId: scorer.id,
            playerName: scorer.name,
            jerseyNumber: scorer.jerseyNumber,
            isUserPlayer: false,
            assistPlayerId: assist?.id,
            assistPlayerName: assist?.name,
            assistJerseyNumber: assist?.jerseyNumber,
            assistIsUserPlayer: false,
            text: `${dec.minute}' Goal (${plan.opponent.shortCode}): #${scorer.jerseyNumber} ${scorer.name}${assistSuffix}`,
            isPlayerHighlight: false,
          });
        }
      }
      if (skipUserYellowCount >= 2) break;
    }
    st.nextDecisionIdx = plan.decisions.length;
    st.captainShoutUntilMin = null;
    st.captainShoutActive = false;
    setCaptainShoutRemainingMin(0);

    // Project open-play passes/tackles & remaining stamina drain for unplayed minutes when skipping early
    const remainRatio = Math.max(0, Math.min(1, (90 - st.minuteFloat) / 90));
    if (remainRatio > 0.08) {
      const tacticPassMult =
        plan.teamTactic === 'possession' || st.halfTimeTactic === 'balanced' ? 1.25 : 1.0;
      const tacticTackleMult =
        plan.teamTactic === 'counter' || st.halfTimeTactic === 'counter_attack' ? 1.25 : 1.0;
      st.stats.userPassesCompleted += Math.round(remainRatio * 14 * tacticPassMult);
      st.stats.userTackles += Math.round(remainRatio * 3 * tacticTackleMult);
      if (st.halfTimeTactic === 'all_out_attack') {
        st.stats.userShots += Math.round(remainRatio * 3);
        st.stats.userShotsOnTarget += Math.round(remainRatio * 1.5);
      }
    }
    const skipUserP = st.players.find((p) => p.isUser);
    if (skipUserP && !skipUserP.sentOff && st.subbedOffMinute === null && st.subbedOn) {
      const roleRate = skipUserP.role === 'mid' ? 0.34 : skipUserP.role === 'att' ? 0.31 : 0.25;
      const mentalRate =
        st.liveTactics.mentality === 'attacking'
          ? 1.15
          : st.liveTactics.mentality === 'defensive'
          ? 0.85
          : 1.0;
      const phyMit = Math.max(0.7, 1.18 - effectiveProfile.stats.physical * 0.005);
      const drainPerMin = roleRate * mentalRate * phyMit;
      let simStamina = skipUserP.stamina;
      if (st.half === 1 && st.minuteFloat < 45) {
        simStamina = Math.max(10, simStamina - (45 - st.minuteFloat) * drainPerMin);
        simStamina = Math.min(100, simStamina + (100 - simStamina) * 0.8);
        simStamina = Math.max(10, simStamina - 45 * drainPerMin);
      } else {
        const remMins = Math.max(0, 90 - st.minuteFloat);
        simStamina = Math.max(10, simStamina - remMins * drainPerMin);
      }
      skipUserP.stamina = simStamina;
      setUserFitness(Math.max(0, Math.min(100, Math.round(simStamina))));
    }
    setMatchStats({ ...st.stats });

    const finalTeam = teamScore + extraTeamGoals;
    const finalOpp = opponentScore + extraOppGoals;
    const finalGoals = playerGoals + extraPlayerGoals;
    const finalAssists = playerAssists + extraPlayerAssists;
    const baseFinalRating = Number(Math.max(5.0, Math.min(10.0, rating + extraRating)).toFixed(1));
    const curInst = st.activeInstruction;
    const instrEval = curInst
      ? evaluateManagerInstructionProgress(curInst, {
          rating: baseFinalRating,
          playerGoals: finalGoals,
          playerAssists: finalAssists,
          goalsConceded: finalOpp,
          teamScore: finalTeam,
          opponentScore: finalOpp,
          hasRedCard: st.stats.playerReds > 0,
          tacticalReport: {
            shotsOnTarget: st.stats.userShotsOnTarget,
            userShots: st.stats.userShots,
            passesCompleted: st.stats.userPassesCompleted,
            tacklesWon: st.stats.userTackles,
            interceptions: st.stats.userInterceptions,
            keyPasses: st.stats.userKeyPasses,
            boxEntries: st.stats.userBoxEntries,
            turnovers: st.stats.userTurnovers,
            foulsCommitted: st.stats.userFoulsCommitted,
            userYellows: st.stats.userYellows,
            userReds: st.stats.userReds,
            playerYellows: st.stats.playerYellows,
            playerReds: st.stats.playerReds,
            goalsConceded: finalOpp,
            goalsConcededSinceSwitch: Math.max(0, finalOpp - st.goalsConcededAtInstrSwitch),
            neglectStrikes: st.neglectStrikes,
            subbedOffMinute: st.subbedOffMinute,
            finalInstruction: curInst,
          },
          isClubCaptain: Boolean(plan.isClubCaptain),
        })
      : null;
    const bonusRating =
      instrEval?.completed && !st.instructionRatingApplied ? curInst?.ratingReward ?? 0.3 : 0;
    const finalRating = Number(Math.max(5.0, Math.min(10.0, baseFinalRating + bonusRating)).toFixed(1));
    if (bonusRating > 0) {
      st.instructionRatingApplied = true;
      setInstructionRatingApplied(true);
    }

    setTeamScore(finalTeam);
    setOpponentScore(finalOpp);
    setPlayerGoals(finalGoals);
    setPlayerAssists(finalAssists);
    setRating(finalRating);
    setMinute(90);
    st.minuteFloat = 90;
    st.pendingDecision = null;
    st.celebration = null;
    setActiveDecision(null);
    setLatestOutcome(null);
    setHoveredOptionId(null);
    setPaused(false);
    setEvents((prev) =>
      [
        ...prev,
        ...extraEvents,
        {
          minute: 90,
          type: 'FULLTIME' as const,
          eventKind: 'fulltime' as const,
          teamId: plan.club.id,
          teamShortCode: plan.club.shortCode,
          teamSide: 'user' as const,
          text: `หมดเวลาการแข่งขัน! ${plan.club.name} ${finalTeam} - ${finalOpp} ${plan.opponent.name} (เรตติ้งของคุณ: ${finalRating})`,
          isPlayerHighlight: false,
        },
      ].sort((a, b) => a.minute - b.minute)
    );
    setPhase('fulltime');
    st.phase = 'fulltime';
  };

  const handleConfirmResult = () => {
    if (confirmSubmittedRef.current) return;
    confirmSubmittedRef.current = true;
    sfx.playTap();
    const st = stateRef.current;
    const sortedEvents = [...events].sort((a, b) => a.minute - b.minute);
    const hasRedCard =
      st.stats.playerReds > 0 ||
      matchStats.playerReds > 0 ||
      sortedEvents.some((ev) => isUserPlayerRedCardEvent(ev, player.name));
    onComplete({
      plan,
      teamScore,
      opponentScore,
      playerGoals,
      playerAssists,
      rating,
      events: sortedEvents,
      hasRedCard,
      halfTimeTactic: st.half === 2 ? halfTimeTactic : 'balanced',
      liveTactics: st.liveTactics,
      finalInstruction: st.activeInstruction ?? activeInstruction ?? plan.managerInstruction ?? null,
      subbedOffMinute: st.subbedOffMinute ?? subbedOffMinute,
      subbedOffReason: st.subbedOffReason ?? subbedOffReason,
      matchInjuryWeeks: st.matchInjuryWeeks || matchInjuryWeeks || undefined,
      instructionRatingApplied: st.instructionRatingApplied || instructionRatingApplied,
      tacticalReport: {
        shotsOnTarget: matchStats.userShotsOnTarget,
        userShots: matchStats.userShots,
        passesCompleted: matchStats.userPassesCompleted,
        tacklesWon: matchStats.userTackles,
        interceptions: matchStats.userInterceptions,
        keyPasses: matchStats.userKeyPasses,
        boxEntries: matchStats.userBoxEntries,
        turnovers: matchStats.userTurnovers,
        foulsCommitted: matchStats.userFoulsCommitted,
        userYellows: matchStats.userYellows,
        userReds: matchStats.userReds,
        playerYellows: matchStats.playerYellows,
        playerReds: matchStats.playerReds,
        goalsConceded: opponentScore,
        goalsConcededSinceSwitch: Math.max(0, opponentScore - st.goalsConcededAtInstrSwitch),
        neglectStrikes: st.neglectStrikes,
        subbedOffMinute: st.subbedOffMinute ?? subbedOffMinute,
        subbedOffReason: st.subbedOffReason ?? subbedOffReason,
        liveTactics: st.liveTactics,
        finalInstruction: st.activeInstruction ?? activeInstruction ?? plan.managerInstruction ?? null,
      },
    });
  };

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const drawArrowCurve = (
      ctx: CanvasRenderingContext2D,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      alpha: number,
      dashed: boolean,
      ctrlX?: number,
      ctrlY?: number,
      lineWidth?: number,
      dashOffset = 0
    ) => {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth ?? (dashed ? 1.8 : 2.6);
      if (dashed) {
        ctx.setLineDash([6, 4]);
        ctx.lineDashOffset = dashOffset;
      }
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      if (ctrlX !== undefined && ctrlY !== undefined) {
        ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
      } else {
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      ctx.setLineDash([]);
      const refX = ctrlX !== undefined ? ctrlX : x1;
      const refY = ctrlY !== undefined ? ctrlY : y1;
      const angle = Math.atan2(y2 - refY, x2 - refX);
      const headLen = 7;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawPitch = (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      dpr: number,
      nowMs: number
    ) => {
      const st = stateRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Subtle screen shake offset (damped sine)
      let shakeX = 0;
      let shakeY = 0;
      if (st.shake && st.shake.ttl > 0) {
        const ratio = st.shake.ttl / st.shake.maxTtl;
        const amp = st.shake.intensity * ratio * ratio;
        shakeX = Math.sin(nowMs * 0.075) * amp;
        shakeY = Math.cos(nowMs * 0.095) * amp * 0.7;
      }

      ctx.fillStyle = '#0B1D14';
      ctx.fillRect(0, 0, width, height);

      ctx.translate(shakeX, shakeY);

      const padX = width * 0.035;
      const padY = height * 0.055;
      const pw = width - padX * 2;
      const ph = height - padY * 2;

      const stripeCount = 10;
      const stripeW = pw / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#155C34' : '#18673A';
        ctx.fillRect(padX + i * stripeW, padY, stripeW + 0.5, ph);
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(padX, padY, pw, ph);

      const midX = padX + pw / 2;
      const midY = padY + ph / 2;
      ctx.beginPath();
      ctx.moveTo(midX, padY);
      ctx.lineTo(midX, padY + ph);
      ctx.stroke();

      const centerR = ph * 0.16;
      ctx.beginPath();
      ctx.arc(midX, midY, centerR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(midX, midY, 3, 0, Math.PI * 2);
      ctx.fill();

      const penW = pw * 0.155;
      const penH = ph * 0.56;
      const penTop = midY - penH / 2;
      ctx.strokeRect(padX, penTop, penW, penH);
      ctx.strokeRect(padX + pw - penW, penTop, penW, penH);

      const sixW = pw * 0.055;
      const sixH = ph * 0.26;
      const sixTop = midY - sixH / 2;
      ctx.strokeRect(padX, sixTop, sixW, sixH);
      ctx.strokeRect(padX + pw - sixW, sixTop, sixW, sixH);

      const leftPenX = padX + pw * 0.105;
      const rightPenX = padX + pw - pw * 0.105;
      ctx.beginPath();
      ctx.arc(leftPenX, midY, 2.5, 0, Math.PI * 2);
      ctx.arc(rightPenX, midY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(leftPenX, midY, centerR * 0.82, -0.66, 0.66);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rightPenX, midY, centerR * 0.82, Math.PI - 0.66, Math.PI + 0.66);
      ctx.stroke();

      // Goals with live net ripple deformation on impact
      const goalH = ph * 0.16;
      const goalDepth = padX * 0.64;
      const goalTop = midY - goalH / 2;

      const drawGoalBox = (side: 'left' | 'right') => {
        const ripple = st.netRipples.find((r) => r.side === side && r.ttl > 0);
        const ripplePow = ripple
          ? Math.sin((1 - ripple.ttl / ripple.maxTtl) * Math.PI * 3) * (ripple.ttl / ripple.maxTtl)
          : 0;
        const bowPx = ripplePow * 6.5;

        ctx.save();
        ctx.fillStyle = ripple
          ? `rgba(255, 255, 255, ${(0.14 + (ripple.ttl / ripple.maxTtl) * 0.25).toFixed(2)})`
          : 'rgba(255, 255, 255, 0.14)';
        ctx.strokeStyle = ripple ? ripple.color : 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = ripple ? 2.4 : 1.6;

        ctx.beginPath();
        if (side === 'left') {
          ctx.moveTo(padX, goalTop);
          ctx.lineTo(padX - goalDepth, goalTop);
          ctx.quadraticCurveTo(padX - goalDepth - Math.abs(bowPx), midY, padX - goalDepth, goalTop + goalH);
          ctx.lineTo(padX, goalTop + goalH);
        } else {
          ctx.moveTo(padX + pw, goalTop);
          ctx.lineTo(padX + pw + goalDepth, goalTop);
          ctx.quadraticCurveTo(padX + pw + goalDepth + Math.abs(bowPx), midY, padX + pw + goalDepth, goalTop + goalH);
          ctx.lineTo(padX + pw, goalTop + goalH);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Goal net glow halo right on impact
        if (ripple) {
          const rRatio = ripple.ttl / ripple.maxTtl;
          const hitPx = side === 'left' ? padX - 2 : padX + pw + 2;
          const hitPy = padY + ripple.hitY * ph;
          const grad = ctx.createRadialGradient(hitPx, hitPy, 2, hitPx, hitPy, 42);
          grad.addColorStop(0, `rgba(255,255,255,${(rRatio * 0.65).toFixed(2)})`);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(hitPx, hitPy, 42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      drawGoalBox('left');
      drawGoalBox('right');

      // Subtle goal-end team & attacking direction markers so Half 1 -> Half 2 side swap is unmistakable
      ctx.save();
      const leftLabel = st.secondHalfSwapped
        ? `${plan.opponent.shortCode} ▶`
        : `${plan.club.shortCode} ▶`;
      const rightLabel = st.secondHalfSwapped
        ? `◀ ${plan.club.shortCode}`
        : `◀ ${plan.opponent.shortCode}`;
      const leftColor = st.secondHalfSwapped ? oppKit : userKit;
      const rightColor = st.secondHalfSwapped ? userKit : oppKit;

      ctx.font = `800 ${width < 440 ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textBaseline = 'middle';

      ctx.fillStyle = leftColor;
      ctx.beginPath();
      ctx.arc(padX + 12, padY + 12, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.textAlign = 'left';
      ctx.fillText(leftLabel, padX + 19, padY + 12.5);

      ctx.fillStyle = rightColor;
      ctx.beginPath();
      ctx.arc(padX + pw - 12, padY + 12, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.textAlign = 'right';
      ctx.fillText(rightLabel, padX + pw - 19, padY + 12.5);
      ctx.restore();

      // DECISION MOMENT SPOTLIGHT: Glowing player halo + option target zones & paths
      const decisionForSpotlight =
        st.phase === 'decision' && st.activeDecisionRef
          ? st.activeDecisionRef
          : st.phase === 'staging' && st.stagingTimer < 0.25 && st.pendingDecision
          ? st.pendingDecision
          : null;

      if (decisionForSpotlight) {
        const userP = st.players.find((p) => p.isUser);
        const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.008);
        const appearAlpha =
          st.phase === 'staging' ? Math.max(0, Math.min(1, (0.25 - st.stagingTimer) / 0.25)) : 1;

        if (userP) {
          const ux = padX + userP.x * pw;
          const uy = padY + userP.y * ph;

          ctx.save();
          ctx.globalAlpha = appearAlpha;
          const glowR = 46 + pulse * 10;
          const rad = ctx.createRadialGradient(ux, uy, 8, ux, uy, glowR);
          rad.addColorStop(0, 'rgba(251, 191, 36, 0.36)');
          rad.addColorStop(0.6, 'rgba(251, 191, 36, 0.12)');
          rad.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = rad;
          ctx.beginPath();
          ctx.arc(ux, uy, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Rotating outer tactical ring
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.lineDashOffset = -nowMs * 0.02;
          ctx.beginPath();
          ctx.arc(ux, uy, 22 + pulse * 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        const visuals = getDecisionOptionVisuals(
          decisionForSpotlight,
          st.players,
          st.ball.x,
          st.ball.y,
          st.secondHalfSwapped
        );

        visuals.forEach((vis) => {
          const isHovered = st.hoveredOptionId === vis.optionId;
          const anotherHovered = st.hoveredOptionId !== null && !isHovered;
          const visAlpha = appearAlpha * (isHovered ? 0.96 : anotherHovered ? 0.25 : 0.72);

          const x1 = padX + vis.fromX * pw;
          const y1 = padY + vis.fromY * ph;
          const x2 = padX + vis.toX * pw;
          const y2 = padY + vis.toY * ph;
          const cx = vis.ctrlX !== undefined ? padX + vis.ctrlX * pw : undefined;
          const cy = vis.ctrlY !== undefined ? padY + vis.ctrlY * ph : undefined;

          drawArrowCurve(
            ctx,
            x1,
            y1,
            x2,
            y2,
            vis.color,
            visAlpha,
            true,
            cx,
            cy,
            isHovered ? 3.2 : 2.1,
            -nowMs * 0.03
          );

          // Target zone reticle
          ctx.save();
          ctx.globalAlpha = visAlpha;
          const zr = vis.zoneRadius * pw * (isHovered ? 1.15 + pulse * 0.12 : 1 + pulse * 0.06);
          ctx.fillStyle = vis.color;
          ctx.globalAlpha = visAlpha * (isHovered ? 0.24 : 0.14);
          ctx.beginPath();
          ctx.arc(x2, y2, zr, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = visAlpha;
          ctx.strokeStyle = vis.color;
          ctx.lineWidth = isHovered ? 2.4 : 1.6;
          ctx.beginPath();
          ctx.arc(x2, y2, zr, 0, Math.PI * 2);
          ctx.stroke();

          // Option index marker (1 / 2) + crisp tag when hovered or clear
          const pillY = y2 - zr - 10;
          const labelText = isHovered ? `${vis.index}. ${vis.shortTag}` : `${vis.index}`;
          ctx.font = '700 10px system-ui, -apple-system, sans-serif';
          const textW = ctx.measureText(labelText).width;
          const boxW = Math.max(16, textW + 10);
          const boxH = 16;
          const clampedX = Math.max(padX + boxW / 2 + 2, Math.min(padX + pw - boxW / 2 - 2, x2));
          const clampedY = Math.max(padY + 10, pillY);

          ctx.fillStyle = 'rgba(11, 17, 23, 0.9)';
          ctx.beginPath();
          ctx.roundRect(clampedX - boxW / 2, clampedY - boxH / 2, boxW, boxH, 4);
          ctx.fill();
          ctx.strokeStyle = vis.color;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(labelText, clampedX, clampedY + 0.5);
          ctx.restore();
        });
      }

      // Smoothly fading pass & shot vector arrows
      for (const vec of st.ball.fadingVectors) {
        drawArrowCurve(
          ctx,
          padX + vec.fromX * pw,
          padY + vec.fromY * ph,
          padX + vec.toX * pw,
          padY + vec.toY * ph,
          vec.color,
          vec.alpha * (vec.kind === 'pass' ? 0.52 : 0.88),
          vec.kind === 'pass',
          vec.ctrlX !== undefined ? padX + vec.ctrlX * pw : undefined,
          vec.ctrlY !== undefined ? padY + vec.ctrlY * ph : undefined
        );
      }

      // Active set-piece marker (Free Kick / Penalty spot reticle)
      if (st.setPiece) {
        const sp = st.setPiece;
        const sx = padX + sp.spotX * pw;
        const sy = padY + sp.spotY * ph;
        const spPulse = 0.5 + 0.5 * Math.sin(nowMs * 0.012);
        const spColor = sp.kind === 'PENALTY' ? '#F43F5E' : '#FACC15';
        ctx.save();
        ctx.strokeStyle = spColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(sx, sy, 13 + spPulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const tag = sp.kind === 'PENALTY' ? 'PENALTY!' : 'FREE KICK';
        ctx.font = '800 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        const tw = ctx.measureText(tag).width;
        const bw = tw + 12;
        const bh = 16;
        const cx = Math.max(padX + bw / 2 + 2, Math.min(padX + pw - bw / 2 - 2, sx));
        const cy = Math.max(padY + bh / 2 + 2, sy - 20);
        ctx.fillStyle = 'rgba(11, 17, 23, 0.92)';
        ctx.beginPath();
        ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 4);
        ctx.fill();
        ctx.strokeStyle = spColor;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = spColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, cx, cy + 0.5);
        ctx.restore();
      }

      // Offside VAR visual line & shaded danger strip
      if (st.offsideOverlay && st.offsideOverlay.ttl > 0) {
        const ov = st.offsideOverlay;
        const ovFadeIn = Math.min(1, (ov.maxTtl - ov.ttl) / 0.14);
        const ovFadeOut = Math.min(1, ov.ttl / 0.45);
        const ovAlpha = Math.max(0, Math.min(1, Math.min(ovFadeIn, ovFadeOut)));
        const linePx = padX + ov.lineWorldX * pw;
        const attPx = padX + ov.attackerWorldX * pw;
        const attPy = padY + ov.attackerWorldY * ph;

        ctx.save();
        ctx.globalAlpha = ovAlpha;

        // Translucent red VAR offside margin strip between 2nd-last defender and attacker
        const stripX = Math.min(linePx, attPx);
        const stripW = Math.max(3, Math.abs(attPx - linePx));
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.fillRect(stripX, padY, stripW, ph);

        // Dashed Yellow/Red Offside Line at 2nd-last defender
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(linePx, padY);
        ctx.lineTo(linePx, padY + ph);
        ctx.stroke();

        // Parallel red line through offside attacker's shoulder
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(attPx, padY);
        ctx.lineTo(attPx, padY + ph);
        ctx.stroke();
        ctx.setLineDash([]);

        // Target circle on the offside attacker
        const offPulse = 0.5 + 0.5 * Math.sin(nowMs * 0.016);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(attPx, attPy, 17 + offPulse * 4, 0, Math.PI * 2);
        ctx.stroke();

        // Offside pill badge near top of line
        const tag = 'ล้ำหน้า! (OFFSIDE)';
        ctx.font = `800 ${width < 440 ? 10 : 11}px system-ui, -apple-system, sans-serif`;
        const tw = ctx.measureText(tag).width;
        const bw = tw + 16;
        const bh = 20;
        const bx = Math.max(padX + bw / 2 + 4, Math.min(padX + pw - bw / 2 - 4, (linePx + attPx) * 0.5));
        const by = padY + 26;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
        ctx.beginPath();
        ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 5);
        ctx.fill();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, bx, by + 0.5);
        ctx.restore();
      }

      // Active pass / shot trajectory
      if (st.ball.activePass) {
        const ap = st.ball.activePass;
        drawArrowCurve(
          ctx,
          padX + ap.fromX * pw,
          padY + ap.fromY * ph,
          padX + ap.toX * pw,
          padY + ap.toY * ph,
          ap.kind === 'shot' ? ap.color : 'rgba(255, 255, 255, 0.65)',
          ap.kind === 'shot' ? 0.85 : 0.6,
          ap.kind === 'pass',
          ap.ctrlX !== undefined ? padX + ap.ctrlX * pw : undefined,
          ap.ctrlY !== undefined ? padY + ap.ctrlY * ph : undefined,
          ap.kind === 'shot' ? 3.2 : 2
        );
      }

      // Active 1v1 Duel Clash Graphic between Carrier & Defender
      if (st.activeDuel && st.activeDuel.timer > 0) {
        const duel = st.activeDuel;
        const cP = st.players[duel.carrierIdx];
        const dP = st.players[duel.defIdx];
        if (cP && dP) {
          const cx1 = padX + cP.x * pw;
          const cy1 = padY + cP.y * ph;
          const dx2 = padX + dP.x * pw;
          const dy2 = padY + dP.y * ph;
          const mx = (cx1 + dx2) * 0.5;
          const my = (cy1 + dy2) * 0.5;
          const clashPulse = 0.5 + 0.5 * Math.sin(nowMs * 0.032);

          ctx.save();
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx1, cy1, 15 + clashPulse * 4, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#FB7185';
          ctx.beginPath();
          ctx.arc(dx2, dy2, 15 + (1 - clashPulse) * 4, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx1, cy1);
          ctx.lineTo(mx + (clashPulse - 0.5) * 6, my - 4);
          ctx.lineTo(dx2, dy2);
          ctx.stroke();

          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(mx, my, 4 + clashPulse * 2.5, 0, Math.PI * 2);
          ctx.fill();

          const duelLabel = '1v1 DUEL!';
          ctx.font = '800 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          const tw = ctx.measureText(duelLabel).width + 10;
          const tagY = Math.max(padY + 12, my - 22);
          ctx.fillStyle = 'rgba(11, 17, 23, 0.92)';
          ctx.beginPath();
          ctx.roundRect(mx - tw / 2, tagY - 8, tw, 16, 4);
          ctx.fill();
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(duelLabel, mx, tagY + 0.5);
          ctx.restore();
        }
      }

      // Smooth fading ball motion trail
      if (st.ball.trail.length > 1) {
        for (let i = 1; i < st.ball.trail.length; i++) {
          const p0 = st.ball.trail[i - 1];
          const p1 = st.ball.trail[i];
          const ratio = i / st.ball.trail.length;
          const isShot = st.ball.activePass?.kind === 'shot';
          ctx.strokeStyle = isShot
            ? `rgba(251, 191, 36, ${(ratio * 0.72).toFixed(2)})`
            : `rgba(255, 255, 255, ${(ratio * 0.45).toFixed(2)})`;
          ctx.lineWidth = isShot ? 3.4 * ratio + 1 : 2.2;
          ctx.beginPath();
          ctx.moveTo(padX + p0.x * pw, padY + p0.y * ph);
          ctx.lineTo(padX + p1.x * pw, padY + p1.y * ph);
          ctx.stroke();
        }
      }

      // Impact Rings (Tackle clean/foul, Save parry, Goal shockwave)
      for (const ring of st.rings) {
        const t = 1 - ring.ttl / ring.maxTtl;
        const alpha = Math.max(0, 1 - t);
        const rx = padX + ring.x * pw;
        const ry = padY + ring.y * ph;
        const curR = (0.012 + ring.maxRadius * Math.pow(t, 0.65)) * pw;

        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.kind === 'goal' ? 3.4 : 2.6;
        ctx.beginPath();
        ctx.arc(rx, ry, curR, 0, Math.PI * 2);
        ctx.stroke();

        if (ring.secondaryColor) {
          ctx.globalAlpha = alpha * 0.65;
          ctx.strokeStyle = ring.secondaryColor;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(rx, ry, curR * 0.66, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Badge / Yellow Card notification above tackle/save spot (clamped inside canvas bounds)
        if (ring.badgeText || ring.cardIcon) {
          ctx.globalAlpha = Math.min(1, alpha * 1.6);
          const isNarrow = width < 440;
          const txt = ring.badgeText || '';
          ctx.font = `700 ${isNarrow ? 9.5 : 10.5}px system-ui, -apple-system, sans-serif`;
          const tw = ctx.measureText(txt).width;
          const cardW = ring.cardIcon ? 11 : 0;
          const boxW = tw + cardW + (ring.cardIcon ? 16 : 12);
          const boxH = isNarrow ? 18 : 19;
          const clampedRx = Math.max(padX + boxW / 2 + 2, Math.min(padX + pw - boxW / 2 - 2, rx));
          const tagY = Math.max(padY + boxH / 2 + 2, ry - (isNarrow ? 20 : 24) - t * 10);

          ctx.fillStyle = 'rgba(11, 17, 23, 0.92)';
          ctx.beginPath();
          ctx.roundRect(clampedRx - boxW / 2, tagY - boxH / 2, boxW, boxH, 5);
          ctx.fill();
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          if (ring.cardIcon) {
            ctx.fillStyle = ring.cardIcon === 'yellow' ? '#FACC15' : '#EF4444';
            ctx.fillRect(clampedRx - boxW / 2 + 5, tagY - 5.5, 7.5, 11);
          }

          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, clampedRx - boxW / 2 + 6 + (ring.cardIcon ? 11 : 0), tagY + 0.5);
        }
        ctx.restore();
      }

      // Players (user token on top)
      const ordered = [...st.players].sort((a, b) => (a.isUser ? 1 : b.isUser ? -1 : 0));
      const tokenRadius = Math.max(9.5, Math.min(13.5, width * 0.023));

      for (const p of ordered) {
        if (p.subbedOut) continue;
        const px = padX + p.x * pw;
        const py = padY + p.y * ph;
        const kit = p.side === 'user' ? userKit : oppKit;
        const onBenchNow = p.isUser && !st.subbedOn;

        ctx.save();
        if (p.sentOff) {
          ctx.globalAlpha = 0.32;
        } else if (onBenchNow) {
          ctx.globalAlpha = 0.55;
        }

        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(px, py + tokenRadius * 0.72, tokenRadius * 0.85, tokenRadius * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        if (st.captainShoutActive && p.side === 'user' && !p.sentOff && !onBenchNow) {
          const shoutAlpha = (0.34 + 0.16 * Math.sin(nowMs * 0.01)).toFixed(2);
          ctx.strokeStyle = `rgba(251, 191, 36, ${shoutAlpha})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(px, py, tokenRadius + (p.isUser ? 7 : 4.5), 0, Math.PI * 2);
          ctx.stroke();
        }

        if (p.justSubbedInTtl > 0 && !p.sentOff) {
          const subAlpha = Math.min(1, p.justSubbedInTtl / 1.5);
          const subPulse = 0.5 + 0.5 * Math.sin(nowMs * 0.015);
          ctx.strokeStyle = `rgba(52, 211, 153, ${(0.85 * subAlpha).toFixed(2)})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(px, py, tokenRadius + 5 + subPulse * 3, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (p.duelFlashTtl > 0 && !p.sentOff) {
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(px, py, tokenRadius + 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (p.isUser && !p.sentOff && !onBenchNow) {
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(px, py, tokenRadius + 4, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = kit;
        ctx.beginPath();
        ctx.arc(px, py, tokenRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = p.isUser ? '#FEF08A' : 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = p.isUser ? 2 : 1.3;
        ctx.stroke();

        ctx.fillStyle = isLightColor(kit) ? '#0F172A' : '#FFFFFF';
        ctx.font = `700 ${Math.max(8.5, Math.round(tokenRadius * 0.9))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(p.jersey), px, py + 0.5);

        // Live Fitness bar beneath user's dot
        if (p.isUser && !p.sentOff && !onBenchNow) {
          const barW = tokenRadius * 2.1;
          const barH = 3.2;
          const barX = px - barW / 2;
          const barY = py + tokenRadius + 5;
          const fitRatio = Math.max(0, Math.min(1, p.stamina / 100));
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(barX - 0.5, barY - 0.5, barW + 1, barH + 1);
          ctx.fillStyle = fitRatio < 0.3 ? '#FB7185' : fitRatio < 0.55 ? '#FBBF24' : '#34D399';
          ctx.fillRect(barX, barY, barW * fitRatio, barH);
        }

        // Gold Captain Armband ('C') emblem on user's dot when appointed Club Captain
        if (p.isUser && plan.isClubCaptain && !p.sentOff) {
          const cx = px - tokenRadius * 0.78;
          const cy = py - tokenRadius * 0.78;
          const badgeR = Math.max(5.2, tokenRadius * 0.48);
          ctx.fillStyle = '#FBBF24';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#0F172A';
          ctx.font = `900 ${Math.max(7, Math.round(badgeR * 1.45))}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('C', cx, cy + 0.5);
        }

        // Medical cross badge on injured player
        if (p.injured && !p.sentOff) {
          const ix = px + tokenRadius * 0.72;
          const iy = py + tokenRadius * 0.72;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(ix, iy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(ix - 2.6, iy - 0.9, 5.2, 1.8);
          ctx.fillRect(ix - 0.9, iy - 2.6, 1.8, 5.2);
        }

        // Persistent mini yellow card indicator on shoulder if player is on a booking
        if (!p.sentOff && p.yellowCards > 0) {
          ctx.fillStyle = '#FACC15';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1;
          ctx.fillRect(px + tokenRadius * 0.55, py - tokenRadius * 0.95, 5.5, 7.5);
          ctx.strokeRect(px + tokenRadius * 0.55, py - tokenRadius * 0.95, 5.5, 7.5);
        }

        // Floating referee card popup directly above player on foul
        if (p.cardIndicatorTtl > 0 && p.cardIndicatorType) {
          const cardAlpha = Math.min(1, p.cardIndicatorTtl / 0.45);
          const bob = Math.sin(nowMs * 0.015) * 1.5;
          ctx.globalAlpha = cardAlpha;
          ctx.fillStyle = p.cardIndicatorType === 'yellow' ? '#FACC15' : '#EF4444';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.4;
          const cw = 9.5;
          const ch = 13;
          const cy = Math.max(padY + 6, py - tokenRadius - 15 + bob);
          ctx.beginPath();
          ctx.roundRect(px - cw / 2, cy - ch / 2, cw, ch, 1.8);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Particle sparks (rendered crisp above players)
      for (const sp of st.sparks) {
        const alpha = Math.max(0, sp.ttl / sp.maxTtl);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(padX + sp.x * pw, padY + sp.y * ph, sp.radius * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Football with subtle height-arc separation from ground shadow
      const groundX = padX + st.ball.x * pw;
      const groundY = padY + st.ball.y * ph;
      const loftPx = st.ball.z * 14;
      const ballR = Math.max(5.5, width * 0.0078) * (1 + st.ball.z * 0.18);

      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(groundX + 1.5, groundY + 2.5, ballR * 0.95, ballR * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      const bx = groundX;
      const by = groundY - loftPx;

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(bx, by, ballR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(bx, by, ballR * 0.34, 0, Math.PI * 2);
      ctx.fill();

      // Smooth fade-in / elastic-bounce banner (Team-colored GOAL! or concise event alert)
      if (st.flash && st.flash.ttl > 0) {
        const elapsed = st.flash.maxTtl - st.flash.ttl;
        const fadeIn = Math.min(1, elapsed / 0.18);
        const fadeOut = Math.min(1, st.flash.ttl / 0.42);
        const alpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));
        const bounceScale = st.flash.isGoal
          ? elapsed < 0.28
            ? 0.82 + Math.sin((elapsed / 0.28) * Math.PI * 0.72) * 0.3
            : 1.0
          : 1.0;

        ctx.save();
        ctx.globalAlpha = alpha;
        const isNarrow = width < 440;
        const bannerW = Math.min(280, width * (isNarrow ? 0.68 : 0.48));
        const bannerH = st.flash.isGoal ? (isNarrow ? 44 : 52) : isNarrow ? 36 : 42;
        const cx = width / 2;
        const cy = padY + (isNarrow ? 10 : 14) + bannerH / 2;

        ctx.translate(cx, cy);
        ctx.scale(bounceScale, bounceScale);

        ctx.fillStyle = st.flash.bgColor || 'rgba(11, 17, 23, 0.92)';
        ctx.strokeStyle = st.flash.isGoal ? '#FEF08A' : st.flash.color;
        ctx.lineWidth = st.flash.isGoal ? 2.6 : 2;
        ctx.beginPath();
        ctx.roundRect(-bannerW / 2, -bannerH / 2, bannerW, bannerH, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = st.flash.color;
        ctx.font = st.flash.isGoal
          ? `900 ${isNarrow ? 17 : 21}px system-ui, -apple-system, sans-serif`
          : `800 ${isNarrow ? 13 : 16}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.flash.text, 0, st.flash.subText ? (isNarrow ? -5 : -6) : 0.5);

        if (st.flash.subText) {
          ctx.font = `700 ${isNarrow ? 9.5 : 10.5}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.globalAlpha = alpha * 0.85;
          ctx.fillText(st.flash.subText, 0, isNarrow ? 11 : 14);
        }

        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const st = stateRef.current;

      const speedScale = st.speed === 4 ? 2.45 : st.speed === 2 ? 1.6 : 1.0;

      // Update transient VFX timers unless paused
      if (!st.paused) {
        if (st.tackleCooldown > 0) {
          st.tackleCooldown = Math.max(0, st.tackleCooldown - dt * speedScale);
        }
        if (st.offsideCooldown > 0) {
          st.offsideCooldown = Math.max(0, st.offsideCooldown - dt * speedScale);
        }
        if (st.offsideOverlay) {
          st.offsideOverlay.ttl -= dt;
          if (st.offsideOverlay.ttl <= 0) st.offsideOverlay = null;
        }
        for (const p of st.players) {
          if (p.cardIndicatorTtl > 0) {
            p.cardIndicatorTtl = Math.max(0, p.cardIndicatorTtl - dt);
          }
          if (p.justSubbedInTtl > 0) {
            p.justSubbedInTtl = Math.max(0, p.justSubbedInTtl - dt);
          }
          if (p.duelFlashTtl > 0) {
            p.duelFlashTtl = Math.max(0, p.duelFlashTtl - dt);
          }
        }
        if (st.flash) {
          st.flash.ttl -= dt;
          if (st.flash.ttl <= 0) st.flash = null;
        }
        if (st.shake) {
          st.shake.ttl -= dt;
          if (st.shake.ttl <= 0) st.shake = null;
        }
        if (st.celebration) {
          st.celebration.ttl -= dt;
          if (st.celebration.ttl <= 0) st.celebration = null;
        }
        if (st.netRipples.length > 0) {
          for (const r of st.netRipples) r.ttl -= dt;
          st.netRipples = st.netRipples.filter((r) => r.ttl > 0);
        }
        if (st.rings.length > 0) {
          for (const r of st.rings) r.ttl -= dt;
          st.rings = st.rings.filter((r) => r.ttl > 0);
        }
        if (st.sparks.length > 0) {
          for (const sp of st.sparks) {
            sp.ttl -= dt;
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.vx *= Math.exp(-3.2 * dt);
            sp.vy *= Math.exp(-3.2 * dt);
          }
          st.sparks = st.sparks.filter((sp) => sp.ttl > 0);
        }
        if (st.ball.fadingVectors.length > 0) {
          for (const v of st.ball.fadingVectors) {
            v.alpha -= dt * 1.15;
          }
          st.ball.fadingVectors = st.ball.fadingVectors.filter((v) => v.alpha > 0.02);
        }
      }

      // Advance active ball flight + handle impact VFX & Offside whistle
      const advancePassFlight = (easePow: number) => {
        const ap = st.ball.activePass;
        if (!ap) return;
        if (ap.targetIdx !== null && st.players[ap.targetIdx]) {
          ap.toX = st.players[ap.targetIdx].x;
          ap.toY = st.players[ap.targetIdx].y;
        }
        ap.progress = Math.min(1, ap.progress + dt / ap.duration);
        const ease = 1 - Math.pow(1 - ap.progress, easePow);

        if (ap.ctrlX !== undefined && ap.ctrlY !== undefined) {
          st.ball.x = evalQuadBezier(ap.fromX, ap.ctrlX, ap.toX, ease);
          st.ball.y = evalQuadBezier(ap.fromY, ap.ctrlY, ap.toY, ease);
        } else {
          st.ball.x = ap.fromX + (ap.toX - ap.fromX) * ease;
          st.ball.y = ap.fromY + (ap.toY - ap.fromY) * ease;
        }

        st.ball.z = ap.loft * Math.sin(ap.progress * Math.PI);
        st.ball.trail.push({ x: st.ball.x, y: st.ball.y });
        if (st.ball.trail.length > 14) st.ball.trail.shift();

        // Offside Call (Law 11) during open play once through ball is committed
        if (st.phase === 'playing' && ap.isOffsidePass && ap.offsideMeta && ap.progress >= 0.52) {
          const meta = ap.offsideMeta;
          const swappedNow = st.secondHalfSwapped;
          const eventMin = Math.max(1, Math.min(st.half === 1 ? 45 : 90, Math.floor(st.minuteFloat)));
          const attCode = meta.attackingSide === 'user' ? plan.club.shortCode : plan.opponent.shortCode;
          const defSide: 'user' | 'opp' = meta.attackingSide === 'user' ? 'opp' : 'user';
          const defCode = defSide === 'user' ? plan.club.shortCode : plan.opponent.shortCode;

          sfx.playRefFoulWhistle();
          st.offsideCooldown = 4.2;
          st.halfIncidentPoints += 0.25;
          st.ball.activePass = null;
          st.ball.queuedLegs = [];
          st.ball.z = 0;

          st.offsideOverlay = {
            ...meta,
            ttl: 2.35,
            maxTtl: 2.35,
          };
          st.rings.push({
            x: meta.attackerWorldX,
            y: meta.attackerWorldY,
            maxRadius: 0.056,
            color: '#FACC15',
            secondaryColor: '#EF4444',
            ttl: 0.78,
            maxTtl: 0.78,
            kind: 'tackle_foul',
            badgeText: 'ล้ำหน้า! OFFSIDE',
          });
          spawnSparks(meta.attackerWorldX, meta.attackerWorldY, 10, ['#FACC15', '#EF4444'], [0.06, 0.18], 0.45);
          st.flash = {
            text: 'ล้ำหน้า! (OFFSIDE)',
            subText: `${attCode} #${meta.receiverJersey} ยืนเกินแนวรับตัวสุดท้าย`,
            color: '#FACC15',
            bgColor: 'rgba(15, 23, 42, 0.94)',
            ttl: 1.9,
            maxTtl: 1.9,
          };

          const spotX = Math.max(0.08, Math.min(0.92, meta.attackerWorldX));
          const spotY = Math.max(0.1, Math.min(0.9, meta.attackerWorldY));
          const taker = findTransitionReceiver(st.players, defSide, spotX, spotY, ['def', 'mid']);
          st.possession = defSide;
          st.ball.carrierIdx = taker.idx;
          st.ball.x = spotX;
          st.ball.y = spotY;
          st.setPiece = {
            kind: 'FREE_KICK',
            attackingSide: defSide,
            spotX,
            spotY,
            takerIdx: taker.idx,
            timer: 0.82 / speedScale,
            maxTimer: 0.82 / speedScale,
            shotFired: false,
          };
          void swappedNow;

          setEvents((prev) => [
            ...prev,
            {
              minute: eventMin,
              type: 'CHANCE',
              eventKind: 'offside',
              teamId: meta.attackingSide === 'user' ? plan.club.id : plan.opponent.id,
              teamName: meta.attackingSide === 'user' ? plan.club.name : plan.opponent.name,
              teamShortCode: attCode,
              teamSide: meta.attackingSide,
              playerId: meta.receiverIsUser ? player.name : meta.receiverId,
              playerName: meta.receiverIsUser ? player.name : meta.receiverName,
              jerseyNumber: meta.receiverJersey,
              isUserPlayer: meta.receiverIsUser,
              text: `ล้ำหน้า! (OFFSIDE) [${attCode}] #${meta.receiverJersey} ${meta.receiverName} ยืนล้ำแนวรับ ${defCode} เป่าหยุดเกมให้ฟรีคิกตั้งเกมใหม่`,
              isPlayerHighlight: meta.receiverIsUser || meta.passerIsUser,
            },
          ]);
          return;
        }

        if (ap.progress >= 1) {
          st.ball.z = 0;
          if (ap.targetIdx !== null) {
            st.ball.carrierIdx = ap.targetIdx;
            if (
              st.phase === 'playing' &&
              ap.kind === 'pass' &&
              !ap.tag &&
              st.players[ap.targetIdx]?.side === 'user'
            ) {
              st.stats.userPassesCompleted += 1;
            }
          }
          if (st.phase === 'playing') {
            st.ball.fadingVectors.push({
              fromX: ap.fromX,
              fromY: ap.fromY,
              toX: ap.toX,
              toY: ap.toY,
              ctrlX: ap.ctrlX,
              ctrlY: ap.ctrlY,
              alpha: 0.72,
              kind: ap.kind,
              color: ap.color,
            });
          }

          const finishedTag = ap.tag;
          const endX = ap.toX;
          const endY = ap.toY;
          st.ball.activePass = null;

          // Impact choreography on arrival
          if (finishedTag === 'user_goal_shot') {
            const scorerIdx = st.players.findIndex((p) => p.isUser);
            const po = st.pendingOutcome;
            const banner = po?.outcome.outcomeType === 'ASSIST' ? 'ASSIST + GOAL!' : 'GOOOAL!';
            st.lastScoringSide = 'user';
            triggerGoalEffects('user', endX, endY, banner, scorerIdx >= 0 ? scorerIdx : 9);
            sfx.playGoal();
            if (po) applyPendingOutcome(po);
          } else if (finishedTag === 'opp_goal_shot') {
            const oppAtt = st.players.findIndex((p) => p.side === 'opp' && p.role === 'att');
            st.lastScoringSide = 'opp';
            triggerGoalEffects('opp', endX, endY, `${plan.opponent.shortCode} GOAL!`, oppAtt >= 0 ? oppAtt : 20);
            sfx.playOppGoal();
            if (st.pendingOutcome) applyPendingOutcome(st.pendingOutcome);
          } else if (finishedTag === 'ambient_user_goal') {
            if (st.pendingAmbientGoals.user > 0) {
              const inc = st.pendingAmbientGoals.user;
              st.pendingAmbientGoals.user = 0;
              setTeamScore((s) => s + inc);
            }
            st.stats.userShots += 1;
            st.stats.userShotsOnTarget += 1;
            setMatchStats({ ...st.stats });
            const userAtt = st.players.findIndex((p) => p.side === 'user' && p.role === 'att' && !p.sentOff);
            triggerGoalEffects('user', endX, endY, `${plan.club.shortCode} GOAL!`, userAtt >= 0 ? userAtt : 9);
            sfx.playGoal();
            st.kickoffResetTimer = 0.85;
            st.possession = 'opp';
          } else if (finishedTag === 'ambient_opp_goal') {
            if (st.pendingAmbientGoals.opp > 0) {
              const inc = st.pendingAmbientGoals.opp;
              st.pendingAmbientGoals.opp = 0;
              setOpponentScore((s) => s + inc);
            }
            st.stats.oppShots += 1;
            st.stats.oppShotsOnTarget += 1;
            setMatchStats({ ...st.stats });
            const oppAtt = st.players.findIndex((p) => p.side === 'opp' && p.role === 'att' && !p.sentOff);
            triggerGoalEffects('opp', endX, endY, `${plan.opponent.shortCode} GOAL!`, oppAtt >= 0 ? oppAtt : 20);
            sfx.playOppGoal();
            st.kickoffResetTimer = 0.85;
            st.possession = 'user';
          } else if (finishedTag === 'assist_feed') {
            // Second leg: teammate blasts it into the net from verified attacking range
            sfx.playKick();
            const swapped = st.secondHalfSwapped;
            const shotX = toWorldX(Math.max(0.72, toCanonX(endX, swapped)), swapped);
            const goal = getSideGoalForHalf('user', swapped);
            const shotTargetY = toWorldY(0.515, swapped);
            st.ball.activePass = {
              fromX: shotX,
              fromY: endY,
              toX: goal.x,
              toY: shotTargetY,
              progress: 0,
              duration: 0.42,
              targetIdx: null,
              kind: 'shot',
              color: userKit,
              loft: 0.32,
              tag: 'user_goal_shot',
            };
            st.ball.fadingVectors.push({
              fromX: shotX,
              fromY: endY,
              toX: goal.x,
              toY: shotTargetY,
              alpha: 0.95,
              kind: 'shot',
              color: userKit,
            });
          } else if (finishedTag === 'gk_user_save') {
            sfx.playKick();
            triggerShake(2.8, 0.2);
            st.rings.push({
              x: endX,
              y: endY,
              maxRadius: 0.06,
              color: '#38BDF8',
              secondaryColor: '#FFFFFF',
              ttl: 0.55,
              maxTtl: 0.55,
              kind: 'save',
              badgeText: 'SUPER SAVE!',
            });
            spawnSparks(endX, endY, 12, ['#38BDF8', '#FFFFFF'], [0.08, 0.22], 0.5);
            st.flash = { text: 'SUPER SAVE!', color: '#38BDF8', ttl: 1.45, maxTtl: 1.45 };
            // Parry deflection out toward user fullback/wing so user retains possession
            const swapped = st.secondHalfSwapped;
            const outletX = toWorldX(0.2, swapped);
            const outletY = toWorldY(0.2, swapped);
            const userOutlet = findTransitionReceiver(st.players, 'user', outletX, outletY, ['def', 'mid']);
            st.possession = 'user';
            st.ball.activePass = {
              fromX: endX,
              fromY: endY,
              toX: st.players[userOutlet.idx]?.x ?? outletX,
              toY: st.players[userOutlet.idx]?.y ?? outletY,
              progress: 0,
              duration: 0.44,
              targetIdx: userOutlet.idx,
              kind: 'clearance',
              color: '#38BDF8',
              loft: 0.35,
            };
            if (st.pendingOutcome) applyPendingOutcome(st.pendingOutcome);
          } else if (finishedTag === 'setpiece_save') {
            sfx.playMiss();
            triggerShake(2.4, 0.18);
            st.rings.push({
              x: endX,
              y: endY,
              maxRadius: 0.056,
              color: '#38BDF8',
              secondaryColor: '#FFFFFF',
              ttl: 0.58,
              maxTtl: 0.58,
              kind: 'save',
              badgeText: 'SAVED!',
            });
            spawnSparks(endX, endY, 11, ['#38BDF8', '#FFFFFF'], [0.07, 0.2], 0.48);
            st.flash = { text: 'GK SAVED!', color: '#38BDF8', ttl: 1.35, maxTtl: 1.35 };
            const swapped = st.secondHalfSwapped;
            const defSide: 'user' | 'opp' = toCanonX(endX, swapped) > 0.5 ? 'opp' : 'user';
            st.possession = defSide;
            const midCanonX = defSide === 'opp' ? 0.56 : 0.44;
            const outletTarget = findTransitionReceiver(
              st.players,
              defSide,
              toWorldX(midCanonX, swapped),
              toWorldY(0.42, swapped),
              ['mid', 'def']
            );
            const outletPlayer = st.players[outletTarget.idx];
            st.ball.activePass = {
              fromX: endX,
              fromY: endY,
              toX: outletPlayer ? outletPlayer.x : toWorldX(midCanonX, swapped),
              toY: outletPlayer ? outletPlayer.y : toWorldY(0.42, swapped),
              progress: 0,
              duration: 0.45,
              targetIdx: outletTarget.idx,
              kind: 'clearance',
              color: '#38BDF8',
              loft: 0.25,
              tag: 'turnover_clearance',
            };
          } else if (finishedTag === 'save_shot' || finishedTag === 'block_shot') {
            sfx.playMiss();
            triggerShake(2.2, 0.16);
            st.rings.push({
              x: endX,
              y: endY,
              maxRadius: 0.052,
              color: finishedTag === 'save_shot' ? '#38BDF8' : '#FBBF24',
              ttl: 0.5,
              maxTtl: 0.5,
              kind: 'save',
              badgeText: finishedTag === 'save_shot' ? 'SAVED!' : 'BLOCKED',
            });
            spawnSparks(endX, endY, 9, ['#38BDF8', '#FBBF24'], [0.06, 0.18], 0.45);
            const po = st.pendingOutcome;
            if (po) {
              st.flash = {
                text: po.outcome.outcomeType === 'KEY_PASS' ? 'KEY PASS · SAVED' : 'โดนสกัด · สลับรุก',
                color: po.outcome.outcomeType === 'KEY_PASS' ? '#38BDF8' : '#FBBF24',
                ttl: 1.4,
                maxTtl: 1.4,
              };
              applyPendingOutcome(po);
            }
            // Transition possession to opponent & build/clear ball out toward midfield instead of stalling in opp box
            const swapped = st.secondHalfSwapped;
            if (toCanonX(endX, swapped) > 0.58) {
              st.possession = 'opp';
              const midTarget = findTransitionReceiver(
                st.players,
                'opp',
                toWorldX(0.56, swapped),
                toWorldY(0.48, swapped),
                ['mid', 'def']
              );
              const oppMid = st.players[midTarget.idx];
              const canonOutX = oppMid ? Math.min(0.62, Math.max(0.46, toCanonX(oppMid.x, swapped))) : 0.56;
              const outletX = toWorldX(canonOutX, swapped);
              const outletY = oppMid ? oppMid.y : toWorldY(0.48, swapped);
              if (oppMid) {
                oppMid.tx = outletX;
                oppMid.ty = outletY;
              }
              st.ball.activePass = {
                fromX: endX,
                fromY: endY,
                toX: outletX,
                toY: outletY,
                progress: 0,
                duration: 0.45,
                targetIdx: midTarget.idx,
                kind: 'clearance',
                color: '#FBBF24',
                loft: 0.22,
                tag: 'turnover_clearance',
              };
            }
          } else if (st.ball.queuedLegs.length > 0) {
            const [nextLeg, ...restLegs] = st.ball.queuedLegs;
            st.ball.queuedLegs = restLegs;
            if (nextLeg.possessionSide) {
              st.possession = nextLeg.possessionSide;
            }
            if (nextLeg.kind === 'shot') {
              sfx.playKick();
            }
            const nextDestX =
              nextLeg.targetIdx !== undefined &&
              nextLeg.targetIdx !== null &&
              st.players[nextLeg.targetIdx] &&
              nextLeg.kind !== 'shot'
                ? st.players[nextLeg.targetIdx].x
                : nextLeg.toX;
            const nextDestY =
              nextLeg.targetIdx !== undefined &&
              nextLeg.targetIdx !== null &&
              st.players[nextLeg.targetIdx] &&
              nextLeg.kind !== 'shot'
                ? st.players[nextLeg.targetIdx].y
                : nextLeg.toY;
            st.ball.activePass = {
              fromX: endX,
              fromY: endY,
              toX: nextDestX,
              toY: nextDestY,
              ctrlX: nextLeg.ctrlX,
              ctrlY: nextLeg.ctrlY,
              progress: 0,
              duration: nextLeg.duration,
              targetIdx: nextLeg.targetIdx ?? null,
              kind: nextLeg.kind,
              color: nextLeg.color,
              loft: nextLeg.loft,
              tag: nextLeg.tag,
            };
            st.ball.fadingVectors.push({
              fromX: endX,
              fromY: endY,
              toX: nextDestX,
              toY: nextDestY,
              ctrlX: nextLeg.ctrlX,
              ctrlY: nextLeg.ctrlY,
              alpha: 0.88,
              kind: nextLeg.kind,
              color: nextLeg.color,
            });
          }
        }
      };

      // STAGING PHASE
      if (st.phase === 'staging' && !st.paused) {
        st.stagingTimer -= dt;
        advancePassFlight(2.5);
        steerPlayersSmoothly(st.players, dt, 1.45, {
          allowTightWall: st.pendingDecision?.category === 'FREE_KICK',
        });

        if (st.stagingTimer <= 0 && st.pendingDecision) {
          const prompt = st.pendingDecision;
          st.pendingDecision = null;
          st.ball.activePass = null;
          st.ball.queuedLegs = [];
          st.ball.z = 0;
          sfx.playWhistle();
          setActiveDecision(prompt);
          setPhase('decision');
          st.phase = 'decision';
        }
      }

      // ANIMATING_OUTCOME PHASE: play full field action animation BEFORE showing outcome summary card
      if (st.phase === 'animating_outcome' && !st.paused) {
        const po = st.pendingOutcome;
        st.animTimer -= dt * (st.speed >= 4 ? 1.4 : 1);
        advancePassFlight(2.4);

        if (po) {
          po.elapsed += dt;

          // Resolve DEFEND_DUEL physical lunge/impact around 0.32s
          if (po.prompt.category === 'DEFEND_DUEL' && !po.duelResolved && po.elapsed >= 0.32) {
            po.duelResolved = true;
            const swapped = st.secondHalfSwapped;
            const userDir = getSideDirectionForHalf('user', swapped);
            const userP = st.players.find((p) => p.isUser);
            const oppAtt = st.players.find(
              (p) => p.side === 'opp' && p.role !== 'gk' && !p.sentOff && Math.hypot(p.x - st.ball.x, p.y - st.ball.y) < 0.16
            );

            if (po.outcome.outcomeType === 'TACKLE') {
              sfx.playKick();
              triggerShake(2.8, 0.2);
              st.rings.push({
                x: st.ball.x,
                y: st.ball.y,
                maxRadius: 0.06,
                color: '#34D399',
                secondaryColor: '#38BDF8',
                ttl: 0.62,
                maxTtl: 0.62,
                kind: 'tackle_clean',
                badgeText: 'CLEAN TACKLE',
              });
              spawnSparks(st.ball.x, st.ball.y, 12, ['#34D399', '#38BDF8', '#FFFFFF'], [0.08, 0.24], 0.5);
              if (userP) {
                userP.vx += 0.15 * userDir;
              }
              if (oppAtt) {
                oppAtt.vx -= 0.22 * userDir;
                oppAtt.vy += oppAtt.y < st.ball.y ? -0.14 : 0.14;
              }
              st.flash = { text: 'CLEAN TACKLE!', color: '#34D399', ttl: 1.5, maxTtl: 1.5 };
              // Clear ball upfield to a real user midfielder so possession flips cleanly
              st.possession = 'user';
              const clearX = toWorldX(Math.min(0.56, toCanonX(st.ball.x, swapped) + 0.25), swapped);
              const clearY = toWorldY(0.36, swapped);
              const clearTarget = findTransitionReceiver(st.players, 'user', clearX, clearY, ['mid', 'att']);
              st.ball.activePass = {
                fromX: st.ball.x,
                fromY: st.ball.y,
                toX: st.players[clearTarget.idx]?.x ?? clearX,
                toY: st.players[clearTarget.idx]?.y ?? clearY,
                progress: 0,
                duration: 0.45,
                targetIdx: clearTarget.idx,
                kind: 'clearance',
                color: '#34D399',
                loft: 0.24,
              };
              applyPendingOutcome(po);
            } else if (po.outcome.outcomeType === 'YELLOW') {
              sfx.playRefFoulWhistle();
              sfx.playFoul();
              triggerShake(3.6, 0.24);
              st.rings.push({
                x: st.ball.x,
                y: st.ball.y,
                maxRadius: 0.062,
                color: '#F59E0B',
                secondaryColor: '#EF4444',
                ttl: 0.75,
                maxTtl: 0.75,
                kind: 'tackle_foul',
                badgeText: 'FOUL · ใบเหลือง',
                cardIcon: 'yellow',
              });
              spawnSparks(st.ball.x, st.ball.y, 12, ['#FACC15', '#EF4444'], [0.08, 0.22], 0.5);
              if (userP) userP.vx -= 0.18 * userDir;
              if (oppAtt) oppAtt.vx -= 0.24 * userDir;
              st.flash = { text: 'YELLOW CARD', color: '#FACC15', ttl: 1.5, maxTtl: 1.5 };

              if (po.outcome.opponentGoalDelta > 0 && !po.counterShotFired) {
                po.counterShotFired = true;
                const legs = buildValidatedShotSequence(st.players, 'opp', st.ball.x, st.ball.y, 0.495, oppKit, 'opp_goal_shot', swapped, {
                  shotDuration: 0.48,
                });
                const [first, ...rest] = legs;
                st.ball.queuedLegs = rest;
                st.ball.activePass = {
                  fromX: st.ball.x,
                  fromY: st.ball.y,
                  toX: first.toX,
                  toY: first.toY,
                  progress: 0,
                  duration: first.duration,
                  targetIdx: first.targetIdx ?? null,
                  kind: first.kind,
                  color: first.color,
                  loft: first.loft,
                  tag: first.tag,
                };
              } else {
                applyPendingOutcome(po);
              }
            } else {
              // Beaten in duel (CHANCE)
              sfx.playFoul();
              st.rings.push({
                x: st.ball.x,
                y: st.ball.y,
                maxRadius: 0.052,
                color: '#FB7185',
                ttl: 0.55,
                maxTtl: 0.55,
                kind: 'tackle_foul',
                badgeText: 'หลุดตำแหน่ง!',
              });
              if (oppAtt) oppAtt.vx -= 0.24 * userDir;
              if (po.outcome.opponentGoalDelta > 0 && !po.counterShotFired) {
                po.counterShotFired = true;
                const legs = buildValidatedShotSequence(st.players, 'opp', st.ball.x, st.ball.y, 0.51, oppKit, 'opp_goal_shot', swapped, {
                  shotDuration: 0.46,
                });
                const [first, ...rest] = legs;
                st.ball.queuedLegs = rest;
                st.ball.activePass = {
                  fromX: st.ball.x,
                  fromY: st.ball.y,
                  toX: first.toX,
                  toY: first.toY,
                  progress: 0,
                  duration: first.duration,
                  targetIdx: first.targetIdx ?? null,
                  kind: first.kind,
                  color: first.color,
                  loft: first.loft,
                  tag: first.tag,
                };
              } else {
                applyPendingOutcome(po);
              }
            }
          }
        }

        if (st.celebration) {
          updateCelebrationTargets(st.players, st.celebration, st.simClock);
        } else {
          updateTeamShapeTargets(
            st.players,
            st.ball.x,
            st.ball.y,
            st.ball.carrierIdx,
            st.possession,
            plan.teamTactic,
            plan.opponentTactic,
            st.simClock,
            st.secondHalfSwapped,
            null,
            st.ball.activePass?.targetIdx ?? null,
            st.captainShoutActive,
            st.half === 2 ? st.halfTimeTactic : undefined,
            st.activeInstruction?.pitchBehavior,
            st.liveTactics,
            st.activeDuel
          );
        }
        steerPlayersSmoothly(st.players, dt, 1.35);

        if (st.animTimer <= 0 && !st.ball.activePass && st.ball.queuedLegs.length === 0) {
          let isGoalOutcome = false;
          if (po) {
            isGoalOutcome = po.outcome.teamGoalDelta > 0 || po.outcome.opponentGoalDelta > 0;
            applyPendingOutcome(po);
            if (isGoalOutcome) {
              // Goal animation & banner play strictly on 2D pitch + bottom Event Ticker
              setLatestOutcome(null);
            } else {
              setLatestOutcome(po.outcome);
              showLiveBanner(
                'spotlight',
                po.outcome.headline,
                po.outcome.detail,
                po.outcome.success ? '#38BDF8' : '#FB7185',
                1400
              );
            }
          }
          st.pendingOutcome = null;
          st.outcomeTimer = isGoalOutcome ? 0.95 : 1.15;
          setPhase('outcome');
          st.phase = 'outcome';
        }
      }

      // OUTCOME SUMMARY PHASE (celebrate ~1.5s on pitch & ticker, then auto-resume)
      if (st.phase === 'outcome' && !st.paused) {
        st.simClock += dt * 0.7;
        const isGoalCelebration = Boolean(st.celebration || st.lastScoringSide);
        st.outcomeTimer -= dt * (!isGoalCelebration && st.speed >= 4 ? 1.5 : 1);
        if (st.celebration) {
          updateCelebrationTargets(st.players, st.celebration, st.simClock);
        }
        steerPlayersSmoothly(st.players, dt, 1.0);
        if (st.outcomeTimer <= 0) {
          resumeFromOutcome();
        }
      }

      // PLAYING PHASE
      if (st.phase === 'playing' && !st.paused) {
        st.simClock += dt * speedScale;
        const swapped = st.secondHalfSwapped;
        const prevMin = Math.floor(st.minuteFloat);
        const halfBase = st.half === 1 ? 45 : 90;
        const maxClock = st.half === 1 ? 45 + (st.firstHalfAdded ?? 6) : 90 + (st.secondHalfAdded ?? 7);

        if (!st.setPiece) {
          st.minuteFloat = Math.min(maxClock, st.minuteFloat + dt * 2.8 * st.speed);
        }
        const curMin = Math.floor(st.minuteFloat);
        if (curMin !== prevMin) {
          setMinute(Math.min(halfBase, curMin));
          if (st.captainShoutUntilMin !== null) {
            if (st.minuteFloat >= st.captainShoutUntilMin) {
              st.captainShoutUntilMin = null;
              st.captainShoutActive = false;
              setCaptainShoutRemainingMin(0);
              st.flash = {
                text: "CAPTAIN'S SHOUT สิ้นสุด",
                color: '#FBBF24',
                ttl: 1.0,
                maxTtl: 1.0,
              };
            } else {
              st.captainShoutActive = true;
              setCaptainShoutRemainingMin(Math.max(1, Math.ceil(st.captainShoutUntilMin - st.minuteFloat)));
            }
          }
        }
        const captainShoutActiveNow = Boolean(
          plan.isClubCaptain && st.captainShoutUntilMin !== null && st.minuteFloat < st.captainShoutUntilMin
        );
        st.captainShoutActive = captainShoutActiveNow;

        // Trigger dynamic 4th-official stoppage time board at 45' and 90'
        if (st.half === 1 && st.minuteFloat >= 45 && st.firstHalfAdded === null) {
          const added = Math.max(1, Math.min(6, Math.round(st.halfIncidentPoints + 0.6)));
          st.firstHalfAdded = added;
          setMinute(45);
          setStoppageElapsed(1);
          setStoppageDisplay({ half: 1, baseMinute: 45, addedMinutes: added });
          st.flash = { text: `ทดเวลา +${added} นาที`, color: '#34D399', ttl: 1.15, maxTtl: 1.15 };
          setEvents((prev) => [
            ...prev,
            {
              minute: 45,
              type: 'KICKOFF',
              eventKind: 'stoppage',
              text: `ผู้ตัดสินที่ 4 ชูป้ายทดเวลาบาดเจ็บครึ่งแรก +${added} นาที`,
              isPlayerHighlight: false,
            },
          ]);
        } else if (st.half === 2 && st.minuteFloat >= 90 && st.secondHalfAdded === null) {
          const added = Math.max(1, Math.min(7, Math.round(st.halfIncidentPoints + 0.8)));
          st.secondHalfAdded = added;
          setMinute(90);
          setStoppageElapsed(1);
          setStoppageDisplay({ half: 2, baseMinute: 90, addedMinutes: added });
          st.flash = { text: `ทดเวลา +${added} นาที`, color: '#34D399', ttl: 1.15, maxTtl: 1.15 };
          setEvents((prev) => [
            ...prev,
            {
              minute: 90,
              type: 'KICKOFF',
              eventKind: 'stoppage',
              text: `ผู้ตัดสินที่ 4 ชูป้ายทดเวลาบาดเจ็บครึ่งหลัง +${added} นาที`,
              isPlayerHighlight: false,
            },
          ]);
        } else if (
          (st.half === 1 && st.firstHalfAdded !== null && st.minuteFloat >= 45) ||
          (st.half === 2 && st.secondHalfAdded !== null && st.minuteFloat >= 90)
        ) {
          const addedCap = st.half === 1 ? st.firstHalfAdded! : st.secondHalfAdded!;
          const elapsedStop = Math.min(addedCap, Math.max(1, Math.floor(st.minuteFloat - halfBase) + 1));
          if (curMin !== prevMin) {
            setStoppageElapsed(elapsedStop);
          }
        }

        if (st.kickoffResetTimer > 0) {
          st.kickoffResetTimer -= dt;
          if (st.kickoffResetTimer <= 0) {
            resetBallToCenterKickoff(st.possession);
          }
        }

        // Ambient events
        while (
          st.nextAmbientIdx < plan.ambientEvents.length &&
          st.minuteFloat >= plan.ambientEvents[st.nextAmbientIdx].minute &&
          (st.half === 2 || plan.ambientEvents[st.nextAmbientIdx].minute <= 45)
        ) {
          const amb = plan.ambientEvents[st.nextAmbientIdx];
          st.nextAmbientIdx += 1;
          if (amb.teamGoalDelta > 0) {
            st.pendingAmbientGoals.user += amb.teamGoalDelta;
            const legs = buildValidatedShotSequence(st.players, 'user', st.ball.x, st.ball.y, 0.48, userKit, 'ambient_user_goal', swapped, {
              shotDuration: 0.44,
            });
            const [first, ...rest] = legs;
            st.ball.queuedLegs = rest;
            st.possession = 'user';
            st.ball.activePass = {
              fromX: st.ball.x,
              fromY: st.ball.y,
              toX: first.toX,
              toY: first.toY,
              progress: 0,
              duration: first.duration,
              targetIdx: first.targetIdx ?? null,
              kind: first.kind,
              color: first.color,
              loft: first.loft,
              tag: first.tag,
            };
          } else if (amb.opponentGoalDelta > 0) {
            st.pendingAmbientGoals.opp += amb.opponentGoalDelta;
            const legs = buildValidatedShotSequence(st.players, 'opp', st.ball.x, st.ball.y, 0.51, oppKit, 'ambient_opp_goal', swapped, {
              shotDuration: 0.44,
            });
            const [first, ...rest] = legs;
            st.ball.queuedLegs = rest;
            st.possession = 'opp';
            st.ball.activePass = {
              fromX: st.ball.x,
              fromY: st.ball.y,
              toX: first.toX,
              toY: first.toY,
              progress: 0,
              duration: first.duration,
              targetIdx: first.targetIdx ?? null,
              kind: first.kind,
              color: first.color,
              loft: first.loft,
              tag: first.tag,
            };
          }
          setEvents((prev) => [...prev, amb.event]);
        }

        // Drain live player stamina during active play & update fitness indicator
        const deltaMin = Math.max(0, st.minuteFloat - prevMin);
        if (!st.setPiece && st.kickoffResetTimer <= 0) {
          const minRate = dt * 2.8 * st.speed;
          const mentalDrain =
            st.liveTactics.mentality === 'attacking'
              ? 1.18
              : st.liveTactics.mentality === 'defensive'
              ? 0.84
              : 1.0;
          const tackDrain = st.liveTactics.tackling === 'aggressive' ? 1.12 : 1.0;
          const phyMitigation = Math.max(0.7, 1.18 - effectiveProfile.stats.physical * 0.005);
          for (const p of st.players) {
            if (p.sentOff || p.subbedOut || p.role === 'gk') continue;
            if (p.isUser && !st.subbedOn) continue;
            const roleDrain = p.role === 'mid' ? 0.78 : p.role === 'att' ? 0.72 : 0.58;
            const tacScale = p.side === 'user' ? mentalDrain * tackDrain : 1.0;
            const userScale = p.isUser ? phyMitigation : 1.0;
            p.stamina = Math.max(8, p.stamina - minRate * roleDrain * tacScale * userScale);
          }
          const curUserP = st.players.find((p) => p.isUser);
          if (curUserP) {
            const roundedFit = Math.max(0, Math.min(100, Math.round(curUserP.stamina)));
            setUserFitness((prev) => (prev === roundedFit ? prev : roundedFit));
          }
        }
        void deltaMin;

        // Trigger scheduled bench sub-on between minutes 60 and 75
        if (!st.subbedOn && st.subOnMinute !== null && st.minuteFloat >= st.subOnMinute) {
          st.subbedOn = true;
          setIsWaitingOnBench(false);
          sfx.playWhistle('kickoff');
          const userP = st.players.find((p) => p.isUser);
          const replacedStarter =
            st.players.find((p) => p.side === 'user' && !p.isUser && p.role === (userP?.role ?? 'mid') && !p.sentOff && !p.subbedOut) ??
            st.players.find((p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && !p.sentOff && !p.subbedOut);
          if (replacedStarter) {
            replacedStarter.subbedOut = true;
          }
          benchPoolRef.current.user = benchPoolRef.current.user.filter((b) => !b.isUserPlayer);
          const outId = replacedStarter?.playerId ?? `${plan.club.shortCode}_#${pickFreshSubJersey(st.players, 'user')}`;
          const outName = replacedStarter?.playerName ?? `${plan.club.shortCode} #${replacedStarter?.jersey ?? 14}`;
          const outJersey = replacedStarter?.jersey ?? 14;
          if (userP) {
            userP.x = 0.5;
            userP.y = 0.96;
            userP.tx = userP.baseX;
            userP.ty = userP.baseY;
            userP.smoothTx = userP.baseX;
            userP.smoothTy = userP.baseY;
            userP.justSubbedInTtl = 3.2;
          }
          showSubstitutionBoard({
            side: 'user',
            teamShortCode: plan.club.shortCode,
            teamColor: userKit,
            minute: st.subOnMinute,
            outJersey,
            outLabel: outName,
            inJersey: player.avatar.squadNumber,
            inLabel: player.name,
            reasonTh: 'ส่งตัวสำรองลงสนาม',
            isUserSubOn: true,
          });
          st.flash = {
            text: `SUB ON · น.${st.subOnMinute}'`,
            subText: `${player.name} ลงสนามจากม้านั่งสำรอง!`,
            color: '#34D399',
            ttl: 2.0,
            maxTtl: 2.0,
          };
          showLiveBanner(
            'spotlight',
            `เปลี่ยนตัวลงสนาม! นาทีที่ ${st.subOnMinute}'`,
            `โค้ชส่ง ${player.name} ลงสนาม — โชว์ฟอร์มสะสมความไว้ใจ!`,
            '#34D399',
            2200
          );
          setEvents((prev) => [
            ...prev,
            {
              minute: st.subOnMinute!,
              type: 'SUB',
              eventKind: 'substitution',
              teamId: plan.club.id,
              teamName: plan.club.name,
              teamShortCode: plan.club.shortCode,
              teamSide: 'user',
              playerId: player.name,
              playerName: player.name,
              jerseyNumber: player.avatar.squadNumber,
              isUserPlayer: true,
              substitution: {
                inPlayerId: player.name,
                inPlayerName: player.name,
                inJersey: player.avatar.squadNumber,
                inIsUserPlayer: true,
                outPlayerId: outId,
                outPlayerName: outName,
                outJersey,
                outIsUserPlayer: false,
                reason: 'ส่งตัวสำรองลงสนาม',
              },
              text: `${st.subOnMinute}' Sub (${plan.club.shortCode}): #${player.avatar.squadNumber} ${player.name} ON for #${outJersey} ${outName}`,
              isPlayerHighlight: true,
            },
          ]);
        }

        // Dynamic Minute 55+ AI & User Substitutions (Fatigue / Card Risk / Form)
        const preCheckDecision = plan.decisions[st.nextDecisionIdx];
        const nearDecisionWindow = Boolean(
          preCheckDecision &&
            (st.half === 2 || preCheckDecision.minute <= 45) &&
            preCheckDecision.minute - st.minuteFloat <= 1.8
        );
        if (st.half === 2 && curMin >= 55 && curMin <= 87 && !st.setPiece && !nearDecisionWindow) {
          const userPNow = st.players.find((p) => p.isUser);
          if (st.subbedOn && st.subbedOffMinute === null && userPNow && !userPNow.sentOff) {
            if (userPNow.stamina < 30) {
              executeUserSubOff(curMin, 'fatigue', 'ความฟิตต่ำกว่า 30% (หมดแรง)');
            } else if (curMin !== prevMin) {
              if (
                userPNow.yellowCards >= 1 &&
                ((st.liveTactics.tackling === 'aggressive' && curMin >= 58 && Math.random() < 0.24) ||
                  (st.stats.userFoulsCommitted >= 2 && curMin >= 62 && Math.random() < 0.28))
              ) {
                executeUserSubOff(
                  curMin,
                  'card_risk',
                  'มีใบเหลืองติดตัว เสี่ยงโดนใบแดงไล่ออก'
                );
              } else if (
                liveMetricsRef.current.rating < 5.9 &&
                curMin >= 64 &&
                Math.random() < 0.26
              ) {
                executeUserSubOff(
                  curMin,
                  'poor_form',
                  `ฟอร์มในสนามต่ำ (${liveMetricsRef.current.rating.toFixed(1)}) โค้ชปรับแท็กติก`
                );
              }
            }
          }

          if (curMin >= st.nextUserAiSubMin && st.userSubsUsed < 3) {
            executeAiSubstitution('user', curMin);
            st.nextUserAiSubMin = curMin + 8 + Math.floor(Math.random() * 5);
          }
          if (curMin >= st.nextOppSubMin && st.oppSubsUsed < 3) {
            executeAiSubstitution('opp', curMin);
            st.nextOppSubMin = curMin + 8 + Math.floor(Math.random() * 5);
          }
        }

        // If subbed off, skip remaining interactive user decisions automatically
        if (st.subbedOffMinute !== null && st.nextDecisionIdx < plan.decisions.length) {
          st.nextDecisionIdx = plan.decisions.length;
        }

        const nextDecisionReady =
          st.subbedOn &&
          st.subbedOffMinute === null &&
          st.nextDecisionIdx < plan.decisions.length &&
          st.minuteFloat >= plan.decisions[st.nextDecisionIdx].minute &&
          (st.half === 2 || plan.decisions[st.nextDecisionIdx].minute <= 45);

        // Real-Time AI Manager Dynamic Tactical Adjustment & Synchronized Touchline Instruction
        if (!nextDecisionReady && !st.setPiece && st.phase === 'playing') {
          const m = liveMetricsRef.current;
          const minInt = Math.floor(st.minuteFloat);
          const outfieldUser = st.players.filter(
            (p) =>
              p.side === 'user' &&
              !p.sentOff &&
              !p.subbedOut &&
              p.role !== 'gk' &&
              (p.isUser ? st.subbedOn : true)
          );
          const avgTeamFitness =
            outfieldUser.length > 0
              ? outfieldUser.reduce((s, p) => s + p.stamina, 0) / outfieldUser.length
              : 75;
          const nextAiPlan = evaluateAiManagerLiveTactics({
            baseTactic: plan.teamTactic,
            minute: minInt,
            teamScore: m.teamScore,
            opponentScore: m.opponentScore,
            avgTeamFitness,
            userRedCards: st.stats.userReds,
            oppRedCards: st.stats.oppReds,
            clubPrestige: plan.club.prestige,
            opponentPrestige: plan.opponent.prestige,
            isSecondHalf: st.half === 2,
          });

          if (
            nextAiPlan.modeKey !== st.aiTacticalModeKey &&
            (minInt - st.lastAiTacticalSwitchMin >= 2 || st.stats.userReds > 0 || m.teamScore !== m.opponentScore)
          ) {
            st.aiTacticalModeKey = nextAiPlan.modeKey;
            st.lastAiTacticalSwitchMin = minInt;
            st.liveTactics = nextAiPlan.liveTactics;
            st.halfTimeTactic = nextAiPlan.halfTimeTactic;
            setAiTacticalPlan(nextAiPlan);
            setLiveTactics(nextAiPlan.liveTactics);
            setHalfTimeTactic(nextAiPlan.halfTimeTactic);

            let switchedInstruction: ManagerInstruction | null = null;
            if (st.subbedOn && st.subbedOffMinute === null) {
              const currentFitsNewPlan =
                st.activeInstruction &&
                nextAiPlan.preferredInstructionIds.includes(st.activeInstruction.id);
              if (!currentFitsNewPlan) {
                const nextInst = getDynamicTouchlineInstruction(save, {
                  minute: minInt,
                  teamScore: m.teamScore,
                  opponentScore: m.opponentScore,
                  excludeIds: st.activeInstruction ? [st.activeInstruction.id] : [],
                  opponent: plan.opponent,
                  overrideContext: nextAiPlan.targetInstructionContext,
                  preferredInstructionIds: nextAiPlan.preferredInstructionIds,
                });
                if (nextInst && nextInst.id !== st.activeInstruction?.id) {
                  st.activeInstruction = nextInst;
                  st.instructionHistoryIds.push(nextInst.id);
                  st.goalsConcededAtInstrSwitch = m.opponentScore;
                  setActiveInstruction(nextInst);
                  setNeglectWarningText(null);
                  switchedInstruction = nextInst;
                }
              }
            }

            const accentColor =
              nextAiPlan.accentTone === 'rose'
                ? '#F43F5E'
                : nextAiPlan.accentTone === 'sky'
                ? '#38BDF8'
                : nextAiPlan.accentTone === 'amber'
                ? '#F59E0B'
                : '#10B981';

            st.flash = {
              text: nextAiPlan.bannerTitleTh,
              subText: switchedInstruction
                ? `ภารกิจใหม่: ${switchedInstruction.titleTh}`
                : nextAiPlan.headlineTh,
              color: accentColor,
              ttl: 2.1,
              maxTtl: 2.1,
            };
            showLiveBanner(
              'spotlight',
              nextAiPlan.bannerTitleTh,
              switchedInstruction
                ? `${nextAiPlan.reasonTh} · ภารกิจใหม่: ${switchedInstruction.titleTh}`
                : nextAiPlan.reasonTh,
              accentColor,
              2600
            );
            setEvents((prev) => [
              ...prev,
              {
                minute: Math.min(90, Math.max(1, minInt)),
                type: 'KEY_PASS',
                eventKind: 'coach_note',
                teamId: plan.club.id,
                teamShortCode: plan.club.shortCode,
                teamSide: 'user',
                text: `${nextAiPlan.bannerTitleTh} (${minInt}'): ${nextAiPlan.reasonTh}${
                  switchedInstruction ? ` [คำสั่งใหม่: ${switchedInstruction.titleTh}]` : ''
                }`,
                isPlayerHighlight: true,
              },
            ]);
          }
        }

        const halfTimeReached =
          st.half === 1 &&
          st.firstHalfAdded !== null &&
          st.minuteFloat >= 45 + st.firstHalfAdded &&
          !st.setPiece &&
          !st.ball.activePass &&
          st.ball.queuedLegs.length === 0 &&
          st.pendingAmbientGoals.user === 0 &&
          st.pendingAmbientGoals.opp === 0 &&
          !(st.nextDecisionIdx < plan.decisions.length && plan.decisions[st.nextDecisionIdx].minute <= 45);

        const fullTimeReached =
          st.half === 2 &&
          st.secondHalfAdded !== null &&
          st.minuteFloat >= 90 + st.secondHalfAdded &&
          !st.setPiece &&
          !st.ball.activePass &&
          st.ball.queuedLegs.length === 0 &&
          st.pendingAmbientGoals.user === 0 &&
          st.pendingAmbientGoals.opp === 0 &&
          st.nextDecisionIdx >= plan.decisions.length;

        // Enter staging phase smoothly before decision
        if (nextDecisionReady) {
          // Flush any pending ambient goal buildup before staging decision
          if (st.pendingAmbientGoals.user > 0) {
            const inc = st.pendingAmbientGoals.user;
            st.pendingAmbientGoals.user = 0;
            setTeamScore((s) => s + inc);
          }
          if (st.pendingAmbientGoals.opp > 0) {
            const inc = st.pendingAmbientGoals.opp;
            st.pendingAmbientGoals.opp = 0;
            setOpponentScore((s) => s + inc);
          }
          st.ball.queuedLegs = [];
          st.kickoffResetTimer = 0;
          st.setPiece = null;

          const prompt = plan.decisions[st.nextDecisionIdx];
          st.nextDecisionIdx += 1;
          st.halfIncidentPoints += 0.45;
          st.minuteFloat = prompt.minute;
          setMinute(prompt.minute);

          st.celebration = null;
          stageDecisionTargets(st.players, prompt.category, st.ball, swapped);
          st.pendingDecision = prompt;
          st.stagingTimer = 0.65;
          setPhase('staging');
          st.phase = 'staging';
        } else if (halfTimeReached) {
          st.ball.activePass = null;
          st.ball.queuedLegs = [];
          st.ball.z = 0;
          st.celebration = null;
          st.setPiece = null;
          setStoppageDisplay(null);
          setStoppageElapsed(0);
          setMatchStats({ ...st.stats });
          setMinute(45);
          sfx.playWhistle('halftime');
          st.flash = { text: 'HALF TIME', color: '#E2E8F0', ttl: 1.0, maxTtl: 1.0 };

          // Halftime Fitness Recovery: recover 80% of missing fitness, capped at 100%
          for (const p of st.players) {
            if (p.sentOff || p.subbedOut) continue;
            if (p.isUser && !st.subbedOn) continue;
            const currentFitness = Math.max(0, Math.min(100, p.stamina));
            const missingFitness = 100 - currentFitness;
            const recoveredFitness = missingFitness * 0.8;
            p.stamina = Math.min(100, currentFitness + recoveredFitness);
          }
          const curUserHt = st.players.find((p) => p.isUser);
          if (curUserHt && st.subbedOn && st.subbedOffMinute === null) {
            const recoveredUserFit = Math.max(0, Math.min(100, Math.round(curUserHt.stamina)));
            setUserFitness(recoveredUserFit);
          }

          const metrics = liveMetricsRef.current;
          const outfieldHt = st.players.filter(
            (p) => p.side === 'user' && !p.sentOff && !p.subbedOut && p.role !== 'gk' && (p.isUser ? st.subbedOn : true)
          );
          const avgHtFitness =
            outfieldHt.length > 0
              ? outfieldHt.reduce((s, p) => s + p.stamina, 0) / outfieldHt.length
              : 78;
          const htPreviewPlan = evaluateAiManagerLiveTactics({
            baseTactic: plan.teamTactic,
            minute: 46,
            teamScore: metrics.teamScore,
            opponentScore: metrics.opponentScore,
            avgTeamFitness: avgHtFitness,
            userRedCards: st.stats.userReds,
            oppRedCards: st.stats.oppReds,
            clubPrestige: plan.club.prestige,
            opponentPrestige: plan.opponent.prestige,
            isSecondHalf: true,
          });
          setAiTacticalPlan(htPreviewPlan);
          setHalfTimeTactic(htPreviewPlan.halfTimeTactic);
          setLiveTactics(htPreviewPlan.liveTactics);
          setEvents((prev) => [
            ...prev,
            {
              minute: 45,
              type: 'KICKOFF',
              eventKind: 'halftime',
              text: `หมดครึ่งแรก! ${plan.club.name} ${metrics.teamScore} - ${metrics.opponentScore} ${plan.opponent.name}`,
              isPlayerHighlight: false,
            },
          ]);
          setPhase('halftime');
          st.phase = 'halftime';
        } else if (fullTimeReached) {
          const flushedUser = st.pendingAmbientGoals.user;
          const flushedOpp = st.pendingAmbientGoals.opp;
          if (flushedUser > 0) {
            st.pendingAmbientGoals.user = 0;
            setTeamScore((s) => s + flushedUser);
          }
          if (flushedOpp > 0) {
            st.pendingAmbientGoals.opp = 0;
            setOpponentScore((s) => s + flushedOpp);
          }
          st.ball.queuedLegs = [];
          setStoppageDisplay(null);
          setStoppageElapsed(0);
          setMatchStats({ ...st.stats });

          const metrics = liveMetricsRef.current;
          const finalTeam = metrics.teamScore + flushedUser;
          const finalOpp = metrics.opponentScore + flushedOpp;
          const baseFinalRating = Number(Math.max(5.0, Math.min(10.0, metrics.rating)).toFixed(1));
          const curInst = st.activeInstruction;
          const instrEval = curInst
            ? evaluateManagerInstructionProgress(curInst, {
                rating: baseFinalRating,
                playerGoals: metrics.playerGoals,
                playerAssists: metrics.playerAssists,
                goalsConceded: finalOpp,
                teamScore: finalTeam,
                opponentScore: finalOpp,
                hasRedCard: st.stats.playerReds > 0,
                tacticalReport: {
                  shotsOnTarget: st.stats.userShotsOnTarget,
                  userShots: st.stats.userShots,
                  passesCompleted: st.stats.userPassesCompleted,
                  tacklesWon: st.stats.userTackles,
                  interceptions: st.stats.userInterceptions,
                  keyPasses: st.stats.userKeyPasses,
                  boxEntries: st.stats.userBoxEntries,
                  turnovers: st.stats.userTurnovers,
                  foulsCommitted: st.stats.userFoulsCommitted,
                  userYellows: st.stats.userYellows,
                  userReds: st.stats.userReds,
                  playerYellows: st.stats.playerYellows,
                  playerReds: st.stats.playerReds,
                  goalsConceded: finalOpp,
                  goalsConcededSinceSwitch: Math.max(0, finalOpp - st.goalsConcededAtInstrSwitch),
                  neglectStrikes: st.neglectStrikes,
                  subbedOffMinute: st.subbedOffMinute,
                  finalInstruction: curInst,
                },
                isClubCaptain: Boolean(plan.isClubCaptain),
              })
            : null;
          const bonusRating =
            instrEval?.completed && !st.instructionRatingApplied ? curInst?.ratingReward ?? 0.3 : 0;
          const finalRating = Number(
            Math.max(5.0, Math.min(10.0, baseFinalRating + bonusRating)).toFixed(1)
          );
          if (bonusRating > 0) {
            st.instructionRatingApplied = true;
            setInstructionRatingApplied(true);
            setRating(finalRating);
          }

          st.minuteFloat = 90;
          setMinute(90);
          sfx.playWhistle('fulltime');
          setEvents((prev) => [
            ...prev,
            {
              minute: 90,
              type: 'FULLTIME',
              eventKind: 'fulltime',
              teamId: plan.club.id,
              teamShortCode: plan.club.shortCode,
              teamSide: 'user',
              text: `หมดเวลาการแข่งขัน! ${plan.club.name} ${finalTeam} - ${finalOpp} ${plan.opponent.name} (เรตติ้งของคุณ: ${finalRating})`,
              isPlayerHighlight: false,
            },
          ]);
          setPhase('fulltime');
          st.phase = 'fulltime';
        } else {
          // Track live ball possession & sync stats periodically
          if (!st.setPiece && st.kickoffResetTimer <= 0) {
            if (st.possession === 'user') {
              st.stats.userPossTicks += dt * speedScale;
            } else {
              st.stats.oppPossTicks += dt * speedScale;
            }
            st.statsSyncTimer += dt;
            if (st.statsSyncTimer >= 0.45) {
              st.statsSyncTimer = 0;
              setMatchStats({ ...st.stats });
            }
          }

          if (st.setPiece) {
            // Execute open-play Free Kick or Penalty set piece on the 2D pitch
            const sp = st.setPiece;
            sp.timer -= dt * speedScale;
            st.possession = sp.attackingSide;
            st.ball.x = sp.spotX;
            st.ball.y = sp.spotY;
            st.ball.z = 0;

            const taker = st.players[sp.takerIdx];
            const attDir = getSideDirectionForHalf(sp.attackingSide, swapped);
            if (taker) {
              taker.tx = Math.max(0.06, Math.min(0.94, sp.spotX - attDir * 0.024));
              taker.ty = sp.spotY;
            }
            const defSide: 'user' | 'opp' = sp.attackingSide === 'user' ? 'opp' : 'user';
            const defGk = st.players.find((p) => p.side === defSide && p.role === 'gk');
            if (defGk) {
              defGk.tx = toWorldX(defSide === 'user' ? 0.045 : 0.955, swapped);
              defGk.ty = toWorldY(0.5, swapped);
            }

            if (sp.timer <= 0 && !sp.shotFired) {
              sp.shotFired = true;
              sfx.playKick();
              const isUserAtt = sp.attackingSide === 'user';
              const kitColor = isUserAtt ? userKit : oppKit;
              const goal = getSideGoalForHalf(sp.attackingSide, swapped);
              const goalY = toWorldY(0.45 + Math.random() * 0.1, swapped);
              const canonSpotX = toCanonX(sp.spotX, swapped);
              const inShootRange = isUserAtt ? canonSpotX >= 0.64 : canonSpotX <= 0.36;
              const eventMin = Math.min(halfBase, Math.floor(st.minuteFloat));

              if (sp.kind === 'PENALTY' || inShootRange) {
                if (isUserAtt) {
                  st.stats.userShots += 1;
                } else {
                  st.stats.oppShots += 1;
                }
                const goalChance = sp.kind === 'PENALTY' ? 0.72 : 0.3;
                const isGoal = Math.random() < goalChance;
                if (isGoal) {
                  if (isUserAtt) {
                    st.stats.userShotsOnTarget += 1;
                    st.pendingAmbientGoals.user += 1;
                  } else {
                    st.stats.oppShotsOnTarget += 1;
                    st.pendingAmbientGoals.opp += 1;
                  }
                  const attName = isUserAtt ? plan.club.name : plan.opponent.name;
                  const attCode = isUserAtt ? plan.club.shortCode : plan.opponent.shortCode;
                  const attTeamId = isUserAtt ? plan.club.id : plan.opponent.id;
                  const scorerId = taker?.isUser ? player.name : taker?.playerId ?? `${attCode}_#9`;
                  const scorerName = taker?.isUser ? player.name : taker?.playerName ?? `${attCode} #9`;
                  const scorerJersey = taker?.jersey ?? 9;
                  const scorerIsUser = Boolean(taker?.isUser);
                  setEvents((prev) => [
                    ...prev,
                    {
                      minute: eventMin,
                      type: 'GOAL',
                      eventKind: 'goal',
                      teamId: attTeamId,
                      teamName: attName,
                      teamShortCode: attCode,
                      teamSide: sp.attackingSide,
                      playerId: scorerId,
                      playerName: scorerName,
                      jerseyNumber: scorerJersey,
                      isUserPlayer: scorerIsUser,
                      text:
                        sp.kind === 'PENALTY'
                          ? `${eventMin}' Goal (${attCode}): #${scorerJersey} ${scorerName} (จุดโทษ)`
                          : `${eventMin}' Goal (${attCode}): #${scorerJersey} ${scorerName} (ฟรีคิก)`,
                      isPlayerHighlight: scorerIsUser,
                    },
                  ]);
                  st.ball.activePass = {
                    fromX: sp.spotX,
                    fromY: sp.spotY,
                    toX: goal.x,
                    toY: goalY,
                    progress: 0,
                    duration: sp.kind === 'PENALTY' ? 0.36 : 0.46,
                    targetIdx: null,
                    kind: 'shot',
                    color: kitColor,
                    loft: sp.kind === 'PENALTY' ? 0.18 : 0.38,
                    tag: isUserAtt ? 'ambient_user_goal' : 'ambient_opp_goal',
                  };
                } else {
                  if (isUserAtt) {
                    st.stats.userShotsOnTarget += 1;
                  } else {
                    st.stats.oppShotsOnTarget += 1;
                  }
                  const attName = isUserAtt ? plan.club.name : plan.opponent.name;
                  const attCode = isUserAtt ? plan.club.shortCode : plan.opponent.shortCode;
                  const attTeamId = isUserAtt ? plan.club.id : plan.opponent.id;
                  const takerId = taker?.isUser ? player.name : taker?.playerId;
                  const takerName = taker?.isUser ? player.name : taker?.playerName;
                  setEvents((prev) => [
                    ...prev,
                    {
                      minute: eventMin,
                      type: 'CHANCE',
                      eventKind: 'chance',
                      teamId: attTeamId,
                      teamName: attName,
                      teamShortCode: attCode,
                      teamSide: sp.attackingSide,
                      playerId: takerId,
                      playerName: takerName,
                      jerseyNumber: taker?.jersey,
                      isUserPlayer: Boolean(taker?.isUser),
                      text:
                        sp.kind === 'PENALTY'
                          ? `[${attCode}] #${taker?.jersey ?? '?'} ${takerName ?? attName} ยิงจุดโทษแต่ผู้รักษาประตูพุ่งปัดไว้ได้!`
                          : `[${attCode}] #${taker?.jersey ?? '?'} ${takerName ?? attName} ปั่นฟรีคิกถูกผู้รักษาประตูพุ่งปัดพ้นอันตราย`,
                      isPlayerHighlight: Boolean(taker?.isUser),
                    },
                  ]);
                  st.ball.activePass = {
                    fromX: sp.spotX,
                    fromY: sp.spotY,
                    toX: defGk ? defGk.x : goal.x,
                    toY: goalY,
                    progress: 0,
                    duration: sp.kind === 'PENALTY' ? 0.36 : 0.45,
                    targetIdx: null,
                    kind: 'shot',
                    color: '#38BDF8',
                    loft: sp.kind === 'PENALTY' ? 0.16 : 0.34,
                    tag: 'setpiece_save',
                  };
                }
                setMatchStats({ ...st.stats });
              } else {
                const targetIdx = chooseNextPassTarget(
                  st.players,
                  sp.takerIdx,
                  sp.attackingSide,
                  isUserAtt ? plan.teamTactic : plan.opponentTactic,
                  swapped,
                  true,
                  st.half === 2 ? st.halfTimeTactic : undefined,
                  isUserAtt ? st.activeInstruction?.pitchBehavior : null,
                  isUserAtt ? st.liveTactics : null
                );
                const receiver = st.players[targetIdx];
                if (receiver) {
                  const dist = Math.hypot(receiver.x - sp.spotX, receiver.y - sp.spotY);
                  st.ball.activePass = {
                    fromX: sp.spotX,
                    fromY: sp.spotY,
                    toX: receiver.x,
                    toY: receiver.y,
                    progress: 0,
                    duration: Math.max(0.36, Math.min(0.68, dist * 1.2)) / speedScale,
                    targetIdx,
                    kind: 'pass',
                    color: '#FFFFFF',
                    loft: 0.28,
                  };
                }
              }
              st.setPiece = null;
            }
          } else if (st.kickoffResetTimer > 0) {
            // Keep ball still inside net briefly during ambient goal celebration
          } else if (!st.ball.activePass) {
            const carrier = st.players[st.ball.carrierIdx];
            if (carrier) {
              const dir = getSideDirectionForHalf(carrier.side, swapped);
              const targetBallX = carrier.x + dir * 0.015;
              const targetBallY = carrier.y;
              const bEase = 1 - Math.exp(-16 * dt * speedScale);
              st.ball.x += (targetBallX - st.ball.x) * bEase;
              st.ball.y += (targetBallY - st.ball.y) * bEase;
              st.ball.z = 0;
              st.ball.trail.push({ x: st.ball.x, y: st.ball.y });
              if (st.ball.trail.length > 8) st.ball.trail.shift();
            }

            // Enhanced 1v1 Duel Lock-on, Collisions, Directional Ball Ricochet, Cards & Injuries
            const upcomingCheck = plan.decisions[st.nextDecisionIdx];
            const nearKeyMoment = Boolean(
              upcomingCheck &&
                (st.half === 2 || upcomingCheck.minute <= 45) &&
                upcomingCheck.minute - st.minuteFloat <= 2.4
            );

            if (st.activeDuel) {
              const duel = st.activeDuel;
              duel.timer -= dt * speedScale;
              const dCar = st.players[duel.carrierIdx];
              const dDef = st.players[duel.defIdx];
              if (!dCar || !dDef || dCar.sentOff || dDef.sentOff || nearKeyMoment) {
                st.activeDuel = null;
              } else {
                duel.x = (dCar.x + dDef.x) * 0.5;
                duel.y = (dCar.y + dDef.y) * 0.5;
                dCar.duelFlashTtl = Math.max(dCar.duelFlashTtl, 0.14);
                dDef.duelFlashTtl = Math.max(dDef.duelFlashTtl, 0.14);
                st.ball.x += (duel.x - st.ball.x) * Math.min(1, dt * 18);
                st.ball.y += (duel.y - st.ball.y) * Math.min(1, dt * 18);

                if (duel.timer <= 0) {
                  st.activeDuel = null;
                  st.tackleCooldown = 1.65;
                  const dx = dCar.x - dDef.x;
                  const dy = dCar.y - dDef.y;
                  const dNorm = Math.max(0.01, Math.hypot(dx, dy));
                  const nx = dx / dNorm;
                  const ny = dy / dNorm;

                  // Physical clash knockback recoil impulses
                  dDef.vx += nx * 0.18;
                  dDef.vy += ny * 0.18;
                  dCar.vx -= nx * 0.15;
                  dCar.vy -= ny * 0.18;

                  const statDiff = (duel.defPower - duel.attPower) * 0.0052;
                  const shoutDefBonus = captainShoutActiveNow && dDef.side === 'user' ? 0.08 : 0;
                  const htDefShift =
                    st.half === 2 && dDef.side === 'user'
                      ? st.halfTimeTactic === 'counter_attack'
                        ? 0.07
                        : st.halfTimeTactic === 'all_out_attack'
                        ? -0.05
                        : 0.02
                      : 0;
                  const liveTackDefBonus =
                    dDef.side === 'user'
                      ? st.liveTactics.tackling === 'aggressive'
                        ? 0.11
                        : st.liveTactics.tackling === 'safe'
                        ? -0.06
                        : 0
                      : 0;
                  const liveTackFoulMult =
                    dDef.side === 'user'
                      ? st.liveTactics.tackling === 'aggressive'
                        ? 1.85
                        : st.liveTactics.tackling === 'safe'
                        ? 0.48
                        : 1
                      : 1;
                  const tlFoulMult =
                    dDef.side === 'user' && st.activeInstruction?.pitchBehavior
                      ? st.activeInstruction.pitchBehavior.foulRiskMultiplier
                      : 1;

                  const roll = Math.random();
                  const cleanThreshold = Math.max(
                    0.28,
                    Math.min(0.76, 0.48 + statDiff + shoutDefBonus + htDefShift + liveTackDefBonus)
                  );
                  const foulThreshold = Math.min(
                    0.96,
                    cleanThreshold + 0.25 * tlFoulMult * liveTackFoulMult
                  );
                  const eventMin = Math.max(1, Math.min(halfBase, Math.floor(st.minuteFloat)));

                  if (roll < cleanThreshold) {
                    // Clean 1v1 Tackle: win ball & directional deflection/ricochet!
                    sfx.playKick();
                    triggerShake(2.2, 0.16);
                    st.possession = dDef.side;
                    st.ball.carrierIdx = duel.defIdx;
                    if (dDef.side === 'user') {
                      st.stats.userTackles += 1;
                      if (dDef.isUser) st.stats.userInterceptions += 1;
                    } else {
                      st.stats.oppTackles += 1;
                    }
                    setMatchStats({ ...st.stats });

                    st.rings.push({
                      x: st.ball.x,
                      y: st.ball.y,
                      maxRadius: 0.056,
                      color: '#34D399',
                      secondaryColor: '#38BDF8',
                      ttl: 0.55,
                      maxTtl: 0.55,
                      kind: 'tackle_clean',
                      badgeText: '1v1 TACKLE!',
                    });
                    spawnSparks(st.ball.x, st.ball.y, 12, ['#34D399', '#38BDF8', '#FFFFFF'], [0.08, 0.24], 0.45);
                    st.flash = { text: 'แย่งบอล 1v1 สำเร็จ!', color: '#34D399', ttl: 1.05, maxTtl: 1.05 };

                    // Ball ricochet along tackle impulse vector toward best outlet teammate
                    const defDir = getSideDirectionForHalf(dDef.side, swapped);
                    const ricochetX = Math.max(0.08, Math.min(0.92, st.ball.x + (nx * 0.12 + defDir * 0.14)));
                    const ricochetY = Math.max(0.1, Math.min(0.9, st.ball.y + ny * 0.14));
                    const outlet = findTransitionReceiver(st.players, dDef.side, ricochetX, ricochetY, ['mid', 'att', 'def']);
                    const outletRec = st.players[outlet.idx];
                    if (outletRec && outlet.idx !== duel.defIdx) {
                      const dist = Math.hypot(outletRec.x - st.ball.x, outletRec.y - st.ball.y);
                      st.ball.activePass = {
                        fromX: st.ball.x,
                        fromY: st.ball.y,
                        toX: outletRec.x,
                        toY: outletRec.y,
                        progress: 0,
                        duration: Math.max(0.28, Math.min(0.55, dist * 1.1)) / speedScale,
                        targetIdx: outlet.idx,
                        kind: 'clearance',
                        color: '#34D399',
                        loft: 0.14,
                      };
                    }
                  } else if (roll < foulThreshold) {
                    // Hard Foul in 1v1 Duel: Whistle, Yellow/Red card, Set Piece, and occasional Injury!
                    sfx.playRefFoulWhistle();
                    sfx.playFoul();
                    triggerShake(3.6, 0.25);

                    if (dDef.side === 'user') {
                      st.stats.userFouls += 1;
                      if (dDef.isUser) st.stats.userFoulsCommitted += 1;
                    } else {
                      st.stats.oppFouls += 1;
                    }
                    st.halfIncidentPoints += 0.35;

                    const cardRoll = Math.random();
                    const aggCardBoost =
                      dDef.side === 'user' && st.liveTactics.tackling === 'aggressive'
                        ? 0.22
                        : dDef.side === 'user' && st.liveTactics.tackling === 'safe'
                        ? -0.2
                        : 0;
                    const straightRedProb =
                      dDef.side === 'user' && st.liveTactics.tackling === 'aggressive' ? 0.085 : 0.04;
                    let cardType: 'yellow' | 'red' | null = null;
                    if (cardRoll < straightRedProb) {
                      cardType = 'red';
                      dDef.sentOff = true;
                    } else if (cardRoll < Math.max(0.18, 0.42 + aggCardBoost)) {
                      if (dDef.yellowCards >= 1) {
                        cardType = 'red';
                        dDef.yellowCards = 2;
                        dDef.sentOff = true;
                      } else {
                        cardType = 'yellow';
                        dDef.yellowCards = 1;
                      }
                    }

                    if (cardType) {
                      dDef.cardIndicatorType = cardType;
                      dDef.cardIndicatorTtl = 2.5;
                      st.halfIncidentPoints += cardType === 'red' ? 0.75 : 0.35;
                      if (cardType === 'yellow') {
                        if (dDef.side === 'user') st.stats.userYellows += 1;
                        else st.stats.oppYellows += 1;
                        if (dDef.isUser) st.stats.playerYellows += 1;
                      } else {
                        if (dDef.side === 'user') st.stats.userReds += 1;
                        else st.stats.oppReds += 1;
                        if (dDef.isUser) st.stats.playerReds += 1;
                      }
                      if (dDef.isUser && cardType === 'red' && st.subbedOffMinute === null) {
                        st.subbedOffMinute = eventMin;
                        setSubbedOffMinute(eventMin);
                        st.nextDecisionIdx = plan.decisions.length;
                        st.speed = 4;
                        setSpeed(4);
                        setNeglectWarningText(`โดนใบแดงไล่ออก น.${eventMin}' — กำลังจำลองเวลาที่เหลือ`);
                        showLiveBanner(
                          'opp_goal',
                          `ใบแดงไล่ออก! (${eventMin}')`,
                          `${player.name} โดนไล่ออกจากสนามจากการเข้าปะทะหนัก`,
                          '#EF4444',
                          2600
                        );
                      } else if (dDef.isUser && st.activeInstruction) {
                        const cautiousSet = new Set<ManagerInstructionId>([
                          'defend_deep_block',
                          'hold_possession_tempo',
                          'midfield_tackle_cautious',
                          'compact_wing_cover',
                          'counter_outlet_hold',
                          'disciplined_play',
                        ]);
                        if (cautiousSet.has(st.activeInstruction.id)) {
                          registerNeglectStrike(
                            'เข้าสกัดพลาดจนโดนใบเตือนสวนทางคำสั่งโค้ช',
                            eventMin
                          );
                        }
                      }
                    }

                    // Occasional In-Field Injury on hard foul
                    const injuryProb =
                      dDef.side === 'user' && st.liveTactics.tackling === 'aggressive' ? 0.14 : 0.08;
                    const causedInjury = !st.injuryOccurred && Math.random() < injuryProb && eventMin <= 87;
                    if (causedInjury) {
                      dCar.injured = true;
                      sfx.playInjury();
                      if (dCar.isUser && st.subbedOffMinute === null) {
                        const injWks = Math.random() < 0.35 ? 2 : 1;
                        executeUserSubOff(
                          eventMin,
                          'injury',
                          `ได้รับบาดเจ็บจากการเข้าปะทะหนักในสนาม (พักราว ${injWks} สัปดาห์)`,
                          injWks
                        );
                      } else {
                        executeAiSubstitution(
                          dCar.side,
                          eventMin,
                          duel.carrierIdx,
                          'บาดเจ็บจากการเข้าปะทะในสนาม'
                        );
                      }
                    }

                    const inBox = isInsideDefendingPenaltyBox(st.ball.x, st.ball.y, dDef.side, swapped);
                    const foulTeamName = dDef.side === 'user' ? plan.club.shortCode : plan.opponent.shortCode;
                    const attTeamName = dCar.side === 'user' ? plan.club.shortCode : plan.opponent.shortCode;

                    st.rings.push({
                      x: st.ball.x,
                      y: st.ball.y,
                      maxRadius: 0.064,
                      color: cardType === 'red' ? '#EF4444' : inBox ? '#FB7185' : '#F59E0B',
                      secondaryColor: cardType === 'red' ? '#FACC15' : '#FFFFFF',
                      ttl: 0.8,
                      maxTtl: 0.8,
                      kind: 'tackle_foul',
                      badgeText: inBox
                        ? 'PENALTY!'
                        : cardType === 'red'
                        ? 'ใบแดง! ไล่ออก'
                        : cardType === 'yellow'
                        ? 'FOUL · ใบเหลือง'
                        : causedInjury
                        ? 'FOUL · บาดเจ็บ!'
                        : 'FOUL!',
                      cardIcon: cardType ?? undefined,
                    });
                    spawnSparks(
                      st.ball.x,
                      st.ball.y,
                      13,
                      cardType === 'red' ? ['#EF4444', '#FACC15'] : ['#F59E0B', '#FFFFFF'],
                      [0.08, 0.22],
                      0.5
                    );
                    st.flash = {
                      text: inBox
                        ? 'PENALTY!'
                        : cardType === 'red'
                        ? 'RED CARD!'
                        : cardType === 'yellow'
                        ? 'FOUL · ใบเหลือง'
                        : causedInjury
                        ? 'FOUL · บาดเจ็บ!'
                        : 'FREE KICK',
                      color: cardType === 'red' ? '#EF4444' : '#FACC15',
                      ttl: 1.35,
                      maxTtl: 1.35,
                    };

                    const taker = findTransitionReceiver(
                      st.players,
                      dCar.side,
                      st.ball.x,
                      st.ball.y,
                      ['att', 'mid']
                    );
                    const penSpotX = toWorldX(dCar.side === 'user' ? 0.885 : 0.115, swapped);
                    const penSpotY = toWorldY(0.5, swapped);
                    const spotX = inBox ? penSpotX : Math.max(0.09, Math.min(0.91, st.ball.x));
                    const spotY = inBox ? penSpotY : Math.max(0.11, Math.min(0.89, st.ball.y));

                    st.possession = dCar.side;
                    st.ball.carrierIdx = taker.idx;
                    st.setPiece = {
                      kind: inBox ? 'PENALTY' : 'FREE_KICK',
                      attackingSide: dCar.side,
                      spotX,
                      spotY,
                      takerIdx: taker.idx,
                      timer: 0.72 / speedScale,
                      maxTimer: 0.72 / speedScale,
                      shotFired: false,
                    };
                    setMatchStats({ ...st.stats });

                    const foulTeamObj = dDef.side === 'user' ? plan.club : plan.opponent;
                    const foulTeamId = foulTeamObj.id;
                    const defPlayerId = dDef.isUser ? player.name : dDef.playerId;
                    const defPlayerName = dDef.isUser ? player.name : dDef.playerName;
                    const isSecondYellowRed = cardType === 'red' && dDef.yellowCards >= 2;
                    const cardPrefix =
                      cardType === 'red'
                        ? isSecondYellowRed
                          ? `ใบเหลืองที่ 2 เป็นใบแดงไล่ออก! [${foulTeamName}] #${dDef.jersey} ${defPlayerName} · `
                          : `ใบแดงไล่ออก! [${foulTeamName}] #${dDef.jersey} ${defPlayerName} · `
                        : cardType === 'yellow'
                        ? `ใบเหลือง [${foulTeamName}] #${dDef.jersey} ${defPlayerName} · `
                        : '';
                    setEvents((prev) => [
                      ...prev,
                      {
                        minute: eventMin,
                        type: cardType ? 'YELLOW' : 'CHANCE',
                        eventKind:
                          cardType === 'red'
                            ? 'red_card'
                            : cardType === 'yellow'
                            ? 'yellow_card'
                            : 'foul',
                        teamId: foulTeamId,
                        teamName: foulTeamObj.name,
                        teamShortCode: foulTeamName,
                        teamSide: dDef.side,
                        playerId: defPlayerId,
                        playerName: defPlayerName,
                        jerseyNumber: dDef.jersey,
                        isUserPlayer: Boolean(dDef.isUser),
                        cardType: cardType ?? undefined,
                        text: inBox
                          ? `${cardPrefix}ฟาวล์ในเขตโทษ! ${foulTeamName} เสียจุดโทษให้ ${attTeamName}`
                          : `${cardPrefix}ดวล 1v1 ฟาวล์! ${foulTeamName} เสียฟรีคิกให้ ${attTeamName}${
                              causedInjury ? ' (มีผู้เล่นบาดเจ็บ)' : ''
                            }`,
                        isPlayerHighlight: Boolean(dDef.isUser || dCar.isUser || cardType === 'red'),
                      },
                    ]);
                  } else {
                    // Attacker wins 1v1 Duel: burst past defender!
                    const attDir = getSideDirectionForHalf(dCar.side, swapped);
                    dCar.vx += attDir * 0.24;
                    dDef.vx -= attDir * 0.16;
                    st.rings.push({
                      x: st.ball.x,
                      y: st.ball.y,
                      maxRadius: 0.046,
                      color: '#38BDF8',
                      ttl: 0.45,
                      maxTtl: 0.45,
                      kind: 'tackle_clean',
                      badgeText: 'หลบหลีก 1v1!',
                    });
                    spawnSparks(st.ball.x, st.ball.y, 8, ['#38BDF8', '#FFFFFF'], [0.06, 0.16], 0.36);
                  }
                }
              }
            } else if (
              carrier &&
              carrier.role !== 'gk' &&
              !carrier.sentOff &&
              st.tackleCooldown <= 0 &&
              !st.celebration &&
              !nearKeyMoment
            ) {
              let nearestDefIdx = -1;
              let nearestDist = 999;
              st.players.forEach((p, idx) => {
                if (
                  p.side !== carrier.side &&
                  p.role !== 'gk' &&
                  !p.sentOff &&
                  !(p.isUser && !st.subbedOn)
                ) {
                  const d = Math.hypot((p.x - carrier.x) * 1.65, p.y - carrier.y);
                  if (d < nearestDist) {
                    nearestDist = d;
                    nearestDefIdx = idx;
                  }
                }
              });

              if (nearestDefIdx >= 0 && nearestDist < 0.066) {
                const def = st.players[nearestDefIdx];
                const defStaminaMod = 0.78 + 0.22 * (def.stamina / 100);
                const carStaminaMod = 0.78 + 0.22 * (carrier.stamina / 100);
                const defStatScore =
                  (def.isUser
                    ? (effectiveProfile.stats.defending + effectiveProfile.stats.physical) * 0.5
                    : def.side === 'user'
                    ? plan.club.defense
                    : plan.opponent.defense) * defStaminaMod;
                const carStatScore =
                  (carrier.isUser
                    ? (effectiveProfile.stats.dribbling + effectiveProfile.stats.pace) * 0.5
                    : carrier.side === 'user'
                    ? plan.club.attack
                    : plan.opponent.attack) * carStaminaMod;

                const duelDur = 0.28 / speedScale;
                st.activeDuel = {
                  carrierIdx: st.ball.carrierIdx,
                  defIdx: nearestDefIdx,
                  x: (carrier.x + def.x) * 0.5,
                  y: (carrier.y + def.y) * 0.5,
                  timer: duelDur,
                  maxTimer: duelDur,
                  defPower: defStatScore,
                  attPower: carStatScore,
                };
                carrier.duelFlashTtl = 0.38;
                def.duelFlashTtl = 0.38;
              }
            }

            if (!st.setPiece && !st.ball.activePass && !st.activeDuel) {
              // Quick release when an opponent presses closely into tackling distance
              if (carrier) {
                const nearestOppDist = st.players.reduce((best, opp) => {
                  if (
                    opp.side === carrier.side ||
                    opp.role === 'gk' ||
                    opp.sentOff ||
                    (opp.isUser && !st.subbedOn)
                  ) {
                    return best;
                  }
                  const d = Math.hypot((opp.x - carrier.x) * 1.65, opp.y - carrier.y);
                  return Math.min(best, d);
                }, 999);
                if (nearestOppDist < 0.115) {
                  st.ball.dribbleTimer = Math.min(st.ball.dribbleTimer, 0.22);
                }
              }

              st.ball.dribbleTimer -= dt * speedScale;
              st.possessionShiftTimer -= dt * speedScale;

              if (st.ball.dribbleTimer <= 0) {
                let nextSide = st.possession;
                let turnoverChallenge = false;
                if (st.possessionShiftTimer <= 0) {
                  nextSide = st.possession === 'user' ? 'opp' : 'user';
                  st.possession = nextSide;
                  const shoutHoldOffset =
                    captainShoutActiveNow ? (nextSide === 'user' ? 1.15 : -0.75) : 0;
                  const htHoldOffset =
                    st.half === 2
                      ? st.halfTimeTactic === 'counter_attack'
                        ? nextSide === 'opp'
                          ? 0.9
                          : -0.75
                        : st.halfTimeTactic === 'all_out_attack'
                        ? nextSide === 'user'
                          ? 0.55
                          : -0.55
                        : nextSide === 'user'
                        ? 0.35
                        : -0.2
                      : 0;
                  const liveHoldOffset =
                    nextSide === 'user'
                      ? st.liveTactics.passing === 'short'
                        ? 0.65
                        : st.liveTactics.passing === 'long_counter'
                        ? -0.35
                        : 0
                      : st.liveTactics.mentality === 'defensive'
                      ? 0.45
                      : st.liveTactics.tackling === 'aggressive'
                      ? -0.4
                      : 0;
                  st.possessionShiftTimer = Math.max(
                    1.6,
                    3.1 + shoutHoldOffset + htHoldOffset + liveHoldOffset + Math.random() * 2.4
                  );
                  turnoverChallenge = true;
                }

                // Open-play mini tackle/interception effect on possession turnover
                if (turnoverChallenge) {
                  const prevCarrier = st.players[st.ball.carrierIdx];
                  if (prevCarrier?.isUser) {
                    st.stats.userTurnovers += 1;
                    const possessionOrderIds = new Set<ManagerInstructionId>([
                      'hold_possession_tempo',
                      'counter_outlet_hold',
                      'disciplined_play',
                    ]);
                    if (
                      st.activeInstruction &&
                      possessionOrderIds.has(st.activeInstruction.id) &&
                      st.stats.userTurnovers >= 3 &&
                      st.stats.userTurnovers % 2 === 1
                    ) {
                      registerNeglectStrike(
                        `เสียการครองบอลแล้ว ${st.stats.userTurnovers} ครั้ง ทั้งที่โค้ชกำชับให้เก็บบอลแน่นอน`,
                        Math.floor(st.minuteFloat)
                      );
                    }
                  }
                  const winningDef = st.players
                    .map((p, idx) => ({ p, idx, d: Math.hypot(p.x - st.ball.x, p.y - st.ball.y) }))
                    .filter(({ p }) => p.side === nextSide && p.role !== 'gk' && !p.sentOff)
                    .sort((a, b) => a.d - b.d)[0];

                  if (winningDef) {
                    st.ball.carrierIdx = winningDef.idx;
                    if (winningDef.p.isUser) {
                      st.stats.userInterceptions += 1;
                    }
                    if (winningDef.d < 0.24) {
                      winningDef.p.vx += (st.ball.x - winningDef.p.x) * 3.2;
                      winningDef.p.vy += (st.ball.y - winningDef.p.y) * 3.2;
                      if (prevCarrier) {
                        prevCarrier.vx -= (st.ball.x - winningDef.p.x) * 2.2;
                      }
                      st.rings.push({
                        x: st.ball.x,
                        y: st.ball.y,
                        maxRadius: 0.036,
                        color: nextSide === 'user' ? '#34D399' : '#38BDF8',
                        ttl: 0.42,
                        maxTtl: 0.42,
                        kind: 'tackle_clean',
                      });
                      spawnSparks(st.ball.x, st.ball.y, 6, [nextSide === 'user' ? '#34D399' : '#38BDF8', '#FFFFFF'], [0.05, 0.14], 0.36);
                    }
                  }
                }

                const activeTactic = nextSide === 'user' ? plan.teamTactic : plan.opponentTactic;
                const passerIdx = st.ball.carrierIdx;
                const targetIdx = chooseNextPassTarget(
                  st.players,
                  passerIdx,
                  nextSide,
                  activeTactic,
                  swapped,
                  false,
                  st.half === 2 ? st.halfTimeTactic : undefined,
                  nextSide === 'user' ? st.activeInstruction?.pitchBehavior : null,
                  nextSide === 'user' ? st.liveTactics : null
                );
                const receiver = st.players[targetIdx];
                if (receiver) {
                  const dist = Math.hypot(receiver.x - st.ball.x, receiver.y - st.ball.y);
                  const offsideCheck =
                    !st.setPiece && !nearKeyMoment && st.offsideCooldown <= 0
                      ? evaluatePassOffside(st.players, passerIdx, targetIdx, nextSide, swapped)
                      : { isOffside: false, meta: null };
                  st.ball.activePass = {
                    fromX: st.ball.x,
                    fromY: st.ball.y,
                    toX: receiver.x,
                    toY: receiver.y,
                    progress: 0,
                    duration: Math.max(0.28, Math.min(0.62, dist * 1.15)) / speedScale,
                    targetIdx,
                    kind: 'pass',
                    color: '#FFFFFF',
                    loft: dist > 0.3 ? 0.24 : 0.06,
                    passerIdx,
                    isOffsidePass: offsideCheck.isOffside,
                    offsideMeta: offsideCheck.meta ?? undefined,
                  };
                }
                const htTempoShift =
                  st.half === 2 && nextSide === 'user'
                    ? st.halfTimeTactic === 'all_out_attack'
                      ? -0.07
                      : st.halfTimeTactic === 'balanced'
                      ? -0.04
                      : 0.04
                    : 0;
                const liveTempoShift =
                  nextSide === 'user'
                    ? st.liveTactics.passing === 'short'
                      ? -0.08
                      : st.liveTactics.passing === 'long_counter'
                      ? 0.05
                      : 0
                    : 0;
                const tlDribbleMult =
                  nextSide === 'user' && st.activeInstruction?.pitchBehavior
                    ? st.activeInstruction.pitchBehavior.dribbleTimerMultiplier
                    : 1;
                const tempoBase =
                  (activeTactic === 'possession' ? 0.38 : activeTactic === 'high_press' ? 0.44 : 0.54) +
                  htTempoShift +
                  liveTempoShift;
                st.ball.dribbleTimer = Math.max(0.2, (tempoBase + Math.random() * 0.4) * tlDribbleMult);
              }
            }
          } else {
            advancePassFlight(2.2);
          }

          const upcoming = plan.decisions[st.nextDecisionIdx];
          let upcomingHint: { side: 'user' | 'opp'; zoneX: number; zoneY: number } | null = null;
          if (upcoming && (st.half === 2 || upcoming.minute <= 45) && upcoming.minute - st.minuteFloat <= 2.6) {
            const isDef = upcoming.category === 'DEFEND_DUEL' || upcoming.category === 'GK_SAVE';
            st.possession = isDef ? 'opp' : 'user';
            upcomingHint = {
              side: st.possession,
              zoneX: toWorldX(
                upcoming.ballZone === 'attack_box'
                  ? 0.82
                  : upcoming.ballZone === 'attack_wing'
                  ? 0.77
                  : upcoming.ballZone === 'defend_box'
                  ? 0.22
                  : 0.56,
                swapped
              ),
              zoneY: toWorldY(upcoming.ballZone === 'attack_wing' ? 0.26 : 0.48, swapped),
            };
          }

          // Track user box entries organically on the 2D pitch
          const userPitchPlayer = st.players.find((p) => p.isUser);
          if (
            st.subbedOn &&
            userPitchPlayer &&
            !st.setPiece &&
            st.minuteFloat - st.lastBoxEntryMin >= 6 &&
            toCanonX(userPitchPlayer.x, swapped) >= 0.78 &&
            Math.abs(toCanonY(userPitchPlayer.y, swapped) - 0.5) <= 0.24
          ) {
            st.lastBoxEntryMin = st.minuteFloat;
            st.stats.userBoxEntries += 1;
          }

          updateTeamShapeTargets(
            st.players,
            st.ball.x,
            st.ball.y,
            st.ball.carrierIdx,
            st.possession,
            plan.teamTactic,
            plan.opponentTactic,
            st.simClock,
            swapped,
            upcomingHint,
            st.ball.activePass?.targetIdx ?? null,
            captainShoutActiveNow,
            st.half === 2 ? st.halfTimeTactic : undefined,
            st.activeInstruction?.pitchBehavior,
            st.liveTactics,
            st.activeDuel
          );
          if (st.celebration) {
            updateCelebrationTargets(st.players, st.celebration, st.simClock);
          }
          steerPlayersSmoothly(st.players, dt, speedScale, {
            allowTightWall: st.setPiece?.kind === 'FREE_KICK',
            captainShoutSide: captainShoutActiveNow ? 'user' : null,
            aggressiveSide: st.liveTactics.tackling === 'aggressive' ? 'user' : null,
          });
          if (!st.subbedOn && userPitchPlayer) {
            userPitchPlayer.x = 0.5;
            userPitchPlayer.y = 0.965;
            userPitchPlayer.tx = 0.5;
            userPitchPlayer.ty = 0.965;
            userPitchPlayer.vx = 0;
            userPitchPlayer.vy = 0;
            if (st.players[st.ball.carrierIdx]?.isUser) {
              const midIdx = st.players.findIndex(
                (p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && !p.sentOff
              );
              if (midIdx >= 0) st.ball.carrierIdx = midIdx;
            }
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const targetW = Math.max(300, Math.round(rect.width * dpr));
          const targetH = Math.max(180, Math.round(rect.height * dpr));
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawPitch(ctx, rect.width, rect.height, dpr, now);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    applyPendingOutcome,
    effectiveProfile,
    executeAiSubstitution,
    executeUserSubOff,
    oppKit,
    pickFreshSubJersey,
    plan,
    registerNeglectStrike,
    resetBallToCenterKickoff,
    resumeFromOutcome,
    save,
    showLiveBanner,
    showSubstitutionBoard,
    spawnSparks,
    triggerGoalEffects,
    triggerShake,
    userKit,
  ]);

  const riskLabel = (risk: 'safe' | 'balanced' | 'risky') =>
    risk === 'safe' ? 'ปลอดภัย' : risk === 'risky' ? 'เสี่ยงสูง' : 'สมดุล';

  const totalPossTicks = Math.max(1, matchStats.userPossTicks + matchStats.oppPossTicks);
  const userPossPct = Math.round((matchStats.userPossTicks / totalPossTicks) * 100);
  const oppPossPct = 100 - userPossPct;
  const latestTickerEvent = events.length > 0 ? events[events.length - 1] : null;

  const renderManagerTacticsHud = (compactMobile: boolean) => (
    <div
      className={`bg-[#15202B] border border-sky-500/40 rounded-xl ${
        compactMobile ? 'p-2.5 space-y-2' : 'p-3 sm:p-3.5 space-y-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-800 pb-1.5 sm:pb-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-sky-300">
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
          แท็กติกปัจจุบันของโค้ช (Current Manager Tactics)
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-300">
          <Lock className="w-3 h-3 text-sky-400" />
          AI โค้ชปรับเกมอัตโนมัติ · Read-Only
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
        <span className="font-extrabold text-white">{aiTacticalPlan.headlineTh}</span>
        <span className="text-[11px] text-slate-300">{aiTacticalPlan.reasonTh}</span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
        <div className="rounded-lg bg-[#0B1117] border border-slate-800 px-2 py-1.5 sm:px-2.5 sm:py-2">
          <div className="text-[9px] sm:text-[10px] text-slate-400">Mentality</div>
          <div
            className={`font-extrabold mt-0.5 truncate ${
              liveTactics.mentality === 'attacking'
                ? 'text-rose-300'
                : liveTactics.mentality === 'defensive'
                ? 'text-sky-300'
                : 'text-emerald-300'
            }`}
          >
            {AI_TACTICS_DISPLAY_LABELS.mentality[liveTactics.mentality].labelTh}
          </div>
        </div>
        <div className="rounded-lg bg-[#0B1117] border border-slate-800 px-2 py-1.5 sm:px-2.5 sm:py-2">
          <div className="text-[9px] sm:text-[10px] text-slate-400">Style</div>
          <div className="font-extrabold text-amber-300 mt-0.5 truncate">
            {aiTacticalPlan.modeKey === 'park_the_bus_75' && liveTactics.passing === 'short'
              ? 'ดึงจังหวะเกม'
              : AI_TACTICS_DISPLAY_LABELS.passing[liveTactics.passing].labelTh}
          </div>
        </div>
        <div className="rounded-lg bg-[#0B1117] border border-slate-800 px-2 py-1.5 sm:px-2.5 sm:py-2">
          <div className="text-[9px] sm:text-[10px] text-slate-400">Pressing</div>
          <div className="font-extrabold text-sky-200 mt-0.5 truncate">
            {AI_TACTICS_DISPLAY_LABELS.pressing[liveTactics.pressing ?? 'mid_block'].labelTh}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 pb-safe">
      <div className="bg-[#0F1720] border border-slate-700 rounded-xl max-w-5xl w-full max-h-[97dvh] sm:max-h-[96dvh] overflow-y-auto p-2.5 sm:p-6 space-y-2 sm:space-y-4 shadow-2xl">
        {/* Top Broadcast Scoreboard with Team Formations & Tactics */}
        <div
          className={`relative overflow-hidden rounded-xl p-2.5 sm:p-4 border ${
            plan.isEuropeanCup
              ? 'bg-[#081331] border-blue-400/65 shadow-[0_0_28px_rgba(59,130,246,0.22)]'
              : plan.spotlight
              ? plan.spotlight.accentTone === 'rose'
                ? 'bg-[#15202B] border-rose-500/55 shadow-[0_0_24px_rgba(244,63,94,0.16)]'
                : plan.spotlight.accentTone === 'gold'
                ? 'bg-[#15202B] border-amber-400/60 shadow-[0_0_24px_rgba(245,158,11,0.16)]'
                : 'bg-[#15202B] border-sky-400/50'
              : 'bg-[#15202B] border-slate-800'
          }`}
        >
          {plan.isEuropeanCup ? (
            <EuropeanNightBanner
              variant={plan.euroCompetitionId ?? 'champions_cup'}
              className="absolute inset-0 h-full w-full opacity-45"
            />
          ) : (
            <PreMatchAtmosphereBanner
              homeColor={userKit}
              awayColor={oppKit}
              isSpotlight={Boolean(plan.spotlight)}
              className="absolute inset-0 h-full w-full opacity-22"
            />
          )}
          <div className="relative z-10">
            {(plan.spotlight || plan.isPreSeasonTrial || startsOnBenchMode || (plan.chemistryBonusPct ?? 0) !== 0) && (
              <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 sm:pb-2 mb-2 sm:mb-2.5 border-b border-slate-800/80 text-[10px] sm:text-[11px]">
                {plan.isPreSeasonTrial ? (
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="font-extrabold text-amber-200">
                      แมตช์คัดตัวปรีซีซั่น · Showcase Trial
                    </span>
                    <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
                    <span className="text-slate-300 truncate hidden sm:inline">
                      ฟอร์มที่ดีช่วยเพิ่มโอกาสรับสัญญาอาชีพจากสโมสรหลังจบปรีซีซั่น
                    </span>
                  </div>
                ) : plan.isEuropeanCup ? (
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="font-extrabold text-amber-200 truncate">
                      {plan.euroCompetitionName}
                    </span>
                    {plan.euroRoundLabel && (
                      <>
                        <span className="text-blue-400" aria-hidden="true">·</span>
                        <span className="text-sky-100 truncate">{plan.euroRoundLabel}</span>
                      </>
                    )}
                  </div>
                ) : plan.isInternational ? (
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="font-extrabold text-amber-200 truncate">
                      ทีมชาติ · {plan.intlTournamentName}
                    </span>
                    {plan.intlRoundLabel && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-200 truncate">{plan.intlRoundLabel}</span>
                      </>
                    )}
                  </div>
                ) : plan.spotlight ? (
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                    <Sparkles
                      className={`w-3.5 h-3.5 shrink-0 ${
                        plan.spotlight.accentTone === 'rose'
                          ? 'text-rose-400'
                          : plan.spotlight.accentTone === 'gold'
                          ? 'text-amber-300'
                          : 'text-sky-400'
                      }`}
                    />
                    <span className="font-extrabold text-white">{plan.spotlight.title}</span>
                    <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
                    <span className="text-slate-300 truncate hidden sm:inline">{plan.spotlight.expectationText}</span>
                  </div>
                ) : (
                  <span className="text-slate-400">แมตช์ลีกประจำสัปดาห์</span>
                )}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {startsOnBenchMode && (
                    <span className="px-1.5 sm:px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold">
                      ตัวสำรอง · น.{plan.subOnMinute}&apos;
                    </span>
                  )}
                  {typeof plan.chemistryBonusPct === 'number' && plan.chemistryBonusPct !== 0 && (
                    <span
                      className={`font-mono-num font-bold shrink-0 ${
                        plan.chemistryBonusPct > 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      เคมี {plan.chemistryBonusPct > 0 ? `+${plan.chemistryBonusPct}%` : `${plan.chemistryBonusPct}%`}
                      {(player.unlockedTraitIds ?? []).includes('team_leader') && (
                        <span className="text-amber-300 ml-1 hidden sm:inline">(รวมผู้นำ +5%)</span>
                      )}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
              {/* Team vs Opponent Score Row */}
              <div className="flex items-center justify-between sm:justify-start gap-1.5 sm:gap-5 flex-1 min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 sm:flex-initial">
                  <div className="sm:hidden shrink-0">
                    <ClubBadge club={plan.club} size={26} />
                  </div>
                  <div className="hidden sm:block shrink-0">
                    <ClubBadge club={plan.club} size={34} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] sm:text-[11px] text-slate-400 leading-tight truncate">
                      {plan.isHome ? 'เหย้า' : 'เยือน'} ·{' '}
                      <span className="font-mono-num text-emerald-400 font-semibold">{plan.teamFormation}</span>
                      <span className="hidden sm:inline"> · {TACTICS_META[plan.teamTactic].shortLabel}</span>
                    </div>
                    <div className="text-[11px] sm:text-base font-bold text-white leading-tight line-clamp-2 sm:line-clamp-none sm:truncate">
                      {plan.club.name}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 bg-[#0B1117] border border-slate-800 rounded-lg px-2 sm:px-3.5 py-1 sm:py-2">
                  <span className="font-mono-num text-base sm:text-2xl font-extrabold text-white">
                    {teamScore}
                  </span>
                  <div className="flex flex-col items-center px-0.5 sm:px-1">
                    <div className="flex items-center gap-1">
                      <span className="font-mono-num text-[10px] sm:text-xs font-bold text-emerald-400">
                        {phase === 'halftime'
                          ? 'HT'
                          : stoppageDisplay
                          ? `${stoppageDisplay.baseMinute}+${Math.max(1, stoppageElapsed)}'`
                          : `${minute}'`}
                      </span>
                      {stoppageDisplay && phase !== 'halftime' && phase !== 'fulltime' && (
                        <span
                          title={`ทดเวลาบาดเจ็บ +${stoppageDisplay.addedMinutes} นาที`}
                          className="font-mono-num text-[9px] sm:text-[10px] font-extrabold px-1 rounded bg-black border border-emerald-500/60 text-emerald-400"
                        >
                          +{stoppageDisplay.addedMinutes}&apos;
                        </span>
                      )}
                    </div>
                    <span className="text-[8px] sm:text-[10px] text-slate-400 uppercase tracking-wider leading-none mt-0.5">
                      {phase === 'fulltime'
                        ? 'FT'
                        : phase === 'halftime'
                        ? 'HALF TIME'
                        : phase === 'decision' || phase === 'staging' || phase === 'animating_outcome'
                        ? 'EVENT'
                        : 'LIVE'}
                    </span>
                  </div>
                  <span className="font-mono-num text-base sm:text-2xl font-extrabold text-white">
                    {opponentScore}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-1.5 sm:gap-2.5 min-w-0 flex-1 sm:flex-initial text-right sm:text-left">
                  <div className="min-w-0">
                    <div className="text-[10px] sm:text-[11px] text-slate-400 leading-tight truncate">
                      <span className="font-mono-num text-slate-200 font-semibold">{plan.opponentFormation}</span>
                      <span className="hidden sm:inline"> · {TACTICS_META[plan.opponentTactic].shortLabel}</span>
                    </div>
                    <div className="text-[11px] sm:text-base font-bold text-white leading-tight line-clamp-2 sm:line-clamp-none sm:truncate">
                      {plan.opponent.name}
                    </div>
                  </div>
                  <div className="sm:hidden shrink-0">
                    <ClubBadge club={plan.opponent} size={26} />
                  </div>
                  <div className="hidden sm:block shrink-0">
                    <ClubBadge club={plan.opponent} size={34} />
                  </div>
                </div>
              </div>

              {/* Player Identity, Fitness, Rating & Audio Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between sm:justify-end gap-1.5 sm:gap-4 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-slate-800 shrink-0 text-xs">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="text-slate-300 min-w-0 flex items-center gap-1.5 flex-wrap">
                    {plan.isClubCaptain && (
                      <CaptainArmbandBadge size={15} className="shrink-0" />
                    )}
                    <span className="text-xs sm:text-xs font-bold text-white break-words">
                      <span className="text-slate-300 font-normal">#{player.avatar.squadNumber}</span>{' '}
                      {player.name}
                    </span>
                    <span className="text-slate-400 hidden sm:inline shrink-0">({plan.playerRoleLabel})</span>
                    {player.nextMatchPressure && (
                      <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 bg-amber-500/20 border border-amber-400/50 text-[10px] font-bold text-amber-300 shrink-0">
                        แรงกดดันสื่อ
                      </span>
                    )}
                    {player.nextMatchBenchRisk && (
                      <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 bg-rose-500/20 border border-rose-400/50 text-[10px] font-bold text-rose-300 shrink-0">
                        โค้ชจับตาหลังสัมภาษณ์
                      </span>
                    )}
                  </div>
                  <div className="sm:hidden shrink-0">
                    <AudioControlButton compact />
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-4 shrink-0">
                  <div className="font-mono-num text-slate-300 shrink-0">
                    <span className="text-emerald-400 font-bold">{playerGoals}G</span>
                    <span className="text-slate-600 mx-1">·</span>
                    <span className="text-sky-400 font-bold">{playerAssists}A</span>
                  </div>
                  {subbedOffMinute !== null ? (
                    <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-200 shrink-0">
                      ออก น.{subbedOffMinute}&apos;
                    </span>
                  ) : (
                    <span
                      className={`font-mono-num text-[11px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                        userFitness < 30
                          ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                          : userFitness < 55
                          ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                          : 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                      }`}
                    >
                      ฟิต {userFitness}%
                    </span>
                  )}
                  <div className="text-right shrink-0">
                    <span className="text-slate-400 mr-1">เรตติ้ง</span>
                    <span className="font-mono-num text-sm sm:text-base font-extrabold text-amber-400">
                      {rating.toFixed(1)}
                    </span>
                  </div>
                  <div className="hidden sm:block shrink-0">
                    <AudioControlButton compact />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive 2D Pitch Stage + Decision Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-4 items-start">
          <div className="lg:col-span-8 space-y-2 sm:space-y-3">
            {/* Pitch Container (Clean 2D Canvas during play; Auto-height Half-Time Card without internal scroll at HT) */}
            <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#0B1D14]">
              <canvas
                ref={canvasRef}
                className={phase === 'halftime' ? 'hidden' : 'w-full aspect-[5/3] block'}
              />

              {/* Auto-Height Half-Time Briefing Card (No Fixed Height / No Internal Scroll) */}
              <AnimatePresence>
                {phase === 'halftime' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="w-full bg-[#111B27] p-3 sm:p-5 space-y-2.5 sm:space-y-3.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2 sm:pb-2.5">
                      <div className="flex items-center justify-between sm:block gap-2">
                        <div className="text-[10px] font-extrabold tracking-widest text-emerald-300 uppercase">
                          HALF TIME · พักครึ่งเวลา
                        </div>
                        <div className="font-mono-num text-base sm:text-xl font-black text-white">
                          {plan.club.shortCode} {teamScore} - {opponentScore} {plan.opponent.shortCode}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-x-2.5 gap-y-0.5 text-[10px] sm:text-[11px] bg-[#0B1117] border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono-num">
                        <span className="text-emerald-400 font-bold text-right">{userPossPct}%</span>
                        <span className="text-slate-400 text-center">ครองบอล</span>
                        <span className="text-sky-400 font-bold">{oppPossPct}%</span>

                        <span className="text-white font-bold text-right">
                          {matchStats.userShots}({matchStats.userShotsOnTarget})
                        </span>
                        <span className="text-slate-400 text-center">ยิง(กรอบ)</span>
                        <span className="text-white font-bold">
                          {matchStats.oppShots}({matchStats.oppShotsOnTarget})
                        </span>

                        <span className="text-white font-bold text-right">
                          {matchStats.userPassesCompleted}
                        </span>
                        <span className="text-slate-400 text-center">จ่าย / สกัด</span>
                        <span className="text-white font-bold">{matchStats.userTackles}</span>
                      </div>
                    </div>

                    {/* Read-Only Half-Time AI Coach Briefing */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs">
                        <span className="inline-flex items-center gap-1.5 font-bold text-sky-300">
                          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                          แผนแก้เกมครึ่งหลังโดย AI โค้ช
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-300">
                          <Lock className="w-3 h-3 text-sky-400" />
                          ปรับแผนอัตโนมัติ · Read-Only
                        </span>
                      </div>

                      <div className="rounded-xl border border-sky-400/40 bg-[#0B1117] p-2.5 sm:p-3 space-y-2">
                        <div className="text-xs sm:text-sm font-extrabold text-white">
                          {aiTacticalPlan.headlineTh}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
                          <div className="rounded-lg bg-[#121D29] border border-slate-800 px-2 py-1.5 sm:px-2.5 sm:py-2">
                            <div className="text-[9px] sm:text-[10px] text-slate-400">Mentality</div>
                            <div className="font-extrabold text-emerald-300 mt-0.5 truncate">
                              {AI_TACTICS_DISPLAY_LABELS.mentality[aiTacticalPlan.liveTactics.mentality].labelTh}
                            </div>
                          </div>
                          <div className="rounded-lg bg-[#121D29] border border-slate-800 px-2 py-1.5 sm:px-2.5 sm:py-2">
                            <div className="text-[9px] sm:text-[10px] text-slate-400">Style</div>
                            <div className="font-extrabold text-amber-300 mt-0.5 truncate">
                              {AI_TACTICS_DISPLAY_LABELS.passing[aiTacticalPlan.liveTactics.passing].labelTh}
                            </div>
                          </div>
                          <div className="rounded-lg bg-[#121D29] border border-slate-800 px-2 py-1.5 sm:px-2.5 sm:py-2">
                            <div className="text-[9px] sm:text-[10px] text-slate-400">Pressing</div>
                            <div className="font-extrabold text-sky-200 mt-0.5 truncate">
                              {
                                AI_TACTICS_DISPLAY_LABELS.pressing[
                                  aiTacticalPlan.liveTactics.pressing ?? 'mid_block'
                                ].labelTh
                              }
                            </div>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug sm:leading-relaxed">
                          {aiTacticalPlan.reasonTh}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleStartSecondHalf}
                      className="w-full min-h-[42px] sm:min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer transition-colors"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      เริ่มครึ่งหลังตามแผนโค้ช
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Compact Event Ticker Below 2D Pitch Canvas (Zero Overlays Blocking the 22 Players) */}
              {phase !== 'halftime' && (
                <div className="border-t border-slate-800 bg-[#081018]/95 px-2.5 sm:px-3 py-1.5 space-y-1">
                  <AnimatePresence initial={false}>
                    {liveBanner && (
                      <motion.div
                        key={liveBanner.id}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.18 }}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-[#0F1B26] px-2.5 py-1.5"
                        style={{ borderLeftWidth: '4px', borderLeftColor: liveBanner.accentColor }}
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span className="text-[11px] sm:text-xs font-black text-white uppercase truncate shrink-0">
                            {liveBanner.title}
                          </span>
                          <span className="text-[10px] sm:text-[11px] text-slate-300 truncate">
                            {liveBanner.subtitle}
                          </span>
                        </div>
                        {stoppageDisplay && phase !== 'fulltime' && (
                          <span className="font-mono-num text-[10px] font-black text-emerald-400 shrink-0">
                            +{stoppageDisplay.addedMinutes}&apos;
                          </span>
                        )}
                      </motion.div>
                    )}

                    {activeSubBoard && phase !== 'fulltime' && (
                      <motion.div
                        key={activeSubBoard.id}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.18 }}
                        className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-0.5 rounded-lg border border-slate-700/80 bg-[#0C1620] px-2.5 py-1 text-[10px] sm:text-[11px]"
                      >
                        <div className="flex items-center gap-1.5 font-extrabold text-slate-200 shrink-0">
                          <span
                            className="w-2 h-2 rounded-full inline-block shrink-0"
                            style={{ backgroundColor: activeSubBoard.teamColor }}
                          />
                          <span>
                            เปลี่ยนตัว {activeSubBoard.teamShortCode} {activeSubBoard.minute}&apos;
                          </span>
                        </div>
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                            <ArrowUp className="w-3 h-3 text-emerald-400 shrink-0" />
                            #{activeSubBoard.inJersey} {activeSubBoard.inLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 text-rose-300 font-semibold">
                            <ArrowDown className="w-3 h-3 text-rose-400 shrink-0" />
                            #{activeSubBoard.outJersey} {activeSubBoard.outLabel}
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {subbedOffMinute !== null && phase !== 'fulltime' ? (
                    <div className="flex items-center justify-between gap-2 rounded-md border border-rose-500/45 bg-rose-950/35 px-2.5 py-1 text-[10px] sm:text-[11px] text-rose-200 font-semibold">
                      <span className="truncate">
                        ถูกเปลี่ยนตัวออก น.{subbedOffMinute}&apos; — กำลังจำลองเวลาที่เหลือจนจบเกม ({speed}x)
                      </span>
                    </div>
                  ) : isWaitingOnBench && phase === 'playing' ? (
                    <div className="flex items-center justify-between gap-2 rounded-md border border-amber-400/45 bg-amber-950/35 px-2.5 py-1 text-[10px] sm:text-[11px] text-amber-200 font-semibold">
                      <span className="truncate">
                        นั่งรอโอกาสที่ม้านั่งสำรอง · คาดว่าจะถูกส่งลงสนาม น.{plan.subOnMinute}&apos;
                      </span>
                    </div>
                  ) : stoppageDisplay && phase !== 'fulltime' && !liveBanner ? (
                    <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-500/40 bg-emerald-950/30 px-2.5 py-1 text-[10px] sm:text-[11px]">
                      <span className="font-bold text-emerald-300">
                        ผู้ตัดสินที่ 4 ทดเวลาบาดเจ็บ +{stoppageDisplay.addedMinutes} นาที
                      </span>
                      <span className="font-mono-num font-black text-rose-400 shrink-0">
                        {stoppageDisplay.baseMinute}&apos; +{Math.max(1, stoppageElapsed)}&apos;
                      </span>
                    </div>
                  ) : !liveBanner && !activeSubBoard && latestTickerEvent ? (
                    <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-300">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono-num font-bold text-emerald-400 shrink-0">
                          {latestTickerEvent.minute}&apos;
                        </span>
                        <span className="truncate">{latestTickerEvent.text}</span>
                      </div>
                      <span className="font-mono-num text-[10px] text-slate-500 shrink-0">
                        จังหวะ {Math.min(stateRef.current.nextDecisionIdx, plan.decisions.length)}/{plan.decisions.length}
                      </span>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Compact Pitch Legend & Live Stats Bar */}
              {phase !== 'halftime' && (
                <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 px-2.5 sm:px-3 py-1.5 bg-[#0B1117]/95 border-t border-slate-800/80 text-[10px] sm:text-[11px] text-slate-300">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-amber-400 inline-block shrink-0"
                        style={{ backgroundColor: userKit }}
                      />
                      <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                        {plan.isClubCaptain && <CaptainArmbandBadge size={12} className="shrink-0" />}
                        คุณ (#{player.avatar.squadNumber} · {effMatchPos.primary}
                        {plan.isClubCaptain ? ' · C' : ''})
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-white/60 inline-block shrink-0"
                        style={{ backgroundColor: userKit }}
                      />
                      <span>
                        {plan.club.shortCode} {plan.teamFormation}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-white/60 inline-block shrink-0"
                        style={{ backgroundColor: oppKit }}
                      />
                      <span>
                        {plan.opponent.shortCode} {plan.opponentFormation}
                      </span>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 font-mono-num text-slate-400">
                    <span className="text-emerald-300/90">
                      {secondHalfSwapped
                        ? `◀ ${plan.club.shortCode} (${AI_TACTICS_DISPLAY_LABELS.mentality[liveTactics.mentality].shortTh})`
                        : `${plan.club.shortCode} ▶`}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">|</span>
                    <span>
                      ครองบอล {userPossPct}-{oppPossPct}% · ยิง {matchStats.userShots}-{matchStats.oppShots} · จ่าย {matchStats.userPassesCompleted}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Single-Row Match Controls */}
            {phase !== 'halftime' && (
              <div className="bg-[#15202B] border border-slate-800 rounded-xl px-2 sm:px-3.5 py-1.5 sm:py-2.5 space-y-1.5 sm:space-y-0">
                {phase !== 'fulltime' ? (
                  <>
                    <div className="flex items-center justify-between gap-1 sm:gap-2 flex-nowrap">
                      <div className="flex items-center gap-1 sm:gap-2 flex-nowrap shrink-0">
                        {phase !== 'decision' && phase !== 'animating_outcome' && (
                          <button
                            type="button"
                            onClick={() => {
                              sfx.playTap();
                              setPaused((p) => !p);
                            }}
                            className="inline-flex items-center justify-center gap-1 h-9 sm:min-h-[44px] px-2 sm:px-3.5 rounded-lg bg-[#1C2A38] hover:bg-[#243647] border border-slate-700 text-[11px] sm:text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {paused ? <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" /> : <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                            <span>{paused ? 'เล่นต่อ' : 'พักเกม'}</span>
                          </button>
                        )}

                        <div className="flex items-center gap-0.5 sm:gap-1 bg-[#0B1117] border border-slate-800 rounded-lg p-0.5 sm:p-1 shrink-0">
                          {([1, 2, 4] as SpeedOption[]).map((spd) => (
                            <button
                              key={spd}
                              type="button"
                              onClick={() => {
                                sfx.playTap();
                                setSpeed(spd);
                              }}
                              className={`h-8 sm:min-h-[36px] min-w-[32px] sm:min-w-[44px] px-2 sm:px-3 rounded-md font-mono-num text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                                speed === spd ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              {spd}x
                            </button>
                          ))}
                        </div>

                        {plan.isClubCaptain && (
                          <button
                            type="button"
                            disabled={captainShoutUsed || paused || (phase !== 'playing' && phase !== 'decision')}
                            onClick={handleTriggerCaptainShout}
                            title="สกิลกัปตันทีม: ปลุกใจทั้งทีม 15 นาที (ใช้ได้ 1 ครั้ง/นัด)"
                            className={`hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg border text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
                              captainShoutRemainingMin > 0
                                ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                                : captainShoutUsed
                                ? 'bg-[#121922] text-slate-500 border-slate-800 cursor-not-allowed'
                                : 'bg-amber-500/18 hover:bg-amber-500/30 text-amber-200 border-amber-400/75 cursor-pointer'
                            } disabled:opacity-70`}
                          >
                            <Megaphone className="w-3.5 h-3.5 shrink-0" />
                            {captainShoutRemainingMin > 0 ? (
                              <span className="font-mono-num">ปลุกใจทำงาน · {captainShoutRemainingMin}&apos;</span>
                            ) : captainShoutUsed ? (
                              <span>ปลุกใจเพื่อนร่วมทีม (ใช้แล้ว)</span>
                            ) : (
                              <span>ปลุกใจเพื่อนร่วมทีม (C)</span>
                            )}
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleSkipToFullTime}
                        className="inline-flex items-center justify-center gap-1 h-9 sm:min-h-[44px] px-2 sm:px-3.5 rounded-lg bg-[#1C2A38] hover:bg-[#243647] border border-slate-700 text-[11px] sm:text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FastForward className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                        <span>ข้ามไปจบเกม</span>
                      </button>
                    </div>

                    {plan.isClubCaptain && (
                      <button
                        type="button"
                        disabled={captainShoutUsed || paused || (phase !== 'playing' && phase !== 'decision')}
                        onClick={handleTriggerCaptainShout}
                        className={`sm:hidden w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border text-[11px] font-extrabold whitespace-nowrap transition-all ${
                          captainShoutRemainingMin > 0
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 border-amber-200'
                            : captainShoutUsed
                            ? 'bg-[#121922] text-slate-500 border-slate-800 cursor-not-allowed'
                            : 'bg-amber-500/18 hover:bg-amber-500/30 text-amber-200 border-amber-400/75 cursor-pointer'
                        } disabled:opacity-70`}
                      >
                        <Megaphone className="w-3.5 h-3.5 shrink-0" />
                        {captainShoutRemainingMin > 0 ? (
                          <span className="font-mono-num">กัปตันปลุกใจทำงาน · {captainShoutRemainingMin}&apos;</span>
                        ) : captainShoutUsed ? (
                          <span>ปลุกใจเพื่อนร่วมทีม (ใช้แล้ว)</span>
                        ) : (
                          <span>กัปตันปลุกใจเพื่อนร่วมทีม (C)</span>
                        )}
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleConfirmResult}
                    className="inline-flex items-center justify-center gap-2 min-h-[46px] sm:min-h-[48px] w-full sm:w-auto px-5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    ยืนยันผลและรับเรตติ้ง
                  </button>
                )}
              </div>
            )}

            {/* Desktop Read-Only Current Manager Tactics HUD (Kept in Left Column on Desktop; Placed Below Touchline Instruction on Mobile) */}
            {phase !== 'fulltime' && phase !== 'halftime' && (
              <div className="hidden lg:block">{renderManagerTacticsHud(false)}</div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-2.5 sm:space-y-3">
            {phase === 'halftime' && (
              <div className="hidden lg:block bg-[#15202B] border border-sky-400/60 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-sky-300">พักครึ่งเวลา (HALF TIME)</span>
                  <span className="font-mono-num text-slate-300">45&apos;</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  แผนครึ่งหลังโดย AI โค้ช:{' '}
                  <strong className="text-amber-300">
                    {aiTacticalPlan.headlineTh}
                  </strong>
                </p>
                <button
                  type="button"
                  onClick={handleStartSecondHalf}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  เริ่มครึ่งหลัง (Start 2nd Half)
                </button>
              </div>
            )}

            {/* Fixed-Height Top-Right Action Container (Prevents Event Log & Layout Jumping) */}
            {phase !== 'halftime' && phase !== 'fulltime' && (
              <div className="min-h-[260px] h-[288px] sm:h-[316px] lg:h-[324px] flex flex-col">
                {phase === 'decision' && activeDecision ? (
                  <div className="h-full flex flex-col bg-[#15202B] border-2 border-amber-400/80 rounded-xl p-2.5 sm:p-3.5 shadow-lg overflow-hidden">
                    <div className="flex items-center justify-between gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-amber-400">
                        <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        จังหวะตัดสินใจ · นาทีที่ {activeDecision.minute}&apos;
                      </span>
                      <span className="font-mono-num text-[10px] sm:text-[11px] text-slate-400">เลือก 1 ทาง</span>
                    </div>

                    <div className="mt-1 shrink-0">
                      <h4 className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-1">
                        {activeDecision.title}
                      </h4>
                      <p className="text-[11px] text-slate-300 leading-snug mt-0.5 line-clamp-2">
                        {activeDecision.situation}
                      </p>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-1.5 mt-1.5 sm:mt-2">
                      {activeDecision.options.map((opt, idx) => {
                        const probEval = evaluateDecisionOptionProb(save, plan, activeDecision, opt, {
                          captainShoutActive: captainShoutRemainingMin > 0,
                          halfTimeTactic: stateRef.current.half === 2 ? halfTimeTactic : undefined,
                          liveTactics,
                        });
                        const hasTrait = probEval.triggeredTraits.length > 0 || probEval.captainShoutBonusPct > 0;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onMouseEnter={() => setHoveredOptionId(opt.id)}
                            onMouseLeave={() => setHoveredOptionId(null)}
                            onFocus={() => setHoveredOptionId(opt.id)}
                            onBlur={() => setHoveredOptionId(null)}
                            onClick={() => handleChooseOption(opt.id)}
                            className={`w-full text-left min-h-[46px] sm:min-h-[50px] p-2 sm:p-2.5 rounded-lg border transition-colors space-y-1 cursor-pointer ${
                              hoveredOptionId === opt.id
                                ? 'bg-emerald-500/15 border-emerald-400'
                                : hasTrait
                                ? 'bg-amber-950/25 hover:bg-amber-900/30 border-amber-400/65 hover:border-amber-300'
                                : 'bg-[#0E161E] hover:bg-emerald-500/15 border-slate-700 hover:border-emerald-400'
                            }`}
                          >
                            <div className="flex items-start gap-1.5">
                              <span className="font-mono-num text-[11px] font-bold text-amber-300 shrink-0 mt-0.5">
                                {idx + 1}.
                              </span>
                              <span className="text-xs font-bold text-white leading-snug">{opt.label}</span>
                            </div>

                            {hasTrait && (
                              <div className="flex flex-wrap items-center gap-1 pl-3.5">
                                {probEval.captainShoutBonusPct > 0 && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-300/80 text-[9px] sm:text-[10px] font-extrabold text-amber-200">
                                    <Megaphone className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                                    <span>[กัปตันปลุกใจ +{probEval.captainShoutBonusPct}%]</span>
                                  </span>
                                )}
                                {probEval.triggeredTraits.map((tr) => (
                                  <span
                                    key={tr.id}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/75 text-[9px] sm:text-[10px] font-extrabold text-amber-200"
                                  >
                                    <Sparkles className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                                    <span>[ใช้สกิล: {tr.nameTh}]</span>
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] sm:text-[11px] pl-3.5">
                              <span className="font-mono-num text-slate-300">
                                โอกาส{' '}
                                <strong className={hasTrait ? 'text-amber-300' : 'text-emerald-400'}>
                                  {probEval.finalProbPct}%
                                </strong>
                                {probEval.traitBonusPct > 0 && (
                                  <span className="text-amber-300 font-bold ml-1">
                                    (+{probEval.traitBonusPct}%)
                                  </span>
                                )}
                                {probEval.captainShoutBonusPct > 0 && (
                                  <span className="text-amber-300 font-bold ml-1">
                                    (+{probEval.captainShoutBonusPct}% C)
                                  </span>
                                )}
                                {probEval.halfTimeTacticBonusPct !== 0 && (
                                  <span
                                    className={`font-bold ml-1 ${
                                      probEval.halfTimeTacticBonusPct > 0 ? 'text-sky-300' : 'text-rose-300'
                                    }`}
                                  >
                                    ({probEval.halfTimeTacticBonusPct > 0 ? '+' : ''}
                                    {probEval.halfTimeTacticBonusPct}%)
                                  </span>
                                )}
                              </span>
                              <span className="font-mono-num text-emerald-400/90 font-semibold">
                                {opt.primaryStat.toUpperCase()} {effectiveProfile.stats[opt.primaryStat]}
                                {(effectiveProfile.bonuses[opt.primaryStat] ?? 0) > 0 && (
                                  <span className="text-amber-300">
                                    (+{effectiveProfile.bonuses[opt.primaryStat]})
                                  </span>
                                )}{' '}
                                · {opt.secondaryStat.toUpperCase()} {effectiveProfile.stats[opt.secondaryStat]}
                                {(effectiveProfile.bonuses[opt.secondaryStat] ?? 0) > 0 && (
                                  <span className="text-amber-300">
                                    (+{effectiveProfile.bonuses[opt.secondaryStat]})
                                  </span>
                                )}{' '}
                                ·{' '}
                                <span
                                  className={
                                    opt.riskLevel === 'risky'
                                      ? 'text-amber-400'
                                      : opt.riskLevel === 'safe'
                                      ? 'text-sky-400'
                                      : 'text-slate-300'
                                  }
                                >
                                  {riskLabel(opt.riskLevel)}
                                </span>
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  (() => {
                    const inst = activeInstruction;
                    const st = stateRef.current;
                    const liveEval = inst
                      ? evaluateManagerInstructionProgress(inst, {
                          rating,
                          playerGoals,
                          playerAssists,
                          goalsConceded: opponentScore,
                          teamScore,
                          opponentScore,
                          hasRedCard: matchStats.playerReds > 0,
                          tacticalReport: {
                            shotsOnTarget: matchStats.userShotsOnTarget,
                            userShots: matchStats.userShots,
                            passesCompleted: matchStats.userPassesCompleted,
                            tacklesWon: matchStats.userTackles,
                            interceptions: matchStats.userInterceptions,
                            keyPasses: matchStats.userKeyPasses,
                            boxEntries: matchStats.userBoxEntries,
                            turnovers: matchStats.userTurnovers,
                            foulsCommitted: matchStats.userFoulsCommitted,
                            userYellows: matchStats.userYellows,
                            userReds: matchStats.userReds,
                            playerYellows: matchStats.playerYellows,
                            playerReds: matchStats.playerReds,
                            goalsConceded: opponentScore,
                            goalsConcededSinceSwitch: Math.max(
                              0,
                              opponentScore - st.goalsConcededAtInstrSwitch
                            ),
                            neglectStrikes: st.neglectStrikes,
                            subbedOffMinute,
                            finalInstruction: inst,
                          },
                          isClubCaptain: Boolean(plan.isClubCaptain),
                        })
                      : null;
                    const liveDone = Boolean(liveEval?.completed);
                    const liveWarn = Boolean(
                      liveEval?.violated || neglectWarningText || subbedOffMinute !== null
                    );
                    const ctxTag =
                      inst?.context === 'leading_late'
                        ? 'นำอยู่ 65+'
                        : inst?.context === 'trailing'
                        ? 'กำลังตามหลัง'
                        : 'คุมทรงเกม';

                    return (
                      <div
                        className={`h-full flex flex-col justify-between rounded-xl border p-3 sm:p-3.5 text-xs overflow-y-auto ${
                          subbedOffMinute
                            ? 'bg-rose-950/35 border-rose-500/60'
                            : liveDone
                            ? 'bg-emerald-950/35 border-emerald-500/60'
                            : liveWarn
                            ? 'bg-amber-950/30 border-amber-500/55'
                            : 'bg-[#15202B] border-slate-800'
                        }`}
                      >
                        {inst && liveEval ? (
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-800/80 pb-2">
                              <span
                                className={`inline-flex items-center gap-1.5 font-bold text-[11px] sm:text-xs ${
                                  subbedOffMinute
                                    ? 'text-rose-300'
                                    : liveDone
                                    ? 'text-emerald-300'
                                    : liveWarn
                                    ? 'text-amber-300'
                                    : 'text-emerald-300'
                                }`}
                              >
                                <Target className="w-3.5 h-3.5 shrink-0" />
                                คำสั่งโค้ชข้างสนาม · {ctxTag}
                              </span>
                              <span
                                className={`font-mono-num font-bold text-[10px] sm:text-[11px] ${
                                  subbedOffMinute
                                    ? 'text-rose-300'
                                    : liveDone
                                    ? 'text-emerald-300'
                                    : 'text-amber-300'
                                }`}
                              >
                                {subbedOffMinute
                                  ? `ถูกถอด น.${subbedOffMinute}'`
                                  : liveDone
                                  ? `ตามเป้า (+${inst.trustReward} Trust · +${(inst.ratingReward ?? 0.3).toFixed(1)} เรตติ้ง)`
                                  : `+${inst.trustReward} Trust · +${(inst.ratingReward ?? 0.3).toFixed(1)}`}
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              <div className="font-bold text-white text-xs sm:text-sm leading-snug">
                                {inst.titleTh}
                              </div>
                              <div className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                                {inst.conditionLabelTh}
                              </div>
                              <div className="rounded-lg bg-[#0B1117]/85 border border-slate-800 px-2.5 py-2 font-mono-num text-[11px] text-sky-300">
                                {liveEval.progressSummaryTh}
                              </div>
                              {neglectWarningText && (
                                <div className="rounded-lg bg-amber-950/45 border border-amber-500/45 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300">
                                  {neglectWarningText}
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center gap-1.5 font-bold text-sky-300 border-b border-slate-800/80 pb-2">
                              <Target className="w-3.5 h-3.5 shrink-0" />
                              <span>คำสั่งโค้ชข้างสนาม</span>
                            </div>
                            <div className="font-bold text-white text-xs sm:text-sm">
                              {aiTacticalPlan.headlineTh}
                            </div>
                            <p className="text-[11px] text-slate-300 leading-relaxed">
                              {aiTacticalPlan.reasonTh}
                            </p>
                          </div>
                        )}

                        {/* Steady Non-Shifting Footer Status inside Fixed Container */}
                        <div className="mt-2 pt-2 border-t border-slate-800/80 shrink-0">
                          {phase === 'staging' ? (
                            <div className="flex items-center gap-2 text-[11px] font-semibold text-amber-300">
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                กำลังเข้าสู่ตำแหน่งจังหวะสำคัญ นาทีที่ {minute}&apos;...
                              </span>
                            </div>
                          ) : phase === 'animating_outcome' ? (
                            <div className="flex items-center gap-2 text-[11px] font-semibold text-sky-300">
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                กำลังเล่นจังหวะในสนาม นาทีที่ {minute}&apos;...
                              </span>
                            </div>
                          ) : phase === 'outcome' && latestOutcome ? (
                            <div
                              className={`flex items-center justify-between gap-2 text-[11px] font-semibold ${
                                latestOutcome.success ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              <span className="truncate">{latestOutcome.headline}</span>
                              <span className="font-mono-num shrink-0">
                                เรตติ้ง{' '}
                                {latestOutcome.ratingDelta >= 0
                                  ? `+${latestOutcome.ratingDelta.toFixed(1)}`
                                  : latestOutcome.ratingDelta.toFixed(1)}
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                              <span className="truncate">
                                {subbedOffMinute !== null
                                  ? 'ถูกเปลี่ยนตัวออก — จำลองจนจบเกมอัตโนมัติ'
                                  : paused
                                  ? 'เกมหยุดชั่วคราว · กด "เล่นต่อ"'
                                  : isWaitingOnBench
                                  ? `รอเปลี่ยนตัวลงสนาม น.${plan.subOnMinute}'`
                                  : `แผนโค้ช: ${AI_TACTICS_DISPLAY_LABELS.mentality[liveTactics.mentality].labelTh}`}
                              </span>
                              <span className="font-mono-num text-slate-300 shrink-0">
                                {minute}&apos; · {rating.toFixed(1)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {phase === 'fulltime' && (
              <div className="min-h-[260px] flex flex-col justify-between bg-[#15202B] border border-emerald-500/60 rounded-xl p-3.5 sm:p-4 space-y-2.5 sm:space-y-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400">
                      {plan.isPreSeasonTrial
                        ? "จบแมตช์คัดตัวปรีซีซั่น (90')"
                        : "หมดเวลาการแข่งขัน (90')"}
                    </span>
                    <span className="font-mono-num text-lg font-extrabold text-amber-400">
                      เรตติ้ง {rating.toFixed(1)}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white">
                    {plan.club.name} {teamScore} - {opponentScore} {plan.opponent.name}
                  </div>
                  <div className="text-xs text-slate-300 font-mono-num">
                    ผลงานของคุณ: {playerGoals} ประตู · {playerAssists} แอสซิสต์
                    {startsOnBenchMode && plan.subOnMinute ? (
                      <span className="text-amber-300 ml-2">(สำรอง น.{plan.subOnMinute}&apos;)</span>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleConfirmResult}
                  className="w-full min-h-[46px] sm:min-h-[48px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  บันทึกผลการแข่งขัน
                </button>
              </div>
            )}

            {/* Mobile Read-Only Manager Tactics HUD (Shown below Touchline Instruction on Mobile Only) */}
            {phase !== 'fulltime' && phase !== 'halftime' && (
              <div className="lg:hidden">{renderManagerTacticsHud(true)}</div>
            )}

            <div className="bg-[#15202B] border border-slate-800 rounded-xl p-3 sm:p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">รายงานสดข้างสนาม</span>
                {phase === 'playing' && (
                  <span className="text-slate-400 font-mono-num">{minute}&apos; / 90&apos;</span>
                )}
              </div>
              <div className="divide-y divide-slate-800/70 max-h-40 sm:max-h-56 overflow-y-auto pr-1">
                {[...events].reverse().map((ev, idx) => {
                  const isRed = ev.eventKind === 'red_card' || ev.cardType === 'red';
                  const isYellow = ev.eventKind === 'yellow_card' || ev.cardType === 'yellow';
                  const isSub = ev.eventKind === 'substitution' || ev.type === 'SUB';
                  const isGoal = ev.eventKind === 'goal' || ev.type === 'GOAL';
                  const toneClass = isRed
                    ? 'text-rose-400 font-bold'
                    : isYellow
                    ? 'text-amber-300 font-semibold'
                    : isSub
                    ? 'text-sky-300 font-semibold'
                    : isGoal
                    ? ev.teamSide === 'opp'
                      ? 'text-rose-300 font-semibold'
                      : 'text-emerald-300 font-semibold'
                    : ev.type === 'ASSIST' || ev.type === 'SAVE' || ev.type === 'TACKLE'
                    ? 'text-sky-300'
                    : ev.type === 'CHANCE'
                    ? 'text-amber-300'
                    : 'text-slate-300';
                  return (
                    <div
                      key={`${ev.minute}_${idx}`}
                      className="py-2 first:pt-0 last:pb-0 flex items-baseline gap-2.5 text-xs"
                    >
                      <span className="font-mono-num font-bold text-slate-400 w-7 shrink-0">
                        {ev.minute}&apos;
                      </span>
                      <span className={`leading-relaxed ${toneClass}`}>{ev.text}</span>
                    </div>
                  );
                })}
              </div>
              {phase === 'playing' && paused && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-400 pt-1">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>เกมหยุดชั่วคราว — กด &quot;เล่นต่อ&quot; เพื่อดำเนินเกมต่อ</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
