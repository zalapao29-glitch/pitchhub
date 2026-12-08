import ARG from '../assets/national_crests/ARG.svg';
import AUS from '../assets/national_crests/AUS.svg';
import BEL from '../assets/national_crests/BEL.svg';
import BRA from '../assets/national_crests/BRA.svg';
import CAN from '../assets/national_crests/CAN.svg';
import CHI from '../assets/national_crests/CHI.svg';
import CIV from '../assets/national_crests/CIV.svg';
import COL from '../assets/national_crests/COL.svg';
import CRC from '../assets/national_crests/CRC.svg';
import CRO from '../assets/national_crests/CRO.svg';
import ECU from '../assets/national_crests/ECU.svg';
import EGY from '../assets/national_crests/EGY.svg';
import ENG from '../assets/national_crests/ENG.svg';
import ESP from '../assets/national_crests/ESP.svg';
import FIJ from '../assets/national_crests/FIJ.svg';
import FRA from '../assets/national_crests/FRA.svg';
import GER from '../assets/national_crests/GER.svg';
import IDN from '../assets/national_crests/IDN.svg';
import IRN from '../assets/national_crests/IRN.svg';
import IRQ from '../assets/national_crests/IRQ.svg';
import ITA from '../assets/national_crests/ITA.svg';
import JAM from '../assets/national_crests/JAM.svg';
import JPN from '../assets/national_crests/JPN.svg';
import KOR from '../assets/national_crests/KOR.svg';
import MAR from '../assets/national_crests/MAR.svg';
import MAS from '../assets/national_crests/MAS.svg';
import MEX from '../assets/national_crests/MEX.svg';
import NED from '../assets/national_crests/NED.svg';
import NGA from '../assets/national_crests/NGA.svg';
import NZL from '../assets/national_crests/NZL.svg';
import PAN from '../assets/national_crests/PAN.svg';
import PHI from '../assets/national_crests/PHI.svg';
import PNG from '../assets/national_crests/PNG.svg';
import POR from '../assets/national_crests/POR.svg';
import QAT from '../assets/national_crests/QAT.svg';
import RSA from '../assets/national_crests/RSA.svg';
import SAU from '../assets/national_crests/SAU.svg';
import SEN from '../assets/national_crests/SEN.svg';
import SGP from '../assets/national_crests/SGP.svg';
import THA from '../assets/national_crests/THA.svg';
import URU from '../assets/national_crests/URU.svg';
import USA from '../assets/national_crests/USA.svg';
import UZB from '../assets/national_crests/UZB.svg';
import VNM from '../assets/national_crests/VNM.svg';

export const NATIONAL_TEAM_CREST_URLS: Record<string, string> = {
  // Primary game country codes (3-letter)
  THA,
  JPN,
  KOR,
  SAU,
  KSA: SAU,
  IRN,
  VNM,
  IDN,
  ENG,
  ESP,
  GER,
  FRA,
  ITA,
  POR,
  NED,
  BEL,
  CRO,
  BRA,
  ARG,
  COL,
  URU,
  CHI,
  USA,
  MEX,
  CAN,
  CRC,
  JAM,
  MAR,
  SEN,
  NGA,
  EGY,
  CIV,
  RSA,
  AUS,
  NZL,
  FIJ,
  IRQ,
  UZB,
  QAT,
  MAS,
  SGP,
  PHI,
  ECU,
  PAN,
  PNG,

  // Common ISO-2 & ISO-3 aliases
  TH: THA,
  JP: JPN,
  KR: KOR,
  SA: SAU,
  IR: IRN,
  VN: VNM,
  ID: IDN,
  EN: ENG,
  GB: ENG,
  UK: ENG,
  ES: ESP,
  DE: GER,
  DEU: GER,
  FR: FRA,
  IT: ITA,
  PT: POR,
  PRT: POR,
  NL: NED,
  NLD: NED,
  BE: BEL,
  HR: CRO,
  HRV: CRO,
  BR: BRA,
  AR: ARG,
  CO: COL,
  UY: URU,
  CL: CHI,
  CHL: CHI,
  US: USA,
  MX: MEX,
  CA: CAN,
  CR: CRC,
  JM: JAM,
  MA: MAR,
  SN: SEN,
  NG: NGA,
  EG: EGY,
  CI: CIV,
  ZA: RSA,
  ZAF: RSA,
  AU: AUS,
  NZ: NZL,
  FJ: FIJ,
  IQ: IRQ,
  UZ: UZB,
  QA: QAT,
  MY: MAS,
  MYS: MAS,
  SG: SGP,
  PH: PHI,
  PHL: PHI,
  EC: ECU,
  PA: PAN,
  PG: PNG,
};

export function getNationalTeamCrestUrl(codeOrClubId: string): string | undefined {
  if (!codeOrClubId) return undefined;
  const raw = codeOrClubId.startsWith('nt_') ? codeOrClubId.slice(3) : codeOrClubId;
  return NATIONAL_TEAM_CREST_URLS[raw.trim().toUpperCase()];
}
