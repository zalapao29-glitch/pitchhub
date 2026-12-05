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
import smartGearImg from '../assets/images/shop_smart_gear_1796466713116.jpg';
import proCoachingImg from '../assets/images/shop_pro_coaching_1796466712911.jpg';
import luxuryResidenceImg from '../assets/images/shop_luxury_residence_1796466713539.jpg';
import supercarJetImg from '../assets/images/shop_supercar_jet_1796466714360.jpg';
import luxuryRecoveryImg from '../assets/images/shop_luxury_recovery_1796466714621.jpg';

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
  // Equipment
  pro_speed_boots: {
    src: proBootsImg,
    imgClassName: 'object-center scale-105',
    tintOverlayClass: 'bg-emerald-950/15',
    FallbackIcon: Footprints,
  },
  playmaker_boots: {
    src: proBootsImg,
    imgClassName: 'object-[70%_45%] scale-115',
    tintOverlayClass: 'bg-sky-950/25',
    FallbackIcon: Target,
  },
  carbon_protectors: {
    src: smartGearImg,
    imgClassName: 'object-[16%_82%] scale-135',
    FallbackIcon: Shield,
  },
  pro_grip_gloves_kit: {
    src: smartGearImg,
    imgClassName: 'object-[84%_52%] scale-120',
    FallbackIcon: ShieldCheck,
  },
  smart_tracker_watch: {
    src: smartGearImg,
    imgClassName: 'object-[22%_18%] scale-140',
    FallbackIcon: Watch,
  },
  golden_edition_boots: {
    src: proBootsImg,
    imgClassName: 'object-[42%_52%] scale-110 brightness-110 saturate-125',
    tintOverlayClass: 'bg-amber-900/20',
    FallbackIcon: Crown,
  },

  // Personal Staff
  staff_private_physio: {
    src: proCoachingImg,
    imgClassName: 'object-[92%_68%] scale-135',
    FallbackIcon: HeartPulse,
  },
  staff_fitness_coach: {
    src: proCoachingImg,
    imgClassName: 'object-[44%_62%] scale-125',
    FallbackIcon: Timer,
  },
  staff_skill_mentor: {
    src: proCoachingImg,
    imgClassName: 'object-[50%_22%] scale-130',
    FallbackIcon: MonitorPlay,
  },
  staff_private_chef: {
    src: luxuryRecoveryImg,
    imgClassName: 'object-[12%_68%] scale-130 saturate-110',
    tintOverlayClass: 'bg-amber-950/20',
    FallbackIcon: Utensils,
  },
  staff_world_class_medical: {
    src: proCoachingImg,
    imgClassName: 'object-center scale-105',
    tintOverlayClass: 'bg-amber-950/15',
    FallbackIcon: Stethoscope,
  },

  // Property & Vehicles
  asset_luxury_condo: {
    src: luxuryResidenceImg,
    imgClassName: 'object-[82%_26%] scale-125',
    FallbackIcon: Building2,
  },
  asset_sports_car: {
    src: supercarJetImg,
    imgClassName: 'object-[34%_68%] scale-125',
    FallbackIcon: Car,
  },
  asset_pool_house: {
    src: luxuryResidenceImg,
    imgClassName: 'object-[36%_76%] scale-110',
    FallbackIcon: Waves,
  },
  asset_supercar: {
    src: supercarJetImg,
    imgClassName: 'object-[42%_64%] scale-105 saturate-115',
    tintOverlayClass: 'bg-purple-950/20',
    FallbackIcon: Gauge,
  },
  asset_penthouse_villa: {
    src: luxuryResidenceImg,
    imgClassName: 'object-center scale-100',
    tintOverlayClass: 'bg-purple-950/15',
    FallbackIcon: Home,
  },
  asset_private_jet: {
    src: supercarJetImg,
    imgClassName: 'object-[94%_38%] scale-130',
    tintOverlayClass: 'bg-purple-950/15',
    FallbackIcon: Plane,
  },

  // Instant Recovery
  sports_massage: {
    src: luxuryRecoveryImg,
    imgClassName: 'object-[14%_62%] scale-125',
    FallbackIcon: Sparkles,
  },
  ice_bath_session: {
    src: luxuryRecoveryImg,
    imgClassName: 'object-[84%_72%] scale-120',
    tintOverlayClass: 'bg-sky-950/20',
    FallbackIcon: Snowflake,
  },
  hyperbaric_oxygen: {
    src: proCoachingImg,
    imgClassName: 'object-[82%_42%] scale-140',
    tintOverlayClass: 'bg-sky-900/20',
    FallbackIcon: Wind,
  },
  cryo_session: {
    src: proCoachingImg,
    imgClassName: 'object-[78%_32%] scale-145 brightness-105',
    tintOverlayClass: 'bg-cyan-950/30',
    FallbackIcon: ThermometerSnowflake,
  },
  vip_weekend_trip: {
    src: luxuryResidenceImg,
    imgClassName: 'object-[14%_42%] scale-125 saturate-120',
    tintOverlayClass: 'bg-amber-950/15',
    FallbackIcon: Sun,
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
