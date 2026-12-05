import React, { useState } from 'react';
import {
  Building2,
  Car,
  Crown,
  Footprints,
  Gauge,
  HeartPulse,
  Home,
  MonitorPlay,
  Plane,
  Shield,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Stethoscope,
  Sun,
  Target,
  ThermometerSnowflake,
  Timer,
  Utensils,
  Watch,
  Waves,
  Wind,
} from 'lucide-react';
import proBootsImg from '../assets/images/shop_pro_boots_1796466712911.jpg';
import maestroBootsImg from '../assets/images/shop_maestro_boots_1796469295743.jpg';
import carbonProtectorsImg from '../assets/images/shop_carbon_protectors.svg';
import proGripGearImg from '../assets/images/shop_smart_gear_1796466713116.jpg';
import smartTrackerWatchImg from '../assets/images/shop_smart_watch_1796469294165.jpg';
import goldenBootsImg from '../assets/images/shop_golden_boots_1796469294850.jpg';

import privatePhysioImg from '../assets/images/shop_private_physio.svg';
import fitnessCoachImg from '../assets/images/shop_pro_coaching_1796466712911.jpg';
import videoAnalystImg from '../assets/images/shop_video_analyst.svg';
import privateChefImg from '../assets/images/shop_private_chef_1796469296061.jpg';
import medicalTeamImg from '../assets/images/shop_medical_team.svg';

import luxuryCondoImg from '../assets/images/shop_luxury_condo_1796469295816.jpg';
import sportsCoupeImg from '../assets/images/shop_sports_coupe.svg';
import poolHouseImg from '../assets/images/shop_luxury_residence_1796466713539.jpg';
import supercarImg from '../assets/images/shop_supercar_jet_1796466714360.jpg';
import penthouseVillaImg from '../assets/images/shop_penthouse_villa.svg';
import privateJetImg from '../assets/images/shop_private_jet_1796469296438.jpg';

import sportsMassageImg from '../assets/images/shop_sports_massage.svg';
import iceBathImg from '../assets/images/shop_luxury_recovery_1796466714621.jpg';
import hyperbaricOxygenImg from '../assets/images/shop_hyperbaric_oxygen.svg';
import cryoChamberImg from '../assets/images/shop_cryo_chamber.svg';
import vipTripImg from '../assets/images/shop_vip_trip.svg';

export type VisualRarityTier = 'standard' | 'pro' | 'legend';

export function getVisualRarityTier(price: number): VisualRarityTier {
  if (price >= 100_000) return 'legend';
  if (price >= 10_000) return 'pro';
  return 'standard';
}

interface ItemMediaSpec {
  src: string;
  imgClassName: string;
  tintOverlayClass?: string;
  FallbackIcon: React.ComponentType<{ className?: string }>;
}

const ITEM_MEDIA_MAP: Record<string, ItemMediaSpec> = {
  // Equipment (6 unique assets)
  pro_speed_boots: {
    src: proBootsImg,
    imgClassName: 'object-center',
    FallbackIcon: Footprints,
  },
  playmaker_boots: {
    src: maestroBootsImg,
    imgClassName: 'object-center',
    FallbackIcon: Target,
  },
  carbon_protectors: {
    src: carbonProtectorsImg,
    imgClassName: 'object-center',
    FallbackIcon: Shield,
  },
  pro_grip_gloves_kit: {
    src: proGripGearImg,
    imgClassName: 'object-center',
    FallbackIcon: ShieldCheck,
  },
  smart_tracker_watch: {
    src: smartTrackerWatchImg,
    imgClassName: 'object-center',
    FallbackIcon: Watch,
  },
  golden_edition_boots: {
    src: goldenBootsImg,
    imgClassName: 'object-center',
    FallbackIcon: Crown,
  },

  // Personal Staff (5 unique assets)
  staff_private_physio: {
    src: privatePhysioImg,
    imgClassName: 'object-center',
    FallbackIcon: HeartPulse,
  },
  staff_fitness_coach: {
    src: fitnessCoachImg,
    imgClassName: 'object-center',
    FallbackIcon: Timer,
  },
  staff_skill_mentor: {
    src: videoAnalystImg,
    imgClassName: 'object-center',
    FallbackIcon: MonitorPlay,
  },
  staff_private_chef: {
    src: privateChefImg,
    imgClassName: 'object-[50%_35%]',
    FallbackIcon: Utensils,
  },
  staff_world_class_medical: {
    src: medicalTeamImg,
    imgClassName: 'object-center',
    FallbackIcon: Stethoscope,
  },

  // Property & Vehicles (6 unique assets)
  asset_luxury_condo: {
    src: luxuryCondoImg,
    imgClassName: 'object-center',
    FallbackIcon: Building2,
  },
  asset_sports_car: {
    src: sportsCoupeImg,
    imgClassName: 'object-center',
    FallbackIcon: Car,
  },
  asset_pool_house: {
    src: poolHouseImg,
    imgClassName: 'object-center',
    FallbackIcon: Waves,
  },
  asset_supercar: {
    src: supercarImg,
    imgClassName: 'object-[42%_65%]',
    FallbackIcon: Gauge,
  },
  asset_penthouse_villa: {
    src: penthouseVillaImg,
    imgClassName: 'object-center',
    FallbackIcon: Home,
  },
  asset_private_jet: {
    src: privateJetImg,
    imgClassName: 'object-center',
    FallbackIcon: Plane,
  },

  // Instant Recovery (5 unique assets)
  sports_massage: {
    src: sportsMassageImg,
    imgClassName: 'object-center',
    FallbackIcon: Sparkles,
  },
  ice_bath_session: {
    src: iceBathImg,
    imgClassName: 'object-center',
    FallbackIcon: Snowflake,
  },
  hyperbaric_oxygen: {
    src: hyperbaricOxygenImg,
    imgClassName: 'object-center',
    FallbackIcon: Wind,
  },
  cryo_session: {
    src: cryoChamberImg,
    imgClassName: 'object-center',
    FallbackIcon: ThermometerSnowflake,
  },
  vip_weekend_trip: {
    src: vipTripImg,
    imgClassName: 'object-center',
    FallbackIcon: Sun,
  },

  // Pro Longevity & Sports Science Bio-Hacking (4 unique mappings)
  longevity_sports_physio: {
    src: privatePhysioImg,
    imgClassName: 'object-center',
    FallbackIcon: HeartPulse,
  },
  longevity_cryo_lab: {
    src: cryoChamberImg,
    imgClassName: 'object-center',
    FallbackIcon: ThermometerSnowflake,
  },
  longevity_bio_nutrition: {
    src: privateChefImg,
    imgClassName: 'object-[50%_35%]',
    FallbackIcon: Utensils,
  },
  longevity_hyper_stem_recovery: {
    src: hyperbaricOxygenImg,
    imgClassName: 'object-center',
    FallbackIcon: Stethoscope,
  },
};

const FALLBACK_METALLIC_SURFACE: Record<VisualRarityTier, string> = {
  standard: 'bg-gradient-to-br from-[#1B2834] via-[#0F1B24] to-[#0A141A]',
  pro: 'bg-gradient-to-br from-[#32240B] via-[#1C160C] to-[#0D1117]',
  legend: 'bg-gradient-to-br from-[#2B123F] via-[#1C1226] to-[#1A1308]',
};

const FALLBACK_ICON_COLOR: Record<VisualRarityTier, string> = {
  standard: 'text-emerald-300',
  pro: 'text-amber-300',
  legend: 'text-purple-200',
};

interface LifestyleItemArtProps {
  itemId: string;
  itemName: string;
  price: number;
}

export const LifestyleItemArt: React.FC<LifestyleItemArtProps> = ({
  itemId,
  itemName,
  price,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const tier = getVisualRarityTier(price);
  const spec = ITEM_MEDIA_MAP[itemId] ?? {
    src: proBootsImg,
    imgClassName: 'object-center',
    FallbackIcon: Sparkles,
  };
  const { FallbackIcon } = spec;

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-[#090E14]">
      {!imgFailed ? (
        <>
          <img
            src={spec.src}
            alt={itemName}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${spec.imgClassName}`}
          />
          {spec.tintOverlayClass && (
            <div className={`absolute inset-0 pointer-events-none ${spec.tintOverlayClass}`} />
          )}
        </>
      ) : (
        <div
          className={`h-full w-full flex items-center justify-center ${FALLBACK_METALLIC_SURFACE[tier]}`}
        >
          <div className="w-14 h-14 rounded-2xl bg-black/35 border border-white/15 flex items-center justify-center shadow-inner">
            <FallbackIcon className={`w-8 h-8 ${FALLBACK_ICON_COLOR[tier]}`} />
          </div>
        </div>
      )}

      {/* Dark bottom gradient overlay for luxurious game card depth */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B1117] via-[#0B1117]/35 to-transparent pointer-events-none" />
    </div>
  );
};
