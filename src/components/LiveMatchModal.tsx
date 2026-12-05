import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FastForward, Pause, Play, ShieldAlert, Sparkles, Trophy } from 'lucide-react';
import {
  CareerSave,
  FormationType,
  InteractiveMatchSummary,
  LiveMatchPlan,
  MatchDecisionCategory,
  MatchDecisionOutcome,
  MatchDecisionPrompt,
  MatchEvent,
  Position,
  TacticalStyle,
} from '../types/game';
import { sfx } from '../utils/audio';
import {
  FORMATION_SLOTS,
  TACTICS_META,
  evaluateDecisionOptionProb,
  getAttackDirection,
  getEffectivePlayerStats,
  getTargetGoalCoords,
  isShotCoordinateRealistic,
  resolveMatchDecision,
  resolvePlayerSlotInFormation,
} from '../utils/engine';
import { ClubBadge } from './ClubBadge';
import { EuropeanNightBanner, PreMatchAtmosphereBanner } from './SceneArtBanners';

interface LiveMatchModalProps {
  save: CareerSave;
  plan: LiveMatchPlan;
  onComplete: (summary: InteractiveMatchSummary) => void;
}

type MatchPhase =
  | 'playing'
  | 'staging'
  | 'decision'
  | 'animating_outcome'
  | 'outcome'
  | 'fulltime';
type SpeedOption = 1 | 2 | 4;

interface PitchPlayer {
  id: string;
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

function createInitialPitchPlayers(
  teamFormation: FormationType,
  oppFormation: FormationType,
  primaryPos: Position,
  secondaryPos: Position | null,
  squadNumber: number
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
    const isUser = idx === userSlotIdx;
    const jersey = isUser ? squadNumber : nextAvailableNum(slot.defaultNum);
    return {
      id: `u_${idx}`,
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
    };
  });

  const oppPlayers: PitchPlayer[] = oppSlots.map((slot, idx) => {
    const mx = 1 - slot.x;
    const my = 1 - slot.y;
    return {
      id: `o_${idx}`,
      side: 'opp',
      jersey: slot.defaultNum,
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
    };
  });

  return [...userPlayers, ...oppPlayers];
}

function stageDecisionTargets(
  players: PitchPlayer[],
  category: MatchDecisionCategory,
  ball: BallState
) {
  const userPlayer = players.find((p) => p.isUser);
  const userTeamOutfield = players.filter((p) => p.side === 'user' && !p.isUser && p.role !== 'gk');
  const oppGk = players.find((p) => p.side === 'opp' && p.role === 'gk');
  const userGk = players.find((p) => p.side === 'user' && p.role === 'gk');
  const oppOutfield = players.filter((p) => p.side === 'opp' && p.role !== 'gk');

  const assignedIds = new Set<string>();
  const setTarget = (p: PitchPlayer | undefined, x: number, y: number) => {
    if (!p) return;
    p.tx = Math.max(0.05, Math.min(0.95, x));
    p.ty = Math.max(0.07, Math.min(0.93, y));
    assignedIds.add(p.id);
  };

  let ballToX = 0.5;
  let ballToY = 0.5;

  if (category === 'PENALTY') {
    setTarget(userPlayer, 0.865, 0.5);
    setTarget(oppGk, 0.955, 0.5);
    setTarget(userGk, 0.08, 0.5);
    ballToX = 0.885;
    ballToY = 0.5;
    userTeamOutfield.forEach((p, idx) => {
      const band = p.role === 'def' ? 0.58 : p.role === 'mid' ? 0.72 : 0.785;
      const spreadY = 0.16 + ((idx + 0.5) / Math.max(1, userTeamOutfield.length)) * 0.68;
      setTarget(p, band, p.baseY * 0.45 + spreadY * 0.55);
    });
    oppOutfield.forEach((p, idx) => {
      const band = p.role === 'def' ? 0.805 : p.role === 'mid' ? 0.75 : 0.65;
      const spreadY = 0.18 + ((idx + 0.5) / Math.max(1, oppOutfield.length)) * 0.64;
      setTarget(p, band, p.baseY * 0.45 + spreadY * 0.55);
    });
  } else if (category === 'FREE_KICK') {
    setTarget(userPlayer, 0.745, 0.34);
    setTarget(oppGk, 0.952, 0.53);
    setTarget(userGk, 0.08, 0.5);
    ballToX = 0.76;
    ballToY = 0.34;
    // 4-man wall spaced cleanly so markers don't stack
    oppOutfield.slice(0, 4).forEach((p, idx) => {
      setTarget(p, 0.835, 0.35 + idx * 0.044);
    });
    // Box & backline markers for remaining opponents
    oppOutfield.slice(4).forEach((p, idx) => {
      const roleX = p.role === 'att' ? 0.66 : p.role === 'mid' ? 0.79 : 0.895;
      setTarget(p, roleX, 0.22 + idx * 0.13);
    });
    userTeamOutfield.forEach((p) => {
      if (p.role === 'att') {
        setTarget(p, 0.885, Math.max(0.32, Math.min(0.7, p.baseY * 0.6 + 0.2)));
      } else if (p.role === 'mid') {
        setTarget(p, 0.71 + (p.slotIdx % 2) * 0.09, p.baseY * 0.75 + 0.12);
      } else {
        // Defenders hold rest-defense anchor near halfway
        setTarget(p, Math.min(0.49, p.baseX + 0.2), p.baseY * 0.8 + 0.1);
      }
    });
  } else if (category === 'DRIBBLE_1V1') {
    setTarget(userPlayer, 0.785, 0.24);
    setTarget(oppGk, 0.95, 0.49);
    setTarget(userGk, 0.08, 0.5);
    ballToX = 0.8;
    ballToY = 0.25;
    setTarget(oppOutfield[0], 0.835, 0.285);
    setTarget(oppOutfield[1], 0.865, 0.45);
    setTarget(oppOutfield[2], 0.875, 0.63);
    setTarget(userTeamOutfield[userTeamOutfield.length - 1], 0.84, 0.62);
    setTarget(userTeamOutfield[userTeamOutfield.length - 2], 0.725, 0.47);
  } else if (category === 'DEFEND_DUEL') {
    setTarget(userGk, 0.055, 0.5);
    setTarget(oppGk, 0.92, 0.5);
    setTarget(oppOutfield[oppOutfield.length - 1], 0.245, 0.43);
    setTarget(oppOutfield[oppOutfield.length - 2], 0.275, 0.64);
    setTarget(userPlayer, 0.185, 0.465);
    ballToX = 0.232;
    ballToY = 0.435;
  } else if (category === 'GK_SAVE') {
    setTarget(userPlayer, 0.055, 0.5);
    setTarget(oppGk, 0.92, 0.5);
    setTarget(oppOutfield[oppOutfield.length - 1], 0.15, 0.45);
    ballToX = 0.14;
    ballToY = 0.455;
  } else {
    // FINAL_PASS
    setTarget(userPlayer, 0.57, 0.48);
    setTarget(oppGk, 0.94, 0.5);
    setTarget(userGk, 0.08, 0.5);
    ballToX = 0.585;
    ballToY = 0.48;
    setTarget(userTeamOutfield[userTeamOutfield.length - 1], 0.74, 0.27);
    setTarget(userTeamOutfield[userTeamOutfield.length - 2], 0.74, 0.67);
    setTarget(oppOutfield[1], 0.76, 0.39);
    setTarget(oppOutfield[2], 0.76, 0.59);
  }

  // Position all remaining unassigned players relative to their formation anchor + ball spot
  players.forEach((p) => {
    if (assignedIds.has(p.id) || p.role === 'gk') return;
    const followX = p.role === 'def' ? 0.18 : p.role === 'mid' ? 0.32 : 0.42;
    const followY = p.role === 'def' ? 0.16 : p.role === 'mid' ? 0.24 : 0.2;
    const tx = p.baseX + (ballToX - p.baseX) * followX * 0.55;
    const ty = p.baseY + (ballToY - p.baseY) * followY * 0.65;
    setTarget(p, tx, ty);
  });

  ball.activePass = {
    fromX: ball.x,
    fromY: ball.y,
    toX: ballToX,
    toY: ballToY,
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
  ballY: number
): DecisionOptionVisual[] {
  const userPlayer = players.find((p) => p.isUser);
  const px = userPlayer ? userPlayer.x : ballX;
  const py = userPlayer ? userPlayer.y : ballY;
  const [opt1, opt2] = prompt.options;

  if (prompt.category === 'PENALTY') {
    return [
      {
        optionId: opt1.id,
        index: 1,
        fromX: ballX,
        fromY: ballY,
        toX: 0.968,
        toY: 0.5,
        color: '#38BDF8',
        zoneRadius: 0.028,
        shortTag: 'ยิงกลางประตู',
      },
      {
        optionId: opt2.id,
        index: 2,
        fromX: ballX,
        fromY: ballY,
        toX: 0.969,
        toY: 0.435,
        ctrlX: 0.925,
        ctrlY: 0.46,
        color: '#FBBF24',
        zoneRadius: 0.026,
        shortTag: 'ปั่นเสียบมุมบน',
      },
    ];
  }

  if (prompt.category === 'DRIBBLE_1V1') {
    const farTeammate = players.find((p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && p.y > 0.54);
    const tmX = farTeammate ? farTeammate.x : 0.84;
    const tmY = farTeammate ? farTeammate.y : 0.61;
    return [
      {
        optionId: opt1.id,
        index: 1,
        fromX: px,
        fromY: py,
        toX: 0.966,
        toY: 0.475,
        ctrlX: 0.86,
        ctrlY: 0.35,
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
        ctrlX: 0.78,
        ctrlY: 0.45,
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
        toX: Math.max(0.11, px - 0.028),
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
        toX: 0.968,
        toY: 0.438,
        ctrlX: 0.855,
        ctrlY: 0.28,
        color: '#FBBF24',
        zoneRadius: 0.028,
        shortTag: 'ปั่นข้ามกำแพง',
      },
      {
        optionId: opt2.id,
        index: 2,
        fromX: ballX,
        fromY: ballY,
        toX: 0.885,
        toY: 0.52,
        ctrlX: 0.815,
        ctrlY: 0.45,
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
        toX: 0.048,
        toY: 0.548,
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
        toX: 0.112,
        toY: 0.468,
        color: '#FBBF24',
        zoneRadius: 0.038,
        shortTag: 'ออกมาปิดมุมเร็ว',
        isDefensiveZone: true,
      },
    ];
  }

  // FINAL_PASS
  const runner = players.find((p) => p.side === 'user' && !p.isUser && p.x > 0.68 && p.y < 0.42);
  const runX = runner ? runner.x + 0.09 : 0.83;
  const runY = runner ? runner.y + 0.04 : 0.31;
  return [
    {
      optionId: opt1.id,
      index: 1,
      fromX: px,
      fromY: py,
      toX: runX,
      toY: runY,
      ctrlX: (px + runX) * 0.5,
      ctrlY: (py + runY) * 0.5 - 0.04,
      color: '#38BDF8',
      zoneRadius: 0.036,
      shortTag: 'แทงทะลุช่อง',
    },
    {
      optionId: opt2.id,
      index: 2,
      fromX: px,
      fromY: py,
      toX: 0.835,
      toY: 0.495,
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
  tactic: TacticalStyle
): number {
  const carrier = players[carrierIdx];
  const teammates = players
    .map((p, idx) => ({ p, idx }))
    .filter(({ p, idx }) => p.side === side && idx !== carrierIdx && p.role !== 'gk');

  if (teammates.length === 0) return carrierIdx;

  const dir = getAttackDirection(side);
  const inOwnBox = carrier ? (side === 'user' ? carrier.x < 0.24 : carrier.x > 0.76) : false;
  const weighted = teammates.map(({ p, idx }) => {
    const forwardGain = carrier ? (p.x - carrier.x) * dir : 0;
    const dist = carrier ? Math.hypot(p.x - carrier.x, p.y - carrier.y) : 0.2;
    let score = 1 + forwardGain * (tactic === 'counter' ? 3.1 : tactic === 'high_press' ? 2.5 : 1.7);
    if (inOwnBox && forwardGain > 0.08) score += 2.2;
    if (tactic === 'possession' && dist < 0.28) score += 1.6;
    if (dist > 0.48) score -= 0.8;
    if (p.isUser && forwardGain > -0.05) score += 0.6;
    return { idx, weight: Math.max(0.2, score) };
  });

  const total = weighted.reduce((acc, w) => acc + w.weight, 0);
  let r = Math.random() * total;
  for (const w of weighted) {
    r -= w.weight;
    if (r <= 0) return w.idx;
  }
  return weighted[0].idx;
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
    .filter(({ p }) => p.side === side && p.role !== 'gk');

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
  goalTargetY: number,
  shotColor: string,
  shotTag: PassTag,
  options?: {
    ctrlX?: number;
    ctrlY?: number;
    shotDuration?: number;
    carryPlayerIdx?: number | null;
    finalKind?: 'shot' | 'pass';
    preferMidFirst?: boolean;
  }
): QueuedBallLeg[] {
  const goal = getTargetGoalCoords(side);
  const shotDuration = options?.shotDuration ?? 0.46;
  const finalKind = options?.finalKind ?? 'shot';

  if (finalKind === 'shot' && isShotCoordinateRealistic(side, fromX, fromY)) {
    return [
      {
        toX: goal.x,
        toY: goalTargetY,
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
  const needDeepBuild =
    options?.preferMidFirst || (side === 'opp' ? fromX > 0.56 : fromX < 0.44);

  let curX = fromX;
  let curY = fromY;

  if (needDeepBuild) {
    const midX = side === 'opp' ? 0.5 : 0.5;
    const midY = Math.max(0.24, Math.min(0.76, fromY * 0.5 + 0.5 * 0.5 + (fromY < 0.5 ? 0.08 : -0.08)));
    const midReceiver = findTransitionReceiver(players, side, midX, midY, ['mid', 'def']);
    const midPlayer = players[midReceiver.idx];
    if (midPlayer) {
      midPlayer.tx = midX;
      midPlayer.ty = midY;
    }
    legs.push({
      toX: midX,
      toY: midY,
      duration: 0.36,
      kind: 'pass',
      color: '#FFFFFF',
      loft: 0.16,
      targetIdx: midReceiver.idx,
      possessionSide: side,
    });
    curX = midX;
    curY = midY;
  }

  // Move into realistic attacking shooting zone before shooting (user >= 0.74, opp <= 0.26)
  const shootSpotX = side === 'user' ? 0.81 : 0.19;
  const shootSpotY = Math.max(0.28, Math.min(0.72, curY * 0.45 + 0.5 * 0.55));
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

  // Final shot originates from shootSpotX/shootSpotY inside verified shooting range
  legs.push({
    toX: goal.x,
    toY: goalTargetY,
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
  upcomingHint?: { side: 'user' | 'opp'; zoneX: number; zoneY: number } | null,
  activePassTargetIdx: number | null = null
) {
  const userTacticMeta = TACTICS_META[userTactic];
  const oppTacticMeta = TACTICS_META[oppTactic];

  const defendingSide = possession === 'user' ? 'opp' : 'user';
  let closestDefIdx = -1;
  let secondDefIdx = -1;
  let closestDist = 999;
  let secondDist = 999;
  players.forEach((p, idx) => {
    if (p.side === defendingSide && p.role !== 'gk') {
      const d = Math.hypot((p.x - ballX) * 1.65, p.y - ballY);
      if (d < closestDist) {
        secondDist = closestDist;
        secondDefIdx = closestDefIdx;
        closestDist = d;
        closestDefIdx = idx;
      } else if (d < secondDist) {
        secondDist = d;
        secondDefIdx = idx;
      }
    }
  });

  players.forEach((p, idx) => {
    // Individual organic off-ball micro-drift (distinct tempo & phase per player so teams never move like a stiff block)
    const freqX = 0.52 + (p.slotIdx % 4) * 0.14;
    const freqY = 0.41 + (p.slotIdx % 3) * 0.16;
    const driftX = Math.sin(simClock * freqX + p.wanderSeed) * 0.022;
    const driftY = Math.cos(simClock * freqY + p.wanderSeed * 1.3) * 0.028;

    const isUserSide = p.side === 'user';
    const dir = isUserSide ? 1 : -1;

    if (p.role === 'gk') {
      // Keeper stays anchored to goalmouth with subtle depth adjustment as ball advances
      const teamBallProg = isUserSide ? ballX : 1 - ballX;
      p.tx = p.baseX + Math.max(-0.015, (teamBallProg - 0.35) * 0.04) * dir;
      p.ty = Math.max(0.38, Math.min(0.62, 0.5 + (ballY - 0.5) * 0.22 + driftY * 0.25));
      return;
    }

    const myTactic = isUserSide ? userTacticMeta : oppTacticMeta;
    const hasBall = p.side === possession;
    const ballDxFromCenter = (ballX - 0.5) * dir; // >0 means ball is in opponent half
    const flankDist = Math.abs(p.baseY - ballY);
    const sameFlank = flankDist < 0.32;

    if (hasBall) {
      if (idx === carrierIdx || idx === activePassTargetIdx) {
        const carryTargetX =
          upcomingHint && upcomingHint.side === p.side
            ? upcomingHint.zoneX
            : idx === activePassTargetIdx
            ? p.baseX + (ballX - p.baseX) * 0.35 + dir * 0.03
            : ballX + dir * 0.055;
        const carryTargetY =
          upcomingHint && upcomingHint.side === p.side
            ? upcomingHint.zoneY
            : idx === activePassTargetIdx
            ? p.baseY + (ballY - p.baseY) * 0.28 + driftY * 0.8
            : ballY + driftY * 1.1;
        p.tx = Math.max(0.11, Math.min(0.9, carryTargetX));
        p.ty = Math.max(0.1, Math.min(0.9, carryTargetY));
        return;
      }

      // Role-weighted anchor shifts: backline holds structure, midfield creates triangles, forwards stretch channels
      let followX = 0.25;
      let followY = 0.18;
      let roleOffsetX = 0;
      let roleOffsetY = 0;

      if (p.role === 'def') {
        if (p.pos === 'CB') {
          // Center backs anchor deeply and shift far less than midfield/attack
          followX = 0.16;
          followY = 0.14;
          roleOffsetX = 0.02 + Math.max(0, ballDxFromCenter) * 0.05;
          // Keep natural horizontal spread between CBs
          roleOffsetY = driftY * 0.7;
        } else {
          // Fullbacks (LB/RB): ball-side overlaps higher, weak-side tucks slightly inside for balance
          followX = sameFlank ? 0.3 : 0.18;
          followY = sameFlank ? 0.16 : 0.1;
          const overlapRun = Math.max(0, Math.sin(simClock * 0.7 + p.wanderSeed)) * 0.07;
          roleOffsetX = sameFlank ? 0.08 + overlapRun : 0.02;
          roleOffsetY = sameFlank
            ? (p.baseY < 0.5 ? -0.025 : 0.025) + driftY * 0.65
            : (0.5 - p.baseY) * 0.12 + driftY * 0.65;
        }
      } else if (p.role === 'mid') {
        if (p.pos === 'CDM') {
          // Holding pivot stays behind the ball as a safe recycling outlet
          followX = 0.24;
          followY = 0.24;
          roleOffsetX = -0.02 + driftX * 0.9;
          roleOffsetY = (ballY - p.baseY) * 0.14 + driftY * 0.85;
        } else if (p.pos === 'LB' || p.pos === 'RB') {
          // 3-5-2 wingbacks provide width and staggered flank runs
          followX = sameFlank ? 0.36 : 0.26;
          followY = 0.15;
          roleOffsetX = (sameFlank ? 0.07 : 0.03) + driftX * 1.1;
          roleOffsetY = (p.baseY < 0.5 ? -0.02 : 0.02) + driftY * 0.75;
        } else {
          // CM / CAM: staggered triangles (alternating support vs pocket run)
          const pocketRunner = p.slotIdx % 2 === 1;
          followX = pocketRunner ? 0.38 : 0.29;
          followY = pocketRunner ? 0.18 : 0.24;
          roleOffsetX = (pocketRunner ? 0.065 : -0.015) + driftX * 1.25;
          // Spread away if too close to ball carrier lane
          const laneClear = Math.abs(p.baseY - ballY) < 0.14 ? (p.baseY < 0.5 ? -0.05 : 0.05) : 0;
          roleOffsetY = laneClear + driftY * 1.15;
        }
      } else {
        // Attackers (ST, LW, RW, CAM in 4-2-3-1) stretch depth & opposite channels
        if (p.pos === 'ST') {
          followX = 0.44;
          followY = 0.18;
          roleOffsetX = 0.075 + Math.max(0, driftX) * 1.4;
          // Drift subtly away from ball wing to open diagonal through-ball lane
          roleOffsetY = (0.5 - ballY) * 0.18 + driftY * 1.25;
        } else {
          followX = sameFlank ? 0.42 : 0.36;
          followY = 0.14;
          roleOffsetX = (sameFlank ? 0.05 : 0.07) + driftX * 1.35;
          // Weak-side winger holds back-post width instead of crowding the ball side
          roleOffsetY = sameFlank
            ? driftY * 1.1
            : (p.baseY < 0.5 ? -0.03 : 0.03) + (0.5 - p.baseY) * 0.08 + driftY * 0.9;
        }
      }

      const rawTx =
        p.baseX + (ballDxFromCenter * followX + roleOffsetX + myTactic.lineHeight * 0.55) * dir;
      const rawTy = p.baseY + (ballY - 0.5) * followY + roleOffsetY;

      // Enforce disciplined depth bounds by role so defenders never swarm and front 3 keep staggered depth
      const minX = isUserSide
        ? p.role === 'def'
          ? 0.12
          : p.role === 'mid'
          ? 0.24
          : p.pos === 'ST'
          ? 0.44
          : 0.38
        : p.role === 'def'
        ? p.pos === 'CB'
          ? 0.54
          : 0.44
        : p.role === 'mid'
        ? 0.28
        : p.pos === 'ST'
        ? 0.09
        : 0.15;
      const maxX = isUserSide
        ? p.role === 'def'
          ? p.pos === 'CB'
            ? 0.46
            : 0.56
          : p.role === 'mid'
          ? 0.72
          : p.pos === 'ST'
          ? 0.91
          : 0.85
        : p.role === 'def'
        ? 0.88
        : p.role === 'mid'
        ? 0.76
        : p.pos === 'ST'
        ? 0.56
        : 0.62;

      p.tx = Math.max(minX, Math.min(maxX, rawTx));
      p.ty = Math.max(0.08, Math.min(0.92, rawTy));
    } else {
      // OUT OF POSSESSION: Compact zonal structure anchored by role + staggered 1st press / 2nd cover
      const defWeightX = p.role === 'def' ? 0.2 : p.role === 'mid' ? 0.32 : 0.38;
      const defWeightY = p.role === 'def' ? 0.22 : p.role === 'mid' ? 0.26 : 0.2;

      const retreatShift = Math.min(0.06, Math.max(-0.14, ballDxFromCenter * defWeightX));
      let tx = p.baseX + (retreatShift + myTactic.lineHeight * 0.55) * dir + driftX * 0.8;
      let ty = p.baseY + (ballY - 0.5) * defWeightY + driftY * 0.85;

      // Defensive depth floor for strikers/wingers so they stay as outlet rather than crowding own box
      if (p.role === 'att') {
        tx = isUserSide ? Math.max(0.42, tx) : Math.min(0.58, tx);
      } else if (p.role === 'def') {
        tx = isUserSide ? Math.min(0.42, tx) : Math.max(0.58, tx);
      }

      if (idx === closestDefIdx) {
        // 1st presser closes down in front of the ball carrier (with respectful duel cushion)
        const pressFactor = 0.46 + myTactic.pressIntensity * 0.38;
        const pressSpotX = ballX - 0.036 * dir;
        const pressSpotY = ballY + (p.y >= ballY ? 0.012 : -0.012);
        tx = tx * (1 - pressFactor) + pressSpotX * pressFactor;
        ty = ty * (1 - pressFactor) + pressSpotY * pressFactor;
      } else if (idx === secondDefIdx) {
        // 2nd defender holds cover shadow behind the presser instead of chasing the exact same point
        const coverFactor = 0.3 + myTactic.pressIntensity * 0.18;
        const coverX = ballX - 0.095 * dir;
        const coverY = ballY * 0.55 + 0.5 * 0.45;
        tx = tx * (1 - coverFactor) + coverX * coverFactor;
        ty = ty * (1 - coverFactor) + coverY * coverFactor;
      }

      p.tx = Math.max(0.09, Math.min(0.91, tx));
      p.ty = Math.max(0.08, Math.min(0.92, ty));
    }
  });
}

function updateCelebrationTargets(players: PitchPlayer[], cel: CelebrationState, simClock: number) {
  const mates = players
    .map((p, idx) => ({ p, idx, dist: Math.hypot(p.x - cel.spotX, p.y - cel.spotY) }))
    .filter(({ p }) => p.side === cel.side && p.role !== 'gk')
    .sort((a, b) => a.dist - b.dist);

  mates.forEach(({ p, idx }, rank) => {
    if (idx === cel.scorerIdx) {
      p.tx = cel.spotX;
      p.ty = cel.spotY;
    } else if (rank < 5) {
      const angle = ((rank - 1) / 4) * Math.PI * 1.45 - Math.PI * 0.72;
      const ringR = 0.075 + (rank % 2) * 0.025;
      p.tx = Math.max(0.08, Math.min(0.92, cel.spotX + Math.cos(angle) * ringR));
      p.ty = Math.max(0.1, Math.min(0.9, cel.spotY + Math.sin(angle) * ringR * 1.25));
    } else {
      // Distant teammates gently drift toward midfield instead of freezing stiff
      p.tx = Math.max(0.12, Math.min(0.88, p.baseX * 0.75 + 0.125 + Math.sin(simClock + p.wanderSeed) * 0.02));
      p.ty = Math.max(0.12, Math.min(0.88, p.baseY + Math.cos(simClock * 0.8 + p.wanderSeed) * 0.025));
    }
  });
}

function steerPlayersSmoothly(
  players: PitchPlayer[],
  dt: number,
  speedScale: number,
  options?: { allowTightWall?: boolean }
) {
  const targetSmooth = 1 - Math.exp(-7.5 * dt * speedScale);
  const stiffness = 11.5 * speedScale;
  const damping = 2.08 * Math.sqrt(stiffness);
  const maxSpeed = 0.44 * speedScale;

  // 5:3 pitch aspect ratio normalization so circular spacing looks equal vertically and horizontally
  const aspect = 1.65;
  const n = players.length;
  const sepFx = new Array<number>(n).fill(0);
  const sepFy = new Array<number>(n).fill(0);
  const relaxDx = new Array<number>(n).fill(0);
  const relaxDy = new Array<number>(n).fill(0);

  for (let i = 0; i < n; i++) {
    const a = players[i];
    for (let j = i + 1; j < n; j++) {
      const b = players[j];
      let dx = a.x - b.x;
      let dy = a.y - b.y;
      let d = Math.hypot(dx * aspect, dy);

      const sameSide = a.side === b.side;
      const tightOppWall =
        Boolean(options?.allowTightWall) && sameSide && a.side === 'opp' && a.role !== 'gk' && b.role !== 'gk';
      const minDist = sameSide ? (tightOppWall ? 0.048 : 0.108) : 0.075;

      if (d < minDist) {
        if (d < 0.0005) {
          const fallbackAngle = (i * 1.7 + j * 2.3) % 6.28;
          dx = Math.cos(fallbackAngle) * 0.01;
          dy = Math.sin(fallbackAngle) * 0.01;
          d = Math.hypot(dx * aspect, dy);
        }
        const overlap = (minDist - d) / minDist;
        const push = overlap * overlap * 5.2 * speedScale + overlap * 1.65 * speedScale;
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

        // Gentle positional relaxation scaled by dt prevents overlapping even under high press
        const posNudge = (minDist - d) * 0.22 * Math.min(1, dt * 30);
        relaxDx[i] += ((nx * posNudge) / aspect) * weightA;
        relaxDy[i] += ny * posNudge * weightA;
        relaxDx[j] -= ((nx * posNudge) / aspect) * weightB;
        relaxDy[j] -= ny * posNudge * weightB;
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const p = players[i];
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

  const [minute, setMinute] = useState(1);
  const [phase, setPhase] = useState<MatchPhase>('playing');
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<SpeedOption>(1);
  const [hoveredOptionId, setHoveredOptionId] = useState<string | null>(null);

  const [teamScore, setTeamScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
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
    plan.spotlight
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
  const [events, setEvents] = useState<MatchEvent[]>(() => [
    {
      minute: 1,
      type: 'KICKOFF',
      text: `เริ่มเกม! ${plan.club.name} (${plan.teamFormation} · ${TACTICS_META[plan.teamTactic].shortLabel}) ดวล ${plan.opponent.name} (${plan.opponentFormation})`,
      isPlayerHighlight: false,
    },
  ]);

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

  useEffect(() => {
    if (plan.spotlight) {
      bannerTimerRef.current = window.setTimeout(() => {
        setLiveBanner(null);
      }, 1600);
    }
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, [plan.spotlight]);

  const stateRef = useRef({
    minuteFloat: 1,
    simClock: 0,
    nextDecisionIdx: 0,
    nextAmbientIdx: 0,
    phase: 'playing' as MatchPhase,
    paused: false,
    speed: 1 as SpeedOption,
    hoveredOptionId: null as string | null,
    activeDecisionRef: null as MatchDecisionPrompt | null,
    possession: 'user' as 'user' | 'opp',
    possessionShiftTimer: 3.4,
    pendingDecision: null as MatchDecisionPrompt | null,
    stagingTimer: 0,
    players: createInitialPitchPlayers(
      plan.teamFormation,
      plan.opponentFormation,
      player.primaryPos,
      player.secondaryPos,
      player.avatar.squadNumber
    ),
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
    animTimer: 0,
    outcomeTimer: 0,
  });

  const liveMetricsRef = useRef({ teamScore: 0, opponentScore: 0, rating: plan.initialRating });
  useEffect(() => {
    liveMetricsRef.current = { teamScore, opponentScore, rating };
  }, [teamScore, opponentScore, rating]);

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
      const teamColor = side === 'user' ? userKit : oppKit;
      const netSide: 'left' | 'right' = side === 'user' ? 'right' : 'left';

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

      const spotX = side === 'user' ? 0.875 : 0.125;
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
        1350
      );
    },
    [oppKit, plan.club.name, plan.club.shortCode, plan.opponent.name, plan.opponent.shortCode, showLiveBanner, spawnSparks, triggerShake, userKit]
  );

  const applyPendingOutcome = useCallback((ctx: PendingOutcomeContext) => {
    if (ctx.applied) return;
    ctx.applied = true;
    const { outcome } = ctx;
    setTeamScore((s) => s + outcome.teamGoalDelta);
    setOpponentScore((s) => s + outcome.opponentGoalDelta);
    setPlayerGoals((g) => g + outcome.playerGoalDelta);
    setPlayerAssists((a) => a + outcome.playerAssistDelta);
    setRating((r) => Number(Math.max(5.0, Math.min(10.0, r + outcome.ratingDelta)).toFixed(1)));
    setEvents((prev) => [...prev, outcome.event]);
  }, []);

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
    const outcome = resolveMatchDecision(save, plan, activeDecision, optionId);
    const chosenOpt = activeDecision.options.find((o) => o.id === optionId) || activeDecision.options[0];
    const isSecondOpt = chosenOpt.id === activeDecision.options[1].id;

    setHoveredOptionId(null);
    const st = stateRef.current;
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
      // User player lunges or jockeys toward attacker first; contact resolves at 0.34s
      sfx.playKick();
      const attacker = st.players.find((p) => p.side === 'opp' && p.role !== 'gk' && Math.hypot(p.x - fromX, p.y - fromY) < 0.14);
      if (userPlayer) {
        if (chosenOpt.actionKind === 'tackle') {
          userPlayer.tx = fromX;
          userPlayer.ty = fromY;
          userPlayer.vx += (fromX - userPlayer.x) * 4.5;
          userPlayer.vy += (fromY - userPlayer.y) * 4.5;
        } else {
          userPlayer.tx = Math.max(0.11, userPlayer.x - 0.025);
          userPlayer.ty = (userPlayer.y + 0.5) * 0.5;
        }
      }
      if (attacker) {
        attacker.tx = Math.max(0.14, attacker.x - 0.03);
      }
      animDuration = outcome.opponentGoalDelta > 0 ? 1.35 : 0.95;
    } else if (activeDecision.category === 'GK_SAVE') {
      sfx.playKick();
      const targetY = isSecondOpt ? 0.475 : 0.535;
      if (userPlayer) {
        userPlayer.tx = isSecondOpt ? 0.105 : 0.048;
        userPlayer.ty = targetY;
        userPlayer.vx += (userPlayer.tx - userPlayer.x) * 4.2;
        userPlayer.vy += (userPlayer.ty - userPlayer.y) * 5.2;
      }
      const saveTag: PassTag = outcome.outcomeType === 'SAVE' ? 'gk_user_save' : 'opp_goal_shot';
      if (outcome.outcomeType === 'SAVE') {
        launchPass(0.075, targetY, 0.38, 'shot', '#38BDF8', 0.22, saveTag);
      } else {
        const legs = buildValidatedShotSequence(st.players, 'opp', fromX, fromY, targetY, oppKit, saveTag, {
          shotDuration: 0.38,
        });
        enqueueValidatedLegs(legs);
      }
      animDuration = outcome.outcomeType === 'SAVE' ? 1.05 : 1.35;
    } else if (outcome.outcomeType === 'GOAL') {
      sfx.playKick();
      const targetY =
        activeDecision.category === 'PENALTY'
          ? isSecondOpt
            ? 0.438
            : 0.502
          : activeDecision.category === 'FREE_KICK'
          ? 0.438
          : 0.475;
      const ctrlX = activeDecision.category === 'FREE_KICK' ? 0.855 : activeDecision.category === 'DRIBBLE_1V1' ? 0.86 : undefined;
      const ctrlY = activeDecision.category === 'FREE_KICK' ? 0.28 : activeDecision.category === 'DRIBBLE_1V1' ? 0.35 : undefined;
      if (userPlayer) {
        userPlayer.vx += 0.22;
      }
      if (oppGk) {
        oppGk.ty = isSecondOpt ? 0.555 : 0.445;
      }
      const legs = buildValidatedShotSequence(st.players, 'user', fromX, fromY, targetY, userKit, 'user_goal_shot', {
        ctrlX,
        ctrlY,
        shotDuration: 0.48,
        carryPlayerIdx: userIdx >= 0 ? userIdx : null,
      });
      const totalDur = enqueueValidatedLegs(legs);
      animDuration = Math.max(1.45, totalDur + 0.85);
    } else if (outcome.outcomeType === 'ASSIST') {
      sfx.playKick();
      const mateIdx = st.players.findIndex((p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && p.x > 0.66);
      const mate = mateIdx >= 0 ? st.players[mateIdx] : undefined;
      const destX = mate ? Math.min(0.89, Math.max(0.74, mate.x + 0.02)) : 0.86;
      const destY = mate ? mate.y : 0.56;
      if (mate) {
        mate.tx = Math.min(0.91, destX + 0.03);
      }
      launchPass(destX, destY, 0.42, 'pass', '#38BDF8', 0.24, 'assist_feed', undefined, undefined, mateIdx >= 0 ? mateIdx : null);
      animDuration = 1.65;
    } else if (outcome.outcomeType === 'KEY_PASS') {
      sfx.playKick();
      if (chosenOpt.actionKind === 'dribble' && !isShotCoordinateRealistic('user', fromX, fromY)) {
        // Carry into the box first before taking the saved shot
        const carryX = 0.835;
        const carryY = 0.495;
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
            toX: 0.948,
            toY: 0.49,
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
        const mateIdx = st.players.findIndex((p) => p.side === 'user' && !p.isUser && p.role !== 'gk' && p.x > 0.66);
        const mate = mateIdx >= 0 ? st.players[mateIdx] : undefined;
        const destX = mate ? mate.x : 0.86;
        const destY = mate ? mate.y : 0.52;
        launchPass(destX, destY, 0.42, 'pass', '#38BDF8', 0.24, 'save_shot', undefined, undefined, mateIdx >= 0 ? mateIdx : null);
        animDuration = 1.15;
      }
    } else {
      // CHANCE (missed/saved/intercepted)
      sfx.playKick();
      if (outcome.opponentGoalDelta > 0) {
        // Never allow an instant cross-field opponent shot from near their own goal.
        // Always validate coordinates and build a midfield + attacking-zone transition first if out of range.
        st.rings.push({
          x: Math.min(0.92, fromX + 0.02),
          y: fromY,
          maxRadius: 0.045,
          color: '#F59E0B',
          ttl: 0.5,
          maxTtl: 0.5,
          kind: 'tackle_foul',
          badgeText: 'โดนตัดบอล!',
        });
        spawnSparks(fromX + 0.02, fromY, 8, ['#F59E0B', '#FFFFFF'], [0.06, 0.16], 0.45);
        if (userPlayer) userPlayer.vx -= 0.18;
        const legs = buildValidatedShotSequence(st.players, 'opp', fromX, fromY, 0.495, oppKit, 'opp_goal_shot', {
          shotDuration: 0.48,
          preferMidFirst: fromX > 0.4,
        });
        const totalDur = enqueueValidatedLegs(legs);
        animDuration = Math.max(1.45, totalDur + 0.6);
      } else {
        const isDribbleOrPassTurnover = chosenOpt.actionKind === 'pass' || chosenOpt.actionKind === 'dribble';
        if (isDribbleOrPassTurnover) {
          const interceptor = findTransitionReceiver(
            st.players,
            'opp',
            Math.min(0.89, fromX + 0.05),
            fromY,
            ['def', 'mid']
          );
          const oppPlayer = st.players[interceptor.idx];
          const destX = oppPlayer ? oppPlayer.x : Math.min(0.88, fromX + 0.06);
          const destY = oppPlayer ? oppPlayer.y : Math.max(0.2, Math.min(0.8, fromY + 0.04));
          launchPass(destX, destY, 0.36, 'pass', '#F59E0B', 0.16, 'block_shot', undefined, undefined, interceptor.idx);
          animDuration = 1.25;
        } else {
          const destX = 0.948;
          const destY = isSecondOpt ? 0.43 : 0.49;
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
    if (phase === 'fulltime') return;
    sfx.playWhistle();

    const st = stateRef.current;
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

    for (let i = st.nextAmbientIdx; i < plan.ambientEvents.length; i++) {
      const amb = plan.ambientEvents[i];
      extraTeamGoals += amb.teamGoalDelta;
      extraOppGoals += amb.opponentGoalDelta;
      extraEvents.push(amb.event);
    }
    st.nextAmbientIdx = plan.ambientEvents.length;

    for (let i = st.nextDecisionIdx; i < plan.decisions.length; i++) {
      const dec = plan.decisions[i];
      const autoOption = dec.options[Math.random() < 0.5 ? 0 : 1];
      const outcome = resolveMatchDecision(save, plan, dec, autoOption.id);
      extraTeamGoals += outcome.teamGoalDelta;
      extraOppGoals += outcome.opponentGoalDelta;
      extraPlayerGoals += outcome.playerGoalDelta;
      extraPlayerAssists += outcome.playerAssistDelta;
      extraRating += outcome.ratingDelta;
      extraEvents.push(outcome.event);
    }
    st.nextDecisionIdx = plan.decisions.length;

    const finalTeam = teamScore + extraTeamGoals;
    const finalOpp = opponentScore + extraOppGoals;
    const finalGoals = playerGoals + extraPlayerGoals;
    const finalAssists = playerAssists + extraPlayerAssists;
    const finalRating = Number(Math.max(5.0, Math.min(10.0, rating + extraRating)).toFixed(1));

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
          text: `หมดเวลาการแข่งขัน! ${plan.club.name} ${finalTeam} - ${finalOpp} ${plan.opponent.name} (เรตติ้งของคุณ: ${finalRating})`,
          isPlayerHighlight: false,
        },
      ].sort((a, b) => a.minute - b.minute)
    );
    setPhase('fulltime');
    st.phase = 'fulltime';
  };

  const handleConfirmResult = () => {
    sfx.playTap();
    onComplete({
      plan,
      teamScore,
      opponentScore,
      playerGoals,
      playerAssists,
      rating,
      events,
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
          st.ball.y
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
        const px = padX + p.x * pw;
        const py = padY + p.y * ph;
        const kit = p.side === 'user' ? userKit : oppKit;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(px, py + tokenRadius * 0.72, tokenRadius * 0.85, tokenRadius * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        if (p.isUser) {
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

      // Advance active ball flight + handle impact VFX tags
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

        if (ap.progress >= 1) {
          st.ball.z = 0;
          if (ap.targetIdx !== null) {
            st.ball.carrierIdx = ap.targetIdx;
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
            sfx.playFoul();
            if (st.pendingOutcome) applyPendingOutcome(st.pendingOutcome);
          } else if (finishedTag === 'ambient_user_goal') {
            if (st.pendingAmbientGoals.user > 0) {
              const inc = st.pendingAmbientGoals.user;
              st.pendingAmbientGoals.user = 0;
              setTeamScore((s) => s + inc);
            }
            const userAtt = st.players.findIndex((p) => p.side === 'user' && p.role === 'att');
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
            const oppAtt = st.players.findIndex((p) => p.side === 'opp' && p.role === 'att');
            triggerGoalEffects('opp', endX, endY, `${plan.opponent.shortCode} GOAL!`, oppAtt >= 0 ? oppAtt : 20);
            sfx.playFoul();
            st.kickoffResetTimer = 0.85;
            st.possession = 'user';
          } else if (finishedTag === 'assist_feed') {
            // Second leg: teammate blasts it into the net from verified attacking range
            sfx.playKick();
            const shotX = Math.max(0.72, endX);
            const goal = getTargetGoalCoords('user');
            st.ball.activePass = {
              fromX: shotX,
              fromY: endY,
              toX: goal.x,
              toY: 0.515,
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
              toY: 0.515,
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
            const userOutlet = findTransitionReceiver(st.players, 'user', 0.2, 0.2, ['def', 'mid']);
            st.possession = 'user';
            st.ball.activePass = {
              fromX: endX,
              fromY: endY,
              toX: st.players[userOutlet.idx]?.x ?? 0.18,
              toY: st.players[userOutlet.idx]?.y ?? 0.2,
              progress: 0,
              duration: 0.44,
              targetIdx: userOutlet.idx,
              kind: 'clearance',
              color: '#38BDF8',
              loft: 0.35,
            };
            if (st.pendingOutcome) applyPendingOutcome(st.pendingOutcome);
          } else if (finishedTag === 'save_shot' || finishedTag === 'block_shot') {
            sfx.playKick();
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
            if (endX > 0.58) {
              st.possession = 'opp';
              const midTarget = findTransitionReceiver(st.players, 'opp', 0.56, 0.48, ['mid', 'def']);
              const oppMid = st.players[midTarget.idx];
              const outletX = oppMid ? Math.min(0.62, Math.max(0.46, oppMid.x)) : 0.56;
              const outletY = oppMid ? oppMid.y : 0.48;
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
            const userP = st.players.find((p) => p.isUser);
            const oppAtt = st.players.find(
              (p) => p.side === 'opp' && p.role !== 'gk' && Math.hypot(p.x - st.ball.x, p.y - st.ball.y) < 0.16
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
                userP.vx += 0.15;
              }
              if (oppAtt) {
                oppAtt.vx -= 0.22;
                oppAtt.vy += oppAtt.y < st.ball.y ? -0.14 : 0.14;
              }
              st.flash = { text: 'CLEAN TACKLE!', color: '#34D399', ttl: 1.5, maxTtl: 1.5 };
              // Clear ball upfield to a real user midfielder so possession flips cleanly
              st.possession = 'user';
              const clearTarget = findTransitionReceiver(st.players, 'user', Math.min(0.56, st.ball.x + 0.25), 0.36, ['mid', 'att']);
              st.ball.activePass = {
                fromX: st.ball.x,
                fromY: st.ball.y,
                toX: st.players[clearTarget.idx]?.x ?? Math.min(0.56, st.ball.x + 0.25),
                toY: st.players[clearTarget.idx]?.y ?? 0.36,
                progress: 0,
                duration: 0.45,
                targetIdx: clearTarget.idx,
                kind: 'clearance',
                color: '#34D399',
                loft: 0.24,
              };
              applyPendingOutcome(po);
            } else if (po.outcome.outcomeType === 'YELLOW') {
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
              if (userP) userP.vx -= 0.18;
              if (oppAtt) oppAtt.vx -= 0.24;
              st.flash = { text: 'YELLOW CARD', color: '#FACC15', ttl: 1.5, maxTtl: 1.5 };

              if (po.outcome.opponentGoalDelta > 0 && !po.counterShotFired) {
                po.counterShotFired = true;
                const legs = buildValidatedShotSequence(st.players, 'opp', st.ball.x, st.ball.y, 0.495, oppKit, 'opp_goal_shot', {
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
              if (oppAtt) oppAtt.vx -= 0.24;
              if (po.outcome.opponentGoalDelta > 0 && !po.counterShotFired) {
                po.counterShotFired = true;
                const legs = buildValidatedShotSequence(st.players, 'opp', st.ball.x, st.ball.y, 0.51, oppKit, 'opp_goal_shot', {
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
            null,
            st.ball.activePass?.targetIdx ?? null
          );
        }
        steerPlayersSmoothly(st.players, dt, 1.35);

        if (st.animTimer <= 0 && !st.ball.activePass && st.ball.queuedLegs.length === 0) {
          if (po) {
            applyPendingOutcome(po);
            setLatestOutcome(po.outcome);
          }
          st.pendingOutcome = null;
          st.outcomeTimer = 1.6;
          setPhase('outcome');
          st.phase = 'outcome';
        }
      }

      // OUTCOME SUMMARY PHASE (smoothly settle celebration huddle)
      if (st.phase === 'outcome' && !st.paused) {
        st.simClock += dt * 0.7;
        st.outcomeTimer -= dt * (st.speed >= 4 ? 1.6 : 1);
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
        const prevMin = Math.floor(st.minuteFloat);
        st.minuteFloat = Math.min(90, st.minuteFloat + dt * 2.8 * st.speed);
        const curMin = Math.floor(st.minuteFloat);
        if (curMin !== prevMin) {
          setMinute(curMin);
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
          st.minuteFloat >= plan.ambientEvents[st.nextAmbientIdx].minute
        ) {
          const amb = plan.ambientEvents[st.nextAmbientIdx];
          st.nextAmbientIdx += 1;
          if (amb.teamGoalDelta > 0) {
            st.pendingAmbientGoals.user += amb.teamGoalDelta;
            const legs = buildValidatedShotSequence(st.players, 'user', st.ball.x, st.ball.y, 0.48, userKit, 'ambient_user_goal', {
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
            const legs = buildValidatedShotSequence(st.players, 'opp', st.ball.x, st.ball.y, 0.51, oppKit, 'ambient_opp_goal', {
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

        // Enter staging phase smoothly before decision
        if (
          st.nextDecisionIdx < plan.decisions.length &&
          st.minuteFloat >= plan.decisions[st.nextDecisionIdx].minute
        ) {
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

          const prompt = plan.decisions[st.nextDecisionIdx];
          st.nextDecisionIdx += 1;
          st.minuteFloat = prompt.minute;
          setMinute(prompt.minute);

          st.celebration = null;
          stageDecisionTargets(st.players, prompt.category, st.ball);
          st.pendingDecision = prompt;
          st.stagingTimer = 0.65;
          setPhase('staging');
          st.phase = 'staging';
        } else if (st.minuteFloat >= 90) {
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

          const metrics = liveMetricsRef.current;
          st.minuteFloat = 90;
          setMinute(90);
          sfx.playWhistle();
          setEvents((prev) => [
            ...prev,
            {
              minute: 90,
              type: 'FULLTIME',
              text: `หมดเวลาการแข่งขัน! ${plan.club.name} ${metrics.teamScore} - ${metrics.opponentScore} ${plan.opponent.name} (เรตติ้งของคุณ: ${metrics.rating})`,
              isPlayerHighlight: false,
            },
          ]);
          setPhase('fulltime');
          st.phase = 'fulltime';
        } else {
          if (st.kickoffResetTimer > 0) {
            // Keep ball still inside net briefly during ambient goal celebration
          } else if (!st.ball.activePass) {
            const carrier = st.players[st.ball.carrierIdx];
            if (carrier) {
              const dir = getAttackDirection(carrier.side);
              const targetBallX = carrier.x + dir * 0.015;
              const targetBallY = carrier.y;
              const bEase = 1 - Math.exp(-16 * dt * speedScale);
              st.ball.x += (targetBallX - st.ball.x) * bEase;
              st.ball.y += (targetBallY - st.ball.y) * bEase;
              st.ball.z = 0;
              st.ball.trail.push({ x: st.ball.x, y: st.ball.y });
              if (st.ball.trail.length > 8) st.ball.trail.shift();
            }

            st.ball.dribbleTimer -= dt * speedScale;
            st.possessionShiftTimer -= dt * speedScale;

            if (st.ball.dribbleTimer <= 0) {
              let nextSide = st.possession;
              let turnoverChallenge = false;
              if (st.possessionShiftTimer <= 0) {
                nextSide = st.possession === 'user' ? 'opp' : 'user';
                st.possession = nextSide;
                st.possessionShiftTimer = 3.2 + Math.random() * 2.4;
                turnoverChallenge = true;
              }

              // Open-play mini tackle/interception effect on possession turnover
              if (turnoverChallenge) {
                const prevCarrier = st.players[st.ball.carrierIdx];
                const winningDef = st.players
                  .map((p, idx) => ({ p, idx, d: Math.hypot(p.x - st.ball.x, p.y - st.ball.y) }))
                  .filter(({ p }) => p.side === nextSide && p.role !== 'gk')
                  .sort((a, b) => a.d - b.d)[0];

                if (winningDef) {
                  // Always transfer carrier to the winning side so passes never originate from the losing side
                  st.ball.carrierIdx = winningDef.idx;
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

              const targetIdx = chooseNextPassTarget(
                st.players,
                st.ball.carrierIdx,
                nextSide,
                nextSide === 'user' ? plan.teamTactic : plan.opponentTactic
              );
              const receiver = st.players[targetIdx];
              if (receiver) {
                const dist = Math.hypot(receiver.x - st.ball.x, receiver.y - st.ball.y);
                st.ball.activePass = {
                  fromX: st.ball.x,
                  fromY: st.ball.y,
                  toX: receiver.x,
                  toY: receiver.y,
                  progress: 0,
                  duration: Math.max(0.32, Math.min(0.68, dist * 1.25)) / speedScale,
                  targetIdx,
                  kind: 'pass',
                  color: '#FFFFFF',
                  loft: dist > 0.28 ? 0.25 : 0.08,
                };
              }
              st.ball.dribbleTimer = 0.72 + Math.random() * 0.6;
            }
          } else {
            advancePassFlight(2.2);
          }

          const upcoming = plan.decisions[st.nextDecisionIdx];
          let upcomingHint: { side: 'user' | 'opp'; zoneX: number; zoneY: number } | null = null;
          if (upcoming && upcoming.minute - st.minuteFloat <= 2.6) {
            const isDef = upcoming.category === 'DEFEND_DUEL' || upcoming.category === 'GK_SAVE';
            st.possession = isDef ? 'opp' : 'user';
            upcomingHint = {
              side: st.possession,
              zoneX:
                upcoming.ballZone === 'attack_box'
                  ? 0.82
                  : upcoming.ballZone === 'attack_wing'
                  ? 0.77
                  : upcoming.ballZone === 'defend_box'
                  ? 0.22
                  : 0.56,
              zoneY: upcoming.ballZone === 'attack_wing' ? 0.26 : 0.48,
            };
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
            upcomingHint,
            st.ball.activePass?.targetIdx ?? null
          );
          if (st.celebration) {
            updateCelebrationTargets(st.players, st.celebration, st.simClock);
          }
          steerPlayersSmoothly(st.players, dt, speedScale);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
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

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    applyPendingOutcome,
    oppKit,
    plan,
    resetBallToCenterKickoff,
    resumeFromOutcome,
    spawnSparks,
    triggerGoalEffects,
    triggerShake,
    userKit,
  ]);

  const riskLabel = (risk: 'safe' | 'balanced' | 'risky') =>
    risk === 'safe' ? 'ปลอดภัย' : risk === 'risky' ? 'เสี่ยงสูง' : 'สมดุล';

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 pb-safe">
      <div className="bg-[#0F1720] border border-slate-700 rounded-xl max-w-5xl w-full max-h-[96dvh] overflow-y-auto p-3 sm:p-6 space-y-3 sm:space-y-4 shadow-2xl">
        {/* Top Broadcast Scoreboard with Team Formations & Tactics */}
        <div
          className={`relative overflow-hidden rounded-xl p-3 sm:p-4 border ${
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
          {(plan.spotlight || (plan.chemistryBonusPct ?? 0) !== 0) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-800/80 text-[11px]">
              {plan.isEuropeanCup ? (
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="font-extrabold text-amber-200">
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
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="font-extrabold text-amber-200">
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
                <div className="flex flex-wrap items-center gap-2 min-w-0">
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
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-300 truncate">{plan.spotlight.expectationText}</span>
                </div>
              ) : (
                <span className="text-slate-400">แมตช์ลีกประจำสัปดาห์</span>
              )}
              {typeof plan.chemistryBonusPct === 'number' && plan.chemistryBonusPct !== 0 && (
                <span
                  className={`font-mono-num font-bold shrink-0 ${
                    plan.chemistryBonusPct > 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  เคมีทีม {plan.chemistryBonusPct > 0 ? `+${plan.chemistryBonusPct}%` : `${plan.chemistryBonusPct}%`} โอกาสสำเร็จ
                  {(player.unlockedTraitIds ?? []).includes('team_leader') && (
                    <span className="text-amber-300 ml-1">(รวมผู้นำ +5%)</span>
                  )}
                </span>
              )}
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-5 flex-1 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:flex-initial">
                <ClubBadge club={plan.club} size={34} />
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                    {plan.isHome ? 'เหย้า' : 'เยือน'} ·{' '}
                    <span className="font-mono-num text-emerald-400 font-semibold">{plan.teamFormation}</span>
                    <span className="hidden sm:inline"> · {TACTICS_META[plan.teamTactic].shortLabel}</span>
                  </div>
                  <div className="text-xs sm:text-base font-bold text-white truncate">{plan.club.name}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0 bg-[#0B1117] border border-slate-800 rounded-lg px-2.5 sm:px-3.5 py-1.5 sm:py-2">
                <span className="font-mono-num text-lg sm:text-2xl font-extrabold text-white">
                  {teamScore}
                </span>
                <div className="flex flex-col items-center px-0.5 sm:px-1">
                  <span className="font-mono-num text-[11px] sm:text-xs font-bold text-emerald-400">{minute}&apos;</span>
                  <span className="text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-wider">
                    {phase === 'fulltime'
                      ? 'FT'
                      : phase === 'decision' || phase === 'staging' || phase === 'animating_outcome'
                      ? 'EVENT'
                      : 'LIVE'}
                  </span>
                </div>
                <span className="font-mono-num text-lg sm:text-2xl font-extrabold text-white">
                  {opponentScore}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1 sm:flex-initial text-right sm:text-left">
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                    <span className="font-mono-num text-slate-200 font-semibold">{plan.opponentFormation}</span>
                    <span className="hidden sm:inline"> · {TACTICS_META[plan.opponentTactic].shortLabel}</span>
                  </div>
                  <div className="text-xs sm:text-base font-bold text-white truncate">{plan.opponent.name}</div>
                </div>
                <ClubBadge club={plan.opponent} size={34} />
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800 shrink-0 text-xs">
              <div className="text-slate-300 truncate min-w-0">
                #{player.avatar.squadNumber} <strong className="text-white">{player.name}</strong>
                <span className="text-slate-400 ml-1 hidden sm:inline">({plan.playerRoleLabel})</span>
              </div>
              <div className="font-mono-num text-slate-300 shrink-0">
                <span className="text-emerald-400 font-bold">{playerGoals}G</span>
                <span className="text-slate-600 mx-1">·</span>
                <span className="text-sky-400 font-bold">{playerAssists}A</span>
              </div>
              <div className="text-right shrink-0">
                <span className="text-slate-400 mr-1">เรตติ้ง</span>
                <span className="font-mono-num text-sm sm:text-base font-extrabold text-amber-400">
                  {rating.toFixed(1)}
                </span>
              </div>
            </div>
          </div>
          </div>
        </div>

        {/* Interactive 2D Pitch Stage + Decision Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
          <div className="lg:col-span-8 space-y-2.5 sm:space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#0B1D14]">
              <canvas ref={canvasRef} className="w-full aspect-[5/3] block" />

              {/* Non-blocking Broadcast Event Flare (GOAL / Big Match Spotlight) */}
              <AnimatePresence>
                {liveBanner && (
                  <motion.div
                    key={liveBanner.id}
                    initial={{ opacity: 0, y: -14, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                    className="pointer-events-none absolute top-3 inset-x-4 z-20 flex justify-center"
                  >
                    <div
                      className="relative overflow-hidden rounded-xl border border-white/25 bg-[#08111A]/90 backdrop-blur-md px-4 py-2 shadow-[0_12px_30px_rgba(0,0,0,0.6)] flex items-center gap-2.5 max-w-md"
                      style={{
                        boxShadow: `0 12px 30px rgba(0,0,0,0.6), 0 0 24px ${liveBanner.accentColor}40`,
                      }}
                    >
                      <motion.div
                        aria-hidden="true"
                        initial={{ x: '-120%', opacity: 0.9 }}
                        animate={{ x: '220%', opacity: 0 }}
                        transition={{ duration: 0.65, ease: 'easeOut' }}
                        className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                      />
                      <span
                        className="w-2 h-7 rounded-full shrink-0"
                        style={{ backgroundColor: liveBanner.accentColor }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-black tracking-wide text-white uppercase truncate">
                          {liveBanner.title}
                        </div>
                        <div className="text-[11px] text-slate-300 truncate">{liveBanner.subtitle}</div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2.5 sm:px-3 py-2 bg-[#0B1117]/90 border-t border-slate-800 text-[10px] sm:text-[11px] text-slate-300">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-sm border border-amber-400 inline-block"
                      style={{ backgroundColor: userKit }}
                    />
                    <span className="text-amber-300 font-semibold">
                      คุณ (#{player.avatar.squadNumber} · {player.primaryPos})
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-sm border border-white/60 inline-block"
                      style={{ backgroundColor: userKit }}
                    />
                    <span>
                      {plan.club.shortCode} {plan.teamFormation}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-sm border border-white/60 inline-block"
                      style={{ backgroundColor: oppKit }}
                    />
                    <span>
                      {plan.opponent.shortCode} {plan.opponentFormation}
                    </span>
                  </span>
                </div>
                <span className="font-mono-num text-slate-400">
                  จังหวะสำคัญ {Math.min(stateRef.current.nextDecisionIdx, plan.decisions.length)}/{plan.decisions.length}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#15202B] border border-slate-800 rounded-xl px-2.5 sm:px-3.5 py-2 sm:py-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                {phase !== 'fulltime' && phase !== 'decision' && phase !== 'animating_outcome' && (
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playTap();
                      setPaused((p) => !p);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-[#1C2A38] hover:bg-[#243647] border border-slate-700 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {paused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
                    {paused ? 'เล่นต่อ' : 'พักเกม'}
                  </button>
                )}

                <div className="flex items-center gap-1 bg-[#0B1117] border border-slate-800 rounded-lg p-1">
                  {([1, 2, 4] as SpeedOption[]).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => {
                        sfx.playTap();
                        setSpeed(spd);
                      }}
                      className={`min-h-[44px] min-w-[44px] px-3 rounded-md font-mono-num text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        speed === spd ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              {phase !== 'fulltime' ? (
                <button
                  type="button"
                  onClick={handleSkipToFullTime}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-[#1C2A38] hover:bg-[#243647] border border-slate-700 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  ข้ามไปจบเกม
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmResult}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] w-full sm:w-auto px-5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                  ยืนยันผลและรับเรตติ้ง
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-3">
            {phase === 'staging' && (
              <div className="bg-[#15202B] border border-amber-400/50 rounded-xl p-4 text-xs text-amber-300 flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>กำลังเข้าสู่ตำแหน่งจังหวะสำคัญ นาทีที่ {minute}&apos;...</span>
              </div>
            )}

            {phase === 'animating_outcome' && (
              <div className="bg-[#15202B] border border-sky-400/60 rounded-xl p-4 text-xs text-sky-200 flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
                <span>กำลังเล่นจังหวะในสนาม นาทีที่ {minute}&apos;...</span>
              </div>
            )}

            {phase === 'decision' && activeDecision && (
              <div className="bg-[#15202B] border-2 border-amber-400/80 rounded-xl p-4 space-y-3.5 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400">
                    <Sparkles className="w-4 h-4" />
                    จังหวะตัดสินใจ · นาทีที่ {activeDecision.minute}&apos;
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-400">เลือก 1 ทาง</span>
                </div>

                <div>
                  <h4 className="text-base font-bold text-white">{activeDecision.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed mt-1">{activeDecision.situation}</p>
                </div>

                <div className="space-y-2.5">
                  {activeDecision.options.map((opt, idx) => {
                    const probEval = evaluateDecisionOptionProb(save, plan, activeDecision, opt);
                    const hasTrait = probEval.triggeredTraits.length > 0;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onMouseEnter={() => setHoveredOptionId(opt.id)}
                        onMouseLeave={() => setHoveredOptionId(null)}
                        onFocus={() => setHoveredOptionId(opt.id)}
                        onBlur={() => setHoveredOptionId(null)}
                        onClick={() => handleChooseOption(opt.id)}
                        className={`w-full text-left min-h-[60px] p-3.5 rounded-lg border transition-colors space-y-1.5 cursor-pointer ${
                          hoveredOptionId === opt.id
                            ? 'bg-emerald-500/15 border-emerald-400'
                            : hasTrait
                            ? 'bg-amber-950/25 hover:bg-amber-900/30 border-amber-400/65 hover:border-amber-300'
                            : 'bg-[#0E161E] hover:bg-emerald-500/15 border-slate-700 hover:border-emerald-400'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="font-mono-num text-xs font-bold text-amber-300 shrink-0 mt-0.5">
                            {idx + 1}.
                          </span>
                          <span className="text-sm font-bold text-white leading-snug">{opt.label}</span>
                        </div>

                        {hasTrait && (
                          <div className="flex flex-wrap items-center gap-1.5 pl-4">
                            {probEval.triggeredTraits.map((tr) => (
                              <span
                                key={tr.id}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/75 text-[10px] font-extrabold text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.22)]"
                              >
                                <Sparkles className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                                <span>[ใช้สกิล: {tr.nameTh}]</span>
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pl-4">
                          <span className="font-mono-num text-slate-300">
                            โอกาสสำเร็จ{' '}
                            <strong className={hasTrait ? 'text-amber-300' : 'text-emerald-400'}>
                              {probEval.finalProbPct}%
                            </strong>
                            {probEval.traitBonusPct > 0 && (
                              <span className="text-amber-300 font-bold ml-1">
                                (+{probEval.traitBonusPct}% สกิล)
                              </span>
                            )}
                          </span>
                          <span className="font-mono-num text-emerald-400/90 font-semibold">
                            {opt.primaryStat.toUpperCase()} {effectiveProfile.stats[opt.primaryStat]}
                            {(effectiveProfile.bonuses[opt.primaryStat] ?? 0) > 0 && (
                              <span className="text-amber-300">(+{effectiveProfile.bonuses[opt.primaryStat]})</span>
                            )}{' '}
                            · {opt.secondaryStat.toUpperCase()} {effectiveProfile.stats[opt.secondaryStat]}
                            {(effectiveProfile.bonuses[opt.secondaryStat] ?? 0) > 0 && (
                              <span className="text-amber-300">(+{effectiveProfile.bonuses[opt.secondaryStat]})</span>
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
            )}

            {phase === 'outcome' && latestOutcome && (
              <div
                className={`rounded-xl p-4 space-y-3 border ${
                  latestOutcome.success
                    ? 'bg-emerald-950/40 border-emerald-500/70'
                    : 'bg-rose-950/35 border-rose-500/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-bold text-slate-300">
                    นาทีที่ {latestOutcome.minute}&apos;
                  </span>
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      latestOutcome.ratingDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    เรตติ้ง{' '}
                    {latestOutcome.ratingDelta >= 0
                      ? `+${latestOutcome.ratingDelta.toFixed(1)}`
                      : latestOutcome.ratingDelta.toFixed(1)}
                  </span>
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">{latestOutcome.headline}</h4>
                  <p className="text-xs text-slate-200 leading-relaxed mt-1">{latestOutcome.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={resumeFromOutcome}
                  className="w-full min-h-[48px] rounded-lg bg-slate-100 hover:bg-white text-slate-950 font-bold text-sm cursor-pointer"
                >
                  เล่นต่อทันที
                </button>
              </div>
            )}

            {phase === 'fulltime' && (
              <div className="bg-[#15202B] border border-emerald-500/60 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400">หมดเวลาการแข่งขัน (90&apos;)</span>
                  <span className="font-mono-num text-lg font-extrabold text-amber-400">
                    เรตติ้ง {rating.toFixed(1)}
                  </span>
                </div>
                <div className="text-sm font-bold text-white">
                  {plan.club.name} {teamScore} - {opponentScore} {plan.opponent.name}
                </div>
                <div className="text-xs text-slate-300 font-mono-num">
                  ผลงานของคุณ: {playerGoals} ประตู · {playerAssists} แอสซิสต์
                </div>
                <button
                  type="button"
                  onClick={handleConfirmResult}
                  className="w-full min-h-[48px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  บันทึกผลการแข่งขัน
                </button>
              </div>
            )}

            <div className="bg-[#15202B] border border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">รายงานสดข้างสนาม</span>
                {phase === 'playing' && (
                  <span className="text-slate-400 font-mono-num">{minute}&apos; / 90&apos;</span>
                )}
              </div>
              <div className="divide-y divide-slate-800/70 max-h-44 sm:max-h-56 overflow-y-auto pr-1">
                {[...events].reverse().map((ev, idx) => (
                  <div
                    key={`${ev.minute}_${idx}`}
                    className="py-2 first:pt-0 last:pb-0 flex items-baseline gap-2.5 text-xs"
                  >
                    <span className="font-mono-num font-bold text-slate-400 w-7 shrink-0">
                      {ev.minute}&apos;
                    </span>
                    <span
                      className={`leading-relaxed ${
                        ev.type === 'GOAL'
                          ? 'text-emerald-300 font-semibold'
                          : ev.type === 'ASSIST' || ev.type === 'SAVE' || ev.type === 'TACKLE'
                          ? 'text-sky-300'
                          : ev.type === 'YELLOW' || ev.type === 'CHANCE'
                          ? 'text-amber-300'
                          : 'text-slate-300'
                      }`}
                    >
                      {ev.text}
                    </span>
                  </div>
                ))}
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
