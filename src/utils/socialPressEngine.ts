import {
  BigMatchPressOption,
  BigMatchPressQuestion,
  BigMatchPressTrigger,
  CareerSave,
  League,
  MatchResult,
  PostMatchInterview,
  PostMatchInterviewOption,
  PostMatchSocialPost,
  SocialPostSentiment,
  SocialRoleBadge,
} from '../types/game';
import { getClubById, getCountryByCode, getLeagueById } from '../data/worldData';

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
    (e) => (e.type === 'CHANCE' || e.type === 'GOAL') && !e.isPlayerHighlight && e.text.includes(opp.name)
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

  const hasRedCard =
    Boolean(ctx?.hasRedCard ?? match.hasRedCard) ||
    match.events.some(
      (ev) => ev.text.includes('ใบแดง') && (ev.isPlayerHighlight || ev.text.includes(club.shortCode))
    );
  const hasYellowCard = match.events.some(
    (ev) => ev.type === 'YELLOW' && ev.isPlayerHighlight && !ev.text.includes('ใบแดง')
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

  // --- CASE 3: SUPER HAT-TRICK (4-5+ GOALS) OR BLOWOUT WIN (4+ GOAL DIFF) ---
  if (sig.isSuperHatTrick || (sig.won && sig.goalDiff >= 4 && match.playerGoals >= 2)) {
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

  // --- CASE 6: SUPERSTAR RATING (8.5+) OR WINNING GOAL ---
  if (sig.isSuperstarRating || sig.isWinningGoal) {
    const mediaAcc = pickAccount(sig.isEuropeanLeague ? 'euro_media' : 'media_insider', usedAccountIds, sig.league.countryCode);
    const fanAcc = pickAccount('meme_fan', usedAccountIds);
    const thirdAcc = sig.isEuropeanLeague
      ? pickAccount('euro_local', usedAccountIds, sig.league.countryCode)
      : pickAccount('stats_tactics', usedAccountIds);

    const headlinePerf = sig.isBrace
      ? `เหมา 2 ประตูสุดเฉียบ`
      : sig.isWinningGoal
      ? `ซัดประตูชัยตัดสินเกม`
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

    pushPost(fanAcc, 'hype', pickRandom(ntFanLines), 1.95, 'แฟนคลับทีมชาติ');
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
}): string {
  const parts: string[] = [];
  if (opt.teammateDelta !== 0) parts.push(`เพื่อน ${opt.teammateDelta > 0 ? '+' : ''}${opt.teammateDelta}`);
  if (opt.reputationDelta !== 0) parts.push(`ชื่อเสียง ${opt.reputationDelta > 0 ? '+' : ''}${opt.reputationDelta}`);
  if (opt.moraleDelta !== 0) parts.push(`ขวัญ ${opt.moraleDelta > 0 ? '+' : ''}${opt.moraleDelta}%`);
  if (opt.managerDelta) parts.push(`ผจก. ${opt.managerDelta > 0 ? '+' : ''}${opt.managerDelta}`);
  if (opt.boardDelta) parts.push(`บอร์ด ${opt.boardDelta > 0 ? '+' : ''}${opt.boardDelta}`);
  if (opt.fatigueDelta) parts.push(`ล้า ${opt.fatigueDelta > 0 ? '+' : ''}${opt.fatigueDelta}%`);
  if (opt.addsNextMatchPressure) parts.push('ความกดดันนัดถัดไป +');
  return parts.join(' · ') || 'รักษาสมดุล';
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
  const isGoalBlitz = match.playerGoals >= 2 || (sig.won && sig.goalDiff >= 4);
  const isDisciplineCrisis = sig.hasRedCard || sig.isSevereSlump;
  const isTransferRumor = Boolean(ctx?.rumorClubName);
  const isNextDerby = Boolean(ctx?.isNextMatchDerby && ctx?.nextDerbyOpponentName);
  const isTitleRace = isLateSeason && clubRank > 0 && clubRank <= 3;
  const isRelegation = isLateSeason && totalTeams >= 12 && clubRank >= totalTeams - 3;
  const isPressureResponse = Boolean(match.hadNextMatchPressure);
  const isPlaymaker = match.playerAssists >= 2;
  const isGkWall = sig.isGk && sig.cleanSheet && match.rating >= 7.7;

  // Pick a matching situational trigger (prioritized by drama, with variety on overlapping triggers)
  let triggerReason: BigMatchPressTrigger | null = null;
  let triggerBadgeLabel = 'บิ๊กแมตช์สำคัญ';

  if (sig.isSuperHatTrick || sig.isHatTrick) {
    triggerReason = 'HAT_TRICK';
    triggerBadgeLabel = sig.isSuperHatTrick
      ? `ซูเปอร์แฮตทริก (${match.playerGoals} ประตู)`
      : 'แฮตทริกฮีโร่ (3 ประตู)';
  } else if (sig.isLateWinner) {
    triggerReason = 'LATE_WINNER';
    triggerBadgeLabel = `ประตูชัยนาทีบาป (${sig.lastPlayerGoalMin}')`;
  } else if (isInternational) {
    triggerReason = 'NATIONAL';
    triggerBadgeLabel = 'ศึกทีมชาติ';
  } else if (isEuropeanCup) {
    triggerReason = 'EUROPEAN';
    triggerBadgeLabel = 'ฟุตบอลถ้วยยุโรป';
  } else if (isDerby) {
    triggerReason = 'DERBY';
    triggerBadgeLabel = 'ศึกดาร์บี้แมตช์';
  } else if (isDisciplineCrisis) {
    triggerReason = 'DISCIPLINE_CRISIS';
    triggerBadgeLabel = sig.hasRedCard ? 'ดราม่าใบแดงหลังเกม' : 'คำถามเรื่องฟอร์มตก';
  } else if (isPressureResponse) {
    triggerReason = 'PRESSURE_RESPONSE';
    triggerBadgeLabel = 'บทพิสูจน์หลังท้าทายสื่อ';
  } else if (isGoalBlitz) {
    triggerReason = 'GOAL_BLITZ';
    triggerBadgeLabel = match.playerGoals >= 2 ? 'ฟอร์มยิงประตูสุดร้อนแรง' : 'ชัยชนะถล่มทลาย';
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

  let question = '';
  let humbleQuote = '';
  let confidentQuote = '';
  let profQuote = '';

  let humbleStats = { teammateDelta: 5, reputationDelta: 0, moraleDelta: 0, managerDelta: 2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false };
  let confidentStats = { teammateDelta: 0, reputationDelta: 3, moraleDelta: 1, managerDelta: 0, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: true };
  let profStats = { teammateDelta: 1, reputationDelta: 1, moraleDelta: 4, managerDelta: 2, boardDelta: 2, fatigueDelta: -1, addsNextMatchPressure: false };

  let humbleStyle = 'ตอบแบบถ่อมตัวและยกเครดิตให้ทีม';
  let confidentStyle = 'ตอบแบบมั่นใจและท้าทายคู่แข่ง';
  let profStyle = 'ตอบแบบมืออาชีพและมุ่งมั่น';

  let humbleResp = 'เพื่อนร่วมทีมและโค้ชชื่นชมความถ่อมตัวของคุณ บรรยากาศในห้องแต่งตัวอบอุ่นขึ้น';
  let confidentResp = 'พาดหัวข่าวทุกสำนักเล่นคำประกาศกร้าวของคุณทันที ชื่อเสียงพุ่งขึ้น แต่สื่อจะจับจ้องคุณหนักกว่าเดิมในนัดหน้า!';
  let profResp = 'ทัศนคติระดับมืออาชีพช่วยรักษาความนิ่ง ความสัมพันธ์กับโค้ชและบอร์ดขยับขึ้นพร้อมลุยต่อ';

  switch (triggerReason) {
    case 'HAT_TRICK': {
      question = pickRandom([
        `${save.player.name}! คุณเพิ่งระเบิดฟอร์มซัดคนเดียว ${match.playerGoals} ประตูในเกม ${scoreStr} คุณอยากส่งสารอะไรถึงเพื่อนร่วมทีมและคู่แข่งต่อจากนี้?`,
        `ลูกบอลแมตช์นี้เป็นของคุณแล้วหลังกด ${match.playerGoals} ประตูใส่ ${opp.name} อะไรคือเบื้องหลังความคมระดับปีศาจวันนี้?`,
      ]);
      humbleQuote = `ผมยิงได้ก็เพราะเพื่อนทุกคนช่วยสร้างโอกาสและจ่ายบอลให้สวยๆ ชัยชนะวันนี้เป็นของทั้งทีม ${club.name} ครับ`;
      confidentQuote = `นี่เป็นแค่การอุ่นเครื่องเท่านั้น ใครที่ต้องมาประกบผมในสัปดาห์หน้า เตรียมรับมือไว้ให้ดีได้เลย!`;
      profQuote = `เก็บลูกบอลกลับบ้านแล้วพรุ่งนี้ก็ต้องกลับมาซ้อมหนักต่อ เป้าหมายของผมคือรักษามาตรฐานนี้ให้ได้ทั้งฤดูกาล`;
      humbleStats = { teammateDelta: 6, reputationDelta: 1, moraleDelta: 1, managerDelta: 2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: -1, reputationDelta: 5, moraleDelta: 2, managerDelta: 0, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 2, reputationDelta: 2, moraleDelta: 5, managerDelta: 3, boardDelta: 2, fatigueDelta: -1, addsNextMatchPressure: false };
      break;
    }

    case 'LATE_WINNER': {
      question = pickRandom([
        `ประตูชัยในนาทีที่ ${sig.lastPlayerGoalMin}' ของคุณทำเอาแฟน ${club.shortCode} เฮลั่นสนาม! วินาทีที่ง้างเท้ายิงท่ามกลางความกดดัน คุณคิดอะไรอยู่?`,
        `ช่วงเวลา ${sig.lastPlayerGoalMin}' แบบนี้มีนักเตะไม่กี่คนที่กล้าตัดสินเกม คุณมองจังหวะประตูชัยเหนือ ${opp.name} วันนี้อย่างไร?`,
      ]);
      humbleQuote = `ต้องขอบคุณเพื่อนที่ยังไม่ยอมแพ้และช่วยกันกดดันจนวินาทีสุดท้าย ผมแค่โชคดีที่อยู่ถูกที่ถูกเวลาครับ`;
      confidentQuote = `ช่วงเวลาสำคัญแบบนี้แหละคือเวทีของผม! ยิ่งกดดันเท่าไหร่ ผมยิ่งมั่นใจว่าตัวเองจะยิงปิดบัญชีได้เสมอ`;
      profQuote = `เราฝึกซ้อมการเล่นจนครบ 90+ นาทีมาตลอด ความมีสมาธิจนเสียงนกหวีดสุดท้ายคือสิ่งที่พาเราคว้า 3 แต้ม`;
      humbleStats = { teammateDelta: 5, reputationDelta: 1, moraleDelta: 2, managerDelta: 2, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: 0, reputationDelta: 4, moraleDelta: 3, managerDelta: 0, boardDelta: 1, fatigueDelta: 1, addsNextMatchPressure: true };
      profStats = { teammateDelta: 2, reputationDelta: 1, moraleDelta: 5, managerDelta: 3, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: false };
      break;
    }

    case 'GOAL_BLITZ': {
      question = pickRandom([
        `เกมรุกวันนี้ดุดันมาก (${scoreStr}) คุณมีส่วนร่วมกับการทำลายแนวรับ ${opp.name} อย่างต่อเนื่อง ฟอร์มตอนนี้กำลังเข้าฝักเต็มที่เลยใช่ไหม?`,
        `${save.player.name} คุณทำเอาแฟนบอล ${club.shortCode} นั่งไม่ติดเก้าอี้หลังผลงาน ${match.playerGoals} ประตูในเกมถล่มคู่แข่ง รู้สึกอย่างไรกับฟอร์มตอนนี้?`,
      ]);
      humbleQuote = `จังหวะเกมรุกไหลลื่นเพราะแท็กติกโค้ชและการเคลื่อนที่ของเพื่อนทุกคน ผมดีใจที่ได้ช่วยทีมคว้าผลการแข่งขันนี้ครับ`;
      confidentQuote = `พอผมจับจังหวะได้แล้ว ไม่มีกองหลังคนไหนในลีกหยุดผมอยู่หรอก รอดูสถิติประตูของผมจบซีซันได้เลย!`;
      profQuote = `ผลการแข่งขันที่ดีช่วยสร้างความมั่นใจ แต่เราต้องไม่หลงระเริงและรีบวิเคราะห์จุดที่ยังปรับปรุงได้ต่อ`;
      humbleStats = { teammateDelta: 5, reputationDelta: 1, moraleDelta: 1, managerDelta: 3, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: 0, reputationDelta: 4, moraleDelta: 2, managerDelta: 0, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 1, reputationDelta: 1, moraleDelta: 4, managerDelta: 2, boardDelta: 2, fatigueDelta: -2, addsNextMatchPressure: false };
      break;
    }

    case 'TRANSFER_RUMOR': {
      const targetClub = ctx?.rumorClubName ?? 'สโมสรยักษ์ใหญ่';
      question = pickRandom([
        `ช่วงนี้มีรายงานข่าวเชื่อมโยงคุณกับ ${targetClub} อย่างหนัก หลังจบเกมกับ ${opp.name} (${ratingStr}) คุณอยากชี้แจงอนาคตของตัวเองกับแฟนบอล ${club.name} อย่างไร?`,
        `แมวมองของ ${targetClub} ถูกจับภาพได้ว่าเข้ามาดูเกมนี้ด้วย! ข่าวลือเรื่องการย้ายทีมมีผลต่อสมาธิในสนามของคุณบ้างไหม?`,
      ]);
      humbleStyle = 'ยืนยันความภักดี · โฟกัสกับเพื่อนร่วมทีม';
      confidentStyle = 'เปิดกว้าง · ย้ำมูลค่าและฝีเท้าตัวเอง';
      profStyle = 'เลี่ยงตอบตรง · ย้ำความเป็นมืออาชีพกับสโมสร';
      humbleQuote = `ตอนนี้หัวใจของผมอยู่ที่ ${club.name} เต็มร้อย ข่าวลือก็คือข่าวลือ ผมแค่อยากช่วยเพื่อนร่วมทีมประสบความสำเร็จที่นี่`;
      confidentQuote = `การที่ทีมระดับ ${targetClub} ให้ความสนใจแสดงว่าผลงานของผมโดดเด่นจริง ฟุตบอลอะไรก็เกิดขึ้นได้เมื่อถึงเวลาที่เหมาะสม`;
      profQuote = `เรื่องนอกสนามผมปล่อยให้เอเยนต์จัดการ หน้าที่ของผมมีอย่างเดียวคือลงสนามทุ่มเทให้ ${club.name} ตามสัญญา`;
      humbleStats = { teammateDelta: 5, reputationDelta: 0, moraleDelta: 2, managerDelta: 4, boardDelta: 4, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 5, moraleDelta: 1, managerDelta: -2, boardDelta: -3, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 1, reputationDelta: 2, moraleDelta: 3, managerDelta: 3, boardDelta: 3, fatigueDelta: 0, addsNextMatchPressure: false };
      humbleResp = 'แฟนบอล บอร์ดบริหาร และโค้ชประทับใจในความจงรักภักดีของคุณมาก (+4 ผจก., +4 บอร์ด, +5 เพื่อน)';
      confidentResp = 'พาดหัวข่าวตลาดซื้อขายเดือดพล่าน! ชื่อเสียงของคุณพุ่งสูง (+5) แต่บอร์ดและห้องแต่งตัวแอบไม่พอใจเล็กน้อย';
      profResp = 'คำตอบที่รัดกุมแบบมืออาชีพช่วยลดข่าวลือและสร้างความเชื่อมั่นให้ทั้งบอร์ดและผู้จัดการทีม';
      break;
    }

    case 'NEXT_DERBY': {
      const nextOpp = ctx?.nextDerbyOpponentName ?? 'คู่ปรับร่วมเมือง';
      question = pickRandom([
        `สัปดาห์หน้า ${club.name} มีคิวลงทำศึกดาร์บี้แมตช์นัดหยุดโลกกับ ${nextOpp}! หลังผ่านเกมวันนี้ (${scoreStr}) คุณและทีมพร้อมแค่ไหนสำหรับเกมแห่งศักดิ์ศรี?`,
        `แฟนบอลเริ่มนับถอยหลังสู่ศึกใหญ่กับ ${nextOpp} ในนัดหน้าแล้ว คุณอยากฝากข้อความอะไรถึงคู่ปรับตลอดกาลก่อนเจอกันสัปดาห์หน้า?`,
      ]);
      humbleStyle = 'ให้เกียรติคู่แข่ง · รวมใจห้องแต่งตัว';
      confidentStyle = 'ประกาศสงคราม · ท้าชนดาร์บี้แมตช์';
      profStyle = 'เยือกเย็น · เน้นฟื้นฟูร่างกายรับศึกหนัก';
      humbleQuote = `${nextOpp} เป็นทีมที่แข็งแกร่งเสมอ เกมดาร์บี้วัดกันที่ความสามัคคีและการช่วยกันเล่นของทุกคนในทีม ${club.name}`;
      confidentQuote = `ผมรอวันดวลกับ ${nextOpp} มานานแล้ว! สัปดาห์หน้าเตรียมตัวเจอเกมที่ดุเดือดที่สุดจากผมได้เลย เราไม่ยอมแพ้คาบ้านแน่นอน`;
      profQuote = `ดาร์บี้แมตช์ตัดสินกันที่รายละเอียดเล็กน้อย สัปดาห์นี้เราจะโฟกัสที่การฟื้นตัวและวางแผนแท็กติกให้รัดกุมที่สุด`;
      humbleStats = { teammateDelta: 5, reputationDelta: 1, moraleDelta: 2, managerDelta: 3, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: 1, reputationDelta: 4, moraleDelta: 3, managerDelta: 0, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 1, reputationDelta: 1, moraleDelta: 4, managerDelta: 3, boardDelta: 2, fatigueDelta: -2, addsNextMatchPressure: false };
      break;
    }

    case 'TITLE_RACE': {
      question = pickRandom([
        `ตอนนี้ ${club.name} รั้งอันดับ ${clubRank} ในช่วงโค้งสุดท้ายลุ้นแชมป์ ทุกแต้มมีค่าดั่งทอง หลังเกม ${scoreStr} คุณรับมือกับแรงกดดันในการลุ้นถ้วยแชมป์อย่างไร?`,
        `เส้นทางสู่แชมป์ ${sig.league.name} เดือดถึงขีดสุด! จากผลงานวันนี้คุณเชื่อมั่นแค่ไหนว่า ${club.name} จะเข้าป้ายคว้าแชมป์ได้สำเร็จ?`,
      ]);
      humbleQuote = `เรามองทีละนัดและไม่ประมาทใครเลย สิ่งสำคัญคือทุกคนในห้องแต่งตัวต้องจับมือกันสู้จนจบฤดูกาล`;
      confidentQuote = `ความกดดันมีไว้สำหรับทีมที่ไม่พร้อมเป็นแชมป์! ผมและ ${club.name} แกร่งพอที่จะคว้าโทรฟี่ใบนี้มาครองให้ได้`;
      profQuote = `ประสบการณ์ในเกมใหญ่ช่วงท้ายฤดูกาลสอนให้เรานิ่งที่สุด รักษาความสม่ำเสมอและวินัยเกมรับเกมรุกไว้เป็นพอ`;
      humbleStats = { teammateDelta: 5, reputationDelta: 0, moraleDelta: 2, managerDelta: 3, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: 0, reputationDelta: 4, moraleDelta: 3, managerDelta: 1, boardDelta: 3, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 1, reputationDelta: 1, moraleDelta: 5, managerDelta: 2, boardDelta: 3, fatigueDelta: -1, addsNextMatchPressure: false };
      break;
    }

    case 'RELEGATION': {
      question = pickRandom([
        `สถานการณ์บนตาราง (${club.name} อันดับ ${clubRank}/${totalTeams}) ยังน่าเป็นห่วง หลังจบเกม ${scoreStr} คุณอยากส่งเสียงปลุกใจทีมและแฟนบอลในการหนีตกชั้นอย่างไร?`,
        `ทุกเกมจากนี้คือรอบชิงชนะเลิศสำหรับ ${club.name} ในการอยู่รอดใน ${sig.league.name} คุณมองสภาพจิตใจของทีมตอนนี้เป็นอย่างไร?`,
      ]);
      humbleQuote = `ไม่มีใครยอมแพ้แน่นอนครับ ในห้องแต่งตัวทุกคนรู้หน้าที่และพร้อมวิ่งถวายหัวเพื่อพา ${club.name} อยู่รอดให้ได้`;
      confidentQuote = `ผมไม่เชื่อว่าทีมอย่าง ${club.name} จะตกชั้น! นัดต่อๆ ไปผมจะแบกเกมรุกพาทีมโกยแต้มหนีโซนแดงให้ทุกคนดูเอง`;
      profQuote = `เราต้องคุมสติ อย่าตื่นตระหนกกับตารางคะแนน และเก็บแต้มสำคัญทีละเกมด้วยระเบียบวินัย`;
      humbleStats = { teammateDelta: 6, reputationDelta: 0, moraleDelta: 3, managerDelta: 3, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: -1, reputationDelta: 3, moraleDelta: 4, managerDelta: 1, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 2, reputationDelta: 1, moraleDelta: 4, managerDelta: 4, boardDelta: 3, fatigueDelta: 0, addsNextMatchPressure: false };
      break;
    }

    case 'DISCIPLINE_CRISIS': {
      question = sig.hasRedCard
        ? `เหตุการณ์ใบแดงในเกม ${scoreStr} ส่งผลกระทบต่อทีมอย่างหนัก หลังเกมคุณรู้สึกอย่างไรกับวินัยในสนามและเสียงวิจารณ์จากแฟนบอล?`
        : `แฟนบอลบางส่วนวิจารณ์ฟอร์มของคุณในวันนี้ (เรตติ้ง ${ratingStr}) ว่าหายไปจากเกมพอสมควร คุณอยากตอบโต้หรือชี้แจงเรื่องนี้อย่างไร?`;
      humbleStyle = 'ขอโทษและรับผิดชอบ · ก้มหน้าทำงานหนัก';
      confidentStyle = 'ไม่หวั่นคำวิจารณ์ · ประกาศแก้มือนัดหน้า';
      profStyle = 'ทบทวนข้อผิดพลาด · เน้นปรับแท็กติกกับโค้ช';
      humbleQuote = sig.hasRedCard
        ? `ผมเสียใจและขอรับผิดชอบต่อเหตุการณ์ที่เกิดขึ้นครับ ขอโทษเพื่อนร่วมทีม โค้ช และแฟนบอลทุกคน ผมจะไม่ให้เกิดซ้ำอีก`
        : `วันนี้ผมเล่นไม่ได้ตามมาตรฐานตัวเองจริงๆ ต้องขอโทษเพื่อนร่วมทีมและแฟนบอล ผมจะกลับไปซ้อมหนักกว่าเดิมสองเท่า`;
      confidentQuote = `เสียงวิจารณ์เป็นเรื่องปกติของฟุตบอล ใครที่คิดว่าผมหมดไฟแล้ว รอดูคำตอบของผมในสนามนัดหน้าได้เลย!`;
      profQuote = `ผมพร้อมรับฟังคำแนะนำจากโค้ชและดูเทปการเล่นย้อนหลังทันที เพื่อแก้ไขจุดบกพร่องให้เร็วที่สุด`;
      humbleStats = { teammateDelta: 4, reputationDelta: 0, moraleDelta: 1, managerDelta: 4, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: -2, reputationDelta: 3, moraleDelta: 2, managerDelta: -2, boardDelta: -1, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 2, reputationDelta: 1, moraleDelta: 3, managerDelta: 5, boardDelta: 2, fatigueDelta: -1, addsNextMatchPressure: false };
      humbleResp = 'ความจริงใจและการยอมรับผิดอย่างลูกผู้ชายช่วยกู้ศรัทธาจากเพื่อนร่วมทีมและผู้จัดการทีมได้ทันควัน';
      confidentResp = 'คำตอบสุดดื้อดึงกลายเป็นไวรัลทันที ชื่อเสียงขยับขึ้นแต่ความสัมพันธ์กับโค้ชตึงเครียดขึ้นและแรงกดดันนัดหน้าพุ่งสูง!';
      profResp = 'ผู้จัดการทีมพอใจที่คุณเลือกหันหน้าเข้าห้องวิเคราะห์แท็กติกแทนการโต้เถียงผ่านสื่อ (+5 ผจก.)';
      break;
    }

    case 'PRESSURE_RESPONSE': {
      question = match.rating >= 7.4
        ? `ก่อนเกมนี้สื่อจับตามองคุณหนักมากหลังคำท้าทายนัดก่อน แต่วันนี้คุณตอบกลับด้วยเรตติ้ง ${ratingStr}! รู้สึกสะใจหรือโล่งใจแค่ไหน?`
        : `หลังเคยส่งสารท้าทายคู่แข่งก่อนหน้านี้ เกมนี้คุณเจอประกบติดจนจบที่เรตติ้ง ${ratingStr} คุณมองแรงกดดันจากสื่อเหล่านี้อย่างไร?`;
      humbleQuote = `ผมไม่เคยคิดเรื่องพิสูจน์ตัวเองกับสื่อเลย แค่ทำหน้าที่ให้ดีที่สุดเพื่อเพื่อนร่วมทีม ${club.name} ก็พอแล้วครับ`;
      confidentQuote = match.rating >= 7.4
        ? `ผมบอกแล้วว่าพูดจริงทำจริง! แรงกดดันยิ่งมากเท่าไหร่ ผมยิ่งเล่นดีขึ้นเท่านั้น นัดหน้าก็เข้ามาเลย!`
        : `เกมเดียวตัดสินอะไรไม่ได้หรอกครับ ยิ่งสื่อวิจารณ์มากเท่าไหร่ ผมยิ่งกระหายที่จะกลับมาตอกกลับในนัดหน้า!`;
      profQuote = `คำพูดในห้องแถลงข่าวเป็นส่วนหนึ่งของกีฬา แต่สิ่งเดียวที่สำคัญคือการคุมสมาธิและรักษาความฟิตในสนามซ้อม`;
      humbleStats = { teammateDelta: 5, reputationDelta: 1, moraleDelta: 2, managerDelta: 3, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: 0, reputationDelta: 4, moraleDelta: 2, managerDelta: 0, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 1, reputationDelta: 1, moraleDelta: 5, managerDelta: 2, boardDelta: 2, fatigueDelta: -1, addsNextMatchPressure: false };
      break;
    }

    case 'PLAYMAKER': {
      question = pickRandom([
        `${match.playerAssists} แอสซิสต์ในเกมเดียว! วิชั่นการจ่ายบอลของคุณวันนี้ฉีกแนวรับ ${opp.name} ขาดกระจุย เบื้องหลังการปั้นเกมระดับนี้มาจากไหน?`,
        `แม้เกมนี้ (${scoreStr}) คุณจะเน้นบทบาทจอมทัพสร้างโอกาสให้เพื่อนถึง ${match.playerAssists} ประตู คุณสนุกกับบทบาทนี้แค่ไหน?`,
      ]);
      humbleQuote = `ผมจ่ายให้สวยได้ก็เพราะกองหน้าและปีกของเราวิ่งทำทางได้ฉลาดมาก เครดิตครึ่งหนึ่งต้องยกให้คนจบสกอร์ครับ`;
      confidentQuote = `ผมมองเห็นช่องว่างที่คนอื่นมองไม่เห็นเสมอ แค่เพื่อนวิ่งตามจังหวะของผมได้ ประตูก็เกิดขึ้นเองครับ`;
      profQuote = `การซ้อมรูปแบบการเข้าทำร่วมกันทุกสัปดาห์ช่วยให้เราเข้าใจจังหวะของกันและกันโดยไม่ต้องมองหน้าเลย`;
      humbleStats = { teammateDelta: 6, reputationDelta: 1, moraleDelta: 1, managerDelta: 2, boardDelta: 0, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: -1, reputationDelta: 4, moraleDelta: 2, managerDelta: 0, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 3, reputationDelta: 1, moraleDelta: 4, managerDelta: 3, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false };
      break;
    }

    case 'GK_WALL': {
      question = `คลีนชีตสุดเหนียวแน่น (เรตติ้ง ${ratingStr}) ในเกม ${scoreStr}! จังหวะเซฟสำคัญวันนี้ช่วยชีวิต ${club.name} ไว้หลายครั้ง คุณสั่งการแนวรับอย่างไรบ้าง?`;
      humbleQuote = `คลีนชีตเป็นรางวัลของกองหลังและมิดฟิลด์ทุกคนที่ช่วยกันบล็อกลูกยิงครับ ผมแค่ทำหน้าที่ด่านสุดท้ายให้ดีที่สุด`;
      confidentQuote = `วันที่ผมยืนเฝ้าเสาด้วยสมาธิแบบนี้ ต่อให้ยิงเข้ามาอีกกี่ลูก ผมก็มั่นใจว่าปัดป้องได้หมดแน่นอน!`;
      profQuote = `การสื่อสารตลอด 90 นาทีและการศึกษาจุดเด่นของกองหน้าคู่แข่งก่อนเกมช่วยให้เราอ่านจังหวะได้แม่นยำขึ้น`;
      humbleStats = { teammateDelta: 6, reputationDelta: 1, moraleDelta: 2, managerDelta: 2, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: 0, reputationDelta: 4, moraleDelta: 3, managerDelta: 0, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 2, reputationDelta: 1, moraleDelta: 5, managerDelta: 3, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: false };
      break;
    }

    case 'NATIONAL': {
      question = pickRandom([
        `หลังจบเกมระดับทีมชาติในรายการ ${stageName} (${scoreStr}) คุณประเมินผลงานและสภาพจิตใจของตัวเองก่อนเกมสำคัญนัดต่อไปอย่างไร?`,
        `แฟนบอลทั้งประเทศจับตามองผลงานของคุณในเสื้อทีมชาติวันนี้ (เรตติ้ง ${ratingStr}) แรงสนับสนุนเหล่านี้มีความหมายกับคุณแค่ไหน?`,
      ]);
      humbleQuote = `การรับใช้ชาติคือเกียรติยศสูงสุดครับ ทุกอย่างเกิดขึ้นได้เพราะเพื่อนร่วมทีมชาติทุกคนช่วยกันสู้เพื่อธงบนหน้าอก`;
      confidentQuote = `ผมพร้อมแบกความคาดหวังของแฟนบอลทั้งประเทศเสมอ เกมระดับนานาชาตินี่แหละคือเวทีที่ผมอยากเปล่งประกายที่สุด!`;
      profQuote = `โปรแกรมทีมชาติเข้มข้นมาก สิ่งสำคัญคือการดูแลสภาพร่างกายให้ฟิตสมบูรณ์และปรับตัวเข้ากับแท็กติกโค้ชทีมชาติให้เร็วที่สุด`;
      humbleStats = { teammateDelta: 5, reputationDelta: 2, moraleDelta: 2, managerDelta: 1, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: 0, reputationDelta: 5, moraleDelta: 2, managerDelta: 0, boardDelta: 1, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 1, reputationDelta: 2, moraleDelta: 5, managerDelta: 2, boardDelta: 1, fatigueDelta: -2, addsNextMatchPressure: false };
      break;
    }

    case 'EUROPEAN': {
      question = pickRandom([
        `ค่ำคืนฟุตบอลยุโรป (${stageName}) เต็มไปด้วยสายตาจากแฟนบอลทั่วทวีป หลังเกม ${scoreStr} คุณมองก้าวต่อไปของตัวเองและทีมอย่างไร?`,
        `จังหวะความเร็วและแท็กติกในเวทียุโรปต่างจากเกมลีกพอสมควร คุณปรับตัวกับเกมใหญ่ระดับทวีปค่ำคืนนี้อย่างไร?`,
      ]);
      humbleQuote = `เวทียุโรปไม่มีเกมง่ายเลยครับ เราต้องขอบคุณทีมงานและเพื่อนร่วมทีมที่ช่วยกันสู้ทุกตารางนิ้วในสนาม`;
      confidentQuote = `นี่คือเวทีระดับสูงสุดที่ผมคู่ควร! ยิ่งเจอทีมแกร่งจากต่างลีก ผมยิ่งสนุกที่จะพิสูจน์ฝีเท้าให้ทั้งยุโรปได้เห็น`;
      profQuote = `ต้องรีบสลับโฟกัสกลับสู่โปรแกรมถัดไปทันที รักษาความสดของร่างกายและวิเคราะห์จุดแข็งจุดอ่อนของคู่แข่งให้ละเอียด`;
      humbleStats = { teammateDelta: 5, reputationDelta: 2, moraleDelta: 1, managerDelta: 2, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: 0, reputationDelta: 5, moraleDelta: 2, managerDelta: 0, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 1, reputationDelta: 2, moraleDelta: 4, managerDelta: 3, boardDelta: 3, fatigueDelta: -1, addsNextMatchPressure: false };
      break;
    }

    case 'DERBY': {
      question = pickRandom([
        `ศึกดาร์บี้แมตช์กับ ${opp.name} เพิ่งจบลงด้วยสกอร์ ${match.teamScore}-${match.opponentScore} ท่ามกลางบรรยากาศสุดเดือด คุณอยากฝากอะไรถึงแฟนบอลหลังเกมแห่งศักดิ์ศรีนี้?`,
        `เกมดาร์บี้ตัดสินกันที่หัวใจและศักดิ์ศรีของเมือง! หลังผ่าน 90 นาทีอันดุเดือดกับ ${opp.name} คุณรู้สึกอย่างไรบ้าง?`,
      ]);
      humbleQuote = `ดาร์บี้แมตช์สู้กันด้วยหัวใจจริงๆ ครับ ขอบคุณเพื่อนทุกคนที่ทุ่มเทเกินร้อยและแฟนบอลที่ส่งเสียงเชียร์ไม่หยุด`;
      confidentQuote = `เมืองนี้มีสีเดียวเท่านั้นแหละครับ! ผมพร้อมชนกับ ${opp.name} ทุกเมื่อ และนัดหน้าเจอกันใหม่ผมก็มั่นใจว่าเราจะเหนือกว่าอีก!`;
      profQuote = `อารมณ์เกมดาร์บี้รุนแรงเสมอ แต่เราต้องคุมสติให้อยู่ในเกมและนำพลังบวกนี้ไปต่อยอดในโปรแกรมที่เหลือ`;
      humbleStats = { teammateDelta: 6, reputationDelta: 1, moraleDelta: 2, managerDelta: 2, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: false };
      confidentStats = { teammateDelta: 0, reputationDelta: 4, moraleDelta: 2, managerDelta: 0, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: true };
      profStats = { teammateDelta: 2, reputationDelta: 1, moraleDelta: 5, managerDelta: 3, boardDelta: 2, fatigueDelta: 0, addsNextMatchPressure: false };
      break;
    }

    case 'BIG_MATCH':
    default: {
      question = pickRandom([
        `เกมใหญ่ที่มีเดิมพันสูงกับ ${opp.name} จบลงด้วยสกอร์ ${match.teamScore}-${match.opponentScore} คุณมองความพร้อมและเป้าหมายของทีมในแมตช์ถัดไปอย่างไรบ้าง?`,
        `ความเข้มข้นของบิ๊กแมตช์วันนี้ทำให้แฟนบอลนั่งไม่ติดเลย คุณพอใจกับบทบาทของตัวเอง (เรตติ้ง ${ratingStr}) แค่ไหน?`,
      ]);
      humbleQuote = `เกมระดับนี้ทุกคนต้องช่วยกันเล่นเกมรับและเกมรุกเป็นหนึ่งเดียว ผมภูมิใจกับสปิริตของเพื่อนร่วมทีมทุกคนครับ`;
      confidentQuote = `ผมชอบเกมที่เดิมพันสูงแบบนี้เสมอ นัดต่อไปไม่ว่าจะเจอทีมไหน ผมพร้อมยกระดับตัวเองขึ้นไปอีกขั้นแน่นอน!`;
      profQuote = `แมตช์นี้จบลงแล้ว สิ่งสำคัญที่สุดคือการฟื้นฟูร่างกาย วิเคราะห์รายละเอียด และรักษามาตรฐานให้ดีขึ้นในเกมหน้า`;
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
// VARIED ROUTINE POST-MATCH INTERVIEW (15+ QUESTIONS FOR NON-BIG-MATCH WEEKS)
// ============================================================================

export function buildVariedPostMatchInterview(save: CareerSave, match: MatchResult): PostMatchInterview {
  const club = getClubById(match.clubId);
  const opp = getClubById(match.opponentId);
  const scoreline = `${club.name} ${match.teamScore} - ${match.opponentScore} ${opp.name}`;
  const sig = analyzeMatchSignals(save, match);

  let matchTone: PostMatchInterview['matchTone'];
  if (match.rating === 0) {
    matchTone = 'sideline';
  } else if (match.teamScore > match.opponentScore) {
    matchTone = match.motm || match.playerGoals >= 2 || match.rating >= 8.0 ? 'win_star' : 'win';
  } else if (match.teamScore === match.opponentScore) {
    matchTone = 'draw';
  } else {
    matchTone = 'loss';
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
      `${save.player.name}! ฟอร์มระดับ ${match.rating.toFixed(1)} เหนือ ${opp.name} วันนี้ คุณเตรียมตัวก่อนลงสนามอย่างไรถึงเฉียบคมขนาดนี้?`,
      `ผลงานอันยอดเยี่ยม (${match.playerGoals}G · ${match.playerAssists}A) พา ${club.name} เก็บชัยชนะสุดสวย คุณอยากมอบฟอร์มนี้ให้ใครเป็นพิเศษไหม?`,
      `สื่อยกให้คุณเป็นหัวใจสำคัญของเกมวันนี้กับ ${opp.name} คุณคิดว่าฟอร์มของตัวเองกำลังก้าวสู่จุดที่ดีที่สุดแล้วหรือยัง?`,
    ]);
  } else if (matchTone === 'win') {
    reporterLabel = pickRandom([
      'ผู้สื่อข่าวหลังเกมลีก (Post-Match Flash)',
      'นักข่าวประจำสโมสร (Club Press Zone)',
      'รายการวิเคราะห์บอลหลังเกม (Pitch Report)',
    ]);
    question = pickRandom([
      `ยินดีกับ 3 แต้มเหนือ ${opp.name} (${match.teamScore}-${match.opponentScore}) ด้วยครับ อะไรคือจุดเปลี่ยนที่ทำให้ ${club.name} เก็บชัยได้สำเร็จ?`,
      `ชัยชนะวันนี้ช่วยเติมความมั่นใจให้ทีมแค่ไหนกับการแข่งขันที่กำลังเข้มข้นใน ${sig.league.name}?`,
      `${club.name} เล่นได้มีวินัยมากในเกมกับ ${opp.name} คุณมองความเข้าขากันระหว่างคุณกับเพื่อนร่วมทีมวันนี้อย่างไร?`,
      `แม้จะเป็นเกมที่ต้องออกแรงหนักกับ ${opp.name} แต่สุดท้ายทีมก็ปิดเกมได้ คุณพอใจกับแท็กติกวันนี้แค่ไหน?`,
    ]);
  } else if (matchTone === 'draw') {
    reporterLabel = pickRandom([
      'นักข่าวประจำสโมสร (Press Room)',
      'ผู้สื่อข่าวสายตรง (Mixed Zone)',
    ]);
    question = pickRandom([
      `ผลเสมอ ${match.teamScore}-${match.opponentScore} กับ ${opp.name} วันนี้ คุณรู้สึกเสียดาย 2 แต้มที่หลุดมือไปหรือพอใจกับ 1 คะแนน?`,
      `เกมสูสีตลอด 90 นาทีกับ ${opp.name} มีจังหวะไหนที่คุณคิดว่า ${club.name} น่าจะทำได้ดีกว่านี้เพื่อคว้าชัยชนะ?`,
      `แบ่งแต้มกันไปในเกม ${scoreline} คุณมองสภาพความฟิตและจังหวะการเข้าทำของทีมตอนนี้เป็นอย่างไรบ้าง?`,
    ]);
  } else if (matchTone === 'loss') {
    reporterLabel = pickRandom([
      'ผู้สื่อข่าวสายตรง (Post-Match Pressure)',
      'นักข่าวหน้าอุโมงค์ (Tunnel Interview)',
    ]);
    question = pickRandom([
      `ความพ่ายแพ้ต่อ ${opp.name} (${match.teamScore}-${match.opponentScore}) สร้างความผิดหวังให้แฟนบอลพอสมควร คุณอยากฝากอะไรหลังจบเกมนี้?`,
      `หลังเกมที่พ่ายให้กับ ${opp.name} โค้ชได้พูดอะไรในห้องแต่งตัวบ้าง และทีมจะกลับมาแก้ตัวอย่างไรในสัปดาห์หน้า?`,
      `เกมนี้จังหวะเข้าทำของ ${club.name} ดูติดขัดกว่าปกติ คุณมองว่าอะไรคือบทเรียนสำคัญที่ต้องรีบแก้ไขก่อนนัดต่อไป?`,
    ]);
  } else {
    reporterLabel = 'นักข่าวหน้าทางออกสนาม (Mixed Zone)';
    question =
      save.player.injuryWeeks > 0
        ? pickRandom([
            `แม้เกมนี้ (${scoreline}) คุณจะยังลงสนามไม่ได้เพราะอาการบาดเจ็บ สภาพร่างกายและความพร้อมตอนนี้เป็นอย่างไรบ้าง?`,
            `แฟนบอลคิดถึงคุณในสนามมาก ช่วงพักฟื้นอาการบาดเจ็บนี้คุณดูแลสภาพจิตใจและร่างกายอย่างไร?`,
          ])
        : pickRandom([
            `เกมนี้ (${scoreline}) คุณไม่ได้โอกาสลงสนามเลย รู้สึกอย่างไรกับสถานการณ์และการแข่งขันแย่งตำแหน่งในทีมตอนนี้?`,
            `การนั่งดูเพื่อนเล่นจากซุ้มม้านั่งสำรองครบ 90 นาทีในเกมนี้ ทำให้คุณมองเห็นอะไรที่จะนำไปปรับใช้เมื่อได้รับโอกาสบ้าง?`,
          ]);
  }

  let options: [PostMatchInterviewOption, PostMatchInterviewOption, PostMatchInterviewOption];

  if (matchTone === 'win_star') {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · เน้นทีมเวิร์ก',
        quote: `ชัยชนะวันนี้เป็นของเพื่อนร่วมทีมทุกคนครับ ผมแค่ทำหน้าที่ตามแท็กติกโค้ชให้ดีที่สุด`,
        effectHint: 'เพื่อน +5 · ผจก. +4 · ขวัญ +3 · ล้า -2%',
        moraleDelta: 3,
        fatigueDelta: -2,
        reputationDelta: 2,
        managerDelta: 4,
        boardDelta: 2,
        teammateDelta: 5,
        responseText: 'ห้องแต่งตัวและสตาฟฟ์โค้ชปลื้มกับความถ่อมตัวของคุณ บรรยากาศในทีมยอดเยี่ยมมาก',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ส่งสารท้าทาย',
        quote: `ผมซ้อมหนักเพื่อจังหวะแบบนี้โดยเฉพาะ และนี่เป็นแค่จุดเริ่มต้น คู่แข่งรายต่อไปเตรียมรับมือไว้ได้เลย`,
        effectHint: 'ชื่อเสียง +7 · ขวัญ +6 · บอร์ด +3 · ล้า +2%',
        moraleDelta: 6,
        fatigueDelta: 2,
        reputationDelta: 7,
        managerDelta: 0,
        boardDelta: 3,
        teammateDelta: -1,
        responseText: 'คำพูดสุดมั่นใจของคุณขึ้นพาดหัวข่าวหน้าหนึ่งทันที แฟนบอลและสื่อจับตามองคุณหนักขึ้น',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `เสียงเชียร์จากอัฒจันทร์พาเราผ่านเกมนี้ไปได้! ขอบคุณแฟน ${club.name} ที่ส่งพลังให้เราตลอด 90 นาที`,
        effectHint: 'ขวัญ +5 · ชื่อเสียง +4 · บอร์ด +4 · เพื่อน +2',
        moraleDelta: 5,
        fatigueDelta: 1,
        reputationDelta: 4,
        managerDelta: 2,
        boardDelta: 4,
        teammateDelta: 2,
        responseText: 'แฟนบอลส่งเสียงเฮกึกก้อง บอร์ดบริหารพอใจกับความเชื่อมโยงระหว่างคุณกับกองเชียร์',
      },
    ];
  } else if (matchTone === 'win') {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · เน้นแท็กติก',
        quote: `เกมรับและความมีวินัยของทุกคนคือหัวใจสำคัญ เราต้องรีบฟื้นฟูร่างกายเพื่อพร้อมสำหรับสัปดาห์หน้า`,
        effectHint: 'ผจก. +4 · เพื่อน +4 · ขวัญ +2 · ล้า -3%',
        moraleDelta: 2,
        fatigueDelta: -3,
        reputationDelta: 1,
        managerDelta: 4,
        boardDelta: 2,
        teammateDelta: 4,
        responseText: 'ผู้จัดการทีมพยักหน้าเห็นด้วยกับความเป็นมืออาชีพและความมีวินัยของคุณ',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ย้ำมาตรฐานทีม',
        quote: `เรารู้ศักยภาพของทีมดีว่าเหนือกว่า และเรายังยกระดับเกมรุกให้ดุดันกว่านี้ได้อีกแน่นอน`,
        effectHint: 'ชื่อเสียง +5 · ขวัญ +4 · ล้า +2%',
        moraleDelta: 4,
        fatigueDelta: 2,
        reputationDelta: 5,
        managerDelta: 1,
        boardDelta: 2,
        teammateDelta: 0,
        responseText: 'สื่อกีฬาชื่นชมทัศนคติของผู้ชนะที่ไม่เคยหยุดพัฒนาตัวเอง',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `3 แต้มนี้ขอมอบให้แฟนบอลทุกคน เราจะเดินหน้าเก็บชัยชนะต่อเนื่องไปด้วยกัน!`,
        effectHint: 'ขวัญ +5 · เพื่อน +3 · ชื่อเสียง +3 · บอร์ด +3',
        moraleDelta: 5,
        fatigueDelta: 1,
        reputationDelta: 3,
        managerDelta: 2,
        boardDelta: 3,
        teammateDelta: 3,
        responseText: 'ข้อความปลุกใจสร้างความฮึกเหิมทั้งในห้องแต่งตัวและบนโลกออนไลน์',
      },
    ];
  } else if (matchTone === 'draw') {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · มองแง่บวก',
        quote: `${opp.name} เล่นได้รัดกุมมาก การไม่แพ้ในเกมแบบนี้ยังเป็นคะแนนสำคัญ เราจะกลับไปปรับรายละเอียดในสนามซ้อม`,
        effectHint: 'ผจก. +3 · เพื่อน +3 · ขวัญ +2 · ล้า -3%',
        moraleDelta: 2,
        fatigueDelta: -3,
        reputationDelta: 1,
        managerDelta: 3,
        boardDelta: 1,
        teammateDelta: 3,
        responseText: 'คำตอบที่สุขุมช่วยลดความตึงเครียดหลังเกมและช่วยให้ทีมเดินหน้าต่ออย่างสงบ',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ประกาศแก้ตัว',
        quote: `พูดตามตรงผมไม่พอใจกับ 1 แต้ม นัดหน้าผมจะพาทีมกลับมาเก็บ 3 แต้มเต็มให้ได้`,
        effectHint: 'ชื่อเสียง +4 · ขวัญ +3 · ผจก. -1 · ล้า +3%',
        moraleDelta: 3,
        fatigueDelta: 3,
        reputationDelta: 4,
        managerDelta: -1,
        boardDelta: 2,
        teammateDelta: 0,
        responseText: 'ความกระหายชัยชนะของคุณถูกใจสื่อและแฟนบอล แม้โค้ชจะมองว่ากดดันตัวเองมากไปนิด',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `ยังมีอีกหลายเกมให้สู้! ขอบคุณกองเชียร์ที่อยู่เคียงข้าง นัดหน้าเราขอเสียงเชียร์ให้ดังกว่าเดิม`,
        effectHint: 'ขวัญ +4 · เพื่อน +2 · บอร์ด +2 · ชื่อเสียง +2',
        moraleDelta: 4,
        fatigueDelta: 1,
        reputationDelta: 2,
        managerDelta: 2,
        boardDelta: 2,
        teammateDelta: 2,
        responseText: 'เสียงตอบรับจากแฟนบอลอบอุ่น ช่วยรักษาขวัญกำลังใจทีมก่อนสัปดาห์ถัดไป',
      },
    ];
  } else if (matchTone === 'loss') {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · ยอมรับความผิดพลาด',
        quote: `วันนี้เราทำได้ไม่ดีพอเอง ทั้งทีมต้องยอมรับความจริงและก้มหน้าทำงานหนักขึ้นเพื่อแก้ไขข้อผิดพลาด`,
        effectHint: 'ผจก. +4 · เพื่อน +4 · ขวัญ +1 · ล้า -2%',
        moraleDelta: 1,
        fatigueDelta: -2,
        reputationDelta: 2,
        managerDelta: 4,
        boardDelta: 1,
        teammateDelta: 4,
        responseText: 'การรับผิดชอบร่วมกันแบบมืออาชีพช่วยให้สปิริตในห้องแต่งตัวไม่แตกสลาย',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · ท้าทายเสียงวิจารณ์',
        quote: `ฟุตบอลวัดกันที่ระยะยาว ใครที่สบประมาท ${club.name} วันนี้ รอดูฟอร์มของเราในนัดหน้าได้เลย`,
        effectHint: 'ชื่อเสียง +5 · ขวัญ +4 · ผจก. -2 · ล้า +4%',
        moraleDelta: 4,
        fatigueDelta: 4,
        reputationDelta: 5,
        managerDelta: -2,
        boardDelta: 1,
        teammateDelta: -1,
        responseText: 'คำท้าทายเรียกกระแสฮือฮาในสื่อ ช่วยปลุกไฟนักสู้ในตัวคุณแม้จะเพิ่มแรงกดดัน',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `เราเจ็บปวดไม่แพ้แฟนบอลทุกคนครับ ได้โปรดอย่าเพิ่งหมดศรัทธา พวกเราจะกลับมาแข็งแกร่งกว่าเดิมแน่นอน`,
        effectHint: 'ขวัญ +5 · เพื่อน +3 · บอร์ด +3 · ชื่อเสียง +3',
        moraleDelta: 5,
        fatigueDelta: 1,
        reputationDelta: 3,
        managerDelta: 2,
        boardDelta: 3,
        teammateDelta: 3,
        responseText: 'แฟนบอลซาบซึ้งในความจริงใจและกลับมาส่งกำลังใจให้สโมสรเดินหน้าต่อ',
      },
    ];
  } else {
    options = [
      {
        id: 'humble',
        style: 'humble',
        styleLabel: 'ถ่อมตัว · เคารพการตัดสินใจ',
        quote: `ผมเคารพการตัดสินใจของโค้ชและทีมแพทย์เสมอ ตอนนี้ขอโฟกัสกับการฟื้นตัวและสนับสนุนเพื่อนเต็มที่`,
        effectHint: 'ผจก. +5 · เพื่อน +4 · ขวัญ +2 · ล้า -3%',
        moraleDelta: 2,
        fatigueDelta: -3,
        reputationDelta: 1,
        managerDelta: 5,
        boardDelta: 2,
        teammateDelta: 4,
        responseText: 'ทัศนคติที่น่านับถือช่วยฟื้นความสัมพันธ์กับผู้จัดการทีมได้อย่างดี',
      },
      {
        id: 'confident',
        style: 'confident',
        styleLabel: 'มั่นใจ · กระหายลงสนาม',
        quote: `ผมมั่นใจในฝีเท้าของตัวเองและพร้อมจะทวงตำแหน่งตัวจริงกลับมาทันทีที่ได้รับโอกาส`,
        effectHint: 'ชื่อเสียง +4 · ขวัญ +4 · ผจก. -1 · ล้า +2%',
        moraleDelta: 4,
        fatigueDelta: 2,
        reputationDelta: 4,
        managerDelta: -1,
        boardDelta: 1,
        teammateDelta: 0,
        responseText: 'สื่อจับตาดูความกระหายในการลงเล่นของคุณเพื่อรอพิสูจน์ตัวในเกมหน้า',
      },
      {
        id: 'rally',
        style: 'rally',
        styleLabel: 'ปลุกใจแฟนบอล',
        quote: `ขอบคุณทุกข้อความที่ส่งมาให้กำลังใจครับ ผมจะรีบกลับมาสร้างความสุขให้แฟนบอลในสนามเร็วๆ นี้`,
        effectHint: 'ขวัญ +5 · ชื่อเสียง +3 · บอร์ด +2',
        moraleDelta: 5,
        fatigueDelta: 0,
        reputationDelta: 3,
        managerDelta: 2,
        boardDelta: 2,
        teammateDelta: 2,
        responseText: 'กำลังใจจากแฟนบอลช่วยเติมพลังใจให้คุณกลับมาฟิตซ้อมได้อย่างมุ่งมั่น',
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
