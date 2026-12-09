import { getClubById, getLeagueById } from '../data/worldData';
import {
  Club,
  FormationType,
  MatchRosterPlayer,
  MatchTeamRoster,
  PlayerProfile,
  Position,
  SquadRole,
  SquadTeammate,
  TeamChemistrySummary,
  TeammateBondRole,
} from '../types/game';

interface NamePool {
  first: string[];
  last: string[];
}

const NAME_POOLS: Record<string, NamePool> = {
  THA: {
    first: ['Kittipong', 'Channarong', 'Somchai', 'Chanathip', 'Supachai', 'Sarach', 'Theerathon', 'Teerasil', 'Pansa', 'Kritsada', 'Ekanit', 'Suphanat', 'Worachit', 'Narubadin', 'Peeradon', 'Phitiwat', 'Nattapong', 'Anan', 'Poramet', 'Teerasak', 'Jaroensak', 'Seksan', 'Thanawat', 'Chalermsak'],
    last: ['Srisai', 'Jaided', 'Songkrasin', 'Bunmathan', 'Dangda', 'Yooyen', 'Hemviboon', 'Kaman', 'Panya', 'Mueanta', 'Kanitsribampen', 'Weerawatnodom', 'Chamdol', 'Sukjitthammakul', 'Promsawat', 'Thongchai', 'Arjvirai', 'Wonggorn', 'Promsrikaew', 'Poeiphimai', 'Ratree', 'Tasa'],
  },
  JPN: {
    first: ['Takumi', 'Kaoru', 'Takefusa', 'Ritsu', 'Daichi', 'Wataru', 'Ko', 'Ao', 'Ayase', 'Kyogo', 'Hidemasa', 'Junya', 'Yukinari', 'Zion', 'Shogo', 'Koki'],
    last: ['Minamino', 'Mitoma', 'Kubo', 'Doan', 'Kamada', 'Endo', 'Itakura', 'Tanaka', 'Ueda', 'Furuhashi', 'Morita', 'Ito', 'Sugawara', 'Suzuki', 'Taniguchi', 'Ogawa'],
  },
  KOR: {
    first: ['Min-jae', 'Kang-in', 'Jae-sung', 'Hee-chan', 'In-beom', 'Gue-sung', 'Young-woo', 'Hyeon-woo', 'Jin-su', 'Seung-ho', 'Jun-ho', 'Hyun-seok', 'Ji-sung', 'Tae-hwan'],
    last: ['Kim', 'Lee', 'Son', 'Hwang', 'Cho', 'Seol', 'Paik', 'Bae', 'Hong', 'Jung', 'Park', 'Kwon', 'Yoon', 'Song'],
  },
  SAU: {
    first: ['Salem', 'Saleh', 'Firas', 'Saud', 'Hassan', 'Mohamed', 'Abdulelah', 'Yasser', 'Nawaf', 'Sultan', 'Ali', 'Faisal', 'Nasser', 'Ayman'],
    last: ['Al-Dawsari', 'Al-Shehri', 'Al-Buraikan', 'Abdulhamid', 'Al-Tambakti', 'Kanno', 'Al-Malki', 'Al-Shahrani', 'Al-Aqidi', 'Al-Ghannam', 'Al-Bulayhi', 'Al-Ghamdi'],
  },
  IRN: {
    first: ['Mehdi', 'Sardar', 'Alireza', 'Saman', 'Saeid', 'Milad', 'Hossein', 'Majid', 'Ramin', 'Omid', 'Roozbeh', 'Amir'],
    last: ['Taremi', 'Azmoun', 'Jahanbakhsh', 'Ghoddos', 'Ezatolahi', 'Mohammadi', 'Kanaani', 'Hosseini', 'Rezaeian', 'Noorafkan', 'Cheshmi', 'Beiranvand'],
  },
  VNM: {
    first: ['Quang Hai', 'Hoang Duc', 'Tien Linh', 'Van Toan', 'Tuan Hai', 'Hung Dung', 'Ngoc Hai', 'Duy Manh', 'Van Hau', 'Thanh Chung', 'Filip', 'Van Lam'],
    last: ['Nguyen', 'Pham', 'Do', 'Que', 'Doan', 'Tran', 'Bui', 'Ho', 'Vu', 'Le', 'Dang'],
  },
  IDN: {
    first: ['Marselino', 'Asnawi', 'Pratama', 'Witan', 'Egy', 'Rizky', 'Jordi', 'Thom', 'Ragnar', 'Rafael', 'Maarten', 'Yakob'],
    last: ['Ferdinan', 'Mangkualam', 'Arhan', 'Sulaeman', 'Vikri', 'Ridho', 'Amat', 'Haye', 'Oratmangoen', 'Struick', 'Paes', 'Sayuri'],
  },
  ENG: {
    first: ['Harry', 'Jude', 'Bukayo', 'Declan', 'Phil', 'Cole', 'Ollie', 'Trent', 'Kieran', 'Marcus', 'Callum', 'Mason', 'Jarrod', 'Jack', 'Morgan', 'Levi'],
    last: ['Kane', 'Bellingham', 'Saka', 'Rice', 'Foden', 'Palmer', 'Watkins', 'Alexander', 'Trippier', 'Rashford', 'Wilson', 'Mount', 'Bowen', 'Grealish', 'Gibbs', 'Colwill'],
  },
  ESP: {
    first: ['Pedri', 'Gavi', 'Lamine', 'Rodri', 'Dani', 'Mikel', 'Alvaro', 'Ferran', 'Nico', 'Marc', 'Pau', 'Alejandro', 'Fabian', 'Martin', 'Unai'],
    last: ['Gonzalez', 'Hernandez', 'Olmo', 'Merino', 'Morata', 'Torres', 'Williams', 'Cucurella', 'Torres', 'Grimaldo', 'Ruiz', 'Zubimendi', 'Simon', 'Carvajal'],
  },
  GER: {
    first: ['Jamal', 'Florian', 'Kai', 'Joshua', 'Toni', 'Ilkay', 'Antonio', 'Jonathan', 'Nico', 'David', 'Pascal', 'Maximilian', 'Deniz', 'Manuel'],
    last: ['Musiala', 'Wirtz', 'Havertz', 'Kimmich', 'Kroos', 'Gundogan', 'Rudiger', 'Tah', 'Schlotterbeck', 'Raum', 'Gross', 'Beier', 'Undav', 'Neuer'],
  },
  FRA: {
    first: ['Kylian', 'Antoine', 'Aurelien', 'Eduardo', 'Ousmane', 'Marcus', 'William', 'Ibrahima', 'Jules', 'Theo', 'Mike', 'Adrien', 'Bradley', 'Randal'],
    last: ['Mbappe', 'Griezmann', 'Tchouameni', 'Camavinga', 'Dembele', 'Thuram', 'Saliba', 'Konate', 'Kounde', 'Hernandez', 'Maignan', 'Rabiot', 'Barcola', 'Kolo'],
  },
  ITA: {
    first: ['Nicolo', 'Federico', 'Alessandro', 'Lorenzo', 'Sandro', 'Davide', 'Gianluca', 'Matteo', 'Andrea', 'Riccardo', 'Gianluigi', 'Marco', 'Giacomo'],
    last: ['Barella', 'Chiesa', 'Bastoni', 'Pellegrini', 'Tonali', 'Frattesi', 'Scamacca', 'Retegui', 'Cambiaso', 'Calafiori', 'Donnarumma', 'Dimarco', 'Raspadori'],
  },
  POR: {
    first: ['Bruno', 'Bernardo', 'Rafael', 'Ruben', 'Joao', 'Vitinha', 'Diogo', 'Pedro', 'Nuno', 'Goncalo', 'Francisco', 'Matheus'],
    last: ['Fernandes', 'Silva', 'Leao', 'Dias', 'Neves', 'Ferreira', 'Jota', 'Neto', 'Mendes', 'Inacio', 'Conceicao', 'Costa'],
  },
  NED: {
    first: ['Virgil', 'Frenkie', 'Cody', 'Xavi', 'Tijjani', 'Denzel', 'Jeremie', 'Nathan', 'Micky', 'Memphis', 'Bart', 'Teun', 'Jurrien'],
    last: ['van Dijk', 'de Jong', 'Gakpo', 'Simons', 'Reijnders', 'Dumfries', 'Frimpong', 'Ake', 'van de Ven', 'Depay', 'Verbruggen', 'Koopmeiners', 'Timber'],
  },
  BEL: {
    first: ['Kevin', 'Romelu', 'Jeremy', 'Amadou', 'Youri', 'Leandro', 'Arthur', 'Wout', 'Timothy', 'Koen', 'Johan', 'Charles'],
    last: ['De Bruyne', 'Lukaku', 'Doku', 'Onana', 'Tielemans', 'Trossard', 'Theate', 'Faes', 'Castagne', 'Casteels', 'Bakayoko', 'De Ketelaere'],
  },
  CRO: {
    first: ['Luka', 'Mateo', 'Marcelo', 'Josko', 'Andrej', 'Lovro', 'Mario', 'Ante', 'Dominik', 'Borna', 'Josip', 'Martin'],
    last: ['Modric', 'Kovacic', 'Brozovic', 'Gvardiol', 'Kramaric', 'Majer', 'Pasalic', 'Budimir', 'Livakovic', 'Sosa', 'Stanisic', 'Baturina'],
  },
  BRA: {
    first: ['Vinicius', 'Rodrygo', 'Bruno', 'Lucas', 'Gabriel', 'Marquinhos', 'Danilo', 'Raphinha', 'Endrick', 'Savinho', 'Alisson', 'Ederson', 'Douglas'],
    last: ['Junior', 'Goes', 'Guimaraes', 'Paqueta', 'Martinelli', 'Magalhaes', 'Corrêa', 'Dias', 'Santos', 'Oliveira', 'Moraes', 'Luiz', 'Gomes'],
  },
  ARG: {
    first: ['Lionel', 'Julian', 'Lautaro', 'Alexis', 'Enzo', 'Rodrigo', 'Cristian', 'Lisandro', 'Nahuel', 'Emiliano', 'Alejandro', 'Thiago', 'Exequiel'],
    last: ['Messi', 'Alvarez', 'Martinez', 'Mac Allister', 'Fernandez', 'De Paul', 'Romero', 'Molina', 'Garnacho', 'Almada', 'Palacios', 'Paredes', 'Otamendi'],
  },
  COL: {
    first: ['Luis', 'James', 'Jhon', 'Richard', 'Jefferson', 'Daniel', 'Davinson', 'Camilo', 'Rafael', 'Mateus', 'Yaser', 'Juan'],
    last: ['Diaz', 'Rodriguez', 'Arias', 'Rios', 'Lerma', 'Munoz', 'Sanchez', 'Vargas', 'Borre', 'Uribe', 'Asprilla', 'Quintero'],
  },
  URU: {
    first: ['Federico', 'Darwin', 'Manuel', 'Rodrigo', 'Ronald', 'Jose', 'Mathias', 'Nahitan', 'Facundo', 'Sergio', 'Maximiliano', 'Nicolas'],
    last: ['Valverde', 'Nunez', 'Ugarte', 'Bentancur', 'Araujo', 'Gimenez', 'Olivera', 'Nandez', 'Pellistri', 'Rochet', 'De la Cruz'],
  },
  CHI: {
    first: ['Alexis', 'Eduardo', 'Ben', 'Dario', 'Marcelino', 'Erick', 'Paulo', 'Guillermo', 'Gabriel', 'Brayan', 'Victor', 'Diego'],
    last: ['Sanchez', 'Vargas', 'Brereton', 'Osorio', 'Nunez', 'Pulgar', 'Diaz', 'Maripan', 'Suazo', 'Cortes', 'Davila', 'Valdes'],
  },
  USA: {
    first: ['Christian', 'Weston', 'Tyler', 'Gio', 'Folarin', 'Timothy', 'Antonee', 'Sergino', 'Chris', 'Yunus', 'Matt', 'Ricardo', 'Brenden'],
    last: ['Pulisic', 'McKennie', 'Adams', 'Reyna', 'Balogun', 'Weah', 'Robinson', 'Dest', 'Richards', 'Musah', 'Turner', 'Pepi', 'Aaronson'],
  },
  MEX: {
    first: ['Santiago', 'Edson', 'Hirving', 'Orbelin', 'Luis', 'Cesar', 'Johan', 'Jorge', 'Julian', 'Raul', 'Guillermo', 'Alexis'],
    last: ['Gimenez', 'Alvarez', 'Lozano', 'Pineda', 'Chavez', 'Montes', 'Vasquez', 'Sanchez', 'Quinones', 'Jimenez', 'Ochoa', 'Vega'],
  },
  CAN: {
    first: ['Alphonso', 'Jonathan', 'Stephen', 'Cyle', 'Tajon', 'Alistair', 'Moise', 'Ismael', 'Maxime', 'Liam', 'Jacob', 'Richie'],
    last: ['Davies', 'David', 'Eustaquio', 'Larin', 'Buchanan', 'Johnston', 'Bombito', 'Kone', 'Crepeau', 'Millar', 'Shaffelburg', 'Laryea'],
  },
  CRC: {
    first: ['Keylor', 'Manfred', 'Joel', 'Francisco', 'Juan', 'Brandon', 'Warren', 'Alvaro', 'Orlando', 'Julio'],
    last: ['Navas', 'Ugalde', 'Campbell', 'Calvo', 'Vargas', 'Aguilera', 'Madrigal', 'Zamora', 'Galo', 'Cascante'],
  },
  JAM: {
    first: ['Leon', 'Michail', 'Demarai', 'Bobby', 'Ethan', 'Andre', 'Dexter', 'Shamar', 'Damion', 'Joel'],
    last: ['Bailey', 'Antonio', 'Gray', 'Decordova-Reid', 'Pinnock', 'Blake', 'Lembikisa', 'Nicholson', 'Lowe', 'Latibeaudiere'],
  },
  MAR: {
    first: ['Achraf', 'Hakim', 'Youssef', 'Sofyan', 'Brahim', 'Azzedine', 'Noussair', 'Nayef', 'Yassine', 'Bilal', 'Soufiane', 'Amine'],
    last: ['Hakimi', 'Ziyech', 'En-Nesyri', 'Amrabat', 'Diaz', 'Ounahi', 'Mazraoui', 'Aguerd', 'Bounou', 'El Khannouss', 'Rahimi', 'Adli'],
  },
  SEN: {
    first: ['Sadio', 'Kalidou', 'Ismaila', 'Nicolas', 'Pape', 'Idrissa', 'Edouard', 'Moussa', 'Habib', 'Iliman', 'Lamine'],
    last: ['Mane', 'Koulibaly', 'Sarr', 'Jackson', 'Sarr', 'Gueye', 'Mendy', 'Niakhate', 'Diallo', 'Ndiaye', 'Camara'],
  },
  NGA: {
    first: ['Victor', 'Ademola', 'Alex', 'Wilfred', 'Samuel', 'Calvin', 'Ola', 'Frank', 'Stanley', 'Tolu', 'Kelechi'],
    last: ['Osimhen', 'Lookman', 'Iwobi', 'Ndidi', 'Chukwueze', 'Bassey', 'Aina', 'Onyeka', 'Nwabali', 'Arokodare', 'Iheanacho'],
  },
  EGY: {
    first: ['Mohamed', 'Omar', 'Mahmoud', 'Mostafa', 'Tarek', 'Emam', 'Ahmed', 'Hamdy', 'Zizo', 'Marwan', 'Ramadan'],
    last: ['Salah', 'Marmoush', 'Trezeguet', 'Mohamed', 'Hamed', 'Ashour', 'Hegazi', 'Fathi', 'Sayed', 'Attia', 'Sobhi'],
  },
  CIV: {
    first: ['Sebastien', 'Franck', 'Nicolas', 'Seko', 'Simon', 'Evan', 'Odilon', 'Serge', 'Yahia', 'Oumar', 'Karim'],
    last: ['Haller', 'Kessie', 'Pepe', 'Fofana', 'Adingra', 'Ndicka', 'Kossounou', 'Aurier', 'Fofana', 'Diakite', 'Konate'],
  },
  RSA: {
    first: ['Percy', 'Ronwen', 'Teboho', 'Themba', 'Lyle', 'Mothobi', 'Aubrey', 'Khuliso', 'Sphephelo', 'Oswin'],
    last: ['Tau', 'Williams', 'Mokoena', 'Zwane', 'Foster', 'Mvala', 'Modiba', 'Mudau', 'Sithole', 'Appollis'],
  },
  AUS: {
    first: ['Mathew', 'Jackson', 'Harry', 'Craig', 'Mitchell', 'Aiden', 'Keanu', 'Aziz', 'Jordan', 'Nestory', 'Riley', 'Connor'],
    last: ['Ryan', 'Irvine', 'Souttar', 'Goodwin', 'Duke', 'ONeill', 'Baccus', 'Behich', 'Bos', 'Irankunda', 'McGree', 'Metcalfe'],
  },
  NZL: {
    first: ['Chris', 'Liberato', 'Sarpreet', 'Marko', 'Joe', 'Alex', 'Nando', 'Kosta', 'Max', 'Tim'],
    last: ['Wood', 'Cacace', 'Singh', 'Stamenic', 'Bell', 'Paulsen', 'Pijnaker', 'Barbarouses', 'Crocombe', 'Payne'],
  },
  FIJ: {
    first: ['Roy', 'Setareki', 'Tevita', 'Nabil', 'Etonia', 'Christopher', 'Mohammed', 'Akuila', 'Peni'],
    last: ['Krishna', 'Hughes', 'Waranaivalu', 'Begg', 'Dogalau', 'Wasasala', 'Khan', 'Mateisuva', 'Tuigulagula'],
  },
};

function createSeededRng(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INTERNATIONAL_FILLERS: Record<string, string[]> = {
  Europe: ['ESP', 'FRA', 'BRA', 'ARG', 'POR', 'NED', 'ENG', 'GER'],
  'South America': ['BRA', 'ARG', 'COL', 'URU', 'CHI'],
  'North & Central America': ['USA', 'MEX', 'CAN', 'COL', 'ARG'],
  Asia: ['BRA', 'KOR', 'JPN', 'AUS', 'THA'],
  Africa: ['NGA', 'SEN', 'MAR', 'CIV', 'EGY'],
  Oceania: ['AUS', 'NZL', 'ENG', 'FIJ'],
};

const SQUAD_BLUEPRINT: { position: Position; tier: 'starter' | 'rot' | 'youth'; preferredNum: number[] }[] = [
  { position: 'GK', tier: 'starter', preferredNum: [1, 13] },
  { position: 'GK', tier: 'rot', preferredNum: [12, 23, 30] },
  { position: 'LB', tier: 'starter', preferredNum: [3, 21, 19] },
  { position: 'CB', tier: 'starter', preferredNum: [4, 5, 6] },
  { position: 'CB', tier: 'starter', preferredNum: [5, 6, 15] },
  { position: 'RB', tier: 'starter', preferredNum: [2, 12, 22] },
  { position: 'CB', tier: 'rot', preferredNum: [14, 16, 24] },
  { position: 'LB', tier: 'youth', preferredNum: [25, 27, 29] },
  { position: 'CDM', tier: 'starter', preferredNum: [6, 8, 16] },
  { position: 'CM', tier: 'starter', preferredNum: [8, 10, 14] },
  { position: 'CM', tier: 'starter', preferredNum: [18, 20, 17] },
  { position: 'CAM', tier: 'rot', preferredNum: [10, 21, 20] },
  { position: 'CDM', tier: 'rot', preferredNum: [15, 22, 28] },
  { position: 'CM', tier: 'youth', preferredNum: [26, 31, 33] },
  { position: 'LW', tier: 'starter', preferredNum: [11, 7, 17] },
  { position: 'RW', tier: 'starter', preferredNum: [7, 11, 20] },
  { position: 'ST', tier: 'starter', preferredNum: [9, 19, 10] },
  { position: 'ST', tier: 'rot', preferredNum: [18, 19, 29] },
  { position: 'ST', tier: 'youth', preferredNum: [28, 32, 34] },
];

const POS_COMPATIBILITY: Record<Position, Position[]> = {
  GK: ['GK'],
  LB: ['LB', 'CB', 'RB', 'LW'],
  CB: ['CB', 'CDM', 'LB', 'RB'],
  RB: ['RB', 'CB', 'LB', 'RW'],
  CDM: ['CDM', 'CM', 'CB'],
  CM: ['CM', 'CDM', 'CAM'],
  CAM: ['CAM', 'CM', 'LW', 'RW', 'ST'],
  LW: ['LW', 'RW', 'CAM', 'ST', 'LB'],
  RW: ['RW', 'LW', 'CAM', 'ST', 'RB'],
  ST: ['ST', 'LW', 'RW', 'CAM'],
};

const SLOT_POSITIONS: Record<FormationType, Position[]> = {
  '4-3-3': ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CM', 'LW', 'ST', 'RW'],
  '4-2-3-1': ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CDM', 'LW', 'CAM', 'RW', 'ST'],
  '3-5-2': ['GK', 'CB', 'CB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RB', 'ST', 'ST'],
  '4-4-2': ['GK', 'LB', 'CB', 'CB', 'RB', 'LW', 'CM', 'CM', 'RW', 'ST', 'ST'],
};

function clampVal(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function generateClubSquad(
  clubId: string,
  player: Pick<PlayerProfile, 'name' | 'primaryPos' | 'ovr' | 'avatar' | 'teammateRelation'>,
  startingChance = 68
): SquadTeammate[] {
  if (clubId === 'free_agent') return [];
  const club = getClubById(clubId);
  const league = getLeagueById(club.leagueId);
  const rng = createSeededRng(`${club.id}_${league.id}`);

  const usedNames = new Set<string>([player.name.trim().toLowerCase()]);
  const usedNums = new Set<number>([player.avatar.squadNumber]);

  const leaguePoolCountry = NAME_POOLS[league.countryCode] ? league.countryCode : 'ENG';
  const fillerCountries = INTERNATIONAL_FILLERS[league.continent] || ['BRA', 'ESP', 'FRA'];

  // Ensure the club blueprint always includes at least one direct rival at player.primaryPos
  const blueprint = [...SQUAD_BLUEPRINT];
  const hasDirectPos = blueprint.some((b) => b.position === player.primaryPos);
  if (!hasDirectPos) {
    // Replace a compatible rotation slot with player's primaryPos so direct position rival always exists
    const swapIdx = blueprint.findIndex((b) => b.tier === 'rot');
    if (swapIdx >= 0) {
      blueprint[swapIdx] = { ...blueprint[swapIdx], position: player.primaryPos };
    }
  }

  // Pick one teammate matching player.primaryPos to be the primary position rival
  const rivalCandidateIndices = blueprint
    .map((b, i) => ({ b, i }))
    .filter((entry) => entry.b.position === player.primaryPos);
  const rivalIndex =
    rivalCandidateIndices.length > 0 ? rivalCandidateIndices[0].i : -1;

  const baseStrength = club.prestige;

  const generated: SquadTeammate[] = blueprint.map((slot, idx) => {
    const isForeign = rng() < Math.min(0.45, Math.max(0.15, club.foreignSlotsUsed / 12));
    const natCode = isForeign
      ? fillerCountries[Math.floor(rng() * fillerCountries.length)]
      : leaguePoolCountry;
    const pool = NAME_POOLS[natCode] || NAME_POOLS.ENG;

    let fullName = '';
    for (let attempt = 0; attempt < 24; attempt++) {
      const f = pool.first[Math.floor(rng() * pool.first.length)];
      const l = pool.last[Math.floor(rng() * pool.last.length)];
      const candidate = `${f} ${l}`;
      if (!usedNames.has(candidate.toLowerCase())) {
        fullName = candidate;
        break;
      }
    }
    if (!fullName) {
      fullName = `${pool.first[idx % pool.first.length]} ${pool.last[(idx * 3) % pool.last.length]} ${idx + 1}`;
    }
    usedNames.add(fullName.toLowerCase());

    // Jersey number
    let squadNumber = slot.preferredNum.find((n) => !usedNums.has(n)) ?? -1;
    if (squadNumber < 0) {
      for (let n = 2; n <= 45; n++) {
        if (!usedNums.has(n)) {
          squadNumber = n;
          break;
        }
      }
    }
    if (squadNumber < 1) squadNumber = 40 + idx;
    usedNums.add(squadNumber);

    // Age & OVR calibrated by club prestige and slot tier
    const age =
      slot.tier === 'youth'
        ? 17 + Math.floor(rng() * 4)
        : slot.tier === 'starter'
        ? 22 + Math.floor(rng() * 9)
        : 20 + Math.floor(rng() * 11);

    const posBias =
      ['ST', 'LW', 'RW', 'CAM'].includes(slot.position)
        ? (club.attack - club.prestige) * 0.35
        : ['CB', 'LB', 'RB', 'GK', 'CDM'].includes(slot.position)
        ? (club.defense - club.prestige) * 0.35
        : 0;

    let ovrOffset =
      slot.tier === 'starter'
        ? -1 + Math.floor(rng() * 5) // club.prestige - 1 to +3
        : slot.tier === 'rot'
        ? -5 + Math.floor(rng() * 4) // club.prestige - 5 to -2
        : -9 + Math.floor(rng() * 5); // club.prestige - 9 to -5

    // Keep direct rival within realistic range relative to player OVR + club prestige
    if (idx === rivalIndex) {
      const targetDiff = startingChance >= 65 ? -2 : 2;
      ovrOffset = Math.round(((player.ovr + targetDiff) - baseStrength) * 0.65);
    }

    const ovr = clampVal(baseStrength + ovrOffset + posBias, 48, 94);
    const recentForm = Number((6.2 + (ovr - baseStrength) * 0.05 + rng() * 1.4).toFixed(1));
    const baseRel = player.teammateRelation ?? 40;
    const isZoneMate =
      (POS_COMPATIBILITY[player.primaryPos] || []).includes(slot.position) && idx !== rivalIndex;
    const initialBond =
      idx === rivalIndex
        ? clampVal(baseRel - 10 + Math.floor(rng() * 8), 10, 75)
        : isZoneMate
        ? clampVal(baseRel + 2 + Math.floor(rng() * 7), 15, 86)
        : clampVal(baseRel - 3 + Math.floor(rng() * 8), 12, 82);

    return {
      id: `tm_${club.id}_${idx}_${squadNumber}`,
      name: fullName,
      age,
      nationalityCode: natCode,
      position: slot.position,
      ovr,
      recentForm: Math.max(5.5, Math.min(8.9, recentForm)),
      squadNumber,
      isStarter: slot.tier === 'starter',
      bond: initialBond,
      bondRole: idx === rivalIndex ? 'rival' : isZoneMate ? 'zone_partner' : 'squad',
    };
  });

  // Designate senior starter as captain if not already rival
  let captainIdx = -1;
  let bestCapScore = -1;
  generated.forEach((tm, i) => {
    if (tm.isStarter && tm.bondRole !== 'rival') {
      const score = tm.age * 1.4 + tm.ovr;
      if (score > bestCapScore) {
        bestCapScore = score;
        captainIdx = i;
      }
    }
  });
  if (captainIdx >= 0) {
    generated[captainIdx] = {
      ...generated[captainIdx],
      bondRole: 'captain',
      bond: clampVal((generated[captainIdx].bond ?? (player.teammateRelation ?? 40)) + 3, 15, 92),
    };
  }

  return generated;
}

export interface StartingXISlotAssignment {
  slotIndex: number;
  slotPos: Position;
  isUser: boolean;
  name: string;
  squadNumber: number;
  ovr: number;
  position: Position;
  recentForm: number;
  nationalityCode: string;
}

export function findDirectPositionRival(
  player: Pick<PlayerProfile, 'primaryPos' | 'secondaryPos' | 'ovr'>,
  teammates: SquadTeammate[]
): SquadTeammate | null {
  if (!teammates || teammates.length === 0) return null;
  const exact = teammates
    .filter((t) => t.position === player.primaryPos)
    .sort((a, b) => b.ovr - a.ovr);
  if (exact.length > 0) return exact[0];

  const compat = POS_COMPATIBILITY[player.primaryPos] || [player.primaryPos];
  for (const pos of compat) {
    const match = teammates
      .filter((t) => t.position === pos)
      .sort((a, b) => b.ovr - a.ovr);
    if (match.length > 0) return match[0];
  }
  return [...teammates].sort((a, b) => b.ovr - a.ovr)[0] || null;
}

export function solveStartingXI(
  player: PlayerProfile,
  teammates: SquadTeammate[],
  formation: FormationType,
  role: SquadRole = 'Rotation',
  managerRelation = 75,
  clubPrestige = 70
): {
  assignments: StartingXISlotAssignment[];
  starterTeammateIds: Set<string>;
  userIsStarter: boolean;
  userSlotIndex: number;
  rival: SquadTeammate | null;
} {
  const slots = SLOT_POSITIONS[formation] || SLOT_POSITIONS['4-3-3'];
  const rival = findDirectPositionRival(player, teammates);

  // Determine which slot best fits the user player
  let userSlotIndex = slots.findIndex((p) => p === player.primaryPos);
  if (userSlotIndex < 0 && player.secondaryPos) {
    userSlotIndex = slots.findIndex((p) => p === player.secondaryPos);
  }
  if (userSlotIndex < 0) {
    const compat = POS_COMPATIBILITY[player.primaryPos] || ['CM'];
    for (const c of compat) {
      const idx = slots.findIndex((p) => p === c);
      if (idx >= 0) {
        userSlotIndex = idx;
        break;
      }
    }
  }
  if (userSlotIndex < 0) userSlotIndex = slots.length - 1;

  // Decide if user makes the starting XI based on role, manager relation, and direct rival comparison
  const rivalOvr = rival ? rival.ovr : clubPrestige;
  const veteranAdaptationEdge =
    player.age >= 31 && player.lateCareerAdaptation
      ? Math.round(player.lateCareerAdaptation.startingChanceBonus * 0.45)
      : 0;
  const roleEdge =
    role === 'Key Player'
      ? 6
      : role === 'Starter'
      ? 3
      : role === 'Rotation'
      ? 0
      : -5;
  const userEffectiveScore =
    player.ovr +
    roleEdge +
    (managerRelation - 65) * 0.12 +
    veteranAdaptationEdge -
    (player.injuryWeeks > 0 ? 40 : 0);

  const userIsStarter = userEffectiveScore >= rivalOvr - 1 && player.injuryWeeks === 0;

  const usedIds = new Set<string>();
  const assignments: StartingXISlotAssignment[] = new Array(slots.length);

  if (userIsStarter) {
    const avgUserForm =
      player.seasonRatings.length > 0
        ? Number(
            (
              player.seasonRatings.slice(-5).reduce((a, b) => a + b, 0) /
              Math.min(5, player.seasonRatings.length)
            ).toFixed(1)
          )
        : 7.0;

    assignments[userSlotIndex] = {
      slotIndex: userSlotIndex,
      slotPos: slots[userSlotIndex],
      isUser: true,
      name: player.name,
      squadNumber: player.avatar.squadNumber,
      ovr: player.ovr,
      position: player.primaryPos,
      recentForm: avgUserForm,
      nationalityCode: player.nationalityCode,
    };
  }

  // Pass 1: exact position matches (highest OVR first)
  for (let i = 0; i < slots.length; i++) {
    if (assignments[i]) continue;
    const wanted = slots[i];
    const match = teammates
      .filter((t) => !usedIds.has(t.id) && t.position === wanted)
      .sort((a, b) => b.ovr - a.ovr)[0];
    if (match) {
      usedIds.add(match.id);
      assignments[i] = {
        slotIndex: i,
        slotPos: wanted,
        isUser: false,
        name: match.name,
        squadNumber: match.squadNumber,
        ovr: match.ovr,
        position: match.position,
        recentForm: match.recentForm,
        nationalityCode: match.nationalityCode,
      };
    }
  }

  // Pass 2: compatible / best available fallback
  for (let i = 0; i < slots.length; i++) {
    if (assignments[i]) continue;
    const wanted = slots[i];
    const compat = POS_COMPATIBILITY[wanted] || [wanted];
    let picked: SquadTeammate | undefined;

    for (const candPos of compat) {
      picked = teammates
        .filter((t) => !usedIds.has(t.id) && t.position === candPos)
        .sort((a, b) => b.ovr - a.ovr)[0];
      if (picked) break;
    }

    if (!picked) {
      picked = teammates
        .filter((t) => !usedIds.has(t.id) && (wanted === 'GK' || t.position !== 'GK'))
        .sort((a, b) => b.ovr - a.ovr)[0];
    }

    if (picked) {
      usedIds.add(picked.id);
      assignments[i] = {
        slotIndex: i,
        slotPos: wanted,
        isUser: false,
        name: picked.name,
        squadNumber: picked.squadNumber,
        ovr: picked.ovr,
        position: picked.position,
        recentForm: picked.recentForm,
        nationalityCode: picked.nationalityCode,
      };
    }
  }

  return {
    assignments,
    starterTeammateIds: usedIds,
    userIsStarter,
    userSlotIndex,
    rival,
  };
}

export function ensureSquadBonds(
  player: Pick<PlayerProfile, 'primaryPos' | 'secondaryPos' | 'ovr' | 'teammateRelation' | 'isClubCaptain'>,
  teammates: SquadTeammate[]
): SquadTeammate[] {
  if (!teammates || teammates.length === 0) return teammates;
  const rival = findDirectPositionRival(player, teammates);
  const compat = POS_COMPATIBILITY[player.primaryPos] || [player.primaryPos];
  const baseRel = player.teammateRelation ?? 75;
  const userIsCaptain = Boolean(player.isClubCaptain);

  // Identify AI captain only if user is not appointed Club Captain
  const hasCaptain = !userIsCaptain && teammates.some((t) => t.bondRole === 'captain');
  let captainId: string | null = null;
  if (!userIsCaptain && !hasCaptain) {
    const cap = [...teammates]
      .filter((t) => t.isStarter && t.id !== rival?.id)
      .sort((a, b) => b.age * 1.4 + b.ovr - (a.age * 1.4 + a.ovr))[0];
    captainId = cap?.id ?? null;
  }

  return teammates.map((t, idx) => {
    const rawRole: TeammateBondRole | undefined =
      userIsCaptain && t.bondRole === 'captain'
        ? rival && t.id === rival.id
          ? 'rival'
          : compat.includes(t.position)
          ? 'zone_partner'
          : 'squad'
        : t.bondRole;

    const resolvedRole: TeammateBondRole =
      rawRole ??
      (rival && t.id === rival.id
        ? 'rival'
        : captainId && t.id === captainId
        ? 'captain'
        : compat.includes(t.position)
        ? 'zone_partner'
        : 'squad');

    const defaultBond =
      resolvedRole === 'rival'
        ? clampVal(baseRel - 10 + (idx % 5), 10, 82)
        : resolvedRole === 'captain'
        ? clampVal(baseRel + 3, 15, 92)
        : resolvedRole === 'zone_partner'
        ? clampVal(baseRel + 2 + ((idx % 4) - 1), 15, 92)
        : clampVal(baseRel - 3 + (idx % 6), 12, 88);

    return {
      ...t,
      bondRole: resolvedRole,
      bond: typeof t.bond === 'number' ? clampVal(t.bond, 0, 100) : defaultBond,
    };
  });
}

export function getTeamChemistrySummary(
  player: Pick<
    PlayerProfile,
    'primaryPos' | 'secondaryPos' | 'ovr' | 'teammateRelation' | 'unlockedTraitIds' | 'isClubCaptain'
  >,
  teammates: SquadTeammate[]
): TeamChemistrySummary {
  const bonded = ensureSquadBonds(player, teammates);
  const startersAndKey = bonded.filter(
    (t) => t.isStarter || t.bondRole === 'captain' || t.bondRole === 'zone_partner' || t.bondRole === 'rival'
  );
  const sample = startersAndKey.length > 0 ? startersAndKey : bonded;
  const baseRel = player.teammateRelation ?? 75;
  const isUserCaptain = Boolean(player.isClubCaptain);
  const effectiveTeammateRelation = isUserCaptain
    ? clampVal(Math.round(baseRel * 1.1), 0, 100)
    : baseRel;

  const rawSquadAvg =
    sample.length > 0
      ? sample.reduce((sum, t) => sum + (t.bond ?? 70), 0) / sample.length
      : effectiveTeammateRelation;

  const rawAverageBond = rawSquadAvg * 0.65 + effectiveTeammateRelation * 0.35;
  const averageBond = clampVal(
    Math.round(isUserCaptain ? rawAverageBond * 1.1 : rawAverageBond),
    0,
    100
  );
  const hasTeamLeader =
    Boolean(player.unlockedTraitIds?.includes('team_leader')) || baseRel >= 95;

  const chemistryLabel = isUserCaptain
    ? 'กัปตันทีมนำทัพ · เคมีแน่นแฟ้น'
    : hasTeamLeader
    ? 'ผู้นำห้องแต่งตัว · เคมีเต็มเปี่ยม'
    : averageBond >= 84
    ? 'รู้ใจยอดเยี่ยม'
    : averageBond >= 72
    ? 'กลมเกลียวดี'
    : averageBond >= 56
    ? 'ปกติ'
    : 'ห้องแต่งตัวตึงเครียด';

  const baseDecisionBonus =
    averageBond >= 84 ? 0.035 : averageBond >= 72 ? 0.018 : averageBond >= 56 ? 0 : -0.025;
  const captainChemistryBonus = isUserCaptain ? 0.05 : 0;
  const decisionSuccessBonus =
    baseDecisionBonus + (hasTeamLeader ? 0.05 : 0) + captainChemistryBonus;
  const moraleMatchBonus =
    (averageBond >= 82 ? 2 : averageBond >= 70 ? 1 : averageBond < 48 ? -2 : 0) +
    (hasTeamLeader ? 1 : 0) +
    (isUserCaptain ? 1 : 0);

  const captain = bonded.find((t) => t.bondRole === 'captain');
  const zoneBuddy = bonded
    .filter((t) => t.bondRole === 'zone_partner' && t.id !== captain?.id)
    .sort((a, b) => (b.bond ?? 70) - (a.bond ?? 70))[0];
  const rival = bonded.find((t) => t.bondRole === 'rival');

  const keyAllies: SquadTeammate[] = [];
  const seen = new Set<string>();
  [captain, zoneBuddy, rival].forEach((m) => {
    if (m && !seen.has(m.id)) {
      seen.add(m.id);
      keyAllies.push(m);
    }
  });
  for (const m of bonded) {
    if (keyAllies.length >= 3) break;
    if (!seen.has(m.id)) {
      seen.add(m.id);
      keyAllies.push(m);
    }
  }

  return {
    averageBond,
    chemistryLabel,
    decisionSuccessBonus,
    moraleMatchBonus,
    keyAllies,
    isUserCaptain,
    captainChemistryBonusPct: isUserCaptain ? 5 : 0,
    captainTeammateBonusPct: isUserCaptain ? 10 : 0,
    effectiveTeammateRelation,
  };
}

export function updateSquadFormAfterMatch(
  teammates: SquadTeammate[],
  teamScore: number,
  opponentScore: number,
  starterIds?: Set<string>,
  bonusBondDelta = 0
): SquadTeammate[] {
  const winBoost = teamScore > opponentScore ? 0.35 : teamScore === opponentScore ? 0.05 : -0.35;
  const matchBondShift = (teamScore > opponentScore ? 1 : 0) + (bonusBondDelta > 0 ? 1 : 0) + (teamScore < opponentScore ? -1 : 0);
  return teammates.map((t) => {
    const isStarter = starterIds ? starterIds.has(t.id) : t.isStarter;
    const jitter = (Math.random() - 0.48) * 0.7;
    const nextForm = isStarter
      ? Math.max(5.4, Math.min(9.2, Number((t.recentForm * 0.65 + (6.8 + winBoost + jitter) * 0.35).toFixed(1))))
      : t.recentForm;
    const baseBond = t.bond ?? 40;
    const nextBond = isStarter
      ? clampVal(baseBond + matchBondShift, 5, 100)
      : clampVal(baseBond + (matchBondShift > 1 ? 1 : 0), 5, 100);
    return {
      ...t,
      isStarter,
      recentForm: nextForm,
      bond: nextBond,
    };
  });
}

export function pickLocalizedPlayerName(
  leagueCountryCode: string,
  continent: string,
  seedStr: string
): { name: string; nationalityCode: string } {
  const rng = createSeededRng(seedStr);
  const fillers = INTERNATIONAL_FILLERS[continent] || INTERNATIONAL_FILLERS.Europe;
  const useForeign = rng() < 0.34;
  const natCode = useForeign
    ? fillers[Math.floor(rng() * fillers.length)]
    : NAME_POOLS[leagueCountryCode]
    ? leagueCountryCode
    : 'ENG';
  const pool = NAME_POOLS[natCode] || NAME_POOLS.ENG;
  const first = pool.first[Math.floor(rng() * pool.first.length)];
  const last = pool.last[Math.floor(rng() * pool.last.length)];
  return {
    name: `${first} ${last}`,
    nationalityCode: natCode,
  };
}

export function generateRandomNameByNationality(
  nationalityCode: string,
  avoidName?: string
): string {
  const pool = NAME_POOLS[nationalityCode] || NAME_POOLS.ENG;
  const avoidLower = (avoidName ?? '').trim().toLowerCase();
  for (let attempt = 0; attempt < 8; attempt++) {
    const first = pool.first[Math.floor(Math.random() * pool.first.length)];
    const last = pool.last[Math.floor(Math.random() * pool.last.length)];
    const full = `${first} ${last}`;
    if (full.toLowerCase() !== avoidLower) {
      return full;
    }
  }
  const first = pool.first[Math.floor(Math.random() * pool.first.length)];
  const last = pool.last[(pool.last.indexOf(first) + 1 + Math.floor(Math.random() * (pool.last.length - 1))) % pool.last.length];
  return `${first} ${last}`;
}

function toPitchRole(pos: Position): 'gk' | 'def' | 'mid' | 'att' {
  if (pos === 'GK') return 'gk';
  if (['CB', 'LB', 'RB'].includes(pos)) return 'def';
  if (['CDM', 'CM'].includes(pos)) return 'mid';
  return 'att';
}

function generateDeterministicRosterPool(
  club: Pick<Club, 'id' | 'leagueId' | 'prestige' | 'attack' | 'defense' | 'foreignSlotsUsed'>,
  countryCodeOverride?: string,
  avoidNames: string[] = [],
  avoidJerseys: number[] = []
): SquadTeammate[] {
  const league = getLeagueById(club.leagueId);
  const rng = createSeededRng(`${club.id}_${countryCodeOverride ?? league.countryCode}_roster`);
  const usedNames = new Set<string>(avoidNames.map((n) => n.trim().toLowerCase()));
  const usedNums = new Set<number>(avoidJerseys);
  const isNational = club.id.startsWith('nt_');
  const baseNatCode =
    countryCodeOverride && NAME_POOLS[countryCodeOverride]
      ? countryCodeOverride
      : NAME_POOLS[league.countryCode]
      ? league.countryCode
      : 'ENG';
  const fillerCountries = INTERNATIONAL_FILLERS[league.continent] || ['BRA', 'ESP', 'FRA'];

  return SQUAD_BLUEPRINT.map((slot, idx) => {
    const isForeign =
      !isNational && rng() < Math.min(0.45, Math.max(0.15, (club.foreignSlotsUsed ?? 3) / 12));
    const natCode = isForeign
      ? fillerCountries[Math.floor(rng() * fillerCountries.length)]
      : baseNatCode;
    const pool = NAME_POOLS[natCode] || NAME_POOLS.ENG;

    let fullName = '';
    for (let attempt = 0; attempt < 24; attempt++) {
      const f = pool.first[Math.floor(rng() * pool.first.length)];
      const l = pool.last[Math.floor(rng() * pool.last.length)];
      const candidate = `${f} ${l}`;
      if (!usedNames.has(candidate.toLowerCase())) {
        fullName = candidate;
        break;
      }
    }
    if (!fullName) {
      fullName = `${pool.first[idx % pool.first.length]} ${pool.last[(idx * 3) % pool.last.length]} ${idx + 1}`;
    }
    usedNames.add(fullName.toLowerCase());

    let squadNumber = slot.preferredNum.find((n) => !usedNums.has(n)) ?? -1;
    if (squadNumber < 0) {
      for (let n = 2; n <= 45; n++) {
        if (!usedNums.has(n)) {
          squadNumber = n;
          break;
        }
      }
    }
    if (squadNumber < 1) squadNumber = 40 + idx;
    usedNums.add(squadNumber);

    const ovr = clampVal(
      club.prestige + (slot.tier === 'starter' ? 1 : slot.tier === 'rot' ? -3 : -7),
      48,
      94
    );

    return {
      id: `tm_${club.id}_${idx}_${squadNumber}`,
      name: fullName,
      age: 20 + (idx % 10),
      nationalityCode: natCode,
      position: slot.position,
      ovr,
      recentForm: 6.8,
      squadNumber,
      isStarter: slot.tier === 'starter',
    };
  });
}

export function buildMatchTeamRoster(params: {
  club: Club;
  slots: { pos: Position; role: 'gk' | 'def' | 'mid' | 'att' }[];
  isUserTeam: boolean;
  userSlotIndex?: number;
  startsOnBench?: boolean;
  player?: Pick<PlayerProfile, 'name' | 'primaryPos' | 'ovr' | 'avatar' | 'teammateRelation'>;
  clubSquad?: SquadTeammate[];
  countryCodeOverride?: string;
}): MatchTeamRoster {
  const {
    club,
    slots,
    isUserTeam,
    userSlotIndex = 0,
    startsOnBench = false,
    player,
    clubSquad,
    countryCodeOverride,
  } = params;

  const isClubSquadUsable =
    isUserTeam &&
    !club.id.startsWith('nt_') &&
    club.id !== 'free_agent' &&
    Array.isArray(clubSquad) &&
    clubSquad.length > 0;

  const pool: SquadTeammate[] = isClubSquadUsable
    ? clubSquad!
    : isUserTeam && !club.id.startsWith('nt_') && club.id !== 'free_agent' && player
    ? generateClubSquad(club.id, player, 68)
    : generateDeterministicRosterPool(
        club,
        countryCodeOverride,
        isUserTeam && player ? [player.name] : [],
        isUserTeam && player ? [player.avatar.squadNumber] : []
      );

  const usedIds = new Set<string>();
  const usedNums = new Set<number>(isUserTeam && player ? [player.avatar.squadNumber] : []);
  const starters: (MatchRosterPlayer | null)[] = new Array(slots.length).fill(null);

  const claimUniqueJersey = (preferred: number) => {
    if (!usedNums.has(preferred)) {
      usedNums.add(preferred);
      return preferred;
    }
    for (let n = 1; n <= 99; n++) {
      if (!usedNums.has(n)) {
        usedNums.add(n);
        return n;
      }
    }
    return preferred;
  };

  if (isUserTeam && player && !startsOnBench && userSlotIndex >= 0 && userSlotIndex < slots.length) {
    starters[userSlotIndex] = {
      id: player.name,
      name: player.name,
      jerseyNumber: player.avatar.squadNumber,
      position: player.primaryPos,
      role: slots[userSlotIndex].role,
      isUserPlayer: true,
    };
  }

  for (let i = 0; i < slots.length; i++) {
    if (starters[i]) continue;
    const wanted = slots[i].pos;
    const match = pool
      .filter((t) => !usedIds.has(t.id) && t.position === wanted)
      .sort((a, b) => b.ovr - a.ovr)[0];
    if (match) {
      usedIds.add(match.id);
      starters[i] = {
        id: match.id,
        name: match.name,
        jerseyNumber: claimUniqueJersey(match.squadNumber),
        position: match.position,
        role: slots[i].role,
        isUserPlayer: false,
      };
    }
  }

  for (let i = 0; i < slots.length; i++) {
    if (starters[i]) continue;
    const wanted = slots[i].pos;
    const compat = POS_COMPATIBILITY[wanted] || [wanted];
    let picked: SquadTeammate | undefined;
    for (const cand of compat) {
      picked = pool
        .filter((t) => !usedIds.has(t.id) && t.position === cand)
        .sort((a, b) => b.ovr - a.ovr)[0];
      if (picked) break;
    }
    if (!picked) {
      picked = pool
        .filter((t) => !usedIds.has(t.id) && (wanted === 'GK' || t.position !== 'GK'))
        .sort((a, b) => b.ovr - a.ovr)[0];
    }
    if (picked) {
      usedIds.add(picked.id);
      starters[i] = {
        id: picked.id,
        name: picked.name,
        jerseyNumber: claimUniqueJersey(picked.squadNumber),
        position: picked.position,
        role: slots[i].role,
        isUserPlayer: false,
      };
    } else {
      const fallbackNum = claimUniqueJersey(i + 2);
      starters[i] = {
        id: `${club.shortCode}_#${fallbackNum}`,
        name: `${club.shortCode} #${fallbackNum}`,
        jerseyNumber: fallbackNum,
        position: wanted,
        role: slots[i].role,
        isUserPlayer: false,
      };
    }
  }

  const bench: MatchRosterPlayer[] = [];
  if (isUserTeam && player && startsOnBench) {
    bench.push({
      id: player.name,
      name: player.name,
      jerseyNumber: player.avatar.squadNumber,
      position: player.primaryPos,
      role: toPitchRole(player.primaryPos),
      isUserPlayer: true,
    });
  }
  for (const tm of pool) {
    if (usedIds.has(tm.id) || tm.position === 'GK') continue;
    usedIds.add(tm.id);
    bench.push({
      id: tm.id,
      name: tm.name,
      jerseyNumber: claimUniqueJersey(tm.squadNumber),
      position: tm.position,
      role: toPitchRole(tm.position),
      isUserPlayer: false,
    });
  }

  return {
    starters: starters as MatchRosterPlayer[],
    bench,
  };
}



