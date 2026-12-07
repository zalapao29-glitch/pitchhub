import { Continent, Country, Position } from '../types/game';

export const CONTINENTS: { id: Continent; labelTh: string }[] = [
  { id: 'Europe', labelTh: 'ยุโรป' },
  { id: 'South America', labelTh: 'อเมริกาใต้' },
  { id: 'North & Central America', labelTh: 'อเมริกาเหนือ / กลาง' },
  { id: 'Asia', labelTh: 'เอเชีย' },
  { id: 'Africa', labelTh: 'แอฟริกา' },
  { id: 'Oceania', labelTh: 'โอเชียเนีย' },
];

export const POSITIONS: { code: Position; labelTh: string; group: 'ATK' | 'MID' | 'DEF' | 'GK' }[] = [
  { code: 'ST', labelTh: 'กองหน้าตัวเป้า', group: 'ATK' },
  { code: 'LW', labelTh: 'ปีกซ้าย', group: 'ATK' },
  { code: 'RW', labelTh: 'ปีกขวา', group: 'ATK' },
  { code: 'CAM', labelTh: 'กลางรุก', group: 'MID' },
  { code: 'CM', labelTh: 'กองกลาง', group: 'MID' },
  { code: 'CDM', labelTh: 'กลางรับ', group: 'MID' },
  { code: 'LB', labelTh: 'แบ็กซ้าย', group: 'DEF' },
  { code: 'CB', labelTh: 'เซ็นเตอร์แบ็ก', group: 'DEF' },
  { code: 'RB', labelTh: 'แบ็กขวา', group: 'DEF' },
  { code: 'GK', labelTh: 'ผู้รักษาประตู', group: 'GK' },
];

export const COUNTRIES: Country[] = [
  // Asia
  { code: 'THA', nameTh: 'ไทย', nameEn: 'Thailand', flag: '🇹🇭', continent: 'Asia', isEU: false, isASEAN: true, footballRank: 54 },
  { code: 'JPN', nameTh: 'ญี่ปุ่น', nameEn: 'Japan', flag: '🇯🇵', continent: 'Asia', isEU: false, isASEAN: false, footballRank: 82 },
  { code: 'KOR', nameTh: 'เกาหลีใต้', nameEn: 'South Korea', flag: '🇰🇷', continent: 'Asia', isEU: false, isASEAN: false, footballRank: 80 },
  { code: 'SAU', nameTh: 'ซาอุดีอาระเบีย', nameEn: 'Saudi Arabia', flag: '🇸🇦', continent: 'Asia', isEU: false, isASEAN: false, footballRank: 64 },
  { code: 'IRN', nameTh: 'อิหร่าน', nameEn: 'Iran', flag: '🇮🇷', continent: 'Asia', isEU: false, isASEAN: false, footballRank: 74 },
  { code: 'VNM', nameTh: 'เวียดนาม', nameEn: 'Vietnam', flag: '🇻🇳', continent: 'Asia', isEU: false, isASEAN: true, footballRank: 50 },
  { code: 'IDN', nameTh: 'อินโดนีเซีย', nameEn: 'Indonesia', flag: '🇮🇩', continent: 'Asia', isEU: false, isASEAN: true, footballRank: 48 },

  // Europe
  { code: 'ENG', nameTh: 'อังกฤษ', nameEn: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', continent: 'Europe', isEU: false, isASEAN: false, footballRank: 92 },
  { code: 'ESP', nameTh: 'สเปน', nameEn: 'Spain', flag: '🇪🇸', continent: 'Europe', isEU: true, isASEAN: false, footballRank: 94 },
  { code: 'GER', nameTh: 'เยอรมนี', nameEn: 'Germany', flag: '🇩🇪', continent: 'Europe', isEU: true, isASEAN: false, footballRank: 90 },
  { code: 'FRA', nameTh: 'ฝรั่งเศส', nameEn: 'France', flag: '🇫🇷', continent: 'Europe', isEU: true, isASEAN: false, footballRank: 95 },
  { code: 'ITA', nameTh: 'อิตาลี', nameEn: 'Italy', flag: '🇮🇹', continent: 'Europe', isEU: true, isASEAN: false, footballRank: 88 },
  { code: 'POR', nameTh: 'โปรตุเกส', nameEn: 'Portugal', flag: '🇵🇹', continent: 'Europe', isEU: true, isASEAN: false, footballRank: 90 },
  { code: 'NED', nameTh: 'เนเธอร์แลนด์', nameEn: 'Netherlands', flag: '🇳🇱', continent: 'Europe', isEU: true, isASEAN: false, footballRank: 89 },
  { code: 'BEL', nameTh: 'เบลเยียม', nameEn: 'Belgium', flag: '🇧🇪', continent: 'Europe', isEU: true, isASEAN: false, footballRank: 86 },
  { code: 'CRO', nameTh: 'โครเอเชีย', nameEn: 'Croatia', flag: '🇭🇷', continent: 'Europe', isEU: true, isASEAN: false, footballRank: 85 },

  // South America
  { code: 'BRA', nameTh: 'บราซิล', nameEn: 'Brazil', flag: '🇧🇷', continent: 'South America', isEU: false, isASEAN: false, footballRank: 94 },
  { code: 'ARG', nameTh: 'อาร์เจนตินา', nameEn: 'Argentina', flag: '🇦🇷', continent: 'South America', isEU: false, isASEAN: false, footballRank: 96 },
  { code: 'COL', nameTh: 'โคลอมเบีย', nameEn: 'Colombia', flag: '🇨🇴', continent: 'South America', isEU: false, isASEAN: false, footballRank: 84 },
  { code: 'URU', nameTh: 'อุรุกวัย', nameEn: 'Uruguay', flag: '🇺🇾', continent: 'South America', isEU: false, isASEAN: false, footballRank: 84 },
  { code: 'CHI', nameTh: 'ชิลี', nameEn: 'Chile', flag: '🇨🇱', continent: 'South America', isEU: false, isASEAN: false, footballRank: 72 },

  // North & Central America
  { code: 'USA', nameTh: 'สหรัฐอเมริกา', nameEn: 'United States', flag: '🇺🇸', continent: 'North & Central America', isEU: false, isASEAN: false, footballRank: 78 },
  { code: 'MEX', nameTh: 'เม็กซิโก', nameEn: 'Mexico', flag: '🇲🇽', continent: 'North & Central America', isEU: false, isASEAN: false, footballRank: 77 },
  { code: 'CAN', nameTh: 'แคนาดา', nameEn: 'Canada', flag: '🇨🇦', continent: 'North & Central America', isEU: false, isASEAN: false, footballRank: 72 },
  { code: 'CRC', nameTh: 'คอสตาริกา', nameEn: 'Costa Rica', flag: '🇨🇷', continent: 'North & Central America', isEU: false, isASEAN: false, footballRank: 66 },
  { code: 'JAM', nameTh: 'จาเมกา', nameEn: 'Jamaica', flag: '🇯🇲', continent: 'North & Central America', isEU: false, isASEAN: false, footballRank: 63 },

  // Africa
  { code: 'MAR', nameTh: 'โมร็อกโก', nameEn: 'Morocco', flag: '🇲🇦', continent: 'Africa', isEU: false, isASEAN: false, footballRank: 84 },
  { code: 'SEN', nameTh: 'เซเนกัล', nameEn: 'Senegal', flag: '🇸🇳', continent: 'Africa', isEU: false, isASEAN: false, footballRank: 81 },
  { code: 'NGA', nameTh: 'ไนจีเรีย', nameEn: 'Nigeria', flag: '🇳🇬', continent: 'Africa', isEU: false, isASEAN: false, footballRank: 76 },
  { code: 'EGY', nameTh: 'อียิปต์', nameEn: 'Egypt', flag: '🇪🇬', continent: 'Africa', isEU: false, isASEAN: false, footballRank: 76 },
  { code: 'CIV', nameTh: 'ไอวอรีโคสต์', nameEn: 'Ivory Coast', flag: '🇨🇮', continent: 'Africa', isEU: false, isASEAN: false, footballRank: 78 },
  { code: 'RSA', nameTh: 'แอฟริกาใต้', nameEn: 'South Africa', flag: '🇿🇦', continent: 'Africa', isEU: false, isASEAN: false, footballRank: 64 },

  // Oceania
  { code: 'AUS', nameTh: 'ออสเตรเลีย', nameEn: 'Australia', flag: '🇦🇺', continent: 'Oceania', isEU: false, isASEAN: false, footballRank: 75 },
  { code: 'NZL', nameTh: 'นิวซีแลนด์', nameEn: 'New Zealand', flag: '🇳🇿', continent: 'Oceania', isEU: false, isASEAN: false, footballRank: 58 },
  { code: 'FIJ', nameTh: 'ฟิจิ', nameEn: 'Fiji', flag: '🇫🇯', continent: 'Oceania', isEU: false, isASEAN: false, footballRank: 38 },
];

export const INTL_ONLY_COUNTRIES: Country[] = [
  // Asia / ASEAN opponents
  { code: 'IRQ', nameTh: 'อิรัก', nameEn: 'Iraq', flag: '🇮🇶', continent: 'Asia', isEU: false, isASEAN: false, footballRank: 72 },
  { code: 'UZB', nameTh: 'อุซเบกิสถาน', nameEn: 'Uzbekistan', flag: '🇺🇿', continent: 'Asia', isEU: false, isASEAN: false, footballRank: 72 },
  { code: 'QAT', nameTh: 'กาตาร์', nameEn: 'Qatar', flag: '🇶🇦', continent: 'Asia', isEU: false, isASEAN: false, footballRank: 73 },
  { code: 'KSA', nameTh: 'ซาอุดีอาระเบีย', nameEn: 'Saudi Arabia', flag: '🇸🇦', continent: 'Asia', isEU: false, isASEAN: false, footballRank: 74 },
  { code: 'MAS', nameTh: 'มาเลเซีย', nameEn: 'Malaysia', flag: '🇲🇾', continent: 'Asia', isEU: false, isASEAN: true, footballRank: 63 },
  { code: 'SGP', nameTh: 'สิงคโปร์', nameEn: 'Singapore', flag: '🇸🇬', continent: 'Asia', isEU: false, isASEAN: true, footballRank: 60 },
  { code: 'PHI', nameTh: 'ฟิลิปปินส์', nameEn: 'Philippines', flag: '🇵🇭', continent: 'Asia', isEU: false, isASEAN: true, footballRank: 61 },

  // South America / CONCACAF / Oceania opponents
  { code: 'ECU', nameTh: 'เอกวาดอร์', nameEn: 'Ecuador', flag: '🇪🇨', continent: 'South America', isEU: false, isASEAN: false, footballRank: 75 },
  { code: 'PAN', nameTh: 'ปานามา', nameEn: 'Panama', flag: '🇵🇦', continent: 'North & Central America', isEU: false, isASEAN: false, footballRank: 70 },
  { code: 'PNG', nameTh: 'ปาปัวนิวกินี', nameEn: 'Papua New Guinea', flag: '🇵🇬', continent: 'Oceania', isEU: false, isASEAN: false, footballRank: 57 },
];

