import {
  BigMatchPressOption,
  BigMatchPressQuestion,
  BigMatchPressTrigger,
  CareerSave,
  League,
  MatchEvent,
  MatchResult,
  MatchTacticalReport,
  PostMatchInterview,
  PostMatchInterviewOption,
  PostMatchSocialPost,
  SocialPostSentiment,
  SocialRoleBadge,
} from '../types/game';
import { getClubById, getCountryByCode, getLeagueById } from '../data/worldData';

export function isUserPlayerRedCardEvent(ev: MatchEvent, userPlayerId?: string): boolean {
  const isRed = ev.cardType === 'red' || ev.eventKind === 'red_card' || ev.text.includes('ใบแดง');
  if (!isRed) return false;
  if (ev.isUserPlayer === true) return true;
  if (userPlayerId && ev.playerId === userPlayerId) return true;
  return false;
}

export function didUserPlayerGetRedCard(params: {
  userPlayerId?: string;
  hasRedCard?: boolean;
  tacticalReport?: MatchTacticalReport;
  events?: MatchEvent[];
}): boolean {
  const events = params.events ?? [];
  const hasUserRedEvent = events.some((ev) =>
    isUserPlayerRedCardEvent(ev, params.userPlayerId)
  );
  if (params.tacticalReport) {
    return params.tacticalReport.playerReds > 0 || hasUserRedEvent;
  }
  if (hasUserRedEvent) return true;
  const hasAnyRedEvent = events.some(
    (ev) => ev.cardType === 'red' || ev.eventKind === 'red_card' || ev.text.includes('ใบแดง')
  );
  if (hasAnyRedEvent) return false;
  return Boolean(params.hasRedCard);
}

export interface SocialPressContext {
  isDerby?: boolean;
  isBigMatch?: boolean;
  isEuropeanCup?: boolean;
  isInternational?: boolean;
  competitionLabel?: string;
  hasRedCard?: boolean;
  clubRank?: number;
  totalTeams?: number;
  isNextMatchDerby?: boolean;
  nextDerbyOpponentName?: string;
  rumorClubName?: string;
}

interface SocialAccountEntry {
  id: string;
  authorName: string;
  handle: string;
  roleBadge: SocialRoleBadge;
  isMedia?: boolean;
  verified?: boolean;
  category: 'meme_fan' | 'stats_tactics' | 'media_insider' | 'euro_local' | 'euro_media';
  countryFocus?: string[];
}

// 44 distinct curated accounts across multiple personas & European regions
const SOCIAL_ACCOUNTS: SocialAccountEntry[] = [
  // Meme / Ultras / Passionate Fans (14)
  { id: 'acc_ballthai_meme', authorName: 'บอลไทยมีมเดือด', handle: '@ballthai_meme', roleBadge: 'สายมีม/กองเชียร์', category: 'meme_fan' },
  { id: 'acc_kopite_th', authorName: 'เดอะค็อปสายลุย TH', handle: '@kopite_th', roleBadge: 'แฟนบอล', category: 'meme_fan' },
  { id: 'acc_ultras_curva', authorName: 'Ultras Curva 12th', handle: '@ultras_curva', roleBadge: 'สายมีม/กองเชียร์', category: 'meme_fan' },
  { id: 'acc_baanball_memes', authorName: 'บ้านบอลสายมีม', handle: '@baanball_memes', roleBadge: 'สายมีม/กองเชียร์', category: 'meme_fan' },
  { id: 'acc_var_broken', authorName: 'VAR พังอีกแล้วจ้า', handle: '@var_is_broken', roleBadge: 'สายมีม/กองเชียร์', category: 'meme_fan' },
  { id: 'acc_midnight_post', authorName: 'เสาโกลยามดึก', handle: '@midnight_goalpost', roleBadge: 'แฟนบอล', category: 'meme_fan' },
  { id: 'acc_section7', authorName: 'อัฒจันทร์โซน 7', handle: '@supporter_section7', roleBadge: 'แฟนบอล', category: 'meme_fan' },
  { id: 'acc_red_terrace', authorName: 'Red Terrace TH', handle: '@red_terrace_th', roleBadge: 'แฟนบอล', category: 'meme_fan' },
  { id: 'acc_tonkla', authorName: 'ต้นกล้า สายบอลนอก', handle: '@tonkla_footy', roleBadge: 'แฟนบอล', category: 'meme_fan' },
  { id: 'acc_boss_ultras', authorName: 'บอส เชียร์สุดเสียง', handle: '@boss_ultras', roleBadge: 'สายมีม/กองเชียร์', category: 'meme_fan' },
  { id: 'acc_mint_stand', authorName: 'มิ้นท์ อัฒจันทร์ฝั่งเหนือ', handle: '@mint_northstand', roleBadge: 'แฟนบอล', category: 'meme_fan' },
  { id: 'acc_ek_behind', authorName: 'เอก เด็กหลังโกล', handle: '@ek_behindgoal', roleBadge: 'แฟนบอล', category: 'meme_fan' },
  { id: 'acc_pond_match', authorName: 'ปอนด์ แฟนพันธุ์แท้', handle: '@pond_matchday', roleBadge: 'แฟนบอล', category: 'meme_fan' },
  { id: 'acc_no_sleep', authorName: 'ดูบอลยันเช้า FC', handle: '@football_no_sleep', roleBadge: 'สายมีม/กองเชียร์', category: 'meme_fan' },

  // Tactical & Stats Pages (8)
  { id: 'acc_tactical_board', authorName: 'Tactical Board TH', handle: '@TacticalBoard', roleBadge: 'สถิติ & แท็กติก', verified: true, category: 'stats_tactics' },
  { id: 'acc_xg_master', authorName: 'xG Master Analytics', handle: '@xG_Master', roleBadge: 'สถิติ & แท็กติก', verified: true, category: 'stats_tactics' },
  { id: 'acc_opta_ball', authorName: 'OptaBall Metrics', handle: '@OptaBall', roleBadge: 'สถิติ & แท็กติก', verified: true, category: 'stats_tactics' },
  { id: 'acc_half_space', authorName: 'Half-Space Lab', handle: '@HalfSpaceLab', roleBadge: 'สถิติ & แท็กติก', category: 'stats_tactics' },
  { id: 'acc_pressing_metrics', authorName: 'Pressing & PPDA', handle: '@PressingMetrics', roleBadge: 'สถิติ & แท็กติก', category: 'stats_tactics' },
  { id: 'acc_datapitch', authorName: 'DataPitch 90', handle: '@DataPitch90', roleBadge: 'สถิติ & แท็กติก', verified: true, category: 'stats_tactics' },
  { id: 'acc_zone14', authorName: 'Zone 14 Analytics', handle: '@Zone14Analytics', roleBadge: 'กูรูฟุตบอล', category: 'stats_tactics' },
  { id: 'acc_deep_block', authorName: 'Deep Block Radar', handle: '@DeepBlockStats', roleBadge: 'กูรูฟุตบอล', category: 'stats_tactics' },

  // Sports Media & Transfer Insiders (8)
  { id: 'acc_fab_th', authorName: 'Fabrizio Insider TH', handle: '@Fabrizio_Romano_TH', roleBadge: 'สื่อกีฬา', isMedia: true, verified: true, category: 'media_insider' },
  { id: 'acc_skyball', authorName: 'SkyBall Breaking', handle: '@SkyBallNews', roleBadge: 'สื่อกีฬา', isMedia: true, verified: true, category: 'media_insider' },
  { id: 'acc_goalalert', authorName: 'GoalAlert Live', handle: '@GoalAlert', roleBadge: 'สื่อกีฬา', isMedia: true, verified: true, category: 'media_insider' },
  { id: 'acc_pitchzone', authorName: 'PitchZone Breaking', handle: '@PitchZoneTH', roleBadge: 'สื่อกีฬา', isMedia: true, verified: true, category: 'media_insider' },
  { id: 'acc_herewego', authorName: 'Here We Go Watch', handle: '@HereWeGo_Watch', roleBadge: 'สื่อกีฬา', isMedia: true, verified: true, category: 'media_insider' },
  { id: 'acc_touchline', authorName: 'Touchline Insider', handle: '@TouchlineInsider', roleBadge: 'สื่อกีฬา', isMedia: true, verified: true, category: 'media_insider' },
  { id: 'acc_matchflash', authorName: 'Matchday Flash 90', handle: '@MatchdayFlash90', roleBadge: 'สื่อกีฬา', isMedia: true, verified: true, category: 'media_insider' },
  { id: 'acc_transferpulse', authorName: 'Transfer Pulse TH', handle: '@TransferPulseTH', roleBadge: 'สื่อกีฬา', isMedia: true, verified: true, category: 'media_insider' },

  // European Local Fans (8)
  { id: 'acc_eu_eng1', authorName: 'Premier Terrace UK', handle: '@EPL_Terrace90', roleBadge: 'แฟนบอลท้องถิ่นยุโรป', category: 'euro_local', countryFocus: ['ENG'] },
  { id: 'acc_eu_eng2', authorName: 'North Bank Local', handle: '@NorthBankDaily', roleBadge: 'แฟนบอลท้องถิ่นยุโรป', category: 'euro_local', countryFocus: ['ENG'] },
  { id: 'acc_eu_esp1', authorName: 'LaLiga Fiebre ES', handle: '@LaLigaFiebre', roleBadge: 'แฟนบอลท้องถิ่นยุโรป', category: 'euro_local', countryFocus: ['ESP'] },
  { id: 'acc_eu_esp2', authorName: 'Grada Sur Ultras', handle: '@GradaSur_ES', roleBadge: 'แฟนบอลท้องถิ่นยุโรป', category: 'euro_local', countryFocus: ['ESP'] },
  { id: 'acc_eu_ger1', authorName: 'Südtribüne Fanclub', handle: '@SuedtribuneFan', roleBadge: 'แฟนบอลท้องถิ่นยุโรป', category: 'euro_local', countryFocus: ['GER'] },
  { id: 'acc_eu_ita1', authorName: 'Curva Sud Calcio', handle: '@CalcioCurvaSud', roleBadge: 'แฟนบอลท้องถิ่นยุโรป', category: 'euro_local', countryFocus: ['ITA'] },
  { id: 'acc_eu_fra1', authorName: 'Tribune Ligue 1', handle: '@Ligue1_Tribune', roleBadge: 'แฟนบอลท้องถิ่นยุโรป', category: 'euro_local', countryFocus: ['FRA'] },
  { id: 'acc_eu_ned1', authorName: 'Oranje Terrace NL', handle: '@OranjeTerrace_NL', roleBadge: 'แฟนบอลท้องถิ่นยุโรป', category: 'euro_local', countryFocus: ['NED'] },

  // Foreign / European Media (7)
  { id: 'acc_em_eng', authorName: 'SkySports Pulse UK', handle: '@SkySportsPulse_EN', roleBadge: 'สื่อต่างประเทศ', isMedia: true, verified: true, category: 'euro_media', countryFocus: ['ENG'] },
  { id: 'acc_em_esp', authorName: 'Marca Deportes Int.', handle: '@MarcaDeportes_EN', roleBadge: 'สื่อต่างประเทศ', isMedia: true, verified: true, category: 'euro_media', countryFocus: ['ESP'] },
  { id: 'acc_em_ger', authorName: 'BundesTaktik DE', handle: '@BundesTaktik', roleBadge: 'สื่อต่างประเทศ', isMedia: true, verified: true, category: 'euro_media', countryFocus: ['GER'] },
  { id: 'acc_em_ita', authorName: 'Gazzetta Matchday IT', handle: '@GazzettaMatch', roleBadge: 'สื่อต่างประเทศ', isMedia: true, verified: true, category: 'euro_media', countryFocus: ['ITA'] },
  { id: 'acc_em_fra', authorName: "L'Équipe Flash FR", handle: '@LEquipeFlash_FR', roleBadge: 'สื่อต่างประเทศ', isMedia: true, verified: true, category: 'euro_media', countryFocus: ['FRA'] },
  { id: 'acc_em_ned', authorName: 'Eredivisie Scout NL', handle: '@EredivisieScout', roleBadge: 'สื่อต่างประเทศ', isMedia: true, verified: true, category: 'euro_media', countryFocus: ['NED'] },
  { id: 'acc_em_euro', authorName: 'EuroSport Live Desk', handle: '@EuroSportLive', roleBadge: 'สื่อต่างประเทศ', isMedia: true, verified: true, category: 'euro_media' },
  { id: 'acc_em_ucl', authorName: 'Champions Night TV', handle: '@ChampionsNightTV', roleBadge: 'สื่อต่างประเทศ', isMedia: true, verified: true, category: 'euro_media' },
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleCopy<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOpponentRivalAccount(oppName: string, oppCode: string): SocialAccountEntry {
  const lower = oppCode.toLowerCase().replace(/[^a-z0-9]/g, '') || 'rival';
  const variants: Omit<SocialAccountEntry, 'category'>[] = [
    { id: `rival_1_${lower}`, authorName: `แฟน ${oppCode} หัวร้อน`, handle: `@${lower}_awayend`, roleBadge: 'แฟนบอลคู่แข่ง' },
    { id: `rival_2_${lower}`, authorName: `${oppCode} Supporters Zone`, handle: `@${lower}_curva`, roleBadge: 'แฟนบอลคู่แข่ง' },
    { id: `rival_3_${lower}`, authorName: `กองเชียร์ ${oppName}`, handle: `@${lower}_ultras90`, roleBadge: 'แฟนบอลคู่แข่ง' },
    { id: `rival_4_${lower}`, authorName: `เด็ก ${oppCode} พันธุ์แท้`, handle: `@${lower}_fanclub`, roleBadge: 'แฟนบอลคู่แข่ง' },
  ];
  const chosen = pickRandom(variants);
  return { ...chosen, category: 'meme_fan' };
}

function pickAccount(
  category: SocialAccountEntry['category'],
  usedIds: Set<string>,
  countryCode?: string
): SocialAccountEntry {
  let candidates = SOCIAL_ACCOUNTS.filter((a) => a.category === category && !usedIds.has(a.id));
  if (countryCode) {
    const focused = candidates.filter((a) => a.countryFocus?.includes(countryCode));
    if (focused.length > 0 && Math.random() < 0.78) {
      candidates = focused;
    }
  }
  if (candidates.length === 0) {
    candidates = SOCIAL_ACCOUNTS.filter((a) => !usedIds.has(a.id));
  }
  const picked = pickRandom(candidates);
  usedIds.add(picked.id);
  return picked;
}

interface MatchSignals {
  won: boolean;
  draw: boolean;
  lost: boolean;
  goalDiff: number;
  isSuperHatTrick: boolean; // 4+ goals
  isHatTrick: boolean; // 3 goals
  isBrace: boolean; // 2 goals
  isLateWinner: boolean; // won + player goal >= 85'
  lastPlayerGoalMin: number;
  isWinningGoal: boolean;
  isPurePlaymaker: boolean; // 0 goals, 1+ assists
  isPlaymakerMasterclass: boolean; // 0 goals, 2+ assists
  isSuperstarRating: boolean; // 8.5+
  isSolidStar: boolean; // 7.8+
  isSevereSlump: boolean; // < 6.0
  isPoorForm: boolean; // < 6.4 or bad loss < 6.8
  didNotPlay: boolean;
  hasRedCard: boolean;
  hasYellowCard: boolean;
  isGk: boolean;
  cleanSheet: boolean;
  isEuropeanLeague: boolean;
  league: League;
  seasonGoals: number;
}

function analyzeMatchSignals(save: CareerSave, match: MatchResult, ctx?: SocialPressContext): MatchSignals {
  const club = getClubById(match.clubId);
  const opp = getClubById(match.opponentId);
  const league = getLeagueById(save.contract.leagueId);
  const won = match.teamScore > match.opponentScore;
  const draw = match.teamScore === match.opponentScore;
  const lost = match.teamScore < match.opponentScore;
  const goalDiff = match.teamScore - match.opponentScore;

  const playerGoalEvents = match.events.filter((e) => e.type === 'GOAL' && e.isPlayerHighlight);
  const oppGoalEvents = match.events.filter(
    (e) =>
      (e.type === 'CHANCE' || e.type === 'GOAL') &&
      !e.isPlayerHighlight &&
      (e.teamSide === 'opp' || e.teamId === opp.id || e.text.includes(opp.name))
  );
  const lastPlayerGoalMin =
    playerGoalEvents.length > 0 ? playerGoalEvents[playerGoalEvents.length - 1].minute : -1;
  const lastOppGoalMin =
    oppGoalEvents.length > 0 ? oppGoalEvents[oppGoalEvents.length - 1].minute : -1;

  const isWinningGoal =
    won &&
    match.playerGoals > 0 &&
    (goalDiff === 1 || match.playerGoals >= match.teamScore || lastPlayerGoalMin >= lastOppGoalMin);
  const isLateWinner = won && match.playerGoals > 0 && lastPlayerGoalMin >= 85 && isWinningGoal;

  const hasUserRedEvent = match.events.some((ev) =>
    isUserPlayerRedCardEvent(ev, save.player.name)
  );
  const hasAnyRedEvent = match.events.some(
    (ev) => ev.cardType === 'red' || ev.text.includes('ใบแดง')
  );
  const hasRedCard =
    hasUserRedEvent ||
    (!hasAnyRedEvent && Boolean(ctx?.hasRedCard ?? match.hasRedCard));
  const hasYellowCard = match.events.some(
    (ev) =>
      ev.type === 'YELLOW' &&
      ev.isPlayerHighlight &&
      ev.cardType !== 'red' &&
      !ev.text.includes('ใบแดง')
  );

  return {
    won,
    draw,
    lost,
    goalDiff,
    isSuperHatTrick: match.playerGoals >= 4,
    isHatTrick: match.playerGoals === 3,
    isBrace: match.playerGoals === 2,
    isLateWinner,
    lastPlayerGoalMin,
    isWinningGoal,
    isPurePlaymaker: match.playerGoals === 0 && match.playerAssists >= 1,
    isPlaymakerMasterclass: match.playerGoals === 0 && match.playerAssists >= 2,
    isSuperstarRating: match.rating >= 8.5,
    isSolidStar: match.rating >= 7.8,
    isSevereSlump: match.rating > 0 && match.rating < 6.0,
    isPoorForm: match.rating > 0 && (match.rating < 6.4 || (lost && goalDiff <= -2 && match.rating < 6.8)),
    didNotPlay: match.rating === 0,
    hasRedCard,
    hasYellowCard,
    isGk: save.player.primaryPos === 'GK',
    cleanSheet: match.opponentScore === 0,
    isEuropeanLeague: league.continent === 'Europe',
    league,
    seasonGoals: save.player.seasonGoals + match.playerGoals,
  };
}

export function buildPostMatchSocialFeed(
  save: CareerSave,
  match: MatchResult,
  ctx?: SocialPressContext
): PostMatchSocialPost[] {
  const { player } = save;
  const club = getClubById(match.clubId);
  const opp = getClubById(match.opponentId);
  const country = getCountryByCode(player.nationalityCode);
  const sig = analyzeMatchSignals(save, match, ctx);

  const isInternational = Boolean(ctx?.isInternational ?? match.isInternational);
  const isEuropeanCup = Boolean(ctx?.isEuropeanCup ?? match.isEuropeanCup);
  const isDerby = Boolean(ctx?.isDerby ?? match.isDerby);
  const compName =
    ctx?.competitionLabel ??
    (isInternational
      ? `ทีมชาติ${country.nameTh}`
      : isEuropeanCup
      ? 'ฟุตบอลถ้วยยุโรป'
      : sig.league.name);

  const scoreText = `${club.shortCode} ${match.teamScore}-${match.opponentScore} ${opp.shortCode}`;
  const fullScore = `${club.name} ${match.teamScore}-${match.opponentScore} ${opp.name}`;
  const ratingStr = match.rating.toFixed(1);

  const repScale = Math.max(1, Math.round((player.reputation ?? 40) / 18));
  const stageMult = isInternational ? 4.2 : isEuropeanCup ? 3.5 : isDerby ? 2.5 : sig.isSuperHatTrick ? 3.0 : 1;
  const randJitter = 0.85 + Math.random() * 0.45;
  const baseLikes = Math.round((160 + Math.floor(Math.random() * 280)) * repScale * stageMult * randJitter);
  const makeStats = (boost: number) => ({
    likes: Math.max(25, Math.round(baseLikes * boost)),
    reposts: Math.max(6, Math.round(baseLikes * boost * (0.18 + Math.random() * 0.14))),
  });

  const timePool = shuffleCopy(['2 นาทีที่แล้ว', '5 นาทีที่แล้ว', '9 นาทีที่แล้ว', '14 นาทีที่แล้ว', '19 นาทีที่แล้ว']);
  const usedAccountIds = new Set<string>();
  const posts: PostMatchSocialPost[] = [];

  const pushPost = (
    acc: SocialAccountEntry,
    sentiment: SocialPostSentiment,
    text: string,
    boost: number,
    overrideBadge?: SocialRoleBadge
  ) => {
    posts.push({
      id: `soc_${match.season}_${match.week}_${posts.length}_${Math.floor(Math.random() * 100000)}`,
      authorName: acc.authorName,
      handle: acc.handle,
      roleBadge: overrideBadge ?? acc.roleBadge,
      isMedia: acc.isMedia,
      verified: acc.verified,
      sentiment,
      text,
      ...makeStats(boost),
      timeAgo: timePool[posts.length % timePool.length],
    });
  };

  // --- CASE 1: DID NOT PLAY (INJURED OR BENCHED) ---
  if (sig.didNotPlay) {
    const mediaAcc = pickAccount(sig.isEuropeanLeague ? 'euro_media' : 'media_insider', usedAccountIds, sig.league.countryCode);
    const fanAcc = pickAccount(sig.isEuropeanLeague ? 'euro_local' : 'meme_fan', usedAccountIds, sig.league.countryCode);

    const mediaTemplates = player.injuryWeeks > 0
      ? [
          `อัปเดตอาการบาดเจ็บหลังเกม ${scoreText}: ${player.name} ยังต้องพักรักษาตัวอีก ${player.injuryWeeks} สัปดาห์ แฟน ${club.shortCode} ลุ้นให้กลับมาทันช่วงสำคัญของ ${compName}`,
          `MEDICAL UPDATE | ${club.name} ยังไร้เงา ${player.name} ในเกมที่พบ ${opp.name} (${match.teamScore}-${match.opponentScore}) ทีมแพทย์ประเมินอาการวันต่อวัน`,
        ]
      : [
          `TEAM NEWS (${scoreText}): ${player.name} ไม่มีชื่อลงสนามแม้แต่นาทีเดียวในเกม ${compName} สื่อจับตาความสัมพันธ์กับกุนซือหลังจบแมตช์`,
          `${club.name} ตัดสินใจเก็บ ${player.name} ไว้ข้างสนามตลอด 90 นาทีในเกมกับ ${opp.name} (${match.teamScore}-${match.opponentScore})`,
        ];

    const fanTemplates = player.injuryWeeks > 0
      ? [
          `ขาด ${player.name} ไปเกมรุกฝืดลงเห็นได้ชัด หายเจ็บกลับมาไวๆ นะวัยรุ่น ห้องพยาบาลเปิดไฟรออยู่ ✌️`,
          `ส่งกำลังใจให้ ${player.name} ฟื้นตัวเต็มร้อย ไม่ต้องรีบลงถ้ายังไม่ฟิต ทีมยังต้องพึ่งนายยาวๆ`,
        ]
      : [
          `นั่งตบยุงข้างสนามครบ 90 นาทีเลยวันนี้... โค้ชคิดอะไรอยู่ถึงไม่ส่ง ${player.name} ลงมาเปลี่ยนเกม?!`,
          `เห็นชื่อ ${player.name} โดนดรอปแล้วปวดใจ เกมหน้าขอโอกาสให้เจ้าตัวลงมาปล่อยของบ้างเถอะ`,
        ];

    pushPost(mediaAcc, 'neutral', pickRandom(mediaTemplates), 0.9);
    pushPost(fanAcc, player.injuryWeeks > 0 ? 'praise' : 'neutral', pickRandom(fanTemplates), 1.0);
    return posts;
  }

  // --- CASE 2: RED CARD ---
  if (sig.hasRedCard) {
    const mediaAcc = pickAccount(sig.isEuropeanLeague ? 'euro_media' : 'media_insider', usedAccountIds, sig.league.countryCode);
    const fanAcc = pickAccount('meme_fan', usedAccountIds);
    const rivalAcc = buildOpponentRivalAccount(opp.name, opp.shortCode);

    const mediaLines = [
      `RED CARD DRAMA 🟥 | ใบแดงในเกม ${scoreText} ทำเอาแท็กติกของ ${club.name} พังทลาย เกมหน้าต้องปรับทัพกันวุ่นแน่นอน`,
      `จุดเปลี่ยนสุดช็อก! ใบแดงของ ${club.shortCode} เกมดวล ${opp.name} กลายเป็นประเด็นร้อนทั่วโลกโซเชียลหลังเกม ${compName}`,
      `วินัยในสนามคือราคาที่ต้องจ่าย! ${scoreText} เหลือ 10 คนจนรูปเกมเสียเปรียบเต็มประตู (เรตติ้ง ${player.name}: ${ratingStr})`,
    ];
    const fanLines = [
      `โอ๊ยยย ใบแดงจังหวะนั้นทำไมเข้าบอลโฉ่งฉ่างแบบนั้น! นั่งกุมขมับทั้งไทม์ไลน์แล้วตอนนี้ 🤦‍♂️`,
      `เสียทั้งเกมเสียทั้งอารมณ์! พอเหลือ 10 คนปุ๊บ ${opp.shortCode} เดินเกมบุกใส่ยับ ${player.name} ต้องรีบตั้งสติเลย`,
      `อารมณ์ร่วมมันดีนะ แต่โดนใบแดงแบบนี้เพื่อนที่เหลือวิ่งกันขาลากเลย นัดหน้าห้ามพลาดซ้ำสองเด็ดขาด`,
    ];
    const rivalLines = sig.won
      ? [
          `เหลือ 10 คนยังเอาชนะทีมเราได้อีก... ${opp.shortCode} เล่นกันยังไงเนี่ยวันนี้ ยอมใจความเหนียวของ ${club.shortCode} จริงๆ`,
          `เกือบจะตีเสมอได้แล้วแท้ๆ แต่อย่าเข้าบอลโหดแบบนี้อีกนะ เดี๋ยวกรรมการไม่ปรานีอีก`,
        ]
      : [
          `ขอบคุณสำหรับใบแดงครับ! พอ ${club.shortCode} เหลือ 10 คน ทีมเราก็เล่นสบายเลยวันนี้ 😎`,
          `แพ้เพราะคุมอารมณ์ไม่อยู่เองนะ เกมหน้าถ้าเจอกันอีกจะรอดูว่าจะครบ 11 คนจนจบเกมไหม 555`,
        ];

    pushPost(mediaAcc, 'critical', pickRandom(mediaLines), 1.45);
    pushPost(fanAcc, 'critical', pickRandom(fanLines), 1.15);
    pushPost(rivalAcc, sig.won ? 'neutral' : 'critical', pickRandom(rivalLines), 1.05);
    return posts;
  }

  // --- CASE 3: SUPER HAT-TRICK (4-5+ GOALS) OR DOMINANT BLOWOUT WIN (3-4+ GOAL DIFF) ---
  if (
    sig.isSuperHatTrick ||
    (sig.won && sig.goalDiff >= 4 && match.playerGoals >= 2) ||
    (!sig.isHatTrick &&
      sig.won &&
      sig.goalDiff >= 3 &&
      (match.playerGoals >= 2 || (match.playerGoals + match.playerAssists >= 2 && sig.isSolidStar)))
  ) {
    const mediaAcc = pickAccount('media_insider', usedAccountIds);
    const memeAcc = pickAccount('meme_fan', usedAccountIds);
    const statsAcc = pickAccount(sig.isEuropeanLeague ? 'euro_local' : 'stats_tactics', usedAccountIds, sig.league.countryCode);
    const rivalAcc = buildOpponentRivalAccount(opp.name, opp.shortCode);

    const mediaLines = sig.isSuperHatTrick
      ? [
          `UNREAL NIGHT 🔥⚽ | ${player.name} กดคนเดียว ${match.playerGoals} ประตู พา ${club.name} ถล่ม ${opp.name} ${match.teamScore}-${match.opponentScore}! เอเยนต์เตรียมรับสายสโมสรยักษ์ใหญ่ได้เลย`,
          `BREAKING PERFORMANCE: ${player.name} ยิง ${match.playerGoals} ลูกในเกมเดียว (${scoreText}) ขึ้นแท่นดาวซัลโวร้อนแรงที่สุดของ ${compName} สัปดาห์นี้!`,
          `เอากลับบ้านทั้งลูกบอลทั้งใจแฟน! ${player.name} ซัด ${match.playerGoals} ประตู เรตติ้ง ${ratingStr} ฟอร์มแบบนี้สโมสรต้องรีบต่อสัญญาเพิ่มค่าเหนื่อยด่วน!`,
        ]
      : [
          `TOTAL DOMINATION! ${fullScore} | ${club.name} ยิงสลุตไม่ไว้หน้า ${player.name} ยิง ${match.playerGoals} จ่าย ${match.playerAssists} (เรต ${ratingStr}) แนวรับ ${opp.shortCode} แตกกระเจิง`,
          `ถล่มยับระดับประวัติศาสตร์! ${scoreText} เกมนี้ ${player.name} เล่นเหมือนเปิดสูตรโกง กองหลัง ${opp.name} วิ่งตามไม่ทันแม้แต่เงา`,
        ];

    const memeLines = sig.isSuperHatTrick
      ? [
          `ยิงคนเดียว ${match.playerGoals} ลูก กะไม่ให้กองหลัง ${opp.shortCode} มีงานทำเลยใช่มั้ย 😂 เอาลูกบอลกลับบ้านไปนอนกอดเลยลูกพี่ ${player.name}!`,
          `บอร์ดบริหารครับ รีบเอาปากกากับสัญญาใหม่มาเซ็นให้ ${player.name} เดี๋ยวนี้เลย ก่อนทีมใหญ่มาฉกไป! ยิง ${match.playerGoals} ประตูโหดเกิ๊นนน 🔥`,
          `สงสารผู้รักษาประตู ${opp.shortCode} จับใจ วันนี้เจอ ${player.name} สับไก ${match.playerGoals} เม็ด ก้มเก็บลูกบอลจนปวดหลังหมดแล้ว 💀`,
        ]
      : [
          `สกอร์ ${match.teamScore}-${match.opponentScore} นึกว่าแข่งฟุตซอล! ${club.shortCode} บุกขยี้ไม่เกรงใจเจ้าบ้านเลย สงสารโกล ${opp.shortCode} จริงๆ 😂`,
          `${player.name} เล่นอะไรเนี่ยยย เกมนี้ ${scoreText} โหดเหมือนโกรธใครมา ฟอร์มแบบนี้บอร์ดต้องขึ้นค่าเหนื่อยให้ด่วน!`,
        ];

    const euroOrStatsLines = sig.isEuropeanLeague
      ? [
          `Absolute madness in ${sig.league.name}! ${player.name} tore ${opp.shortCode} apart (${match.playerGoals}G ${match.playerAssists}A, ${ratingStr} rating). Best player on the pitch by miles! 👏`,
          `Every touch from ${player.name} turned into danger today. ${scoreText} — the local supporters can't stop chanting their name!`,
        ]
      : [
          `METRICS OVERLOAD 📊 | ${player.name}: ${match.playerGoals}G · ${match.playerAssists}A · Rating ${ratingStr} ค่า xG ทะลุกราฟในเกม ${scoreText}`,
          `OPTABALL ALERT: ${player.name} มีส่วนร่วมกับประตูโดยตรง ${match.playerGoals + match.playerAssists} ลูกในเกมเดียว ช่วย ${club.shortCode} ถล่มยับ ${match.teamScore}-${match.opponentScore}`,
        ];

    const rivalLines = [
      `ลบเกมนี้ทิ้งจากความทรงจำได้ไหม... โดน ${player.name} ยิงจนกองหลัง ${opp.shortCode} ยืนงงเป็นกรวยซ้อมเลย 😵`,
      `สกอร์ ${match.teamScore}-${match.opponentScore} มันเกินไปไหมพี่ชาย โกลทีมเราแทบจะลาออกหลังจบเกมแล้ว 😭`,
    ];

    pushPost(mediaAcc, 'hype', pickRandom(mediaLines), 2.3);
    pushPost(memeAcc, 'hype', pickRandom(memeLines), 2.0);
    pushPost(statsAcc, 'praise', pickRandom(euroOrStatsLines), 1.75);
    pushPost(rivalAcc, 'neutral', pickRandom(rivalLines), 1.35);
    return posts;
  }

  // --- CASE 4: HAT-TRICK (3 GOALS) ---
  if (sig.isHatTrick) {
    const mediaAcc = pickAccount(sig.isEuropeanLeague ? 'euro_media' : 'media_insider', usedAccountIds, sig.league.countryCode);
    const memeAcc = pickAccount('meme_fan', usedAccountIds);
    const statsAcc = pickAccount('stats_tactics', usedAccountIds);

    const mediaLines = [
      `HAT-TRICK HERO! ⚽⚽⚽ ${player.name} กด 3 ประตูสุดคม พา ${club.name} ปิดบัญชี ${opp.name} (${scoreText}) เรตติ้ง ${ratingStr}`,
      `จำชื่อนี้ไว้ให้ดี! ${player.name} ซัดแฮตทริกในเกม ${compName} ต่อหน้าแฟนบอลนับหมื่น พิสูจน์ชัดว่ากำลังอยู่ในจุดพีกของอาชีพ`,
      `แฮตทริกที่แฟนบอล ${club.shortCode} จะพูดถึงไปอีกนาน! ${player.name} จบสกอร์ 3 ลูก 3 สไตล์ในเกม ${scoreText}`,
    ];
    const memeLines = [
      `ขอลายเซ็นเพื่อนร่วมทีมลงบนลูกบอลได้เลย! แฮตทริกของ ${player.name} ทำเอากองหลัง ${opp.shortCode} มึนตึ้บทั้งแผง 🔥`,
      `โค้ชทีมชาติ${country.nameTh}ต้องลุกจากโซฟาแล้วมั้ง! ${player.name} กดแฮตทริกโชว์ต่อหน้าต่อตาแบบนี้ ตัวจริงทีมชาติต้องมาแล้ว! 🇹🇭⚡`,
      `ใครยังไม่ขึ้นรถไฟขบวนไฮป์ ${player.name} รีบขึ้นมาเลย! ซัด 3 ลูกใส่ ${opp.name} แบบไม่ไว้หน้า ฟอร์มโคตรเดือด!`,
    ];
    const statsLines = [
      `MATCH BALL REPORT 📊 | ${player.name} ยิง 3 ประตูจากโอกาสจะแจ้ง เปลี่ยนเกม ${scoreText} ให้เป็นวันโชว์เดี่ยวแบบสมบูรณ์แบบ (เรต ${ratingStr})`,
      `การหาพื้นที่ในกรอบเขตโทษของ ${player.name} เกมนี้ระดับ 10/10 — แฮตทริกช่วยขยับยอดรวมซีซันนี้เป็น ${sig.seasonGoals} ประตูแล้ว`,
    ];

    pushPost(mediaAcc, 'hype', pickRandom(mediaLines), 2.1);
    pushPost(memeAcc, 'hype', pickRandom(memeLines), 1.9, 'แฟนคลับทีมชาติ');
    pushPost(statsAcc, 'praise', pickRandom(statsLines), 1.55);
    return posts;
  }

  // --- CASE 5: LATE / STOPPAGE-TIME WINNER (85'+) ---
  if (sig.isLateWinner) {
    const fanAcc = pickAccount('meme_fan', usedAccountIds);
    const mediaAcc = pickAccount(sig.isEuropeanLeague ? 'euro_media' : 'media_insider', usedAccountIds, sig.league.countryCode);
    const thirdAcc = sig.isEuropeanLeague
      ? pickAccount('euro_local', usedAccountIds, sig.league.countryCode)
      : buildOpponentRivalAccount(opp.name, opp.shortCode);

    const fanLines = [
      `นาทีที่ ${sig.lastPlayerGoalMin}'!! ประตูชัยนาทีบาปของ ${player.name} ทำเอาคนดูทั้งบ้านแทบตกเก้าอี้! หัวใจจะวายแล้วโว้ยยย 🤯🔥`,
      `เสียงเฮนาที ${sig.lastPlayerGoalMin}' น่าจะดังทะลุออกไปนอกสเตเดียม! ${player.name} คือคนที่เกิดมาเพื่อชั่วโมงแห่งความกดดันจริงๆ`,
      `เกือบจะแบ่งแต้มอยู่แล้วเชียว แต่ ${player.name} ไม่ยอม! ยิงปิดกล่องนาที ${sig.lastPlayerGoalMin}' คว้า 3 แต้มแบบสุดดราม่า ${scoreText}!`,
    ];
    const mediaLines = [
      `CLUTCH AT ${sig.lastPlayerGoalMin}'! ⚡ ${player.name} ซัดประตูชัยช่วงท้ายเกมพา ${club.name} เฉือน ${opp.name} ${match.teamScore}-${match.opponentScore} สุดระทึก`,
      `LATE DRAMA IN ${compName.toUpperCase()}: ประตูนาที ${sig.lastPlayerGoalMin}' ของ ${player.name} ส่งแฟน ${club.shortCode} ขึ้นสวรรค์ทันทีหลังนกหวีดจบ`,
    ];
    const thirdLines = sig.isEuropeanLeague
      ? [
          `SCENES AT THE ${sig.lastPlayerGoalMin}TH MINUTE! ${player.name} just broke ${opp.shortCode} hearts! Unbelievable composure under pressure!`,
          `That ${sig.lastPlayerGoalMin}' winner from ${player.name} is why we love ${sig.league.name}. Pure electricity in the stands!`,
        ]
      : [
          `โดนยิงนาที ${sig.lastPlayerGoalMin}' แบบนี้มันเจ็บจี๊ดเข้ากระดูกเลย... เกมรับ ${opp.shortCode} เผลอแค่วินาทีเดียวโดน ${player.name} ลงโทษทันที 😩`,
          `จะจบเกมอยู่แล้วแท้ๆ ทำไมปล่อย ${player.name} หลุดไปยิงนาที ${sig.lastPlayerGoalMin}' ได้! ช็อคทั้งแฟนบอลทีมเยือน`,
        ];

    pushPost(fanAcc, 'hype', pickRandom(fanLines), 2.1);
    pushPost(mediaAcc, 'praise', pickRandom(mediaLines), 1.85);
    pushPost(thirdAcc, sig.isEuropeanLeague ? 'hype' : 'neutral', pickRandom(thirdLines), 1.5);
    return posts;
  }

  // --- CASE 6: SUPERSTAR RATING (8.5+), WINNING GOAL, OR STRONG MULTI-CONTRIBUTION WIN ---
  if (
    sig.isSuperstarRating ||
    sig.isWinningGoal ||
    (sig.won && sig.isSolidStar && (match.playerGoals >= 1 || match.playerAssists >= 1))
  ) {
    const mediaAcc = pickAccount(sig.isEuropeanLeague ? 'euro_media' : 'media_insider', usedAccountIds, sig.league.countryCode);
    const fanAcc = pickAccount('meme_fan', usedAccountIds);
    const thirdAcc = sig.isEuropeanLeague
      ? pickAccount('euro_local', usedAccountIds, sig.league.countryCode)
      : pickAccount('stats_tactics', usedAccountIds);

    const headlinePerf = sig.isBrace
      ? `เหมา ${match.playerGoals} ประตูสุดเฉียบ`
      : sig.isWinningGoal && sig.goalDiff <= 2
      ? `ซัดประตูชัยตัดสินเกม`
      : sig.won && match.playerGoals >= 1 && sig.goalDiff >= 3
      ? `ยิงช่วยทีมถล่มขาด ${scoreText}`
      : match.playerGoals >= 1
      ? `ทำประตูสำคัญช่วยทีม`
      : `โชว์ฟอร์มระดับมาสเตอร์คลาส เรตติ้ง ${ratingStr}`;

    const ntFanLines = isInternational
      ? [
          `เดอะแบกทีมชาติ${country.nameTh}ตัวจริงเสียงจริง! ${player.name} ${headlinePerf} เกม ${scoreText} เสียงเชียร์ก้องทั้งประเทศ!`,
          `สวมเสื้อทีมชาติทีไรไม่เคยทำให้ผิดหวัง! ${player.name} ระเบิดฟอร์มเรต ${ratingStr} แบกเกมบุก ${country.nameTh} จน ${opp.shortCode} เอาไม่อยู่`,
        ]
      : [
          `โค้ชทีมชาติ${country.nameTh}ครับ ดูไฮไลต์เกมนี้ด่วน! ${player.name} ${headlinePerf} (${scoreText}) ฟอร์มระดับนี้ต้องติดธงตัวจริงแล้วไหม!`,
          `ฟอร์ม ${ratingStr} ของ ${player.name} วันนี้มันระดับทีมชาติชัดๆ! ทั้งความนิ่ง จังหวะตัดสินใจ และความมุ่งมั่น เหนือกว่าทุกคนในสนาม`,
          `แฟนบอลทั้งประเทศกำลังพูดถึง ${player.name} หลังโชว์ฟอร์ม ${headlinePerf} ในเกมกับ ${opp.name} — อนาคตไกลแน่นอน!`,
        ];

    const mediaLines = [
      `STAR OF THE MATCH ⭐ | ${player.name} (${scoreText}): ยิง ${match.playerGoals} จ่าย ${match.playerAssists} · เรตติ้ง ${ratingStr}${match.motm ? ' · MOTM' : ''} คุมจังหวะเกมใน${compName}ได้เบ็ดเสร็จ`,
      `สายตาแมวมองจับจ้องไม่วางตา! ${player.name} โชว์คลาสเหนือระดับในเกม ${fullScore} ยกระดับเกมของ ${club.shortCode} ขึ้นอีกขั้น`,
      `${isDerby ? 'ฮีโร่ศึกดาร์บี้! ' : isEuropeanCup ? 'คืนมหัศจรรย์ยุโรป! ' : ''}${player.name} ระเบิดฟอร์ม ${ratingStr} พา ${club.name} เก็บผลงานสุดประทับใจ`,
    ];

    const thirdLines = sig.isEuropeanLeague
      ? [
          `${player.name} is simply unplayable when in this mood (${ratingStr} rating vs ${opp.shortCode}). Top class display in ${sig.league.name}!`,
          `Standout performance from ${player.name} tonight — every pass and run pulled ${opp.shortCode} out of shape.`,
        ]
      : [
          `TACTICAL SUMMARY 📊 | ${player.name} มีอัตราความแม่นยำในการตัดสินใจเกมรุกสูงโดดเด่น (เรต ${ratingStr}) เป็นกุญแจสำคัญพา ${club.shortCode} เหนือกว่า ${opp.shortCode}`,
          `ตัวเลขยืนยันชัด: ${player.name} สร้างอันตรายในแดนสุดท้ายต่อเนื่อง เกม ${scoreText} แนวรับคู่แข่งรับมือแทบไม่ไหว`,
        ];

    pushPost(fanAcc, 'hype', pickRandom(ntFanLines), 1.95, isInternational ? 'แฟนคลับทีมชาติ' : fanAcc.roleBadge);
    pushPost(mediaAcc, 'praise', pickRandom(mediaLines), 1.7);
    pushPost(thirdAcc, 'praise', pickRandom(thirdLines), 1.45);
    return posts;
  }

  // --- CASE 7: PLAYMAKER MASTERCLASS (NO GOALS, HIGH ASSISTS) ---
  if (sig.isPlaymakerMasterclass || (sig.isPurePlaymaker && match.rating >= 7.2)) {
    const statsAcc = pickAccount('stats_tactics', usedAccountIds);
    const fanAcc = pickAccount(sig.isEuropeanLeague ? 'euro_local' : 'meme_fan', usedAccountIds, sig.league.countryCode);
    const mediaAcc = pickAccount('media_insider', usedAccountIds);

    const statsLines = [
      `PLAYMAKER VISION 🎯 | แม้ ${player.name} จะไม่มีชื่อบนสกอร์บอร์ดวันนี้ แต่จัดไป ${match.playerAssists} แอสซิสต์ พร้อมจ่ายทะลุช่องฉีกแนวรับ ${opp.shortCode} กระจุย (เรต ${ratingStr})`,
      `xA ทะลุเพดาน! ${player.name} ทำหน้าที่จอมทัพป้อนบอลให้เพื่อนในเกม ${scoreText} กวาด ${match.playerAssists} แอสซิสต์ แบบสุดเนียนตา`,
    ];
    const fanLines = sig.isEuropeanLeague
      ? [
          `Who needs goals when you pass like that?! ${match.playerAssists} assists from ${player.name} — pure vision and composure on the ball!`,
          `${player.name} put it on a plate for the strikers all night (${match.playerAssists}A). Proper playmaker shift!`,
        ]
      : [
          `ไม่ต้องยิงเองก็เป็นเดอะแบกได้! ${player.name} แอสซิสต์ไป ${match.playerAssists} ลูกแต่ละจังหวะจ่ายเหมือนมีตาหลัง เสิร์ฟพานทองให้เพื่อนยิงชัดๆ 😍`,
          `กองหน้าทีมเราต้องเลี้ยงข้าว ${player.name} แล้วมั้งวันนี้ จ่ายบอลถวายพานขนาดนั้น (${match.playerAssists} แอสซิสต์) เรตติ้ง ${ratingStr} สุดจัด!`,
        ];
    const mediaLines = [
      `CREATOR IN CHIEF | เกม ${fullScore} ถูกขับเคลื่อนด้วยจินตนาการของ ${player.name} (${match.playerAssists} แอสซิสต์) ที่เชื่อมเกมจากกลางสู่หน้าได้อย่างไหลลื่น`,
      `สถิติชี้ชัดว่าโอกาสสำคัญส่วนใหญ่ของ ${club.shortCode} วันนี้ล้วนผ่านเท้าของ ${player.name} แทบทั้งสิ้น`,
    ];

    pushPost(statsAcc, 'praise', pickRandom(statsLines), 1.55);
    pushPost(fanAcc, 'praise', pickRandom(fanLines), 1.45);
    pushPost(mediaAcc, sig.won ? 'praise' : 'neutral', pickRandom(mediaLines), 1.25);
    return posts;
  }

  // --- CASE 8: POOR FORM / SEVERE SLUMP / YELLOW CARD TEMPER ---
  if (sig.isSevereSlump || sig.isPoorForm) {
    const fanAcc = pickAccount('meme_fan', usedAccountIds);
    const statsAcc = pickAccount('stats_tactics', usedAccountIds);
    const rivalOrLocalAcc = sig.isEuropeanLeague
      ? pickAccount('euro_local', usedAccountIds, sig.league.countryCode)
      : buildOpponentRivalAccount(opp.name, opp.shortCode);

    const fanLines = sig.isSevereSlump
      ? [
          `มีใครเห็น ${player.name} ในสนามวันนี้บ้างครับ? เรตติ้ง ${ratingStr} เหมือนลงไปเดินเล่นจริงๆ นัดหน้าขอความมุ่งมั่นมากกว่านี้หน่อย!`,
          `ฟอร์มตกน่าใจหายมาก ${player.name} (${ratingStr}) เสียบอลง่าย จังหวะสำคัญก็พลาด${sig.hasYellowCard ? ' แถมยังโดนใบเหลืองอีก' : ''} ต้องรีบเรียกสติกลับมาด่วน`,
          `เกม ${scoreText} คือวันที่ ${player.name} คงอยากลืมให้เร็วที่สุด เล่นไม่ออกเลยตลอดเกม หวังว่าโค้ชจะช่วยปลุกไฟกลับมาได้`,
        ]
      : [
          `วันนี้ ${player.name} ยังไม่เข้าฟอร์มเก่ง (เรต ${ratingStr}) ขาดความเฉียบคมในพื้นที่สุดท้าย${sig.hasYellowCard ? ' บวกกับใบเหลืองที่ทำให้เล่นเกร็ง' : ''}`,
          `ฟอร์มหลุดนิดหน่อยในเกมกับ ${opp.name} (${scoreText}) แต่นักเตะทุกคนมีวันไม่เป็นใจ สัปดาห์หน้าซ้อมหนักแล้วกลับมาแก้ตัวนะ`,
        ];

    const statsLines = [
      `TACTICAL BREAKDOWN 📉 | ${opp.name} อ่านทาง ${player.name} ขาดในเกม ${scoreText} ปิดพื้นที่ฮาล์ฟสเปซจนทำอะไรไม่ถนัด (เรตติ้ง ${ratingStr})`,
      `ตัวเลขเกมรุกลดลงชัดในวันนี้: ${player.name} มีส่วนร่วมกับเกมน้อยกว่าค่าเฉลี่ยฤดูกาล และต้องปรับการเคลื่อนที่รับบอลในเกมหน้า`,
    ];

    const thirdLines = sig.isEuropeanLeague
      ? [
          `Rough shift for ${player.name} tonight (${ratingStr}). Looks a bit fatigued out there — needs a strong response next week.`,
          `${opp.shortCode} kept ${player.name} completely quiet in ${scoreText}. Tough afternoon at the office.`,
        ]
      : sig.lost
      ? [
          `วันนี้แนวรับ ${opp.shortCode} เก็บ ${player.name} ใส่กระเป๋าสนิทเลย! เล่นไม่ออกทั้งเกมแบบนี้ 3 แต้มขอกลับบ้านนะครับ 😂`,
          `นึกว่า ${player.name} จะน่ากลัวกว่านี้ วันนี้เจอระบบทีมของ ${opp.name} เข้าไปเงียบกริบเลย`,
        ]
      : [
          `รอดตัวไปนะ ${club.shortCode} แต่วันนี้ ${player.name} เล่นต่ำกว่ามาตรฐานจริงๆ นัดหน้าถ้าฟอร์มยังแบบนี้ระวังเสียแต้มแน่`,
        ];

    pushPost(fanAcc, 'critical', pickRandom(fanLines), 1.3);
    pushPost(statsAcc, 'critical', pickRandom(statsLines), 1.15);
    pushPost(rivalOrLocalAcc, sig.lost ? 'critical' : 'neutral', pickRandom(thirdLines), 1.0);
    return posts;
  }

  // --- CASE 9: BALANCED / SOLID WIN / DRAW / NARROW LOSS / GK CLEAN SHEET ---
  const leadAcc = pickAccount(
    sig.isEuropeanLeague ? 'euro_media' : Math.random() < 0.5 ? 'media_insider' : 'stats_tactics',
    usedAccountIds,
    sig.league.countryCode
  );
  const fanAcc = pickAccount('meme_fan', usedAccountIds);
  const thirdAcc =
    sig.isEuropeanLeague && Math.random() < 0.65
      ? pickAccount('euro_local', usedAccountIds, sig.league.countryCode)
      : Math.random() < 0.4
      ? buildOpponentRivalAccount(opp.name, opp.shortCode)
      : pickAccount('stats_tactics', usedAccountIds);

  const contribText =
    match.playerGoals > 0 && match.playerAssists > 0
      ? `ยิง ${match.playerGoals} จ่าย ${match.playerAssists}`
      : match.playerGoals > 0
      ? `ยิง ${match.playerGoals} ประตู`
      : match.playerAssists > 0
      ? `จัด ${match.playerAssists} แอสซิสต์`
      : sig.isGk && sig.cleanSheet
      ? `เก็บคลีนชีตเหนียวหนึบ`
      : `เล่นมีวินัยช่วยเกมตลอด 90 นาที`;

  const leadLines = sig.won
    ? [
        `${fullScore} (${scoreText}) | ${player.name} ${contribText} ปิดเกมด้วยเรตติ้ง ${ratingStr} ช่วย ${club.shortCode} เก็บผลการแข่งขันตามเป้าใน${compName}`,
        `FULL-TIME REPORT: ${club.name} เดินหน้าคว้าชัยเหนือ ${opp.name} (${match.teamScore}-${match.opponentScore}) โดย ${player.name} รักษามาตรฐานที่เรตติ้ง ${ratingStr}`,
      ]
    : sig.draw
    ? [
        `แบ่งแต้มสุดสูสี ${scoreText} ใน${compName} | ${player.name} ${contribText} (เรต ${ratingStr}) ทั้งสองทีมสู้กันอย่างสนุกตลอด 90 นาที`,
        `DRAW AT FULL-TIME: ${club.name} เสมอ ${opp.name} ${match.teamScore}-${match.opponentScore} เกมนี้ ${player.name} ทำผลงาน ${contribText} ช่วยประคองทีมเก็บ 1 แต้ม`,
      ]
    : [
        `${club.name} พ่าย ${opp.name} หวุดหวิด (${scoreText}) แม้ ${player.name} จะ${contribText} (เรต ${ratingStr}) แต่ยังไม่เพียงพอจะพลิกเกมได้`,
        `FULL-TIME (${scoreText}): ความพ่ายแพ้ที่น่าเสียดายของ ${club.shortCode} เกมนี้ ${player.name} พยายามปั้นเกมเต็มที่แล้ว (เรต ${ratingStr})`,
      ];

  const fanLines =
    sig.isGk && sig.cleanSheet
      ? [
          `เซฟแต่ละลูกแทบกราบ! คลีนชีตเกม ${scoreText} ต้องยกเครดิตให้ ${player.name} แบบเต็มร้อย มือกาวของแท้ 🧤🔥`,
          `เหมือนมีกำแพงเหล็กขวางหน้าโกล! ${player.name} เก็บคลีนชีตเหนือ ${opp.shortCode} อุ่นใจสุดๆ เวลาเห็นเจ้าตัวเฝ้าเสา`,
        ]
      : sig.hasYellowCard
      ? [
          `เกมนี้ ${player.name} ${contribText} ถือว่าโอเคเลย ติดแค่โดนใบเหลืองเตือนสติไปหนึ่งใบ นัดหน้าเข้าบอลระวังขึ้นอีกนิดนะ`,
          `เล่นดุดันเกินร้อยเลยวันนี้ (${scoreText}) ได้ใบเหลืองติดมือมาด้วย ระวังสะสมครบโควตาโดนแบนล่ะ!`,
        ]
      : sig.isSolidStar && !isInternational
      ? [
          `รักษามาตรฐานเรต ${ratingStr} ได้สม่ำเสมอแบบนี้ ทีมชาติ${country.nameTh}ต้องส่งแมวมองมาเช็กฟอร์ม ${player.name} บ่อยขึ้นแน่ๆ 👏`,
          `เล่นฉลาดและนิ่งขึ้นทุกสัปดาห์! ${player.name} ${contribText} (เรต ${ratingStr}) กลายเป็นตัวหลักที่ขาดไม่ได้ของ ${club.shortCode}`,
        ]
      : sig.won
      ? [
          `3 แต้มสำคัญ! ${player.name} ${contribText} เล่นตามแท็กติกเป๊ะ คืนนี้แฟน ${club.shortCode} นอนหลับสบาย 😴⚽`,
          `ชนะ ${opp.name} ได้แบบนี้โมเมนตัมกำลังมา! ${player.name} (เรต ${ratingStr}) มีส่วนร่วมกับเกมดีมาก รักษาฟอร์มนี้ไว้นะ`,
        ]
      : sig.draw
      ? [
          `1 แต้มเกมเยือน/เกมยากถือว่าไม่เสียหาย (${scoreText}) แต่แอบเสียดายจังหวะน่าได้ประตู นัดหน้าขอ 3 แต้มเต็ม!`,
          `เสมอ ${opp.shortCode} แบบสูสีเลยวันนี้ ${player.name} ${contribText} ถือว่าสอบผ่านเลยทีเดียว`,
        ]
      : [
          `แพ้เกมนี้เจ็บใจนิดหน่อย แต่เห็นความตั้งใจของ ${player.name} (เรต ${ratingStr}) แล้วเชื่อว่านัดหน้าจะกลับมาได้!`,
          `สู้กันต่อไปครับ ยังมีโปรแกรมอีกหลายนัด พักฟื้นร่างกายแล้วลุยใหม่!`,
        ];

  const thirdLines =
    thirdAcc.roleBadge === 'แฟนบอลท้องถิ่นยุโรป'
      ? [
          `Solid display by ${player.name} in ${scoreText} (${ratingStr}). Growing into ${sig.league.name} week by week.`,
          `Good shift from ${player.name} today — tactical discipline made the difference against ${opp.shortCode}.`,
        ]
      : thirdAcc.roleBadge === 'แฟนบอลคู่แข่ง'
      ? sig.won
        ? [
            `ยอมรับเลยว่าเกมนี้ ${club.shortCode} คมกว่า (${scoreText}) โดยเฉพาะ ${player.name} ที่ป่วนแนวรับทีมเราตลอดเกม`,
            `เสียดายแทน ${opp.shortCode} จริงๆ แต่วันนี้ต้องชม ${player.name} ว่าเล่นฉลาดเอาเรื่อง`,
          ]
        : [
            `เกมหน้าเจอกันใหม่รับรองไม่ง่ายแบบนี้แน่ ${club.shortCode}! วันนี้ ${opp.shortCode} สู้ได้สมศักดิ์ศรีมาก`,
            `แชร์แต้ม/เก็บชัยเหนือ ${club.shortCode} ได้สะใจสุดๆ เกมสู้กันมันส์มาก!`,
          ]
      : [
          `TACTICAL NOTE 📊 | ${player.name} แสดงให้เห็นพัฒนาการเรื่องการยืนตำแหน่งและการเชื่อมเกมในระบบของ ${club.name} (เรต ${ratingStr})`,
          `HEATMAP CHECK: ${player.name} มีความขยันทั้งจังหวะเพรสซิ่งและเกมเปลี่ยนรับเป็นรุกในแมตช์ ${scoreText}`,
        ];

  pushPost(leadAcc, sig.won ? 'praise' : sig.draw ? 'neutral' : 'critical', pickRandom(leadLines), 1.2);
  pushPost(
    fanAcc,
    sig.won || sig.isSolidStar ? 'praise' : sig.draw ? 'neutral' : 'neutral',
    pickRandom(fanLines),
    1.1,
    sig.isSolidStar && !isInternational && !sig.hasYellowCard ? 'แฟนคลับทีมชาติ' : fanAcc.roleBadge
  );
  pushPost(thirdAcc, sig.won ? 'praise' : 'neutral', pickRandom(thirdLines), 0.95);

  return posts;
}

// ============================================================================
// 16+ DIVERSE SITUATIONAL POST-MATCH JOURNALIST QUESTIONS (BIG MATCH & STORY)
// ============================================================================

interface ReporterOutlet {
  reporterName: string;
  outletName: string;
}

const REPORTERS_THAI: ReporterOutlet[] = [
  { reporterName: 'คุณณัฐพล สายสนาม', outletName: 'PitchZone Live Press' },
  { reporterName: 'คุณวิชญ์ กีฬาโลก', outletName: 'World Football Desk' },
  { reporterName: 'คุณกฤตภาส สตูดิโอสด', outletName: 'Prime Matchday Press' },
  { reporterName: 'คุณปิยะพงษ์ ไมค์สนาม', outletName: 'Mixed Zone Thailand' },
  { reporterName: 'คุณธนกร ข่าวฟุตบอล', outletName: 'Matchday Inside TV' },
  { reporterName: 'คุณชนินทร์ วิเคราะห์เกม', outletName: 'Tactical Press Room' },
];

const REPORTERS_EURO: ReporterOutlet[] = [
  { reporterName: 'James Holloway', outletName: 'EuroSport Mixed Zone' },
  { reporterName: 'Marco Rossi', outletName: 'Continental Football TV' },
  { reporterName: 'Lucas Fernández', outletName: 'Iberia Matchday Live' },
  { reporterName: 'Lukas Weber', outletName: 'BundesPress Studio' },
];

function formatPressEffectHint(opt: {
  teammateDelta: number;
  reputationDelta: number;
  moraleDelta: number;
  managerDelta?: number;
  boardDelta?: number;
  fatigueDelta?: number;
  addsNextMatchPressure?: boolean;
  addsNextMatchBenchRisk?: boolean;
}): string {
  const parts: string[] = [];
  if (opt.reputationDelta !== 0) parts.push(`ชื่อเสียง ${opt.reputationDelta > 0 ? '+' : ''}${opt.reputationDelta}`);
  if (opt.moraleDelta !== 0) parts.push(`ขวัญ ${opt.moraleDelta > 0 ? '+' : ''}${opt.moraleDelta}%`);
  if (opt.teammateDelta !== 0) parts.push(`เพื่อน ${opt.teammateDelta > 0 ? '+' : ''}${opt.teammateDelta}`);
  if (opt.managerDelta) parts.push(`ผจก. ${opt.managerDelta > 0 ? '+' : ''}${opt.managerDelta}`);
  if (opt.boardDelta) parts.push(`บอร์ด ${opt.boardDelta > 0 ? '+' : ''}${opt.boardDelta}`);
  if (opt.fatigueDelta) parts.push(`ล้า ${opt.fatigueDelta > 0 ? '+' : ''}${opt.fatigueDelta}%`);
  if (opt.addsNextMatchPressure) parts.push('กดดันนัดหน้า +');
  if (opt.addsNextMatchBenchRisk) parts.push('เสี่ยงโดนดรอปสำรอง!');
  return parts.join(' · ') || 'สมดุล';
}

interface PressOptionStats {
  teammateDelta: number;
  reputationDelta: number;
  moraleDelta: number;
  managerDelta: number;
  boardDelta: number;
  fatigueDelta: number;
  addsNextMatchPressure: boolean;
  addsNextMatchBenchRisk: boolean;
}

export function buildBigMatchPressQuestion(
  save: CareerSave,
  match: MatchResult,
  ctx?: SocialPressContext
): BigMatchPressQuestion | null {
  if (match.rating === 0) return null;

  const sig = analyzeMatchSignals(save, match, ctx);
  const club = getClubById(match.clubId);
  const opp = getClubById(match.opponentId);
  const clubRank = ctx?.clubRank ?? 0;
  const totalTeams = ctx?.totalTeams ?? 20;
  const isLateSeason = save.week >= Math.round(save.totalWeeksInSeason * 0.6);

  const isInternational = Boolean(ctx?.isInternational ?? match.isInternational);
  const isEuropeanCup = Boolean(ctx?.isEuropeanCup ?? match.isEuropeanCup);
  const isDerby = Boolean(ctx?.isDerby ?? match.isDerby);
  const isBigMatch = Boolean(ctx?.isBigMatch);
  const isGoalBlitz =
    match.playerGoals >= 2 ||
    (sig.won && (sig.goalDiff >= 4 || (sig.goalDiff >= 3 && sig.isSolidStar)));
  const isDominantWin =
    sig.won && (match.playerGoals >= 2 || (sig.goalDiff >= 3 && sig.isSolidStar) || sig.isSuperstarRating);
  const isTransferRumor = Boolean(ctx?.rumorClubName);
  const isNextDerby = Boolean(ctx?.isNextMatchDerby && ctx?.nextDerbyOpponentName);
  const isTitleRace = isLateSeason && clubRank > 0 && clubRank <= 3;
  const isRelegation = isLateSeason && totalTeams >= 12 && clubRank >= totalTeams - 3;
  const isPressureResponse = Boolean(match.hadNextMatchPressure);
  const isPlaymaker = match.playerAssists >= 2;
  const isGkWall = sig.isGk && sig.cleanSheet && match.rating >= 7.7;

  let triggerReason: BigMatchPressTrigger | null = null;
  let triggerBadgeLabel = 'บิ๊กแมตช์สำคัญ';

  if (sig.hasRedCard) {
    triggerReason = 'DISCIPLINE_CRISIS';
    triggerBadgeLabel = 'ดราม่าใบแดงหลังเกม';
  } else if (sig.isSevereSlump) {
    triggerReason = 'POOR_PERFORMANCE';
    triggerBadgeLabel = `ฟอร์มต่ำกว่ามาตรฐาน (${match.rating.toFixed(1)})`;
  } else if (sig.isSuperHatTrick || sig.isHatTrick) {
    triggerReason = 'HAT_TRICK';
    triggerBadgeLabel = sig.isSuperHatTrick
      ? `ซูเปอร์แฮตทริก (${match.playerGoals} ประตู)`
      : 'แฮตทริกฮีโร่ (3 ประตู)';
  } else if (sig.isLateWinner) {
    triggerReason = 'LATE_WINNER';
    triggerBadgeLabel = `ประตูชัยนาทีบาป (${sig.lastPlayerGoalMin}')`;
  } else if (isInternational) {
    triggerReason = 'NATIONAL';
    triggerBadgeLabel = sig.lost
      ? 'ความพ่ายแพ้ศึกทีมชาติ'
      : isDominantWin && match.playerGoals >= 2
      ? `ฟอร์มร้อนแรงทีมชาติ (${match.playerGoals} ประตู)`
      : isDominantWin
      ? 'ชัยชนะสุดหรูศึกทีมชาติ'
      : 'ศึกทีมชาติ';
  } else if (isEuropeanCup) {
    triggerReason = 'EUROPEAN';
    triggerBadgeLabel = sig.lost
      ? 'พ่ายแพ้เวทียุโรป'
      : isDominantWin && match.playerGoals >= 2
      ? `ถล่มเวทียุโรป (${match.playerGoals} ประตู)`
      : isDominantWin
      ? 'ฟอร์มเด่นเวทียุโรป'
      : 'ฟุตบอลถ้วยยุโรป';
  } else if (isDerby) {
    triggerReason = 'DERBY';
    triggerBadgeLabel = sig.lost
      ? 'พ่ายศึกดาร์บี้แมตช์'
      : isDominantWin && match.playerGoals >= 2
      ? `ฮีโร่ดาร์บี้แมตช์ (${match.playerGoals} ประตู)`
      : isDominantWin
      ? 'ชัยชนะขาดลอยศึกดาร์บี้'
      : 'ศึกดาร์บี้แมตช์';
  } else if (sig.lost) {
    triggerReason = 'LOSS_PRESSURE';
    triggerBadgeLabel = sig.goalDiff <= -2 ? 'ความพ่ายแพ้ยับเยิน' : 'กดดันหนักหลังพ่ายแพ้';
  } else if (isPressureResponse) {
    triggerReason = 'PRESSURE_RESPONSE';
    triggerBadgeLabel = 'บทพิสูจน์หลังท้าทายสื่อ';
  } else if (isGoalBlitz) {
    triggerReason = 'GOAL_BLITZ';
    triggerBadgeLabel = match.playerGoals >= 2 ? `ฟอร์มยิงประตูสุดร้อนแรง (${match.playerGoals}G)` : 'ชัยชนะถล่มทลาย';
  } else if (isNextDerby) {
    triggerReason = 'NEXT_DERBY';
    triggerBadgeLabel = 'โหมโรงดาร์บี้นัดหน้า';
  } else if (isTransferRumor && Math.random() < 0.72) {
    triggerReason = 'TRANSFER_RUMOR';
    triggerBadgeLabel = 'กระแสข่าวตลาดซื้อขาย';
  } else if (isTitleRace && Math.random() < 0.7) {
    triggerReason = 'TITLE_RACE';
    triggerBadgeLabel = `โค้งสุดท้ายลุ้นแชมป์ (#${clubRank})`;
  } else if (isRelegation && Math.random() < 0.7) {
    triggerReason = 'RELEGATION';
    triggerBadgeLabel = `ศึกหนีตกชั้น (#${clubRank})`;
  } else if (isPlaymaker) {
    triggerReason = 'PLAYMAKER';
    triggerBadgeLabel = `จอมทัพ ${match.playerAssists} แอสซิสต์`;
  } else if (isGkWall) {
    triggerReason = 'GK_WALL';
    triggerBadgeLabel = 'กำแพงเหล็กคลีนชีต';
  } else if (isBigMatch) {
    triggerReason = 'BIG_MATCH';
    triggerBadgeLabel = 'บิ๊กแมตช์สำคัญ';
  }

  if (!triggerReason) return null;

  const repPool = sig.isEuropeanLeague || isEuropeanCup ? [...REPORTERS_EURO, ...REPORTERS_THAI.slice(0, 2)] : REPORTERS_THAI;
  const rep = pickRandom(repPool);
  const stageName = ctx?.competitionLabel ?? match.spotlightTitle ?? club.name;
  const scoreStr = `${club.name} ${match.teamScore}-${match.opponentScore} ${opp.name}`;
  const ratingStr = match.rating.toFixed(1);
  const isNegativeMatch = sig.lost || sig.isSevereSlump || sig.hasRedCard;

  let question = '';
  let humbleQuote = '';
  let confidentQuote = '';
  let profQuote = '';

  // Strict balanced trade-off defaults across ALL cases (slow grind: +1 to +2 max)
  let humbleStats: PressOptionStats = isNegativeMatch
    ? {
        teammateDelta: 1,
        reputationDelta: -1,
        moraleDelta: -2,
        managerDelta: 2,
        boardDelta: 0,
        fatigueDelta: 0,
        addsNextMatchPressure: false,
        addsNextMatchBenchRisk: false,
      }
    : {
        teammateDelta: 2,
        reputationDelta: -1,
        moraleDelta: 0,
        managerDelta: 1,
        boardDelta: 0,
        fatigueDelta: 0,
        addsNextMatchPressure: false,
        addsNextMatchBenchRisk: false,
      };

  let confidentStats: PressOptionStats = isNegativeMatch
    ? {
        teammateDelta: -3,
        reputationDelta: 1,
        moraleDelta: 1,
        managerDelta: -2,
        boardDelta: 0,
        fatigueDelta: 0,
        addsNextMatchPressure: true,
        addsNextMatchBenchRisk: false,
      }
    : {
        teammateDelta: -2,
        reputationDelta: 2,
        moraleDelta: 1,
        managerDelta: -2,
        boardDelta: 0,
        fatigueDelta: 0,
        addsNextMatchPressure: true,
        addsNextMatchBenchRisk: false,
      };

  let profStats: PressOptionStats = {
    teammateDelta: 0,
    reputationDelta: 2,
    moraleDelta: isNegativeMatch ? 0 : 1,
    managerDelta: -4,
    boardDelta: isNegativeMatch ? -1 : 0,
    fatigueDelta: 0,
    addsNextMatchPressure: false,
    addsNextMatchBenchRisk: true,
  };

  let humbleStyle = isNegativeMatch
    ? 'ยอมรับผิด · รักษาใจโค้ชและทีม'
    : 'ถ่อมตัว · ยกเครดิตให้ทีม';
  let confidentStyle = isNegativeMatch
    ? 'แก้ตัว · ปกป้องชื่อเสียงตัวเอง'
    : 'มั่นใจ · ยกผลงานตัวเอง';
  let profStyle = isNegativeMatch
    ? 'พาดพิงแท็กติก / วิจารณ์ผู้ตัดสิน'
    : 'วิจารณ์แท็กติก / ชี้จังหวะกรรมการ';

  let humbleResp = isNegativeMatch
    ? 'คุณยอมรับความรับผิดชอบเพื่อลดแรงปะทะในห้องแต่งตัว โค้ชและเพื่อนพอใจขึ้นแม้ขวัญกำลังใจและความเด่นในสื่อจะลดลง'
    : 'เพื่อนร่วมทีมและโค้ชชื่นชมความถ่อมตัวของคุณ แต่สื่อมองว่าคุณตอบเพลย์เซฟเกินไปทำให้ความโดดเด่นส่วนตัวลดลงเล็กน้อย';
  let confidentResp = isNegativeMatch
    ? 'คำพูดปกป้องตัวเองช่วยพยุงภาพลักษณ์ในสื่อได้บ้าง แต่เพื่อนร่วมทีมไม่พอใจที่เหมือนโยนความผิด และโค้ชมองว่าขาดสปิริต'
    : 'คำประกาศสุดมั่นใจเรียกกระแสฮือฮาและเพิ่มชื่อเสียงทันที แต่เพื่อนร่วมทีมหมั่นไส้และโค้ชไม่ปลื้มกับอีโก้ของคุณ';
  let profResp =
    'แฟนบอลสะใจที่เห็นคุณกล้าพูดความจริงตรงๆ จนชื่อเสียงพุ่งขึ้น แต่ผู้จัดการทีมไม่พอใจอย่างหนักที่ถูกพาดพิงออกสื่อ และคุณเสี่ยงโดนดรอปเป็นตัวสำรองในนัดถัดไป!';

  switch (triggerReason) {
    case 'POOR_PERFORMANCE': {
      question = pickRandom([
        `เรตติ้ง ${ratingStr} ในเกม ${scoreStr} ถือว่าต่ำกว่ามาตรฐานของคุณมาก สื่อและแฟนบอลตั้งคำถามว่าเกิดอะไรขึ้นกับฟอร์มของคุณวันนี้?`,
        `${save.player.name}! วันนี้คุณแทบหายไปจากเกม (เรตติ้ง ${ratingStr}) และทีมจบด้วยผล ${scoreStr} คุณจะชี้แจงฟอร์มน่าผิดหวังนี้อย่างไร?`,
      ]);
      humbleQuote = `วันนี้ผมเล่นแย่เองครับ ขอรับผิดชอบเต็มๆ และขอโทษโค้ชกับเพื่อนร่วมทีม ผมจะก้มหน้าซ้อมหนักกว่าเดิมแน่นอน`;
      confidentQuote = `ฟอร์มแค่เกมเดียววัดฝีเท้าทั้งฤดูกาลไม่ได้ จังหวะบอลวันนี้ไม่เข้าทางผมเอง แต่มาตรฐานของผมยังอยู่ระดับท็อปเสมอ`;
      profQuote = `ระบบเกมวันนี้ไม่เอื้อให้ผมได้บอลในพื้นที่ถนัดเลย แถมผู้ตัดสินปล่อยเกมหนักเกินจนจังหวะของทีมเสียหมด`;
      humbleStats = {
        teammateDelta: 1,
        reputationDelta: -1,
        moraleDelta: -2,
        managerDelta: 2,
        boardDelta: 0,
        fatigueDelta: 0,
        addsNextMatchPressure: false,
        addsNextMatchBenchRisk: false,
      };
      confidentStats = {
        teammateDelta: -3,
        reputationDelta: 1,
        moraleDelta: 0,
        managerDelta: -2,
        boardDelta: 0,
        fatigueDelta: 0,
        addsNextMatchPressure: true,
        addsNextMatchBenchRisk: false,
      };
      profStats = {
        teammateDelta: -1,
        reputationDelta: 2,
        moraleDelta: 0,
        managerDelta: -4,
        boardDelta: -1,
        fatigueDelta: 0,
        addsNextMatchPressure: false,
        addsNextMatchBenchRisk: true,
      };
      break;
    }

    case 'LOSS_PRESSURE': {
      question = pickRandom([
        `ความพ่ายแพ้ ${scoreStr} ทำให้แฟนบอลผิดหวังอย่างหนัก หลังจบเกม (เรตติ้ง ${ratingStr}) คุณคิดว่าเป็นความผิดพลาดของนักเตะในสนามหรือแท็กติกกันแน่?`,
        `${club.name} พลาดท่าแพ้ ${opp.name} ไปแบบเจ็บแสบ เสียงโห่จากอัฒจันทร์เริ่มดังขึ้นแล้ว คุณอยากพูดอะไรเพื่อรับผิดชอบกับผลงานนี้?`,
      ]);
      humbleQuote = `เราแพ้เพราะเล่นไม่ได้ตามที่ซ้อมกันไว้จริงๆ ผมเองก็มีส่วนต้องรับผิดชอบเต็มๆ ต้องขอโทษโค้ช เพื่อน และแฟนบอลทุกคน`;
      confidentQuote = `ผมวิ่งสู้สุดตัวแล้วในส่วนของผม แต่ฟุตบอลเล่น 11 คน ถ้าจังหวะประสานงานของทีมไม่คมพอก็ยากจะชนะเกมแบบนี้`;
      profQuote = `แท็กติกของเราวันนี้เปิดพื้นที่ให้ ${opp.name} มากเกินไป แถมจังหวะสำคัญกรรมการก็เป่าเข้าข้างคู่แข่งอย่างน่ากังขา`;
      humbleStats = {
        teammateDelta: 1,
        reputationDelta: -1,
        moraleDelta: -2,
        managerDelta: 2,
        boardDelta: 0,
        fatigueDelta: 0,
        addsNextMatchPressure: false,
        addsNextMatchBenchRisk: false,
      };
      confidentStats = {
        teammateDelta: -3,
        reputationDelta: 1,
        moraleDelta: 1,
        managerDelta: -2,
        boardDelta: 0,
        fatigueDelta: 0,
        addsNextMatchPressure: true,
        addsNextMatchBenchRisk: false,
      };
      profStats = {
        teammateDelta: 0,
        reputationDelta: 2,
        moraleDelta: 0,
        managerDelta: -4,
        boardDelta: -1,
        fatigueDelta: 0,
        addsNextMatchPressure: false,
        addsNextMatchBenchRisk: true,
      };
      break;
    }

    case 'DISCIPLINE_CRISIS': {
      question = `เหตุการณ์ใบแดงในเกม ${scoreStr} ทำให้ทีมเสียเปรียบอย่างหนัก หลังเกมคุณรู้สึกอย่างไรกับวินัยในสนามและเสียงวิจารณ์ที่ถาโถมเข้ามา?`;
      humbleQuote = `ผมเสียใจและขอรับผิดชอบต่อใบแดงนี้ทั้งหมดครับ ขอโทษโค้ช เพื่อนร่วมทีม และแฟนบอล ผมจะไม่ให้เกิดเรื่องแบบนี้อีก`;
      confidentQuote = `จังหวะนั้นผมแค่เล่นด้วยใจนักสู้เพื่อปกป้องทีม เสียงวิจารณ์แรงเกินจริงไปมาก และผมจะกลับมาโชว์ฟอร์มกลบเสียงนกเสียงกาในนัดหน้า`;
      profQuote = `ผู้ตัดสินชักใบแดงง่ายเกินไปทั้งที่ฝั่ง ${opp.name} ก็เล่นนอกเกมใส่เราตลอด มาตรฐานการตัดสินวันนี้แย่มากจริงๆ`;
      humbleStats = {
        teammateDelta: 1,
        reputationDelta: -1,
        moraleDelta: -2,
        managerDelta: 2,
        boardDelta: 0,
        fatigueDelta: 0,
        addsNextMatchPressure: false,
        addsNextMatchBenchRisk: false,
      };
      confidentStats = {
        teammateDelta: -3,
        reputationDelta: 1,
        moraleDelta: 0,
        managerDelta: -3,
        boardDelta: -1,
        fatigueDelta: 0,
        addsNextMatchPressure: true,
        addsNextMatchBenchRisk: false,
      };
      profStats = {
        teammateDelta: 0,
        reputationDelta: 2,
        moraleDelta: 0,
        managerDelta: -4,
        boardDelta: -1,
        fatigueDelta: 0,
        addsNextMatchPressure: false,
        addsNextMatchBenchRisk: true,
      };
      break;
    }

    case 'HAT_TRICK': {
      question = pickRandom([
        `${save.player.name}! คุณเพิ่งระเบิดฟอร์มซัดคนเดียว ${match.playerGoals} ประตูในเกม ${scoreStr} คุณมองว่าชัยชนะวันนี้มาจากอะไร?`,
        `ลูกบอลแมตช์นี้เป็นของคุณแล้วหลังกด ${match.playerGoals} ประตูใส่ ${opp.name} อะไรคือเบื้องหลังความคมระดับปีศาจวันนี้?`,
      ]);
      humbleQuote = `ผมยิงได้เพราะเพื่อนทุกคนวิ่งเปิดทางและจ่ายบอลให้สวยๆ ชัยชนะวันนี้เป็นผลงานของทั้งทีม ${club.name} ครับ`;
      confidentQuote = `เมื่อผมจับจังหวะจบสกอร์ได้แล้ว ก็ไม่มีใครหยุดผมอยู่! วันนี้เกมรุกไหลลื่นเพราะความเฉียบคมของผมล้วนๆ`;
      profQuote = `ดีใจที่ยิงได้ 3 ลูก แต่บอกตรงๆ ว่าแท็กติกช่วงครึ่งหลังเราผ่อนเกมรับลึกเกินไป แถมกรรมการปล่อยให้คู่แข่งเสียบหนักไม่สมควรเลย`;
      humbleStats = { teammateDelta: 2, reputationDelta: -1, moraleDelta: 1, managerDelta: 1, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 2, moraleDelta: 1, managerDelta: -2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: true, addsNextMatchBenchRisk: false };
      profStats = { teammateDelta: 0, reputationDelta: 2, moraleDelta: 1, managerDelta: -4, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: true };
      break;
    }

    case 'LATE_WINNER': {
      question = pickRandom([
        `ประตูชัยในนาทีที่ ${sig.lastPlayerGoalMin}' ของคุณทำเอาแฟน ${club.shortCode} เฮลั่นสนาม! คุณมองจังหวะตัดสินเกมวันนี้อย่างไร?`,
        `ช่วงเวลา ${sig.lastPlayerGoalMin}' แบบนี้มีนักเตะไม่กี่คนที่กล้าตัดสินเกม คุณคิดอย่างไรกับจังหวะปิดบัญชีเหนือ ${opp.name}?`,
      ]);
      humbleQuote = `ต้องขอบคุณเพื่อนที่ยังไม่ยอมแพ้และช่วยกันกดดันจนวินาทีสุดท้าย ผมแค่โชคดีที่อยู่ถูกที่ถูกเวลาครับ`;
      confidentQuote = `นาทีตัดสินเกมแบบนี้แหละเวทีของผม! ยิ่งกดดันเท่าไหร่ เพื่อนก็รู้ว่าส่งบอลมาที่ผมแล้วเกมจบแน่นอน`;
      profQuote = `เราไม่ควรต้องมาลุ้นเหนื่อยจนนาที ${sig.lastPlayerGoalMin}' เลย แผนการเปลี่ยนตัวและแท็กติกครึ่งหลังของเราเกือบทำแต้มหลุดมือ`;
      humbleStats = { teammateDelta: 2, reputationDelta: -1, moraleDelta: 1, managerDelta: 1, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 2, moraleDelta: 1, managerDelta: -2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: true, addsNextMatchBenchRisk: false };
      profStats = { teammateDelta: 0, reputationDelta: 2, moraleDelta: 1, managerDelta: -4, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: true };
      break;
    }

    case 'GOAL_BLITZ': {
      question =
        match.playerGoals >= 2
          ? pickRandom([
              `${save.player.name}! คุณเพิ่งซัดไป ${match.playerGoals} ประตู (เรตติ้ง ${ratingStr}) พาทีมปิดเกม ${scoreStr} ได้อย่างเฉียบขาด อะไรทำให้เกมรุกวันนี้ลงตัวขนาดนี้?`,
              `ฟอร์มระดับพระเอกของสนาม (${match.playerGoals}G · เรตติ้ง ${ratingStr}) ในชัยชนะ ${scoreStr}! คุณมองมาตรฐานของตัวเองตอนนี้เป็นอย่างไร?`,
            ])
          : pickRandom([
              `เกมรุกวันนี้ดุดันมาก (${scoreStr}) คุณมีส่วนร่วมกับการเจาะแนวรับ ${opp.name} อย่างต่อเนื่อง รู้สึกอย่างไรกับฟอร์มตอนนี้?`,
              `${save.player.name} คุณทำเอาแฟนบอล ${club.shortCode} สะใจสุดๆ หลังเกม ${scoreStr} (เรตติ้ง ${ratingStr}) คุณมองมาตรฐานของตัวเองตอนนี้เป็นอย่างไร?`,
            ]);
      humbleQuote = `จังหวะเกมรุกไหลลื่นเพราะแท็กติกโค้ชและการเคลื่อนที่ของเพื่อนทุกคน ผมดีใจที่ได้เป็นฟันเฟืองช่วยทีมครับ`;
      confidentQuote = `พอผมเข้าฝักแล้วไม่มีกองหลังคนไหนในลีกเอาผมอยู่หรอก วันนี้ผมแบกเกมรุกของทีมไว้คนเดียวแบบชัดเจน`;
      profQuote = `ยิงได้เยอะก็จริง แต่หลายจังหวะผู้ตัดสินยังเป่าตัดฟาวล์แปลกๆ และถ้าโค้ชเปิดเกมรุกเร็วกว่านี้เราคงยิงขาดกว่านี้อีก`;
      humbleStats = { teammateDelta: 2, reputationDelta: -1, moraleDelta: 1, managerDelta: 1, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 2, moraleDelta: 1, managerDelta: -2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: true, addsNextMatchBenchRisk: false };
      profStats = { teammateDelta: 0, reputationDelta: 2, moraleDelta: 0, managerDelta: -4, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: true };
      break;
    }

    case 'TRANSFER_RUMOR': {
      const targetClub = ctx?.rumorClubName ?? 'สโมสรยักษ์ใหญ่';
      question = pickRandom([
        `ช่วงนี้มีข่าวเชื่อมโยงคุณกับ ${targetClub} อย่างหนัก หลังจบเกมกับ ${opp.name} (${ratingStr}) คุณอยากชี้แจงอนาคตตัวเองอย่างไร?`,
        `แมวมองของ ${targetClub} เข้ามาเช็กฟอร์มคุณในเกมนี้ด้วย! ข่าวลือย้ายทีมมีผลต่อความสัมพันธ์ในสโมสรตอนนี้ไหม?`,
      ]);
      humbleStyle = 'ยืนยันความภักดี · ลดกระแสข่าวลือ';
      confidentStyle = 'เปิดกว้าง · ย้ำฝีเท้าระดับท็อป';
      profStyle = 'วิจารณ์สโมสร · ทวงความทะเยอทะยาน';
      humbleQuote = `ตอนนี้หัวใจของผมอยู่ที่ ${club.name} เต็มร้อย ข่าวลือก็คือข่าวลือ ผมแค่อยากช่วยเพื่อนร่วมทีมสร้างผลงานที่นี่`;
      confidentQuote = `การที่ทีมอย่าง ${targetClub} ตามจีบแสดงว่าฝีเท้าผมเกินระดับทีมเดิมไปแล้ว ฟุตบอลอะไรก็เกิดขึ้นได้เมื่อมีข้อเสนอที่คู่ควร`;
      profQuote = `ถ้าสโมสรยังใช้แท็กติกแบบไม่กล้าเสี่ยงและไม่ยกระดับทีมให้ลุ้นแชมป์จริงจัง นักเตะทุกคนก็ย่อมต้องมองหาความท้าทายใหม่ครับ`;
      humbleStats = { teammateDelta: 2, reputationDelta: -1, moraleDelta: 0, managerDelta: 2, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 2, moraleDelta: 1, managerDelta: -2, boardDelta: -2, fatigueDelta: 0, addsNextMatchPressure: true, addsNextMatchBenchRisk: false };
      profStats = { teammateDelta: 0, reputationDelta: 2, moraleDelta: 0, managerDelta: -4, boardDelta: -2, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: true };
      humbleResp = 'ความภักดีช่วยซื้อใจโค้ชและบอร์ดบริหาร (+2 ผจก., +1 บอร์ด) แม้แฟนบอลสายข่าวตลาดจะมองว่ากระแสเงียบลง (-1 ชื่อเสียง)';
      confidentResp = 'พาดหัวข่าวตลาดซื้อขายเดือดทันที (+2 ชื่อเสียง) แต่เพื่อนร่วมทีม โค้ช และบอร์ดต่างไม่พอใจท่าทีของคุณ';
      break;
    }

    case 'NEXT_DERBY': {
      const nextOpp = ctx?.nextDerbyOpponentName ?? 'คู่ปรับร่วมเมือง';
      question = pickRandom([
        `สัปดาห์หน้า ${club.name} มีคิวดวลศึกดาร์บี้แมตช์กับ ${nextOpp}! หลังผ่านเกมวันนี้ (${scoreStr}) คุณมองโอกาสของทีมอย่างไร?`,
        `แฟนบอลเริ่มนับถอยหลังสู่ศึกใหญ่กับ ${nextOpp} ในนัดหน้าแล้ว คุณอยากฝากข้อความอะไรก่อนถึงเกมแห่งศักดิ์ศรี?`,
      ]);
      humbleStyle = 'ให้เกียรติคู่แข่ง · รวมใจห้องแต่งตัว';
      confidentStyle = 'ประกาศกร้าว · ข่มขวัญคู่แข่ง';
      profStyle = 'วิจารณ์ความพร้อม · กดดันแผนการเล่นโค้ช';
      humbleQuote = `${nextOpp} แข็งแกร่งเสมอ เกมดาร์บี้วัดกันที่ความสามัคคีของทุกคนในทีม ${club.name} ไม่ใช่แค่คนใดคนหนึ่ง`;
      confidentQuote = `เกมหน้าเตรียมดูผมเล่นงานแนวรับ ${nextOpp} ได้เลย ถ้าบอลมาถึงเท้าผมเมื่อไหร่ พวกเขาไม่มีทางรอดแน่!`;
      profQuote = `ถ้าสัปดาห์หน้าเรายังจัดแท็กติกรับลึกและช้าเหมือนวันนี้ มีหวังโดน ${nextOpp} เล่นงานแน่ โค้ชต้องกล้าปรับแผนได้แล้ว`;
      humbleStats = { teammateDelta: 2, reputationDelta: -1, moraleDelta: 0, managerDelta: 1, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 2, moraleDelta: 1, managerDelta: -2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: true, addsNextMatchBenchRisk: false };
      profStats = { teammateDelta: 0, reputationDelta: 2, moraleDelta: 0, managerDelta: -4, boardDelta: -1, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: true };
      break;
    }

    case 'TITLE_RACE': {
      question = pickRandom([
        `${club.name} กำลังรั้งอันดับ ${clubRank} ในโค้งสุดท้ายลุ้นแชมป์ หลังเกม ${scoreStr} คุณรับมือกับแรงกดดันนี้อย่างไร?`,
        `เส้นทางสู่แชมป์ ${sig.league.name} เดือดถึงขีดสุด! จากผลงานวันนี้คุณเชื่อมั่นแค่ไหนว่าทีมจะเข้าป้ายคว้าแชมป์?`,
      ]);
      humbleQuote = `เรามองทีละนัดและไม่ประมาทใครเลย สิ่งสำคัญคือทุกคนในห้องแต่งตัวต้องช่วยกันอุดรอยรั่วจนจบฤดูกาล`;
      confidentQuote = `ความกดดันมีไว้สำหรับทีมที่ไม่กล้าฝันใหญ่! ช่วงลุ้นแชมป์แบบนี้แหละที่ผมจะเป็นตัวตัดสินพาทีมชูถ้วยเอง`;
      profQuote = `ถ้าอยากเป็นแชมป์จริงๆ เราจะมาเล่นเกมรับอุดแบบกลัวแพ้แบบนี้ไม่ได้ และผู้ตัดสินช่วงท้ายฤดูกาลก็ตัดสินค้านสายตาเกินไป`;
      humbleStats = { teammateDelta: 2, reputationDelta: -1, moraleDelta: 0, managerDelta: 1, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 2, moraleDelta: 1, managerDelta: -2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: true, addsNextMatchBenchRisk: false };
      profStats = { teammateDelta: 0, reputationDelta: 2, moraleDelta: 0, managerDelta: -4, boardDelta: -1, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: true };
      break;
    }

    case 'RELEGATION': {
      question = pickRandom([
        `สถานการณ์บนตาราง (${club.name} อันดับ ${clubRank}/${totalTeams}) ยังวิกฤต หลังจบเกม ${scoreStr} คุณมองความหวังในการหนีตกชั้นอย่างไร?`,
        `ทุกเกมจากนี้คือเดิมพันชีวิตของ ${club.name} ใน ${sig.league.name} คุณอยากส่งเสียงอะไรถึงทีมและแฟนบอล?`,
      ]);
      humbleQuote = `ไม่มีใครถอดใจครับ ในห้องแต่งตัวทุกคนพร้อมสู้สุดกำลังเพื่อช่วยกันพา ${club.name} รอดตกชั้นให้ได้`;
      confidentQuote = `ผมไม่เชื่อว่าทีมที่มีนักเตะอย่างผมจะตกชั้น นัดต่อไปผมจะแบกเกมรุกพาทีมโกยแต้มหนีโซนแดงให้ดูเอง`;
      profQuote = `สถานการณ์แบบนี้เรายังเล่นแท็กติกปอดแหกไม่ได้อีกแล้ว แถมกรรมการก็ชอบเป่าเสียเปรียบทีมเล็กตลอด ต้องพูดกันตรงๆ บ้าง`;
      humbleStats = { teammateDelta: 2, reputationDelta: -1, moraleDelta: -1, managerDelta: 2, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 1, moraleDelta: 1, managerDelta: -2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: true, addsNextMatchBenchRisk: false };
      profStats = { teammateDelta: 0, reputationDelta: 2, moraleDelta: 0, managerDelta: -4, boardDelta: -1, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: true };
      break;
    }

    case 'PRESSURE_RESPONSE': {
      question = match.rating >= 7.4
        ? `ก่อนเกมนี้สื่อจับตามองคุณหนักมากหลังคำท้าทายนัดก่อน แต่วันนี้คุณตอบกลับด้วยเรตติ้ง ${ratingStr}! รู้สึกสะใจหรือโล่งใจแค่ไหน?`
        : `หลังเคยส่งสารท้าทายคู่แข่งไว้ เกมนี้คุณเจอประกบติดจนจบที่เรตติ้ง ${ratingStr} คุณมองแรงกดดันจากคำพูดตัวเองอย่างไร?`;
      humbleQuote = `ผมพูดผิดพลาดไปบ้างเรื่องท้าทายก่อนเกม วันนี้ขอโฟกัสแค่การช่วยเพื่อนร่วมทีม ${club.name} ในสนามดีกว่าครับ`;
      confidentQuote = match.rating >= 7.4
        ? `ผมบอกแล้วว่าพูดจริงทำจริง! ต่อให้คู่แข่งส่งคนมาประกบสองคนก็เอาผมไม่อยู่ นัดหน้าก็เข้ามาเลย!`
        : `เกมเดียวตัดสินอะไรไม่ได้หรอก ยิ่งกดดันผมยิ่งมั่นใจว่าผมเหนือกว่ากองหลังทุกคนในลีก รอดูนัดหน้าได้เลย!`;
      profQuote = `การรับมือแรงกดดันจะง่ายกว่านี้ถ้าแท็กติกทีมเปิดเกมรุกช่วยสร้างพื้นที่ให้ผมมากกว่านี้ ไม่ใช่ปล่อยให้ผมสู้คนเดียวแดนบน`;
      break;
    }

    case 'PLAYMAKER': {
      question = pickRandom([
        `${match.playerAssists} แอสซิสต์ในเกมเดียว! วิชั่นการจ่ายบอลของคุณฉีกแนวรับ ${opp.name} ขาดกระจุย เบื้องหลังการปั้นเกมนี้มาจากไหน?`,
        `แม้เกมนี้ (${scoreStr}) คุณจะรับบทจอมทัพสร้างโอกาสให้เพื่อนถึง ${match.playerAssists} ประตู คุณมองบทบาทตัวเองอย่างไร?`,
      ]);
      humbleQuote = `ผมจ่ายให้สวยได้เพราะกองหน้าและปีกวิ่งทำทางกันฉลาดมาก เครดิตทั้งหมดต้องยกให้เพื่อนร่วมทีมครับ`;
      confidentQuote = `ผมเห็นช่องจ่ายบอลที่นักเตะทั่วไปมองไม่เห็น แค่เพื่อนวิ่งตามจังหวะผมทัน ประตูก็มาเสิร์ฟถึงเท้าเอง`;
      profQuote = `น่าเสียดายที่วันนี้ผมจ่ายสวยหลายลูกแต่จังหวะเข้าทำของระบบทีมยังช้าไป แถมกรรมการปล่อยให้ผมโดนเตะตัดเกมตลอด`;
      humbleStats = { teammateDelta: 2, reputationDelta: -1, moraleDelta: 0, managerDelta: 1, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 2, moraleDelta: 1, managerDelta: -2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: true, addsNextMatchBenchRisk: false };
      profStats = { teammateDelta: -1, reputationDelta: 2, moraleDelta: 1, managerDelta: -4, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: true };
      break;
    }

    case 'GK_WALL': {
      question = `คลีนชีตสุดเหนียวแน่น (เรตติ้ง ${ratingStr}) ในเกม ${scoreStr}! จังหวะเซฟสำคัญวันนี้ช่วยชีวิต ${club.name} ไว้หลายครั้ง คุณมองฟอร์มแนวรับวันนี้ยังไง?`;
      humbleQuote = `คลีนชีตเป็นผลงานของกองหลังและเพื่อนทุกคนที่ช่วยกันบล็อกลูกยิงครับ ผมแค่ทำหน้าที่ด่านสุดท้ายให้ดีที่สุด`;
      confidentQuote = `วันที่ผมยืนเฝ้าเสาด้วยสมาธิแบบนี้ ต่อให้ยิงเข้ามาอีกสิบลูกก็ผ่านมือผมไม่ได้หรอก!`;
      profQuote = `ผมต้องออกแรงเซฟเยอะขนาดนี้เพราะแนวรับและแท็กติกการเพรสซิ่งแดนกลางปล่อยคู่แข่งส่องง่ายเกินไป เกมหน้าต้องแก้ด่วน`;
      humbleStats = { teammateDelta: 2, reputationDelta: -1, moraleDelta: 1, managerDelta: 1, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 2, moraleDelta: 1, managerDelta: -2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: true, addsNextMatchBenchRisk: false };
      profStats = { teammateDelta: -1, reputationDelta: 2, moraleDelta: 0, managerDelta: -4, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false, addsNextMatchBenchRisk: true };
      break;
    }

    case 'NATIONAL': {
      question = sig.lost
        ? `ความพ่ายแพ้ในเสื้อทีมชาติ (${scoreStr} · เรตติ้ง ${ratingStr}) ทำให้แฟนบอลทั้งประเทศผิดหวังอย่างมาก คุณจะตอบคำถามเรื่องผลงานวันนี้ว่าอย่างไร?`
        : isDominantWin
        ? pickRandom([
            `ฟอร์มสุดร้อนแรงในเสื้อทีมชาติ! ${scoreStr} โดยคุณ${match.playerGoals >= 2 ? `เหมาคนเดียว ${match.playerGoals} ประตู` : 'คุมเกมรุกโดดเด่น'} (เรตติ้ง ${ratingStr}) รู้สึกอย่างไรกับการพาชาติคว้าชัยสวยงามใน ${stageName}?`,
            `แฟนบอลทั้งประเทศต่างยกนิ้วให้ผลงานเรตติ้ง ${ratingStr} ของคุณในชัยชนะ ${scoreStr} รายการ ${stageName}! อะไรคือจุดเปลี่ยนที่ทำให้ทีมชาติเล่นได้เหนือชั้นขนาดนี้?`,
          ])
        : pickRandom([
            `หลังจบเกมระดับทีมชาติในรายการ ${stageName} (${scoreStr}) คุณประเมินผลงานของตัวเองก่อนเกมสำคัญนัดต่อไปอย่างไร?`,
            `แฟนบอลทั้งประเทศจับตามองผลงานของคุณในเสื้อทีมชาติวันนี้ (เรตติ้ง ${ratingStr}) คุณรู้สึกอย่างไรกับบทบาทในทีม?`,
          ]);
      humbleQuote = sig.lost
        ? `วันนี้ผมและทีมเล่นไม่ดีพอจริงๆ ครับ ขอโทษแฟนบอลทั้งประเทศและโค้ช เราจะรับผิดชอบและเร่งปรับตัวให้เร็วที่สุด`
        : isDominantWin
        ? `การยิงประตูและคว้าชัยชนะให้ทีมชาติได้ขนาดนี้เป็นเพราะเพื่อนร่วมทีมทุกคนช่วยกันวิ่งและเปิดพื้นที่ให้ครับ ธงบนหน้าอกคือพลังใจสำคัญ`
        : `การรับใช้ชาติคือเกียรติยศสูงสุดครับ ทุกอย่างเกิดขึ้นได้เพราะเพื่อนร่วมทีมชาติทุกคนช่วยกันสู้เพื่อธงบนหน้าอก`;
      confidentQuote = sig.lost
        ? `ในส่วนของผม ผมทุ่มเทเต็มร้อยแล้ว แต่จังหวะเกมระดับชาติต้องพึ่งทุกคนในทีมให้เข้าขากันมากกว่านี้`
        : isDominantWin
        ? `เมื่อจังหวะเข้าทางผม เกมระดับทีมชาติก็หยุดผมยาก! วันนี้ผมแสดงให้เห็นแล้วว่าทีมฝากความหวังไว้ที่ผมได้เต็มร้อย`
        : `เกมระดับนานาชาตินี่แหละคือเวทีที่ผมโดดเด่นที่สุด! แฟนบอลทั้งประเทศรู้ดีว่าเมื่อบอลอยู่ที่ผม เกมรุกจะอันตรายทันที`;
      profQuote = sig.lost
        ? `แท็กติกทีมชาติวันนี้ช้าและระวังตัวเกินไป แถมกรรมการเป่าตัดสินค้านสายตาหลายจังหวะ จนเราไม่สามารถเล่นเกมถนัดได้เลย`
        : `แม้ผลจะออกมาดี แต่หลายจังหวะแผนการเล่นของเรายังอึดอัดและการตัดสินของกรรมการก็เป่าไม่เป็นใจเท่าไหร่`;
      break;
    }

    case 'EUROPEAN': {
      question = sig.lost
        ? `ความพ่ายแพ้ในค่ำคืนยุโรป (${stageName} · ${scoreStr}) สร้างแรงกดดันมหาศาลต่อทีม คุณมองความผิดพลาดในเกมนี้อย่างไร?`
        : isDominantWin
        ? pickRandom([
            `ค่ำคืนสุดมหัศจรรย์บนเวทียุโรป! คุณโชว์ฟอร์มเรตติ้ง ${ratingStr}${match.playerGoals >= 2 ? ` พร้อมซัด ${match.playerGoals} ประตู` : ''} พาทีมชนะ ${scoreStr} ใน ${stageName} รู้สึกอย่างไรกับเสียงชื่นชมจากทั่วยุโรป?`,
            `ทั้งทวีปกำลังพูดถึงฟอร์มของคุณในเกม ${scoreStr} (${stageName} · เรต ${ratingStr})! นี่คือฟอร์มที่ดีที่สุดของคุณในถ้วยยุโรปเลยหรือเปล่า?`,
          ])
        : pickRandom([
            `ค่ำคืนฟุตบอลยุโรป (${stageName}) เต็มไปด้วยสายตาจากแฟนบอลทั่วทวีป หลังเกม ${scoreStr} คุณมองก้าวต่อไปของทีมอย่างไร?`,
            `จังหวะความเร็วในเวทียุโรปต่างจากเกมลีกพอสมควร คุณพอใจกับบทบาทของตัวเอง (เรตติ้ง ${ratingStr}) ค่ำคืนนี้แค่ไหน?`,
          ]);
      humbleQuote = sig.lost
        ? `เวทียุโรปลงโทษทุกความผิดพลาด วันนี้เราพลาดเองและผมก็ต้องรับผิดชอบเต็มๆ เพื่อช่วยโค้ชกู้สถานการณ์ในนัดหน้า`
        : isDominantWin
        ? `ชัยชนะขาดลอยบนเวทียุโรปแบบนี้มาจากแท็กติกและการช่วยกันเพรสซิ่งของเพื่อนทั้งทีมครับ ผมแค่จบสกอร์ตามจังหวะที่เพื่อนสร้างให้`
        : `เวทียุโรปไม่มีเกมง่ายเลยครับ เราต้องขอบคุณทีมงานและเพื่อนร่วมทีมที่ช่วยกันสู้ทุกตารางนิ้วในสนาม`;
      confidentQuote = sig.lost
        ? `เกมยุโรปต้องใช้คุณภาพระดับท็อป ซึ่งวันนี้ผมพยายามสร้างความแตกต่างเต็มที่แล้ว แต่รายละเอียดของทีมยังไม่เฉียบพอ`
        : `นี่คือเวทีระดับสูงสุดที่ผมคู่ควร! ผมพิสูจน์ให้ทั้งยุโรปเห็นแล้วว่ากองหลังลีกไหนก็รับมือผมลำบาก`;
      profQuote = sig.lost
        ? `เราตั้งรับลึกและปล่อยให้คู่แข่งคุมเกมมากเกินไป แถมผู้ตัดสินเป่าเข้าข้างเจ้าบ้านตลอด พูดตรงๆ ว่าแผนวันนี้สู้ไม่ได้เลย`
        : `แม้ได้ผลการแข่งขันตามเป้า แต่แท็กติกการตั้งรับช่วงท้ายเกมเสี่ยงเกินไปและกรรมการก็ปล่อยให้เกมรุนแรงจนน่าหงุดหงิด`;
      break;
    }

    case 'DERBY': {
      question = sig.lost
        ? `ความพ่ายแพ้ในศึกดาร์บี้แมตช์ต่อคู่ปรับตลอดกาล ${opp.name} (${match.teamScore}-${match.opponentScore}) เป็นเรื่องที่แฟนบอลรับไม่ได้ คุณอยากพูดอะไรหลังเกมนี้?`
        : isDominantWin
        ? pickRandom([
            `ชัยชนะสุดเด็ดขาดในศึกดาร์บี้! ${scoreStr} โดยคุณทำเรตติ้งสูงถึง ${ratingStr}${match.playerGoals >= 2 ? ` และซัด ${match.playerGoals} ประตู` : ''} สะใจแค่ไหนที่ได้ถล่มคู่ปรับตลอดกาลแบบไร้ข้อกังขา?`,
            `เสียงเฮในเกมดาร์บี้กับ ${opp.name} (${scoreStr}) ดังสนั่นทั้งเมือง! คุณอยากส่งสารอะไรถึงแฟนบอลหลังโชว์ฟอร์มฮีโร่เรตติ้ง ${ratingStr}?`,
          ])
        : pickRandom([
            `ศึกดาร์บี้แมตช์กับ ${opp.name} เพิ่งจบลงด้วยสกอร์ ${match.teamScore}-${match.opponentScore} ท่ามกลางความเดือดสุดขีด คุณรู้สึกอย่างไรหลังจบเกม?`,
            `เกมดาร์บี้ตัดสินกันที่หัวใจและศักดิ์ศรี! หลังผ่าน 90 นาทีอันดุเดือดกับ ${opp.name} คุณมองฟอร์มของตัวเองและทีมอย่างไร?`,
          ]);
      humbleQuote = sig.lost
        ? `การแพ้ดาร์บี้เจ็บปวดที่สุดครับ ผมขอโทษแฟนบอล โค้ช และเพื่อนทุกคน วันนี้ผมรับผิดชอบเต็มๆ และจะแก้แค้นในนัดหน้า`
        : `ดาร์บี้แมตช์สู้กันด้วยหัวใจจริงๆ ครับ ขอบคุณเพื่อนทุกคนที่ทุ่มเทเกินร้อยและช่วยกันปิดเกมได้สำเร็จ`;
      confidentQuote = sig.lost
        ? `ผมสู้ไม่ถอยแม้แต่วินาทีเดียวในเกมศักดิ์ศรีแบบนี้ แพ้แค่นัดเดียวไม่ได้แปลว่า ${opp.name} เหนือกว่าผมเลยสักนิด`
        : `เมืองนี้มีสีเดียวเท่านั้นแหละครับ! ผมแสดงให้เห็นแล้วว่าใครคือตัวจริงในศึกดาร์บี้ นัดหน้าเจอกันใหม่ผมก็จะย้ำแค้นอีก!`;
      profQuote = sig.lost
        ? `แพ้ดาร์บี้เพราะแท็กติกเรากลัวคู่แข่งเกินไปตั้งแต่เริ่มเกม แถมกรรมการก็ปล่อยให้ ${opp.name} เล่นตุกติกทุกจังหวะโดยไม่เป่าเลย!`
        : `เกมดาร์บี้เดือดขนาดนี้แต่ผู้ตัดสินคุมเกมไม่ค่อยอยู่เลย แถมแท็กติกช่วงท้ายของเราก็ปล่อยให้คู่แข่งบุกกดดันมากเกินจำเป็น`;
      break;
    }

    case 'BIG_MATCH':
    default: {
      question = sig.lost
        ? `เกมใหญ่กับ ${opp.name} จบลงด้วยความพ่ายแพ้ ${match.teamScore}-${match.opponentScore} (เรตติ้ง ${ratingStr}) คุณมองว่าอะไรคือจุดที่ทีมต้องเร่งแก้ไข?`
        : isDominantWin
        ? pickRandom([
            `ฟอร์มระดับบิ๊กแมตช์! คุณทำเรตติ้ง ${ratingStr}${match.playerGoals >= 2 ? ` พร้อมซัด ${match.playerGoals} ประตู` : ''} พาทีมชนะ ${scoreStr} เหนือ ${opp.name} รู้สึกอย่างไรกับผลงานวันนี้?`,
            `ชัยชนะสำคัญเหนือ ${opp.name} (${scoreStr}) ยกระดับความมั่นใจของทีมทันที คุณประเมินฟอร์มตัวเอง (เรตติ้ง ${ratingStr}) วันนี้อย่างไร?`,
          ])
        : pickRandom([
            `เกมใหญ่ที่มีเดิมพันสูงกับ ${opp.name} จบลงด้วยสกอร์ ${match.teamScore}-${match.opponentScore} คุณประเมินผลงานตัวเอง (เรตติ้ง ${ratingStr}) และทีมวันนี้อย่างไร?`,
            `ความเข้มข้นของบิ๊กแมตช์วันนี้ทำให้แฟนบอลนั่งไม่ติดเลย คุณอยากสะท้อนมุมมองหลังจบ 90 นาทีนี้อย่างไรบ้าง?`,
          ]);
      humbleQuote = sig.lost
        ? `เกมระดับนี้ความผิดพลาดเล็กน้อยก็ตัดสินผลได้เลยครับ ผมและเพื่อนร่วมทีมต้องกลับไปแก้ไขข้อบกพร่องร่วมกัน`
        : `เกมระดับนี้ทุกคนต้องช่วยกันเล่นทั้งเกมรับและเกมรุกเป็นหนึ่งเดียว ผมภูมิใจที่ได้สู้เคียงข้างเพื่อนร่วมทีมครับ`;
      confidentQuote = sig.lost
        ? `วันนี้ผมทุ่มเทเกินร้อยแล้ว แต่เกมระดับนี้ทุกคนต้องเฉียบคมเท่ากันหมด นัดหน้าผมจะกลับมาพาทีมทวงคืนชัยชนะ`
        : `ผมเกิดมาเพื่อเกมเดิมพันสูงแบบนี้เสมอ นัดต่อไปไม่ว่าจะเจอทีมไหน ผมพร้อมโชว์ฟอร์มเด่นกว่าใครในสนามแน่นอน!`;
      profQuote = `พูดตามตรงวันนี้แท็กติกทีมยังขาดความกล้าได้กล้าเสีย แถมจังหวะฟาวล์สำคัญหลายครั้งผู้ตัดสินก็ตัดสินค้านสายตาแฟนบอลมาก`;
      break;
    }
  }

  const options: [BigMatchPressOption, BigMatchPressOption, BigMatchPressOption] = [
    {
      id: 'humble',
      styleLabel: humbleStyle,
      quote: humbleQuote,
      effectHint: formatPressEffectHint(humbleStats),
      ...humbleStats,
      responseText: humbleResp,
    },
    {
      id: 'confident',
      styleLabel: confidentStyle,
      quote: confidentQuote,
      effectHint: formatPressEffectHint(confidentStats),
      ...confidentStats,
      responseText: confidentResp,
    },
    {
      id: 'professional',
      styleLabel: profStyle,
      quote: profQuote,
      effectHint: formatPressEffectHint(profStats),
      ...profStats,
      responseText: profResp,
    },
  ];

  return {
    id: `bmp_${match.season}_${match.week}_${triggerReason}_${Math.floor(Math.random() * 10000)}`,
    triggerReason,
    triggerBadgeLabel,
    reporterName: rep.reporterName,
    outletName: rep.outletName,
    question,
    options,
  };
}

// ============================================================================
// VARIED ROUTINE POST-MATCH INTERVIEW (WITH STRICT TRADE-OFFS & SLOW GROWTH)
// ============================================================================

export function buildVariedPostMatchInterview(save: CareerSave, match: MatchResult): PostMatchInterview {
  const club = getClubById(match.clubId);
  const opp = getClubById(match.opponentId);
  const scoreline = `${club.name} ${match.teamScore} - ${match.opponentScore} ${opp.name}`;
  const sig = analyzeMatchSignals(save, match);

  let matchTone: PostMatchInterview['matchTone'];
  if (match.rating === 0) {
    matchTone = 'sideline';
  } else if (sig.isSevereSlump || match.teamScore < match.opponentScore) {
    matchTone = 'loss';
  } else if (match.teamScore > match.opponentScore) {
    matchTone = match.motm || match.playerGoals >= 2 || match.rating >= 8.0 ? 'win_star' : 'win';
  } else {
    matchTone = 'draw';
  }

  let reporterLabel = 'นักข่าวสนามหลังจบเกม (Mixed Zone)';
  let question = '';

  if (matchTone === 'win_star') {
    reporterLabel = pickRandom([
      'ผู้สื่อข่าวถ่ายทอดสด (Man of the Match Desk)',
      'ผู้สื่อข่าวภาคสนาม (Touchline Live)',
      'ทีมข่าวเจาะลึกหลังเกม (Matchday Studio)',
    ]);
    question = pickRandom([
      `${save.player.name}! ฟอร์มระดับ ${match.rating.toFixed(1)} เหนือ ${opp.name} วันนี้ คุณเตรียมตัวอย่างไรถึงเฉียบคมขนาดนี้?`,
      `ผลงานอันยอดเยี่ยม (${match.playerGoals}G · ${match.playerAssists}A) พา ${club.name} เก็บชัยชนะ คุณมองฟอร์มของตัวเองและเกมวันนี้ยังไง?`,
      `สื่อยกให้คุณเป็นหัวใจสำคัญของเกมวันนี้กับ ${opp.name} คุณอยากฝากอะไรถึงเพื่อนร่วมทีมและแท็กติกโค้ชบ้าง?`,
    ]);
  } else if (matchTone === 'win') {
    reporterLabel = pickRandom([
      'ผู้สื่อข่าวหลังเกมลีก (Post-Match Flash)',
      'นักข่าวประจำสโมสร (Club Press Zone)',
      'รายการวิเคราะห์บอลหลังเกม (Pitch Report)',
    ]);
    question = pickRandom([
      `ยินดีกับ 3 แต้มเหนือ ${opp.name} (${match.teamScore}-${match.opponentScore}) ด้วยครับ อะไรคือจุดเปลี่ยนที่ทำให้ ${club.name} เก็บชัยได้สำเร็จ?`,
      `${club.name} เก็บชัยชนะสำคัญใน ${sig.league.name} วันนี้ คุณพอใจกับบทบาทตัวเองและรูปแบบการเล่นของทีมแค่ไหน?`,
      `แม้จะเก็บ 3 คะแนนได้จาก ${opp.name} แต่เกมก็ค่อนข้างตึงมือ คุณมองแท็กติกและจังหวะการตัดสินวันนี้ยังไง?`,
    ]);
  } else if (matchTone === 'draw') {
    reporterLabel = pickRandom([
      'นักข่าวประจำสโมสร (Press Room)',
      'ผู้สื่อข่าวสายตรง (Mixed Zone)',
    ]);
    question = pickRandom([
      `ผลเสมอ ${match.teamScore}-${match.opponentScore} กับ ${opp.name} วันนี้ คุณรู้สึกเสียดาย 2 แต้มที่หลุดมือหรือพอใจกับ 1 คะแนน?`,
      `เกมสูสีตลอด 90 นาทีกับ ${opp.name} มีจังหวะไหนที่คุณคิดว่า ${club.name} น่าจะทำได้ดีกว่านี้เพื่อคว้าชัยชนะ?`,
    ]);
  } else if (matchTone === 'loss') {
    reporterLabel = pickRandom([
      'ผู้สื่อข่าวสายตรง (Post-Match Pressure)',
      'นักข่าวหน้าอุโมงค์ (Tunnel Interview)',
    ]);
    question = sig.isSevereSlump
      ? pickRandom([
          `เรตติ้ง ${match.rating.toFixed(1)} ในเกม ${scoreline} ต่ำกว่ามาตรฐานอย่างมาก คุณจะตอบเสียงวิจารณ์ที่พุ่งเป้ามาที่คุณอย่างไร?`,
          `แฟนบอลผิดหวังกับผลงานของคุณในวันนี้ (เรตติ้ง ${match.rating.toFixed(1)}) คุณคิดว่าเป็นเพราะฟอร์มส่วนตัวหรือแท็กติกของทีม?`,
        ])
      : pickRandom([
          `ความพ่ายแพ้ต่อ ${opp.name} (${match.teamScore}-${match.opponentScore}) สร้างความผิดหวังให้แฟนบอลอย่างมาก คุณอยากรับผิดชอบหรือชี้แจงยังไง?`,
          `หลังพ่ายให้กับ ${opp.name} เสียงวิจารณ์เริ่มกดดันทั้งนักเตะและโค้ช คุณมองบทเรียนจากเกมนี้ว่าอย่างไร?`,
        ]);
  } else {
    reporterLabel = 'นักข่าวหน้าทางออกสนาม (Mixed Zone)';
    question =
      save.player.injuryWeeks > 0
        ? pickRandom([
            `แม้เกมนี้ (${scoreline}) คุณจะยังลงสนามไม่ได้เพราะอาการบาดเจ็บ สภาพร่างกายและมุมมองต่อเกมวันนี้เป็นอย่างไร?`,
            `แฟนบอลคิดถึงคุณในสนามมาก ช่วงพักฟื้นอาการบาดเจ็บนี้คุณมองฟอร์มของทีมจากข้างสนามอย่างไรบ้าง?`,
          ])
        : pickRandom([
            `เกมนี้ (${scoreline}) คุณไม่ได้โอกาสลงสนามเลย รู้สึกอย่างไรกับสถานการณ์และการจัดตัวของโค้ชตอนนี้?`,
            `การนั่งดูเพื่อนเล่นจากซุ้มม้านั่งสำรองครบ 90 นาทีในเกมนี้ ทำให้คุณคิดเห็นอย่างไรกับการหมุนเวียนนักเตะของทีม?`,
          ]);
  }

  let options: [PostMatchInterviewOption, PostMatchInterviewOption, PostMatchInterviewOption];

  if (matchTone === 'win_star') {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · ยกเครดิตให้ทีม',
        quote: `ชัยชนะวันนี้เป็นของเพื่อนร่วมทีมทุกคนครับ ผมแค่ทำหน้าที่ตามแท็กติกโค้ชให้ดีที่สุด`,
        effectHint: 'เพื่อน +2 · ผจก. +1 · ชื่อเสียง -1',
        moraleDelta: 0,
        fatigueDelta: 0,
        reputationDelta: -1,
        managerDelta: 1,
        boardDelta: 0,
        teammateDelta: 2,
        responseText: 'เพื่อนร่วมทีมและโค้ชชื่นชมความถ่อมตัวของคุณ แม้สื่อจะมองว่าตอบปลอดภัยไปนิดจนไม่ค่อยเป็นข่าว',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ยกผลงานตัวเอง',
        quote: `วันนี้ผมอยู่ในฟอร์มที่ไม่มีใครหยุดได้ ชัยชนะนี้มาจากความเฉียบคมที่ผมซ้อมมาเพื่อแบกทีมโดยเฉพาะ`,
        effectHint: 'ชื่อเสียง +2 · ขวัญ +1 · เพื่อน -2 · ผจก. -2 · กดดันนัดหน้า +',
        moraleDelta: 1,
        fatigueDelta: 0,
        reputationDelta: 2,
        managerDelta: -2,
        boardDelta: 0,
        teammateDelta: -2,
        addsNextMatchPressure: true,
        responseText: 'คำพูดสุดมั่นใจขึ้นพาดหัวข่าวทันที แต่เพื่อนร่วมทีมไม่ปลื้มนักและโค้ชเตือนเรื่องอีโก้',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'พาดพิงแท็กติก / วิจารณ์ผู้ตัดสิน',
        quote: `ดีใจที่ชนะ แต่จังหวะเป่าของผู้ตัดสินวันนี้แย่มาก แถมแท็กติกช่วงท้ายของเราก็รับลึกเกินไปจนเกือบเสียประตู`,
        effectHint: 'ชื่อเสียง +2 · ขวัญ +1 · ผจก. -4 · เสี่ยงโดนดรอปสำรอง!',
        moraleDelta: 1,
        fatigueDelta: 0,
        reputationDelta: 2,
        managerDelta: -4,
        boardDelta: 0,
        teammateDelta: 0,
        addsNextMatchBenchRisk: true,
        responseText: 'แฟนบอลชอบใจความกล้าพูดตรงๆ แต่ผู้จัดการทีมโกรธจัดที่ถูกวิจารณ์ออกสื่อ เสี่ยงโดนดรอปเป็นตัวสำรองในนัดถัดไป!',
      },
    ];
  } else if (matchTone === 'win') {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · ยกเครดิตให้ทีม',
        quote: `3 แต้มนี้มาจากวินัยและการช่วยกันวิ่งของเพื่อนทุกคน ผมดีใจที่ได้ช่วยซัพพอร์ตระบบของโค้ชครับ`,
        effectHint: 'เพื่อน +2 · ผจก. +1 · ชื่อเสียง -1',
        moraleDelta: 0,
        fatigueDelta: 0,
        reputationDelta: -1,
        managerDelta: 1,
        boardDelta: 0,
        teammateDelta: 2,
        responseText: 'ห้องแต่งตัวอบอุ่นและโค้ชไว้วางใจมากขึ้น แม้ความโดดเด่นในหน้าสื่อจะลดลงเล็กน้อย',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ยกผลงานตัวเอง',
        quote: `เกมแบบนี้ถ้าไม่ได้ความนิ่งและความสามารถเฉพาะตัวของผมช่วยพลิกเกม เราก็คงปิดบัญชีไม่ลงง่ายๆ`,
        effectHint: 'ชื่อเสียง +2 · ขวัญ +1 · เพื่อน -2 · ผจก. -2 · กดดันนัดหน้า +',
        moraleDelta: 1,
        fatigueDelta: 0,
        reputationDelta: 2,
        managerDelta: -2,
        boardDelta: 0,
        teammateDelta: -2,
        addsNextMatchPressure: true,
        responseText: 'สื่อกีฬาพาดหัวคำคุยโวของคุณอย่างคึกโครม แต่เพื่อนร่วมทีมแอบเคืองและโค้ชไม่พอใจ',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'วิจารณ์แท็กติก / พาดพิงกรรมการ',
        quote: `ชนะก็จริง แต่ผมว่าแท็กติกเราอุดเกินไปจนเกมรุกอึดอัด แถมผู้ตัดสินปล่อยให้ฝั่ง ${opp.name} เล่นแรงเกินเหตุ`,
        effectHint: 'ชื่อเสียง +2 · ผจก. -4 · บอร์ด -1 · เสี่ยงโดนดรอปสำรอง!',
        moraleDelta: 0,
        fatigueDelta: 0,
        reputationDelta: 2,
        managerDelta: -4,
        boardDelta: -1,
        teammateDelta: 0,
        addsNextMatchBenchRisk: true,
        responseText: 'แฟนบอลถูกใจคำวิจารณ์ตรงไปตรงมา แต่ผู้จัดการทีมไม่พอใจอย่างหนัก คุณเสี่ยงถูกดรอปเป็นตัวสำรองในเกมหน้า!',
      },
    ];
  } else if (matchTone === 'draw') {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · ยกเครดิตและมองแง่บวก',
        quote: `${opp.name} เล่นเหนียวแน่นมาก ทั้งทีมช่วยกันสู้เต็มที่แล้ว เรายังต้องกลับไปซ้อมแก้ไขจังหวะสุดท้ายร่วมกัน`,
        effectHint: 'เพื่อน +1 · ผจก. +1 · ชื่อเสียง -1',
        moraleDelta: 0,
        fatigueDelta: 0,
        reputationDelta: -1,
        managerDelta: 1,
        boardDelta: 0,
        teammateDelta: 1,
        responseText: 'คำตอบที่สุขุมช่วยรักษาน้ำใจเพื่อนและโค้ช แต่แฟนบอลบางส่วนมองว่าไม่กระหายชัยชนะพอ',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · อ้างผลงานส่วนตัว',
        quote: `ส่วนของผมสร้างโอกาสไปเยอะแล้ว แต่วันนี้ทีมปิดสกอร์กันไม่คมเอง นัดหน้าผมจะจัดให้เด็ดขาดกว่านี้`,
        effectHint: 'ชื่อเสียง +1 · ขวัญ +1 · เพื่อน -2 · ผจก. -2 · กดดันนัดหน้า +',
        moraleDelta: 1,
        fatigueDelta: 0,
        reputationDelta: 1,
        managerDelta: -2,
        boardDelta: 0,
        teammateDelta: -2,
        addsNextMatchPressure: true,
        responseText: 'ชื่อเสียงส่วนตัวขยับขึ้นแต่เพื่อนร่วมทีมไม่พอใจที่เหมือนถูกตำหนิ และโค้ชเพิ่มความเข้มงวดกับคุณ',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'พาดพิงแท็กติก / วิจารณ์ผู้ตัดสิน',
        quote: `เราควรได้ 3 แต้มเต็มด้วยซ้ำถ้าแท็กติกเกมรุกกล้าบุกมากกว่านี้ และจังหวะฟาวล์ท้ายเกมกรรมการเป่าพลาดมหันต์`,
        effectHint: 'ชื่อเสียง +2 · ผจก. -4 · เสี่ยงโดนดรอปสำรอง!',
        moraleDelta: 0,
        fatigueDelta: 0,
        reputationDelta: 2,
        managerDelta: -4,
        boardDelta: 0,
        teammateDelta: 0,
        addsNextMatchBenchRisk: true,
        responseText: 'แฟนบอลร่วมด่าผู้ตัดสินตามคุณจนโซเชียลเดือด แต่ผู้จัดการทีมโกรธมากและอาจดรอปคุณเป็นสำรองนัดหน้า!',
      },
    ];
  } else if (matchTone === 'loss') {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ยอมรับผิด · ลดความเสียหาย',
        quote: `วันนี้ผมเล่นไม่ได้ตามมาตรฐานและมีส่วนทำทีมพ่ายแพ้ ขอโทษโค้ชและเพื่อนร่วมทีมทุกคน ผมจะรับผิดชอบเองครับ`,
        effectHint: 'ผจก. +2 · เพื่อน +1 · ขวัญ -2 · ชื่อเสียง -1',
        moraleDelta: -2,
        fatigueDelta: 0,
        reputationDelta: -1,
        managerDelta: 2,
        boardDelta: 0,
        teammateDelta: 1,
        responseText: 'การยอมรับผิดอย่างลูกผู้ชายช่วยรักษาใจโค้ชและเพื่อนร่วมทีมไว้ได้ แม้ความมั่นใจและกระแสสื่อส่วนตัวจะตกลง',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'แก้ตัว · ปกป้องชื่อเสียงตัวเอง',
        quote: `ผมพยายามวิ่งและทำหน้าที่เต็มที่แล้ว แต่วันนี้จังหวะบอลของทีมไม่เป็นใจและขาดความเข้าขากันเอง`,
        effectHint: 'ชื่อเสียง +1 · ขวัญ +1 · เพื่อน -3 · ผจก. -2 · กดดันนัดหน้า +',
        moraleDelta: 1,
        fatigueDelta: 0,
        reputationDelta: 1,
        managerDelta: -2,
        boardDelta: 0,
        teammateDelta: -3,
        addsNextMatchPressure: true,
        responseText: 'คุณปกป้องชื่อเสียงตัวเองในสื่อได้บ้าง แต่เพื่อนร่วมทีมไม่พอใจอย่างหนักที่ถูกพาดพิงว่าไม่เข้าขากัน',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'พาดพิงแท็กติก / วิจารณ์ผู้ตัดสิน',
        quote: `แพ้แบบนี้เพราะแผนการเล่นเปิดช่องให้คู่แข่งเยอะเกินไป แถมผู้ตัดสินวันนี้ก็เป่าเอียงจนเกมเสียหมด`,
        effectHint: 'ชื่อเสียง +2 · ผจก. -4 · บอร์ด -1 · เสี่ยงโดนดรอปสำรอง!',
        moraleDelta: 0,
        fatigueDelta: 0,
        reputationDelta: 2,
        managerDelta: -4,
        boardDelta: -1,
        teammateDelta: 0,
        addsNextMatchBenchRisk: true,
        responseText: 'แฟนบอลถูกใจที่คุณกล้าวิจารณ์ตรงๆ แต่ผู้จัดการทีมไม่พอใจอย่างหนัก คุณเสี่ยงถูกดรอปเป็นตัวสำรองในนัดหน้า!',
      },
    ];
  } else {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · เคารพการตัดสินใจ',
        quote: `ผมเคารพการตัดสินใจของโค้ชและทีมแพทย์เสมอ ตอนนี้ขอโฟกัสกับการซ้อมและสนับสนุนเพื่อนจากข้างสนามครับ`,
        effectHint: 'ผจก. +2 · เพื่อน +1 · ขวัญ -1 · ชื่อเสียง -1',
        moraleDelta: -1,
        fatigueDelta: 0,
        reputationDelta: -1,
        managerDelta: 2,
        boardDelta: 0,
        teammateDelta: 1,
        responseText: 'ทัศนคติที่น่านับถือช่วยรักษาความสัมพันธ์กับโค้ชและเพื่อนร่วมทีม แม้สื่อจะไม่ค่อยให้ความสนใจนัก',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ทวงตำแหน่งตัวจริง',
        quote: `นักเตะระดับผมไม่ควรต้องมานั่งดูอยู่ข้างสนามแบบนี้เลย ถ้าร่างกายพร้อมเมื่อไหร่ผมเชื่อว่าผมเหนือกว่าตัวจริงตอนนี้แน่`,
        effectHint: 'ชื่อเสียง +1 · ขวัญ +1 · เพื่อน -2 · ผจก. -2 · กดดันนัดหน้า +',
        moraleDelta: 1,
        fatigueDelta: 0,
        reputationDelta: 1,
        managerDelta: -2,
        boardDelta: 0,
        teammateDelta: -2,
        addsNextMatchPressure: true,
        responseText: 'สื่อจับตาความกระหายของคุณทันที แต่เพื่อนที่ลงเล่นแทนไม่พอใจกับคำพูดข่มทับ',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'วิจารณ์การจัดตัว / แท็กติกโค้ช',
        quote: `เกมนี้ทีมขาดตัวสร้างสรรค์เกมอย่างชัดเจน ถ้าโค้ชยังจัดแผนและหมุนเวียนตัวแบบนี้ต่อไป แฟนบอลก็คงเห็นคำตอบเอง`,
        effectHint: 'ชื่อเสียง +2 · ผจก. -4 · บอร์ด -1 · เสี่ยงโดนดรอปสำรอง!',
        moraleDelta: 0,
        fatigueDelta: 0,
        reputationDelta: 2,
        managerDelta: -4,
        boardDelta: -1,
        teammateDelta: 0,
        addsNextMatchBenchRisk: true,
        responseText: 'แฟนบอลฮือฮากับการท้าทายแท็กติกโค้ช แต่ผู้จัดการทีมเดือดจัดและคุณเสี่ยงโดนดรอปยาวในนัดถัดไป!',
      },
    ];
  }

  return {
    id: `iv_${match.season}_${match.week}_${Date.now()}`,
    season: match.season,
    week: match.week,
    matchHeadline: scoreline,
    matchTone,
    reporterLabel,
    question,
    options,
  };
}

// ============================================================================
// REACTIVE SOCIAL FEED POSTS GENERATED IMMEDIATELY AFTER ANSWERING PRESS
// ============================================================================

export function buildPressReactionSocialPosts(
  save: CareerSave,
  match: MatchResult,
  chosen: {
    id: string;
    styleLabel: string;
    addsNextMatchPressure?: boolean;
    addsNextMatchBenchRisk?: boolean;
  },
  _triggerReason?: BigMatchPressTrigger
): PostMatchSocialPost[] {
  const club = getClubById(match.clubId);
  const opp = getClubById(match.opponentId);
  const sig = analyzeMatchSignals(save, match);
  const name = save.player.name;
  const usedIds = new Set<string>();
  const posts: PostMatchSocialPost[] = [];
  const isNegative = sig.lost || sig.isSevereSlump || sig.hasRedCard;

  const isCritique =
    chosen.id === 'professional' ||
    chosen.id === 'rally' ||
    Boolean(chosen.addsNextMatchBenchRisk);
  const isConfident = chosen.id === 'confident';

  if (isCritique) {
    const fanAcc = pickAccount(
      sig.isEuropeanLeague && Math.random() < 0.35 ? 'euro_local' : 'meme_fan',
      usedIds,
      sig.league.countryCode
    );
    const mediaAcc = pickAccount('media_insider', usedIds, sig.league.countryCode);

    const fanText = isNegative
      ? `ฟังสัมภาษณ์ ${name} หลังเกมแพ้ ${opp.name} แล้วสะใจจัด! กล้าวิจารณ์แท็กติกกับกรรมการตรงๆ แบบนี้แหละที่แฟนบอล ${club.shortCode} อยากได้ยิน`
      : `แม้เกม ${club.name}-${opp.name} จะผ่านมาได้ แต่ ${name} กล้าติเรื่องแท็กติกกับกรรมการออกสื่อตรงไปตรงมา แฟนบอลกดไลก์ให้รัวๆ เลย!`;
    posts.push({
      id: `press_react_fan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorName: fanAcc.authorName,
      handle: fanAcc.handle,
      roleBadge: fanAcc.roleBadge,
      isMedia: fanAcc.isMedia,
      verified: fanAcc.verified,
      sentiment: 'praise',
      text: fanText,
      likes: 1850 + Math.floor(Math.random() * 2400),
      reposts: 310 + Math.floor(Math.random() * 480),
      timeAgo: 'เมื่อสักครู่',
    });

    const mediaText = chosen.addsNextMatchBenchRisk
      ? `ด่วน! หลัง ${name} ให้สัมภาษณ์พาดพิงแท็กติกและผู้ตัดสิน แหล่งข่าววงใน ${club.name} เผยผู้จัดการทีมไม่พอใจอย่างหนัก มีโอกาสโดนดรอปเป็นตัวสำรองในนัดหน้า!`
      : `สื่อกีฬาจับตาความตึงเครียดในแคมป์ ${club.name} หลังคำสัมภาษณ์ดุเดือดของ ${name} ในห้องแถลงข่าว`;
    posts.push({
      id: `press_react_media_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorName: mediaAcc.authorName,
      handle: mediaAcc.handle,
      roleBadge: mediaAcc.roleBadge,
      isMedia: mediaAcc.isMedia,
      verified: mediaAcc.verified,
      sentiment: 'critical',
      text: mediaText,
      likes: 2200 + Math.floor(Math.random() * 2900),
      reposts: 520 + Math.floor(Math.random() * 760),
      timeAgo: 'เมื่อสักครู่',
    });
  } else if (isConfident) {
    const fanAcc = pickAccount('meme_fan', usedIds, sig.league.countryCode);
    const mediaAcc = pickAccount(
      Math.random() < 0.5 ? 'media_insider' : 'stats_tactics',
      usedIds,
      sig.league.countryCode
    );

    const fanText = isNegative
      ? `${name} ออกมาแก้ตัวปกป้องตัวเองหลังเกม (เรตติ้ง ${match.rating.toFixed(1)}) แบบไม่ยอมรับผิดเลย แฟนบอลบางส่วนกับเพื่อนร่วมทีมเริ่มมองแรงแล้วนะ!`
      : `${name} สัมภาษณ์โคตรมั่นใจหลังเกมกับ ${opp.name} ยกเครดิตให้ตัวเองเต็มๆ! สายอีโก้แต่ถ้าแบกได้แฟนบอลก็พร้อมเฮ ระวังเพื่อนร่วมห้องแต่งตัวหมั่นไส้ละกัน`;

    posts.push({
      id: `press_react_fan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorName: fanAcc.authorName,
      handle: fanAcc.handle,
      roleBadge: fanAcc.roleBadge,
      isMedia: fanAcc.isMedia,
      verified: fanAcc.verified,
      sentiment: isNegative ? 'critical' : 'hype',
      text: fanText,
      likes: 1640 + Math.floor(Math.random() * 2200),
      reposts: 290 + Math.floor(Math.random() * 440),
      timeAgo: 'เมื่อสักครู่',
    });

    const mediaText = isNegative
      ? `ห้องแต่งตัว ${club.name} มีรายงานความตึงเครียดเล็กน้อย หลัง ${name} ตอบสื่อเชิงแก้ตัวแทนการยอมรับความผิดพลาด แฟนบอลจับตาผลงานนัดหน้าหนักกว่าเดิม`
      : `พาดหัวข่าวหน้าหนึ่ง! คำประกาศสุดมั่นใจของ ${name} ดันกระแสสื่อพุ่งแรง แต่สื่อจับตาแรงกดดันในนัดต่อไปทันที`;

    posts.push({
      id: `press_react_media_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorName: mediaAcc.authorName,
      handle: mediaAcc.handle,
      roleBadge: mediaAcc.roleBadge,
      isMedia: mediaAcc.isMedia,
      verified: mediaAcc.verified,
      sentiment: isNegative ? 'critical' : 'neutral',
      text: mediaText,
      likes: 1420 + Math.floor(Math.random() * 1900),
      reposts: 240 + Math.floor(Math.random() * 380),
      timeAgo: 'เมื่อสักครู่',
    });
  } else {
    // humble / apology
    const mediaAcc = pickAccount('media_insider', usedIds, sig.league.countryCode);
    const fanAcc = pickAccount('meme_fan', usedIds, sig.league.countryCode);

    const mediaText = isNegative
      ? `นับถือใจ ${name} ที่ออกมายอมรับผิดเต็มๆ หลังจบเกมกับ ${opp.name} โค้ชและเพื่อนร่วมทีม ${club.name} ออกโรงหนุนหลังเต็มที่ แม้แฟนบอลยังอยากเห็นผลงานแก้ตัวในสนาม`
      : `${name} ตอบสื่อแบบถ่อมตัวยกเครดิตให้เพื่อนร่วมทีมและโค้ช สปิริตห้องแต่งตัว ${club.name} แน่นปึ้ก แต่นักข่าวบ่นว่าตอบเซฟเกินไปนิด`;

    posts.push({
      id: `press_react_media_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorName: mediaAcc.authorName,
      handle: mediaAcc.handle,
      roleBadge: mediaAcc.roleBadge,
      isMedia: mediaAcc.isMedia,
      verified: mediaAcc.verified,
      sentiment: 'praise',
      text: mediaText,
      likes: 1380 + Math.floor(Math.random() * 1650),
      reposts: 190 + Math.floor(Math.random() * 290),
      timeAgo: 'เมื่อสักครู่',
    });

    const fanText = isNegative
      ? `อย่างน้อย ${name} ก็กล้าขอโทษและยอมรับผิด ไม่โยนขี้ให้ใคร เอาใจช่วยนัดหน้าให้เรียกความมั่นใจกลับมาให้ได้นะ!`
      : `${name} ตอบสื่ออย่างสุภาพ ยกให้ทีมมาก่อนตัวเองเสมอ แบบนี้สิขวัญใจห้องแต่งตัวตัวจริง ถึงจะไม่ค่อยหวือหวาในหน้าข่าวก็ตาม`;

    posts.push({
      id: `press_react_fan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorName: fanAcc.authorName,
      handle: fanAcc.handle,
      roleBadge: fanAcc.roleBadge,
      isMedia: fanAcc.isMedia,
      verified: fanAcc.verified,
      sentiment: 'neutral',
      text: fanText,
      likes: 980 + Math.floor(Math.random() * 1300),
      reposts: 110 + Math.floor(Math.random() * 210),
      timeAgo: 'เมื่อสักครู่',
    });
  }

  return posts;
}

